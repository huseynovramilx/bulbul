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
    const cleanPairEn = pair.en.toLowerCase().trim();
    const directMatch = ex.lexemeIds.find((lid) => {
      const lex = LEXEME_MAP[lid];
      if (!lex) return false;
      const lexEn = lex.en.toLowerCase().trim();
      return (
        cleanPairEn === lexEn ||
        cleanPairEn.includes(lexEn) ||
        pair.az.toLocaleLowerCase("az").includes(lex.az.toLocaleLowerCase("az"))
      );
    });

    if (directMatch) {
      matchedLexemes.add(directMatch);
    } else if (ex.lexemeIds[idx]) {
      matchedLexemes.add(ex.lexemeIds[idx]);
    }
  });

  return matchedLexemes.size > 0 ? Array.from(matchedLexemes) : ex.lexemeIds;
}
