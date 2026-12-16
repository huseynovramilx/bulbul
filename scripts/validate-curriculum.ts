import fs from "node:fs";
import path from "node:path";
import {
  CEFR_LEVEL_VALUES,
  LexemeSchema,
  PlacementTestSchema,
  UnitSchema,
  type Exercise,
} from "../src/lib/schema";
import { gradeAnswer, normalizeText } from "../src/lib/grader";
import { SUPPORTED_VOCAB_ICONS } from "../src/components/VocabIllustration";

const ROOT = path.resolve(__dirname, "..");

function readJson(relPath: string): unknown {
  const fullPath = path.join(ROOT, relPath);
  const raw = fs.readFileSync(fullPath, "utf8");

  // Guard against accidental Cyrillic lookalike characters in az-Latn text
  if (/[\u0400-\u04FF]/.test(raw)) {
    throw new Error(
      `Cyrillic characters detected in ${relPath}! Must be 100% az-Latn / English.`
    );
  }

  return JSON.parse(raw);
}

function discoverUnitFiles(): string[] {
  const unitsDir = path.join(ROOT, "content", "units");
  return fs
    .readdirSync(unitsDir)
    .filter((f) => /^unit-\d+\.json$/.test(f))
    .sort()
    .map((f) => path.join("content", "units", f));
}

function stripPunctKeepContraction(s: string, lang: "en" | "az"): string {
  const unified = s.replace(/[\u2018\u2019\u02BC`´]/g, "'");
  const lowered =
    lang === "az" ? unified.toLocaleLowerCase("az") : unified.toLowerCase();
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

  const hasAmbiguousAzPronoun = /(^|[\s«"(])(o|onun|onu|ona)([\s,.:;?!»")']|$)/i.test(
    ex.prompt
  );
  if (!hasAmbiguousAzPronoun) return;

  const combinedContext = `${ex.prompt} ${ex.contextHintAz ?? ""}`;
  const hasDisambiguation =
    /(kişi|qadın|əşya|heyvan|uzaq|murad|leyla|kamran|nigar|yumurta|alma|kitab|pişik|otel|avtobus|bilet|geyim|paltar|köynək|gödəkçə|ayaqqabı|dərman|kompüter|məktub|uçuş|muzey|hekayə|film|iş|ofis|şirkət|yemək|şorba)/i.test(
      combinedContext
    );

  if (!hasDisambiguation) {
    throw new Error(
      `[${lessonId} / ${ex.id}] Ambiguous Azerbaijani 'o/onun' in az_to_en prompt "${ex.prompt}" without gender/persona disambiguation!`
    );
  }
}

function assertNoStrayEnglishNot(text: string | undefined, label: string): void {
  if (!text) return;
  if (/\bNOT\b/.test(text)) {
    throw new Error(
      `[${label}] Stray English uppercase "NOT" found inside Azerbaijani text: "${text}"`
    );
  }
}

const RAW_IPA_IN_RESPELLING_RE = /[ðθʃʒŋæʌɔʊɪɜɑ]/;

function extractGuillemetQuotes(text: string): string[] {
  return Array.from(text.matchAll(/«([^»]+)»/g), (m) => m[1]);
}

function assertNoRawIpaInRespelling(text: string | undefined, label: string): void {
  if (!text) return;
  for (const quote of extractGuillemetQuotes(text)) {
    if (RAW_IPA_IN_RESPELLING_RE.test(quote)) {
      throw new Error(
        `[${label}] Raw IPA symbol found inside «${quote}» phonetic respelling: "${text}"`
      );
    }
  }
}

function assertNoSchwaToAzAeConflation(
  ipa: string,
  phoneticHintAz: string,
  label: string
): void {
  if (ipa.includes("æ")) return;
  const quotes = extractGuillemetQuotes(phoneticHintAz);
  quotes.forEach((quote, idx) => {
    const isRespellingQuote = idx === 0 || /[-:]/.test(quote);
    if (isRespellingQuote && /[əƏ]/.test(quote)) {
      throw new Error(
        `[${label}] Schwa/non-TRAP IPA ${ipa} conflated with Azerbaijani «ə» in «${quote}»: "${phoneticHintAz}"`
      );
    }
  });
}

function main() {
  console.log("🔍 Validating Bülbül curriculum...");

  const supportedIcons = new Set(SUPPORTED_VOCAB_ICONS);

  // 1. Validate lexemes
  const lexemes = LexemeSchema.array().parse(readJson("content/lexemes.json"));
  const lexemeMap = new Map<string, (typeof lexemes)[number]>();
  for (const lex of lexemes) {
    if (lexemeMap.has(lex.id)) {
      throw new Error(`Duplicate lexeme ID: ${lex.id}`);
    }
    if (!supportedIcons.has(lex.icon)) {
      throw new Error(`Lexeme "${lex.id}" uses unsupported icon "${lex.icon}"!`);
    }
    if (!lex.ipa) {
      throw new Error(`Lexeme "${lex.id}" is missing IPA pronunciation!`);
    }
    if (!lex.phoneticHintAz) {
      throw new Error(`Lexeme "${lex.id}" is missing phoneticHintAz!`);
    }
    assertNoStrayEnglishNot(lex.phoneticHintAz, `lexeme:${lex.id}`);
    assertNoRawIpaInRespelling(lex.phoneticHintAz, `lexeme:${lex.id}`);
    assertNoSchwaToAzAeConflation(lex.ipa, lex.phoneticHintAz, `lexeme:${lex.id}`);
    lexemeMap.set(lex.id, lex);
  }
  console.log(`  ✓ Validated ${lexemes.length} unique lexemes (all with IPA, hints, & icons)`);

  // 2. Discover & validate all units dynamically
  const unitFiles = discoverUnitFiles();
  if (unitFiles.length === 0) {
    throw new Error("No content/units/unit-*.json files found!");
  }

  // 3. Validate placement test
  const placement = PlacementTestSchema.parse(
    readJson("content/placement-test.json")
  );
  for (const q of placement.questions) {
    if (!q.options.includes(q.correctAnswer)) {
      throw new Error(
        `Placement question ${q.id} correctAnswer not in options!`
      );
    }
    if (q.difficultyUnit > unitFiles.length) {
      throw new Error(
        `Placement question ${q.id} references difficultyUnit=${q.difficultyUnit}, but only ${unitFiles.length} units exist!`
      );
    }
    assertNoStrayEnglishNot(q.explanationAz, `placement:${q.id}`);
  }
  console.log(
    `  ✓ Validated ${placement.questions.length}-question placement check`
  );

  const exerciseIds = new Set<string>();
  const exerciseTypeCounts: Record<string, number> = {
    multiple_choice_intro: 0,
    word_bank: 0,
    listen_and_build: 0,
    match_pairs: 0,
    fill_blank: 0,
    type_answer: 0,
  };
  const lexemeUsageCounts = new Map<string, number>();
  const lexemeActiveRecallCounts = new Map<string, number>();
  const lexemeFirstUnit = new Map<string, number>();
  const lexemeFirstAppearance = new Map<
    string,
    { lessonId: string; exerciseId: string; type: Exercise["type"] }
  >();

  let totalLessons = 0;
  let totalExercises = 0;
  let prevCefrIndex = -1;

  unitFiles.forEach((file, idx) => {
    const unit = UnitSchema.parse(readJson(file));
    if (unit.number !== idx + 1) {
      throw new Error(
        `${file}: expected unit.number=${idx + 1}, got ${unit.number}`
      );
    }

    const cefrIdx = CEFR_LEVEL_VALUES.indexOf(unit.cefrLevel);
    if (cefrIdx < prevCefrIndex) {
      throw new Error(
        `${file}: unit.cefrLevel="${unit.cefrLevel}" regresses below previous unit CEFR level "${CEFR_LEVEL_VALUES[prevCefrIndex]}"!`
      );
    }
    prevCefrIndex = cefrIdx;

    for (const sec of unit.grammarTip.sections) {
      assertNoStrayEnglishNot(sec.explanationAz, `unit-${unit.number}:grammarTip`);
      assertNoStrayEnglishNot(sec.phoneticNoteAz, `unit-${unit.number}:grammarTip`);
      assertNoRawIpaInRespelling(sec.phoneticNoteAz, `unit-${unit.number}:grammarTip`);
      for (const pair of sec.contrastPairs) {
        assertNoStrayEnglishNot(pair.noteAz, `unit-${unit.number}:grammarTip`);
      }
    }

    for (const lesson of unit.lessons) {
      totalLessons += 1;
      const expectedPrefix = `${unit.number}-`;
      if (!lesson.id.startsWith(expectedPrefix)) {
        throw new Error(
          `${file}: lesson "${lesson.id}" does not match unit ${unit.number}`
        );
      }

      for (const ex of lesson.exercises) {
        totalExercises += 1;
        if (exerciseIds.has(ex.id)) {
          throw new Error(`Duplicate exercise ID: ${ex.id}`);
        }
        exerciseIds.add(ex.id);
        exerciseTypeCounts[ex.type] = (exerciseTypeCounts[ex.type] ?? 0) + 1;

        assertNoStrayEnglishNot(ex.explanationAz, `${lesson.id}/${ex.id}`);

        const isActiveRecall =
          ex.type === "word_bank" ||
          ex.type === "listen_and_build" ||
          ex.type === "fill_blank" ||
          ex.type === "type_answer";

        for (const lid of ex.lexemeIds) {
          if (!lexemeMap.has(lid)) {
            throw new Error(
              `[${lesson.id} / ${ex.id}] Unknown lexemeId "${lid}" (not in content/lexemes.json)`
            );
          }
          lexemeUsageCounts.set(lid, (lexemeUsageCounts.get(lid) ?? 0) + 1);
          if (isActiveRecall) {
            lexemeActiveRecallCounts.set(
              lid,
              (lexemeActiveRecallCounts.get(lid) ?? 0) + 1
            );
          }
          if (!lexemeFirstUnit.has(lid)) {
            lexemeFirstUnit.set(lid, unit.number);
          }
          if (!lexemeFirstAppearance.has(lid)) {
            lexemeFirstAppearance.set(lid, {
              lessonId: lesson.id,
              exerciseId: ex.id,
              type: ex.type,
            });
          }
        }

        if (ex.type === "multiple_choice_intro") {
          if (!supportedIcons.has(ex.icon)) {
            throw new Error(
              `[${lesson.id} / ${ex.id}] Unsupported icon "${ex.icon}"`
            );
          }
          if (!ex.phoneticHintAz || !ex.phoneticHintAz.trim()) {
            throw new Error(
              `[${lesson.id} / ${ex.id}] multiple_choice_intro is missing phoneticHintAz!`
            );
          }
          assertNoRawIpaInRespelling(
            ex.phoneticHintAz,
            `${lesson.id}/${ex.id}`
          );
          if (!ex.options.includes(ex.correctAnswer)) {
            throw new Error(
              `[${lesson.id} / ${ex.id}] correctAnswer not found in options`
            );
          }
        }

        if (ex.type === "fill_blank") {
          if (!ex.options.includes(ex.correctAnswer)) {
            throw new Error(
              `[${lesson.id} / ${ex.id}] correctAnswer not found in options`
            );
          }
        }

        if (ex.type === "match_pairs") {
          for (const pair of ex.pairs) {
            if (pair.lexemeId) {
              if (!lexemeMap.has(pair.lexemeId)) {
                throw new Error(
                  `[${lesson.id} / ${ex.id}] Pair ${pair.id} references unknown lexemeId "${pair.lexemeId}"`
                );
              }
              if (!ex.lexemeIds.includes(pair.lexemeId)) {
                throw new Error(
                  `[${lesson.id} / ${ex.id}] Pair ${pair.id} lexemeId "${pair.lexemeId}" must be listed in exercise.lexemeIds`
                );
              }
            }
          }
        }

        if (ex.type === "word_bank") {
          const targetLang = ex.direction === "az_to_en" ? "en" : "az";
          const check = canBuildFromTiles(
            ex.correctSentence,
            ex.tiles,
            targetLang
          );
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
          const selfGrade = gradeAnswer(
            ex.correctSentence,
            ex.correctSentence,
            {
              targetLanguage: targetLang,
              acceptedAnswers: ex.acceptedAnswers,
            }
          );
          if (!selfGrade.isCorrect) {
            throw new Error(`[${lesson.id} / ${ex.id}] Self-grade failed!`);
          }
          if (ex.acceptedAnswers) {
            const normPrimary = normalizeText(ex.correctSentence, targetLang);
            for (const alt of ex.acceptedAnswers) {
              if (normalizeText(alt, targetLang) === normPrimary) {
                throw new Error(
                  `[${lesson.id} / ${ex.id}] Redundant acceptedAnswer "${alt}" duplicates primary "${ex.correctSentence}" after normalization`
                );
              }
              const altCheck = canBuildFromTiles(alt, ex.tiles, targetLang);
              if (!altCheck.ok) {
                throw new Error(
                  `[${lesson.id} / ${ex.id}] Unreachable word_bank acceptedAnswer "${alt}" (missing tile "${altCheck.missingToken}")`
                );
              }
            }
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

        if (ex.type === "type_answer") {
          const targetLang = ex.direction === "az_to_en" ? "en" : "az";
          const selfGrade = gradeAnswer(ex.correctAnswer, ex.correctAnswer, {
            targetLanguage: targetLang,
            acceptedAnswers: ex.acceptedAnswers,
          });
          if (!selfGrade.isCorrect) {
            throw new Error(`[${lesson.id} / ${ex.id}] Self-grade failed!`);
          }
          if (ex.acceptedAnswers) {
            const seenNorms = new Set([
              normalizeText(ex.correctAnswer, targetLang),
            ]);
            for (const alt of ex.acceptedAnswers) {
              const normAlt = normalizeText(alt, targetLang);
              if (seenNorms.has(normAlt)) {
                throw new Error(
                  `[${lesson.id} / ${ex.id}] Redundant acceptedAnswer "${alt}" duplicates an existing answer after normalization`
                );
              }
              seenNorms.add(normAlt);
              const altGrade = gradeAnswer(alt, ex.correctAnswer, {
                targetLanguage: targetLang,
                acceptedAnswers: ex.acceptedAnswers,
              });
              if (!altGrade.isCorrect) {
                throw new Error(
                  `[${lesson.id} / ${ex.id}] acceptedAnswer "${alt}" failed self-grade!`
                );
              }
            }
          }
        }

        validateOAndOnunDisambiguation(ex, lesson.id);
      }
    }
  });

  // 4. Verify lexeme coverage, intro-before-test ordering, active recall & unit ordering
  for (const lex of lexemes) {
    const count = lexemeUsageCounts.get(lex.id) ?? 0;
    if (count < 2) {
      throw new Error(
        `Lexeme "${lex.id}" (${lex.en}) appears in only ${count} exercise(s) — minimum 2 required for SRS!`
      );
    }
    const activeCount = lexemeActiveRecallCounts.get(lex.id) ?? 0;
    if (activeCount < 1) {
      throw new Error(
        `Lexeme "${lex.id}" (${lex.en}) has 0 active-recall exercises (word_bank / listen_and_build / fill_blank / type_answer)!`
      );
    }
    const firstApp = lexemeFirstAppearance.get(lex.id);
    if (!firstApp || firstApp.type !== "multiple_choice_intro") {
      throw new Error(
        `Lexeme "${lex.id}" (${lex.en}) is tested in ${firstApp?.lessonId}/${firstApp?.exerciseId} (${firstApp?.type}) before being introduced via multiple_choice_intro!`
      );
    }
    const firstUnit = lexemeFirstUnit.get(lex.id)!;
    if (firstUnit < lex.unit) {
      throw new Error(
        `Lexeme "${lex.id}" (${lex.en}) is tagged unit=${lex.unit}, but first appears earlier in unit ${firstUnit}!`
      );
    }
  }

  for (const [type, count] of Object.entries(exerciseTypeCounts)) {
    if (count === 0) {
      throw new Error(
        `Exercise type "${type}" has 0 instances across curriculum!`
      );
    }
  }

  console.log(
    `  ✓ Validated ${unitFiles.length} units, ${totalLessons} lessons, and ${totalExercises} exercises!`
  );
  console.log("  ✓ Exercise distribution:", exerciseTypeCounts);
  console.log("✅ All curriculum checks passed!");
}

main();
