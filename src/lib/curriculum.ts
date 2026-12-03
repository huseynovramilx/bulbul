import lexemesRaw from "@content/lexemes.json";
import placementRaw from "@content/placement-test.json";
import unit1Raw from "@content/units/unit-01.json";
import unit2Raw from "@content/units/unit-02.json";
import unit3Raw from "@content/units/unit-03.json";
import {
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
];

export const PLACEMENT_TEST: PlacementTest = PlacementTestSchema.parse(placementRaw);

export const ALL_LESSONS: Lesson[] = UNITS.flatMap((u) => u.lessons);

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

  // First lesson of any unit <= unlockedUnit is immediately unlocked!
  if (lessonIdxInUnit === 0) {
    if (unit.number <= unlockedUnit) return true;
    const prevUnit = UNITS.find((u) => u.number === unit.number - 1);
    if (!prevUnit) return true;
    const lastLessonOfPrevUnit = prevUnit.lessons[prevUnit.lessons.length - 1];
    return completedLessons.includes(lastLessonOfPrevUnit.id);
  }

  // Subsequent lessons in a unit unlock once the previous lesson in that unit is completed
  // OR if a higher unit was unlocked via placement test (so earlier units are freely browsable!)
  if (unit.number < unlockedUnit) {
    return true;
  }

  const prevLesson = unit.lessons[lessonIdxInUnit - 1];
  return completedLessons.includes(prevLesson.id);
}

/**
 * Generates a dynamic 8-exercise Spaced Repetition review session from weak/due lexeme IDs.
 */
export function buildSrsPracticeExercises(targetLexemeIds: string[]): Exercise[] {
  // Gather all exercises from curriculum that touch any of targetLexemeIds
  const targetSet = new Set(targetLexemeIds);
  const matchingPool: Exercise[] = [];

  for (const lesson of ALL_LESSONS) {
    for (const ex of lesson.exercises) {
      if (ex.lexemeIds.some((id) => targetSet.has(id))) {
        matchingPool.push(ex);
      }
    }
  }

  // Fallback to Unit 1 core exercises if user hasn't accumulated SRS history yet
  const sourcePool =
    matchingPool.length >= 6
      ? matchingPool
      : ALL_LESSONS.slice(0, 3).flatMap((l) => l.exercises);

  // Deduplicate by exercise ID and pick a balanced variety up to 8 exercises
  const seen = new Set<string>();
  const selected: Exercise[] = [];
  for (const ex of sourcePool) {
    if (!seen.has(ex.id)) {
      seen.add(ex.id);
      selected.push(ex);
    }
    if (selected.length >= 8) break;
  }

  return selected;
}
