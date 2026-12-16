import { describe, expect, it } from "vitest";
import { mergeLearnerData, type SyncableData } from "./sync";

describe("Guest-to-Account Sync Merge (sync.ts)", () => {
  it("computes MAX XP/streak, union of completedLessons, and latest SRS per lexeme", () => {
    const local: SyncableData = {
      totalXp: 120,
      dailyGoalXp: 30,
      currentStreak: 4,
      longestStreak: 4,
      lastActiveDate: "2026-12-03",
      gems: 75,
      streakFreezes: 2,
      unlockedUnit: 2,
      dailyXpHistory: { "2026-12-03": 45 },
      completedLessons: {
        "1-1": {
          lessonId: "1-1",
          bestAccuracy: 100,
          xpEarned: 20,
          completedCount: 2,
          completedAt: "2026-12-03T10:00:00.000Z",
        },
        "1-2": {
          lessonId: "1-2",
          bestAccuracy: 90,
          xpEarned: 15,
          completedCount: 1,
          completedAt: "2026-12-03T11:00:00.000Z",
        },
      },
      srs: {
        lex_hello: {
          lexemeId: "lex_hello",
          repetitions: 2,
          intervalDays: 6,
          easeFactor: 2.6,
          nextReviewAt: "2026-12-09T10:00:00.000Z",
          correctCount: 2,
          lapseCount: 0,
          lastReviewedAt: "2026-12-03T10:00:00.000Z",
        },
      },
    };

    const remote: SyncableData = {
      totalXp: 95,
      dailyGoalXp: 15,
      currentStreak: 6,
      longestStreak: 8,
      lastActiveDate: "2026-12-02",
      gems: 90,
      streakFreezes: 1,
      unlockedUnit: 1,
      dailyXpHistory: { "2026-12-02": 30, "2026-12-03": 20 },
      completedLessons: {
        "1-1": {
          lessonId: "1-1",
          bestAccuracy: 80,
          xpEarned: 15,
          completedCount: 1,
          completedAt: "2026-12-01T10:00:00.000Z",
        },
        "1-3": {
          lessonId: "1-3",
          bestAccuracy: 100,
          xpEarned: 20,
          completedCount: 1,
          completedAt: "2026-12-02T10:00:00.000Z",
        },
      },
      srs: {
        lex_hello: {
          lexemeId: "lex_hello",
          repetitions: 1,
          intervalDays: 1,
          easeFactor: 2.5,
          nextReviewAt: "2026-12-02T10:00:00.000Z",
          correctCount: 1,
          lapseCount: 0,
          lastReviewedAt: "2026-12-01T10:00:00.000Z",
        },
      },
    };

    const merged = mergeLearnerData(local, remote);

    expect(merged.totalXp).toBe(120);
    expect(merged.currentStreak).toBe(6);
    expect(merged.longestStreak).toBe(8);
    expect(merged.gems).toBe(90);
    expect(merged.unlockedUnit).toBe(2);
    expect(merged.dailyXpHistory["2026-12-03"]).toBe(45);
    expect(merged.dailyXpHistory["2026-12-02"]).toBe(30);
    expect(Object.keys(merged.completedLessons).sort()).toEqual([
      "1-1",
      "1-2",
      "1-3",
    ]);
    expect(merged.completedLessons["1-1"].bestAccuracy).toBe(100);
    expect(merged.srs.lex_hello.repetitions).toBe(2);

    const higherMerged = mergeLearnerData(
      { ...local, unlockedUnit: 5, levelScale: "ielts" },
      { ...remote, unlockedUnit: 6, levelScale: "cefr" }
    );
    expect(higherMerged.unlockedUnit).toBe(6);
    expect(higherMerged.levelScale).toBe("ielts");

    const fallbackRemoteScale = mergeLearnerData(
      { ...local },
      { ...remote, levelScale: "ielts" }
    );
    expect(fallbackRemoteScale.levelScale).toBe("ielts");
  });
});
