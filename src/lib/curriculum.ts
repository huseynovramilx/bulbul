import lexemesRaw from "@content/lexemes.json";
import placementRaw from "@content/placement-test.json";
import unit1Raw from "@content/units/unit-01.json";
import unit2Raw from "@content/units/unit-02.json";
import unit3Raw from "@content/units/unit-03.json";
import unit4Raw from "@content/units/unit-04.json";
import unit5Raw from "@content/units/unit-05.json";
import unit6Raw from "@content/units/unit-06.json";
import unit7Raw from "@content/units/unit-07.json";
import unit8Raw from "@content/units/unit-08.json";
import unit9Raw from "@content/units/unit-09.json";
import unit10Raw from "@content/units/unit-10.json";
import unit11Raw from "@content/units/unit-11.json";
import unit12Raw from "@content/units/unit-12.json";
import unit13Raw from "@content/units/unit-13.json";
import unit14Raw from "@content/units/unit-14.json";
import unit15Raw from "@content/units/unit-15.json";
import unit16Raw from "@content/units/unit-16.json";
import unit17Raw from "@content/units/unit-17.json";
import unit18Raw from "@content/units/unit-18.json";
import unit19Raw from "@content/units/unit-19.json";
import unit20Raw from "@content/units/unit-20.json";
import unit21Raw from "@content/units/unit-21.json";
import unit22Raw from "@content/units/unit-22.json";
import unit23Raw from "@content/units/unit-23.json";
import unit24Raw from "@content/units/unit-24.json";
import unit25Raw from "@content/units/unit-25.json";
import unit26Raw from "@content/units/unit-26.json";
import unit27Raw from "@content/units/unit-27.json";
import unit28Raw from "@content/units/unit-28.json";
import unit29Raw from "@content/units/unit-29.json";
import unit30Raw from "@content/units/unit-30.json";
import unit31Raw from "@content/units/unit-31.json";
import unit32Raw from "@content/units/unit-32.json";
import {
  CEFR_LEVEL_VALUES,
  type CefrLevel,
  type Exercise,
  type Lesson,
  type Lexeme,
  LexemeSchema,
  type PlacementTest,
  PlacementTestSchema,
  type Unit,
  UnitSchema,
} from "./schema";

export const LEXEMES: Lexeme[] = LexemeSchema.array().parse(lexemesRaw);

export const LEXEME_MAP: Record<string, Lexeme> = Object.fromEntries(
  LEXEMES.map((lex) => [lex.id, lex])
);

export const UNITS: Unit[] = [
  UnitSchema.parse(unit1Raw),
  UnitSchema.parse(unit2Raw),
  UnitSchema.parse(unit3Raw),
  UnitSchema.parse(unit4Raw),
  UnitSchema.parse(unit5Raw),
  UnitSchema.parse(unit6Raw),
  UnitSchema.parse(unit7Raw),
  UnitSchema.parse(unit8Raw),
  UnitSchema.parse(unit9Raw),
  UnitSchema.parse(unit10Raw),
  UnitSchema.parse(unit11Raw),
  UnitSchema.parse(unit12Raw),
  UnitSchema.parse(unit13Raw),
  UnitSchema.parse(unit14Raw),
  UnitSchema.parse(unit15Raw),
  UnitSchema.parse(unit16Raw),
  UnitSchema.parse(unit17Raw),
  UnitSchema.parse(unit18Raw),
  UnitSchema.parse(unit19Raw),
  UnitSchema.parse(unit20Raw),
  UnitSchema.parse(unit21Raw),
  UnitSchema.parse(unit22Raw),
  UnitSchema.parse(unit23Raw),
  UnitSchema.parse(unit24Raw),
  UnitSchema.parse(unit25Raw),
  UnitSchema.parse(unit26Raw),
  UnitSchema.parse(unit27Raw),
  UnitSchema.parse(unit28Raw),
  UnitSchema.parse(unit29Raw),
  UnitSchema.parse(unit30Raw),
  UnitSchema.parse(unit31Raw),
  UnitSchema.parse(unit32Raw),
];

export const MAX_UNIT_NUMBER: number = UNITS.length;

export const PLACEMENT_TEST: PlacementTest =
  PlacementTestSchema.parse(placementRaw);

export const ALL_LESSONS: Lesson[] = UNITS.flatMap((u) => u.lessons);

export interface CefrTierGroup {
  cefrLevel: CefrLevel;
  nameAz: string;
  ieltsRangeAz: string;
  units: Unit[];
  firstUnitNumber: number;
  lastUnitNumber: number;
  totalLessons: number;
}

const CEFR_TIER_META: Record<
  CefrLevel,
  { nameAz: string; ieltsRangeAz: string }
> = {
  A1: { nameAz: "Başlanğıc", ieltsRangeAz: "IELTS 1.0 → 3.0" },
  A2: { nameAz: "Təməl", ieltsRangeAz: "IELTS 3.0 → 4.0" },
  B1: { nameAz: "Orta", ieltsRangeAz: "IELTS 4.0 → 5.5" },
  B2: { nameAz: "Yuxarı Orta", ieltsRangeAz: "IELTS 5.5 → 7.0" },
  C1: { nameAz: "İrəli", ieltsRangeAz: "IELTS 7.0 → 8.5" },
  C2: { nameAz: "Sərbəst", ieltsRangeAz: "IELTS 8.5 → 9.0" },
};

export const CEFR_TIER_GROUPS: CefrTierGroup[] = CEFR_LEVEL_VALUES.flatMap(
  (cefrLevel) => {
    const tierUnits = UNITS.filter((u) => u.cefrLevel === cefrLevel);
    if (tierUnits.length === 0) return [];
    const meta = CEFR_TIER_META[cefrLevel];
    return [
      {
        cefrLevel,
        nameAz: meta.nameAz,
        ieltsRangeAz: meta.ieltsRangeAz,
        units: tierUnits,
        firstUnitNumber: tierUnits[0].number,
        lastUnitNumber: tierUnits[tierUnits.length - 1].number,
        totalLessons: tierUnits.reduce((sum, u) => sum + u.lessons.length, 0),
      },
    ];
  }
);

export function getUnitByNumber(unitNumber: number): Unit | undefined {
  return UNITS.find((unit) => unit.number === unitNumber);
}

export function getLessonById(lessonId: string): Lesson | undefined {
  return ALL_LESSONS.find((lesson) => lesson.id === lessonId);
}

export function getUnitForLesson(lessonId: string): Unit | undefined {
  return UNITS.find((unit) => unit.lessons.some((l) => l.id === lessonId));
}

/**
 * Returns whether a lesson is unlocked given completed lesson IDs and unlockedUnit (from placement check).
 */
export function isLessonUnlocked(
  lessonId: string,
  completedLessons: string[],
  unlockedUnit: number
): boolean {
  const unit = getUnitForLesson(lessonId);
  if (!unit) return false;

  const lessonIdxInUnit = unit.lessons.findIndex((l) => l.id === lessonId);
  if (lessonIdxInUnit === -1) return false;

  if (lessonIdxInUnit === 0) {
    if (unit.number <= unlockedUnit) return true;
    const prevUnit = UNITS.find((u) => u.number === unit.number - 1);
    if (!prevUnit) return true;
    const lastLessonOfPrevUnit = prevUnit.lessons[prevUnit.lessons.length - 1];
    return completedLessons.includes(lastLessonOfPrevUnit.id);
  }

  if (unit.number < unlockedUnit) {
    return true;
  }

  const prevLesson = unit.lessons[lessonIdxInUnit - 1];
  return completedLessons.includes(prevLesson.id);
}

const EXERCISE_TYPE_PRIORITY: Record<Exercise["type"], number> = {
  type_answer: 1,
  word_bank: 2,
  fill_blank: 3,
  listen_and_build: 4,
  multiple_choice_intro: 5,
  match_pairs: 6,
};

export interface PracticeBuildOptions {
  completedLessons?: string[];
  unlockedUnit?: number;
  maxCount?: number;
}

/**
 * Builds a targeted SM-2 practice session strictly from weak/due lexeme IDs.
 * - Returns [] when targetLexemeIds is empty so UI can show an "All caught up!" empty state.
 * - Round-robins across targetLexemeIds in urgency order, prioritizing unlocked lessons and
 *   active recall exercises (type_answer, word_bank, fill_blank...) so even 1 weak word
 *   (e.g. lex_thank_you with 5 exercises including Q10) produces a focused session containing all of them.
 */
export function buildSrsPracticeExercises(
  targetLexemeIds: string[],
  options: PracticeBuildOptions = {}
): Exercise[] {
  if (targetLexemeIds.length === 0) {
    return [];
  }

  const {
    completedLessons = [],
    unlockedUnit = 1,
    maxCount = 8,
  } = options;

  // Build ordered exercise buckets per weak lexeme
  const buckets = new Map<string, Exercise[]>();

  for (const lexId of targetLexemeIds) {
    const unlockedMatches: Exercise[] = [];
    const lockedMatches: Exercise[] = [];

    for (const lesson of ALL_LESSONS) {
      const lessonOpen =
        completedLessons.includes(lesson.id) ||
        isLessonUnlocked(lesson.id, completedLessons, unlockedUnit);

      for (const ex of lesson.exercises) {
        if (ex.lexemeIds.includes(lexId)) {
          if (lessonOpen) {
            unlockedMatches.push(ex);
          } else {
            lockedMatches.push(ex);
          }
        }
      }
    }

    const byActiveRecall = (a: Exercise, b: Exercise) =>
      EXERCISE_TYPE_PRIORITY[a.type] - EXERCISE_TYPE_PRIORITY[b.type];

    unlockedMatches.sort(byActiveRecall);
    lockedMatches.sort(byActiveRecall);

    // Prefer unlocked lesson exercises; only fall back to locked if zero unlocked exercises exist for this lexeme
    buckets.set(
      lexId,
      unlockedMatches.length > 0 ? unlockedMatches : lockedMatches
    );
  }

  const selected: Exercise[] = [];
  const seenIds = new Set<string>();
  let addedInPass = true;

  while (selected.length < maxCount && addedInPass) {
    addedInPass = false;
    for (const lexId of targetLexemeIds) {
      if (selected.length >= maxCount) break;
      const list = buckets.get(lexId);
      if (!list || list.length === 0) continue;

      while (list.length > 0) {
        const candidate = list.shift()!;
        if (!seenIds.has(candidate.id)) {
          seenIds.add(candidate.id);
          selected.push(candidate);
          addedInPass = true;
          break;
        }
      }
    }
  }

  return selected;
}

/**
 * Builds an optional general mixed review session from completed or unlocked lessons
 * when the learner has 0 weak words but still wants extra practice.
 */
export function buildGeneralReviewExercises(params: {
  completedLessons: string[];
  unlockedUnit: number;
  seed?: string;
  maxCount?: number;
}): Exercise[] {
  const { completedLessons, unlockedUnit, seed = "general", maxCount = 8 } = params;

  const completedPool = ALL_LESSONS.filter((l) =>
    completedLessons.includes(l.id)
  ).flatMap((l) => l.exercises);

  const unlockedPool = ALL_LESSONS.filter((l) =>
    isLessonUnlocked(l.id, completedLessons, unlockedUnit)
  ).flatMap((l) => l.exercises);

  const rawPool =
    completedPool.length >= 6
      ? completedPool
      : unlockedPool.length > 0
      ? unlockedPool
      : ALL_LESSONS[0].exercises;

  const copy = [...rawPool];
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = copy.length - 1; i > 0; i--) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const j = Math.abs(hash) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy.slice(0, maxCount);
}
