export type TargetLanguage = "en" | "az";

export interface GradeOptions {
  targetLanguage: TargetLanguage;
  acceptedAnswers?: string[];
}

export interface GradeResult {
  isCorrect: boolean;
  isExact: boolean;
  diacriticReminder: boolean;
  missedDiacritics: string[];
  diacriticMessageAz?: string;
  hasTypo: boolean;
  matchedAnswer: string;
  normalizedUser: string;
}

/**
 * Core English grammar tokens that must NEVER pass via fuzzy typo tolerance.
 */
export const STRICT_GRAMMAR_TOKENS = new Set([
  "a",
  "an",
  "the",
  "am",
  "is",
  "are",
  "was",
  "were",
  "he",
  "she",
  "it",
  "we",
  "they",
  "him",
  "us",
  "them",
  "its",
  "do",
  "does",
  "did",
  "have",
  "has",
  "had",
  "can",
  "cannot",
  "in",
  "on",
  "at",
  "to",
  "from",
  "with",
  "for",
  "near",
  "not",
  "my",
  "your",
  "his",
  "her",
  "our",
  "their",
  "this",
  "that",
  "these",
  "those",
  "there",
  "here",
  "some",
  "any",
  "who",
  "what",
  "where",
  "when",
  "why",
  "how",
  "will",
  "would",
  "should",
  "must",
  "could",
  "been",
  "gone",
  "done",
  "seen",
  "than",
  "more",
  "most",
  "much",
  "many",
  "few",
  "little",
  "too",
  "enough",
  "ever",
  "never",
  "yet",
  "just",
  "since",
  "ago",
  "if",
  "while",
  "which",
  "might",
  "may",
  "ought",
  "unless",
  "whether",
  "whose",
  "whom",
  "used",
  "being",
  "myself",
  "yourself",
  "himself",
  "herself",
  "itself",
  "ourselves",
  "themselves",
  "despite",
  "although",
  "until",
  "before",
  "after",
  "by",
  "off",
  "out",
  "up",
  "down",
  "such",
  "both",
  "either",
  "neither",
  "each",
  "whereby",
  "whereas",
  "provided",
  "providing",
  "otherwise",
  "rarely",
  "seldom",
  "hardly",
  "having",
  "nor",
]);

const ENGLISH_CONTRACTION_MAP: Array<[RegExp, string]> = [
  [/\bi'm\b/g, "i am"],
  [/\byou're\b/g, "you are"],
  [/\bhe's\b/g, "he is"],
  [/\bshe's\b/g, "she is"],
  [/\bit's\b/g, "it is"],
  [/\bwe're\b/g, "we are"],
  [/\bthey're\b/g, "they are"],
  [/\bthat's\b/g, "that is"],
  [/\bthere's\b/g, "there is"],
  [/\bthere're\b/g, "there are"],
  [/\bwhat's\b/g, "what is"],
  [/\bwhere's\b/g, "where is"],
  [/\bwho's\b/g, "who is"],
  [/\bhow's\b/g, "how is"],
  [/\bwhen's\b/g, "when is"],
  [/\blet's\b/g, "let us"],
  [/\bi've\b/g, "i have"],
  [/\byou've\b/g, "you have"],
  [/\bwe've\b/g, "we have"],
  [/\bthey've\b/g, "they have"],
  [/\bshould've\b/g, "should have"],
  [/\bcould've\b/g, "could have"],
  [/\bwould've\b/g, "would have"],
  [/\bmust've\b/g, "must have"],
  [/\bmight've\b/g, "might have"],
  [/\bmay've\b/g, "may have"],
  [/\bi'll\b/g, "i will"],
  [/\byou'll\b/g, "you will"],
  [/\bhe'll\b/g, "he will"],
  [/\bshe'll\b/g, "she will"],
  [/\bit'll\b/g, "it will"],
  [/\bwe'll\b/g, "we will"],
  [/\bthey'll\b/g, "they will"],
  [/\bthat'll\b/g, "that will"],
  [/\bthere'll\b/g, "there will"],
  [/\bi'd\b/g, "i would"],
  [/\byou'd\b/g, "you would"],
  [/\bhe'd\b/g, "he would"],
  [/\bshe'd\b/g, "she would"],
  [/\bit'd\b/g, "it would"],
  [/\bwe'd\b/g, "we would"],
  [/\bthey'd\b/g, "they would"],
  [/\bthat'd\b/g, "that would"],
  [/\bthere'd\b/g, "there would"],
  [/\bwho'd\b/g, "who would"],
  [/\bdon't\b/g, "do not"],
  [/\bdoesn't\b/g, "does not"],
  [/\bdidn't\b/g, "did not"],
  [/\bhaven't\b/g, "have not"],
  [/\bhasn't\b/g, "has not"],
  [/\bhadn't\b/g, "had not"],
  [/\bisn't\b/g, "is not"],
  [/\baren't\b/g, "are not"],
  [/\bwasn't\b/g, "was not"],
  [/\bweren't\b/g, "were not"],
  [/\bshouldn't\b/g, "should not"],
  [/\bmustn't\b/g, "must not"],
  [/\bcouldn't\b/g, "could not"],
  [/\bwouldn't\b/g, "would not"],
  [/\bneedn't\b/g, "need not"],
  [/\bcan't\b/g, "cannot"],
  [/\bcannot\b/g, "can not"],
  [/\bwon't\b/g, "will not"],
];

/**
 * Normalizes punctuation, curly apostrophes, case, and whitespace.
 * For English, expands contractions so `she's` <-> `she is`, `don't` <-> `do not`, etc.
 */
export function normalizeText(input: string, lang: TargetLanguage): string {
  const unifiedQuotes = input
    .replace(/[\u2018\u2019\u02BC`´]/g, "'")
    .replace(/[\u201C\u201D«»"]/g, " ");

  let lowered =
    lang === "az"
      ? unifiedQuotes.toLocaleLowerCase("az")
      : unifiedQuotes.toLowerCase();

  if (lang === "en") {
    lowered = lowered.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    lowered = lowered.replace(/\be-mail(s?)\b/g, "email$1");
    for (const [pattern, replacement] of ENGLISH_CONTRACTION_MAP) {
      lowered = lowered.replace(pattern, replacement);
    }
  }

  // Strip punctuation (preserve letters, numbers, spaces, and Azerbaijani letters)
  const stripped = lowered
    .replace(/[.,!?;:()[\]{}/\\—–\-…]/g, " ")
    .replace(/'/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return stripped;
}

/**
 * Computes standard Levenshtein edit distance between two strings.
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  if (Math.abs(a.length - b.length) > 2) {
    // Fast-path still computes exact if needed, but let's compute full DP cleanly:
  }

  const dp: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);

  for (let i = 1; i <= a.length; i++) {
    let prevDiag = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(
        dp[j] + 1, // deletion
        dp[j - 1] + 1, // insertion
        prevDiag + cost // substitution
      );
      prevDiag = temp;
    }
  }

  return dp[b.length];
}

const AZ_TRANSLITERATION_RULES: Record<string, string[]> = {
  ə: ["e"],
  ş: ["sh", "s"],
  ç: ["ch", "c"],
  ğ: ["gh", "g"],
  ı: ["i"],
  i: ["ı"],
  ö: ["o"],
  ü: ["u"],
};

/**
 * Matches a single user word against an expected Azerbaijani word allowing ASCII
 * keyboard substitutions (e->ə, sh->ş, ch->ç, gh/g->ğ, i->ı, o->ö, u->ü).
 * Returns { matched, missedDiacritics } preferring the match with fewest missed diacritics.
 */
export function matchAzerbaijaniToken(
  userWord: string,
  expectedWord: string
): { matched: boolean; missedDiacritics: string[] } {
  if (userWord === expectedWord) {
    return { matched: true, missedDiacritics: [] };
  }

  const memo = new Map<string, string[] | null>();

  function dfs(uIdx: number, eIdx: number): string[] | null {
    if (eIdx === expectedWord.length) {
      return uIdx === userWord.length ? [] : null;
    }
    if (uIdx >= userWord.length) {
      return null;
    }

    const key = `${uIdx}:${eIdx}`;
    if (memo.has(key)) {
      return memo.get(key)!;
    }

    const expChar = expectedWord[eIdx];
    let best: string[] | null = null;

    // 1. Exact character match
    if (userWord[uIdx] === expChar) {
      const sub = dfs(uIdx + 1, eIdx + 1);
      if (sub !== null) {
        best = sub;
      }
    }

    // 2. ASCII transliteration alternatives for Azerbaijani diacritics
    const asciiAlts = AZ_TRANSLITERATION_RULES[expChar];
    if (asciiAlts) {
      for (const alt of asciiAlts) {
        if (userWord.startsWith(alt, uIdx)) {
          const sub = dfs(uIdx + alt.length, eIdx + 1);
          if (sub !== null) {
            const candidate = [expChar, ...sub];
            if (best === null || candidate.length < best.length) {
              best = candidate;
            }
          }
        }
      }
    }

    memo.set(key, best);
    return best;
  }

  const result = dfs(0, 0);
  if (result === null) {
    return { matched: false, missedDiacritics: [] };
  }

  // Deduplicate while preserving canonical order
  const uniqueMissed = Array.from(new Set(result));
  return { matched: true, missedDiacritics: uniqueMissed };
}

function canAcceptTypo(userToken: string, expectedToken: string, lang: TargetLanguage): boolean {
  // Typo tolerance ONLY applies to non-grammar words strictly longer than 4 characters
  if (expectedToken.length <= 4) {
    return false;
  }
  if (lang === "en" && STRICT_GRAMMAR_TOKENS.has(expectedToken)) {
    return false;
  }
  // Prevent turning a grammar word from user input into something else if lengths are tiny
  if (lang === "en" && STRICT_GRAMMAR_TOKENS.has(userToken)) {
    return false;
  }
  return levenshteinDistance(userToken, expectedToken) <= 1;
}

const AMBIGUOUS_EN_CONTRACTION_RE =
  /\b(?:(he|she|it|that|there|what|who)'s|(i|you|he|she|it|we|they|who|that|there)'d)\b/g;

/**
 * Expands ambiguous English contractions into all valid normalized interpretations (capped at 8):
 * - 's -> "is" (primary) OR "has"
 * - 'd -> "would" (primary) OR "had"
 */
export function expandEnglishContractionVariants(rawInput: string): string[] {
  const primary = normalizeText(rawInput, "en");
  const unified = rawInput
    .replace(/[\u2018\u2019\u02BC`´]/g, "'")
    .replace(/[\u201C\u201D«»"]/g, " ")
    .toLowerCase();

  const matches = Array.from(unified.matchAll(AMBIGUOUS_EN_CONTRACTION_RE));
  if (matches.length === 0) {
    return [primary];
  }

  const segments: Array<{ text: string; alt?: string }> = [];
  let cursor = 0;
  for (const m of matches) {
    const idx = m.index ?? 0;
    if (idx > cursor) {
      segments.push({ text: unified.slice(cursor, idx) });
    }
    const sPron = m[1];
    const dPron = m[2];
    segments.push({
      text: sPron ? `${sPron} is` : `${dPron} would`,
      alt: sPron ? `${sPron} has` : `${dPron} had`,
    });
    cursor = idx + m[0].length;
  }
  if (cursor < unified.length) {
    segments.push({ text: unified.slice(cursor) });
  }

  let forms = [""];
  for (const seg of segments) {
    if (!seg.alt) {
      forms = forms.map((f) => f + seg.text);
    } else {
      const expanded: string[] = [];
      for (const f of forms) {
        expanded.push(f + seg.text);
        if (expanded.length < 8) {
          expanded.push(f + seg.alt);
        }
        if (expanded.length >= 8) break;
      }
      forms = expanded;
    }
  }

  const uniqueNorms: string[] = [primary];
  for (const form of forms) {
    const norm = normalizeText(form, "en");
    if (!uniqueNorms.includes(norm)) {
      uniqueNorms.push(norm);
    }
    if (uniqueNorms.length >= 8) break;
  }
  return uniqueNorms;
}

function evaluateNormalizedCandidate(
  normUser: string,
  normExpected: string,
  rawExpected: string,
  lang: TargetLanguage
): GradeResult | null {
  if (!normUser) {
    return null;
  }

  // 1. Exact normalized match (includes contraction equivalence in English)
  if (normUser === normExpected) {
    return {
      isCorrect: true,
      isExact: true,
      diacriticReminder: false,
      missedDiacritics: [],
      hasTypo: false,
      matchedAnswer: rawExpected,
      normalizedUser: normUser,
    };
  }

  const userTokens = normUser.split(" ").filter(Boolean);
  const expectedTokens = normExpected.split(" ").filter(Boolean);

  if (userTokens.length !== expectedTokens.length) {
    return null;
  }

  // 2. Token-by-token evaluation (Azerbaijani ASCII diacritics + >4 char typo tolerance)
  const allMissedDiacritics: string[] = [];
  let typoCount = 0;

  for (let i = 0; i < expectedTokens.length; i++) {
    const uTok = userTokens[i];
    const eTok = expectedTokens[i];

    if (uTok === eTok) {
      continue;
    }

    if (lang === "az") {
      const azMatch = matchAzerbaijaniToken(uTok, eTok);
      if (azMatch.matched) {
        for (const ch of azMatch.missedDiacritics) {
          if (!allMissedDiacritics.includes(ch)) {
            allMissedDiacritics.push(ch);
          }
        }
        continue;
      }
    }

    if (canAcceptTypo(uTok, eTok, lang)) {
      typoCount += 1;
      // Allow at most 1 typo across a short phrase, or max 2 on long sentences
      const maxAllowedTypos = expectedTokens.length >= 6 ? 2 : 1;
      if (typoCount <= maxAllowedTypos) {
        continue;
      }
    }

    return null;
  }

  const diacriticReminder = allMissedDiacritics.length > 0;
  const diacriticMessageAz = diacriticReminder
    ? `Əla! Hərflərə diqqət yetir: ${allMissedDiacritics.join(", ")}`
    : undefined;

  return {
    isCorrect: true,
    isExact: !diacriticReminder && typoCount === 0,
    diacriticReminder,
    missedDiacritics: allMissedDiacritics,
    diacriticMessageAz,
    hasTypo: typoCount > 0,
    matchedAnswer: rawExpected,
    normalizedUser: normUser,
  };
}

/**
 * Smart Answer Grader for Bülbül (az <-> en).
 * - Strips punctuation & extra whitespace, normalizes case
 * - Treats English contractions as equivalent (she's <-> she is/has, i'd <-> i would/had, don't <-> do not, etc.)
 * - Accepts Azerbaijani ASCII keyboard transliterations (e->ə, sh->ş, ch->ç, gh/g->ğ, i->ı, o->ö, u->ü) with diacriticReminder
 * - Allows Levenshtein <= 1 typo tolerance on non-grammar words (>4 chars) while enforcing strict matching on core grammar tokens
 */
export function gradeAnswer(
  userInput: string,
  primaryExpected: string,
  options: GradeOptions
): GradeResult {
  const { targetLanguage, acceptedAnswers = [] } = options;
  const normUser = normalizeText(userInput, targetLanguage);
  const userVariants =
    targetLanguage === "en"
      ? expandEnglishContractionVariants(userInput)
      : [normUser];
  const candidates = [primaryExpected, ...acceptedAnswers];

  let bestFallback: GradeResult | null = null;

  for (const candidate of candidates) {
    const candidateVariants =
      targetLanguage === "en"
        ? expandEnglishContractionVariants(candidate)
        : [normalizeText(candidate, targetLanguage)];

    for (const uVar of userVariants) {
      for (const eVar of candidateVariants) {
        const res = evaluateNormalizedCandidate(
          uVar,
          eVar,
          candidate,
          targetLanguage
        );
        if (res) {
          // Immediately return if completely exact without diacritic reminder or typo
          if (res.isExact) {
            return res;
          }
          if (
            !bestFallback ||
            (!res.hasTypo && bestFallback.hasTypo) ||
            res.missedDiacritics.length < bestFallback.missedDiacritics.length
          ) {
            bestFallback = res;
          }
        }
      }
    }
  }

  if (bestFallback) {
    return bestFallback;
  }

  return {
    isCorrect: false,
    isExact: false,
    diacriticReminder: false,
    missedDiacritics: [],
    hasTypo: false,
    matchedAnswer: primaryExpected,
    normalizedUser: normUser,
  };
}
