import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import { del, get, set } from "idb-keyval";
import {
  gradeAttemptToSm2Quality,
  type LexemeSrsState,
  updateSm2,
} from "./srs";
import { MAX_UNIT_NUMBER } from "./curriculum";
import type { LevelScale } from "./levels";

export interface CompletedLessonRecord {
  lessonId: string;
  bestAccuracy: number;
  xpEarned: number;
  completedCount: number;
  completedAt: string;
}

export interface CompletedReadingRecord {
  readingId: string;
  bestAccuracy: number;
  completedCount: number;
  completedAt: string;
}

export interface CompletedStudioRecord {
  promptId: string;
  bestScore: number;
  completedCount: number;
  completedAt: string;
}

export interface ContentReportRecord {
  id: string;
  lessonId: string;
  exerciseId: string;
  userAnswer: string;
  expectedAnswer: string;
  createdAt: string;
}

export type DailyGoalMinutes = 5 | 10 | 15;

export const GOAL_MINUTES_TO_XP: Record<DailyGoalMinutes, number> = {
  5: 15,
  10: 30,
  15: 50,
};

export const STREAK_FREEZE_COST_GEMS = 40;

export interface LearnerSnapshot {
  hasCompletedOnboarding: boolean;
  placementRewardClaimed: boolean;
  dailyGoalMinutes: DailyGoalMinutes;
  dailyGoalXp: number;
  levelScale: LevelScale;
  unlockedUnit: number;
  totalXp: number;
  dailyXpHistory: Record<string, number>;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  gems: number;
  streakFreezes: number;
  completedLessons: Record<string, CompletedLessonRecord>;
  completedReadings: Record<string, CompletedReadingRecord>;
  completedStudioPrompts: Record<string, CompletedStudioRecord>;
  srs: Record<string, LexemeSrsState>;
  reports: ContentReportRecord[];
  soundEnabled: boolean;
  dailyReminderEnabled: boolean;
}

export interface LearnerStore extends LearnerSnapshot {
  hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  reconcileStreakForDate: (todayKey?: string) => void;
  completeOnboarding: (params: {
    dailyGoalMinutes: DailyGoalMinutes;
    unlockedUnit?: number;
  }) => void;
  setDailyGoalMinutes: (minutes: DailyGoalMinutes) => void;
  setLevelScale: (scale: LevelScale) => void;
  setUnlockedUnit: (unit: number) => void;
  completePlacementCheck: (params: {
    unlockedUnit: number;
    bonusXp: number;
    accuracy: number;
  }) => {
    rewarded: boolean;
    earnedXp: number;
    gemsEarned: number;
  };
  toggleSound: () => void;
  setDailyReminderEnabled: (enabled: boolean) => void;
  recordExerciseReview: (
    lexemeIds: string[],
    outcome: { isCorrect: boolean; isRetry?: boolean; hasImperfection?: boolean }
  ) => void;
  completeLessonSession: (params: {
    lessonId: string;
    baseXp: number;
    comboBonusXp: number;
    accuracy: number;
    todayOverride?: string;
  }) => {
    totalEarnedXp: number;
    gemsEarned: number;
    newStreak: number;
    streakFreezeUsed: boolean;
  };
  purchaseStreakFreeze: () => boolean;
  addContentReport: (params: {
    lessonId: string;
    exerciseId: string;
    userAnswer: string;
    expectedAnswer: string;
  }) => ContentReportRecord;
  applyMergedSnapshot: (merged: Partial<LearnerSnapshot>) => void;
  resetGuestProgress: () => void;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function diffDaysBetweenKeys(prevKey: string, nextKey: string): number {
  const [py, pm, pd] = prevKey.split("-").map(Number);
  const [ny, nm, nd] = nextKey.split("-").map(Number);
  const prevUtc = Date.UTC(py, pm - 1, pd);
  const nextUtc = Date.UTC(ny, nm - 1, nd);
  return Math.round((nextUtc - prevUtc) / 86_400_000);
}

/**
 * Computes the live streak as of `todayKey`, resetting to 0 when missed days exceed protection:
 * - Active today or yesterday (dayDiff <= 1): streak remains intact
 * - Missed 1 day with an active Streak Freeze (dayDiff === 2 && streakFreezes > 0): protected today
 * - Missed >= 2 days, or missed 1 day with 0 freezes: streak is broken -> 0
 */
export function computeLiveStreak(
  params: {
    currentStreak: number;
    lastActiveDate: string | null;
    streakFreezes: number;
  },
  todayKey: string = getLocalDateKey()
): number {
  if (!params.lastActiveDate || params.currentStreak <= 0) {
    return 0;
  }
  const dayDiff = diffDaysBetweenKeys(params.lastActiveDate, todayKey);
  if (dayDiff <= 1) {
    return params.currentStreak;
  }
  if (dayDiff === 2 && params.streakFreezes > 0) {
    return params.currentStreak;
  }
  return 0;
}

const idbStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    if (typeof window === "undefined") return null;
    try {
      return (await get<string>(name)) ?? null;
    } catch {
      return window.localStorage.getItem(name);
    }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    if (typeof window === "undefined") return;
    try {
      await set(name, value);
    } catch {
      window.localStorage.setItem(name, value);
    }
  },
  removeItem: async (name: string): Promise<void> => {
    if (typeof window === "undefined") return;
    try {
      await del(name);
    } catch {
      window.localStorage.removeItem(name);
    }
  },
};

export function computePromotedUnlockedUnit(
  unlockedUnit: number,
  completedLessons: Record<string, unknown>
): number {
  let best = Math.min(MAX_UNIT_NUMBER, Math.max(1, unlockedUnit));
  for (const lessonId of Object.keys(completedLessons)) {
    const match = /^(\d+)-5$/.exec(lessonId);
    if (match) {
      const candidateNext = Math.min(MAX_UNIT_NUMBER, Number(match[1]) + 1);
      if (candidateNext > best) {
        best = candidateNext;
      }
    }
  }
  return best;
}

export const INITIAL_SNAPSHOT: LearnerSnapshot = {
  hasCompletedOnboarding: false,
  placementRewardClaimed: false,
  dailyGoalMinutes: 5,
  dailyGoalXp: 15,
  levelScale: "cefr",
  unlockedUnit: 1,
  totalXp: 0,
  dailyXpHistory: {},
  currentStreak: 0,
  longestStreak: 0,
  lastActiveDate: null,
  gems: 50,
  streakFreezes: 1,
  completedLessons: {},
  completedReadings: {},
  completedStudioPrompts: {},
  srs: {},
  reports: [],
  soundEnabled: true,
  dailyReminderEnabled: false,
};

export const useLearnerStore = create<LearnerStore>()(
  persist(
    (setState, getState) => ({
      ...INITIAL_SNAPSHOT,
      hasHydrated: false,

      setHasHydrated: (hydrated) => setState({ hasHydrated: hydrated }),

      reconcileStreakForDate: (todayKey = getLocalDateKey()) =>
        setState((state) => {
          const live = computeLiveStreak(state, todayKey);
          const promotedUnit = computePromotedUnlockedUnit(
            state.unlockedUnit,
            state.completedLessons
          );
          const updates: Partial<LearnerSnapshot> = {};
          if (live !== state.currentStreak) {
            updates.currentStreak = live;
          }
          if (promotedUnit !== state.unlockedUnit) {
            updates.unlockedUnit = promotedUnit;
          }
          return Object.keys(updates).length > 0 ? updates : {};
        }),

      completeOnboarding: ({ dailyGoalMinutes, unlockedUnit }) =>
        setState((state) => {
          const clamped = unlockedUnit
            ? Math.min(MAX_UNIT_NUMBER, Math.max(1, unlockedUnit))
            : state.unlockedUnit;
          return {
            hasCompletedOnboarding: true,
            dailyGoalMinutes,
            dailyGoalXp: GOAL_MINUTES_TO_XP[dailyGoalMinutes],
            unlockedUnit:
              clamped > state.unlockedUnit ? clamped : state.unlockedUnit,
          };
        }),

      setDailyGoalMinutes: (minutes) =>
        setState({
          dailyGoalMinutes: minutes,
          dailyGoalXp: GOAL_MINUTES_TO_XP[minutes],
        }),

      setLevelScale: (scale) => setState({ levelScale: scale }),

      setUnlockedUnit: (unit) =>
        setState((state) => {
          const clamped = Math.min(MAX_UNIT_NUMBER, Math.max(1, unit));
          return {
            hasCompletedOnboarding: true,
            unlockedUnit:
              clamped > state.unlockedUnit ? clamped : state.unlockedUnit,
          };
        }),

      completePlacementCheck: ({ unlockedUnit, bonusXp, accuracy }) => {
        const state = getState();
        const clamped = Math.min(MAX_UNIT_NUMBER, Math.max(1, unlockedUnit));
        const nextUnlocked =
          clamped > state.unlockedUnit ? clamped : state.unlockedUnit;

        if (state.placementRewardClaimed) {
          setState({
            hasCompletedOnboarding: true,
            unlockedUnit: nextUnlocked,
          });
          return {
            rewarded: false,
            earnedXp: 0,
            gemsEarned: 0,
          };
        }

        const res = getState().completeLessonSession({
          lessonId: "practice",
          baseXp: bonusXp,
          comboBonusXp: 0,
          accuracy,
        });
        setState({
          hasCompletedOnboarding: true,
          placementRewardClaimed: true,
          unlockedUnit: nextUnlocked,
        });
        return {
          rewarded: true,
          earnedXp: res.totalEarnedXp,
          gemsEarned: res.gemsEarned,
        };
      },

      toggleSound: () =>
        setState((state) => ({ soundEnabled: !state.soundEnabled })),

      setDailyReminderEnabled: (enabled) =>
        setState({ dailyReminderEnabled: enabled }),

      recordExerciseReview: (lexemeIds, outcome) => {
        const now = new Date();
        const quality = gradeAttemptToSm2Quality(outcome);
        setState((state) => {
          const nextSrs = { ...state.srs };
          for (const lid of lexemeIds) {
            nextSrs[lid] = updateSm2(nextSrs[lid], lid, quality, now);
          }
          return { srs: nextSrs };
        });
      },

      completeLessonSession: ({
        lessonId,
        baseXp,
        comboBonusXp,
        accuracy,
        todayOverride,
      }) => {
        const state = getState();
        const now = new Date();
        const todayKey = todayOverride ?? getLocalDateKey(now);
        const totalEarnedXp = Math.max(5, baseXp + comboBonusXp);
        const gemsEarned = accuracy >= 90 ? 10 : 5;

        const liveStreakBefore = computeLiveStreak(state, todayKey);
        let newStreak = liveStreakBefore;
        let nextFreezes = state.streakFreezes;
        let streakFreezeUsed = false;

        if (!state.lastActiveDate || liveStreakBefore === 0) {
          newStreak = 1;
        } else {
          const dayDiff = diffDaysBetweenKeys(state.lastActiveDate, todayKey);
          if (dayDiff === 0) {
            newStreak = Math.max(1, liveStreakBefore);
          } else if (dayDiff === 1) {
            newStreak = liveStreakBefore + 1;
          } else if (dayDiff === 2 && state.streakFreezes > 0) {
            nextFreezes = state.streakFreezes - 1;
            newStreak = liveStreakBefore + 1;
            streakFreezeUsed = true;
          } else {
            newStreak = 1;
          }
        }

        const nextLongest = Math.max(state.longestStreak, newStreak);
        const prevTodayXp = state.dailyXpHistory[todayKey] ?? 0;
        const nextDailyHistory = {
          ...state.dailyXpHistory,
          [todayKey]: prevTodayXp + totalEarnedXp,
        };

        const nextCompletedLessons = { ...state.completedLessons };
        const nextCompletedReadings = { ...(state.completedReadings ?? {}) };
        const nextCompletedStudioPrompts = {
          ...(state.completedStudioPrompts ?? {}),
        };

        if (lessonId.startsWith("reading:")) {
          const readingId = lessonId.slice("reading:".length);
          const prevRead = nextCompletedReadings[readingId];
          nextCompletedReadings[readingId] = {
            readingId,
            bestAccuracy: prevRead
              ? Math.max(prevRead.bestAccuracy, accuracy)
              : accuracy,
            completedCount: prevRead ? prevRead.completedCount + 1 : 1,
            completedAt: now.toISOString(),
          };
        } else if (lessonId.startsWith("studio:")) {
          const promptId = lessonId.slice("studio:".length);
          const prevStudio = nextCompletedStudioPrompts[promptId];
          nextCompletedStudioPrompts[promptId] = {
            promptId,
            bestScore: prevStudio
              ? Math.max(prevStudio.bestScore, accuracy)
              : accuracy,
            completedCount: prevStudio ? prevStudio.completedCount + 1 : 1,
            completedAt: now.toISOString(),
          };
        } else if (lessonId !== "practice" && !lessonId.startsWith("pack:")) {
          const prevRec = nextCompletedLessons[lessonId];
          nextCompletedLessons[lessonId] = {
            lessonId,
            bestAccuracy: prevRec
              ? Math.max(prevRec.bestAccuracy, accuracy)
              : accuracy,
            xpEarned: prevRec
              ? Math.max(prevRec.xpEarned, totalEarnedXp)
              : totalEarnedXp,
            completedCount: prevRec ? prevRec.completedCount + 1 : 1,
            completedAt: now.toISOString(),
          };
        }

        let nextUnlockedUnit = state.unlockedUnit;
        const finalLessonMatch = /^(\d+)-5$/.exec(lessonId);
        if (finalLessonMatch) {
          const completedUnitNum = Number(finalLessonMatch[1]);
          const candidateNext = Math.min(MAX_UNIT_NUMBER, completedUnitNum + 1);
          if (candidateNext > nextUnlockedUnit) {
            nextUnlockedUnit = candidateNext;
          }
        }

        setState({
          hasCompletedOnboarding: true,
          totalXp: state.totalXp + totalEarnedXp,
          dailyXpHistory: nextDailyHistory,
          currentStreak: newStreak,
          longestStreak: nextLongest,
          lastActiveDate: todayKey,
          gems: state.gems + gemsEarned,
          streakFreezes: nextFreezes,
          completedLessons: nextCompletedLessons,
          completedReadings: nextCompletedReadings,
          completedStudioPrompts: nextCompletedStudioPrompts,
          unlockedUnit: nextUnlockedUnit,
        });

        return {
          totalEarnedXp,
          gemsEarned,
          newStreak,
          streakFreezeUsed,
        };
      },

      purchaseStreakFreeze: () => {
        const state = getState();
        if (state.gems < STREAK_FREEZE_COST_GEMS) {
          return false;
        }
        setState({
          gems: state.gems - STREAK_FREEZE_COST_GEMS,
          streakFreezes: state.streakFreezes + 1,
        });
        return true;
      },

      addContentReport: ({ lessonId, exerciseId, userAnswer, expectedAnswer }) => {
        const report: ContentReportRecord = {
          id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          lessonId,
          exerciseId,
          userAnswer,
          expectedAnswer,
          createdAt: new Date().toISOString(),
        };
        setState((state) => ({
          reports: [report, ...state.reports].slice(0, 100),
        }));
        return report;
      },

      applyMergedSnapshot: (merged) =>
        setState((state) => {
          const nextCompleted = merged.completedLessons ?? state.completedLessons;
          const nextUnlocked = merged.unlockedUnit ?? state.unlockedUnit;
          return {
            ...state,
            ...merged,
            unlockedUnit: computePromotedUnlockedUnit(
              nextUnlocked,
              nextCompleted
            ),
          };
        }),

      resetGuestProgress: () =>
        setState({
          ...INITIAL_SNAPSHOT,
          hasHydrated: true,
        }),
    }),
    {
      name: "bulbul-learner-v1",
      storage: createJSONStorage(() => idbStorage),
      partialize: (state) => ({
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        placementRewardClaimed: state.placementRewardClaimed,
        dailyGoalMinutes: state.dailyGoalMinutes,
        dailyGoalXp: state.dailyGoalXp,
        levelScale: state.levelScale,
        unlockedUnit: state.unlockedUnit,
        totalXp: state.totalXp,
        dailyXpHistory: state.dailyXpHistory,
        currentStreak: state.currentStreak,
        longestStreak: state.longestStreak,
        lastActiveDate: state.lastActiveDate,
        gems: state.gems,
        streakFreezes: state.streakFreezes,
        completedLessons: state.completedLessons,
        completedReadings: state.completedReadings,
        completedStudioPrompts: state.completedStudioPrompts,
        srs: state.srs,
        reports: state.reports,
        soundEnabled: state.soundEnabled,
        dailyReminderEnabled: state.dailyReminderEnabled,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.reconcileStreakForDate();
          state.setHasHydrated(true);
        }
      },
    }
  )
);
