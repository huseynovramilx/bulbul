import { describe, expect, it } from "vitest";
import {
  ALL_LESSONS,
  buildGeneralReviewExercises,
  buildSrsPracticeExercises,
  CEFR_TIER_GROUPS,
  getLessonById,
  isLessonUnlocked,
  LEXEME_MAP,
  LEXEMES,
  MAX_UNIT_NUMBER,
  PLACEMENT_TEST,
  UNITS,
} from "./curriculum";
import { gradeAnswer } from "./grader";
import type { TypeAnswerExercise, WordBankExercise } from "./schema";

describe("Curriculum & SRS Practice Session Builder (curriculum.ts)", () => {
  it("loads all 32 CEFR A1–B2 units (160 lessons), tier groups, and 32 placement questions", () => {
    expect(UNITS.length).toBe(32);
    expect(MAX_UNIT_NUMBER).toBe(32);
    expect(ALL_LESSONS.length).toBe(160);
    expect(PLACEMENT_TEST.questions.length).toBe(32);
    expect(CEFR_TIER_GROUPS.map((g) => g.cefrLevel)).toEqual([
      "A1",
      "A2",
      "B1",
      "B2",
    ]);
    expect(CEFR_TIER_GROUPS[0].totalLessons).toBe(40);
    expect(CEFR_TIER_GROUPS[1].totalLessons).toBe(40);
    expect(CEFR_TIER_GROUPS[2].totalLessons).toBe(40);
    expect(CEFR_TIER_GROUPS[3].totalLessons).toBe(40);
  });

  it("uses accurate Azerbaijani phonetic respelling for hello («he-LOU», not «hə-LOU»)", () => {
    const hello = LEXEME_MAP["lex_hello"];
    expect(hello.phoneticHintAz).toContain("«he-LOU»");
    expect(hello.phoneticHintAz).not.toContain("«hə-LOU»");

    const lesson1 = getLessonById("1-1")!;
    const intro = lesson1.exercises.find((e) => e.id === "u1-l1-e01");
    expect(intro && "phoneticHintAz" in intro ? intro.phoneticHintAz : "").toContain(
      "«he-LOU»"
    );
  });

  it("grades newly expanded natural translation variants accurately", () => {
    const checkTypeAnswer = (lessonId: string, exId: string, input: string) => {
      const lesson = getLessonById(lessonId)!;
      const ex = lesson.exercises.find((e) => e.id === exId) as TypeAnswerExercise;
      return gradeAnswer(input, ex.correctAnswer, {
        targetLanguage: ex.direction === "az_to_en" ? "en" : "az",
        acceptedAnswers: ex.acceptedAnswers,
      });
    };

    expect(checkTypeAnswer("2-1", "u2-l1-e10", "Zəhmət olmasa, qəhvə").isCorrect).toBe(
      true
    );
    expect(checkTypeAnswer("3-3", "u3-l3-e10", "I'm home").isCorrect).toBe(true);
    expect(checkTypeAnswer("4-2", "u4-l2-e09", "Sən hazırsanmı?").isCorrect).toBe(
      true
    );
    expect(checkTypeAnswer("4-3", "u4-l3-e10", "I've got a bag").isCorrect).toBe(
      true
    );
  });

  it("returns empty array when weakLexemeIds is empty (Bug #1)", () => {
    expect(buildSrsPracticeExercises([])).toEqual([]);
  });

  it("includes Lesson 1.1 Q10 (u1-l1-e10) when lex_thank_you is weak instead of falling back to Lesson 1.1 Q1-8 (Bug #1)", () => {
    const session = buildSrsPracticeExercises(["lex_thank_you"], {
      completedLessons: ["1-1", "1-2", "1-3"],
      unlockedUnit: 1,
    });
    expect(session.length).toBeGreaterThan(0);
    expect(session.every((ex) => ex.lexemeIds.includes("lex_thank_you"))).toBe(
      true
    );
    expect(session.some((ex) => ex.id === "u1-l1-e10")).toBe(true);
    expect(session[0].id).toBe("u1-l1-e10"); // Active recall type_answer prioritized first!
  });

  it("round-robins across multiple weak lexemes so every weak word gets practiced", () => {
    const session = buildSrsPracticeExercises(
      ["lex_thank_you", "lex_happy", "lex_she"],
      {
        completedLessons: ["1-1", "1-2", "1-3"],
        unlockedUnit: 1,
        maxCount: 8,
      }
    );
    expect(session.length).toBeLessThanOrEqual(8);
    expect(session.some((ex) => ex.lexemeIds.includes("lex_thank_you"))).toBe(
      true
    );
    expect(session.some((ex) => ex.lexemeIds.includes("lex_happy"))).toBe(true);
    expect(session.some((ex) => ex.lexemeIds.includes("lex_she"))).toBe(true);
  });

  it("enforces sequential lesson unlocking across Units 1–32 unless unlockedUnit is higher (Bug #5)", () => {
    expect(isLessonUnlocked("1-1", [], 1)).toBe(true);
    expect(isLessonUnlocked("1-2", [], 1)).toBe(false);
    expect(isLessonUnlocked("1-2", ["1-1"], 1)).toBe(true);
    expect(isLessonUnlocked("2-1", ["1-1"], 1)).toBe(false);
    expect(isLessonUnlocked("2-1", [], 2)).toBe(true);
    expect(isLessonUnlocked("4-1", ["3-5"], 3)).toBe(true);
    expect(isLessonUnlocked("4-1", ["3-4"], 3)).toBe(false);
    expect(isLessonUnlocked("6-1", ["5-5"], 5)).toBe(true);
    expect(isLessonUnlocked("6-1", [], 6)).toBe(true);
    expect(isLessonUnlocked("7-1", ["6-5"], 6)).toBe(true);
    expect(isLessonUnlocked("8-1", ["7-5"], 7)).toBe(true);
    expect(isLessonUnlocked("9-1", ["8-5"], 8)).toBe(true);
    expect(isLessonUnlocked("9-1", ["8-4"], 8)).toBe(false);
    expect(isLessonUnlocked("12-1", [], 12)).toBe(true);
    expect(isLessonUnlocked("16-1", ["15-5"], 15)).toBe(true);
    expect(isLessonUnlocked("16-1", [], 16)).toBe(true);
    expect(isLessonUnlocked("17-1", ["16-5"], 16)).toBe(true);
    expect(isLessonUnlocked("17-1", ["16-4"], 16)).toBe(false);
    expect(isLessonUnlocked("20-1", [], 20)).toBe(true);
    expect(isLessonUnlocked("24-1", ["23-5"], 23)).toBe(true);
    expect(isLessonUnlocked("24-1", ["23-4"], 23)).toBe(false);
    expect(isLessonUnlocked("24-1", [], 24)).toBe(true);
    expect(isLessonUnlocked("25-1", ["24-5"], 24)).toBe(true);
    expect(isLessonUnlocked("25-1", ["24-4"], 24)).toBe(false);
    expect(isLessonUnlocked("28-1", [], 28)).toBe(true);
    expect(isLessonUnlocked("32-1", ["31-5"], 31)).toBe(true);
    expect(isLessonUnlocked("32-1", ["31-4"], 31)).toBe(false);
    expect(isLessonUnlocked("32-1", [], 32)).toBe(true);
  });

  it("grades Unit 7–32 A1, A2, B1 & B2 communication, tenses, conditionals, modals, causative, inversion, and capstone exercises", () => {
    const checkTypeAnswer = (lessonId: string, exId: string, input: string) => {
      const lesson = getLessonById(lessonId)!;
      const ex = lesson.exercises.find((e) => e.id === exId) as TypeAnswerExercise;
      return gradeAnswer(input, ex.correctAnswer, {
        targetLanguage: ex.direction === "az_to_en" ? "en" : "az",
        acceptedAnswers: ex.acceptedAnswers,
      });
    };

    expect(checkTypeAnswer("7-2", "u7-l2-e11", "I know her").isCorrect).toBe(true);
    expect(checkTypeAnswer("7-4", "u7-l4-e11", "She ate an apple").isCorrect).toBe(true);
    expect(checkTypeAnswer("7-4", "u7-l4-e11", "She had an apple").isCorrect).toBe(true);
    expect(checkTypeAnswer("8-3", "u8-l3-e11", "I'd like green tea, please.").isCorrect).toBe(
      true
    );
    expect(
      checkTypeAnswer("8-5", "u8-l5-e08", "Onlar bu axşam bizə zəng edəcəklər").isCorrect
    ).toBe(true);
    expect(checkTypeAnswer("8-5", "u8-l5-e08", "Bu axşam bizə zəng edəcəklər").isCorrect).toBe(
      true
    );
    expect(
      checkTypeAnswer("8-5", "u8-l5-e10", "I can speak Azerbaijani and English").isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer("8-5", "u8-l5-e10", "I can speak English and Azerbaijani").isCorrect
    ).toBe(true);

    // CEFR A2 Units 9–16 checks
    expect(
      checkTypeAnswer("10-1", "u10-l1-e12", "What colour is this jacket?").isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer("13-2", "u13-l2-e12", "I have not eaten bread yet").isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer("15-1", "u15-l1-e12", "It will not rain tomorrow").isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer("16-5", "u16-l5-e10", "Əslində, o indi səbəbi başa düşür.").isCorrect
    ).toBe(true);

    // CEFR B1 Units 17–24 checks
    expect(
      checkTypeAnswer("17-1", "u17-l1-e12", "I've been living here since 2022").isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer("18-1", "u18-l1-e12", "If I were you I'd take this chance").isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer("19-2", "u19-l2-e12", "Her book was published last year.").isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer("20-3", "u20-l3-e12", "By the time the police arrived he'd escaped").isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer("21-3", "u21-l3-e12", "She asked whether I had experience").isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer("22-5", "u22-l5-e11", "Please turn it off and look for the keys").isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer("23-4", "u23-l4-e12", "I apologize for the delay.").isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer(
        "24-5",
        "u24-l5-e12",
        "In spite of mistakes, I already understand English and can explain my point with evidence."
      ).isCorrect
    ).toBe(true);

    // CEFR B2 Units 25–32 checks (including past-modal contractions)
    expect(
      checkTypeAnswer("25-1", "u25-l1-e12", "If he'd warned me, I would've arrived in time").isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer("26-1", "u26-l1-e12", "He must've left his phone at home").isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer("27-1", "u27-l1-e12", "By next year, she'll have finished the new book").isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer("28-1", "u28-l1-e12", "Leyla got her phone upgraded last week").isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer(
        "29-1",
        "u29-l1-e12",
        "The woman whom we spoke with yesterday created a unique masterpiece"
      ).isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer(
        "30-1",
        "u30-l1-e12",
        "We should stop working at night to protect our balance"
      ).isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer("31-1", "u31-l1-e12", "This article highlights the main cause of the issue").isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer("32-1", "u32-l1-e12", "Keep in mind that time is very limited").isCorrect
    ).toBe(true);
  });

  it("builds varied general review exercises when requested", () => {
    const general = buildGeneralReviewExercises({
      completedLessons: ["1-1", "1-2"],
      unlockedUnit: 1,
      seed: "session-1",
    });
    expect(general.length).toBe(8);
  });

  it("accepts reviewed A2 type_answer and word_bank variants cleanly", () => {
    const checkTypeAnswer = (lessonId: string, exId: string, input: string) => {
      const lesson = getLessonById(lessonId)!;
      const ex = lesson.exercises.find((e) => e.id === exId) as TypeAnswerExercise;
      return gradeAnswer(input, ex.correctAnswer, {
        targetLanguage: ex.direction === "az_to_en" ? "en" : "az",
        acceptedAnswers: ex.acceptedAnswers,
      });
    };
    const checkWordBank = (lessonId: string, exId: string, input: string) => {
      const lesson = getLessonById(lessonId)!;
      const ex = lesson.exercises.find((e) => e.id === exId) as WordBankExercise;
      return gradeAnswer(input, ex.correctSentence, {
        targetLanguage: ex.direction === "az_to_en" ? "en" : "az",
        acceptedAnswers: ex.acceptedAnswers,
      });
    };

    expect(checkTypeAnswer("9-5", "u9-l5-e10", "I didn't buy anything yesterday").isCorrect).toBe(true);
    expect(checkTypeAnswer("10-5", "u10-l5-e12", "This is the worst café in the city").isCorrect).toBe(true);
    expect(checkTypeAnswer("12-5", "u12-l5-e10", "This fish and salad are delicious").isCorrect).toBe(true);
    expect(checkTypeAnswer("14-2", "u14-l2-e12", "She wrote two e-mails today").isCorrect).toBe(true);
    expect(checkTypeAnswer("14-5", "u14-l5-e12", "I have to work on my laptop").isCorrect).toBe(true);
    expect(checkTypeAnswer("16-4", "u16-l4-e12", "It was expensive, but we bought it").isCorrect).toBe(true);
    expect(checkTypeAnswer("16-5", "u16-l5-e10", "Doğrusu, indi səbəbi anlayır").isCorrect).toBe(true);

    expect(checkWordBank("10-4", "u10-l4-e08", "Can I try this jacket on").isCorrect).toBe(true);
    expect(checkWordBank("15-3", "u15-l3-e08", "We will catch the bus if we go now").isCorrect).toBe(true);
    expect(checkWordBank("16-5", "u16-l5-e05", "We enjoyed the trip although it rained").isCorrect).toBe(true);
  });

  it("accepts reviewed B1 and B2 type_answer and word_bank variants cleanly", () => {
    const checkTypeAnswer = (lessonId: string, exId: string, input: string) => {
      const lesson = getLessonById(lessonId)!;
      const ex = lesson.exercises.find((e) => e.id === exId) as TypeAnswerExercise;
      return gradeAnswer(input, ex.correctAnswer, {
        targetLanguage: ex.direction === "az_to_en" ? "en" : "az",
        acceptedAnswers: ex.acceptedAnswers,
      });
    };
    const checkWordBank = (lessonId: string, exId: string, input: string) => {
      const lesson = getLessonById(lessonId)!;
      const ex = lesson.exercises.find((e) => e.id === exId) as WordBankExercise;
      return gradeAnswer(input, ex.correctSentence, {
        targetLanguage: ex.direction === "az_to_en" ? "en" : "az",
        acceptedAnswers: ex.acceptedAnswers,
      });
    };

    expect(checkTypeAnswer("18-5", "u18-l5-e11", "I wouldn't take this risk if I were you").isCorrect).toBe(true);
    expect(checkWordBank("20-1", "u20-l1-e08", "I realized I had forgotten my key").isCorrect).toBe(true);
    expect(checkTypeAnswer("21-5", "u21-l5-e12", "He said he would tell the client the truth and reply soon").isCorrect).toBe(true);
    expect(checkTypeAnswer("22-1", "u22-l1-e12", "They set a new company up last year").isCorrect).toBe(true);
    expect(checkTypeAnswer("23-4", "u23-l4-e12", "I apologise for the delay").isCorrect).toBe(true);
    expect(checkWordBank("24-5", "u24-l5-e04", "We enjoyed the trip despite the cold weather").isCorrect).toBe(true);
    expect(checkWordBank("25-2", "u25-l2-e08", "As long as we are careful we can prevent this problem").isCorrect).toBe(true);
    expect(checkTypeAnswer("26-5", "u26-l5-e10", "Leyla dəqiq vacib bir ipucunu gözündən qaçırdı").isCorrect).toBe(true);
    expect(checkTypeAnswer("26-5", "u26-l5-e10", "Leyla qətiyyən vacib bir ipucunu gözündən qaçırdı").isCorrect).toBe(false);
    expect(checkTypeAnswer("27-1", "u27-l1-e12", "She will have completed the new book by next year").isCorrect).toBe(true);
    expect(
      checkTypeAnswer(
        "28-5",
        "u28-l5-e12",
        "According to the rumour, they are getting the office renovated and upgrading the furniture"
      ).isCorrect
    ).toBe(true);
    expect(
      checkTypeAnswer(
        "30-5",
        "u30-l5-e10",
        "Yüksək təzyiq altında işləmək tükənmişliyə səbəb ola bilər buna görə də biz dözümlü qalmalıyıq"
      ).isCorrect
    ).toBe(true);
    expect(checkWordBank("31-5", "u31-l5-e04", "Seldom have we seen such a significant impact").isCorrect).toBe(true);
    expect(checkWordBank("32-1", "u32-l1-e08", "We must take into account every important risk").isCorrect).toBe(true);
    expect(
      checkTypeAnswer(
        "32-5",
        "u32-l5-e12",
        "I am now fluent in English and can share practical solutions to complex issues"
      ).isCorrect
    ).toBe(true);
  });

  it("keeps A2–B2 intro hints free of whole-word translation spoilers and raw IPA symbols", () => {
    const rawIpaRe = /[ðθʃʒŋæʌɔʊɪɜɑ]/;
    const targetUnits = UNITS.filter((u) => u.number >= 9 && u.number <= 32);
    const targetLexemes = LEXEMES.filter((l) => l.unit >= 9);

    for (const lex of targetLexemes) {
      expect(rawIpaRe.test(lex.phoneticHintAz ?? ""), `raw IPA in ${lex.id}`).toBe(false);
    }

    for (const unit of targetUnits) {
      for (const lesson of unit.lessons) {
        for (const ex of lesson.exercises) {
          if (ex.type !== "multiple_choice_intro") continue;
          const hint = ex.phoneticHintAz ?? "";
          expect(rawIpaRe.test(hint), `raw IPA in ${ex.id}`).toBe(false);

          const prose = hint.replace(/«[^»]*»/g, " ").toLocaleLowerCase("az");
          const ansParts = ex.correctAnswer
            .split(/\s+və\s+|[/,;—–-]/)
            .map((part) => part.replace(/\(.*?\)/g, "").trim().toLocaleLowerCase("az"))
            .filter((part) => part.length >= 3);

          for (const part of ansParts) {
            const escaped = part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const re = new RegExp(`(?<![a-zəğıöüşç])${escaped}(?![a-zəğıöüşç])`, "i");
            expect(re.test(prose), `${ex.id} leaks "${part}" in "${hint}"`).toBe(false);
          }
        }
      }
    }
  });
});
