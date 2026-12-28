import { describe, expect, it } from "vitest";
import {
  buildCombinedSrsExercises,
  buildPackSessionExercises,
  computePackCatalogProgress,
  getRecommendedPacksForCefr,
  isPackLexemeId,
  loadPacksForLexemeIds,
  loadVocabPack,
  PACK_ID_BY_LEXEME_ID,
  TOTAL_PACK_WORDS,
  VOCAB_PACK_CATALOG,
} from "./packs";
import { ExerciseSchema } from "./schema";
import { gradeAnswer } from "./grader";
import { createInitialSrsState, type LexemeSrsState, updateSm2 } from "./srs";

describe("Thematic Vocabulary Packs (packs.ts)", () => {
  it("loads catalog metadata for all 41 packs totaling 2,050 net-new words", () => {
    expect(VOCAB_PACK_CATALOG.length).toBe(41);
    expect(TOTAL_PACK_WORDS).toBe(2050);
    expect(Object.keys(PACK_ID_BY_LEXEME_ID).length).toBe(2050);
    expect(VOCAB_PACK_CATALOG.map((p) => p.id)).toEqual([
      "a2-home-everyday",
      "a2-food-cooking",
      "a2-city-transport",
      "a2-health-body",
      "a2-clothes-shopping",
      "a2-nature-hobbies",
      "b1-phrasal-verbs",
      "b1-work-career",
      "b1-education-study",
      "b1-travel-culture",
      "b1-tech-digital",
      "b1-feelings-people",
      "b2-ielts-environment",
      "b2-ielts-economy",
      "b2-ielts-government",
      "b2-ielts-health",
      "b2-ielts-science",
      "b2-ielts-society",
      "b2-ielts-crime-justice",
      "b2-ielts-urban-housing",
      "b2-academic-verbs",
      "b2-ielts-linking-hedging",
      "b2-business-leadership",
      "b2-ielts-arts-culture",
      "b2-ielts-psychology",
      "b2-ielts-education-research",
      "b2-idioms-speaking",
      "b2-collocations-writing",
      "c1-data-trends",
      "c1-academic-argument",
      "c1-precise-adjectives",
      "c1-formal-verbs-nouns",
      "c1-global-politics",
      "c1-finance-markets",
      "c1-law-ethics",
      "c1-ai-future-work",
      "c1-climate-sustainability",
      "c1-medicine-bioethics",
      "c1-media-rhetoric",
      "c1-sociology-demographics",
      "c1-phrasal-verbs-advanced",
    ]);
    expect(isPackLexemeId("vlex_home_kitchen")).toBe(true);
    expect(isPackLexemeId("vlex_acv_allocate")).toBe(true);
    expect(isPackLexemeId("vlex_col_pose_a_threat")).toBe(true);
    expect(isPackLexemeId("vlex_dat_trajectory")).toBe(true);
    expect(isPackLexemeId("lex_hello")).toBe(false);
  });

  it("lazily loads and validates all 41 packs and keeps hints clean of raw IPA, spoilers, and mid-word clozes", async () => {
    const rawIpaRe = /[ðθʃʒŋæʌɔʊɪɜɑ]/;

    for (const meta of VOCAB_PACK_CATALOG) {
      const pack = await loadVocabPack(meta.id);
      expect(pack, `missing loader for ${meta.id}`).not.toBeNull();
      expect(pack!.words.length).toBe(50);

      for (const word of pack!.words) {
        expect(PACK_ID_BY_LEXEME_ID[word.id]).toBe(meta.id);
        expect(rawIpaRe.test(word.phoneticHintAz), `raw IPA in ${word.id}`).toBe(
          false
        );

        const escapedCloze = word.clozeBlankEn.replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&"
        );
        const clozeRe = new RegExp(`(?<![A-Za-z])${escapedCloze}(?![A-Za-z])`);
        expect(
          clozeRe.test(word.exampleEn),
          `bad cloze boundary in ${word.id}: "${word.clozeBlankEn}" in "${word.exampleEn}"`
        ).toBe(true);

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
          const re = new RegExp(
            `(?<![a-zəğıöüşç])${escaped}(?![a-zəğıöüşç])`,
            "i"
          );
          expect(
            re.test(prose),
            `${word.id} leaks "${part}" in "${word.phoneticHintAz}"`
          ).toBe(false);
        }
      }
    }
  });

  it("recommends packs matched to the learner's CEFR tier and computes catalog SRS progress", () => {
    const a2Recs = getRecommendedPacksForCefr("A2", 3);
    expect(a2Recs).toHaveLength(3);
    expect(a2Recs.every((p) => p.cefrLevel === "A2")).toBe(true);

    const b1Recs = getRecommendedPacksForCefr("B1", 3);
    expect(b1Recs).toHaveLength(3);
    expect(b1Recs.every((p) => p.cefrLevel === "B1")).toBe(true);

    const b2Recs = getRecommendedPacksForCefr("B2", 3);
    expect(b2Recs).toHaveLength(3);
    expect(b2Recs.every((p) => p.cefrLevel === "B2")).toBe(true);

    const c1Recs = getRecommendedPacksForCefr("C1", 3);
    expect(c1Recs).toHaveLength(3);
    expect(c1Recs.every((p) => p.cefrLevel === "C1")).toBe(true);

    const now = new Date("2026-12-22T12:00:00.000Z");
    let strongState = createInitialSrsState("vlex_eco_inflation", now);
    strongState = updateSm2(strongState, "vlex_eco_inflation", 5, now);
    strongState = updateSm2(strongState, "vlex_eco_inflation", 5, now);
    strongState = updateSm2(strongState, "vlex_eco_inflation", 5, now);

    const weakState = updateSm2(
      createInitialSrsState("vlex_acv_allocate", now),
      "vlex_acv_allocate",
      1,
      now
    );

    const progress = computePackCatalogProgress(
      {
        vlex_eco_inflation: strongState,
        vlex_acv_allocate: weakState,
      },
      now
    );
    expect(progress.totalPackWords).toBe(2050);
    expect(progress.strongPackWords).toBe(1);
    expect(progress.learnedPackWords).toBe(1);
    expect(progress.weakPackWordIds).toEqual(["vlex_acv_allocate"]);
  });

  it("builds valid Exercise objects across smart, learn_new, weak, and mixed modes", async () => {
    const pack = (await loadVocabPack("b2-academic-verbs"))!;
    const weakWord = pack.words[0];
    const srs: Record<string, LexemeSrsState> = {
      [weakWord.id]: updateSm2(
        createInitialSrsState(weakWord.id),
        weakWord.id,
        1
      ),
    };

    for (const mode of ["smart", "learn_new", "weak", "mixed"] as const) {
      const session = buildPackSessionExercises(pack, {
        srs,
        mode,
        sessionSize: 5,
        seed: `test-${mode}`,
      });
      expect(session.length).toBeGreaterThan(0);

      for (const rawEx of session) {
        const ex = ExerciseSchema.parse(rawEx);
        if (ex.type === "match_pairs") {
          expect(ex.pairs.every((p) => p.lexemeId?.startsWith("vlex_"))).toBe(
            true
          );
        }
        if (ex.type === "type_answer") {
          expect(
            gradeAnswer(ex.correctAnswer, ex.correctAnswer, {
              targetLanguage: "en",
              acceptedAnswers: ex.acceptedAnswers,
            }).isCorrect
          ).toBe(true);
        }
      }
    }

    const weakOnly = buildPackSessionExercises(pack, {
      srs,
      mode: "weak",
      sessionSize: 5,
    });
    expect(weakOnly.every((ex) => ex.lexemeIds.includes(weakWord.id))).toBe(
      true
    );
  });

  it("interleaves weak core lex_* and pack vlex_* words in urgency order without duplicates", async () => {
    const loadedPacks = await loadPacksForLexemeIds([
      "vlex_eco_inflation",
      "vlex_lnk_nonetheless",
      "vlex_biz_stakeholder",
    ]);
    expect(loadedPacks.length).toBe(3);

    const combined = buildCombinedSrsExercises({
      weakIds: [
        "vlex_eco_inflation",
        "lex_thank_you",
        "vlex_lnk_nonetheless",
        "vlex_biz_stakeholder",
      ],
      loadedPacks,
      completedLessons: ["1-1", "1-2"],
      unlockedUnit: 1,
      maxCount: 8,
    });

    expect(combined.length).toBe(8);
    expect(new Set(combined.map((e) => e.id)).size).toBe(8);
    expect(combined[0].lexemeIds).toContain("vlex_eco_inflation");
    expect(combined[1].lexemeIds).toContain("lex_thank_you");
    expect(combined[2].lexemeIds).toContain("vlex_lnk_nonetheless");
    expect(combined[3].lexemeIds).toContain("vlex_biz_stakeholder");
  });
});
