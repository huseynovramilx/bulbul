import { beforeEach, describe, expect, it } from "vitest";
import { computeLiveStreak, useLearnerStore } from "./store";

describe("Learner Store: Placement Reward Guard & Streak Expiration (store.ts)", () => {
  beforeEach(() => {
    useLearnerStore.getState().resetGuestProgress();
  });

  it("awards placement XP & gems only once while still allowing higher unit unlocks on retake (Bug #6)", () => {
    const first = useLearnerStore.getState().completePlacementCheck({
      unlockedUnit: 2,
      bonusXp: 25,
      accuracy: 62,
    });
    expect(first.rewarded).toBe(true);
    expect(first.earnedXp).toBe(25);
    expect(useLearnerStore.getState().totalXp).toBe(25);
    expect(useLearnerStore.getState().unlockedUnit).toBe(2);
    const gemsAfterFirst = useLearnerStore.getState().gems;

    // Retaking placement check unlocks Unit 3 if score improves, but grants 0 repeat XP/gems
    const second = useLearnerStore.getState().completePlacementCheck({
      unlockedUnit: 3,
      bonusXp: 40,
      accuracy: 100,
    });
    expect(second.rewarded).toBe(false);
    expect(second.earnedXp).toBe(0);
    expect(useLearnerStore.getState().totalXp).toBe(25);
    expect(useLearnerStore.getState().gems).toBe(gemsAfterFirst);
    expect(useLearnerStore.getState().unlockedUnit).toBe(3);
  });

  it("expires stale streaks to 0 after missed days while honoring 1-day Streak Freeze protection (Bug #7)", () => {
    // Active yesterday -> alive
    expect(
      computeLiveStreak(
        { currentStreak: 5, lastActiveDate: "2026-12-02", streakFreezes: 0 },
        "2026-12-03"
      )
    ).toBe(5);

    // Missed 1 full day (dayDiff = 2) WITHOUT freeze -> expired (0)
    expect(
      computeLiveStreak(
        { currentStreak: 5, lastActiveDate: "2026-12-01", streakFreezes: 0 },
        "2026-12-03"
      )
    ).toBe(0);

    // Missed 1 full day (dayDiff = 2) WITH freeze -> protected today (5)
    expect(
      computeLiveStreak(
        { currentStreak: 5, lastActiveDate: "2026-12-01", streakFreezes: 1 },
        "2026-12-03"
      )
    ).toBe(5);

    // Missed 2+ full days (dayDiff >= 3) even with 1 freeze -> expired (0)
    expect(
      computeLiveStreak(
        { currentStreak: 5, lastActiveDate: "2026-11-30", streakFreezes: 1 },
        "2026-12-03"
      )
    ).toBe(0);

    // Store reconciliation resets currentStreak to 0
    useLearnerStore.setState({
      currentStreak: 7,
      longestStreak: 7,
      lastActiveDate: "2026-11-25",
      streakFreezes: 1,
    });
    useLearnerStore.getState().reconcileStreakForDate("2026-12-03");
    expect(useLearnerStore.getState().currentStreak).toBe(0);
    expect(useLearnerStore.getState().longestStreak).toBe(7);
  });

  it("dynamically unlocks the next unit upon completing any unit checkpoint (*-5) up to Unit 8", () => {
    useLearnerStore.getState().completeLessonSession({
      lessonId: "3-5",
      baseXp: 25,
      comboBonusXp: 5,
      accuracy: 100,
    });
    expect(useLearnerStore.getState().unlockedUnit).toBe(4);

    useLearnerStore.getState().completeLessonSession({
      lessonId: "5-5",
      baseXp: 25,
      comboBonusXp: 0,
      accuracy: 95,
    });
    expect(useLearnerStore.getState().unlockedUnit).toBe(6);

    useLearnerStore.getState().completeLessonSession({
      lessonId: "6-5",
      baseXp: 30,
      comboBonusXp: 5,
      accuracy: 100,
    });
    expect(useLearnerStore.getState().unlockedUnit).toBe(7);

    useLearnerStore.getState().completeLessonSession({
      lessonId: "7-5",
      baseXp: 30,
      comboBonusXp: 5,
      accuracy: 100,
    });
    expect(useLearnerStore.getState().unlockedUnit).toBe(8);

    // Completing Unit 8 checkpoint unlocks Unit 9 (CEFR A2)
    useLearnerStore.getState().completeLessonSession({
      lessonId: "8-5",
      baseXp: 30,
      comboBonusXp: 5,
      accuracy: 100,
    });
    expect(useLearnerStore.getState().unlockedUnit).toBe(9);

    // Completing Unit 16 checkpoint unlocks Unit 17 (CEFR B1)
    useLearnerStore.getState().completeLessonSession({
      lessonId: "16-5",
      baseXp: 35,
      comboBonusXp: 5,
      accuracy: 100,
    });
    expect(useLearnerStore.getState().unlockedUnit).toBe(17);

    // Completing Unit 24 checkpoint unlocks Unit 25 (CEFR B2)
    useLearnerStore.getState().completeLessonSession({
      lessonId: "24-5",
      baseXp: 35,
      comboBonusXp: 5,
      accuracy: 100,
    });
    expect(useLearnerStore.getState().unlockedUnit).toBe(25);

    // Completing final unit checkpoint clamps cleanly at MAX_UNIT_NUMBER (32)
    useLearnerStore.getState().completeLessonSession({
      lessonId: "32-5",
      baseXp: 35,
      comboBonusXp: 5,
      accuracy: 100,
    });
    expect(useLearnerStore.getState().unlockedUnit).toBe(32);
  });

  it("promotes returning learners with completed 16-5 or 24-5 on reconciliation", () => {
    useLearnerStore.setState({
      unlockedUnit: 16,
      completedLessons: {
        "16-5": {
          lessonId: "16-5",
          bestAccuracy: 100,
          xpEarned: 35,
          completedCount: 1,
          completedAt: "2026-12-16T12:00:00.000Z",
        },
      },
    });
    useLearnerStore.getState().reconcileStreakForDate();
    expect(useLearnerStore.getState().unlockedUnit).toBe(17);

    useLearnerStore.setState({
      unlockedUnit: 24,
      completedLessons: {
        "24-5": {
          lessonId: "24-5",
          bestAccuracy: 100,
          xpEarned: 35,
          completedCount: 1,
          completedAt: "2026-12-17T12:00:00.000Z",
        },
      },
    });
    useLearnerStore.getState().reconcileStreakForDate();
    expect(useLearnerStore.getState().unlockedUnit).toBe(25);
  });

  it("defaults levelScale to cefr, switches cleanly to ielts, and resets on guest reset", () => {
    expect(useLearnerStore.getState().levelScale).toBe("cefr");
    useLearnerStore.getState().setLevelScale("ielts");
    expect(useLearnerStore.getState().levelScale).toBe("ielts");

    useLearnerStore.getState().resetGuestProgress();
    expect(useLearnerStore.getState().levelScale).toBe("cefr");
  });

  it("awards XP, gems, and streak for pack:* sessions without adding them to completedLessons", () => {
    const beforeXp = useLearnerStore.getState().totalXp;
    const beforeGems = useLearnerStore.getState().gems;

    const result = useLearnerStore.getState().completeLessonSession({
      lessonId: "pack:a2-home-everyday",
      baseXp: 15,
      comboBonusXp: 3,
      accuracy: 95,
      todayOverride: "2026-12-21",
    });

    const after = useLearnerStore.getState();
    expect(result.totalEarnedXp).toBe(18);
    expect(after.totalXp).toBe(beforeXp + 18);
    expect(after.gems).toBe(beforeGems + 10);
    expect(after.currentStreak).toBeGreaterThanOrEqual(1);
    expect(after.completedLessons["pack:a2-home-everyday"]).toBeUndefined();
    expect(Object.keys(after.completedLessons)).toHaveLength(0);
  });

  it("records reading:* completions in completedReadings with XP/gems/streak without polluting completedLessons", () => {
    const beforeXp = useLearnerStore.getState().totalXp;
    const beforeGems = useLearnerStore.getState().gems;

    const first = useLearnerStore.getState().completeLessonSession({
      lessonId: "reading:b2-cooling-megacities",
      baseXp: 20,
      comboBonusXp: 5,
      accuracy: 80,
      todayOverride: "2026-12-26",
    });

    const afterFirst = useLearnerStore.getState();
    expect(first.totalEarnedXp).toBe(25);
    expect(afterFirst.totalXp).toBe(beforeXp + 25);
    expect(afterFirst.gems).toBe(beforeGems + 5);
    expect(afterFirst.currentStreak).toBeGreaterThanOrEqual(1);
    expect(Object.keys(afterFirst.completedLessons)).toHaveLength(0);
    expect(afterFirst.completedReadings["b2-cooling-megacities"]).toMatchObject(
      {
        readingId: "b2-cooling-megacities",
        bestAccuracy: 80,
        completedCount: 1,
      }
    );

    // Repeating with 100% accuracy updates bestAccuracy, increments completedCount, and awards +10 gems
    useLearnerStore.getState().completeLessonSession({
      lessonId: "reading:b2-cooling-megacities",
      baseXp: 20,
      comboBonusXp: 0,
      accuracy: 100,
      todayOverride: "2026-12-26",
    });

    const afterSecond = useLearnerStore.getState();
    expect(afterSecond.gems).toBe(beforeGems + 15);
    expect(afterSecond.completedReadings["b2-cooling-megacities"]).toMatchObject(
      {
        readingId: "b2-cooling-megacities",
        bestAccuracy: 100,
        completedCount: 2,
      }
    );
    expect(Object.keys(afterSecond.completedLessons)).toHaveLength(0);
  });

  it("records studio:* completions in completedStudioPrompts with XP/gems/streak without polluting lessons or readings", () => {
    const beforeXp = useLearnerStore.getState().totalXp;
    const beforeGems = useLearnerStore.getState().gems;

    const first = useLearnerStore.getState().completeLessonSession({
      lessonId: "studio:wt2-ai-education-teachers",
      baseXp: 25,
      comboBonusXp: 5,
      accuracy: 92,
      todayOverride: "2026-12-28",
    });

    const after = useLearnerStore.getState();
    expect(first.totalEarnedXp).toBe(30);
    expect(after.totalXp).toBe(beforeXp + 30);
    expect(after.gems).toBe(beforeGems + 10);
    expect(after.currentStreak).toBeGreaterThanOrEqual(1);
    expect(Object.keys(after.completedLessons)).toHaveLength(0);
    expect(Object.keys(after.completedReadings)).toHaveLength(0);
    expect(
      after.completedStudioPrompts["wt2-ai-education-teachers"]
    ).toMatchObject({
      promptId: "wt2-ai-education-teachers",
      bestScore: 92,
      completedCount: 1,
    });
  });
});
