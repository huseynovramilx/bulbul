import { z } from "zod";
import { CefrLevelSchema, UnitSchema } from "./schema";

export const ReadingGlossSchema = z.object({
  lexemeId: z.string().min(1),
  wordEn: z.string().min(1),
  az: z.string().min(1),
  ipa: z.string().min(1),
  phoneticHintAz: z.string().min(1),
  collocationEn: z.string().optional(),
  collocationAz: z.string().optional(),
});

export type ReadingGloss = z.infer<typeof ReadingGlossSchema>;

const BaseReadingQuestionFields = {
  id: z.string().min(1),
  explanationAz: z.string().min(5),
  targetLexemeIds: z.array(z.string().min(1)).optional(),
};

export const TrueFalseNgQuestionSchema = z.object({
  ...BaseReadingQuestionFields,
  type: z.literal("true_false_ng"),
  statementEn: z.string().min(5),
  promptAz: z.string().min(1),
  correctAnswer: z.enum(["True", "False", "Not Given"]),
});

export const ParaphraseMatchQuestionSchema = z.object({
  ...BaseReadingQuestionFields,
  type: z.literal("paraphrase_match"),
  passageQuoteEn: z.string().min(3),
  promptAz: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  correctAnswer: z.string().min(1),
});

export const ReadingMultipleChoiceQuestionSchema = z.object({
  ...BaseReadingQuestionFields,
  type: z.literal("multiple_choice"),
  questionEn: z.string().min(5),
  promptAz: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  correctAnswer: z.string().min(1),
});

export const GapSummaryQuestionSchema = z.object({
  ...BaseReadingQuestionFields,
  type: z.literal("gap_summary"),
  promptAz: z.string().min(1),
  sentenceBefore: z.string(),
  sentenceAfter: z.string(),
  hintAz: z.string().optional(),
  correctAnswer: z.string().min(1),
  acceptedAnswers: z.array(z.string().min(1)).optional(),
});

export const ReadingQuestionSchema = z.discriminatedUnion("type", [
  TrueFalseNgQuestionSchema,
  ParaphraseMatchQuestionSchema,
  ReadingMultipleChoiceQuestionSchema,
  GapSummaryQuestionSchema,
]);

export type ReadingQuestion = z.infer<typeof ReadingQuestionSchema>;
export type TrueFalseNgQuestion = z.infer<typeof TrueFalseNgQuestionSchema>;
export type ParaphraseMatchQuestion = z.infer<
  typeof ParaphraseMatchQuestionSchema
>;
export type ReadingMultipleChoiceQuestion = z.infer<
  typeof ReadingMultipleChoiceQuestionSchema
>;
export type GapSummaryQuestion = z.infer<typeof GapSummaryQuestionSchema>;

export const ReadingPassageMetaSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  cefrLevel: CefrLevelSchema,
  titleEn: z.string().min(1),
  titleAz: z.string().min(1),
  summaryAz: z.string().min(1),
  topic: z.string().min(1),
  ieltsBandHintAz: z.string().min(1),
  theme: UnitSchema.shape.theme,
  icon: z.string().min(1),
  estimatedMinutes: z.number().int().min(2).max(15),
  wordCount: z.number().int().min(60).max(500),
  questionCount: z.number().int().min(4).max(10),
  targetLexemeIds: z.array(z.string().min(1)).min(5),
});

export type ReadingPassageMeta = z.infer<typeof ReadingPassageMetaSchema>;

export const ReadingPassageSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  cefrLevel: CefrLevelSchema,
  titleEn: z.string().min(1),
  titleAz: z.string().min(1),
  summaryAz: z.string().min(1),
  topic: z.string().min(1),
  ieltsBandHintAz: z.string().min(1),
  theme: UnitSchema.shape.theme,
  icon: z.string().min(1),
  estimatedMinutes: z.number().int().min(2).max(15),
  paragraphs: z.array(z.string().min(20)).min(2).max(6),
  glosses: z.array(ReadingGlossSchema).min(5).max(16),
  questions: z.array(ReadingQuestionSchema).min(4).max(10),
});

export type ReadingPassage = z.infer<typeof ReadingPassageSchema>;
