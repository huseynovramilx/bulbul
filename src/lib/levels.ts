import { UNITS } from "./curriculum";
import { computePackCatalogProgress } from "./packs";
import { READING_CATALOG } from "./readings";
import { STUDIO_CATALOG } from "./studio";
import { CEFR_LEVEL_VALUES, type CefrLevel } from "./schema";
import type { LexemeSrsState } from "./srs";

export type LevelScale = "cefr" | "ielts";

export const CEFR_LEVELS: readonly CefrLevel[] = CEFR_LEVEL_VALUES;

export const CEFR_LEVEL_NAMES_AZ: Record<CefrLevel, string> = {
  A1: "Başlanğıc",
  A2: "Təməl",
  B1: "Orta",
  B2: "Yuxarı Orta",
};

/**
 * Honest CEFR-to-IELTS boundary anchors for continuousCefrScore in [0, 4]:
 * - [0.0, 2.0) (studying A1 & A2) -> Pre-IELTS foundation (< 4.0; internal continuous proxy 2.0 -> 4.0)
 * - 2.0 (A2 complete / entering B1) -> IELTS 4.0
 * - 2.5 (mid B1) -> IELTS 4.5
 * - 3.0 (B1 complete / entering B2) -> IELTS 5.0 (official borderline B1/B2)
 * - 3.5 (mid B2 / all 32 core units done) -> IELTS 5.5 (official entry B2)
 * - 4.0 (B2 multi-skill program complete) -> IELTS 6.0 (solid entry/mid-B2 ceiling)
 */
export const CEFR_TO_IELTS_ANCHORS = [2.0, 3.0, 4.0, 5.0, 6.0] as const;

export const DEFAULT_B2_TARGET_PACK_WORDS = 1400;

export const B2_SKILL_WEIGHTS = {
  lessons: 0.5,
  vocab: 0.3,
  readings: 0.1,
  studio: 0.1,
} as const;

export interface B2SkillTargets {
  targetWeightedPackWords: number;
  targetReadings: number;
  targetStudioPrompts: number;
}

export interface LevelUnitLike {
  number: number;
  cefrLevel: CefrLevel;
  lessons: ReadonlyArray<{ id: string }>;
}

export interface LevelProgressInfo {
  scale: LevelScale;
  cefrLevel: CefrLevel;
  cefrNameAz: string;
  currentIeltsBand: number;
  continuousCefrScore: number;
  continuousIeltsBand: number;
  levelCode: string;
  currentLabel: string;
  nextLabel: string | null;
  shortBadge: string;
  titleAz: string;
  subtitleAz: string;
  scaleLabelAz: string;
  percentToNext: number;
  remainingPercent: number;
  creditedLessonsInCefrTier: number;
  totalLessonsInCefrTier: number;
  isMaxLevel: boolean;
  awaitingNextTierContent: boolean;
}

export interface LevelTransitionSummary {
  before: LevelProgressInfo;
  after: LevelProgressInfo;
  leveledUp: boolean;
  percentGainDisplay: number;
}

const SNAP_EPS = 1e-7;

function toCompletedIdSet(
  items?: Record<string, unknown> | Iterable<string>
): Set<string> {
  if (!items) return new Set();
  if (Symbol.iterator in Object(items)) {
    return new Set(items as Iterable<string>);
  }
  return new Set(Object.keys(items as Record<string, unknown>));
}

/**
 * Maps a strictly incomplete fraction in [0, 1) to an integer percentage in 0..99.
 * Never returns 100 before rollover so e.g. 29/30 displays 97% and 199/200 displays 99%,
 * rolling cleanly to 0% of the next level once the tier completes.
 */
export function clampIncompletePercent(fraction: number): number {
  if (fraction <= SNAP_EPS) return 0;
  return Math.min(99, Math.max(1, Math.round(fraction * 100)));
}

/**
 * Converts a continuous CEFR score in [0, 4] to an internal continuous IELTS score in [2.0, 6.0].
 * Scores below 4.0 (continuousCefrScore < 2.0) represent pre-B1 foundation (< 4.0).
 */
export function cefrScoreToIeltsBand(continuousCefrScore: number): number {
  const clamped = Math.min(4, Math.max(0, continuousCefrScore));
  if (clamped >= 4 - SNAP_EPS) {
    return 6.0;
  }
  const idx = Math.min(3, Math.floor(clamped + SNAP_EPS));
  const frac = Math.max(0, clamped - idx);
  const low = CEFR_TO_IELTS_ANCHORS[idx];
  const high = CEFR_TO_IELTS_ANCHORS[idx + 1];
  return low + frac * (high - low);
}

export interface ComputeLearnerLevelParams {
  completedLessons: Record<string, unknown> | Iterable<string>;
  unlockedUnit?: number;
  scale?: LevelScale;
  units?: ReadonlyArray<LevelUnitLike>;
  srs?: Record<string, LexemeSrsState>;
  completedReadings?: Record<string, unknown> | Iterable<string>;
  completedStudioPrompts?: Record<string, unknown> | Iterable<string>;
  b2SkillTargets?: Partial<B2SkillTargets>;
  now?: Date;
}

export function computeLearnerLevel({
  completedLessons,
  unlockedUnit = 1,
  scale = "cefr",
  units = UNITS,
  srs = {},
  completedReadings,
  completedStudioPrompts,
  b2SkillTargets,
  now = new Date(),
}: ComputeLearnerLevelParams): LevelProgressInfo {
  const completedSet = toCompletedIdSet(completedLessons);
  const safeUnlockedUnit = Math.max(1, unlockedUnit);

  const resolvedTargets: B2SkillTargets = {
    targetWeightedPackWords:
      b2SkillTargets?.targetWeightedPackWords ?? DEFAULT_B2_TARGET_PACK_WORDS,
    targetReadings: b2SkillTargets?.targetReadings ?? READING_CATALOG.length,
    targetStudioPrompts:
      b2SkillTargets?.targetStudioPrompts ?? STUDIO_CATALOG.length,
  };

  let continuousCefrScore = 0;
  let activeTierIdx = 0;
  let creditedLessonsInCefrTier = 0;
  let totalLessonsInCefrTier = 0;
  let awaitingNextTierContent = false;

  for (let i = 0; i < CEFR_LEVELS.length; i++) {
    const tier = CEFR_LEVELS[i];
    const tierUnits = units.filter((u) => u.cefrLevel === tier);
    const totalLessons = tierUnits.reduce(
      (sum, u) => sum + u.lessons.length,
      0
    );

    if (totalLessons === 0) {
      activeTierIdx = i;
      creditedLessonsInCefrTier = 0;
      totalLessonsInCefrTier = 0;
      awaitingNextTierContent = i > 0 && continuousCefrScore >= i - SNAP_EPS;
      break;
    }

    let credited = 0;
    for (const u of tierUnits) {
      const bypassedByPlacement = u.number < safeUnlockedUnit;
      for (const lesson of u.lessons) {
        if (bypassedByPlacement || completedSet.has(lesson.id)) {
          credited += 1;
        }
      }
    }

    const isTopB2Tier = i === CEFR_LEVELS.length - 1;

    if (!isTopB2Tier) {
      if (credited >= totalLessons) {
        continuousCefrScore = i + 1;
        continue;
      }
      const ratio = credited / totalLessons;
      continuousCefrScore = i + ratio;
      activeTierIdx = i;
      creditedLessonsInCefrTier = credited;
      totalLessonsInCefrTier = totalLessons;
      break;
    }

    // Top tier (B2): combine Core B2 Lessons (50%) + Core Pack Vocab (30%) + Readings (10%) + Studio (10%)
    const lessonRatio = Math.min(1, credited / totalLessons);
    const hasSkillTargets =
      resolvedTargets.targetWeightedPackWords > 0 ||
      resolvedTargets.targetReadings > 0 ||
      resolvedTargets.targetStudioPrompts > 0;

    let b2Ratio = lessonRatio;
    if (hasSkillTargets) {
      const packProgress = computePackCatalogProgress(srs, now);
      const vocabRatio =
        resolvedTargets.targetWeightedPackWords > 0
          ? Math.min(
              1,
              packProgress.weightedCorePackWords /
                resolvedTargets.targetWeightedPackWords
            )
          : 1;

      const readingSet = toCompletedIdSet(completedReadings);
      const validReadingsDone =
        b2SkillTargets?.targetReadings !== undefined
          ? Math.min(resolvedTargets.targetReadings, readingSet.size)
          : READING_CATALOG.filter((r) => readingSet.has(r.id)).length;
      const readingRatio =
        resolvedTargets.targetReadings > 0
          ? Math.min(1, validReadingsDone / resolvedTargets.targetReadings)
          : 1;

      const studioSet = toCompletedIdSet(completedStudioPrompts);
      const validStudioDone =
        b2SkillTargets?.targetStudioPrompts !== undefined
          ? Math.min(resolvedTargets.targetStudioPrompts, studioSet.size)
          : STUDIO_CATALOG.filter((p) => studioSet.has(p.id)).length;
      const studioRatio =
        resolvedTargets.targetStudioPrompts > 0
          ? Math.min(1, validStudioDone / resolvedTargets.targetStudioPrompts)
          : 1;

      b2Ratio =
        B2_SKILL_WEIGHTS.lessons * lessonRatio +
        B2_SKILL_WEIGHTS.vocab * vocabRatio +
        B2_SKILL_WEIGHTS.readings * readingRatio +
        B2_SKILL_WEIGHTS.studio * studioRatio;
    }

    activeTierIdx = i;
    creditedLessonsInCefrTier = credited;
    totalLessonsInCefrTier = totalLessons;
    continuousCefrScore = b2Ratio >= 1 - SNAP_EPS ? i + 1 : i + b2Ratio;
  }

  const maxCefrScore = CEFR_LEVELS.length; // 4.0 (B2 completed)
  const isMaxLevel = continuousCefrScore >= maxCefrScore - SNAP_EPS;
  const cefrLevel: CefrLevel = isMaxLevel
    ? "B2"
    : CEFR_LEVELS[Math.min(CEFR_LEVELS.length - 1, activeTierIdx)];
  const cefrNameAz = CEFR_LEVEL_NAMES_AZ[cefrLevel];
  const continuousIeltsBand = cefrScoreToIeltsBand(continuousCefrScore);
  const allTierLessonsDone =
    totalLessonsInCefrTier > 0 &&
    creditedLessonsInCefrTier >= totalLessonsInCefrTier;

  const isPreIeltsFoundation = continuousCefrScore < 2 - SNAP_EPS;
  let currentIeltsBand = 3.5; // Sentinel bucket (< 4.0) prior to official Band 4.0
  let snappedHalfSteps = 7;

  if (isMaxLevel) {
    currentIeltsBand = 6.0;
    snappedHalfSteps = 12;
  } else if (!isPreIeltsFoundation) {
    const rawHalfSteps = continuousIeltsBand * 2;
    snappedHalfSteps =
      Math.abs(rawHalfSteps - Math.round(rawHalfSteps)) < SNAP_EPS
        ? Math.round(rawHalfSteps)
        : rawHalfSteps;
    const currentHalfStepInt = Math.min(
      11,
      Math.max(8, Math.floor(snappedHalfSteps))
    );
    currentIeltsBand = currentHalfStepInt / 2;
  }

  if (scale === "cefr") {
    const tierFraction = isMaxLevel
      ? 1
      : Math.max(0, continuousCefrScore - activeTierIdx);
    const percentToNext = isMaxLevel
      ? 100
      : clampIncompletePercent(tierFraction);
    const remainingPercent = isMaxLevel ? 0 : 100 - percentToNext;
    const nextCefr: CefrLevel | null = isMaxLevel
      ? null
      : CEFR_LEVELS[activeTierIdx + 1] ?? null;

    const prevCefr = activeTierIdx > 0 ? CEFR_LEVELS[activeTierIdx - 1] : null;
    let subtitleAz: string;

    if (isMaxLevel) {
      subtitleAz = "Bülbül A1–B2 proqramını tam bitirdin!";
    } else if (awaitingNextTierContent && prevCefr) {
      subtitleAz = `${prevCefr} tamamlandı ✓ • ${cefrLevel} bölmələri tezliklə əlavə olunacaq.`;
    } else if (cefrLevel === "B2") {
      if (percentToNext === 0) {
        subtitleAz = "B1 tamamlandı ✓ • B2 təməlinə 100% qaldı";
      } else if (allTierLessonsDone) {
        subtitleAz = `B2 dərsləri bitdi ✓ • B2 təməlinə ${remainingPercent}% qaldı (lüğət, oxu və yazı)`;
      } else {
        subtitleAz = `B2 təməlini tamamlamağa ${remainingPercent}% qaldı`;
      }
    } else if (percentToNext === 0 && prevCefr) {
      subtitleAz = `${prevCefr} tamamlandı ✓ • ${cefrLevel} səviyyəsinə 100% qaldı`;
    } else {
      subtitleAz = `${cefrLevel} səviyyəsini tamamlamağa ${remainingPercent}% qaldı`;
    }

    return {
      scale,
      cefrLevel,
      cefrNameAz,
      currentIeltsBand,
      continuousCefrScore,
      continuousIeltsBand,
      levelCode: cefrLevel,
      currentLabel: cefrLevel,
      nextLabel: nextCefr,
      shortBadge: `${cefrLevel} · ${percentToNext}%`,
      titleAz: isMaxLevel
        ? `${cefrLevel} — ${cefrNameAz} (Tamamlandı)`
        : `${cefrLevel} — ${cefrNameAz}`,
      subtitleAz,
      scaleLabelAz: "Ümumi İngiliscə (A1–B2)",
      percentToNext,
      remainingPercent,
      creditedLessonsInCefrTier,
      totalLessonsInCefrTier,
      isMaxLevel,
      awaitingNextTierContent,
    };
  }

  // IELTS mode: honest "< 4.0" foundation bar across A1–A2, then official 0.5-band steps 4.0 -> 6.0
  if (isPreIeltsFoundation) {
    const foundationFraction = Math.max(0, continuousCefrScore / 2);
    const percentToNext = clampIncompletePercent(foundationFraction);
    const remainingPercent = 100 - percentToNext;

    return {
      scale,
      cefrLevel,
      cefrNameAz,
      currentIeltsBand,
      continuousCefrScore,
      continuousIeltsBand,
      levelCode: "< 4.0",
      currentLabel: "IELTS < 4.0",
      nextLabel: "IELTS 4.0",
      shortBadge: `IELTS < 4.0 · ${percentToNext}%`,
      titleAz: "IELTS Təməl (< 4.0)",
      subtitleAz: `İlk rəsmi IELTS hədəfinə (4.0 / B1) ${remainingPercent}% qaldı`,
      scaleLabelAz: "IELTS Hədəf (4.0–6.0)",
      percentToNext,
      remainingPercent,
      creditedLessonsInCefrTier,
      totalLessonsInCefrTier,
      isMaxLevel: false,
      awaitingNextTierContent,
    };
  }

  const currentHalfStepInt = isMaxLevel
    ? 12
    : Math.min(11, Math.max(8, Math.floor(snappedHalfSteps)));
  const bandStepFraction = isMaxLevel
    ? 1
    : Math.max(0, snappedHalfSteps - currentHalfStepInt);
  const percentToNext = isMaxLevel
    ? 100
    : clampIncompletePercent(bandStepFraction);
  const remainingPercent = isMaxLevel ? 0 : 100 - percentToNext;
  const formattedCurrentBand = currentIeltsBand.toFixed(1);
  const nextBandFormatted = isMaxLevel
    ? null
    : Math.min(6.0, currentIeltsBand + 0.5).toFixed(1);

  let subtitleAz: string;
  if (isMaxLevel) {
    subtitleAz = "Bülbül-ün maksimum IELTS 6.0 (B2) hədəfinə çatdın!";
  } else if (currentIeltsBand === 5.0 && nextBandFormatted === "5.5") {
    subtitleAz = `Növbəti IELTS hədəfinə (5.5 / B2) ${remainingPercent}% qaldı`;
  } else if (currentIeltsBand === 5.5 && allTierLessonsDone) {
    subtitleAz = `B2 dərsləri bitdi ✓ • IELTS 6.0 hədəfinə ${remainingPercent}% qaldı (lüğət, oxu və yazı)`;
  } else if (nextBandFormatted) {
    subtitleAz = `Növbəti IELTS hədəfinə (${nextBandFormatted}) ${remainingPercent}% qaldı`;
  } else {
    subtitleAz = "Bülbül-ün maksimum IELTS 6.0 (B2) hədəfinə çatdın!";
  }

  return {
    scale,
    cefrLevel,
    cefrNameAz,
    currentIeltsBand,
    continuousCefrScore,
    continuousIeltsBand,
    levelCode: formattedCurrentBand,
    currentLabel: `IELTS ${formattedCurrentBand}`,
    nextLabel: nextBandFormatted ? `IELTS ${nextBandFormatted}` : null,
    shortBadge: `IELTS ${formattedCurrentBand} · ${percentToNext}%`,
    titleAz: isMaxLevel
      ? "IELTS 6.0 (B2 Hədəf)"
      : `IELTS ${formattedCurrentBand} (Maks. 6.0)`,
    subtitleAz,
    scaleLabelAz: "IELTS Hədəf (4.0–6.0)",
    percentToNext,
    remainingPercent,
    creditedLessonsInCefrTier,
    totalLessonsInCefrTier,
    isMaxLevel,
    awaitingNextTierContent,
  };
}

export function compareLevelTransition(
  before: LevelProgressInfo,
  after: LevelProgressInfo
): LevelTransitionSummary {
  const leveledUp =
    after.scale === "cefr"
      ? Math.floor(after.continuousCefrScore + SNAP_EPS) >
        Math.floor(before.continuousCefrScore + SNAP_EPS)
      : after.currentIeltsBand > before.currentIeltsBand + SNAP_EPS;

  const effectiveAfterPct = after.isMaxLevel ? 0 : after.percentToNext;
  const rawGain = leveledUp
    ? 100 - before.percentToNext + effectiveAfterPct
    : Math.max(0, after.percentToNext - before.percentToNext);

  return {
    before,
    after,
    leveledUp,
    percentGainDisplay: Math.max(0, rawGain),
  };
}
