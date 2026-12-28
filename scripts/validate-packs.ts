import fs from "node:fs";
import path from "node:path";
import { VocabPackMetaSchema, VocabPackSchema } from "../src/lib/packSchema";
import { buildPackSessionExercises, loadVocabPack } from "../src/lib/packs";
import { ExerciseSchema, LexemeSchema } from "../src/lib/schema";
import { gradeAnswer, normalizeText } from "../src/lib/grader";
import { SUPPORTED_VOCAB_ICONS } from "../src/components/VocabIllustration";

const ROOT = path.resolve(__dirname, "..");
const PACKS_DIR = path.join(ROOT, "content", "packs");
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
  console.log("🔍 Validating Bülbül thematic vocabulary packs...");

  const coreLexemes = LexemeSchema.array().parse(
    readJson(path.join(ROOT, "content", "lexemes.json"))
  );
  const coreIds = new Set(coreLexemes.map((l) => l.id));
  const coreEnSet = new Set(
    coreLexemes.map((l) => normalizeText(l.en, "en"))
  );

  const indexRaw = readJson(path.join(PACKS_DIR, "index.json"));
  const catalog = VocabPackMetaSchema.array().parse(indexRaw);

  const diskPackFiles = fs
    .readdirSync(PACKS_DIR)
    .filter((f) => f.endsWith(".json") && f !== "index.json")
    .sort();

  const catalogFiles = catalog.map((m) => `${m.id}.json`).sort();
  if (JSON.stringify(diskPackFiles) !== JSON.stringify(catalogFiles)) {
    throw new Error(
      `Catalog/file mismatch! disk=${JSON.stringify(
        diskPackFiles
      )} vs index=${JSON.stringify(catalogFiles)}`
    );
  }

  const seenPackIds = new Set<string>();
  const seenWordIds = new Set<string>();
  const seenPackEn = new Map<string, string>();
  let totalWords = 0;

  for (const meta of catalog) {
    if (seenPackIds.has(meta.id)) {
      throw new Error(`Duplicate pack id "${meta.id}" in index.json`);
    }
    seenPackIds.add(meta.id);

    const loaded = await loadVocabPack(meta.id);
    if (!loaded) {
      throw new Error(
        `[${meta.id}] Missing loader entry in PACK_LOADERS inside src/lib/packs.ts`
      );
    }

    const packPath = path.join(PACKS_DIR, `${meta.id}.json`);
    const pack = VocabPackSchema.parse(readJson(packPath));

    // Check catalog metadata parity
    const metaChecks: Array<[string, unknown, unknown]> = [
      ["id", meta.id, pack.id],
      ["cefrLevel", meta.cefrLevel, pack.cefrLevel],
      ["isBonus", meta.isBonus, pack.isBonus],
      ["titleAz", meta.titleAz, pack.titleAz],
      ["titleEn", meta.titleEn, pack.titleEn],
      ["descriptionAz", meta.descriptionAz, pack.descriptionAz],
      ["theme", meta.theme, pack.theme],
      ["icon", meta.icon, pack.icon],
      ["ieltsBandHintAz", meta.ieltsBandHintAz, pack.ieltsBandHintAz],
      ["wordCount", meta.wordCount, pack.words.length],
    ];
    for (const [field, expected, actual] of metaChecks) {
      if (expected !== actual) {
        throw new Error(
          `[${meta.id}] index.json field "${field}" (${String(
            expected
          )}) does not match pack JSON (${String(actual)})`
        );
      }
    }

    const actualWordIds = pack.words.map((w) => w.id);
    if (JSON.stringify(meta.wordIds) !== JSON.stringify(actualWordIds)) {
      throw new Error(`[${meta.id}] index.json wordIds do not match pack JSON`);
    }

    if (!ICON_SET.has(pack.icon)) {
      throw new Error(
        `[${meta.id}] Unsupported pack icon "${pack.icon}" (not in VocabIllustration)`
      );
    }

    for (const word of pack.words) {
      totalWords += 1;

      if (coreIds.has(word.id)) {
        throw new Error(
          `[${pack.id} / ${word.id}] Collides with core lexeme ID`
        );
      }
      if (seenWordIds.has(word.id)) {
        throw new Error(`[${pack.id} / ${word.id}] Duplicate pack lexeme ID`);
      }
      seenWordIds.add(word.id);

      const normEn = normalizeText(word.en, "en");
      if (coreEnSet.has(normEn)) {
        throw new Error(
          `[${pack.id} / ${word.id}] Headword "${word.en}" already exists in content/lexemes.json`
        );
      }
      const prevPack = seenPackEn.get(normEn);
      if (prevPack) {
        throw new Error(
          `[${pack.id} / ${word.id}] Duplicate headword "${word.en}" (also in ${prevPack})`
        );
      }
      seenPackEn.set(normEn, `${pack.id}/${word.id}`);

      if (!ICON_SET.has(word.icon)) {
        throw new Error(
          `[${pack.id} / ${word.id}] Unsupported icon "${word.icon}" (not in VocabIllustration)`
        );
      }

      if (RAW_IPA_RE.test(word.phoneticHintAz)) {
        throw new Error(
          `[${pack.id} / ${word.id}] Raw IPA symbol in phoneticHintAz: "${word.phoneticHintAz}"`
        );
      }

      // Check whole-word Azerbaijani translation spoilers outside «...»
      const prose = word.phoneticHintAz
        .replace(/«[^»]*»/g, " ")
        .toLocaleLowerCase("az");
      const ansParts = word.az
        .split(/\s+və\s+|[/,;—–-]/)
        .map((part) =>
          part.replace(/\(.*?\)/g, "").trim().toLocaleLowerCase("az")
        )
        .filter((part) => part.length >= 3);

      for (const part of ansParts) {
        const escaped = part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const re = new RegExp(`(?<![a-zəğıöüşç])${escaped}(?![a-zəğıöüşç])`, "i");
        if (re.test(prose)) {
          throw new Error(
            `[${pack.id} / ${word.id}] phoneticHintAz leaks "${part}" outside «...»: "${word.phoneticHintAz}"`
          );
        }
      }

      const escapedCloze = word.clozeBlankEn.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );
      const clozeBoundaryRe = new RegExp(
        `(?<![A-Za-z])${escapedCloze}(?![A-Za-z])`
      );
      if (
        word.clozeBlankEn.trim().length === 0 ||
        !clozeBoundaryRe.test(word.exampleEn)
      ) {
        throw new Error(
          `[${pack.id} / ${word.id}] clozeBlankEn "${word.clozeBlankEn}" not found on whole-word boundary inside exampleEn "${word.exampleEn}"`
        );
      }

      // Verify acceptedEn has no duplicates after normalization
      if (word.acceptedEn && word.acceptedEn.length > 0) {
        const seenAns = new Set<string>([normEn]);
        for (const alt of word.acceptedEn) {
          const normAlt = normalizeText(alt, "en");
          if (seenAns.has(normAlt)) {
            throw new Error(
              `[${pack.id} / ${word.id}] Redundant acceptedEn "${alt}" duplicates an existing answer after normalization`
            );
          }
          seenAns.add(normAlt);
        }
      }
    }

    // Smoke-test exercise generation & grading for learn_new and mixed modes
    for (const mode of ["learn_new", "mixed"] as const) {
      const exercises = buildPackSessionExercises(pack, {
        mode,
        sessionSize: 5,
        seed: `validate-${pack.id}-${mode}`,
      });
      if (exercises.length === 0) {
        throw new Error(
          `[${pack.id}] buildPackSessionExercises(${mode}) returned 0 exercises`
        );
      }
      for (const rawEx of exercises) {
        const ex = ExerciseSchema.parse(rawEx);
        if (ex.type === "type_answer") {
          const canonicalRes = gradeAnswer(ex.correctAnswer, ex.correctAnswer, {
            targetLanguage: "en",
            acceptedAnswers: ex.acceptedAnswers,
          });
          if (!canonicalRes.isCorrect) {
            throw new Error(
              `[${pack.id} / ${ex.id}] Canonical answer failed gradeAnswer`
            );
          }
          for (const alt of ex.acceptedAnswers ?? []) {
            const altRes = gradeAnswer(alt, ex.correctAnswer, {
              targetLanguage: "en",
              acceptedAnswers: ex.acceptedAnswers,
            });
            if (!altRes.isCorrect) {
              throw new Error(
                `[${pack.id} / ${ex.id}] acceptedAnswer "${alt}" failed gradeAnswer`
              );
            }
          }
        }
      }
    }

    console.log(
      `  ✓ ${pack.id} (${pack.cefrLevel}): ${pack.words.length} net-new words validated`
    );
  }

  console.log(
    `✅ All ${catalog.length} thematic vocabulary packs passed (${totalWords} net-new words, 0 collisions)!`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
