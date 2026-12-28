import studioIndexRaw from "@content/studio/index.json";
import {
  type StudioPrompt,
  type StudioPromptMeta,
  StudioPromptMetaSchema,
  StudioPromptSchema,
  type StudioTargetVocab,
} from "./studioSchema";
import type { CefrLevel } from "./schema";

export const STUDIO_CATALOG: StudioPromptMeta[] =
  StudioPromptMetaSchema.array().parse(studioIndexRaw);

export const STUDIO_META_MAP: Record<string, StudioPromptMeta> =
  Object.fromEntries(STUDIO_CATALOG.map((item) => [item.id, item]));

export function getStudioMetaById(
  promptId: string
): StudioPromptMeta | undefined {
  return STUDIO_META_MAP[promptId];
}

const CEFR_RANK: Record<CefrLevel, number> = {
  A1: 0,
  A2: 1,
  B1: 2,
  B2: 3,
  C1: 4,
  C2: 5,
};

export function getRecommendedStudioPromptsForCefr(
  cefrLevel: CefrLevel,
  limit = 2
): StudioPromptMeta[] {
  const targetRank = CEFR_RANK[cefrLevel];
  const sorted = [...STUDIO_CATALOG].sort((a, b) => {
    const distA = Math.abs(CEFR_RANK[a.cefrLevel] - targetRank);
    const distB = Math.abs(CEFR_RANK[b.cefrLevel] - targetRank);
    if (distA !== distB) return distA - distB;
    return CEFR_RANK[a.cefrLevel] - CEFR_RANK[b.cefrLevel];
  });

  if (limit >= 2) {
    const firstWriting = sorted.find((p) => p.mode === "writing_task2");
    const firstSpeaking = sorted.find((p) => p.mode === "speaking_part2");
    if (firstWriting && firstSpeaking) {
      const rest = sorted.filter(
        (p) => p.id !== firstWriting.id && p.id !== firstSpeaking.id
      );
      return [firstWriting, firstSpeaking, ...rest].slice(0, limit);
    }
  }

  return sorted.slice(0, limit);
}

// Static dynamic-import map so Next.js static export and Capacitor Android stay 100% offline-safe.
const STUDIO_LOADERS: Record<string, () => Promise<{ default: unknown }>> = {
  "wt2-public-transit-vs-highways": () =>
    import("@content/studio/wt2-public-transit-vs-highways.json"),
  "wt2-ai-education-teachers": () =>
    import("@content/studio/wt2-ai-education-teachers.json"),
  "wt2-preventive-health-funding": () =>
    import("@content/studio/wt2-preventive-health-funding.json"),
  "wt2-remote-work-cities": () =>
    import("@content/studio/wt2-remote-work-cities.json"),
  "wt2-cultural-heritage-tourism": () =>
    import("@content/studio/wt2-cultural-heritage-tourism.json"),
  "wt2-renewable-transition-costs": () =>
    import("@content/studio/wt2-renewable-transition-costs.json"),
  "sp2-skill-worth-learning": () =>
    import("@content/studio/sp2-skill-worth-learning.json"),
  "sp2-memorable-historic-place": () =>
    import("@content/studio/sp2-memorable-historic-place.json"),
  "sp2-helpful-technology-tool": () =>
    import("@content/studio/sp2-helpful-technology-tool.json"),
  "sp2-inspiring-mentor-teacher": () =>
    import("@content/studio/sp2-inspiring-mentor-teacher.json"),
  "sp2-local-environmental-change": () =>
    import("@content/studio/sp2-local-environmental-change.json"),
  "sp2-difficult-decision-growth": () =>
    import("@content/studio/sp2-difficult-decision-growth.json"),
};

const studioCache = new Map<string, StudioPrompt>();

export async function loadStudioPrompt(
  promptId: string
): Promise<StudioPrompt | null> {
  const cached = studioCache.get(promptId);
  if (cached) return cached;

  const loader = STUDIO_LOADERS[promptId];
  if (!loader) return null;

  const mod = await loader();
  const parsed = StudioPromptSchema.parse(mod.default);
  studioCache.set(promptId, parsed);
  return parsed;
}

export function countEnglishWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter((token) => /[A-Za-z0-9]/.test(token))
    .length;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Detects which target vocabulary phrases appear in a learner's draft or model response
 * using case-insensitive whole-word boundary matching.
 */
export function detectUsedTargetVocab(
  text: string,
  targetVocab: StudioTargetVocab[]
): string[] {
  if (!text.trim() || targetVocab.length === 0) return [];
  const matched: string[] = [];

  for (const item of targetVocab) {
    const pattern = escapeRegex(item.phraseEn.trim()).replace(/\s+/g, "\\s+");
    const re = new RegExp(`(?<![A-Za-z])${pattern}(?![A-Za-z])`, "i");
    if (re.test(text)) {
      matched.push(item.phraseEn);
    }
  }

  return matched;
}

/**
 * Computes a 0-100 self-assessment completion score combining IELTS rubric checks (60%),
 * target word-count readiness (20%), and target vocabulary integration (20%).
 */
export function computeStudioSelfScore(params: {
  checkedCount: number;
  totalChecks: number;
  wordCount: number;
  targetWordCount: number;
  usedVocabCount: number;
  totalVocabCount: number;
}): number {
  const rubricRatio =
    params.totalChecks > 0
      ? Math.min(1, params.checkedCount / params.totalChecks)
      : 0;
  const wordRatio =
    params.targetWordCount > 0
      ? Math.min(1, params.wordCount / params.targetWordCount)
      : 0;
  const vocabGoal = Math.min(4, Math.max(1, params.totalVocabCount));
  const vocabRatio = Math.min(1, params.usedVocabCount / vocabGoal);

  return Math.round(rubricRatio * 60 + wordRatio * 20 + vocabRatio * 20);
}
