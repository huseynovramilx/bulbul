import { describe, expect, it } from "vitest";
import {
  expandEnglishContractionVariants,
  gradeAnswer,
  levenshteinDistance,
  matchAzerbaijaniToken,
} from "./grader";

describe("Smart Answer Grader (grader.ts)", () => {
  describe("Punctuation, casing, and whitespace normalization", () => {
    it("strips extra punctuation and normalizes case in English", () => {
      const res = gradeAnswer("  hello,   WORLD!!  ", "Hello world.", {
        targetLanguage: "en",
      });
      expect(res.isCorrect).toBe(true);
      expect(res.isExact).toBe(true);
      expect(res.diacriticReminder).toBe(false);
    });

    it("handles Azerbaijani locale casing (İ -> i, Ə -> ə)", () => {
      const res = gradeAnswer("MƏN İNGİLİSCƏ DANIŞIRAM!", "Mən ingiliscə danışıram.", {
        targetLanguage: "az",
      });
      expect(res.isCorrect).toBe(true);
      expect(res.isExact).toBe(true);
      expect(res.diacriticReminder).toBe(false);
    });
  });

  describe("English contraction equivalence", () => {
    it("treats she's and she is as equivalent in both directions", () => {
      expect(
        gradeAnswer("She's a doctor", "She is a doctor.", { targetLanguage: "en" }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("She is a doctor", "She's a doctor.", { targetLanguage: "en" }).isCorrect
      ).toBe(true);
    });

    it("treats i'm and i am as equivalent", () => {
      expect(
        gradeAnswer("I'm from Baku", "I am from Baku", { targetLanguage: "en" }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("I am from Baku", "I'm from Baku", { targetLanguage: "en" }).isCorrect
      ).toBe(true);
    });

    it("treats don't <-> do not and doesn't <-> does not as equivalent", () => {
      expect(
        gradeAnswer("I don't drink coffee", "I do not drink coffee.", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("He does not want tea", "He doesn't want tea.", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
    });

    it("normalizes curly mobile apostrophes in contractions", () => {
      const res = gradeAnswer("She’s a teacher", "She is a teacher", {
        targetLanguage: "en",
      });
      expect(res.isCorrect).toBe(true);
    });

    it("folds English Latin diacritics (café <-> cafe) and hyphenated e-mail(s) without affecting Azerbaijani", () => {
      const cafe = gradeAnswer("This is the worst café in the city", "This is the worst cafe in the city", {
        targetLanguage: "en",
      });
      expect(cafe.isCorrect).toBe(true);
      expect(cafe.isExact).toBe(true);

      const email = gradeAnswer("She wrote two e-mails today", "She wrote two emails today", {
        targetLanguage: "en",
      });
      expect(email.isCorrect).toBe(true);
      expect(email.isExact).toBe(true);

      const singleEmail = gradeAnswer("Check my e-mail", "Check my email", {
        targetLanguage: "en",
      });
      expect(singleEmail.isCorrect).toBe(true);
      expect(singleEmail.isExact).toBe(true);

      // Azerbaijani diacritics must still trigger diacriticReminder (never folded away)
      const azRes = gradeAnswer("men cay icirem", "Mən çay içirəm", {
        targetLanguage: "az",
      });
      expect(azRes.isCorrect).toBe(true);
      expect(azRes.diacriticReminder).toBe(true);
    });
  });

  describe("Azerbaijani ASCII keyboard normalization & diacriticReminder", () => {
    it("accepts e->ə, sh->ş, ch->ç with diacriticReminder = true", () => {
      const res = gradeAnswer("Men chay ichirem", "Mən çay içirəm", {
        targetLanguage: "az",
      });
      expect(res.isCorrect).toBe(true);
      expect(res.diacriticReminder).toBe(true);
      expect(res.missedDiacritics).toEqual(["ə", "ç"]);
      expect(res.diacriticMessageAz).toContain("Əla! Hərflərə diqqət yetir:");
    });

    it("accepts gh/g->ğ, i->ı, o->ö, u->ü", () => {
      const resGh = gradeAnswer("Oghlan chorek yeyir", "Oğlan çörək yeyir", {
        targetLanguage: "az",
      });
      expect(resGh.isCorrect).toBe(true);
      expect(resGh.diacriticReminder).toBe(true);
      expect(resGh.missedDiacritics).toEqual(["ğ", "ç", "ö", "ə"]);

      const resG = gradeAnswer("Oglan qadin uzum", "Oğlan qadın üzüm", {
        targetLanguage: "az",
      });
      expect(resG.isCorrect).toBe(true);
      expect(resG.diacriticReminder).toBe(true);
      expect(resG.missedDiacritics).toEqual(["ğ", "ı", "ü"]);
    });

    it("accepts sh->ş in multi-diacritic words like şəhər / təşəkkür", () => {
      const match = matchAzerbaijaniToken("teshekkur", "təşəkkür");
      expect(match.matched).toBe(true);
      expect(match.missedDiacritics).toEqual(["ə", "ş", "ü"]);
    });

    it("accepts uppercase ASCII I in all-caps or capitalized Azerbaijani answers (Bug #3)", () => {
      const allCaps = gradeAnswer("TESHEKKUR EDIREM", "Təşəkkür edirəm", {
        targetLanguage: "az",
      });
      expect(allCaps.isCorrect).toBe(true);
      expect(allCaps.diacriticReminder).toBe(true);
      expect(allCaps.hasTypo).toBe(false);

      const capIki = gradeAnswer("Iki", "İki", { targetLanguage: "az" });
      expect(capIki.isCorrect).toBe(true);
      expect(capIki.diacriticReminder).toBe(true);

      const capIt = gradeAnswer("It", "İt", { targetLanguage: "az" });
      expect(capIt.isCorrect).toBe(true);
      expect(capIt.diacriticReminder).toBe(true);
    });

    it("does NOT trigger diacriticReminder when user types proper Azerbaijani letters", () => {
      const res = gradeAnswer("Təşəkkür edirəm!", "Təşəkkür edirəm.", {
        targetLanguage: "az",
      });
      expect(res.isCorrect).toBe(true);
      expect(res.diacriticReminder).toBe(false);
      expect(res.missedDiacritics).toEqual([]);
    });
  });

  describe("Typo tolerance (>4 chars) vs. Strict Grammar Tokens", () => {
    it("accepts 1-character typo on non-grammar words longer than 4 chars", () => {
      expect(levenshteinDistance("doctr", "doctor")).toBe(1);
      const res = gradeAnswer("She is a doctr", "She is a doctor", {
        targetLanguage: "en",
      });
      expect(res.isCorrect).toBe(true);
      expect(res.hasTypo).toBe(true);
    });

    it("rejects wrong articles (a vs an vs the)", () => {
      expect(
        gradeAnswer("I eat a apple", "I eat an apple", { targetLanguage: "en" }).isCorrect
      ).toBe(false);
      expect(
        gradeAnswer("I eat the apple", "I eat an apple", { targetLanguage: "en" }).isCorrect
      ).toBe(false);
    });

    it("rejects wrong copulas (am / is / are) and missing copula", () => {
      expect(
        gradeAnswer("He are a doctor", "He is a doctor", { targetLanguage: "en" }).isCorrect
      ).toBe(false);
      expect(
        gradeAnswer("He a doctor", "He is a doctor", { targetLanguage: "en" }).isCorrect
      ).toBe(false);
    });

    it("rejects wrong gendered pronouns (he vs she vs it)", () => {
      expect(
        gradeAnswer("He is a woman", "She is a woman", { targetLanguage: "en" }).isCorrect
      ).toBe(false);
    });

    it("rejects wrong auxiliaries (do vs does) and prepositions (in vs on vs at)", () => {
      expect(
        gradeAnswer("Do she speak English?", "Does she speak English?", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);
      expect(
        gradeAnswer("She is on Baku", "She is in Baku", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);
    });

    it("rejects typos on strict 5-letter grammar words like where / their", () => {
      expect(
        gradeAnswer("Whre is the hotel", "Where is the hotel", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);
    });

    it("supports multiple acceptedAnswers cleanly", () => {
      const res = gradeAnswer("Hi!", "Hello!", {
        targetLanguage: "en",
        acceptedAnswers: ["Hi!"],
      });
      expect(res.isCorrect).toBe(true);
      expect(res.matchedAnswer).toBe("Hi!");
    });

    it("supports Units 4–6 contractions (isn't, aren't, can't, there's, haven't) and strict tokens", () => {
      expect(
        gradeAnswer("He is not here", "He isn't here", { targetLanguage: "en" })
          .isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("We are not tired", "We aren't tired", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("I cannot swim", "I can't swim", { targetLanguage: "en" })
          .isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("There's a big park here", "There is a big park here", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("I haven't a key", "I have not a key", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);

      // Strict tokens (>4 chars) must reject typos: these vs those, there vs their
      expect(
        gradeAnswer("Those books are new", "These books are new", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);
      expect(
        gradeAnswer("Their is a park here", "There is a park here", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);
    });

    it("supports A2 modal/future contractions and rejects wrong strict A2 grammar tokens", () => {
      expect(
        gradeAnswer("You shouldn't eat too much sugar", "You should not eat too much sugar", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("He must not park here", "He mustn't park here", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("She couldn't find her keys", "She could not find her keys", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("It'll rain tomorrow", "It will rain tomorrow", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);

      // Strict A2 grammar tokens must never pass via typo/fuzzy tolerance
      expect(
        gradeAnswer("My bag is bigger then yours", "My bag is bigger than yours", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);
      expect(
        gradeAnswer("How many water do you need", "How much water do you need", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);
      expect(
        gradeAnswer("Have you ever gone to Baku", "Have you ever been to Baku", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);
    });

    it("supports dual B1 contractions ('d = would/had, 's = is/has) and rejects mismatched expansions & B1 typos", () => {
      const dVariants = expandEnglishContractionVariants("I'd already left");
      expect(dVariants).toContain("i would already left");
      expect(dVariants).toContain("i had already left");

      expect(
        gradeAnswer("I'd already left", "I had already left", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("I had already left", "I'd already left", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("I would already left", "I had already left", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);

      expect(
        gradeAnswer("I'd accept the offer", "I would accept the offer", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("I had accept the offer", "I would accept the offer", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);

      expect(
        gradeAnswer("She's been living here", "She has been living here", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("She is been living here", "She has been living here", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);

      // Strict B1 grammar tokens (>4 chars) must reject typos
      expect(
        gradeAnswer("Unles it rains", "Unless it rains", { targetLanguage: "en" })
          .isCorrect
      ).toBe(false);
      expect(
        gradeAnswer("She asked wether I came", "She asked whether I came", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);
      expect(
        gradeAnswer("Despit the rain", "Despite the rain", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);
      expect(
        gradeAnswer("He blamed himslf", "He blamed himself", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);
      expect(
        gradeAnswer("It migh rain", "It might rain", { targetLanguage: "en" })
          .isCorrect
      ).toBe(false);
    });

    it("supports B2 past-modal & pronoun-'d contractions and rejects strict B2 grammar typos", () => {
      expect(
        gradeAnswer("We should've left earlier", "We should have left earlier", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("She would have caught it", "She would've caught it", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("He could've helped us", "He could have helped us", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("They must've forgotten", "They must have forgotten", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("She might have missed it", "She might've missed it", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("You needn't wait", "You need not wait", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);

      // Dual 'd on who/that/there
      expect(
        gradeAnswer("The woman who'd arrived early", "The woman who had arrived early", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("Someone who'd agree", "Someone who would agree", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(true);
      expect(
        gradeAnswer("The woman who would arrived early", "The woman who had arrived early", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);

      // Strict B2 grammar tokens (>4 chars) must reject typos
      expect(
        gradeAnswer("Wheras he agreed", "Whereas he agreed", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);
      expect(
        gradeAnswer("Otherwize we wait", "Otherwise we wait", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);
      expect(
        gradeAnswer("Rarly do we see it", "Rarely do we see it", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);
      expect(
        gradeAnswer("Providid that you agree", "Provided that you agree", {
          targetLanguage: "en",
        }).isCorrect
      ).toBe(false);
    });
  });
});
