import { describe, expect, it } from "vitest";
import {
  formatHelperTokenForInput,
  formatTileForBank,
  formatTileForTray,
  resolveLexemeIdsForPairs,
} from "./lessonHelpers";
import { getLessonById } from "./curriculum";
import type { MatchPairsExercise } from "./schema";

describe("Lesson Helpers: Chip Casing & Match-Pairs SRS Mapping", () => {
  it("normalizes word-bank tiles in the bank and capitalizes tray index 0 (en & az)", () => {
    // English bank normalization preserves I / contractions / proper nouns and lowercases starters
    expect(formatTileForBank("The", "en")).toBe("the");
    expect(formatTileForBank("She", "en")).toBe("she");
    expect(formatTileForBank("I", "en")).toBe("I");
    expect(formatTileForBank("I'm", "en")).toBe("I'm");
    expect(formatTileForBank("Baku", "en")).toBe("Baku");
    expect(formatTileForBank("Monday", "en")).toBe("Monday");
    expect(formatTileForBank("Murad", "en")).toBe("Murad");

    // Tray capitalizes position 0 and keeps subsequent positions bank-formatted
    expect(formatTileForTray("the", 0, "en")).toBe("The");
    expect(formatTileForTray("the", 2, "en")).toBe("the");
    expect(formatTileForTray("Baku", 3, "en")).toBe("Baku");

    // Azerbaijani bank normalization handles dotted İ -> i and preserves Bakı/London/Azərbaycan country stems
    expect(formatTileForBank("İki", "az")).toBe("iki");
    expect(formatTileForBank("Bəli", "az")).toBe("bəli");
    expect(formatTileForBank("O", "az")).toBe("o");
    expect(formatTileForBank("Bakıdanam", "az")).toBe("Bakıdanam");
    expect(formatTileForBank("Londondandır", "az")).toBe("Londondandır");
    expect(formatTileForBank("Azerbaijan", "en")).toBe("Azerbaijan");
    expect(formatTileForBank("Azərbaycandanam", "az")).toBe("Azərbaycandanam");
    expect(formatTileForBank("Azərbaycanca", "az")).toBe("azərbaycanca");

    expect(formatTileForTray("iki", 0, "az")).toBe("İki");
    expect(formatTileForTray("iki", 1, "az")).toBe("iki");
  });

  it("inserts I'm, don't, and doesn't with proper casing instead of I'M / DON'T (Bug #9)", () => {
    const imStart = formatHelperTokenForInput({
      rawToken: "I'm",
      mode: "en_chip",
      currentValue: "",
      selectionStart: 0,
      selectionEnd: 0,
    });
    expect(imStart.nextValue).toBe("I'm");

    const dontStart = formatHelperTokenForInput({
      rawToken: "don't",
      mode: "en_chip",
      currentValue: "",
      selectionStart: 0,
      selectionEnd: 0,
    });
    expect(dontStart.nextValue).toBe("Don't");

    const dontMid = formatHelperTokenForInput({
      rawToken: "don't",
      mode: "en_chip",
      currentValue: "I",
      selectionStart: 1,
      selectionEnd: 1,
    });
    expect(dontMid.nextValue).toBe("I don't");

    const azSchwaStart = formatHelperTokenForInput({
      rawToken: "ə",
      mode: "az_char",
      currentValue: "",
      selectionStart: 0,
      selectionEnd: 0,
    });
    expect(azSchwaStart.nextValue).toBe("Ə");
  });

  it("maps mismatched pairs in match_pairs to their exact lexemeIds (Bug #8)", () => {
    const lesson1 = getLessonById("1-1")!;
    const matchEx = lesson1.exercises.find(
      (e) => e.type === "match_pairs"
    ) as MatchPairsExercise;

    // Pair p1 = salam/hello, p4 = bəli/yes
    const failed = resolveLexemeIdsForPairs(matchEx, new Set(["p1", "p4"]));
    expect(failed).toEqual(["lex_hello", "lex_yes"]);
  });

  it("maps u2-l4-e08 pairs cleanly without lex_do falsely matching don't/does/doesn't", () => {
    const lesson24 = getLessonById("2-4")!;
    const matchEx = lesson24.exercises.find(
      (e) => e.type === "match_pairs"
    ) as MatchPairsExercise;

    // p1 = I don't want (lex_dont), p2 = she doesn't want (lex_doesnt), p4 = does he want? (lex_does)
    expect(resolveLexemeIdsForPairs(matchEx, new Set(["p1"]))).toEqual([
      "lex_dont",
    ]);
    expect(resolveLexemeIdsForPairs(matchEx, new Set(["p2"]))).toEqual([
      "lex_doesnt",
    ]);
    expect(resolveLexemeIdsForPairs(matchEx, new Set(["p4"]))).toEqual([
      "lex_does",
    ]);
  });

  it("preserves explicit vlex_* pack lexemeIds in match_pairs SRS resolution", () => {
    const packMatchEx: MatchPairsExercise = {
      id: "pack-mp-test",
      type: "match_pairs",
      lexemeIds: [
        "vlex_home_kitchen",
        "vlex_home_bedroom",
        "vlex_home_fridge",
        "vlex_home_oven",
        "vlex_home_kettle",
      ],
      promptAz: "Uyğunlaşdırın:",
      explanationAz: "Paket yoxlama testi",
      pairs: [
        { id: "p0", az: "mətbəx", en: "kitchen", lexemeId: "vlex_home_kitchen" },
        { id: "p1", az: "yataq otağı", en: "bedroom", lexemeId: "vlex_home_bedroom" },
        { id: "p2", az: "soyuducu", en: "fridge", lexemeId: "vlex_home_fridge" },
        { id: "p3", az: "soba", en: "oven", lexemeId: "vlex_home_oven" },
        { id: "p4", az: "çaydan", en: "kettle", lexemeId: "vlex_home_kettle" },
      ],
    };

    expect(resolveLexemeIdsForPairs(packMatchEx, new Set(["p0", "p4"]))).toEqual(
      ["vlex_home_kitchen", "vlex_home_kettle"]
    );
  });
});
