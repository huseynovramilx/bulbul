import fs from "node:fs";
import path from "node:path";
import {
  LexemeSchema,
  PlacementTestSchema,
  UnitSchema,
  type Exercise,
} from "../src/lib/schema";
import { gradeAnswer } from "../src/lib/grader";

const ROOT = path.resolve(__dirname, "..");

function readJson(relPath: string): unknown {
  const fullPath = path.join(ROOT, relPath);
  const raw = fs.readFileSync(fullPath, "utf8");

  // Guard against accidental Cyrillic lookalike characters in az-Latn text
  if (/[\u0400-\u04FF]/.test(raw)) {
    throw new Error(`Cyrillic characters detected in ${relPath}! Must be 100% az-Latn / English.`);
  }

  return JSON.parse(raw);
}

function stripPunctKeepContraction(s: string, lang: "en" | "az"): string {
  const unified = s.replace(/[\u2018\u2019\u02BC`´]/g, "'");
  const lowered = lang === "az" ? unified.toLocaleLowerCase("az") : unified.toLowerCase();
  return lowered
    .replace(/[.,!?;:()[\]{}/\\—–\-…"]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function canBuildFromTiles(
  correctSentence: string,
  tiles: string[],
  lang: "en" | "az"
): { ok: boolean; missingToken?: string; distractorCount: number } {
  const targetTokens = stripPunctKeepContraction(correctSentence, lang)
    .split(" ")
    .filter(Boolean);

  const pool = tiles.map((t) => stripPunctKeepContraction(t, lang));

  for (const tok of targetTokens) {
    const idx = pool.indexOf(tok);
    if (idx === -1) {
      return { ok: false, missingToken: tok, distractorCount: 0 };
    }
    pool.splice(idx, 1);
  }

  return { ok: true, distractorCount: pool.length };
}

function validateOAndOnunDisambiguation(ex: Exercise, lessonId: string): void {
  if (ex.type !== "word_bank" && ex.type !== "type_answer") return;
  if (ex.direction !== "az_to_en") return;

  const hasAmbiguousAzPronoun = /(^|[\s«"(])(o|onun)([\s,.:;?!»")']|$)/i.test(ex.prompt);
  if (!hasAmbiguousAzPronoun) return;

  const combinedContext = `${ex.prompt} ${ex.contextHintAz ?? ""}`;
  const hasDisambiguation =
    /(kişi|qadın|əşya|heyvan|murad|leyla|kamran|nigar|yumurta|alma|kitab|pişik)/i.test(
      combinedContext
    );

  if (!hasDisambiguation) {
    throw new Error(
      `[${lessonId} / ${ex.id}] Ambiguous Azerbaijani 'o' or 'onun' in az_to_en prompt "${ex.prompt}" without gender/persona disambiguation!`
    );
  }
}

function main() {
  console.log("🔍 Validating Bülbül curriculum...");

  // 1. Validate lexemes
  const lexemes = LexemeSchema.array().parse(readJson("content/lexemes.json"));
  const lexemeIds = new Set<string>();
  for (const lex of lexemes) {
    if (lexemeIds.has(lex.id)) {
      throw new Error(`Duplicate lexeme ID: ${lex.id}`);
    }
    lexemeIds.add(lex.id);
  }
  console.log(`  ✓ Validated ${lexemes.length} unique lexemes`);

  // 2. Validate placement test
  const placement = PlacementTestSchema.parse(readJson("content/placement-test.json"));
  for (const q of placement.questions) {
    if (!q.options.includes(q.correctAnswer)) {
      throw new Error(`Placement question ${q.id} correctAnswer not in options!`);
    }
  }
  console.log(`  ✓ Validated ${placement.questions.length}-question placement check`);

  // 3. Validate 3 units = 15 lessons
  const unitFiles = [
    "content/units/unit-01.json",
    "content/units/unit-02.json",
    "content/units/unit-03.json",
  ];

  const exerciseIds = new Set<string>();
  const exerciseTypeCounts: Record<string, number> = {
    multiple_choice_intro: 0,
    word_bank: 0,
    listen_and_build: 0,
    match_pairs: 0,
    fill_blank: 0,
    type_answer: 0,
  };

  let totalLessons = 0;
  let totalExercises = 0;

  unitFiles.forEach((file, idx) => {
    const unit = UnitSchema.parse(readJson(file));
    if (unit.number !== idx + 1) {
      throw new Error(`${file}: expected unit.number=${idx + 1}, got ${unit.number}`);
    }

    for (const lesson of unit.lessons) {
      totalLessons += 1;

      for (const ex of lesson.exercises) {
        totalExercises += 1;
        if (exerciseIds.has(ex.id)) {
          throw new Error(`Duplicate exercise ID: ${ex.id}`);
        }
        exerciseIds.add(ex.id);
        exerciseTypeCounts[ex.type] = (exerciseTypeCounts[ex.type] ?? 0) + 1;

        for (const lid of ex.lexemeIds) {
          if (!lexemeIds.has(lid)) {
            throw new Error(
              `[${lesson.id} / ${ex.id}] Unknown lexemeId "${lid}" (not in content/lexemes.json)`
            );
          }
        }

        if (ex.type === "multiple_choice_intro") {
          if (!ex.options.includes(ex.correctAnswer)) {
            throw new Error(`[${lesson.id} / ${ex.id}] correctAnswer not found in options`);
          }
        }

        if (ex.type === "fill_blank") {
          if (!ex.options.includes(ex.correctAnswer)) {
            throw new Error(`[${lesson.id} / ${ex.id}] correctAnswer not found in options`);
          }
        }

        if (ex.type === "word_bank") {
          const targetLang = ex.direction === "az_to_en" ? "en" : "az";
          const check = canBuildFromTiles(ex.correctSentence, ex.tiles, targetLang);
          if (!check.ok) {
            throw new Error(
              `[${lesson.id} / ${ex.id}] Cannot build "${ex.correctSentence}" from tiles! Missing token: "${check.missingToken}"`
            );
          }
          if (check.distractorCount < 2) {
            throw new Error(
              `[${lesson.id} / ${ex.id}] Expected at least 2 distractor tiles, got ${check.distractorCount}`
            );
          }
          const selfGrade = gradeAnswer(ex.correctSentence, ex.correctSentence, {
            targetLanguage: targetLang,
            acceptedAnswers: ex.acceptedAnswers,
          });
          if (!selfGrade.isCorrect) {
            throw new Error(`[${lesson.id} / ${ex.id}] Self-grade failed!`);
          }
        }

        if (ex.type === "listen_and_build") {
          const check = canBuildFromTiles(ex.correctSentence, ex.tiles, "en");
          if (!check.ok) {
            throw new Error(
              `[${lesson.id} / ${ex.id}] Cannot build "${ex.correctSentence}" from tiles! Missing token: "${check.missingToken}"`
            );
          }
          if (check.distractorCount < 2) {
            throw new Error(
              `[${lesson.id} / ${ex.id}] Expected at least 2 distractor tiles, got ${check.distractorCount}`
            );
          }
        }

        validateOAndOnunDisambiguation(ex, lesson.id);
      }
    }
  });

  for (const [type, count] of Object.entries(exerciseTypeCounts)) {
    if (count === 0) {
      throw new Error(`Exercise type "${type}" has 0 instances across curriculum!`);
    }
  }

  console.log(
    `  ✓ Validated 3 units, ${totalLessons} lessons, and ${totalExercises} exercises!`
  );
  console.log("  ✓ Exercise distribution:", exerciseTypeCounts);
  console.log("✅ All curriculum checks passed!");
}

main();
