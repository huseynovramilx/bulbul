import { MAX_UNIT_NUMBER } from "./curriculum";

export interface PlacementAnswerRecord {
  difficultyUnit: number;
  isCorrect: boolean;
}

export interface PlacementOutcome {
  unlockedUnit: number;
  bonusXp: number;
  totalCorrect: number;
  totalQuestions: number;
  a1Correct: number;
  a1Total: number;
  a2Correct: number;
  a2Total: number;
  b1Correct: number;
  b1Total: number;
  b2Correct: number;
  b2Total: number;
}

/**
 * Tier-gated placement outcome across CEFR A1 (Units 1–8), A2 (Units 9–16), B1 (Units 17–24), and B2 (Units 25–32):
 * - Learners scoring < 75% on A1 fundamentals are placed monotonically within Units 1–7.
 * - Learners clearing A1 (>= 75%) but < 75% on A2 progress within Units 8–15.
 * - Learners clearing A1 & A2 (>= 75%) but < 75% on B1 progress within Units 16–23.
 * - Learners clearing A1, A2 & B1 (>= 75%) progress across B2 Units 24–32.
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
  let b1Correct = 0;
  let b1Total = 0;
  let b2Correct = 0;
  let b2Total = 0;

  for (const item of results) {
    if (item.difficultyUnit <= 8) {
      a1Total += 1;
      if (item.isCorrect) a1Correct += 1;
    } else if (item.difficultyUnit <= 16) {
      a2Total += 1;
      if (item.isCorrect) a2Correct += 1;
    } else if (item.difficultyUnit <= 24) {
      b1Total += 1;
      if (item.isCorrect) b1Correct += 1;
    } else {
      b2Total += 1;
      if (item.isCorrect) b2Correct += 1;
    }
  }

  const totalCorrect = a1Correct + a2Correct + b1Correct + b2Correct;
  const totalQuestions = results.length;

  const a1Ratio = a1Total > 0 ? a1Correct / a1Total : 1;
  const a2Ratio = a2Total > 0 ? a2Correct / a2Total : 1;
  const b1Ratio = b1Total > 0 ? b1Correct / b1Total : 1;
  const b2Scaled =
    b2Total === 8 || b2Total === 0
      ? b2Correct
      : Math.round((b2Correct / b2Total) * 8);

  let rawUnit: number;

  if (a1Ratio < 0.75) {
    rawUnit =
      a1Correct === 0
        ? 1
        : Math.min(7, Math.max(2, Math.round(a1Ratio * 8) + 1));
  } else if (a1Correct < a1Total - 1 && a2Correct <= 1) {
    rawUnit = 8;
  } else if (a2Ratio < 0.75) {
    const a2GateUnits = [9, 10, 11, 12, 13, 15, 15];
    const bucket = Math.min(6, Math.max(0, Math.round(a2Ratio * 8)));
    rawUnit = a2GateUnits[bucket];
  } else if (a2Correct < a2Total - 1 && b1Correct <= 1) {
    rawUnit = 16;
  } else if (b1Ratio < 0.75) {
    const b1GateUnits = [17, 18, 19, 20, 21, 23, 23];
    const bucket = Math.min(6, Math.max(0, Math.round(b1Ratio * 8)));
    rawUnit = b1GateUnits[bucket];
  } else if (b1Correct < b1Total - 1 && b2Correct <= 1) {
    rawUnit = 24;
  } else if (b2Scaled === 0) {
    rawUnit = 25;
  } else if (b2Scaled === 1) {
    rawUnit = 26;
  } else if (b2Scaled === 2) {
    rawUnit = 27;
  } else if (b2Scaled === 3) {
    rawUnit = 28;
  } else if (b2Scaled === 4) {
    rawUnit = 29;
  } else if (b2Scaled === 5) {
    rawUnit = 30;
  } else if (b2Scaled <= 7) {
    rawUnit = 31;
  } else {
    rawUnit =
      a1Correct >= a1Total - 1 &&
      a2Correct >= a2Total - 1 &&
      b1Correct >= b1Total - 1
        ? 32
        : 31;
  }

  const unlockedUnit = Math.min(safeMaxUnit, Math.max(1, rawUnit));
  const bonusXp = Math.min(
    90,
    10 + unlockedUnit * 3 + (unlockedUnit === safeMaxUnit ? 5 : 0)
  );

  return {
    unlockedUnit,
    bonusXp,
    totalCorrect,
    totalQuestions,
    a1Correct,
    a1Total,
    a2Correct,
    a2Total,
    b1Correct,
    b1Total,
    b2Correct,
    b2Total,
  };
}
