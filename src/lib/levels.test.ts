import { describe, expect, it } from "vitest";
import { ALL_LESSONS, MAX_UNIT_NUMBER } from "./curriculum";
import {
  CEFR_LEVELS,
  compareLevelTransition,
  computeLearnerLevel,
  type LevelUnitLike,
} from "./levels";

describe("English Level & Smooth Rollover Engine (levels.ts)", () => {
  it("starts a brand-new learner at A1 · 0% and IELTS 1.0 · 0%", () => {
    const cefr = computeLearnerLevel({
      completedLessons: [],
      unlockedUnit: 1,
      scale: "cefr",
    });
    expect(cefr.cefrLevel).toBe("A1");
    expect(cefr.percentToNext).toBe(0);
    expect(cefr.remainingPercent).toBe(100);
    expect(cefr.shortBadge).toBe("A1 · 0%");
    expect(cefr.nextLabel).toBe("A2");
    expect(cefr.isMaxLevel).toBe(false);
    expect(cefr.awaitingNextTierContent).toBe(false);

    const ielts = computeLearnerLevel({
      completedLessons: [],
      unlockedUnit: 1,
      scale: "ielts",
    });
    expect(ielts.currentIeltsBand).toBe(1.0);
    expect(ielts.percentToNext).toBe(0);
    expect(ielts.shortBadge).toBe("IELTS 1.0 · 0%");
    expect(ielts.titleAz).toBe("IELTS 1.0 / 9.0");
  });

  it("reaches A1 · 90% at 90% of A1 lessons (36/40) and rolls cleanly into A2 · 0% (IELTS 3.0 · 0%) after the remaining 10%", () => {
    const ninetyPctCount = Math.round(ALL_LESSONS.length * 0.9);
    const ninetyPctLessons = ALL_LESSONS.slice(0, ninetyPctCount).map(
      (l) => l.id
    );

    const at90Cefr = computeLearnerLevel({
      completedLessons: ninetyPctLessons,
      unlockedUnit: MAX_UNIT_NUMBER,
      scale: "cefr",
    });
    expect(at90Cefr.cefrLevel).toBe("A1");
    expect(at90Cefr.percentToNext).toBe(90);
    expect(at90Cefr.remainingPercent).toBe(10);
    expect(at90Cefr.shortBadge).toBe("A1 · 90%");
    expect(at90Cefr.subtitleAz).toContain("10%");

    // Same progress switched to IELTS scale: 0.9 * 2.0 + 1.0 = 2.8 -> Band 2.5 at 60% toward 3.0
    const at90Ielts = computeLearnerLevel({
      completedLessons: ninetyPctLessons,
      unlockedUnit: MAX_UNIT_NUMBER,
      scale: "ielts",
    });
    expect(at90Ielts.currentIeltsBand).toBe(2.5);
    expect(at90Ielts.percentToNext).toBe(60);
    expect(at90Ielts.shortBadge).toBe("IELTS 2.5 · 60%");

    // Complete remaining 10% of A1 -> rolls over to A2 · 0% and IELTS 3.0 · 0%
    const allA1 = ALL_LESSONS.map((l) => l.id);
    const rolledCefr = computeLearnerLevel({
      completedLessons: allA1,
      unlockedUnit: MAX_UNIT_NUMBER,
      scale: "cefr",
    });
    expect(rolledCefr.cefrLevel).toBe("A2");
    expect(rolledCefr.percentToNext).toBe(0);
    expect(rolledCefr.shortBadge).toBe("A2 · 0%");
    expect(rolledCefr.awaitingNextTierContent).toBe(true);

    const rolledIelts = computeLearnerLevel({
      completedLessons: allA1,
      unlockedUnit: MAX_UNIT_NUMBER,
      scale: "ielts",
    });
    expect(rolledIelts.currentIeltsBand).toBe(3.0);
    expect(rolledIelts.percentToNext).toBe(0);
    expect(rolledIelts.shortBadge).toBe("IELTS 3.0 · 0%");
    expect(rolledIelts.awaitingNextTierContent).toBe(true);

    const transition = compareLevelTransition(at90Cefr, rolledCefr);
    expect(transition.leveledUp).toBe(true);
    expect(transition.percentGainDisplay).toBe(10);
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
    // Unlocking Unit 5 out of 8 via placement credits Units 1–4 (20/40 A1 lessons = 50%)
    const placedAtU5 = computeLearnerLevel({
      completedLessons: [],
      unlockedUnit: 5,
      scale: "cefr",
    });
    expect(placedAtU5.cefrLevel).toBe("A1");
    expect(placedAtU5.percentToNext).toBe(50);

    // Replaying Lesson 1-1 and 2-3 (already in bypassed Units 1–4) does not double-count
    const afterReplayingBypassed = computeLearnerLevel({
      completedLessons: ["1-1", "2-3"],
      unlockedUnit: 5,
      scale: "cefr",
    });
    expect(afterReplayingBypassed.percentToNext).toBe(50);

    // Completing Lesson 5-1 advances beyond 50% (21/40 -> 52.5% -> 53%)
    const afterNewLesson = computeLearnerLevel({
      completedLessons: ["1-1", "5-1"],
      unlockedUnit: 5,
      scale: "cefr",
    });
    expect(afterNewLesson.percentToNext).toBe(53);
  });

  it("scales across full multi-tier A1 -> C2 curricula up to C2 · 100% and IELTS 9.0 · 100%", () => {
    const fullCurriculum: LevelUnitLike[] = CEFR_LEVELS.map((tier, idx) => ({
      number: idx + 1,
      cefrLevel: tier,
      lessons: Array.from({ length: 10 }, (_, l) => ({
        id: `${idx + 1}-${l + 1}`,
      })),
    }));

    // Complete A1, A2, B1 (30 lessons) + half of B2 (5 lessons) -> B2 · 50%, IELTS 6.25 -> Band 6.0 · 50%
    const b2HalfIds = [
      ...fullCurriculum[0].lessons.map((l) => l.id),
      ...fullCurriculum[1].lessons.map((l) => l.id),
      ...fullCurriculum[2].lessons.map((l) => l.id),
      ...fullCurriculum[3].lessons.slice(0, 5).map((l) => l.id),
    ];

    const b2Cefr = computeLearnerLevel({
      completedLessons: b2HalfIds,
      scale: "cefr",
      units: fullCurriculum,
    });
    expect(b2Cefr.cefrLevel).toBe("B2");
    expect(b2Cefr.percentToNext).toBe(50);
    expect(b2Cefr.shortBadge).toBe("B2 · 50%");

    const b2Ielts = computeLearnerLevel({
      completedLessons: b2HalfIds,
      scale: "ielts",
      units: fullCurriculum,
    });
    expect(b2Ielts.currentIeltsBand).toBe(6.0);
    expect(b2Ielts.percentToNext).toBe(50);
    expect(b2Ielts.shortBadge).toBe("IELTS 6.0 · 50%");

    // Complete all tiers A1..C2 -> C2 · 100% and IELTS 9.0 · 100%
    const allIds = fullCurriculum.flatMap((u) => u.lessons.map((l) => l.id));
    const maxCefr = computeLearnerLevel({
      completedLessons: allIds,
      scale: "cefr",
      units: fullCurriculum,
    });
    expect(maxCefr.isMaxLevel).toBe(true);
    expect(maxCefr.cefrLevel).toBe("C2");
    expect(maxCefr.percentToNext).toBe(100);
    expect(maxCefr.shortBadge).toBe("C2 · 100%");
    expect(maxCefr.nextLabel).toBeNull();

    const maxIelts = computeLearnerLevel({
      completedLessons: allIds,
      scale: "ielts",
      units: fullCurriculum,
    });
    expect(maxIelts.isMaxLevel).toBe(true);
    expect(maxIelts.currentIeltsBand).toBe(9.0);
    expect(maxIelts.percentToNext).toBe(100);
    expect(maxIelts.shortBadge).toBe("IELTS 9.0 · 100%");
    expect(maxIelts.nextLabel).toBeNull();
  });
});
