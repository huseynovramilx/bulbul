import { describe, expect, it } from "vitest";
import {
  ALL_LESSONS,
  buildGeneralReviewExercises,
  buildSrsPracticeExercises,
  isLessonUnlocked,
  MAX_UNIT_NUMBER,
  PLACEMENT_TEST,
  UNITS,
} from "./curriculum";

describe("Curriculum & SRS Practice Session Builder (curriculum.ts)", () => {
  it("loads all 6 CEFR A1 units (30 lessons) and 12 placement questions", () => {
    expect(UNITS.length).toBe(6);
    expect(MAX_UNIT_NUMBER).toBe(6);
    expect(ALL_LESSONS.length).toBe(30);
    expect(PLACEMENT_TEST.questions.length).toBe(12);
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

  it("enforces sequential lesson unlocking across Units 1–6 unless unlockedUnit is higher (Bug #5)", () => {
    expect(isLessonUnlocked("1-1", [], 1)).toBe(true);
    expect(isLessonUnlocked("1-2", [], 1)).toBe(false);
    expect(isLessonUnlocked("1-2", ["1-1"], 1)).toBe(true);
    expect(isLessonUnlocked("2-1", ["1-1"], 1)).toBe(false);
    expect(isLessonUnlocked("2-1", [], 2)).toBe(true);
    expect(isLessonUnlocked("4-1", ["3-5"], 3)).toBe(true);
    expect(isLessonUnlocked("4-1", ["3-4"], 3)).toBe(false);
    expect(isLessonUnlocked("6-1", ["5-5"], 5)).toBe(true);
    expect(isLessonUnlocked("6-1", [], 6)).toBe(true);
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
