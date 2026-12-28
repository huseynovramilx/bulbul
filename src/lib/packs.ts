import packsIndexRaw from "@content/packs/index.json";
import { buildSrsPracticeExercises } from "./curriculum";
import {
  type PackWord,
  type VocabPack,
  type VocabPackMeta,
  VocabPackMetaSchema,
  VocabPackSchema,
} from "./packSchema";
import type {
  CefrLevel,
  Exercise,
  FillBlankExercise,
  MatchPairsExercise,
  MultipleChoiceIntroExercise,
  TypeAnswerExercise,
} from "./schema";
import { getLexemeMasteryTier, type LexemeSrsState } from "./srs";

export const VOCAB_PACK_CATALOG: VocabPackMeta[] =
  VocabPackMetaSchema.array().parse(packsIndexRaw);

export const TOTAL_PACK_WORDS: number = VOCAB_PACK_CATALOG.reduce(
  (sum, pack) => sum + pack.wordCount,
  0
);

export const PACK_META_MAP: Record<string, VocabPackMeta> = Object.fromEntries(
  VOCAB_PACK_CATALOG.map((pack) => [pack.id, pack])
);

export const PACK_ID_BY_LEXEME_ID: Record<string, string> = {};
for (const pack of VOCAB_PACK_CATALOG) {
  for (const wordId of pack.wordIds) {
    PACK_ID_BY_LEXEME_ID[wordId] = pack.id;
  }
}

export function isPackLexemeId(id: string): boolean {
  return id.startsWith("vlex_");
}

export function getPackMetaById(packId: string): VocabPackMeta | undefined {
  return PACK_META_MAP[packId];
}

export const CORE_PACK_CATALOG: VocabPackMeta[] = VOCAB_PACK_CATALOG.filter(
  (pack) => !pack.isBonus
);

export const BONUS_PACK_CATALOG: VocabPackMeta[] = VOCAB_PACK_CATALOG.filter(
  (pack) => pack.isBonus
);

export const CORE_PACK_WORDS: number = CORE_PACK_CATALOG.reduce(
  (sum, pack) => sum + pack.wordCount,
  0
);

const CEFR_RANK: Record<CefrLevel, number> = {
  A1: 0,
  A2: 1,
  B1: 2,
  B2: 3,
};

/**
 * Selects non-bonus thematic packs best matched to the learner's current CEFR tier
 * (closest CEFR distance first, preserving catalog order on ties).
 */
export function getRecommendedPacksForCefr(
  cefrLevel: CefrLevel,
  limit = 3
): VocabPackMeta[] {
  const targetRank = CEFR_RANK[cefrLevel];
  return [...CORE_PACK_CATALOG]
    .sort((a, b) => {
      const distA = Math.abs(CEFR_RANK[a.cefrLevel] - targetRank);
      const distB = Math.abs(CEFR_RANK[b.cefrLevel] - targetRank);
      if (distA !== distB) return distA - distB;
      return CEFR_RANK[a.cefrLevel] - CEFR_RANK[b.cefrLevel];
    })
    .slice(0, limit);
}

export interface PackCatalogProgress {
  totalPackWords: number;
  corePackWords: number;
  learnedPackWords: number;
  strongPackWords: number;
  weightedCorePackWords: number;
  weakPackWordIds: string[];
}

export function computePackCatalogProgress(
  srs: Record<string, LexemeSrsState>,
  now: Date = new Date()
): PackCatalogProgress {
  let learnedPackWords = 0;
  let strongPackWords = 0;
  let weightedCorePackWords = 0;
  const weakPackWordIds: string[] = [];

  for (const pack of VOCAB_PACK_CATALOG) {
    for (const id of pack.wordIds) {
      const tier = getLexemeMasteryTier(srs[id], now);
      if (tier === "strong") {
        strongPackWords += 1;
        learnedPackWords += 1;
        if (!pack.isBonus) {
          weightedCorePackWords += 1;
        }
      } else if (tier === "learning") {
        learnedPackWords += 1;
        if (!pack.isBonus) {
          weightedCorePackWords += 0.5;
        }
      } else if (tier === "weak") {
        weakPackWordIds.push(id);
      }
    }
  }

  return {
    totalPackWords: TOTAL_PACK_WORDS,
    corePackWords: CORE_PACK_WORDS,
    learnedPackWords,
    strongPackWords,
    weightedCorePackWords,
    weakPackWordIds,
  };
}

// Static dynamic-import map so Next.js static export and Capacitor Android stay 100% offline-safe.
const PACK_LOADERS: Record<string, () => Promise<{ default: unknown }>> = {
  "a2-home-everyday": () => import("@content/packs/a2-home-everyday.json"),
  "a2-food-cooking": () => import("@content/packs/a2-food-cooking.json"),
  "a2-city-transport": () => import("@content/packs/a2-city-transport.json"),
  "a2-health-body": () => import("@content/packs/a2-health-body.json"),
  "a2-clothes-shopping": () =>
    import("@content/packs/a2-clothes-shopping.json"),
  "a2-nature-hobbies": () => import("@content/packs/a2-nature-hobbies.json"),
  "b1-phrasal-verbs": () => import("@content/packs/b1-phrasal-verbs.json"),
  "b1-work-career": () => import("@content/packs/b1-work-career.json"),
  "b1-education-study": () => import("@content/packs/b1-education-study.json"),
  "b1-travel-culture": () => import("@content/packs/b1-travel-culture.json"),
  "b1-tech-digital": () => import("@content/packs/b1-tech-digital.json"),
  "b1-feelings-people": () => import("@content/packs/b1-feelings-people.json"),
  "b2-ielts-environment": () =>
    import("@content/packs/b2-ielts-environment.json"),
  "b2-ielts-economy": () => import("@content/packs/b2-ielts-economy.json"),
  "b2-ielts-government": () =>
    import("@content/packs/b2-ielts-government.json"),
  "b2-ielts-health": () => import("@content/packs/b2-ielts-health.json"),
  "b2-ielts-science": () => import("@content/packs/b2-ielts-science.json"),
  "b2-ielts-society": () => import("@content/packs/b2-ielts-society.json"),
  "b2-ielts-crime-justice": () =>
    import("@content/packs/b2-ielts-crime-justice.json"),
  "b2-ielts-urban-housing": () =>
    import("@content/packs/b2-ielts-urban-housing.json"),
  "b2-academic-verbs": () => import("@content/packs/b2-academic-verbs.json"),
  "b2-ielts-linking-hedging": () =>
    import("@content/packs/b2-ielts-linking-hedging.json"),
  "b2-business-leadership": () =>
    import("@content/packs/b2-business-leadership.json"),
  "b2-ielts-arts-culture": () =>
    import("@content/packs/b2-ielts-arts-culture.json"),
  "b2-ielts-psychology": () =>
    import("@content/packs/b2-ielts-psychology.json"),
  "b2-ielts-education-research": () =>
    import("@content/packs/b2-ielts-education-research.json"),
  "b2-idioms-speaking": () => import("@content/packs/b2-idioms-speaking.json"),
  "b2-collocations-writing": () =>
    import("@content/packs/b2-collocations-writing.json"),
  "c1-data-trends": () => import("@content/packs/c1-data-trends.json"),
  "c1-academic-argument": () =>
    import("@content/packs/c1-academic-argument.json"),
  "c1-precise-adjectives": () =>
    import("@content/packs/c1-precise-adjectives.json"),
  "c1-formal-verbs-nouns": () =>
    import("@content/packs/c1-formal-verbs-nouns.json"),
  "c1-global-politics": () => import("@content/packs/c1-global-politics.json"),
  "c1-finance-markets": () => import("@content/packs/c1-finance-markets.json"),
  "c1-law-ethics": () => import("@content/packs/c1-law-ethics.json"),
  "c1-ai-future-work": () => import("@content/packs/c1-ai-future-work.json"),
  "c1-climate-sustainability": () =>
    import("@content/packs/c1-climate-sustainability.json"),
  "c1-medicine-bioethics": () =>
    import("@content/packs/c1-medicine-bioethics.json"),
  "c1-media-rhetoric": () => import("@content/packs/c1-media-rhetoric.json"),
  "c1-sociology-demographics": () =>
    import("@content/packs/c1-sociology-demographics.json"),
  "c1-phrasal-verbs-advanced": () =>
    import("@content/packs/c1-phrasal-verbs-advanced.json"),
};

const packCache = new Map<string, VocabPack>();

export async function loadVocabPack(packId: string): Promise<VocabPack | null> {
  const cached = packCache.get(packId);
  if (cached) return cached;

  const loader = PACK_LOADERS[packId];
  if (!loader) return null;

  const mod = await loader();
  const parsed = VocabPackSchema.parse(mod.default);
  packCache.set(packId, parsed);
  return parsed;
}

export async function loadPacksForLexemeIds(
  lexemeIds: string[]
): Promise<VocabPack[]> {
  const neededPackIds = new Set<string>();
  for (const id of lexemeIds) {
    const packId = PACK_ID_BY_LEXEME_ID[id];
    if (packId) neededPackIds.add(packId);
  }

  const results = await Promise.all(
    Array.from(neededPackIds).map((packId) => loadVocabPack(packId))
  );
  return results.filter((p): p is VocabPack => p !== null);
}

function deterministicShuffle<T>(arr: T[], seedStr: string): T[] {
  const copy = [...arr];
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = copy.length - 1; i > 0; i--) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const j = Math.abs(hash) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickDistractors(
  target: PackWord,
  pool: PackWord[],
  count: number,
  getValue: (w: PackWord) => string,
  seed: string
): string[] {
  const targetNorm = getValue(target).trim().toLocaleLowerCase("az");
  const seen = new Set<string>([targetNorm]);
  const samePos: PackWord[] = [];
  const otherPos: PackWord[] = [];

  for (const candidate of pool) {
    if (candidate.id === target.id) continue;
    if (candidate.partOfSpeech === target.partOfSpeech) {
      samePos.push(candidate);
    } else {
      otherPos.push(candidate);
    }
  }

  const ordered = [
    ...deterministicShuffle(samePos, `${seed}-same`),
    ...deterministicShuffle(otherPos, `${seed}-other`),
  ];

  const picked: string[] = [];
  for (const candidate of ordered) {
    const val = getValue(candidate);
    const norm = val.trim().toLocaleLowerCase("az");
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    picked.push(val);
    if (picked.length === count) break;
  }

  return picked;
}

function buildIntroExercise(
  pack: VocabPack,
  word: PackWord,
  seed: string,
  idPrefix = "intro"
): MultipleChoiceIntroExercise {
  const distractors = pickDistractors(
    word,
    pack.words,
    3,
    (w) => w.az,
    `${seed}-mc-${word.id}`
  );
  const options = deterministicShuffle(
    [word.az, ...distractors],
    `${seed}-mc-opt-${word.id}`
  );

  return {
    id: `${pack.id}-${idPrefix}-${word.id}`,
    type: "multiple_choice_intro",
    lexemeIds: [word.id],
    wordEn: word.en,
    audioText: word.en,
    icon: word.icon,
    phoneticHintAz: word.phoneticHintAz,
    promptAz: `«${word.en}» ifadəsinin mənası nədir?`,
    options,
    correctAnswer: word.az,
    explanationAz: `Birləşmə: «${word.collocationEn}» (${word.collocationAz}). Nümunə: «${word.exampleEn}» — ${word.exampleAz}`,
  };
}

function buildFillBlankExercise(
  pack: VocabPack,
  word: PackWord,
  seed: string,
  idPrefix = "fb"
): FillBlankExercise {
  const idx = word.exampleEn.indexOf(word.clozeBlankEn);
  const sentenceBefore =
    idx >= 0 ? word.exampleEn.slice(0, idx).trimEnd() : "";
  const sentenceAfter =
    idx >= 0
      ? word.exampleEn.slice(idx + word.clozeBlankEn.length).trimStart()
      : "";

  const distractors = pickDistractors(
    word,
    pack.words,
    2,
    (w) => w.clozeBlankEn,
    `${seed}-fb-${word.id}`
  );
  const options = deterministicShuffle(
    [word.clozeBlankEn, ...distractors],
    `${seed}-fb-opt-${word.id}`
  );

  return {
    id: `${pack.id}-${idPrefix}-${word.id}`,
    type: "fill_blank",
    lexemeIds: [word.id],
    promptAz: "Cümləni uyğun ifadə ilə tamamlayın:",
    translationAz: word.exampleAz,
    sentenceBefore,
    sentenceAfter,
    audioText: word.exampleEn,
    options,
    correctAnswer: word.clozeBlankEn,
    explanationAz: `«${word.en}» = ${word.az}. Birləşmə: «${word.collocationEn}» (${word.collocationAz}).`,
  };
}

function buildTypeAnswerExercise(
  pack: VocabPack,
  word: PackWord,
  idPrefix = "ta"
): TypeAnswerExercise {
  return {
    id: `${pack.id}-${idPrefix}-${word.id}`,
    type: "type_answer",
    direction: "az_to_en",
    lexemeIds: [word.id],
    prompt: word.az,
    contextHintAz: `Birləşmə ipucu: «${word.collocationAz}»`,
    audioText: word.en,
    correctAnswer: word.en,
    ...(word.acceptedEn && word.acceptedEn.length > 0
      ? { acceptedAnswers: word.acceptedEn }
      : {}),
    explanationAz: `${word.ipa} • ${word.phoneticHintAz} • Nümunə: «${word.exampleEn}»`,
  };
}

function buildMatchPairsExercise(
  pack: VocabPack,
  words: PackWord[],
  seed: string
): MatchPairsExercise {
  const fiveWords = words.slice(0, 5);
  return {
    id: `${pack.id}-mp-${deterministicShuffle(
      fiveWords.map((w) => w.id),
      seed
    )
      .slice(0, 2)
      .join("-")}`,
    type: "match_pairs",
    lexemeIds: fiveWords.map((w) => w.id),
    promptAz: "Sözləri Azərbaycan mənaları ilə uyğunlaşdırın:",
    pairs: fiveWords.map((w, idx) => ({
      id: `${pack.id}-pair-${idx}-${w.id}`,
      az: w.az,
      en: w.en,
      audioText: w.en,
      lexemeId: w.id,
    })),
    explanationAz: `«${pack.titleAz}» paketindən 5 ifadəni düzgün cütləşdirdiniz!`,
  };
}

export type PackSessionMode = "smart" | "learn_new" | "weak" | "mixed";

export interface PackSessionOptions {
  srs?: Record<string, LexemeSrsState>;
  mode?: PackSessionMode;
  targetWordIds?: string[];
  sessionSize?: number;
  seed?: string;
  now?: Date;
}

export function buildPackSessionExercises(
  pack: VocabPack,
  options: PackSessionOptions = {}
): Exercise[] {
  const {
    srs = {},
    mode = "smart",
    targetWordIds,
    sessionSize = 5,
    seed = `${pack.id}-${mode}`,
    now = new Date(),
  } = options;

  const wordMap = new Map(pack.words.map((w) => [w.id, w]));
  let selectedWords: PackWord[] = [];

  if (targetWordIds && targetWordIds.length > 0) {
    selectedWords = targetWordIds
      .map((id) => wordMap.get(id))
      .filter((w): w is PackWord => Boolean(w));
  } else if (mode === "weak") {
    selectedWords = pack.words
      .filter((w) => getLexemeMasteryTier(srs[w.id], now) === "weak")
      .slice(0, sessionSize);
  } else if (mode === "learn_new") {
    const newWords = pack.words.filter(
      (w) => getLexemeMasteryTier(srs[w.id], now) === "new"
    );
    const learningWords = pack.words.filter(
      (w) => getLexemeMasteryTier(srs[w.id], now) === "learning"
    );
    selectedWords = [...newWords, ...learningWords].slice(0, sessionSize);
  } else if (mode === "mixed") {
    selectedWords = deterministicShuffle(pack.words, `${seed}-mixed`).slice(
      0,
      sessionSize
    );
  } else {
    const weak = pack.words.filter(
      (w) => getLexemeMasteryTier(srs[w.id], now) === "weak"
    );
    const fresh = pack.words.filter(
      (w) => getLexemeMasteryTier(srs[w.id], now) === "new"
    );
    const learning = pack.words.filter(
      (w) => getLexemeMasteryTier(srs[w.id], now) === "learning"
    );
    const strong = pack.words.filter(
      (w) => getLexemeMasteryTier(srs[w.id], now) === "strong"
    );
    selectedWords = [
      ...weak.slice(0, Math.min(3, sessionSize)),
      ...fresh,
      ...learning,
      ...weak.slice(3),
      ...strong,
    ].slice(0, sessionSize);
  }

  if (selectedWords.length === 0) return [];

  const maxTotal = 12;

  const intros: Exercise[] = [];
  for (const word of selectedWords) {
    const tier = getLexemeMasteryTier(srs[word.id], now);
    if (tier === "new" || mode === "learn_new" || selectedWords.length < 3) {
      intros.push(buildIntroExercise(pack, word, seed));
    }
  }

  const matches: Exercise[] =
    selectedWords.length >= 5
      ? [buildMatchPairsExercise(pack, selectedWords, seed)]
      : [];

  const fillBlanks: Exercise[] = selectedWords.map((word) =>
    buildFillBlankExercise(pack, word, seed)
  );

  const recallCandidates = [
    ...selectedWords.filter((w) => {
      const tier = getLexemeMasteryTier(srs[w.id], now);
      return tier === "weak" || tier === "learning";
    }),
    ...selectedWords
      .filter((w) => {
        const tier = getLexemeMasteryTier(srs[w.id], now);
        return tier !== "weak" && tier !== "learning";
      })
      .slice(-3)
      .reverse(),
  ];
  const typeAnswers: Exercise[] = recallCandidates
    .slice(0, Math.min(3, selectedWords.length))
    .map((word) => buildTypeAnswerExercise(pack, word));

  // Keep intro -> match -> fill_blank -> type_answer order within the 12-exercise cap.
  const fixedRecall = [...matches, ...typeAnswers];
  const remainingBudget = Math.max(0, maxTotal - fixedRecall.length);

  let selectedIntros = intros;
  let selectedFillBlanks = fillBlanks;
  if (selectedIntros.length + selectedFillBlanks.length > remainingBudget) {
    const introCap = Math.min(
      selectedIntros.length,
      Math.max(1, Math.floor(remainingBudget / 2))
    );
    selectedIntros = selectedIntros.slice(0, introCap);
    selectedFillBlanks = selectedFillBlanks.slice(
      0,
      Math.max(0, remainingBudget - selectedIntros.length)
    );
  }

  return [
    ...selectedIntros,
    ...matches,
    ...selectedFillBlanks,
    ...typeAnswers,
  ].slice(0, maxTotal);
}

function buildPackWordSrsBucket(
  packId: string,
  wordId: string,
  packWordLookup: Map<string, { pack: VocabPack; word: PackWord }>
): Exercise[] {
  const entry = packWordLookup.get(wordId);
  if (!entry) return [];
  const { pack, word } = entry;
  const seed = `srs-${packId}-${wordId}`;
  return [
    buildTypeAnswerExercise(pack, word, "srs-ta"),
    buildFillBlankExercise(pack, word, seed, "srs-fb"),
  ];
}

function buildPackWordLookup(
  loadedPacks: VocabPack[]
): Map<string, { pack: VocabPack; word: PackWord }> {
  const lookup = new Map<string, { pack: VocabPack; word: PackWord }>();
  for (const pack of loadedPacks) {
    for (const word of pack.words) {
      lookup.set(word.id, { pack, word });
    }
  }
  return lookup;
}

export function buildPackSrsPracticeExercises(
  weakPackIds: string[],
  loadedPacks: VocabPack[],
  maxCount = 8
): Exercise[] {
  if (weakPackIds.length === 0 || loadedPacks.length === 0) return [];
  const lookup = buildPackWordLookup(loadedPacks);
  const buckets = new Map<string, Exercise[]>();

  for (const id of weakPackIds) {
    const packId = PACK_ID_BY_LEXEME_ID[id];
    if (!packId) continue;
    buckets.set(id, buildPackWordSrsBucket(packId, id, lookup));
  }

  const selected: Exercise[] = [];
  const seenIds = new Set<string>();
  let addedInPass = true;

  while (selected.length < maxCount && addedInPass) {
    addedInPass = false;
    for (const id of weakPackIds) {
      if (selected.length >= maxCount) break;
      const list = buckets.get(id);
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

export function buildCombinedSrsExercises(params: {
  weakIds: string[];
  loadedPacks: VocabPack[];
  completedLessons: string[];
  unlockedUnit: number;
  maxCount?: number;
}): Exercise[] {
  const {
    weakIds,
    loadedPacks,
    completedLessons,
    unlockedUnit,
    maxCount = 8,
  } = params;

  if (weakIds.length === 0) return [];

  const lookup = buildPackWordLookup(loadedPacks);
  const buckets = new Map<string, Exercise[]>();

  for (const id of weakIds) {
    if (isPackLexemeId(id)) {
      const packId = PACK_ID_BY_LEXEME_ID[id];
      buckets.set(
        id,
        packId ? buildPackWordSrsBucket(packId, id, lookup) : []
      );
    } else {
      buckets.set(
        id,
        buildSrsPracticeExercises([id], {
          completedLessons,
          unlockedUnit,
          maxCount,
        })
      );
    }
  }

  const selected: Exercise[] = [];
  const seenIds = new Set<string>();
  let addedInPass = true;

  while (selected.length < maxCount && addedInPass) {
    addedInPass = false;
    for (const id of weakIds) {
      if (selected.length >= maxCount) break;
      const list = buckets.get(id);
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
