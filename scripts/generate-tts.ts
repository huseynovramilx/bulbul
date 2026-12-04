import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { LexemeSchema, PlacementTestSchema, UnitSchema } from "../src/lib/schema";

const ROOT = path.resolve(__dirname, "..");
const AUDIO_DIR = path.join(ROOT, "public", "audio");
const MANIFEST_PATH = path.join(AUDIO_DIR, "manifest.json");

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

function collectUniqueEnglishStrings(): string[] {
  const set = new Set<string>();

  const lexemes = LexemeSchema.array().parse(
    JSON.parse(fs.readFileSync(path.join(ROOT, "content/lexemes.json"), "utf8"))
  );
  for (const lex of lexemes) {
    set.add(lex.en.trim());
    set.add(lex.exampleEn.trim());
  }

  const placement = PlacementTestSchema.parse(
    JSON.parse(
      fs.readFileSync(path.join(ROOT, "content/placement-test.json"), "utf8")
    )
  );
  for (const q of placement.questions) {
    if (q.audioText) set.add(q.audioText.trim());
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
        if (speakable) set.add(speakable);
      }
    }
    for (const lesson of unit.lessons) {
      for (const ex of lesson.exercises) {
        if ("audioText" in ex && ex.audioText) {
          set.add(ex.audioText.trim());
        }
        if (ex.type === "match_pairs") {
          for (const pair of ex.pairs) {
            set.add((pair.audioText || pair.en).trim());
          }
        }
      }
    }
  }

  return Array.from(set).filter(Boolean).sort();
}

async function synthesizeOpenAiMp3(text: string, apiKey: string): Promise<Buffer> {
  const response = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini-tts",
      voice: "coral",
      input: text,
      response_format: "mp3",
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`OpenAI TTS HTTP ${response.status}: ${errBody}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function main() {
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  const phrases = collectUniqueEnglishStrings();
  const apiKey = process.env.OPENAI_API_KEY?.trim();

  console.log(`🎙️ Found ${phrases.length} unique English phrases in curriculum.`);

  if (!apiKey) {
    console.log(
      "ℹ️ OPENAI_API_KEY is not set. Skipping MP3 generation — Bülbül will automatically use browser Web Speech API (speechSynthesis) fallback at $0 cost!"
    );
    const existingHashes = fs
      .readdirSync(AUDIO_DIR)
      .filter((f) => f.endsWith(".mp3"))
      .map((f) => f.replace(/\.mp3$/, ""));
    fs.writeFileSync(
      MANIFEST_PATH,
      JSON.stringify({ hashes: existingHashes }, null, 2) + "\n"
    );
    return;
  }

  let generatedCount = 0;
  let cachedCount = 0;

  for (const phrase of phrases) {
    const sha256 = hashAudioText(phrase);
    const targetPath = path.join(AUDIO_DIR, `${sha256}.mp3`);

    if (fs.existsSync(targetPath)) {
      cachedCount += 1;
      continue;
    }

    process.stdout.write(`  → Generating ${sha256.slice(0, 10)}... ("${phrase}")\n`);
    const mp3Buffer = await synthesizeOpenAiMp3(phrase, apiKey);
    fs.writeFileSync(targetPath, mp3Buffer);
    generatedCount += 1;
  }

  const allHashes = fs
    .readdirSync(AUDIO_DIR)
    .filter((f) => f.endsWith(".mp3"))
    .map((f) => f.replace(/\.mp3$/, ""))
    .sort();

  fs.writeFileSync(
    MANIFEST_PATH,
    JSON.stringify({ hashes: allHashes }, null, 2) + "\n"
  );

  console.log(
    `✅ TTS complete: ${generatedCount} generated, ${cachedCount} cached (${allHashes.length} total MP3s).`
  );
}

main().catch((err) => {
  console.error("❌ TTS generation failed:", err);
  process.exit(1);
});
