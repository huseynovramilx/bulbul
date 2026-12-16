import { describe, expect, it } from "vitest";
import { computePlacementOutcome, type PlacementAnswerRecord } from "./placement";

function makeResults(a1CorrectCount: number, a2CorrectCount: number): PlacementAnswerRecord[] {
  const a1Units = [1, 1, 2, 2, 3, 4, 5, 6, 7, 8];
  const a2Units = [9, 9, 10, 11, 12, 13, 13, 14, 15, 16];

  return [
    ...a1Units.map((difficultyUnit, idx) => ({
      difficultyUnit,
      isCorrect: idx < a1CorrectCount,
    })),
    ...a2Units.map((difficultyUnit, idx) => ({
      difficultyUnit,
      isCorrect: idx < a2CorrectCount,
    })),
  ];
}

describe("Tier-gated Placement Scoring Engine (placement.ts)", () => {
  it("places 0/20 at Unit 1", () => {
    const res = computePlacementOutcome(makeResults(0, 0), 16);
    expect(res.unlockedUnit).toBe(1);
    expect(res.a1Correct).toBe(0);
    expect(res.a2Correct).toBe(0);
    expect(res.bonusXp).toBe(13);
  });

  it("maps partial A1 scores monotonically across Units 1–7", () => {
    expect(computePlacementOutcome(makeResults(2, 0), 16).unlockedUnit).toBe(3);
    expect(computePlacementOutcome(makeResults(5, 0), 16).unlockedUnit).toBe(6);
    expect(computePlacementOutcome(makeResults(6, 0), 16).unlockedUnit).toBe(7);
  });

  it("ignores lucky A2 guesses when A1 fundamentals are < 7/10", () => {
    const res = computePlacementOutcome(makeResults(6, 6), 16);
    expect(res.unlockedUnit).toBe(7);
    expect(res.a1Correct).toBe(6);
    expect(res.a2Correct).toBe(6);
  });

  it("places borderline A1 (7/10 A1, <= 1/10 A2) at Unit 8", () => {
    expect(computePlacementOutcome(makeResults(7, 0), 16).unlockedUnit).toBe(8);
    expect(computePlacementOutcome(makeResults(7, 1), 16).unlockedUnit).toBe(8);
  });

  it("unlocks Unit 9 when A1 is solid (9/10) and A2 is 0/10", () => {
    const res = computePlacementOutcome(makeResults(9, 0), 16);
    expect(res.unlockedUnit).toBe(9);
    expect(res.bonusXp).toBe(37);
  });

  it("maps mid-A2 accuracy cleanly onto Units 10–15", () => {
    expect(computePlacementOutcome(makeResults(8, 2), 16).unlockedUnit).toBe(10);
    expect(computePlacementOutcome(makeResults(9, 3), 16).unlockedUnit).toBe(11);
    expect(computePlacementOutcome(makeResults(9, 4), 16).unlockedUnit).toBe(12);
    expect(computePlacementOutcome(makeResults(10, 5), 16).unlockedUnit).toBe(13);
    expect(computePlacementOutcome(makeResults(10, 6), 16).unlockedUnit).toBe(14);
    expect(computePlacementOutcome(makeResults(10, 8), 16).unlockedUnit).toBe(15);
    // 9/10 A2 with only 8/10 A1 caps at Unit 15
    expect(computePlacementOutcome(makeResults(8, 9), 16).unlockedUnit).toBe(15);
  });

  it("awards full Unit 16 unlock and capped bonus XP on 20/20", () => {
    const res = computePlacementOutcome(makeResults(10, 10), 16);
    expect(res.unlockedUnit).toBe(16);
    expect(res.bonusXp).toBe(60);
  });
});
