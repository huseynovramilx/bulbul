import { describe, expect, it } from "vitest";
import {
  buildGeneralReviewExercises,
  buildSrsPracticeExercises,
  isLessonUnlocked,
} from "./curriculum";

describe("Curriculum & SRS Practice Session Builder (curriculum.ts)", () => {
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

  it("enforces sequential lesson unlocking unless unlockedUnit is higher (Bug #5)", () => {
    expect(isLessonUnlocked("1-1", [], 1)).toBe(true);
    expect(isLessonUnlocked("1-2", [], 1)).toBe(false);
    expect(isLessonUnlocked("1-2", ["1-1"], 1)).toBe(true);
    expect(isLessonUnlocked("2-1", ["1-1"], 1)).toBe(false);
    expect(isLessonUnlocked("2-1", [], 2)).toBe(true);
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
