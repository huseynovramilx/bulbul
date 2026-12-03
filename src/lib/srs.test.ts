import { describe, expect, it } from "vitest";
import {
  createInitialSrsState,
  gradeAttemptToSm2Quality,
  isLexemeDueOrWeak,
  selectWeakLexemeIds,
  updateSm2,
} from "./srs";

describe("SM-2 Spaced Repetition (srs.ts)", () => {
  const baseDate = new Date("2026-12-03T12:00:00.000Z");

  it("progresses intervals 1 -> 6 -> round(6 * EF) on consecutive quality=5 reviews", () => {
    const s1 = updateSm2(undefined, "lex_apple", 5, baseDate);
    expect(s1.repetitions).toBe(1);
    expect(s1.intervalDays).toBe(1);
    expect(s1.easeFactor).toBe(2.6);
    expect(s1.correctCount).toBe(1);

    const day2 = new Date("2026-12-04T12:00:00.000Z");
    const s2 = updateSm2(s1, "lex_apple", 5, day2);
    expect(s2.repetitions).toBe(2);
    expect(s2.intervalDays).toBe(6);
    expect(s2.easeFactor).toBe(2.7);

    const day8 = new Date("2026-12-10T12:00:00.000Z");
    const s3 = updateSm2(s2, "lex_apple", 5, day8);
    expect(s3.repetitions).toBe(3);
    expect(s3.intervalDays).toBe(Math.round(6 * 2.8));
  });

  it("resets repetitions and intervalDays on lapse (quality < 3) and clamps easeFactor >= 1.3", () => {
    let state = createInitialSrsState("lex_copula_is", baseDate);
    state = updateSm2(state, "lex_copula_is", 5, baseDate);
    expect(state.repetitions).toBe(1);

    // Repeated lapses should reset repetitions and never drop below 1.3
    for (let i = 0; i < 10; i++) {
      state = updateSm2(state, "lex_copula_is", 1, baseDate);
    }
    expect(state.repetitions).toBe(0);
    expect(state.intervalDays).toBe(0);
    expect(state.easeFactor).toBe(1.3);
    expect(state.lapseCount).toBe(10);
    expect(isLexemeDueOrWeak(state, baseDate)).toBe(true);
  });

  it("prioritizes lapsed and overdue lexemes in selectWeakLexemeIds", () => {
    const strong = updateSm2(undefined, "lex_hello", 5, baseDate); // due tomorrow
    const lapsed = updateSm2(strong, "lex_the", 1, baseDate); // repetitions=0, due now
    const overdue = {
      ...updateSm2(undefined, "lex_water", 4, new Date("2026-11-30T12:00:00.000Z")),
      lexemeId: "lex_water",
    };

    const selected = selectWeakLexemeIds(
      {
        lex_hello: strong,
        lex_the: lapsed,
        lex_water: overdue,
      },
      baseDate,
      5
    );

    expect(selected).toEqual(["lex_the", "lex_water"]);
    expect(selected).not.toContain("lex_hello");
  });

  it("maps exercise attempt outcomes to SM-2 quality scores accurately", () => {
    expect(gradeAttemptToSm2Quality({ isCorrect: false })).toBe(1);
    expect(gradeAttemptToSm2Quality({ isCorrect: true, isRetry: true })).toBe(3);
    expect(gradeAttemptToSm2Quality({ isCorrect: true, hasImperfection: true })).toBe(4);
    expect(gradeAttemptToSm2Quality({ isCorrect: true })).toBe(5);
  });
});
