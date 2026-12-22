import { describe, expect, it } from "vitest";
import {
  buildCombinedSrsExercises,
  buildPackSessionExercises,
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
  it("loads catalog metadata for all 3 pilot packs totaling 150 net-new words", () => {
    expect(VOCAB_PACK_CATALOG.length).toBe(3);
    expect(TOTAL_PACK_WORDS).toBe(150);
    expect(Object.keys(PACK_ID_BY_LEXEME_ID).length).toBe(150);
    expect(VOCAB_PACK_CATALOG.map((p) => p.id)).toEqual([
      "a2-home-everyday",
      "b1-phrasal-verbs",
      "b2-ielts-environment",
    ]);
    expect(isPackLexemeId("vlex_home_kitchen")).toBe(true);
    expect(isPackLexemeId("lex_hello")).toBe(false);
  });

  it("lazily loads and validates all 3 packs and keeps hints clean of raw IPA and spoilers", async () => {
    const rawIpaRe = /[ðθʃʒŋæʌɔʊɪɜɑ]/;

    for (const meta of VOCAB_PACK_CATALOG) {
      const pack = await loadVocabPack(meta.id);
      expect(pack).not.toBeNull();
      expect(pack!.words.length).toBe(50);

      for (const word of pack!.words) {
        expect(PACK_ID_BY_LEXEME_ID[word.id]).toBe(meta.id);
        expect(rawIpaRe.test(word.phoneticHintAz), `raw IPA in ${word.id}`).toBe(
          false
        );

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

  it("builds valid Exercise objects across smart, learn_new, weak, and mixed modes", async () => {
    const pack = (await loadVocabPack("b1-phrasal-verbs"))!;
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
      "vlex_env_emissions",
      "vlex_home_kettle",
    ]);
    expect(loadedPacks.length).toBe(2);

    const combined = buildCombinedSrsExercises({
      weakIds: ["vlex_env_emissions", "lex_thank_you", "vlex_home_kettle"],
      loadedPacks,
      completedLessons: ["1-1", "1-2"],
      unlockedUnit: 1,
      maxCount: 6,
    });

    expect(combined.length).toBe(6);
    expect(new Set(combined.map((e) => e.id)).size).toBe(6);
    expect(combined[0].lexemeIds).toContain("vlex_env_emissions");
    expect(combined[1].lexemeIds).toContain("lex_thank_you");
    expect(combined[2].lexemeIds).toContain("vlex_home_kettle");
  });
});
