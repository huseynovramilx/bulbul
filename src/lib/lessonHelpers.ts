import type { MatchPairsExercise } from "./schema";
import { LEXEME_MAP } from "./curriculum";

/**
 * Formats an on-screen helper chip (Azerbaijani letter or English contraction)
 * for insertion into the answer input at [selectionStart, selectionEnd].
 * Fixes Bug #9: capitalizes ONLY the first character at index 0 so `I'm` stays `I'm`
 * and `don't` becomes `Don't` (never `I'M` or `DON'T`).
 */
export function formatHelperTokenForInput(params: {
  rawToken: string;
  mode: "az_char" | "en_chip";
  currentValue: string;
  selectionStart: number;
  selectionEnd: number;
}): { nextValue: string; nextCursorPos: number } {
  const { rawToken, mode, currentValue, selectionStart, selectionEnd } = params;
  const isAtEmptyStart = selectionStart === 0 && currentValue.length === 0;

  let inserted = rawToken;
  if (mode === "az_char") {
    inserted = isAtEmptyStart
      ? rawToken[0].toLocaleUpperCase("az") + rawToken.slice(1)
      : rawToken;
  } else if (rawToken !== "'") {
    if (isAtEmptyStart) {
      inserted = rawToken[0].toUpperCase() + rawToken.slice(1);
    } else {
      const before = currentValue.slice(0, selectionStart);
      const needsSpace = selectionStart > 0 && !/\s$/.test(before);
      inserted = `${needsSpace ? " " : ""}${rawToken}`;
    }
  }

  const nextValue =
    currentValue.slice(0, selectionStart) +
    inserted +
    currentValue.slice(selectionEnd);

  return {
    nextValue,
    nextCursorPos: selectionStart + inserted.length,
  };
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsWholePhrase(haystack: string, needle: string): boolean {
  if (!needle) return false;
  const pattern = new RegExp(
    `(?:^|[\\s,.:;?!()«»"])${escapeRegex(needle)}(?:$|[\\s,.:;?!()«»"])`,
    "i"
  );
  return pattern.test(haystack);
}

/**
 * Maps mismatched pair IDs in a `match_pairs` exercise back to their corresponding
 * curriculum lexeme IDs so failed pairs are marked weak in SM-2 SRS (Bug #8).
 */
export function resolveLexemeIdsForPairs(
  ex: MatchPairsExercise,
  pairIds: Set<string>
): string[] {
  const matchedLexemes = new Set<string>();

  ex.pairs.forEach((pair, idx) => {
    if (!pairIds.has(pair.id)) return;

    // 1. Prefer explicit per-pair lexemeId when defined in curriculum JSON
    if (pair.lexemeId && LEXEME_MAP[pair.lexemeId]) {
      matchedLexemes.add(pair.lexemeId);
      return;
    }

    const cleanPairEn = pair.en.toLowerCase().replace(/[?!.,]/g, "").trim();
    const cleanPairAz = pair.az.toLocaleLowerCase("az").trim();

    // 2. Exact English match first
    const exactMatch = ex.lexemeIds.find((lid) => {
      const lex = LEXEME_MAP[lid];
      return lex && cleanPairEn === lex.en.toLowerCase().trim();
    });
    if (exactMatch) {
      matchedLexemes.add(exactMatch);
      return;
    }

    // 3. Longest whole-word/phrase boundary match (prevents "do" matching "does"/"don't" or "a" matching "apple")
    const boundaryMatches = ex.lexemeIds
      .map((lid) => ({ lid, lex: LEXEME_MAP[lid] }))
      .filter(
        (item): item is { lid: string; lex: NonNullable<typeof item.lex> } =>
          Boolean(item.lex)
      )
      .filter(({ lex }) => {
        const lexEn = lex.en.toLowerCase().trim();
        const lexAz = lex.az.toLocaleLowerCase("az").trim();
        return (
          containsWholePhrase(cleanPairEn, lexEn) ||
          cleanPairAz === lexAz
        );
      })
      .sort((a, b) => b.lex.en.length - a.lex.en.length);

    if (boundaryMatches.length > 0) {
      matchedLexemes.add(boundaryMatches[0].lid);
    } else if (ex.lexemeIds[idx]) {
      matchedLexemes.add(ex.lexemeIds[idx]);
    }
  });

  return matchedLexemes.size > 0 ? Array.from(matchedLexemes) : ex.lexemeIds;
}
