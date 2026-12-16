import { UNITS } from "./curriculum";
import { CEFR_LEVEL_VALUES, type CefrLevel } from "./schema";

export type LevelScale = "cefr" | "ielts";

export const CEFR_LEVELS: readonly CefrLevel[] = CEFR_LEVEL_VALUES;

export const CEFR_LEVEL_NAMES_AZ: Record<CefrLevel, string> = {
  A1: "Başlanğıc",
  A2: "Təməl",
  B1: "Orta",
  B2: "Yuxarı Orta",
  C1: "İrəli",
  C2: "Sərbəst",
};

/**
 * Official Cambridge / IELTS-to-CEFR boundary anchors for continuousCefrScore in [0, 6]:
 * - 0.0 (start of A1) -> 1.0
 * - 1.0 (A1 complete / start of A2) -> 3.0  (A1 spans 1.0, 1.5, 2.0, 2.5)
 * - 2.0 (A2 complete / start of B1) -> 4.0  (A2 spans 3.0, 3.5)
 * - 3.0 (B1 complete / start of B2) -> 5.5  (B1 spans 4.0, 4.5, 5.0)
 * - 4.0 (B2 complete / start of C1) -> 7.0  (B2 spans 5.5, 6.0, 6.5)
 * - 5.0 (C1 complete / start of C2) -> 8.5  (C1 spans 7.0, 7.5, 8.0)
 * - 6.0 (C2 complete / full mastery) -> 9.0 (C2 spans 8.5 -> 9.0)
 */
export const CEFR_TO_IELTS_ANCHORS = [
  1.0, 3.0, 4.0, 5.5, 7.0, 8.5, 9.0,
] as const;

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
  completedLessons: Record<string, unknown> | Iterable<string>
): Set<string> {
  if (Symbol.iterator in Object(completedLessons)) {
    return new Set(completedLessons as Iterable<string>);
  }
  return new Set(Object.keys(completedLessons as Record<string, unknown>));
}

/**
 * Maps a strictly incomplete fraction in [0, 1) to an integer percentage in 0..99.
 * Never returns 100 before rollover so e.g. 29/30 displays 97% and 199/200 displays 99%,
 * rolling cleanly to 0% of the next level once the final lesson finishes.
 */
export function clampIncompletePercent(fraction: number): number {
  if (fraction <= SNAP_EPS) return 0;
  return Math.min(99, Math.max(1, Math.round(fraction * 100)));
}

/**
 * Converts a continuous CEFR score in [0, 6] to a continuous IELTS score in [1.0, 9.0]
 * using piecewise-linear interpolation across official CEFR-to-IELTS anchors.
 */
export function cefrScoreToIeltsBand(continuousCefrScore: number): number {
  const clamped = Math.min(6, Math.max(0, continuousCefrScore));
  if (clamped >= 6 - SNAP_EPS) {
    return 9.0;
  }
  const idx = Math.min(5, Math.floor(clamped + SNAP_EPS));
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
}

export function computeLearnerLevel({
  completedLessons,
  unlockedUnit = 1,
  scale = "cefr",
  units = UNITS,
}: ComputeLearnerLevelParams): LevelProgressInfo {
  const completedSet = toCompletedIdSet(completedLessons);
  const safeUnlockedUnit = Math.max(1, unlockedUnit);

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

    if (credited >= totalLessons) {
      continuousCefrScore = i + 1;
      if (i === CEFR_LEVELS.length - 1) {
        activeTierIdx = i;
        creditedLessonsInCefrTier = totalLessons;
        totalLessonsInCefrTier = totalLessons;
      }
      continue;
    }

    const ratio = credited / totalLessons;
    continuousCefrScore = i + ratio;
    activeTierIdx = i;
    creditedLessonsInCefrTier = credited;
    totalLessonsInCefrTier = totalLessons;
    break;
  }

  const isMaxLevel = continuousCefrScore >= CEFR_LEVELS.length - SNAP_EPS;
  const cefrLevel: CefrLevel = isMaxLevel
    ? "C2"
    : CEFR_LEVELS[Math.min(CEFR_LEVELS.length - 1, activeTierIdx)];
  const cefrNameAz = CEFR_LEVEL_NAMES_AZ[cefrLevel];

  const continuousIeltsBand = cefrScoreToIeltsBand(continuousCefrScore);
  const rawHalfSteps = continuousIeltsBand * 2;
  const snappedHalfSteps =
    Math.abs(rawHalfSteps - Math.round(rawHalfSteps)) < SNAP_EPS
      ? Math.round(rawHalfSteps)
      : rawHalfSteps;
  const currentHalfStepInt = isMaxLevel
    ? 18
    : Math.min(17, Math.floor(snappedHalfSteps));
  const currentIeltsBand = currentHalfStepInt / 2;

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

    const prevCefr = activeTierIdx > 0 ? CEFR_LEVELS[activeTierIdx - 1] : "A1";
    const subtitleAz = isMaxLevel
      ? "Ən yüksək C2 səviyyəsinə çatdın!"
      : awaitingNextTierContent
      ? `${prevCefr} tam bitdi! ${cefrLevel} bölmələri tezliklə əlavə olunacaq.`
      : nextCefr
      ? `Növbəti səviyyəyə (${nextCefr}) ${remainingPercent}% qaldı`
      : "Maksimum səviyyəyə çatdın!";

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
      titleAz: `${cefrLevel} — ${cefrNameAz}`,
      subtitleAz,
      scaleLabelAz: "Ümumi İngiliscə (A1–C2)",
      percentToNext,
      remainingPercent,
      creditedLessonsInCefrTier,
      totalLessonsInCefrTier,
      isMaxLevel,
      awaitingNextTierContent,
    };
  }

  // IELTS (out of 9.0) mode stepping in official 0.5-band increments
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
    : Math.min(9.0, currentIeltsBand + 0.5).toFixed(1);

  const prevCefr = activeTierIdx > 0 ? CEFR_LEVELS[activeTierIdx - 1] : "A1";
  const subtitleAz = isMaxLevel
    ? "Maksimum IELTS 9.0 balına çatdın!"
    : awaitingNextTierContent
    ? `${prevCefr} mərhələsi bitdi (IELTS ${formattedCurrentBand})! Yeni bölmələr tezliklə.`
    : nextBandFormatted
    ? `Növbəti IELTS balına (${nextBandFormatted}) ${remainingPercent}% qaldı`
    : "Maksimum IELTS 9.0 balına çatdın!";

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
    titleAz: `IELTS ${formattedCurrentBand} / 9.0`,
    subtitleAz,
    scaleLabelAz: "IELTS (9.0 üzərindən)",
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

  const rawGain = leveledUp
    ? 100 - before.percentToNext + after.percentToNext
    : Math.max(0, after.percentToNext - before.percentToNext);

  return {
    before,
    after,
    leveledUp,
    percentGainDisplay: Math.max(0, rawGain),
  };
}
