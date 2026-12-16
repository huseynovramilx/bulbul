import { MAX_UNIT_NUMBER } from "./curriculum";

export interface PlacementAnswerRecord {
  difficultyUnit: number;
  isCorrect: boolean;
}

export interface PlacementOutcome {
  unlockedUnit: number;
  bonusXp: number;
  a1Correct: number;
  a1Total: number;
  a2Correct: number;
  a2Total: number;
}

/**
 * Tier-gated placement outcome across CEFR A1 (Units 1–8) and CEFR A2 (Units 9–16):
 * - Learners scoring < 7/10 on A1 fundamentals are placed monotonically within Units 1–7,
 *   preventing lucky A2 guesses from skipping unmastered A1 foundations.
 * - Learners scoring >= 7/10 on A1 unlock Unit 8 (if 7/10 A1 and <= 1/10 A2) or progress
 *   across Units 9–16 based on A2 accuracy.
 */
export function computePlacementOutcome(
  results: ReadonlyArray<PlacementAnswerRecord>,
  maxUnitNumber: number = MAX_UNIT_NUMBER
): PlacementOutcome {
  const safeMaxUnit = Math.max(1, maxUnitNumber);

  let a1Correct = 0;
  let a1Total = 0;
  let a2Correct = 0;
  let a2Total = 0;

  for (const item of results) {
    if (item.difficultyUnit <= 8) {
      a1Total += 1;
      if (item.isCorrect) a1Correct += 1;
    } else {
      a2Total += 1;
      if (item.isCorrect) a2Correct += 1;
    }
  }

  let rawUnit: number;

  if (a1Correct < 7) {
    rawUnit = Math.min(7, Math.max(1, a1Correct + 1));
  } else if (a1Correct === 7 && a2Correct <= 1) {
    rawUnit = 8;
  } else if (a2Correct <= 1) {
    rawUnit = 9;
  } else if (a2Correct === 2) {
    rawUnit = 10;
  } else if (a2Correct === 3) {
    rawUnit = 11;
  } else if (a2Correct === 4) {
    rawUnit = 12;
  } else if (a2Correct === 5) {
    rawUnit = 13;
  } else if (a2Correct === 6) {
    rawUnit = 14;
  } else if (a2Correct <= 8) {
    rawUnit = 15;
  } else {
    rawUnit = a1Correct >= 9 ? 16 : 15;
  }

  const unlockedUnit = Math.min(safeMaxUnit, Math.max(1, rawUnit));
  const bonusXp = Math.min(
    60,
    10 + unlockedUnit * 3 + (unlockedUnit === safeMaxUnit ? 5 : 0)
  );

  return {
    unlockedUnit,
    bonusXp,
    a1Correct,
    a1Total,
    a2Correct,
    a2Total,
  };
}
