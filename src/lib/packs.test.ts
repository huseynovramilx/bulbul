import { describe, expect, it } from "vitest";
import {
  BONUS_PACK_CATALOG,
  buildCombinedSrsExercises,
  buildPackSessionExercises,
  computePackCatalogProgress,
  CORE_PACK_CATALOG,
  CORE_PACK_WORDS,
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
  it("loads catalog metadata for all 41 packs (34 core A1–B2 + 7 bonus at the end) totaling 2,050 net-new words", () => {
    expect(VOCAB_PACK_CATALOG.length).toBe(41);
    expect(CORE_PACK_CATALOG.length).toBe(34);
    expect(BONUS_PACK_CATALOG.length).toBe(7);
    expect(TOTAL_PACK_WORDS).toBe(2050);
    expect(CORE_PACK_WORDS).toBe(1700);
    expect(Object.keys(PACK_ID_BY_LEXEME_ID).length).toBe(2050);

    // Bonus packs sit strictly at the very end of the catalog
    const firstBonusIdx = VOCAB_PACK_CATALOG.findIndex((p) => p.isBonus);
    expect(firstBonusIdx).toBe(34);
    expect(VOCAB_PACK_CATALOG.slice(34).every((p) => p.isBonus)).toBe(true);
    expect(VOCAB_PACK_CATALOG.slice(0, 34).every((p) => !p.isBonus)).toBe(true);

    expect(
      CORE_PACK_CATALOG.filter((p) => p.cefrLevel === "A1")
    ).toHaveLength(3);
    expect(
      CORE_PACK_CATALOG.filter((p) => p.cefrLevel === "A2")
    ).toHaveLength(3);
    expect(
      CORE_PACK_CATALOG.filter((p) => p.cefrLevel === "B1")
    ).toHaveLength(6);
    expect(
      CORE_PACK_CATALOG.filter((p) => p.cefrLevel === "B2")
    ).toHaveLength(22);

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
      expect(pack!.isBonus).toBe(meta.isBonus);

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

  it("recommends non-bonus packs matched to the learner's A1–B2 CEFR tier and tracks weighted core vs bonus SRS progress", () => {
    for (const tier of ["A1", "A2", "B1", "B2"] as const) {
      const recs = getRecommendedPacksForCefr(tier, 3);
      expect(recs).toHaveLength(3);
      expect(recs.every((p) => p.cefrLevel === tier && !p.isBonus)).toBe(true);
    }

    const now = new Date("2026-12-22T12:00:00.000Z");
    let strongCore = createInitialSrsState("vlex_eco_inflation", now);
    strongCore = updateSm2(strongCore, "vlex_eco_inflation", 5, now);
    strongCore = updateSm2(strongCore, "vlex_eco_inflation", 5, now);
    strongCore = updateSm2(strongCore, "vlex_eco_inflation", 5, now);

    let strongBonus = createInitialSrsState("vlex_law_subpoena", now);
    strongBonus = updateSm2(strongBonus, "vlex_law_subpoena", 5, now);
    strongBonus = updateSm2(strongBonus, "vlex_law_subpoena", 5, now);
    strongBonus = updateSm2(strongBonus, "vlex_law_subpoena", 5, now);

    const weakState = updateSm2(
      createInitialSrsState("vlex_acv_allocate", now),
      "vlex_acv_allocate",
      1,
      now
    );

    const progress = computePackCatalogProgress(
      {
        vlex_eco_inflation: strongCore,
        vlex_law_subpoena: strongBonus,
        vlex_acv_allocate: weakState,
      },
      now
    );
    expect(progress.totalPackWords).toBe(2050);
    expect(progress.corePackWords).toBe(1700);
    expect(progress.strongPackWords).toBe(2);
    expect(progress.learnedPackWords).toBe(2);
    expect(progress.weightedCorePackWords).toBe(1); // Bonus word excluded from weightedCorePackWords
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
