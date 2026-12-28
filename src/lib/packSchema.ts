import { z } from "zod";
import { CefrLevelSchema, LexemeSchema, UnitSchema } from "./schema";

export const PACK_REGISTER_VALUES = [
  "neutral",
  "informal",
  "formal",
  "academic",
] as const;

export const PackRegisterSchema = z.enum(PACK_REGISTER_VALUES);
export type PackRegister = z.infer<typeof PackRegisterSchema>;

export const PackWordSchema = z.object({
  id: z.string().regex(/^vlex_[a-z0-9_]+$/),
  en: z.string().min(1),
  az: z.string().min(1),
  acceptedEn: z.array(z.string().min(1)).optional(),
  acceptedAz: z.array(z.string().min(1)).optional(),
  ipa: z.string().min(1),
  phoneticHintAz: z.string().min(1),
  partOfSpeech: LexemeSchema.shape.partOfSpeech,
  icon: z.string().min(1),
  collocationEn: z.string().min(1),
  collocationAz: z.string().min(1),
  exampleEn: z.string().min(1),
  exampleAz: z.string().min(1),
  clozeBlankEn: z.string().min(1),
  register: PackRegisterSchema.default("neutral"),
  ieltsTopics: z.array(z.string().min(1)).optional(),
});

export type PackWord = z.infer<typeof PackWordSchema>;

export const VocabPackMetaSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  cefrLevel: CefrLevelSchema,
  isBonus: z.boolean().default(false),
  titleAz: z.string().min(1),
  titleEn: z.string().min(1),
  descriptionAz: z.string().min(1),
  theme: UnitSchema.shape.theme,
  icon: z.string().min(1),
  ieltsBandHintAz: z.string().min(1),
  wordCount: z.number().int().min(10).max(120),
  wordIds: z.array(z.string().regex(/^vlex_[a-z0-9_]+$/)).min(10),
});

export type VocabPackMeta = z.infer<typeof VocabPackMetaSchema>;

export const VocabPackSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  cefrLevel: CefrLevelSchema,
  isBonus: z.boolean().default(false),
  titleAz: z.string().min(1),
  titleEn: z.string().min(1),
  descriptionAz: z.string().min(1),
  theme: UnitSchema.shape.theme,
  icon: z.string().min(1),
  ieltsBandHintAz: z.string().min(1),
  words: z.array(PackWordSchema).min(10).max(120),
});

export type VocabPack = z.infer<typeof VocabPackSchema>;
