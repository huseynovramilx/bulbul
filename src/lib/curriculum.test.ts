import { describe, expect, it } from "vitest";
import {
  ALL_LESSONS,
  buildGeneralReviewExercises,
  buildSrsPracticeExercises,
  getLessonById,
  isLessonUnlocked,
  LEXEME_MAP,
  MAX_UNIT_NUMBER,
  PLACEMENT_TEST,
  UNITS,
} from "./curriculum";
import { gradeAnswer } from "./grader";
import type { TypeAnswerExercise } from "./schema";

describe("Curriculum & SRS Practice Session Builder (curriculum.ts)", () => {
  it("loads all 8 CEFR A1 units (40 lessons) and 16 placement questions", () => {
    expect(UNITS.length).toBe(8);
    expect(MAX_UNIT_NUMBER).toBe(8);
    expect(ALL_LESSONS.length).toBe(40);
    expect(PLACEMENT_TEST.questions.length).toBe(16);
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

  it("enforces sequential lesson unlocking across Units 1–8 unless unlockedUnit is higher (Bug #5)", () => {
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
    expect(isLessonUnlocked("8-1", [], 8)).toBe(true);
  });

  it("grades Unit 7 and Unit 8 communication, past-tense, and future-plan exercises", () => {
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
  });

  it("builds varied general review exercises when requested", () => {
    const general = buildGeneralReviewExercises({
      completedLessons: ["1-1", "1-2"],
      unlockedUnit: 1,
      seed: "session-1",
    });
    expect(general.length).toBe(8);
  });
});
