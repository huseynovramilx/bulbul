"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Dumbbell,
  Search,
  Turtle,
  Volume2,
} from "lucide-react";
import {
  CEFR_TIER_GROUPS,
  LEXEMES,
  UNITS,
} from "@/lib/curriculum";
import {
  computePackCatalogProgress,
  TOTAL_PACK_WORDS,
  VOCAB_PACK_CATALOG,
} from "@/lib/packs";
import type { VocabPackMeta } from "@/lib/packSchema";
import { playEnglishAudio } from "@/lib/audio";
import type { CefrLevel } from "@/lib/schema";
import { useLearnerStore } from "@/lib/store";
import { getLexemeMasteryTier, type LexemeMasteryTier } from "@/lib/srs";
import { BottomNav } from "@/components/BottomNav";
import { VocabIllustration } from "@/components/VocabIllustration";

type ActiveTab = "core" | "packs";
type PrimaryFilter = "all" | "weak" | CefrLevel;
type PackCefrFilter = "all" | CefrLevel | "bonus";

const PAGE_SIZE = 40;

const TIER_LABELS: Record<LexemeMasteryTier, string> = {
  new: "Yeni",
  weak: "Təkrar lazımdır",
  learning: "Öyrənilir",
  strong: "Möhkəm",
};

const UNIT_CEFR_BY_NUMBER: Record<number, CefrLevel> = Object.fromEntries(
  UNITS.map((u) => [u.number, u.cefrLevel])
);

function getPackThemeColors(theme: VocabPackMeta["theme"]) {
  switch (theme) {
    case "saffron":
      return {
        bg: "var(--saffron-50)",
        accent: "var(--saffron-600)",
        border: "var(--saffron-100)",
      };
    case "pomegranate":
      return {
        bg: "var(--pomegranate-50)",
        accent: "var(--pomegranate-600)",
        border: "var(--pomegranate-100)",
      };
    case "lapis":
      return {
        bg: "var(--lapis-50)",
        accent: "var(--lapis-600)",
        border: "var(--border-card)",
      };
    case "plum":
      return {
        bg: "var(--plum-50)",
        accent: "var(--plum-600)",
        border: "var(--border-card)",
      };
    case "copper":
      return {
        bg: "var(--copper-50)",
        accent: "var(--copper-600)",
        border: "var(--border-card)",
      };
    case "indigo":
      return {
        bg: "var(--indigo-50)",
        accent: "var(--indigo-600)",
        border: "var(--border-card)",
      };
    case "walnut":
      return {
        bg: "var(--walnut-50)",
        accent: "var(--walnut-600)",
        border: "var(--border-card)",
      };
    default:
      return {
        bg: "var(--brand-50)",
        accent: "var(--brand-600)",
        border: "var(--brand-100)",
      };
  }
}

export default function VocabularyPage() {
  const srs = useLearnerStore((s) => s.srs);
  const [activeTab, setActiveTab] = useState<ActiveTab>("core");
  const [primaryFilter, setPrimaryFilter] = useState<PrimaryFilter>("all");
  const [selectedUnit, setSelectedUnit] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [packCefrFilter, setPackCefrFilter] = useState<PackCefrFilter>("all");
  const [packQuery, setPackQuery] = useState("");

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

  const visibleLexemes = filteredLexemes.slice(0, visibleCount);
  const remainingCount = filteredLexemes.length - visibleLexemes.length;

  const packProgress = useMemo(
    () => computePackCatalogProgress(srs, new Date()),
    [srs]
  );

  const packCefrLevels = useMemo(() => {
    const seen = new Set<CefrLevel>();
    const ordered: CefrLevel[] = [];
    for (const p of VOCAB_PACK_CATALOG) {
      if (!p.isBonus && !seen.has(p.cefrLevel)) {
        seen.add(p.cefrLevel);
        ordered.push(p.cefrLevel);
      }
    }
    return ordered;
  }, []);

  const bonusPackCount = useMemo(
    () => VOCAB_PACK_CATALOG.filter((p) => p.isBonus).length,
    []
  );

  const filteredPacks = useMemo(() => {
    const q = packQuery.trim().toLocaleLowerCase("az");
    return VOCAB_PACK_CATALOG.filter((p) => {
      if (packCefrFilter === "bonus") {
        if (!p.isBonus) return false;
      } else if (packCefrFilter !== "all") {
        if (p.isBonus || p.cefrLevel !== packCefrFilter) return false;
      }
      if (q) {
        return (
          p.titleAz.toLocaleLowerCase("az").includes(q) ||
          p.titleEn.toLowerCase().includes(q) ||
          p.descriptionAz.toLocaleLowerCase("az").includes(q) ||
          p.ieltsBandHintAz.toLocaleLowerCase("az").includes(q) ||
          (!p.isBonus && p.cefrLevel.toLowerCase().includes(q)) ||
          (p.isBonus && "bonus əlavə".includes(q))
        );
      }
      return true;
    });
  }, [packCefrFilter, packQuery]);

  const now = new Date();

  const handleSelectPrimary = (
    next: PrimaryFilter,
    el: HTMLButtonElement
  ) => {
    setPrimaryFilter(next);
    setVisibleCount(PAGE_SIZE);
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
    setVisibleCount(PAGE_SIZE);
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  return (
    <>
      <header className="top-stats-bar">
        <h1 style={{ fontSize: "1.14rem", fontWeight: 900 }}>
          📖 Bülbül Lüğəti ({LEXEMES.length + TOTAL_PACK_WORDS} söz)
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
        {/* Top 2-Tab Toggle */}
        <div
          role="tablist"
          aria-label="Lüğət bölmələri"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 6,
            padding: 4,
            borderRadius: 14,
            backgroundColor: "var(--bg-subtle)",
            border: "1.5px solid var(--border-card)",
          }}
        >
          <button
            type="button"
            role="tab"
            id="vocab-tab-core"
            aria-selected={activeTab === "core"}
            onClick={() => setActiveTab("core")}
            style={{
              minHeight: 40,
              borderRadius: 10,
              border: "none",
              cursor: "pointer",
              fontSize: "0.82rem",
              fontWeight: 900,
              backgroundColor:
                activeTab === "core" ? "var(--bg-card)" : "transparent",
              color:
                activeTab === "core"
                  ? "var(--brand-600)"
                  : "var(--ink-secondary)",
              boxShadow:
                activeTab === "core"
                  ? "0 2px 6px rgba(11, 36, 48, 0.08)"
                  : "none",
            }}
          >
            Əsas Lüğət ({LEXEMES.length})
          </button>

          <button
            type="button"
            role="tab"
            id="vocab-tab-packs"
            aria-selected={activeTab === "packs"}
            onClick={() => setActiveTab("packs")}
            style={{
              minHeight: 40,
              borderRadius: 10,
              border: "none",
              cursor: "pointer",
              fontSize: "0.82rem",
              fontWeight: 900,
              backgroundColor:
                activeTab === "packs" ? "var(--bg-card)" : "transparent",
              color:
                activeTab === "packs"
                  ? "var(--brand-600)"
                  : "var(--ink-secondary)",
              boxShadow:
                activeTab === "packs"
                  ? "0 2px 6px rgba(11, 36, 48, 0.08)"
                  : "none",
            }}
          >
            Tematik Paketlər ({VOCAB_PACK_CATALOG.length} • +{TOTAL_PACK_WORDS})
          </button>
        </div>

        {activeTab === "packs" ? (
          <>
            {packProgress.weakPackWordIds.length > 0 && (
              <Link
                href="/practice"
                id="vocab-weak-packs-cta"
                className="card"
                style={{
                  padding: "12px 14px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  backgroundColor: "var(--pomegranate-50)",
                  borderColor: "var(--pomegranate-500)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <Dumbbell size={18} color="var(--pomegranate-600)" />
                  <div>
                    <div
                      style={{
                        fontSize: "0.88rem",
                        fontWeight: 900,
                        color: "var(--pomegranate-600)",
                      }}
                    >
                      {packProgress.weakPackWordIds.length} paket sözü təkrar
                      gözləyir
                    </div>
                    <div
                      style={{
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        color: "var(--ink-secondary)",
                      }}
                    >
                      SM-2 məşqində zəif sözləri möhkəmlət
                    </div>
                  </div>
                </div>
                <span
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 900,
                    color: "var(--pomegranate-600)",
                    flexShrink: 0,
                  }}
                >
                  Təkrarla →
                </span>
              </Link>
            )}

            <div style={{ position: "relative" }}>
              <Search
                size={18}
                color="var(--ink-muted)"
                style={{ position: "absolute", left: 14, top: 15 }}
              />
              <input
                id="vocab-pack-search-input"
                type="search"
                value={packQuery}
                onChange={(e) => setPackQuery(e.target.value)}
                placeholder="Paket axtar (məs: səyahət, iş, IELTS, A2)..."
                className="lesson-input"
                style={{ minHeight: 48, paddingLeft: 40, fontSize: "0.95rem" }}
              />
            </div>

            <div
              className="chip-scroller"
              role="group"
              aria-label="Paket səviyyə filtri"
            >
              <button
                type="button"
                id="pack-cefr-all"
                className="chip-pill"
                aria-pressed={packCefrFilter === "all"}
                onClick={() => setPackCefrFilter("all")}
              >
                {packCefrFilter === "all" && <Check size={13} strokeWidth={3} />}
                <span>Hamısı ({VOCAB_PACK_CATALOG.length})</span>
              </button>

              {packCefrLevels.map((lvl) => {
                const active = packCefrFilter === lvl;
                const count = VOCAB_PACK_CATALOG.filter(
                  (p) => !p.isBonus && p.cefrLevel === lvl
                ).length;
                return (
                  <button
                    key={lvl}
                    type="button"
                    id={`pack-cefr-${lvl}`}
                    className="chip-pill"
                    aria-pressed={active}
                    onClick={() => setPackCefrFilter(lvl)}
                  >
                    {active && <Check size={13} strokeWidth={3} />}
                    <span>
                      CEFR {lvl} ({count})
                    </span>
                  </button>
                );
              })}

              {bonusPackCount > 0 && (
                <button
                  type="button"
                  id="pack-cefr-bonus"
                  className="chip-pill"
                  aria-pressed={packCefrFilter === "bonus"}
                  onClick={() => setPackCefrFilter("bonus")}
                >
                  {packCefrFilter === "bonus" && (
                    <Check size={13} strokeWidth={3} />
                  )}
                  <span>✨ Bonus ({bonusPackCount})</span>
                </button>
              )}
            </div>

            {filteredPacks.length === 0 ? (
              <div
                className="card"
                style={{ textAlign: "center", color: "var(--ink-secondary)" }}
              >
                Axtarışa uyğun tematik paket tapılmadı.
              </div>
            ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {filteredPacks.map((pack) => {
                const colors = getPackThemeColors(pack.theme);
                let learnedCount = 0;
                let strongCount = 0;
                let weakCount = 0;
                for (const id of pack.wordIds) {
                  const tier = getLexemeMasteryTier(srs[id], now);
                  if (tier === "strong") {
                    strongCount += 1;
                    learnedCount += 1;
                  } else if (tier === "learning") {
                    learnedCount += 1;
                  } else if (tier === "weak") {
                    weakCount += 1;
                  }
                }
                const progressPct = Math.round(
                  (((learnedCount - strongCount) * 0.5 + strongCount) /
                    Math.max(1, pack.wordCount)) *
                    100
                );

                return (
                  <Link
                    key={pack.id}
                    href={`/vocabulary/pack/${pack.id}`}
                    id={`vocab-pack-card-${pack.id}`}
                    className="card"
                    style={{
                      padding: 16,
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                      backgroundColor: colors.bg,
                      borderColor: colors.border,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        gap: 12,
                        alignItems: "flex-start",
                      }}
                    >
                      <VocabIllustration icon={pack.icon} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            flexWrap: "wrap",
                            marginBottom: 4,
                          }}
                        >
                          <span
                            style={{
                              fontSize: "0.7rem",
                              fontWeight: 900,
                              padding: "2px 8px",
                              borderRadius: 999,
                              backgroundColor: "var(--bg-card)",
                              color: colors.accent,
                              border: `1px solid ${colors.border}`,
                            }}
                          >
                            {pack.isBonus
                              ? "✨ Bonus Lüğət"
                              : `CEFR ${pack.cefrLevel}`}
                          </span>
                          <span
                            style={{
                              fontSize: "0.7rem",
                              fontWeight: 800,
                              color: colors.accent,
                            }}
                          >
                            {pack.ieltsBandHintAz}
                          </span>
                        </div>

                        <h2
                          style={{
                            fontSize: "1.02rem",
                            fontWeight: 900,
                            lineHeight: 1.25,
                          }}
                        >
                          {pack.titleAz}
                        </h2>
                        <div
                          style={{
                            fontSize: "0.78rem",
                            fontWeight: 700,
                            color: "var(--ink-muted)",
                          }}
                        >
                          {pack.titleEn} • {pack.wordCount} söz
                        </div>
                      </div>
                    </div>

                    <p
                      style={{
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        color: "var(--ink-secondary)",
                      }}
                    >
                      {pack.descriptionAz}
                    </p>

                    <div
                      style={{
                        width: "100%",
                        height: 7,
                        borderRadius: 999,
                        backgroundColor: "rgba(11, 36, 48, 0.08)",
                        overflow: "hidden",
                      }}
                      aria-hidden="true"
                    >
                      <div
                        style={{
                          width: `${progressPct}%`,
                          height: "100%",
                          borderRadius: 999,
                          backgroundColor: colors.accent,
                        }}
                      />
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        flexWrap: "wrap",
                        fontSize: "0.76rem",
                        fontWeight: 800,
                      }}
                    >
                      <div
                        style={{
                          display: "inline-flex",
                          gap: 10,
                          color: "var(--ink-secondary)",
                        }}
                      >
                        <span>Öyrənildi: {learnedCount}</span>
                        <span style={{ color: "var(--brand-600)" }}>
                          Möhkəm: {strongCount}
                        </span>
                        {weakCount > 0 && (
                          <span style={{ color: "var(--pomegranate-600)" }}>
                            Zəif: {weakCount}
                          </span>
                        )}
                      </div>

                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          color: colors.accent,
                        }}
                      >
                        Paketi aç <ArrowRight size={14} />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
            )}
          </>
        ) : (
          <>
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
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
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
              <>
                <div
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: "var(--ink-muted)",
                  }}
                >
                  Göstərilir: {visibleLexemes.length} / {filteredLexemes.length}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {visibleLexemes.map((lex) => {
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
                              <strong
                                style={{ fontSize: "1.06rem", fontWeight: 900 }}
                              >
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
                                    lexCefr === "B2"
                                      ? "var(--lapis-50)"
                                      : lexCefr === "B1"
                                      ? "var(--pomegranate-50)"
                                      : lexCefr === "A2"
                                      ? "var(--saffron-50)"
                                      : "var(--brand-50)",
                                  color:
                                    lexCefr === "B2"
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

                {remainingCount > 0 && (
                  <button
                    type="button"
                    id="vocab-load-more-btn"
                    className="btn btn-secondary"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  >
                    Daha çox göstər (+{Math.min(PAGE_SIZE, remainingCount)})
                  </button>
                )}
              </>
            )}
          </>
        )}
      </main>

      <BottomNav />
    </>
  );
}
