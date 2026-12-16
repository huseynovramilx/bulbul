import { getSupabaseClient } from "./supabase";
import { MAX_UNIT_NUMBER } from "./curriculum";
import type { LevelScale } from "./levels";
import type {
  CompletedLessonRecord,
  ContentReportRecord,
  LearnerSnapshot,
} from "./store";
import type { LexemeSrsState } from "./srs";

export interface SyncableData {
  totalXp: number;
  dailyGoalXp: number;
  levelScale?: LevelScale;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  gems: number;
  streakFreezes: number;
  unlockedUnit: number;
  dailyXpHistory: Record<string, number>;
  completedLessons: Record<string, CompletedLessonRecord>;
  srs: Record<string, LexemeSrsState>;
}

/**
 * Pure, idempotent Guest-to-Account merge strategy:
 * - MAX on totalXp, currentStreak, longestStreak, gems, streakFreezes, unlockedUnit
 * - Per-day MAX on dailyXpHistory
 * - Union of completedLessons (keeping highest accuracy & XP)
 * - Latest lastReviewedAt wins per lexeme in SRS state
 */
export function mergeLearnerData(
  local: SyncableData,
  remote: SyncableData
): SyncableData {
  const mergedDailyXp: Record<string, number> = { ...remote.dailyXpHistory };
  for (const [dateKey, xp] of Object.entries(local.dailyXpHistory)) {
    mergedDailyXp[dateKey] = Math.max(mergedDailyXp[dateKey] ?? 0, xp);
  }

  const mergedLessons: Record<string, CompletedLessonRecord> = {
    ...remote.completedLessons,
  };
  for (const [lessonId, locRec] of Object.entries(local.completedLessons)) {
    const remRec = mergedLessons[lessonId];
    if (!remRec) {
      mergedLessons[lessonId] = locRec;
    } else {
      mergedLessons[lessonId] = {
        lessonId,
        bestAccuracy: Math.max(locRec.bestAccuracy, remRec.bestAccuracy),
        xpEarned: Math.max(locRec.xpEarned, remRec.xpEarned),
        completedCount: Math.max(locRec.completedCount, remRec.completedCount),
        completedAt:
          locRec.completedAt >= remRec.completedAt
            ? locRec.completedAt
            : remRec.completedAt,
      };
    }
  }

  const mergedSrs: Record<string, LexemeSrsState> = { ...remote.srs };
  for (const [lexId, locSrs] of Object.entries(local.srs)) {
    const remSrs = mergedSrs[lexId];
    if (
      !remSrs ||
      new Date(locSrs.lastReviewedAt).getTime() >=
        new Date(remSrs.lastReviewedAt).getTime()
    ) {
      mergedSrs[lexId] = locSrs;
    }
  }

  const latestActiveDate =
    local.lastActiveDate && remote.lastActiveDate
      ? local.lastActiveDate >= remote.lastActiveDate
        ? local.lastActiveDate
        : remote.lastActiveDate
      : local.lastActiveDate || remote.lastActiveDate;

  const maxUnlocked = Math.min(
    MAX_UNIT_NUMBER,
    Math.max(1, local.unlockedUnit, remote.unlockedUnit)
  );

  const resolvedScale: LevelScale =
    local.levelScale === "ielts" || local.levelScale === "cefr"
      ? local.levelScale
      : remote.levelScale === "ielts"
      ? "ielts"
      : "cefr";

  return {
    totalXp: Math.max(local.totalXp, remote.totalXp),
    dailyGoalXp: local.dailyGoalXp || remote.dailyGoalXp || 30,
    levelScale: resolvedScale,
    currentStreak: Math.max(local.currentStreak, remote.currentStreak),
    longestStreak: Math.max(local.longestStreak, remote.longestStreak),
    lastActiveDate: latestActiveDate,
    gems: Math.max(local.gems, remote.gems),
    streakFreezes: Math.max(local.streakFreezes, remote.streakFreezes),
    unlockedUnit: maxUnlocked,
    dailyXpHistory: mergedDailyXp,
    completedLessons: mergedLessons,
    srs: mergedSrs,
  };
}

/**
 * Syncs local Guest IndexedDB state with Supabase tables (learner_profiles, completed_lessons, lexeme_srs).
 * Safe no-op when Supabase env vars are not configured or user is signed out.
 */
export async function syncGuestToAccount(
  localSnapshot: LearnerSnapshot
): Promise<{ synced: boolean; merged?: SyncableData; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { synced: false };
  }

  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();

  if (authErr || !user) {
    return { synced: false };
  }

  const [profileRes, lessonsRes, srsRes] = await Promise.all([
    supabase
      .from("learner_profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase.from("completed_lessons").select("*").eq("user_id", user.id),
    supabase.from("lexeme_srs").select("*").eq("user_id", user.id),
  ]);

  if (profileRes.error) {
    return { synced: false, error: profileRes.error.message };
  }

  const remoteLessons: Record<string, CompletedLessonRecord> = {};
  for (const row of lessonsRes.data ?? []) {
    remoteLessons[row.lesson_id] = {
      lessonId: row.lesson_id,
      bestAccuracy: Number(row.best_accuracy ?? 100),
      xpEarned: Number(row.xp_earned ?? 15),
      completedCount: Number(row.completed_count ?? 1),
      completedAt: row.completed_at,
    };
  }

  const remoteSrs: Record<string, LexemeSrsState> = {};
  for (const row of srsRes.data ?? []) {
    remoteSrs[row.lexeme_id] = {
      lexemeId: row.lexeme_id,
      repetitions: Number(row.repetitions ?? 0),
      intervalDays: Number(row.interval_days ?? 0),
      easeFactor: Number(row.ease_factor ?? 2.5),
      nextReviewAt: row.next_review_at,
      correctCount: Number(row.correct_count ?? 0),
      lapseCount: Number(row.lapse_count ?? 0),
      lastReviewedAt: row.last_reviewed_at,
    };
  }

  const remoteData: SyncableData = profileRes.data
    ? {
        totalXp: Number(profileRes.data.total_xp ?? 0),
        dailyGoalXp: Number(profileRes.data.daily_goal_xp ?? 30),
        levelScale:
          profileRes.data.level_scale === "ielts" ? "ielts" : "cefr",
        currentStreak: Number(profileRes.data.current_streak ?? 0),
        longestStreak: Number(profileRes.data.longest_streak ?? 0),
        lastActiveDate: profileRes.data.last_active_date ?? null,
        gems: Number(profileRes.data.gems ?? 50),
        streakFreezes: Number(profileRes.data.streak_freezes ?? 0),
        unlockedUnit: Math.min(
          MAX_UNIT_NUMBER,
          Math.max(1, Number(profileRes.data.unlocked_unit ?? 1) || 1)
        ),
        dailyXpHistory:
          (profileRes.data.daily_xp_history as Record<string, number>) ?? {},
        completedLessons: remoteLessons,
        srs: remoteSrs,
      }
    : {
        totalXp: 0,
        dailyGoalXp: localSnapshot.dailyGoalXp,
        levelScale: localSnapshot.levelScale,
        currentStreak: 0,
        longestStreak: 0,
        lastActiveDate: null,
        gems: 50,
        streakFreezes: 0,
        unlockedUnit: 1,
        dailyXpHistory: {},
        completedLessons: {},
        srs: {},
      };

  const merged = mergeLearnerData(
    {
      totalXp: localSnapshot.totalXp,
      dailyGoalXp: localSnapshot.dailyGoalXp,
      levelScale:
        localSnapshot.levelScale === "cefr" &&
        profileRes.data?.level_scale === "ielts" &&
        !localSnapshot.hasCompletedOnboarding
          ? "ielts"
          : localSnapshot.levelScale,
      currentStreak: localSnapshot.currentStreak,
      longestStreak: localSnapshot.longestStreak,
      lastActiveDate: localSnapshot.lastActiveDate,
      gems: localSnapshot.gems,
      streakFreezes: localSnapshot.streakFreezes,
      unlockedUnit: localSnapshot.unlockedUnit,
      dailyXpHistory: localSnapshot.dailyXpHistory,
      completedLessons: localSnapshot.completedLessons,
      srs: localSnapshot.srs,
    },
    remoteData
  );

  // Upsert merged profile, completed lessons, and SRS rows idempotently.
  // Gracefully fall back if migration 004 (level_scale) has not yet been applied on remote DB.
  const baseProfilePayload = {
    user_id: user.id,
    total_xp: merged.totalXp,
    daily_goal_xp: merged.dailyGoalXp,
    current_streak: merged.currentStreak,
    longest_streak: merged.longestStreak,
    last_active_date: merged.lastActiveDate,
    gems: merged.gems,
    streak_freezes: merged.streakFreezes,
    unlocked_unit: merged.unlockedUnit,
    daily_xp_history: merged.dailyXpHistory,
    updated_at: new Date().toISOString(),
  };

  const upsertWithScale = await supabase.from("learner_profiles").upsert({
    ...baseProfilePayload,
    level_scale: merged.levelScale ?? "cefr",
  });
  if (upsertWithScale.error) {
    await supabase.from("learner_profiles").upsert(baseProfilePayload);
  }

  const lessonRows = Object.values(merged.completedLessons).map((rec) => ({
    user_id: user.id,
    lesson_id: rec.lessonId,
    best_accuracy: rec.bestAccuracy,
    xp_earned: rec.xpEarned,
    completed_count: rec.completedCount,
    completed_at: rec.completedAt,
  }));
  if (lessonRows.length > 0) {
    await supabase.from("completed_lessons").upsert(lessonRows);
  }

  const srsRows = Object.values(merged.srs).map((item) => ({
    user_id: user.id,
    lexeme_id: item.lexemeId,
    repetitions: item.repetitions,
    interval_days: item.intervalDays,
    ease_factor: item.easeFactor,
    next_review_at: item.nextReviewAt,
    correct_count: item.correctCount,
    lapse_count: item.lapseCount,
    last_reviewed_at: item.lastReviewedAt,
  }));
  if (srsRows.length > 0) {
    await supabase.from("lexeme_srs").upsert(srsRows);
  }

  return { synced: true, merged };
}

export async function pushContentReportToSupabase(
  report: ContentReportRecord
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    await supabase.from("content_reports").insert({
      user_id: user?.id ?? null,
      lesson_id: report.lessonId,
      exercise_id: report.exerciseId,
      user_answer: report.userAnswer,
      expected_answer: report.expectedAnswer,
      reason: "my_answer_should_be_accepted",
    });
  } catch {
    // Saved locally in IndexedDB regardless
  }
}
