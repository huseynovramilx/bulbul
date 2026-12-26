import fs from "node:fs";
import path from "node:path";
import {
  ReadingPassageMetaSchema,
  ReadingPassageSchema,
} from "../src/lib/readingSchema";
import { countPassageWords, loadReadingPassage } from "../src/lib/readings";
import { PACK_ID_BY_LEXEME_ID } from "../src/lib/packs";
import { LexemeSchema } from "../src/lib/schema";
import { gradeAnswer } from "../src/lib/grader";
import { SUPPORTED_VOCAB_ICONS } from "../src/components/VocabIllustration";

const ROOT = path.resolve(__dirname, "..");
const READINGS_DIR = path.join(ROOT, "content", "readings");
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

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function main() {
  console.log("🔍 Validating Bülbül IELTS reading & listening passages...");

  const coreLexemes = LexemeSchema.array().parse(
    readJson(path.join(ROOT, "content", "lexemes.json"))
  );
  const validLexemeIds = new Set<string>([
    ...coreLexemes.map((l) => l.id),
    ...Object.keys(PACK_ID_BY_LEXEME_ID),
  ]);

  const catalog = ReadingPassageMetaSchema.array().parse(
    readJson(path.join(READINGS_DIR, "index.json"))
  );

  const diskFiles = fs
    .readdirSync(READINGS_DIR)
    .filter((f) => f.endsWith(".json") && f !== "index.json")
    .sort();
  const catalogFiles = catalog.map((m) => `${m.id}.json`).sort();

  if (JSON.stringify(diskFiles) !== JSON.stringify(catalogFiles)) {
    throw new Error(
      `Catalog/file mismatch! disk=${JSON.stringify(
        diskFiles
      )} vs index=${JSON.stringify(catalogFiles)}`
    );
  }

  let totalQuestions = 0;
  const seenPassageIds = new Set<string>();

  for (const meta of catalog) {
    if (seenPassageIds.has(meta.id)) {
      throw new Error(`Duplicate reading id "${meta.id}" in index.json`);
    }
    seenPassageIds.add(meta.id);

    const loaded = await loadReadingPassage(meta.id);
    if (!loaded) {
      throw new Error(
        `[${meta.id}] Missing loader entry in READING_LOADERS inside src/lib/readings.ts`
      );
    }

    const passage = ReadingPassageSchema.parse(
      readJson(path.join(READINGS_DIR, `${meta.id}.json`))
    );

    const actualWordCount = countPassageWords(passage.paragraphs);
    const metaChecks: Array<[string, unknown, unknown]> = [
      ["id", meta.id, passage.id],
      ["cefrLevel", meta.cefrLevel, passage.cefrLevel],
      ["titleEn", meta.titleEn, passage.titleEn],
      ["titleAz", meta.titleAz, passage.titleAz],
      ["summaryAz", meta.summaryAz, passage.summaryAz],
      ["topic", meta.topic, passage.topic],
      ["ieltsBandHintAz", meta.ieltsBandHintAz, passage.ieltsBandHintAz],
      ["theme", meta.theme, passage.theme],
      ["icon", meta.icon, passage.icon],
      ["estimatedMinutes", meta.estimatedMinutes, passage.estimatedMinutes],
      ["wordCount", meta.wordCount, actualWordCount],
      ["questionCount", meta.questionCount, passage.questions.length],
    ];
    for (const [field, expected, actual] of metaChecks) {
      if (expected !== actual) {
        throw new Error(
          `[${meta.id}] index.json field "${field}" (${String(
            expected
          )}) does not match passage JSON (${String(actual)})`
        );
      }
    }

    if (!ICON_SET.has(passage.icon)) {
      throw new Error(
        `[${meta.id}] Unsupported icon "${passage.icon}" (not in VocabIllustration)`
      );
    }

    const expectedTargetIds = passage.glosses.map((g) => g.lexemeId);
    if (
      JSON.stringify(meta.targetLexemeIds) !== JSON.stringify(expectedTargetIds)
    ) {
      throw new Error(
        `[${meta.id}] index.json targetLexemeIds do not match passage glosses`
      );
    }

    const fullText = passage.paragraphs.join(" ");
    const seenGlossIds = new Set<string>();

    for (const gloss of passage.glosses) {
      if (!validLexemeIds.has(gloss.lexemeId)) {
        throw new Error(
          `[${meta.id}] Unknown gloss lexemeId "${gloss.lexemeId}" (not in core lexemes or packs)`
        );
      }
      if (seenGlossIds.has(gloss.lexemeId)) {
        throw new Error(
          `[${meta.id}] Duplicate gloss lexemeId "${gloss.lexemeId}"`
        );
      }
      seenGlossIds.add(gloss.lexemeId);

      if (RAW_IPA_RE.test(gloss.phoneticHintAz)) {
        throw new Error(
          `[${meta.id} / ${gloss.lexemeId}] Raw IPA in phoneticHintAz: "${gloss.phoneticHintAz}"`
        );
      }

      const boundaryRe = new RegExp(
        `(?<![A-Za-z])${escapeRegex(gloss.wordEn)}(?![A-Za-z])`,
        "i"
      );
      if (!boundaryRe.test(fullText)) {
        throw new Error(
          `[${meta.id}] Gloss wordEn "${gloss.wordEn}" not found on whole-word boundary inside passage paragraphs`
        );
      }
    }

    const seenQIds = new Set<string>();
    for (const q of passage.questions) {
      totalQuestions += 1;
      if (seenQIds.has(q.id)) {
        throw new Error(`[${meta.id}] Duplicate question id "${q.id}"`);
      }
      seenQIds.add(q.id);

      for (const tid of q.targetLexemeIds ?? []) {
        if (!validLexemeIds.has(tid)) {
          throw new Error(
            `[${meta.id} / ${q.id}] Unknown targetLexemeId "${tid}"`
          );
        }
      }

      if (q.type === "multiple_choice" || q.type === "paraphrase_match") {
        if (new Set(q.options).size !== 4) {
          throw new Error(`[${meta.id} / ${q.id}] Duplicate options`);
        }
        if (!q.options.includes(q.correctAnswer)) {
          throw new Error(
            `[${meta.id} / ${q.id}] correctAnswer "${q.correctAnswer}" not in options`
          );
        }
      }

      if (q.type === "paraphrase_match") {
        if (!fullText.toLowerCase().includes(q.passageQuoteEn.toLowerCase())) {
          throw new Error(
            `[${meta.id} / ${q.id}] passageQuoteEn "${q.passageQuoteEn}" not found in passage`
          );
        }
      }

      if (q.type === "gap_summary") {
        const res = gradeAnswer(q.correctAnswer, q.correctAnswer, {
          targetLanguage: "en",
          acceptedAnswers: q.acceptedAnswers,
        });
        if (!res.isCorrect) {
          throw new Error(
            `[${meta.id} / ${q.id}] gap_summary correctAnswer failed gradeAnswer`
          );
        }
        for (const alt of q.acceptedAnswers ?? []) {
          const altRes = gradeAnswer(alt, q.correctAnswer, {
            targetLanguage: "en",
            acceptedAnswers: q.acceptedAnswers,
          });
          if (!altRes.isCorrect) {
            throw new Error(
              `[${meta.id} / ${q.id}] gap_summary acceptedAnswer "${alt}" failed gradeAnswer`
            );
          }
        }
      }
    }

    console.log(
      `  ✓ ${passage.id} (${passage.cefrLevel}): ${actualWordCount} words, ${passage.glosses.length} glosses, ${passage.questions.length} questions`
    );
  }

  console.log(
    `✅ All ${catalog.length} reading & listening passages passed (${totalQuestions} IELTS questions)!`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
