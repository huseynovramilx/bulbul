"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock,
  Mic,
  PenLine,
  Search,
  Sparkles,
} from "lucide-react";
import { STUDIO_CATALOG } from "@/lib/studio";
import type { StudioMode, StudioPromptMeta } from "@/lib/studioSchema";
import { useLearnerStore } from "@/lib/store";
import { BottomNav } from "@/components/BottomNav";
import { VocabIllustration } from "@/components/VocabIllustration";

type ModeFilter = "all" | StudioMode;

function getThemeColors(theme: StudioPromptMeta["theme"]) {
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

export default function StudioCatalogPage() {
  const completedStudioPrompts = useLearnerStore(
    (s) => s.completedStudioPrompts
  );
  const [modeFilter, setModeFilter] = useState<ModeFilter>("all");
  const [query, setQuery] = useState("");

  const writingTotal = useMemo(
    () => STUDIO_CATALOG.filter((p) => p.mode === "writing_task2").length,
    []
  );
  const speakingTotal = useMemo(
    () => STUDIO_CATALOG.filter((p) => p.mode === "speaking_part2").length,
    []
  );

  const completedCount = useMemo(
    () =>
      STUDIO_CATALOG.filter((item) =>
        Boolean(completedStudioPrompts?.[item.id])
      ).length,
    [completedStudioPrompts]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("az");
    return STUDIO_CATALOG.filter((item) => {
      if (modeFilter !== "all" && item.mode !== modeFilter) return false;
      if (q) {
        return (
          item.titleAz.toLocaleLowerCase("az").includes(q) ||
          item.titleEn.toLowerCase().includes(q) ||
          item.topicAz.toLocaleLowerCase("az").includes(q) ||
          item.cefrLevel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [modeFilter, query]);

  return (
    <>
      <header className="top-stats-bar">
        <h1 style={{ fontSize: "1.14rem", fontWeight: 900 }}>
          ✍️ IELTS Yazı &amp; Danışıq Studiyası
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
            borderColor: "var(--brand-500)",
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Sparkles size={18} color="var(--brand-600)" />
            <h2
              style={{
                fontSize: "0.98rem",
                fontWeight: 900,
                color: "var(--brand-600)",
              }}
            >
              Band 7.0 → 8.5 Yazı və Danışıq Məşqi
            </h2>
          </div>
          <p
            style={{
              fontSize: "0.82rem",
              fontWeight: 600,
              color: "var(--ink-secondary)",
              lineHeight: 1.45,
            }}
          >
            Hər tapşırıqda 4 addımlıq struktur planı, canlı B2–C1 söz izləyicisi,
            Danışıq taymeri, Band 8.0 model cavab + audio kölgələmə və 4 meyarlı
            özünüqiymətləndirmə mövcuddur.
          </p>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              fontSize: "0.78rem",
              fontWeight: 900,
              color: "var(--brand-600)",
            }}
          >
            <span>
              Tamamlanıb: {completedCount} / {STUDIO_CATALOG.length} tapşırıq
            </span>
            <Link
              href="/reading"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                color: "var(--lapis-600)",
              }}
            >
              Oxu &amp; Dinləmə <ArrowRight size={13} />
            </Link>
          </div>
        </section>

        {/* Mode Filter Chips */}
        <div
          className="chip-scroller"
          role="group"
          aria-label="IELTS tapşırıq növü filtri"
        >
          <button
            type="button"
            id="studio-filter-all"
            className="chip-pill"
            aria-pressed={modeFilter === "all"}
            onClick={() => setModeFilter("all")}
          >
            {modeFilter === "all" && <Check size={13} strokeWidth={3} />}
            <span>Hamısı ({STUDIO_CATALOG.length})</span>
          </button>

          <button
            type="button"
            id="studio-filter-writing"
            className="chip-pill"
            aria-pressed={modeFilter === "writing_task2"}
            onClick={() => setModeFilter("writing_task2")}
          >
            {modeFilter === "writing_task2" && (
              <Check size={13} strokeWidth={3} />
            )}
            <PenLine size={13} />
            <span>Writing Task 2 ({writingTotal})</span>
          </button>

          <button
            type="button"
            id="studio-filter-speaking"
            className="chip-pill"
            aria-pressed={modeFilter === "speaking_part2"}
            onClick={() => setModeFilter("speaking_part2")}
          >
            {modeFilter === "speaking_part2" && (
              <Check size={13} strokeWidth={3} />
            )}
            <Mic size={13} />
            <span>Speaking Part 2–3 ({speakingTotal})</span>
          </button>
        </div>

        {/* Search Input */}
        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
          }}
        >
          <Search
            size={16}
            color="var(--ink-muted)"
            style={{ position: "absolute", left: 12, pointerEvents: "none" }}
          />
          <input
            type="search"
            id="studio-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Mövzu və ya səviyyə axtar (məs. AI, turizm, C1)..."
            style={{
              width: "100%",
              padding: "10px 12px 10px 36px",
              borderRadius: 12,
              border: "1.5px solid var(--border-card)",
              backgroundColor: "var(--bg-card)",
              fontSize: "0.86rem",
              fontWeight: 600,
              color: "var(--ink-primary)",
            }}
          />
        </div>

        {/* Prompt Cards */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map((item) => {
            const colors = getThemeColors(item.theme);
            const record = completedStudioPrompts?.[item.id];
            const isWriting = item.mode === "writing_task2";

            return (
              <Link
                key={item.id}
                href={`/studio/${item.id}`}
                id={`studio-card-${item.id}`}
                className="card"
                style={{
                  padding: 13,
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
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
                      marginBottom: 3,
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.68rem",
                        fontWeight: 900,
                        padding: "2px 7px",
                        borderRadius: 999,
                        backgroundColor: colors.bg,
                        color: colors.accent,
                        border: `1px solid ${colors.border}`,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 3,
                      }}
                    >
                      {isWriting ? <PenLine size={10} /> : <Mic size={10} />}
                      {isWriting ? "Task 2" : "Speaking"} • {item.cefrLevel}
                    </span>

                    <span
                      style={{
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        color: "var(--ink-muted)",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 3,
                      }}
                    >
                      <Clock size={11} />
                      {item.estimatedMinutes} dəq • {item.vocabCount} hədəf söz
                    </span>

                    {record && (
                      <span
                        style={{
                          fontSize: "0.68rem",
                          fontWeight: 900,
                          padding: "2px 7px",
                          borderRadius: 999,
                          backgroundColor: "var(--brand-50)",
                          color: "var(--brand-600)",
                          border: "1px solid var(--brand-100)",
                        }}
                      >
                        ✓ {record.bestScore}%
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      fontSize: "0.94rem",
                      fontWeight: 900,
                      lineHeight: 1.3,
                    }}
                  >
                    {item.titleAz}
                  </div>
                  <div
                    style={{
                      fontSize: "0.76rem",
                      fontWeight: 700,
                      color: "var(--ink-secondary)",
                      marginTop: 2,
                    }}
                  >
                    {item.topicAz} • {item.ieltsBandHintAz}
                  </div>
                </div>

                <ArrowRight
                  size={17}
                  color="var(--ink-muted)"
                  style={{ flexShrink: 0 }}
                />
              </Link>
            );
          })}

          {filtered.length === 0 && (
            <div
              className="card"
              style={{
                padding: 20,
                textAlign: "center",
                fontSize: "0.86rem",
                fontWeight: 700,
                color: "var(--ink-secondary)",
              }}
            >
              Axtarışa uyğun tapşırıq tapılmadı.
            </div>
          )}
        </div>
      </main>

      <BottomNav />
    </>
  );
}
