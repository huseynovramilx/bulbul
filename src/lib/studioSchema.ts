import { z } from "zod";
import { CefrLevelSchema, UnitSchema } from "./schema";

export const STUDIO_MODE_VALUES = ["writing_task2", "speaking_part2"] as const;
export const StudioModeSchema = z.enum(STUDIO_MODE_VALUES);
export type StudioMode = z.infer<typeof StudioModeSchema>;

export const StudioTargetVocabSchema = z.object({
  phraseEn: z.string().min(2),
  az: z.string().min(2),
  phoneticHintAz: z.string().min(3),
  lexemeId: z.string().min(1).optional(),
});

export type StudioTargetVocab = z.infer<typeof StudioTargetVocabSchema>;

export const StudioOutlineStepSchema = z.object({
  headingAz: z.string().min(2),
  tipAz: z.string().min(5),
  starterEn: z.string().min(3),
});

export type StudioOutlineStep = z.infer<typeof StudioOutlineStepSchema>;

export const StudioModelAnnotationSchema = z.object({
  excerptEn: z.string().min(3),
  noteAz: z.string().min(5),
});

export type StudioModelAnnotation = z.infer<typeof StudioModelAnnotationSchema>;

export const StudioRubricItemSchema = z.object({
  id: z.string().min(1),
  criterionAz: z.string().min(2),
  checkAz: z.string().min(5),
});

export type StudioRubricItem = z.infer<typeof StudioRubricItemSchema>;

export const StudioPromptMetaSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  mode: StudioModeSchema,
  cefrLevel: CefrLevelSchema,
  titleAz: z.string().min(1),
  titleEn: z.string().min(1),
  topicAz: z.string().min(1),
  ieltsBandHintAz: z.string().min(1),
  theme: UnitSchema.shape.theme,
  icon: z.string().min(1),
  estimatedMinutes: z.number().int().min(3).max(45),
  targetWordCount: z.number().int().min(120).max(320),
  vocabCount: z.number().int().min(6).max(12),
});

export type StudioPromptMeta = z.infer<typeof StudioPromptMetaSchema>;

export const StudioPromptSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  mode: StudioModeSchema,
  cefrLevel: CefrLevelSchema,
  titleAz: z.string().min(1),
  titleEn: z.string().min(1),
  topicAz: z.string().min(1),
  ieltsBandHintAz: z.string().min(1),
  theme: UnitSchema.shape.theme,
  icon: z.string().min(1),
  estimatedMinutes: z.number().int().min(3).max(45),
  targetWordCount: z.number().int().min(120).max(320),
  promptEn: z.string().min(20),
  promptAz: z.string().min(10),
  cuePointsEn: z.array(z.string().min(4)).min(3).max(5),
  outlineStepsAz: z.array(StudioOutlineStepSchema).length(4),
  targetVocab: z.array(StudioTargetVocabSchema).min(6).max(12),
  followUpQuestionsEn: z.array(z.string().min(8)).min(2).max(4),
  modelAnswerParagraphs: z.array(z.string().min(25)).min(3).max(6),
  modelAnnotations: z.array(StudioModelAnnotationSchema).min(3).max(6),
  rubricChecks: z.array(StudioRubricItemSchema).length(4),
});

export type StudioPrompt = z.infer<typeof StudioPromptSchema>;
