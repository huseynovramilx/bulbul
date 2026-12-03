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

export const MIN_EASE_FACTOR = 1.3;
export const DEFAULT_EASE_FACTOR = 2.5;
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
 * Quality 0..2 = lapse (reset repetitions to 0, due immediately for weak-word practice).
 * Quality 3..5 = recall success (intervals: 1d -> 6d -> round(prev * EF)).
 */
export function updateSm2(
  prev: LexemeSrsState | undefined,
  lexemeId: string,
  quality: Sm2Quality,
  now: Date = new Date()
): LexemeSrsState {
  const state = prev ?? createInitialSrsState(lexemeId, now);

  const delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  const nextEase = Math.max(
    MIN_EASE_FACTOR,
    Number((state.easeFactor + delta).toFixed(2))
  );

  if (quality < 3) {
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

export function isLexemeDueOrWeak(
  state: LexemeSrsState,
  now: Date = new Date()
): boolean {
  if (state.repetitions === 0) return true;
  if (state.easeFactor <= 1.9 && state.lapseCount > 0) return true;
  return new Date(state.nextReviewAt).getTime() <= now.getTime();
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
    // 1. Lapsed / zero-repetition items first
    if (a.repetitions === 0 && b.repetitions > 0) return -1;
    if (b.repetitions === 0 && a.repetitions > 0) return 1;

    // 2. Earlier nextReviewAt first
    const timeDiff =
      new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime();
    if (timeDiff !== 0) return timeDiff;

    // 3. Lower easeFactor first
    if (a.easeFactor !== b.easeFactor) return a.easeFactor - b.easeFactor;

    // 4. Higher lapseCount first
    return b.lapseCount - a.lapseCount;
  });

  return dueOrWeak.slice(0, limit).map((item) => item.lexemeId);
}
