import fs from "node:fs";
import path from "node:path";
import {
  StudioPromptMetaSchema,
  StudioPromptSchema,
} from "../src/lib/studioSchema";
import {
  countEnglishWords,
  detectUsedTargetVocab,
  loadStudioPrompt,
} from "../src/lib/studio";
import { SUPPORTED_VOCAB_ICONS } from "../src/components/VocabIllustration";

const ROOT = path.resolve(__dirname, "..");
const STUDIO_DIR = path.join(ROOT, "content", "studio");
const RAW_IPA_RE = /[ðθʃʒŋæʌɔʊɪɜɑ]/;
const ICON_SET = new Set(SUPPORTED_VOCAB_ICONS);

function readJson(fullPath: string): unknown {
  const relPath = path.relative(ROOT, fullPath);
  const raw = fs.readFileSync(fullPath, "utf8");
  if (/[\u0400-\u04FF]/.test(raw)) {
    throw new Error(
      `Cyrillic characters detected in ${relPath}! Must be 100% az-Latn / English.`
    );
  }
  return JSON.parse(raw);
}

async function main() {
  console.log("🔍 Validating Bülbül IELTS Writing & Speaking Studio prompts...");

  const indexRaw = readJson(path.join(STUDIO_DIR, "index.json"));
  const catalog = StudioPromptMetaSchema.array().parse(indexRaw);

  const diskFiles = fs
    .readdirSync(STUDIO_DIR)
    .filter((f) => f.endsWith(".json") && f !== "index.json")
    .sort();
  const catalogFiles = catalog.map((m) => `${m.id}.json`).sort();

  if (JSON.stringify(diskFiles) !== JSON.stringify(catalogFiles)) {
    throw new Error(
      `Studio catalog/file mismatch! disk=${JSON.stringify(
        diskFiles
      )} vs index=${JSON.stringify(catalogFiles)}`
    );
  }

  let writingCount = 0;
  let speakingCount = 0;

  for (const meta of catalog) {
    const loaded = await loadStudioPrompt(meta.id);
    if (!loaded) {
      throw new Error(
        `[${meta.id}] Missing loader entry in STUDIO_LOADERS inside src/lib/studio.ts`
      );
    }

    const promptPath = path.join(STUDIO_DIR, `${meta.id}.json`);
    const prompt = StudioPromptSchema.parse(readJson(promptPath));

    const parityChecks: Array<[string, unknown, unknown]> = [
      ["id", meta.id, prompt.id],
      ["mode", meta.mode, prompt.mode],
      ["cefrLevel", meta.cefrLevel, prompt.cefrLevel],
      ["titleAz", meta.titleAz, prompt.titleAz],
      ["titleEn", meta.titleEn, prompt.titleEn],
      ["topicAz", meta.topicAz, prompt.topicAz],
      ["ieltsBandHintAz", meta.ieltsBandHintAz, prompt.ieltsBandHintAz],
      ["theme", meta.theme, prompt.theme],
      ["icon", meta.icon, prompt.icon],
      ["estimatedMinutes", meta.estimatedMinutes, prompt.estimatedMinutes],
      ["targetWordCount", meta.targetWordCount, prompt.targetWordCount],
      ["vocabCount", meta.vocabCount, prompt.targetVocab.length],
    ];

    for (const [field, expected, actual] of parityChecks) {
      if (expected !== actual) {
        throw new Error(
          `[${meta.id}] index.json field "${field}" (${String(
            expected
          )}) does not match JSON (${String(actual)})`
        );
      }
    }

    if (!ICON_SET.has(prompt.icon)) {
      throw new Error(
        `[${meta.id}] Unsupported icon "${prompt.icon}" (not in VocabIllustration)`
      );
    }

    for (const item of prompt.targetVocab) {
      if (RAW_IPA_RE.test(item.phoneticHintAz)) {
        throw new Error(
          `[${meta.id}] Raw IPA symbol in targetVocab "${item.phraseEn}": "${item.phoneticHintAz}"`
        );
      }
    }

    const fullModelText = prompt.modelAnswerParagraphs.join(" ");
    const modelWordCount = countEnglishWords(fullModelText);
    const minModelWords = prompt.mode === "writing_task2" ? 245 : 155;
    if (modelWordCount < minModelWords) {
      throw new Error(
        `[${meta.id}] Model answer too short (${modelWordCount} words; minimum ${minModelWords} for ${prompt.mode})`
      );
    }

    for (const ann of prompt.modelAnnotations) {
      if (!fullModelText.includes(ann.excerptEn)) {
        throw new Error(
          `[${meta.id}] modelAnnotation excerpt "${ann.excerptEn}" not found verbatim in modelAnswerParagraphs`
        );
      }
    }

    const modeledVocab = detectUsedTargetVocab(
      fullModelText,
      prompt.targetVocab
    );
    if (modeledVocab.length < 4) {
      throw new Error(
        `[${meta.id}] Model answer should naturally model at least 4 targetVocab phrases (found ${modeledVocab.length}: ${JSON.stringify(
          modeledVocab
        )})`
      );
    }

    if (prompt.mode === "writing_task2") writingCount += 1;
    else speakingCount += 1;

    console.log(
      `  ✓ ${prompt.id} (${prompt.mode}, ${prompt.cefrLevel}): ${modelWordCount} model words, ${modeledVocab.length}/${prompt.targetVocab.length} vocab modeled`
    );
  }

  console.log(
    `✅ All ${catalog.length} IELTS Studio prompts passed (${writingCount} Writing Task 2, ${speakingCount} Speaking Part 2-3)!`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
