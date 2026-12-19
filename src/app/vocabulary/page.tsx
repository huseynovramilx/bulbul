"use client";

import { useMemo, useState } from "react";
import { Check, Search, Turtle, Volume2 } from "lucide-react";
import {
  CEFR_TIER_GROUPS,
  LEXEMES,
  UNITS,
} from "@/lib/curriculum";
import { playEnglishAudio } from "@/lib/audio";
import type { CefrLevel } from "@/lib/schema";
import { useLearnerStore } from "@/lib/store";
import { getLexemeMasteryTier, type LexemeMasteryTier } from "@/lib/srs";
import { BottomNav } from "@/components/BottomNav";
import { VocabIllustration } from "@/components/VocabIllustration";

type PrimaryFilter = "all" | "weak" | CefrLevel;

const TIER_LABELS: Record<LexemeMasteryTier, string> = {
  new: "Yeni",
  weak: "Təkrar lazımdır",
  learning: "Öyrənilir",
  strong: "Möhkəm",
};

const UNIT_CEFR_BY_NUMBER: Record<number, CefrLevel> = Object.fromEntries(
  UNITS.map((u) => [u.number, u.cefrLevel])
);

export default function VocabularyPage() {
  const srs = useLearnerStore((s) => s.srs);
  const [primaryFilter, setPrimaryFilter] = useState<PrimaryFilter>("all");
  const [selectedUnit, setSelectedUnit] = useState<number | null>(null);
  const [query, setQuery] = useState("");

  const visibleUnits = useMemo(() => {
    if (primaryFilter === "all" || primaryFilter === "weak") {
      return UNITS;
    }
    return UNITS.filter((u) => u.cefrLevel === primaryFilter);
  }, [primaryFilter]);

  const filteredLexemes = useMemo(() => {
    const now = new Date();
    const q = query.trim().toLocaleLowerCase("az");
    return LEXEMES.filter((lex) => {
      const lexCefr = UNIT_CEFR_BY_NUMBER[lex.unit] ?? "A1";
      if (primaryFilter === "weak") {
        if (getLexemeMasteryTier(srs[lex.id], now) !== "weak") return false;
      } else if (primaryFilter !== "all") {
        if (lexCefr !== primaryFilter) return false;
      }
      if (selectedUnit !== null && lex.unit !== selectedUnit) {
        return false;
      }
      if (q) {
        return (
          lex.en.toLowerCase().includes(q) ||
          lex.az.toLocaleLowerCase("az").includes(q)
        );
      }
      return true;
    });
  }, [primaryFilter, selectedUnit, query, srs]);

  const now = new Date();

  const handleSelectPrimary = (
    next: PrimaryFilter,
    el: HTMLButtonElement
  ) => {
    setPrimaryFilter(next);
    if (
      selectedUnit !== null &&
      next !== "all" &&
      next !== "weak" &&
      UNIT_CEFR_BY_NUMBER[selectedUnit] !== next
    ) {
      setSelectedUnit(null);
    }
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const handleSelectUnit = (unitNum: number, el: HTMLButtonElement) => {
    if (primaryFilter === "weak") {
      setPrimaryFilter("all");
    }
    setSelectedUnit((prev) => (prev === unitNum ? null : unitNum));
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  return (
    <>
      <header className="top-stats-bar">
        <h1 style={{ fontSize: "1.14rem", fontWeight: 900 }}>
          📖 Bülbül Lüğəti ({LEXEMES.length} söz)
        </h1>
      </header>

      <main
        style={{
          flex: 1,
          padding: "14px 16px 24px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div style={{ position: "relative" }}>
          <Search
            size={18}
            color="var(--ink-muted)"
            style={{ position: "absolute", left: 14, top: 15 }}
          />
          <input
            id="vocab-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Söz axtar (Azərbaycanca və ya İngiliscə)..."
            className="lesson-input"
            style={{ minHeight: 48, paddingLeft: 40, fontSize: "0.95rem" }}
          />
        </div>

        {/* Row 1: Primary Category & CEFR Level Filters */}
        <div
          className="chip-scroller"
          role="group"
          aria-label="Səviyyə və vəziyyət filtri"
        >
          <button
            type="button"
            id="vocab-filter-all"
            className="chip-pill"
            aria-pressed={primaryFilter === "all" && selectedUnit === null}
            onClick={(e) => {
              setSelectedUnit(null);
              handleSelectPrimary("all", e.currentTarget);
            }}
          >
            {primaryFilter === "all" && selectedUnit === null && (
              <Check size={13} strokeWidth={3} />
            )}
            <span>Hamısı</span>
          </button>

          <button
            type="button"
            id="vocab-filter-weak"
            className="chip-pill"
            aria-pressed={primaryFilter === "weak"}
            onClick={(e) => {
              setSelectedUnit(null);
              handleSelectPrimary("weak", e.currentTarget);
            }}
          >
            {primaryFilter === "weak" && <Check size={13} strokeWidth={3} />}
            <span>Zəif sözlər</span>
          </button>

          {CEFR_TIER_GROUPS.map((group) => {
            const active = primaryFilter === group.cefrLevel;
            return (
              <button
                key={group.cefrLevel}
                type="button"
                id={`vocab-filter-cefr-${group.cefrLevel}`}
                className="chip-pill"
                aria-pressed={active}
                onClick={(e) =>
                  handleSelectPrimary(group.cefrLevel, e.currentTarget)
                }
              >
                {active && <Check size={13} strokeWidth={3} />}
                <span>
                  CEFR {group.cefrLevel} ({group.firstUnitNumber}–
                  {group.lastUnitNumber})
                </span>
              </button>
            );
          })}
        </div>

        {/* Row 2: Horizontally Scrollable Unit Chips */}
        <div
          className="chip-scroller"
          role="group"
          aria-label="Bölmə üzrə filtr"
          style={{ marginTop: -4 }}
        >
          {visibleUnits.map((u) => {
            const active = selectedUnit === u.number;
            return (
              <button
                key={u.id}
                type="button"
                id={`vocab-filter-${u.number}`}
                className="chip-pill"
                aria-pressed={active}
                onClick={(e) => handleSelectUnit(u.number, e.currentTarget)}
              >
                {active && <Check size={13} strokeWidth={3} />}
                <span>Bölmə {u.number}</span>
              </button>
            );
          })}
        </div>

        {filteredLexemes.length === 0 ? (
          <div
            className="card"
            style={{ textAlign: "center", color: "var(--ink-secondary)" }}
          >
            {primaryFilter === "weak"
              ? "Hazırda zəif söz yoxdur — bütün öyrəndiyiniz sözlər möhkəmdir!"
              : "Bu filtrə uyğun söz tapılmadı."}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {filteredLexemes.map((lex) => {
              const tier = getLexemeMasteryTier(srs[lex.id], now);
              const masteryLabel = TIER_LABELS[tier];
              const lexCefr = UNIT_CEFR_BY_NUMBER[lex.unit] ?? "A1";

              return (
                <article
                  key={lex.id}
                  className="card"
                  style={{
                    padding: 14,
                    display: "flex",
                    gap: 12,
                    alignItems: "flex-start",
                  }}
                >
                  <VocabIllustration icon={lex.icon} />
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        flexWrap: "wrap",
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: "1.06rem", fontWeight: 900 }}>
                          {lex.en}
                        </strong>{" "}
                        {lex.ipa && (
                          <span
                            style={{
                              fontSize: "0.82rem",
                              color: "var(--ink-muted)",
                              fontWeight: 600,
                            }}
                          >
                            {lex.ipa}
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <span
                          style={{
                            fontSize: "0.7rem",
                            fontWeight: 900,
                            padding: "2px 7px",
                            borderRadius: 999,
                            backgroundColor:
                              lexCefr === "C2"
                                ? "var(--copper-50)"
                                : lexCefr === "C1"
                                ? "var(--plum-50)"
                                : lexCefr === "B2"
                                ? "var(--lapis-50)"
                                : lexCefr === "B1"
                                ? "var(--pomegranate-50)"
                                : lexCefr === "A2"
                                ? "var(--saffron-50)"
                                : "var(--brand-50)",
                            color:
                              lexCefr === "C2"
                                ? "var(--copper-600)"
                                : lexCefr === "C1"
                                ? "var(--plum-600)"
                                : lexCefr === "B2"
                                ? "var(--lapis-600)"
                                : lexCefr === "B1"
                                ? "var(--pomegranate-600)"
                                : lexCefr === "A2"
                                ? "var(--saffron-600)"
                                : "var(--brand-600)",
                            border: `1px solid ${
                              lexCefr === "B1"
                                ? "var(--pomegranate-100)"
                                : lexCefr === "A2"
                                ? "var(--saffron-100)"
                                : lexCefr === "A1"
                                ? "var(--brand-100)"
                                : "var(--border-card)"
                            }`,
                          }}
                        >
                          {lexCefr} • B{lex.unit}
                        </span>

                        <span
                          style={{
                            fontSize: "0.72rem",
                            fontWeight: 800,
                            padding: "3px 8px",
                            borderRadius: 999,
                            backgroundColor:
                              tier === "strong"
                                ? "var(--brand-100)"
                                : tier === "learning"
                                ? "var(--saffron-100)"
                                : tier === "weak"
                                ? "var(--pomegranate-100)"
                                : "var(--bg-subtle)",
                            color:
                              tier === "strong"
                                ? "var(--brand-600)"
                                : tier === "learning"
                                ? "var(--saffron-600)"
                                : tier === "weak"
                                ? "var(--pomegranate-600)"
                                : "var(--ink-secondary)",
                          }}
                        >
                          {masteryLabel}
                        </span>
                      </div>
                    </div>

                    <div
                      style={{
                        fontSize: "0.94rem",
                        fontWeight: 700,
                        color: "var(--brand-600)",
                        marginTop: 2,
                      }}
                    >
                      {lex.az}
                    </div>

                    {lex.phoneticHintAz && (
                      <div
                        style={{
                          fontSize: "0.78rem",
                          color: "var(--saffron-600)",
                          fontWeight: 700,
                          marginTop: 4,
                        }}
                      >
                        🔊 {lex.phoneticHintAz}
                      </div>
                    )}

                    <div
                      style={{
                        fontSize: "0.82rem",
                        color: "var(--ink-secondary)",
                        marginTop: 6,
                      }}
                    >
                      «{lex.exampleEn}» — {lex.exampleAz}
                    </div>

                    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                      <button
                        type="button"
                        className="audio-btn"
                        style={{ padding: "5px 10px", fontSize: "0.78rem" }}
                        onClick={() => playEnglishAudio(lex.en)}
                      >
                        <Volume2 size={14} /> Söz
                      </button>
                      <button
                        type="button"
                        className="audio-btn turtle"
                        style={{ padding: "5px 10px", fontSize: "0.78rem" }}
                        onClick={() =>
                          playEnglishAudio(lex.exampleEn, { slow: true })
                        }
                      >
                        <Turtle size={14} /> Nümunə (0.72x)
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <BottomNav />
    </>
  );
}
