"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock, Headphones, Search } from "lucide-react";
import { READING_CATALOG } from "@/lib/readings";
import type { ReadingPassageMeta } from "@/lib/readingSchema";
import type { CefrLevel } from "@/lib/schema";
import { useLearnerStore } from "@/lib/store";
import { BottomNav } from "@/components/BottomNav";
import { VocabIllustration } from "@/components/VocabIllustration";

type CefrFilter = "all" | CefrLevel;

function getThemeColors(theme: ReadingPassageMeta["theme"]) {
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
    default:
      return {
        bg: "var(--brand-50)",
        accent: "var(--brand-600)",
        border: "var(--brand-100)",
      };
  }
}

export default function ReadingCatalogPage() {
  const completedReadings = useLearnerStore((s) => s.completedReadings);
  const [cefrFilter, setCefrFilter] = useState<CefrFilter>("all");
  const [query, setQuery] = useState("");

  const cefrLevels = useMemo(() => {
    const seen = new Set<CefrLevel>();
    const list: CefrLevel[] = [];
    for (const item of READING_CATALOG) {
      if (!seen.has(item.cefrLevel)) {
        seen.add(item.cefrLevel);
        list.push(item.cefrLevel);
      }
    }
    return list;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("az");
    return READING_CATALOG.filter((item) => {
      if (cefrFilter !== "all" && item.cefrLevel !== cefrFilter) return false;
      if (q) {
        return (
          item.titleAz.toLocaleLowerCase("az").includes(q) ||
          item.titleEn.toLowerCase().includes(q) ||
          item.summaryAz.toLocaleLowerCase("az").includes(q) ||
          item.topic.toLowerCase().includes(q) ||
          item.cefrLevel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [cefrFilter, query]);

  const completedCount = READING_CATALOG.filter(
    (r) => Boolean(completedReadings?.[r.id])
  ).length;

  return (
    <>
      <header className="top-stats-bar">
        <h1 style={{ fontSize: "1.14rem", fontWeight: 900 }}>
          📰 Oxu və Dinləmə ({READING_CATALOG.length} mətn)
        </h1>
      </header>

      <main
        style={{
          flex: 1,
          padding: "14px 16px 26px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <section
          className="card"
          style={{
            padding: 15,
            backgroundColor: "var(--brand-50)",
            borderColor: "var(--brand-100)",
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                fontSize: "0.94rem",
                fontWeight: 900,
                color: "var(--brand-600)",
              }}
            >
              <Headphones size={17} aria-hidden="true" />
              <span>Qısa IELTS Oxu, Dinləmə və Parafraz Məşqi</span>
            </div>
            <span
              style={{
                fontSize: "0.76rem",
                fontWeight: 900,
                color: "var(--brand-600)",
              }}
            >
              {completedCount}/{READING_CATALOG.length}
            </span>
          </div>
          <p
            style={{
              fontSize: "0.82rem",
              fontWeight: 600,
              color: "var(--ink-secondary)",
            }}
          >
            A2–B2 (IELTS &lt; 4.0 → 6.0) qısa mətnlər üzərində kliklənən lüğət
            izahları, 1.0x / 0.72x səsli dinləmə, True / False / Not Given,
            Parafraz və Xülasə məşqləri.
          </p>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 2 }}>
            <Link
              href="/studio"
              id="reading-to-studio-link"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                fontSize: "0.78rem",
                fontWeight: 900,
                color: "var(--lapis-600)",
              }}
            >
              Yazı &amp; Danışıq Studiyası <ArrowRight size={13} />
            </Link>
          </div>
        </section>

        <div style={{ position: "relative" }}>
          <Search
            size={18}
            color="var(--ink-muted)"
            style={{ position: "absolute", left: 14, top: 15 }}
          />
          <input
            id="reading-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Mətn axtar (məs: iqlim, Şəki, B2, sağlamlıq)..."
            className="lesson-input"
            style={{ minHeight: 48, paddingLeft: 40, fontSize: "0.95rem" }}
          />
        </div>

        <div
          className="chip-scroller"
          role="group"
          aria-label="Mətn səviyyə filtri"
        >
          <button
            type="button"
            id="reading-cefr-all"
            className="chip-pill"
            aria-pressed={cefrFilter === "all"}
            onClick={() => setCefrFilter("all")}
          >
            {cefrFilter === "all" && <Check size={13} strokeWidth={3} />}
            <span>Hamısı ({READING_CATALOG.length})</span>
          </button>

          {cefrLevels.map((lvl) => {
            const active = cefrFilter === lvl;
            const count = READING_CATALOG.filter(
              (r) => r.cefrLevel === lvl
            ).length;
            return (
              <button
                key={lvl}
                type="button"
                id={`reading-cefr-${lvl}`}
                className="chip-pill"
                aria-pressed={active}
                onClick={() => setCefrFilter(lvl)}
              >
                {active && <Check size={13} strokeWidth={3} />}
                <span>
                  CEFR {lvl} ({count})
                </span>
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div
            className="card"
            style={{ textAlign: "center", color: "var(--ink-secondary)" }}
          >
            Axtarışa uyğun oxu mətni tapılmadı.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {filtered.map((item) => {
              const colors = getThemeColors(item.theme);
              const record = completedReadings?.[item.id];

              return (
                <Link
                  key={item.id}
                  href={`/reading/${item.id}`}
                  id={`reading-card-${item.id}`}
                  className="card"
                  style={{
                    padding: 15,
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
                    <VocabIllustration icon={item.icon} />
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
                          CEFR {item.cefrLevel}
                        </span>
                        <span
                          style={{
                            fontSize: "0.7rem",
                            fontWeight: 800,
                            color: colors.accent,
                          }}
                        >
                          {item.ieltsBandHintAz}
                        </span>
                      </div>

                      <h2
                        style={{
                          fontSize: "1rem",
                          fontWeight: 900,
                          lineHeight: 1.25,
                        }}
                      >
                        {item.titleAz}
                      </h2>
                      <div
                        style={{
                          fontSize: "0.78rem",
                          fontWeight: 700,
                          color: "var(--ink-muted)",
                        }}
                      >
                        {item.titleEn}
                      </div>
                    </div>
                  </div>

                  <p
                    style={{
                      fontSize: "0.84rem",
                      fontWeight: 600,
                      color: "var(--ink-secondary)",
                    }}
                  >
                    {item.summaryAz}
                  </p>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                      flexWrap: "wrap",
                      fontSize: "0.75rem",
                      fontWeight: 800,
                    }}
                  >
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 10,
                        color: "var(--ink-secondary)",
                      }}
                    >
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 3,
                        }}
                      >
                        <Clock size={13} /> ~{item.estimatedMinutes} dəq
                      </span>
                      <span>{item.wordCount} söz</span>
                      <span>{item.questionCount} sual</span>
                      {record && (
                        <span style={{ color: "var(--brand-600)" }}>
                          ✓ {record.bestAccuracy}%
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
                      Oxu <ArrowRight size={14} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      <BottomNav />
    </>
  );
}
