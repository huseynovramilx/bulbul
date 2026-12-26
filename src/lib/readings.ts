import readingsIndexRaw from "@content/readings/index.json";
import {
  type ReadingGloss,
  type ReadingPassage,
  type ReadingPassageMeta,
  ReadingPassageMetaSchema,
  ReadingPassageSchema,
} from "./readingSchema";
import type { CefrLevel } from "./schema";

export const READING_CATALOG: ReadingPassageMeta[] =
  ReadingPassageMetaSchema.array().parse(readingsIndexRaw);

export const READING_META_MAP: Record<string, ReadingPassageMeta> =
  Object.fromEntries(READING_CATALOG.map((item) => [item.id, item]));

export function getReadingMetaById(
  readingId: string
): ReadingPassageMeta | undefined {
  return READING_META_MAP[readingId];
}

const CEFR_RANK: Record<CefrLevel, number> = {
  A1: 0,
  A2: 1,
  B1: 2,
  B2: 3,
  C1: 4,
  C2: 5,
};

export function getRecommendedReadingsForCefr(
  cefrLevel: CefrLevel,
  limit = 2
): ReadingPassageMeta[] {
  const targetRank = CEFR_RANK[cefrLevel];
  return [...READING_CATALOG]
    .sort((a, b) => {
      const distA = Math.abs(CEFR_RANK[a.cefrLevel] - targetRank);
      const distB = Math.abs(CEFR_RANK[b.cefrLevel] - targetRank);
      if (distA !== distB) return distA - distB;
      return CEFR_RANK[a.cefrLevel] - CEFR_RANK[b.cefrLevel];
    })
    .slice(0, limit);
}

// Static dynamic-import map so Next.js static export and Capacitor Android stay 100% offline-safe.
const READING_LOADERS: Record<string, () => Promise<{ default: unknown }>> = {
  "a2-baku-morning-markets": () =>
    import("@content/readings/a2-baku-morning-markets.json"),
  "a2-city-commuting": () => import("@content/readings/a2-city-commuting.json"),
  "a2-mountain-trails-health": () =>
    import("@content/readings/a2-mountain-trails-health.json"),
  "b1-hybrid-careers": () => import("@content/readings/b1-hybrid-careers.json"),
  "b1-university-study-habits": () =>
    import("@content/readings/b1-university-study-habits.json"),
  "b1-sheki-silk-heritage": () =>
    import("@content/readings/b1-sheki-silk-heritage.json"),
  "b1-everyday-cybersecurity": () =>
    import("@content/readings/b1-everyday-cybersecurity.json"),
  "b2-cooling-megacities": () =>
    import("@content/readings/b2-cooling-megacities.json"),
  "b2-renewable-grid-transition": () =>
    import("@content/readings/b2-renewable-grid-transition.json"),
  "b2-media-literacy-ai": () =>
    import("@content/readings/b2-media-literacy-ai.json"),
  "b2-preventive-healthcare": () =>
    import("@content/readings/b2-preventive-healthcare.json"),
  "b2-resilient-supply-chains": () =>
    import("@content/readings/b2-resilient-supply-chains.json"),
};

const readingCache = new Map<string, ReadingPassage>();

export async function loadReadingPassage(
  readingId: string
): Promise<ReadingPassage | null> {
  const cached = readingCache.get(readingId);
  if (cached) return cached;

  const loader = READING_LOADERS[readingId];
  if (!loader) return null;

  const mod = await loader();
  const parsed = ReadingPassageSchema.parse(mod.default);
  readingCache.set(readingId, parsed);
  return parsed;
}

export interface ParagraphSegment {
  text: string;
  gloss?: ReadingGloss;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Splits an English paragraph into plain text and clickable gloss tokens
 * using longest-phrase-first case-insensitive whole-word matching.
 */
export function segmentParagraphWithGlosses(
  paragraph: string,
  glosses: ReadingGloss[]
): ParagraphSegment[] {
  if (!paragraph || glosses.length === 0) {
    return [{ text: paragraph }];
  }

  const sorted = [...glosses].sort((a, b) => b.wordEn.length - a.wordEn.length);
  const lookup = new Map<string, ReadingGloss>();
  for (const g of sorted) {
    const key = g.wordEn.toLowerCase();
    if (!lookup.has(key)) lookup.set(key, g);
  }

  const pattern = sorted.map((g) => escapeRegex(g.wordEn)).join("|");
  const regex = new RegExp(`(?<![A-Za-z])(${pattern})(?![A-Za-z])`, "gi");

  const segments: ParagraphSegment[] = [];
  let lastIndex = 0;

  for (const match of paragraph.matchAll(regex)) {
    const idx = match.index ?? 0;
    const matchedText = match[0];
    if (idx > lastIndex) {
      segments.push({ text: paragraph.slice(lastIndex, idx) });
    }
    segments.push({
      text: matchedText,
      gloss: lookup.get(matchedText.toLowerCase()),
    });
    lastIndex = idx + matchedText.length;
  }

  if (lastIndex < paragraph.length) {
    segments.push({ text: paragraph.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ text: paragraph }];
}

export function countPassageWords(paragraphs: string[]): number {
  return paragraphs
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}
