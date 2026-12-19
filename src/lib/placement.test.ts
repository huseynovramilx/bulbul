import { describe, expect, it } from "vitest";
import { computePlacementOutcome, type PlacementAnswerRecord } from "./placement";

function makeResults(
  a1CorrectCount: number,
  a2CorrectCount: number,
  b1CorrectCount: number = 0,
  b2CorrectCount: number = 0
): PlacementAnswerRecord[] {
  const a1Units = [1, 2, 3, 4, 5, 6, 7, 8];
  const a2Units = [9, 10, 11, 12, 13, 14, 15, 16];
  const b1Units = [17, 18, 19, 20, 21, 22, 23, 24];
  const b2Units = [25, 26, 27, 28, 29, 30, 31, 32];

  return [
    ...a1Units.map((difficultyUnit, idx) => ({
      difficultyUnit,
      isCorrect: idx < a1CorrectCount,
    })),
    ...a2Units.map((difficultyUnit, idx) => ({
      difficultyUnit,
      isCorrect: idx < a2CorrectCount,
    })),
    ...b1Units.map((difficultyUnit, idx) => ({
      difficultyUnit,
      isCorrect: idx < b1CorrectCount,
    })),
    ...b2Units.map((difficultyUnit, idx) => ({
      difficultyUnit,
      isCorrect: idx < b2CorrectCount,
    })),
  ];
}

describe("Tier-gated Placement Scoring Engine (placement.ts)", () => {
  it("places 0/32 at Unit 1", () => {
    const res = computePlacementOutcome(makeResults(0, 0, 0, 0), 32);
    expect(res.unlockedUnit).toBe(1);
    expect(res.totalCorrect).toBe(0);
    expect(res.totalQuestions).toBe(32);
    expect(res.a1Correct).toBe(0);
    expect(res.a2Correct).toBe(0);
    expect(res.b1Correct).toBe(0);
    expect(res.b2Correct).toBe(0);
    expect(res.bonusXp).toBe(13);
  });

  it("maps partial A1 scores (< 75%) monotonically within Units 1–7 and ignores lucky higher guesses", () => {
    expect(computePlacementOutcome(makeResults(1, 0, 0, 0), 32).unlockedUnit).toBe(2);
    expect(computePlacementOutcome(makeResults(2, 0, 0, 0), 32).unlockedUnit).toBe(3);
    expect(computePlacementOutcome(makeResults(4, 0, 0, 0), 32).unlockedUnit).toBe(5);

    const luckyHigher = computePlacementOutcome(makeResults(5, 6, 6, 6), 32);
    expect(luckyHigher.unlockedUnit).toBe(6);
    expect(luckyHigher.a1Correct).toBe(5);
    expect(luckyHigher.b2Correct).toBe(6);
  });

  it("places borderline A1 (6/8 A1, <= 1/8 A2) at Unit 8", () => {
    expect(computePlacementOutcome(makeResults(6, 0, 0, 0), 32).unlockedUnit).toBe(8);
    expect(computePlacementOutcome(makeResults(6, 1, 0, 0), 32).unlockedUnit).toBe(8);
  });

  it("gates A2 (< 75% A2) monotonically across Units 9–15 and ignores lucky B1/B2 guesses", () => {
    expect(computePlacementOutcome(makeResults(8, 0, 0, 0), 32).unlockedUnit).toBe(9);
    expect(computePlacementOutcome(makeResults(7, 2, 0, 0), 32).unlockedUnit).toBe(11);
    expect(computePlacementOutcome(makeResults(8, 4, 6, 6), 32).unlockedUnit).toBe(13);
    expect(computePlacementOutcome(makeResults(8, 5, 8, 8), 32).unlockedUnit).toBe(15);
  });

  it("places borderline A2 (8/8 A1, 6/8 A2, <= 1/8 B1) at Unit 16", () => {
    expect(computePlacementOutcome(makeResults(8, 6, 0, 0), 32).unlockedUnit).toBe(16);
    expect(computePlacementOutcome(makeResults(8, 6, 1, 0), 32).unlockedUnit).toBe(16);
  });

  it("gates B1 (< 75% B1) monotonically across Units 17–23 and ignores lucky B2 guesses", () => {
    expect(computePlacementOutcome(makeResults(8, 7, 0, 0), 32).unlockedUnit).toBe(17);
    expect(computePlacementOutcome(makeResults(8, 8, 2, 6), 32).unlockedUnit).toBe(19);
    expect(computePlacementOutcome(makeResults(8, 8, 4, 8), 32).unlockedUnit).toBe(21);
    expect(computePlacementOutcome(makeResults(8, 8, 5, 8), 32).unlockedUnit).toBe(23);
  });

  it("places borderline B1 (8/8 A1, 8/8 A2, 6/8 B1, <= 1/8 B2) at Unit 24", () => {
    expect(computePlacementOutcome(makeResults(8, 8, 6, 0), 32).unlockedUnit).toBe(24);
    expect(computePlacementOutcome(makeResults(8, 8, 6, 1), 32).unlockedUnit).toBe(24);
  });

  it("maps B2 progression across Units 25–32 once A1, A2 & B1 gates are cleared", () => {
    expect(computePlacementOutcome(makeResults(8, 8, 7, 0), 32).unlockedUnit).toBe(25);
    expect(computePlacementOutcome(makeResults(8, 8, 7, 1), 32).unlockedUnit).toBe(26);
    expect(computePlacementOutcome(makeResults(8, 8, 8, 2), 32).unlockedUnit).toBe(27);
    expect(computePlacementOutcome(makeResults(8, 8, 7, 3), 32).unlockedUnit).toBe(28);
    expect(computePlacementOutcome(makeResults(8, 8, 8, 4), 32).unlockedUnit).toBe(29);
    expect(computePlacementOutcome(makeResults(8, 8, 8, 5), 32).unlockedUnit).toBe(30);
    expect(computePlacementOutcome(makeResults(8, 8, 8, 7), 32).unlockedUnit).toBe(31);
    // 8/8 B2 with 6/8 B1 caps at Unit 31
    expect(computePlacementOutcome(makeResults(8, 8, 6, 8), 32).unlockedUnit).toBe(31);
    // 7/8 A1 + 7/8 A2 + 7/8 B1 + 8/8 B2 unlocks Unit 32
    expect(computePlacementOutcome(makeResults(7, 7, 7, 8), 32).unlockedUnit).toBe(32);
  });

  it("awards full Unit 32 unlock and capped bonus XP (90) on 32/32", () => {
    const res = computePlacementOutcome(makeResults(8, 8, 8, 8), 32);
    expect(res.unlockedUnit).toBe(32);
    expect(res.totalCorrect).toBe(32);
    expect(res.bonusXp).toBe(90);
  });
});
