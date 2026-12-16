import { z } from "zod";

export const CEFR_LEVEL_VALUES = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const CefrLevelSchema = z.enum(CEFR_LEVEL_VALUES);
export type CefrLevel = z.infer<typeof CefrLevelSchema>;

export const LexemeSchema = z.object({
  id: z.string().min(1),
  en: z.string().min(1),
  az: z.string().min(1),
  ipa: z.string().optional(),
  phoneticHintAz: z.string().optional(),
  partOfSpeech: z.enum([
    "noun",
    "verb",
    "pronoun",
    "adjective",
    "adverb",
    "conjunction",
    "phrase",
    "determiner",
    "preposition",
    "number",
    "question",
    "auxiliary",
  ]),
  unit: z.number().int().min(1).max(60),
  icon: z.string().min(1),
  exampleEn: z.string().min(1),
  exampleAz: z.string().min(1),
});

export type Lexeme = z.infer<typeof LexemeSchema>;

export const BaseExerciseFields = {
  id: z.string().min(1),
  lexemeIds: z.array(z.string().min(1)).min(1),
  explanationAz: z.string().min(5),
};

export const MultipleChoiceIntroExerciseSchema = z.object({
  ...BaseExerciseFields,
  type: z.literal("multiple_choice_intro"),
  wordEn: z.string().min(1),
  audioText: z.string().min(1),
  icon: z.string().min(1),
  phoneticHintAz: z.string().optional(),
  promptAz: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  correctAnswer: z.string().min(1),
});

export const WordBankExerciseSchema = z.object({
  ...BaseExerciseFields,
  type: z.literal("word_bank"),
  direction: z.enum(["az_to_en", "en_to_az"]),
  prompt: z.string().min(1),
  contextHintAz: z.string().optional(),
  audioText: z.string().min(1),
  correctSentence: z.string().min(1),
  acceptedAnswers: z.array(z.string().min(1)).optional(),
  tiles: z.array(z.string().min(1)).min(4),
});

export const ListenAndBuildExerciseSchema = z.object({
  ...BaseExerciseFields,
  type: z.literal("listen_and_build"),
  promptAz: z.string().min(1),
  audioText: z.string().min(1),
  meaningAz: z.string().min(1),
  correctSentence: z.string().min(1),
  acceptedAnswers: z.array(z.string().min(1)).optional(),
  tiles: z.array(z.string().min(1)).min(4),
});

export const MatchPairsExerciseSchema = z.object({
  ...BaseExerciseFields,
  type: z.literal("match_pairs"),
  promptAz: z.string().min(1),
  pairs: z
    .array(
      z.object({
        id: z.string().min(1),
        az: z.string().min(1),
        en: z.string().min(1),
        audioText: z.string().optional(),
        lexemeId: z.string().min(1).optional(),
      })
    )
    .length(5),
});

export const FillBlankExerciseSchema = z.object({
  ...BaseExerciseFields,
  type: z.literal("fill_blank"),
  promptAz: z.string().min(1),
  translationAz: z.string().min(1),
  sentenceBefore: z.string(),
  sentenceAfter: z.string(),
  audioText: z.string().min(1),
  options: z.array(z.string().min(1)).length(3),
  correctAnswer: z.string().min(1),
});

export const TypeAnswerExerciseSchema = z.object({
  ...BaseExerciseFields,
  type: z.literal("type_answer"),
  direction: z.enum(["az_to_en", "en_to_az"]),
  prompt: z.string().min(1),
  contextHintAz: z.string().optional(),
  audioText: z.string().min(1),
  correctAnswer: z.string().min(1),
  acceptedAnswers: z.array(z.string().min(1)).optional(),
});

export const ExerciseSchema = z.discriminatedUnion("type", [
  MultipleChoiceIntroExerciseSchema,
  WordBankExerciseSchema,
  ListenAndBuildExerciseSchema,
  MatchPairsExerciseSchema,
  FillBlankExerciseSchema,
  TypeAnswerExerciseSchema,
]);

export type Exercise = z.infer<typeof ExerciseSchema>;
export type MultipleChoiceIntroExercise = z.infer<typeof MultipleChoiceIntroExerciseSchema>;
export type WordBankExercise = z.infer<typeof WordBankExerciseSchema>;
export type ListenAndBuildExercise = z.infer<typeof ListenAndBuildExerciseSchema>;
export type MatchPairsExercise = z.infer<typeof MatchPairsExerciseSchema>;
export type FillBlankExercise = z.infer<typeof FillBlankExerciseSchema>;
export type TypeAnswerExercise = z.infer<typeof TypeAnswerExerciseSchema>;

export const LessonSchema = z.object({
  id: z.string().regex(/^\d+-[1-5]$/),
  unitId: z.string().min(1),
  order: z.number().int().min(1).max(5),
  titleAz: z.string().min(1),
  titleEn: z.string().min(1),
  subtitleAz: z.string().min(1),
  xpReward: z.number().int().min(10).max(35),
  isReview: z.boolean().default(false),
  exercises: z.array(ExerciseSchema).min(10).max(12),
});

export type Lesson = z.infer<typeof LessonSchema>;

export const GrammarTipSectionSchema = z.object({
  headingAz: z.string().min(1),
  explanationAz: z.string().min(1),
  contrastPairs: z
    .array(
      z.object({
        az: z.string().min(1),
        en: z.string().min(1),
        audioText: z.string().min(1).optional(),
        wrongEn: z.string().optional(),
        noteAz: z.string().optional(),
      })
    )
    .min(1),
  phoneticNoteAz: z.string().optional(),
});

export const GrammarTipSchema = z.object({
  titleAz: z.string().min(1),
  summaryAz: z.string().min(1),
  sections: z.array(GrammarTipSectionSchema).min(2),
});

export type GrammarTip = z.infer<typeof GrammarTipSchema>;

export const UnitSchema = z.object({
  id: z.string().min(1),
  number: z.number().int().min(1).max(60),
  cefrLevel: CefrLevelSchema.default("A1"),
  titleAz: z.string().min(1),
  titleEn: z.string().min(1),
  descriptionAz: z.string().min(1),
  theme: z.enum([
    "caspian",
    "saffron",
    "pomegranate",
    "lapis",
    "plum",
    "copper",
    "indigo",
    "walnut",
  ]),
  grammarTip: GrammarTipSchema,
  lessons: z.array(LessonSchema).length(5),
});

export type Unit = z.infer<typeof UnitSchema>;

export const PlacementQuestionSchema = z.object({
  id: z.string().min(1),
  difficultyUnit: z.number().int().min(1).max(60),
  promptAz: z.string().min(1),
  sentenceContext: z.string().min(1),
  contextHintAz: z.string().optional(),
  audioText: z.string().optional(),
  options: z.array(z.string().min(1)).length(4),
  correctAnswer: z.string().min(1),
  explanationAz: z.string().min(1),
});

export type PlacementQuestion = z.infer<typeof PlacementQuestionSchema>;

export const PlacementTestSchema = z.object({
  titleAz: z.string().min(1),
  subtitleAz: z.string().min(1),
  questions: z.array(PlacementQuestionSchema).min(8).max(20),
});

export type PlacementTest = z.infer<typeof PlacementTestSchema>;
