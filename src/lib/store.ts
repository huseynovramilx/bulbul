import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { del, get, set } from "idb-keyval";
import {
  gradeAttemptToSm2Quality,
  type LexemeSrsState,
  updateSm2,
} from "./srs";

export interface CompletedLessonRecord {
  lessonId: string;
  bestAccuracy: number;
  xpEarned: number;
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
  dailyGoalMinutes: DailyGoalMinutes;
  dailyGoalXp: number;
  unlockedUnit: 1 | 2 | 3;
  totalXp: number;
  dailyXpHistory: Record<string, number>;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  gems: number;
  streakFreezes: number;
  completedLessons: Record<string, CompletedLessonRecord>;
  srs: Record<string, LexemeSrsState>;
  reports: ContentReportRecord[];
  soundEnabled: boolean;
}

export interface LearnerStore extends LearnerSnapshot {
  hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  completeOnboarding: (params: {
    dailyGoalMinutes: DailyGoalMinutes;
    unlockedUnit?: 1 | 2 | 3;
  }) => void;
  setDailyGoalMinutes: (minutes: DailyGoalMinutes) => void;
  setUnlockedUnit: (unit: 1 | 2 | 3) => void;
  toggleSound: () => void;
  recordExerciseReview: (
    lexemeIds: string[],
    outcome: { isCorrect: boolean; isRetry?: boolean; hasImperfection?: boolean }
  ) => void;
  completeLessonSession: (params: {
    lessonId: string;
    baseXp: number;
    comboBonusXp: number;
    accuracy: number;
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

function diffDaysBetweenKeys(prevKey: string, nextKey: string): number {
  const [py, pm, pd] = prevKey.split("-").map(Number);
  const [ny, nm, nd] = nextKey.split("-").map(Number);
  const prevUtc = Date.UTC(py, pm - 1, pd);
  const nextUtc = Date.UTC(ny, nm - 1, nd);
  return Math.round((nextUtc - prevUtc) / 86_400_000);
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

export const INITIAL_SNAPSHOT: LearnerSnapshot = {
  hasCompletedOnboarding: false,
  dailyGoalMinutes: 5,
  dailyGoalXp: 15,
  unlockedUnit: 1,
  totalXp: 0,
  dailyXpHistory: {},
  currentStreak: 0,
  longestStreak: 0,
  lastActiveDate: null,
  gems: 50,
  streakFreezes: 1,
  completedLessons: {},
  srs: {},
  reports: [],
  soundEnabled: true,
};

export const useLearnerStore = create<LearnerStore>()(
  persist(
    (setState, getState) => ({
      ...INITIAL_SNAPSHOT,
      hasHydrated: false,

      setHasHydrated: (hydrated) => setState({ hasHydrated: hydrated }),

      completeOnboarding: ({ dailyGoalMinutes, unlockedUnit }) =>
        setState((state) => ({
          hasCompletedOnboarding: true,
          dailyGoalMinutes,
          dailyGoalXp: GOAL_MINUTES_TO_XP[dailyGoalMinutes],
          unlockedUnit:
            unlockedUnit && unlockedUnit > state.unlockedUnit
              ? unlockedUnit
              : state.unlockedUnit,
        })),

      setDailyGoalMinutes: (minutes) =>
        setState({
          dailyGoalMinutes: minutes,
          dailyGoalXp: GOAL_MINUTES_TO_XP[minutes],
        }),

      setUnlockedUnit: (unit) =>
        setState((state) => ({
          hasCompletedOnboarding: true,
          unlockedUnit: unit > state.unlockedUnit ? unit : state.unlockedUnit,
        })),

      toggleSound: () =>
        setState((state) => ({ soundEnabled: !state.soundEnabled })),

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

      completeLessonSession: ({ lessonId, baseXp, comboBonusXp, accuracy }) => {
        const state = getState();
        const now = new Date();
        const todayKey = getLocalDateKey(now);
        const totalEarnedXp = Math.max(5, baseXp + comboBonusXp);
        const gemsEarned = accuracy >= 90 ? 10 : 5;

        let newStreak = state.currentStreak;
        let nextFreezes = state.streakFreezes;
        let streakFreezeUsed = false;

        if (!state.lastActiveDate) {
          newStreak = 1;
        } else {
          const dayDiff = diffDaysBetweenKeys(state.lastActiveDate, todayKey);
          if (dayDiff === 0) {
            newStreak = Math.max(1, state.currentStreak);
          } else if (dayDiff === 1) {
            newStreak = state.currentStreak + 1;
          } else if (dayDiff === 2 && state.streakFreezes > 0) {
            // Missed 1 day — Seriya Qoruyucusu (Streak Freeze) protects the streak!
            nextFreezes = state.streakFreezes - 1;
            newStreak = state.currentStreak + 1;
            streakFreezeUsed = true;
          } else if (dayDiff > 1) {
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
        if (lessonId !== "practice") {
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

        // Auto-unlock next unit when lesson X-5 is completed!
        let nextUnlockedUnit = state.unlockedUnit;
        if (lessonId === "1-5" && nextUnlockedUnit < 2) nextUnlockedUnit = 2;
        if (lessonId === "2-5" && nextUnlockedUnit < 3) nextUnlockedUnit = 3;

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
        setState((state) => ({
          ...state,
          ...merged,
        })),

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
        dailyGoalMinutes: state.dailyGoalMinutes,
        dailyGoalXp: state.dailyGoalXp,
        unlockedUnit: state.unlockedUnit,
        totalXp: state.totalXp,
        dailyXpHistory: state.dailyXpHistory,
        currentStreak: state.currentStreak,
        longestStreak: state.longestStreak,
        lastActiveDate: state.lastActiveDate,
        gems: state.gems,
        streakFreezes: state.streakFreezes,
        completedLessons: state.completedLessons,
        srs: state.srs,
        reports: state.reports,
        soundEnabled: state.soundEnabled,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
