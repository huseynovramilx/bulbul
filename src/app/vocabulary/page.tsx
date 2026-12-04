"use client";

import { useMemo, useState } from "react";
import { Search, Turtle, Volume2 } from "lucide-react";
import { LEXEMES, UNITS } from "@/lib/curriculum";
import { playEnglishAudio } from "@/lib/audio";
import { useLearnerStore } from "@/lib/store";
import { getLexemeMasteryTier, type LexemeMasteryTier } from "@/lib/srs";
import { BottomNav } from "@/components/BottomNav";
import { VocabIllustration } from "@/components/VocabIllustration";

type FilterTab = "all" | "weak" | `unit-${number}`;

const TIER_LABELS: Record<LexemeMasteryTier, string> = {
  new: "Yeni",
  weak: "Təkrar lazımdır",
  learning: "Öyrənilir",
  strong: "Möhkəm",
};

export default function VocabularyPage() {
  const srs = useLearnerStore((s) => s.srs);
  const [filter, setFilter] = useState<FilterTab>("all");
  const [query, setQuery] = useState("");

  const filterTabs = useMemo(
    () => [
      { id: "all" as FilterTab, label: "Hamısı" },
      { id: "weak" as FilterTab, label: "Zəif sözlər" },
      ...UNITS.map((u) => ({
        id: `unit-${u.number}` as FilterTab,
        label: `Bölmə ${u.number}`,
      })),
    ],
    []
  );

  const filteredLexemes = useMemo(() => {
    const now = new Date();
    const q = query.trim().toLocaleLowerCase("az");
    return LEXEMES.filter((lex) => {
      if (filter.startsWith("unit-")) {
        const unitNum = Number(filter.replace("unit-", ""));
        if (lex.unit !== unitNum) return false;
      }
      if (filter === "weak") {
        if (getLexemeMasteryTier(srs[lex.id], now) !== "weak") return false;
      }
      if (q) {
        return (
          lex.en.toLowerCase().includes(q) ||
          lex.az.toLocaleLowerCase("az").includes(q)
        );
      }
      return true;
    });
  }, [filter, query, srs]);

  const now = new Date();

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
          gap: 14,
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

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {filterTabs.map((tab) => {
            const active = filter === tab.id;
            const tabDomId = tab.id.startsWith("unit-")
              ? `vocab-filter-${tab.id.replace("unit-", "")}`
              : `vocab-filter-${tab.id}`;
            return (
              <button
                key={tab.id}
                type="button"
                id={tabDomId}
                onClick={() => setFilter(tab.id)}
                style={{
                  padding: "6px 12px",
                  borderRadius: 999,
                  border: `1.5px solid ${
                    active ? "var(--brand-500)" : "var(--border-card)"
                  }`,
                  backgroundColor: active
                    ? "var(--brand-50)"
                    : "var(--bg-card)",
                  color: active ? "var(--brand-600)" : "var(--ink-secondary)",
                  fontSize: "0.82rem",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {filteredLexemes.length === 0 ? (
          <div
            className="card"
            style={{ textAlign: "center", color: "var(--ink-secondary)" }}
          >
            {filter === "weak"
              ? "Hazırda zəif söz yoxdur — bütün öyrəndiyiniz sözlər möhkəmdir!"
              : "Bu filtrə uyğun söz tapılmadı."}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {filteredLexemes.map((lex) => {
              const tier = getLexemeMasteryTier(srs[lex.id], now);
              const masteryLabel = TIER_LABELS[tier];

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
