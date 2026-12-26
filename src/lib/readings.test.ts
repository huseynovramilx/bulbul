import { describe, expect, it } from "vitest";
import {
  countPassageWords,
  getReadingMetaById,
  getRecommendedReadingsForCefr,
  loadReadingPassage,
  READING_CATALOG,
  segmentParagraphWithGlosses,
} from "./readings";
import { gradeAnswer } from "./grader";

describe("IELTS Reading & Listening Engine (readings.ts)", () => {
  it("loads catalog metadata for all 12 A2-B2 passages", () => {
    expect(READING_CATALOG.length).toBe(12);
    expect(READING_CATALOG.filter((r) => r.cefrLevel === "A2")).toHaveLength(3);
    expect(READING_CATALOG.filter((r) => r.cefrLevel === "B1")).toHaveLength(4);
    expect(READING_CATALOG.filter((r) => r.cefrLevel === "B2")).toHaveLength(5);
    expect(getReadingMetaById("b2-cooling-megacities")?.cefrLevel).toBe("B2");
    expect(getReadingMetaById("does-not-exist")).toBeUndefined();
  });

  it("lazily loads all 12 passages with 60 valid IELTS questions and clean glosses", async () => {
    const rawIpaRe = /[ðθʃʒŋæʌɔʊɪɜɑ]/;
    let totalQuestions = 0;

    for (const meta of READING_CATALOG) {
      const passage = await loadReadingPassage(meta.id);
      expect(passage, `missing loader for ${meta.id}`).not.toBeNull();
      expect(passage!.id).toBe(meta.id);
      expect(countPassageWords(passage!.paragraphs)).toBe(meta.wordCount);
      expect(passage!.questions.length).toBe(meta.questionCount);
      totalQuestions += passage!.questions.length;

      for (const gloss of passage!.glosses) {
        expect(
          rawIpaRe.test(gloss.phoneticHintAz),
          `raw IPA in ${meta.id} gloss "${gloss.wordEn}"`
        ).toBe(false);
      }

      for (const q of passage!.questions) {
        if (q.type === "gap_summary") {
          const canonical = gradeAnswer(q.correctAnswer, q.correctAnswer, {
            targetLanguage: "en",
            acceptedAnswers: q.acceptedAnswers,
          });
          expect(
            canonical.isCorrect,
            `gap_summary canonical answer failed in ${meta.id}/${q.id}`
          ).toBe(true);
        }
      }
    }

    expect(totalQuestions).toBe(60);
    expect(await loadReadingPassage("unknown-reading")).toBeNull();
  });

  it("segments paragraphs on whole-word boundaries using longest-phrase-first matching", () => {
    const segments = segmentParagraphWithGlosses(
      "Urban heat islands require resilient urban cooling corridors, not urbanism.",
      [
        {
          lexemeId: "vlex_urb_sample",
          wordEn: "urban",
          az: "şəhər",
          ipa: "/ˈɜːbən/",
          phoneticHintAz: "«Ö-bın» — yaşayış məntəqəsi ilə bağlı",
        },
        {
          lexemeId: "vlex_urb_heat_island",
          wordEn: "urban heat islands",
          az: "şəhər istilik adaları",
          ipa: "/ˈɜːbən hiːt ˈaɪləndz/",
          phoneticHintAz: "«Ö-bın hit AY-lındz» — asfaltın saxladığı temperatur",
        },
      ]
    );

    const matched = segments.filter((s) => s.gloss).map((s) => s.text);
    // Longest phrase matches first, standalone "urban" matches, "urbanism" is NOT split mid-word
    expect(matched).toEqual(["Urban heat islands", "urban"]);
    expect(segments.map((s) => s.text).join("")).toBe(
      "Urban heat islands require resilient urban cooling corridors, not urbanism."
    );
  });

  it("recommends passages closest to the learner's CEFR tier", () => {
    const a1Recs = getRecommendedReadingsForCefr("A1", 2);
    expect(a1Recs).toHaveLength(2);
    expect(a1Recs.every((r) => r.cefrLevel === "A2")).toBe(true);

    const b1Recs = getRecommendedReadingsForCefr("B1", 2);
    expect(b1Recs).toHaveLength(2);
    expect(b1Recs.every((r) => r.cefrLevel === "B1")).toBe(true);

    const b2Recs = getRecommendedReadingsForCefr("B2", 2);
    expect(b2Recs).toHaveLength(2);
    expect(b2Recs.every((r) => r.cefrLevel === "B2")).toBe(true);
  });
});
