import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { LexemeSchema, PlacementTestSchema, UnitSchema } from "../src/lib/schema";

const ROOT = path.resolve(__dirname, "..");
const AUDIO_DIR = path.join(ROOT, "public", "audio");
const MANIFEST_PATH = path.join(AUDIO_DIR, "manifest.json");
const CONCURRENCY = 6;
const MAX_RETRIES = 4;

export function hashAudioText(text: string): string {
  return crypto
    .createHash("sha256")
    .update(text.trim().toLowerCase(), "utf8")
    .digest("hex");
}

function discoverUnitFiles(): string[] {
  const unitsDir = path.join(ROOT, "content", "units");
  return fs
    .readdirSync(unitsDir)
    .filter((f) => /^unit-\d+\.json$/.test(f))
    .sort()
    .map((f) => path.join("content", "units", f));
}

function collectUniqueEnglishStrings(): Array<{ phrase: string; hash: string }> {
  const byHash = new Map<string, string>();
  const addPhrase = (raw: string | undefined) => {
    const trimmed = raw?.trim();
    if (!trimmed) return;
    const hash = hashAudioText(trimmed);
    if (!byHash.has(hash)) {
      byHash.set(hash, trimmed);
    }
  };

  const lexemes = LexemeSchema.array().parse(
    JSON.parse(fs.readFileSync(path.join(ROOT, "content/lexemes.json"), "utf8"))
  );
  for (const lex of lexemes) {
    addPhrase(lex.en);
    addPhrase(lex.exampleEn);
  }

  const placement = PlacementTestSchema.parse(
    JSON.parse(
      fs.readFileSync(path.join(ROOT, "content/placement-test.json"), "utf8")
    )
  );
  for (const q of placement.questions) {
    if (q.audioText) addPhrase(q.audioText);
  }

  for (const unitFile of discoverUnitFiles()) {
    const unit = UnitSchema.parse(
      JSON.parse(fs.readFileSync(path.join(ROOT, unitFile), "utf8"))
    );
    for (const sec of unit.grammarTip.sections) {
      for (const pair of sec.contrastPairs) {
        const speakable = (
          pair.audioText ||
          pair.en
            .replace(/\/[^/]+\//g, "")
            .replace(/\s*\(.*?\)/g, "")
            .replace(/\s*\/\s*/g, ", ")
            .replace(/\s+/g, " ")
        ).trim();
        addPhrase(speakable);
      }
    }
    for (const lesson of unit.lessons) {
      for (const ex of lesson.exercises) {
        if ("audioText" in ex && ex.audioText) {
          addPhrase(ex.audioText);
        }
        if (ex.type === "word_bank" && ex.direction === "az_to_en") {
          for (const tile of ex.tiles) {
            addPhrase(tile);
          }
        }
        if (ex.type === "match_pairs") {
          for (const pair of ex.pairs) {
            addPhrase(pair.audioText || pair.en);
          }
        }
      }
    }
  }

  return Array.from(byHash.entries())
    .map(([hash, phrase]) => ({ hash, phrase }))
    .sort((a, b) => a.phrase.localeCompare(b.phrase));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let useFallbackModel = false;

async function synthesizeOpenAiMp3(text: string, apiKey: string): Promise<Buffer> {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const model = useFallbackModel ? "tts-1" : "gpt-4o-mini-tts";
    const voice = useFallbackModel ? "nova" : "coral";

    let response: Response;
    try {
      response = await fetch("https://api.openai.com/v1/audio/speech", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          voice,
          input: text,
          response_format: "mp3",
        }),
        signal: AbortSignal.timeout(30000),
      });

      if (response.ok) {
        const arrayBuffer = await response.arrayBuffer();
        const buf = Buffer.from(arrayBuffer);
        if (buf.length <= 100) {
          throw new Error(`OpenAI TTS returned unexpectedly small MP3 (${buf.length} bytes) for "${text}"`);
        }
        return buf;
      }
    } catch (err) {
      if (attempt < MAX_RETRIES) {
        await sleep(1000 * 2 ** attempt);
        continue;
      }
      throw err;
    }

    const errBody = await response.text();
    const isQuotaExhausted =
      response.status === 429 && /insufficient_quota/i.test(errBody);

    // Fail fast on auth errors or billing/quota exhaustion
    if (response.status === 401 || isQuotaExhausted) {
      throw new Error(`OpenAI TTS HTTP ${response.status}: ${errBody}`);
    }

    // Fall back from gpt-4o-mini-tts -> tts-1 if model is unavailable (403/404)
    if (
      !useFallbackModel &&
      (response.status === 403 || response.status === 404) &&
      /model|access|not_found/i.test(errBody)
    ) {
      console.warn(
        `  ⚠️ Model "${model}" returned HTTP ${response.status}; falling back to "tts-1" (voice: "nova").`
      );
      useFallbackModel = true;
      continue;
    }

    // Retry transient 429 rate limits and 5xx server errors with exponential backoff
    if ((response.status === 429 || response.status >= 500) && attempt < MAX_RETRIES) {
      const retryAfterRaw = response.headers.get("retry-after");
      const retryAfterSec = retryAfterRaw ? Number(retryAfterRaw) : NaN;
      const delayMs = Number.isFinite(retryAfterSec)
        ? Math.max(retryAfterSec * 1000, 1000 * 2 ** attempt)
        : 1000 * 2 ** attempt;
      await sleep(delayMs);
      continue;
    }

    throw new Error(`OpenAI TTS HTTP ${response.status}: ${errBody}`);
  }

  throw new Error(`OpenAI TTS failed after ${MAX_RETRIES + 1} attempts for "${text}"`);
}

function writeManifestFromDisk(): string[] {
  const allHashes = fs
    .readdirSync(AUDIO_DIR)
    .filter((f) => f.endsWith(".mp3"))
    .map((f) => f.replace(/\.mp3$/, ""))
    .sort();

  fs.writeFileSync(
    MANIFEST_PATH,
    JSON.stringify({ hashes: allHashes }, null, 2) + "\n"
  );
  return allHashes;
}

async function main() {
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  const items = collectUniqueEnglishStrings();
  const apiKey = process.env.OPENAI_API_KEY?.trim();

  console.log(`🎙️ Found ${items.length} unique English phrases in curriculum.`);

  if (!apiKey) {
    console.log(
      "ℹ️ OPENAI_API_KEY is not set. Skipping MP3 generation — Bülbül will automatically use browser Web Speech API (speechSynthesis) fallback at $0 cost!"
    );
    writeManifestFromDisk();
    return;
  }

  const pending: Array<{ phrase: string; hash: string; targetPath: string }> = [];
  let cachedCount = 0;

  for (const item of items) {
    const targetPath = path.join(AUDIO_DIR, `${item.hash}.mp3`);
    if (fs.existsSync(targetPath) && fs.statSync(targetPath).size > 100) {
      cachedCount += 1;
    } else {
      pending.push({ ...item, targetPath });
    }
  }

  console.log(
    `  → ${cachedCount} cached, ${pending.length} pending synthesis (concurrency=${CONCURRENCY}).`
  );

  let generatedCount = 0;
  let nextIdx = 0;

  async function worker() {
    while (true) {
      const idx = nextIdx;
      nextIdx += 1;
      if (idx >= pending.length) return;

      const { phrase, hash, targetPath } = pending[idx];
      const tmpPath = `${targetPath}.tmp`;
      try {
        const mp3Buffer = await synthesizeOpenAiMp3(phrase, apiKey!);
        fs.writeFileSync(tmpPath, mp3Buffer);
        fs.renameSync(tmpPath, targetPath);
        generatedCount += 1;
        if (generatedCount % 25 === 0 || generatedCount === pending.length) {
          console.log(
            `  → Progress: ${generatedCount}/${pending.length} synthesized (latest: ${hash.slice(0, 10)}... "${phrase}")`
          );
        }
      } catch (err) {
        if (fs.existsSync(tmpPath)) {
          try {
            fs.unlinkSync(tmpPath);
          } catch {
            // ignore cleanup failure
          }
        }
        throw err;
      }
    }
  }

  try {
    const workerCount = Math.min(CONCURRENCY, pending.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
  } finally {
    const allHashes = writeManifestFromDisk();
    console.log(
      `📝 Manifest updated (${allHashes.length} total MP3s indexed).`
    );
  }

  console.log(
    `✅ TTS complete: ${generatedCount} generated, ${cachedCount} cached.`
  );
}

main().catch((err) => {
  console.error("❌ TTS generation failed:", err);
  process.exit(1);
});
