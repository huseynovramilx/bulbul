import { describe, expect, it } from "vitest";
import { ALL_LESSONS, UNITS } from "./curriculum";
import {
  CEFR_LEVELS,
  compareLevelTransition,
  computeLearnerLevel,
  DEFAULT_B2_TARGET_PACK_WORDS,
  type LevelUnitLike,
} from "./levels";
import { BONUS_PACK_CATALOG, CORE_PACK_CATALOG } from "./packs";
import { READING_CATALOG } from "./readings";
import { createInitialSrsState, type LexemeSrsState, updateSm2 } from "./srs";
import { STUDIO_CATALOG } from "./studio";

function makeStrongSrs(wordIds: string[]): Record<string, LexemeSrsState> {
  const now = new Date("2026-12-28T12:00:00.000Z");
  const srs: Record<string, LexemeSrsState> = {};
  for (const id of wordIds) {
    let state = createInitialSrsState(id, now);
    state = updateSm2(state, id, 5, now);
    state = updateSm2(state, id, 5, now);
    state = updateSm2(state, id, 5, now);
    srs[id] = state;
  }
  return srs;
}

describe("Recalibrated A1–B2 & IELTS < 4.0 -> 6.0 Level Engine (levels.ts)", () => {
  it("caps official CEFR levels to A1–B2 and starts a brand-new learner at A1 · 0% and IELTS < 4.0 · 0%", () => {
    expect(CEFR_LEVELS).toEqual(["A1", "A2", "B1", "B2"]);

    const cefr = computeLearnerLevel({
      completedLessons: [],
      unlockedUnit: 1,
      scale: "cefr",
    });
    expect(cefr.cefrLevel).toBe("A1");
    expect(cefr.percentToNext).toBe(0);
    expect(cefr.remainingPercent).toBe(100);
    expect(cefr.shortBadge).toBe("A1 · 0%");
    expect(cefr.subtitleAz).toContain("A1 səviyyəsini tamamlamağa 100% qaldı");
    expect(cefr.nextLabel).toBe("A2");
    expect(cefr.isMaxLevel).toBe(false);

    const ielts = computeLearnerLevel({
      completedLessons: [],
      unlockedUnit: 1,
      scale: "ielts",
    });
    expect(ielts.levelCode).toBe("< 4.0");
    expect(ielts.percentToNext).toBe(0);
    expect(ielts.shortBadge).toBe("IELTS < 4.0 · 0%");
    expect(ielts.titleAz).toBe("IELTS Təməl (< 4.0)");
    expect(ielts.subtitleAz).toContain("4.0 / B1");
  });

  it("progresses smoothly through IELTS < 4.0 across A1–A2, enters IELTS 4.0 at B1, IELTS 5.0 at B2, and lands at B2 · 50% (IELTS 5.5) when only core lessons are completed", () => {
    const a1Lessons = UNITS.filter((u) => u.cefrLevel === "A1").flatMap(
      (u) => u.lessons
    );
    const a2Lessons = UNITS.filter((u) => u.cefrLevel === "A2").flatMap(
      (u) => u.lessons
    );
    const b1Lessons = UNITS.filter((u) => u.cefrLevel === "B1").flatMap(
      (u) => u.lessons
    );

    // 36/40 A1 lessons -> A1 · 90% and IELTS < 4.0 · 45% (36/80 foundation lessons)
    const ninetyPctA1 = a1Lessons.slice(0, 36).map((l) => l.id);
    const at90Cefr = computeLearnerLevel({
      completedLessons: ninetyPctA1,
      unlockedUnit: 8,
      scale: "cefr",
    });
    expect(at90Cefr.shortBadge).toBe("A1 · 90%");
    expect(at90Cefr.subtitleAz).toContain("A1 səviyyəsini tamamlamağa 10% qaldı");

    const at90Ielts = computeLearnerLevel({
      completedLessons: ninetyPctA1,
      unlockedUnit: 8,
      scale: "ielts",
    });
    expect(at90Ielts.shortBadge).toBe("IELTS < 4.0 · 45%");

    // All 40 A1 lessons -> A2 · 0% and IELTS < 4.0 · 50%
    const allA1 = a1Lessons.map((l) => l.id);
    const rolledA2Cefr = computeLearnerLevel({
      completedLessons: allA1,
      unlockedUnit: 9,
      scale: "cefr",
    });
    expect(rolledA2Cefr.shortBadge).toBe("A2 · 0%");
    expect(rolledA2Cefr.subtitleAz).toContain("A1 tamamlandı ✓");

    const rolledA2Ielts = computeLearnerLevel({
      completedLessons: allA1,
      unlockedUnit: 9,
      scale: "ielts",
    });
    expect(rolledA2Ielts.shortBadge).toBe("IELTS < 4.0 · 50%");

    // Transition within < 4.0 foundation does not falsely trigger IELTS level-up
    const ieltsFoundationStep = compareLevelTransition(at90Ielts, rolledA2Ielts);
    expect(ieltsFoundationStep.leveledUp).toBe(false);
    expect(ieltsFoundationStep.percentGainDisplay).toBe(5);

    const a1ToA2 = compareLevelTransition(at90Cefr, rolledA2Cefr);
    expect(a1ToA2.leveledUp).toBe(true);
    expect(a1ToA2.percentGainDisplay).toBe(10);

    // Complete all A1 + A2 (80 lessons) -> B1 · 0% and IELTS 4.0 · 0%
    const allA1A2 = [...allA1, ...a2Lessons.map((l) => l.id)];
    const rolledB1Cefr = computeLearnerLevel({
      completedLessons: allA1A2,
      unlockedUnit: 17,
      scale: "cefr",
    });
    expect(rolledB1Cefr.shortBadge).toBe("B1 · 0%");

    const rolledB1Ielts = computeLearnerLevel({
      completedLessons: allA1A2,
      unlockedUnit: 17,
      scale: "ielts",
    });
    expect(rolledB1Ielts.currentIeltsBand).toBe(4.0);
    expect(rolledB1Ielts.shortBadge).toBe("IELTS 4.0 · 0%");
    expect(compareLevelTransition(rolledA2Ielts, rolledB1Ielts).leveledUp).toBe(
      true
    );

    // Halfway through B1 (20/40) -> B1 · 50% and IELTS 4.5 · 0%
    const b1Half = [...allA1A2, ...b1Lessons.slice(0, 20).map((l) => l.id)];
    const b1MidIelts = computeLearnerLevel({
      completedLessons: b1Half,
      unlockedUnit: 21,
      scale: "ielts",
    });
    expect(b1MidIelts.currentIeltsBand).toBe(4.5);
    expect(b1MidIelts.shortBadge).toBe("IELTS 4.5 · 0%");

    // Complete all A1 + A2 + B1 (120 lessons) -> B2 · 0% and IELTS 5.0 · 0%
    const allA1A2B1 = [...allA1A2, ...b1Lessons.map((l) => l.id)];
    const rolledB2Cefr = computeLearnerLevel({
      completedLessons: allA1A2B1,
      unlockedUnit: 25,
      scale: "cefr",
    });
    expect(rolledB2Cefr.shortBadge).toBe("B2 · 0%");
    expect(rolledB2Cefr.subtitleAz).toContain("B1 tamamlandı ✓");

    const rolledB2Ielts = computeLearnerLevel({
      completedLessons: allA1A2B1,
      unlockedUnit: 25,
      scale: "ielts",
    });
    expect(rolledB2Ielts.currentIeltsBand).toBe(5.0);
    expect(rolledB2Ielts.shortBadge).toBe("IELTS 5.0 · 0%");

    // Complete all 160 Core Lessons ONLY (0 packs, 0 readings, 0 studio) -> B2 · 50% and IELTS 5.5 · 0% (never C1 / 7.0!)
    const allCoreIds = ALL_LESSONS.map((l) => l.id);
    const coreOnlyCefr = computeLearnerLevel({
      completedLessons: allCoreIds,
      unlockedUnit: 32,
      scale: "cefr",
    });
    expect(coreOnlyCefr.cefrLevel).toBe("B2");
    expect(coreOnlyCefr.percentToNext).toBe(50);
    expect(coreOnlyCefr.shortBadge).toBe("B2 · 50%");
    expect(coreOnlyCefr.isMaxLevel).toBe(false);
    expect(coreOnlyCefr.subtitleAz).toContain("B2 dərsləri bitdi ✓");

    const coreOnlyIelts = computeLearnerLevel({
      completedLessons: allCoreIds,
      unlockedUnit: 32,
      scale: "ielts",
    });
    expect(coreOnlyIelts.currentIeltsBand).toBe(5.5);
    expect(coreOnlyIelts.percentToNext).toBe(0);
    expect(coreOnlyIelts.shortBadge).toBe("IELTS 5.5 · 0%");
    expect(coreOnlyIelts.isMaxLevel).toBe(false);
  });

  it("caps grammar-only Placement Test at B2 · 44% (IELTS 5.0 · 88%) and reaches B2 · 100% (IELTS 6.0 · 100%) only with multi-skill mastery while excluding Bonus packs", () => {
    const now = new Date("2026-12-28T12:00:00.000Z");

    // Acing 32/32 on Placement unlocks Unit 32 (credits 35/40 B2 lessons = 0.875 * 0.50 = 43.75%)
    const placedMaxCefr = computeLearnerLevel({
      completedLessons: [],
      unlockedUnit: 32,
      scale: "cefr",
      now,
    });
    expect(placedMaxCefr.cefrLevel).toBe("B2");
    expect(placedMaxCefr.percentToNext).toBe(44);
    expect(placedMaxCefr.shortBadge).toBe("B2 · 44%");

    const placedMaxIelts = computeLearnerLevel({
      completedLessons: [],
      unlockedUnit: 32,
      scale: "ielts",
      now,
    });
    expect(placedMaxIelts.currentIeltsBand).toBe(5.0);
    expect(placedMaxIelts.percentToNext).toBe(88);
    expect(placedMaxIelts.shortBadge).toBe("IELTS 5.0 · 88%");

    // Mastering ONLY Bonus pack words does NOT increase B2 percentage
    const allCoreIds = ALL_LESSONS.map((l) => l.id);
    const bonusWordIds = BONUS_PACK_CATALOG.flatMap((p) => p.wordIds);
    const withBonusOnly = computeLearnerLevel({
      completedLessons: allCoreIds,
      unlockedUnit: 32,
      scale: "cefr",
      srs: makeStrongSrs(bonusWordIds),
      now,
    });
    expect(withBonusOnly.percentToNext).toBe(50);

    // Mastering target non-bonus pack words + all 12 readings + all 12 studio prompts reaches B2 · 100% & IELTS 6.0 · 100%
    const corePackWordIds = CORE_PACK_CATALOG.flatMap((p) => p.wordIds).slice(
      0,
      DEFAULT_B2_TARGET_PACK_WORDS
    );
    const allReadingIds = READING_CATALOG.map((r) => r.id);
    const allStudioIds = STUDIO_CATALOG.map((p) => p.id);

    const nearlyDoneCefr = computeLearnerLevel({
      completedLessons: allCoreIds,
      unlockedUnit: 32,
      scale: "cefr",
      srs: makeStrongSrs(corePackWordIds),
      completedReadings: allReadingIds,
      completedStudioPrompts: allStudioIds.slice(0, 6), // 5% short of 100%
      now,
    });
    expect(nearlyDoneCefr.shortBadge).toBe("B2 · 95%");

    const maxCefr = computeLearnerLevel({
      completedLessons: allCoreIds,
      unlockedUnit: 32,
      scale: "cefr",
      srs: makeStrongSrs(corePackWordIds),
      completedReadings: allReadingIds,
      completedStudioPrompts: allStudioIds,
      now,
    });
    expect(maxCefr.isMaxLevel).toBe(true);
    expect(maxCefr.cefrLevel).toBe("B2");
    expect(maxCefr.percentToNext).toBe(100);
    expect(maxCefr.shortBadge).toBe("B2 · 100%");
    expect(maxCefr.nextLabel).toBeNull();

    const finalStep = compareLevelTransition(nearlyDoneCefr, maxCefr);
    expect(finalStep.leveledUp).toBe(true);
    expect(finalStep.percentGainDisplay).toBe(5);

    const maxIelts = computeLearnerLevel({
      completedLessons: allCoreIds,
      unlockedUnit: 32,
      scale: "ielts",
      srs: makeStrongSrs(corePackWordIds),
      completedReadings: allReadingIds,
      completedStudioPrompts: allStudioIds,
      now,
    });
    expect(maxIelts.isMaxLevel).toBe(true);
    expect(maxIelts.currentIeltsBand).toBe(6.0);
    expect(maxIelts.percentToNext).toBe(100);
    expect(maxIelts.shortBadge).toBe("IELTS 6.0 · 100%");
    expect(maxIelts.nextLabel).toBeNull();
  });

  it("never displays 100% on an incomplete tier even when raw rounding would hit 100%", () => {
    const hugeA1Units: LevelUnitLike[] = [
      {
        number: 1,
        cefrLevel: "A1",
        lessons: Array.from({ length: 200 }, (_, idx) => ({
          id: `1-${idx + 1}`,
        })),
      },
    ];
    const completed199 = Array.from({ length: 199 }, (_, idx) => `1-${idx + 1}`);

    const res = computeLearnerLevel({
      completedLessons: completed199,
      unlockedUnit: 1,
      scale: "cefr",
      units: hugeA1Units,
    });
    expect(res.cefrLevel).toBe("A1");
    expect(res.percentToNext).toBe(99);
    expect(res.remainingPercent).toBe(1);
  });

  it("credits placement-bypassed units without double-counting later replays", () => {
    const placedAtU5 = computeLearnerLevel({
      completedLessons: [],
      unlockedUnit: 5,
      scale: "cefr",
    });
    expect(placedAtU5.cefrLevel).toBe("A1");
    expect(placedAtU5.percentToNext).toBe(50);

    const afterReplayingBypassed = computeLearnerLevel({
      completedLessons: ["1-1", "2-3"],
      unlockedUnit: 5,
      scale: "cefr",
    });
    expect(afterReplayingBypassed.percentToNext).toBe(50);

    const afterNewLesson = computeLearnerLevel({
      completedLessons: ["1-1", "5-1"],
      unlockedUnit: 5,
      scale: "cefr",
    });
    expect(afterNewLesson.percentToNext).toBe(53);
  });
});
