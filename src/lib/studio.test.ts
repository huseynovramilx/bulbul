import { describe, expect, it } from "vitest";
import {
  computeStudioSelfScore,
  countEnglishWords,
  detectUsedTargetVocab,
  getRecommendedStudioPromptsForCefr,
  getStudioMetaById,
  loadStudioPrompt,
  STUDIO_CATALOG,
} from "./studio";

describe("IELTS Writing & Speaking Studio Engine (studio.ts)", () => {
  it("loads catalog metadata for all 12 Writing Task 2 and Speaking Part 2-3 prompts", () => {
    expect(STUDIO_CATALOG.length).toBe(12);
    expect(
      STUDIO_CATALOG.filter((p) => p.mode === "writing_task2")
    ).toHaveLength(6);
    expect(
      STUDIO_CATALOG.filter((p) => p.mode === "speaking_part2")
    ).toHaveLength(6);
    expect(STUDIO_CATALOG.filter((p) => p.cefrLevel === "B1")).toHaveLength(4);
    expect(STUDIO_CATALOG.filter((p) => p.cefrLevel === "B2")).toHaveLength(8);
    expect(getStudioMetaById("wt2-ai-education-teachers")?.cefrLevel).toBe("B2");
    expect(getStudioMetaById("does-not-exist")).toBeUndefined();
  });

  it("lazily loads all 12 prompts with model responses, clean hints, verbatim annotations, and modeled target vocab", async () => {
    const rawIpaRe = /[ðθʃʒŋæʌɔʊɪɜɑ]/;

    for (const meta of STUDIO_CATALOG) {
      const prompt = await loadStudioPrompt(meta.id);
      expect(prompt, `missing loader for ${meta.id}`).not.toBeNull();
      expect(prompt!.id).toBe(meta.id);
      expect(prompt!.targetVocab.length).toBe(meta.vocabCount);

      const fullModel = prompt!.modelAnswerParagraphs.join(" ");
      const minWords = prompt!.mode === "writing_task2" ? 250 : 155;
      expect(
        countEnglishWords(fullModel),
        `${meta.id} model too short`
      ).toBeGreaterThanOrEqual(minWords);

      for (const vocab of prompt!.targetVocab) {
        expect(
          rawIpaRe.test(vocab.phoneticHintAz),
          `raw IPA in ${meta.id} / ${vocab.phraseEn}`
        ).toBe(false);
      }

      for (const ann of prompt!.modelAnnotations) {
        expect(
          fullModel.includes(ann.excerptEn),
          `annotation missing verbatim in ${meta.id}: "${ann.excerptEn}"`
        ).toBe(true);
      }

      const modeled = detectUsedTargetVocab(fullModel, prompt!.targetVocab);
      expect(modeled.length).toBeGreaterThanOrEqual(4);
    }

    expect(await loadStudioPrompt("unknown-studio-prompt")).toBeNull();
  });

  it("counts words and detects target vocabulary on whole-word boundaries", () => {
    expect(countEnglishWords("   ")).toBe(0);
    expect(countEnglishWords("Public transit helps alleviate congestion quickly.")).toBe(
      6
    );

    const detected = detectUsedTargetVocab(
      "Cities should Alleviate Congestion rather than letting urbanization widen the divide.",
      [
        {
          phraseEn: "alleviate congestion",
          az: "tıxacı azaltmaq",
          phoneticHintAz: "«ı-Lİ-vi-eyt kın-CES-çın» — yol sıxlığını azaltmaq",
        },
        {
          phraseEn: "urban",
          az: "şəhər",
          phoneticHintAz: "«Ö-bın» — yaşayış mərkəzinə aid",
        },
        {
          phraseEn: "widen the divide",
          az: "uçurumu dərinləşdirmək",
          phoneticHintAz: "«WAY-dın zı di-VAYD» — fərqi artırmaq",
        },
      ]
    );

    // "urban" must NOT match inside "urbanization"
    expect(detected).toEqual(["alleviate congestion", "widen the divide"]);
  });

  it("computes bounded self-assessment scores and balances Writing + Speaking recommendations", () => {
    expect(
      computeStudioSelfScore({
        checkedCount: 4,
        totalChecks: 4,
        wordCount: 265,
        targetWordCount: 250,
        usedVocabCount: 5,
        totalVocabCount: 8,
      })
    ).toBe(100);

    expect(
      computeStudioSelfScore({
        checkedCount: 2,
        totalChecks: 4,
        wordCount: 125,
        targetWordCount: 250,
        usedVocabCount: 2,
        totalVocabCount: 8,
      })
    ).toBe(50);

    const b1Recs = getRecommendedStudioPromptsForCefr("B1", 2);
    expect(b1Recs).toHaveLength(2);
    expect(b1Recs.every((r) => r.cefrLevel === "B1")).toBe(true);
    expect(b1Recs.map((r) => r.mode)).toEqual([
      "writing_task2",
      "speaking_part2",
    ]);

    const b2Recs = getRecommendedStudioPromptsForCefr("B2", 2);
    expect(b2Recs).toHaveLength(2);
    expect(b2Recs.every((r) => r.cefrLevel === "B2")).toBe(true);
    expect(b2Recs.map((r) => r.mode)).toEqual([
      "writing_task2",
      "speaking_part2",
    ]);
  });
});
