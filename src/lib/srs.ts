export interface LexemeSrsState {
  lexemeId: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: string;
  correctCount: number;
  lapseCount: number;
  lastReviewedAt: string;
}

export type Sm2Quality = 0 | 1 | 2 | 3 | 4 | 5;
export type LexemeMasteryTier = "new" | "weak" | "learning" | "strong";

export const MIN_EASE_FACTOR = 1.3;
export const DEFAULT_EASE_FACTOR = 2.5;
const LAPSE_EASE_PENALTY = 0.2;
const MS_PER_DAY = 86_400_000;

export function createInitialSrsState(
  lexemeId: string,
  now: Date = new Date()
): LexemeSrsState {
  return {
    lexemeId,
    repetitions: 0,
    intervalDays: 0,
    easeFactor: DEFAULT_EASE_FACTOR,
    nextReviewAt: now.toISOString(),
    correctCount: 0,
    lapseCount: 0,
    lastReviewedAt: now.toISOString(),
  };
}

/**
 * Lightweight SM-2 Spaced Repetition update.
 * Quality 0..2 = lapse (reset repetitions to 0, -0.20 ease penalty, due immediately).
 * Quality 3..5 = recall success (intervals: 1d -> 6d -> round(prev * EF)).
 */
export function updateSm2(
  prev: LexemeSrsState | undefined,
  lexemeId: string,
  quality: Sm2Quality,
  now: Date = new Date()
): LexemeSrsState {
  const state = prev ?? createInitialSrsState(lexemeId, now);

  if (quality < 3) {
    const nextEase = Math.max(
      MIN_EASE_FACTOR,
      Number((state.easeFactor - LAPSE_EASE_PENALTY).toFixed(2))
    );
    return {
      lexemeId,
      repetitions: 0,
      intervalDays: 0,
      easeFactor: nextEase,
      nextReviewAt: now.toISOString(),
      correctCount: state.correctCount,
      lapseCount: state.lapseCount + 1,
      lastReviewedAt: now.toISOString(),
    };
  }

  const delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  const nextEase = Math.max(
    MIN_EASE_FACTOR,
    Number((state.easeFactor + delta).toFixed(2))
  );

  let nextIntervalDays: number;
  if (state.repetitions === 0) {
    nextIntervalDays = 1;
  } else if (state.repetitions === 1) {
    nextIntervalDays = 6;
  } else {
    nextIntervalDays = Math.max(1, Math.round(state.intervalDays * nextEase));
  }

  const nextReview = new Date(now.getTime() + nextIntervalDays * MS_PER_DAY);

  return {
    lexemeId,
    repetitions: state.repetitions + 1,
    intervalDays: nextIntervalDays,
    easeFactor: nextEase,
    nextReviewAt: nextReview.toISOString(),
    correctCount: state.correctCount + 1,
    lapseCount: state.lapseCount,
    lastReviewedAt: now.toISOString(),
  };
}

export function gradeAttemptToSm2Quality(params: {
  isCorrect: boolean;
  isRetry?: boolean;
  hasImperfection?: boolean;
}): Sm2Quality {
  if (!params.isCorrect) return 1;
  if (params.isRetry) return 3;
  if (params.hasImperfection) return 4;
  return 5;
}

/**
 * Single source of truth for whether a word needs SM-2 review ("Zəif sözlər"):
 * - Failed most recent attempt (repetitions === 0), OR
 * - Only cleared once since lapsing (e.g. end-of-lesson retry: repetitions === 1 && lapseCount > 0), OR
 * - Scheduled review timestamp is due (nextReviewAt <= now).
 * Once confirmed in a practice review (repetitions >= 2 and nextReviewAt > now), it clears immediately.
 */
export function isLexemeDueOrWeak(
  state: LexemeSrsState,
  now: Date = new Date()
): boolean {
  if (state.repetitions === 0) return true;
  if (state.repetitions === 1 && state.lapseCount > 0) return true;
  return new Date(state.nextReviewAt).getTime() <= now.getTime();
}

/**
 * Unified mastery tier used across Vocabulary badges and Weak-Word filters so
 * a "strong" ("Möhkəm") word is NEVER simultaneously listed under "Zəif sözlər".
 */
export function getLexemeMasteryTier(
  state: LexemeSrsState | undefined,
  now: Date = new Date()
): LexemeMasteryTier {
  if (!state) return "new";
  if (isLexemeDueOrWeak(state, now)) return "weak";
  if (state.repetitions >= 3) return "strong";
  return "learning";
}

/**
 * Selects the highest-priority weak or due lexemes for "Zəif sözləri təkrarla".
 */
export function selectWeakLexemeIds(
  srsMap: Record<string, LexemeSrsState>,
  now: Date = new Date(),
  limit = 10
): string[] {
  const entries = Object.values(srsMap);
  const dueOrWeak = entries.filter((item) => isLexemeDueOrWeak(item, now));

  dueOrWeak.sort((a, b) => {
    // 1. Zero-repetition items first
    if (a.repetitions === 0 && b.repetitions > 0) return -1;
    if (b.repetitions === 0 && a.repetitions > 0) return 1;

    // 2. Recently lapsed (repetitions === 1 && lapseCount > 0) next
    const aLapsedOnce = a.repetitions === 1 && a.lapseCount > 0 ? 1 : 0;
    const bLapsedOnce = b.repetitions === 1 && b.lapseCount > 0 ? 1 : 0;
    if (aLapsedOnce !== bLapsedOnce) return bLapsedOnce - aLapsedOnce;

    // 3. Earlier nextReviewAt first
    const timeDiff =
      new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime();
    if (timeDiff !== 0) return timeDiff;

    // 4. Lower easeFactor first
    if (a.easeFactor !== b.easeFactor) return a.easeFactor - b.easeFactor;

    // 5. Higher lapseCount first
    return b.lapseCount - a.lapseCount;
  });

  return dueOrWeak.slice(0, limit).map((item) => item.lexemeId);
}
