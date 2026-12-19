import { describe, expect, it } from "vitest";
import { ALL_LESSONS, UNITS } from "./curriculum";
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

  it("reaches A1 · 90% at 36/40, rolls into A2 · 0% (IELTS 3.0), advances through B1 · 50% (IELTS 4.5), and rolls into B2 · 0% (IELTS 5.5)", () => {
    const a1Lessons = UNITS.filter((u) => u.cefrLevel === "A1").flatMap(
      (u) => u.lessons
    );
    const a2Lessons = UNITS.filter((u) => u.cefrLevel === "A2").flatMap(
      (u) => u.lessons
    );
    const b1Lessons = UNITS.filter((u) => u.cefrLevel === "B1").flatMap(
      (u) => u.lessons
    );
    const ninetyPctCount = Math.round(a1Lessons.length * 0.9);
    const ninetyPctLessons = a1Lessons.slice(0, ninetyPctCount).map((l) => l.id);

    const at90Cefr = computeLearnerLevel({
      completedLessons: ninetyPctLessons,
      unlockedUnit: 8,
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
      unlockedUnit: 8,
      scale: "ielts",
    });
    expect(at90Ielts.currentIeltsBand).toBe(2.5);
    expect(at90Ielts.percentToNext).toBe(60);
    expect(at90Ielts.shortBadge).toBe("IELTS 2.5 · 60%");

    // Complete remaining 10% of A1 -> rolls cleanly into A2 · 0% and IELTS 3.0 · 0% (with A2 content available!)
    const allA1 = a1Lessons.map((l) => l.id);
    const rolledA2Cefr = computeLearnerLevel({
      completedLessons: allA1,
      unlockedUnit: 9,
      scale: "cefr",
    });
    expect(rolledA2Cefr.cefrLevel).toBe("A2");
    expect(rolledA2Cefr.percentToNext).toBe(0);
    expect(rolledA2Cefr.shortBadge).toBe("A2 · 0%");
    expect(rolledA2Cefr.awaitingNextTierContent).toBe(false);

    const rolledA2Ielts = computeLearnerLevel({
      completedLessons: allA1,
      unlockedUnit: 9,
      scale: "ielts",
    });
    expect(rolledA2Ielts.currentIeltsBand).toBe(3.0);
    expect(rolledA2Ielts.percentToNext).toBe(0);
    expect(rolledA2Ielts.shortBadge).toBe("IELTS 3.0 · 0%");
    expect(rolledA2Ielts.awaitingNextTierContent).toBe(false);

    const a1ToA2 = compareLevelTransition(at90Cefr, rolledA2Cefr);
    expect(a1ToA2.leveledUp).toBe(true);
    expect(a1ToA2.percentGainDisplay).toBe(10);

    // Complete 20/40 A2 lessons (Units 9–12) -> A2 · 50% and IELTS 3.5 · 0%
    const a2MidIds = [
      ...allA1,
      ...a2Lessons.slice(0, 20).map((l) => l.id),
    ];
    const a2MidCefr = computeLearnerLevel({
      completedLessons: a2MidIds,
      unlockedUnit: 13,
      scale: "cefr",
    });
    expect(a2MidCefr.cefrLevel).toBe("A2");
    expect(a2MidCefr.percentToNext).toBe(50);
    expect(a2MidCefr.shortBadge).toBe("A2 · 50%");

    const a2MidIelts = computeLearnerLevel({
      completedLessons: a2MidIds,
      unlockedUnit: 13,
      scale: "ielts",
    });
    expect(a2MidIelts.currentIeltsBand).toBe(3.5);
    expect(a2MidIelts.percentToNext).toBe(0);
    expect(a2MidIelts.shortBadge).toBe("IELTS 3.5 · 0%");

    // Complete all 80 A1 + A2 lessons -> rolls cleanly into B1 · 0% and IELTS 4.0 · 0% (with B1 content available!)
    const allA1AndA2 = [...allA1, ...a2Lessons.map((l) => l.id)];
    const rolledB1Cefr = computeLearnerLevel({
      completedLessons: allA1AndA2,
      unlockedUnit: 17,
      scale: "cefr",
    });
    expect(rolledB1Cefr.cefrLevel).toBe("B1");
    expect(rolledB1Cefr.percentToNext).toBe(0);
    expect(rolledB1Cefr.shortBadge).toBe("B1 · 0%");
    expect(rolledB1Cefr.awaitingNextTierContent).toBe(false);

    const rolledB1Ielts = computeLearnerLevel({
      completedLessons: allA1AndA2,
      unlockedUnit: 17,
      scale: "ielts",
    });
    expect(rolledB1Ielts.currentIeltsBand).toBe(4.0);
    expect(rolledB1Ielts.percentToNext).toBe(0);
    expect(rolledB1Ielts.shortBadge).toBe("IELTS 4.0 · 0%");
    expect(rolledB1Ielts.awaitingNextTierContent).toBe(false);

    // Complete 20/40 B1 lessons (Units 17–20) -> B1 · 50% and IELTS 4.5 · 50% (4.0 + 0.5*1.5 = 4.75)
    const b1MidIds = [
      ...allA1AndA2,
      ...b1Lessons.slice(0, 20).map((l) => l.id),
    ];
    const b1MidCefr = computeLearnerLevel({
      completedLessons: b1MidIds,
      unlockedUnit: 21,
      scale: "cefr",
    });
    expect(b1MidCefr.cefrLevel).toBe("B1");
    expect(b1MidCefr.percentToNext).toBe(50);
    expect(b1MidCefr.shortBadge).toBe("B1 · 50%");

    const b1MidIelts = computeLearnerLevel({
      completedLessons: b1MidIds,
      unlockedUnit: 21,
      scale: "ielts",
    });
    expect(b1MidIelts.currentIeltsBand).toBe(4.5);
    expect(b1MidIelts.percentToNext).toBe(50);
    expect(b1MidIelts.shortBadge).toBe("IELTS 4.5 · 50%");

    // Complete all 120 A1 + A2 + B1 lessons -> rolls cleanly into B2 · 0% and IELTS 5.5 · 0% (with B2 content available!)
    const b2Lessons = UNITS.filter((u) => u.cefrLevel === "B2").flatMap(
      (u) => u.lessons
    );
    const allA1A2B1 = [...allA1AndA2, ...b1Lessons.map((l) => l.id)];
    const rolledB2Cefr = computeLearnerLevel({
      completedLessons: allA1A2B1,
      unlockedUnit: 25,
      scale: "cefr",
    });
    expect(rolledB2Cefr.cefrLevel).toBe("B2");
    expect(rolledB2Cefr.percentToNext).toBe(0);
    expect(rolledB2Cefr.shortBadge).toBe("B2 · 0%");
    expect(rolledB2Cefr.awaitingNextTierContent).toBe(false);

    const rolledB2Ielts = computeLearnerLevel({
      completedLessons: allA1A2B1,
      unlockedUnit: 25,
      scale: "ielts",
    });
    expect(rolledB2Ielts.currentIeltsBand).toBe(5.5);
    expect(rolledB2Ielts.percentToNext).toBe(0);
    expect(rolledB2Ielts.shortBadge).toBe("IELTS 5.5 · 0%");
    expect(rolledB2Ielts.awaitingNextTierContent).toBe(false);

    // Complete 20/40 B2 lessons (Units 25–28) -> B2 · 50% and IELTS 6.0 · 50% (5.5 + 0.5*1.5 = 6.25)
    const b2MidIds = [
      ...allA1A2B1,
      ...b2Lessons.slice(0, 20).map((l) => l.id),
    ];
    const b2MidCefr = computeLearnerLevel({
      completedLessons: b2MidIds,
      unlockedUnit: 29,
      scale: "cefr",
    });
    expect(b2MidCefr.cefrLevel).toBe("B2");
    expect(b2MidCefr.percentToNext).toBe(50);
    expect(b2MidCefr.shortBadge).toBe("B2 · 50%");

    const b2MidIelts = computeLearnerLevel({
      completedLessons: b2MidIds,
      unlockedUnit: 29,
      scale: "ielts",
    });
    expect(b2MidIelts.currentIeltsBand).toBe(6.0);
    expect(b2MidIelts.percentToNext).toBe(50);
    expect(b2MidIelts.shortBadge).toBe("IELTS 6.0 · 50%");

    // Complete all 160 A1 + A2 + B1 + B2 lessons -> rolls cleanly into C1 · 0% and IELTS 7.0 · 0%
    const allA1ToB2 = ALL_LESSONS.map((l) => l.id);
    const rolledC1Cefr = computeLearnerLevel({
      completedLessons: allA1ToB2,
      unlockedUnit: 32,
      scale: "cefr",
    });
    expect(rolledC1Cefr.cefrLevel).toBe("C1");
    expect(rolledC1Cefr.percentToNext).toBe(0);
    expect(rolledC1Cefr.shortBadge).toBe("C1 · 0%");
    expect(rolledC1Cefr.awaitingNextTierContent).toBe(true);

    const rolledC1Ielts = computeLearnerLevel({
      completedLessons: allA1ToB2,
      unlockedUnit: 32,
      scale: "ielts",
    });
    expect(rolledC1Ielts.currentIeltsBand).toBe(7.0);
    expect(rolledC1Ielts.percentToNext).toBe(0);
    expect(rolledC1Ielts.shortBadge).toBe("IELTS 7.0 · 0%");
    expect(rolledC1Ielts.awaitingNextTierContent).toBe(true);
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
