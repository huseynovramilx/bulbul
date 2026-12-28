"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Play,
  RefreshCw,
  Search,
  Shuffle,
  Sparkles,
  Turtle,
  Volume2,
} from "lucide-react";
import { playEnglishAudio } from "@/lib/audio";
import type { PackRegister, VocabPack } from "@/lib/packSchema";
import { buildPackSessionExercises, type PackSessionMode } from "@/lib/packs";
import type { Exercise } from "@/lib/schema";
import { getLexemeMasteryTier, type LexemeMasteryTier } from "@/lib/srs";
import { useLearnerStore } from "@/lib/store";
import { BottomNav } from "./BottomNav";
import { LessonPlayer } from "./LessonPlayer";
import { VocabIllustration } from "./VocabIllustration";

interface VocabPackClientProps {
  pack: VocabPack;
}

type TierFilter = "all" | LexemeMasteryTier;

const PAGE_SIZE = 30;

const TIER_LABELS: Record<LexemeMasteryTier, string> = {
  new: "Yeni",
  weak: "Təkrar lazımdır",
  learning: "Öyrənilir",
  strong: "Möhkəm",
};

const REGISTER_LABELS: Record<PackRegister, string> = {
  neutral: "Gündəlik",
  informal: "Danışıq",
  formal: "Rəsmi",
  academic: "Akademik",
};

const IELTS_TOPIC_LABELS_AZ: Record<string, string> = {
  agriculture: "Kənd təsərrüfatı",
  animals: "Canlı aləm",
  arts: "İncəsənət",
  business: "Biznes",
  cities: "Şəhərlər",
  crime: "Cinayətkarlıq",
  culture: "Mədəniyyət",
  data: "Statistika",
  economy: "İqtisadiyyat",
  education: "Təhsil",
  energy: "Enerji",
  environment: "Ətraf mühit",
  ethics: "Etika",
  family: "Ailə",
  finance: "Maliyyə",
  geography: "Coğrafiya",
  government: "Dövlət",
  health: "Səhiyyə",
  housing: "Mənzil",
  law: "Hüquq",
  media: "Media",
  nature: "Təbiət",
  people: "İnsanlar",
  policy: "Siyasət",
  politics: "Beynəlxalq siyasət",
  psychology: "Psixologiya",
  research: "Tədqiqat",
  science: "Elm",
  society: "Cəmiyyət",
  speaking: "Danışıq",
  technology: "Texnologiya",
  travel: "Səyahət",
  weather: "Hava",
  work: "İş",
  writing: "Yazı",
};

function getThemeColors(theme: VocabPack["theme"]) {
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

export function VocabPackClient({ pack }: VocabPackClientProps) {
  const srs = useLearnerStore((s) => s.srs);
  const [tierFilter, setTierFilter] = useState<TierFilter>("all");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [sessionState, setSessionState] = useState<{
    key: string;
    exercises: Exercise[];
  } | null>(null);

  const themeColors = getThemeColors(pack.theme);

  const counts = useMemo(() => {
    const now = new Date();
    const res: Record<LexemeMasteryTier, number> = {
      new: 0,
      weak: 0,
      learning: 0,
      strong: 0,
    };
    for (const w of pack.words) {
      res[getLexemeMasteryTier(srs[w.id], now)] += 1;
    }
    return res;
  }, [pack.words, srs]);

  const learnedCount = counts.learning + counts.strong;
  const progressPct = Math.round(
    ((counts.learning * 0.5 + counts.strong) / Math.max(1, pack.words.length)) *
      100
  );

  const filteredWords = useMemo(() => {
    const now = new Date();
    const q = query.trim().toLocaleLowerCase("az");
    return pack.words.filter((w) => {
      if (tierFilter !== "all") {
        if (getLexemeMasteryTier(srs[w.id], now) !== tierFilter) return false;
      }
      if (q) {
        return (
          w.en.toLowerCase().includes(q) ||
          w.az.toLocaleLowerCase("az").includes(q) ||
          w.collocationEn.toLowerCase().includes(q) ||
          w.collocationAz.toLocaleLowerCase("az").includes(q)
        );
      }
      return true;
    });
  }, [pack.words, srs, tierFilter, query]);

  const visibleWords = filteredWords.slice(0, visibleCount);
  const remainingCount = filteredWords.length - visibleWords.length;

  const startSession = (mode: PackSessionMode) => {
    const state = useLearnerStore.getState();
    const seed = `${pack.id}-${mode}-${Date.now()}`;
    const exercises = buildPackSessionExercises(pack, {
      srs: state.srs,
      mode,
      sessionSize: 5,
      seed,
    });
    if (exercises.length > 0) {
      setSessionState({ key: seed, exercises });
    }
  };

  if (sessionState) {
    return (
      <LessonPlayer
        key={sessionState.key}
        lessonId={`pack:${pack.id}`}
        titleAz={pack.titleAz}
        xpReward={15}
        exercises={sessionState.exercises}
        onExit={() => setSessionState(null)}
      />
    );
  }

  const now = new Date();

  return (
    <>
      <header
        className="top-stats-bar"
        style={{ gap: 10, justifyContent: "flex-start" }}
      >
        <Link
          href="/vocabulary"
          id="pack-back-to-vocab-btn"
          aria-label="Lüğətə qayıt"
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            border: "1.5px solid var(--border-card)",
            backgroundColor: "var(--bg-card)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <ArrowLeft size={18} color="var(--ink-secondary)" />
        </Link>
        <div style={{ minWidth: 0, flex: 1 }}>
          <h1
            style={{
              fontSize: "1.05rem",
              fontWeight: 900,
              lineHeight: 1.2,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {pack.titleAz}
          </h1>
          <div
            style={{
              fontSize: "0.74rem",
              fontWeight: 700,
              color: themeColors.accent,
            }}
          >
            {pack.isBonus
              ? `✨ ${pack.ieltsBandHintAz}`
              : `CEFR ${pack.cefrLevel} • ${pack.ieltsBandHintAz}`}
          </div>
        </div>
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
        {/* Mastery Summary Card */}
        <section
          className="card"
          style={{
            padding: 16,
            backgroundColor: themeColors.bg,
            borderColor: themeColors.border,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <VocabIllustration icon={pack.icon} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: "0.86rem",
                  fontWeight: 700,
                  color: "var(--ink-secondary)",
                }}
              >
                {pack.descriptionAz}
              </div>
              <div
                style={{
                  fontSize: "0.78rem",
                  fontWeight: 800,
                  color: themeColors.accent,
                  marginTop: 4,
                }}
              >
                {pack.words.length} söz • {learnedCount} öyrənilir/möhkəm •{" "}
                {progressPct}%
              </div>
            </div>
          </div>

          <div
            style={{
              width: "100%",
              height: 8,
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
                backgroundColor: themeColors.accent,
                transition: "width 0.25s ease",
              }}
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
              gap: 6,
              textAlign: "center",
            }}
          >
            {(
              [
                ["new", "Yeni", "var(--ink-secondary)"],
                ["weak", "Zəif", "var(--pomegranate-600)"],
                ["learning", "Öyrənilir", "var(--saffron-600)"],
                ["strong", "Möhkəm", "var(--brand-600)"],
              ] as const
            ).map(([key, label, color]) => (
              <div
                key={key}
                style={{
                  backgroundColor: "var(--bg-card)",
                  border: "1px solid var(--border-card)",
                  borderRadius: 10,
                  padding: "6px 4px",
                }}
              >
                <div style={{ fontSize: "1rem", fontWeight: 900, color }}>
                  {counts[key]}
                </div>
                <div
                  style={{
                    fontSize: "0.68rem",
                    fontWeight: 700,
                    color: "var(--ink-muted)",
                  }}
                >
                  {label}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <button
              type="button"
              id="pack-start-smart-btn"
              className="btn btn-primary"
              onClick={() => startSession("smart")}
            >
              <Play size={18} />
              Məşqə başla (5 söz)
            </button>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {counts.new > 0 && (
                <button
                  type="button"
                  id="pack-start-new-btn"
                  className="chip-pill"
                  style={{ flex: 1, justifyContent: "center", minHeight: 38 }}
                  onClick={() => startSession("learn_new")}
                >
                  <Sparkles size={14} />
                  <span>Yeni sözlər ({counts.new})</span>
                </button>
              )}

              {counts.weak > 0 && (
                <button
                  type="button"
                  id="pack-start-weak-btn"
                  className="chip-pill"
                  style={{
                    flex: 1,
                    justifyContent: "center",
                    minHeight: 38,
                    color: "var(--pomegranate-600)",
                    borderColor: "var(--pomegranate-100)",
                  }}
                  onClick={() => startSession("weak")}
                >
                  <RefreshCw size={14} />
                  <span>Zəif sözlər ({counts.weak})</span>
                </button>
              )}

              <button
                type="button"
                id="pack-start-mixed-btn"
                className="chip-pill"
                style={{ flex: 1, justifyContent: "center", minHeight: 38 }}
                onClick={() => startSession("mixed")}
              >
                <Shuffle size={14} />
                <span>Qarışıq məşq</span>
              </button>
            </div>
          </div>
        </section>

        {/* Search */}
        <div style={{ position: "relative" }}>
          <Search
            size={18}
            color="var(--ink-muted)"
            style={{ position: "absolute", left: 14, top: 15 }}
          />
          <input
            id="pack-search-input"
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Paketdə söz və ya birləşmə axtar..."
            className="lesson-input"
            style={{ minHeight: 48, paddingLeft: 40, fontSize: "0.95rem" }}
          />
        </div>

        {/* Mastery Filter Chips */}
        <div
          className="chip-scroller"
          role="group"
          aria-label="Mənimsəmə vəziyyəti filtri"
        >
          {(
            [
              ["all", "Hamısı"],
              ["new", `Yeni (${counts.new})`],
              ["weak", `Zəif (${counts.weak})`],
              ["learning", `Öyrənilir (${counts.learning})`],
              ["strong", `Möhkəm (${counts.strong})`],
            ] as Array<[TierFilter, string]>
          ).map(([key, label]) => {
            const active = tierFilter === key;
            return (
              <button
                key={key}
                type="button"
                id={`pack-filter-${key}`}
                className="chip-pill"
                aria-pressed={active}
                onClick={(e) => {
                  setTierFilter(key);
                  setVisibleCount(PAGE_SIZE);
                  e.currentTarget.scrollIntoView({
                    block: "nearest",
                    inline: "nearest",
                  });
                }}
              >
                {active && <Check size={13} strokeWidth={3} />}
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {filteredWords.length === 0 ? (
          <div
            className="card"
            style={{ textAlign: "center", color: "var(--ink-secondary)" }}
          >
            Bu filtrə uyğun söz tapılmadı.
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
              Göstərilir: {visibleWords.length} / {filteredWords.length}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {visibleWords.map((word) => {
                const tier = getLexemeMasteryTier(srs[word.id], now);
                const masteryLabel = TIER_LABELS[tier];
                const registerLabel = REGISTER_LABELS[word.register];

                return (
                  <article
                    key={word.id}
                    className="card"
                    style={{
                      padding: 14,
                      display: "flex",
                      gap: 12,
                      alignItems: "flex-start",
                    }}
                  >
                    <VocabIllustration icon={word.icon} />
                    <div style={{ flex: 1, minWidth: 0 }}>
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
                            style={{ fontSize: "1.05rem", fontWeight: 900 }}
                          >
                            {word.en}
                          </strong>{" "}
                          <span
                            style={{
                              fontSize: "0.82rem",
                              color: "var(--ink-muted)",
                              fontWeight: 600,
                            }}
                          >
                            {word.ipa}
                          </span>
                        </div>

                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            flexWrap: "wrap",
                          }}
                        >
                          <span
                            style={{
                              fontSize: "0.68rem",
                              fontWeight: 800,
                              padding: "2px 7px",
                              borderRadius: 999,
                              backgroundColor:
                                word.register === "academic"
                                  ? "var(--lapis-50)"
                                  : word.register === "formal"
                                  ? "var(--plum-50)"
                                  : "var(--bg-subtle)",
                              color:
                                word.register === "academic"
                                  ? "var(--lapis-600)"
                                  : word.register === "formal"
                                  ? "var(--plum-600)"
                                  : "var(--ink-secondary)",
                            }}
                          >
                            {registerLabel}
                          </span>

                          <span
                            style={{
                              fontSize: "0.7rem",
                              fontWeight: 800,
                              padding: "2px 8px",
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
                        {word.az}
                      </div>

                      <div
                        style={{
                          fontSize: "0.78rem",
                          color: "var(--saffron-600)",
                          fontWeight: 700,
                          marginTop: 4,
                        }}
                      >
                        🔊 {word.phoneticHintAz}
                      </div>

                      <div
                        style={{
                          marginTop: 6,
                          padding: "5px 8px",
                          borderRadius: 8,
                          backgroundColor: "var(--bg-subtle)",
                          fontSize: "0.78rem",
                          fontWeight: 700,
                          color: "var(--ink-primary)",
                        }}
                      >
                        Birləşmə: <strong>{word.collocationEn}</strong> —{" "}
                        {word.collocationAz}
                      </div>

                      <div
                        style={{
                          fontSize: "0.82rem",
                          color: "var(--ink-secondary)",
                          marginTop: 6,
                        }}
                      >
                        «{word.exampleEn}» — {word.exampleAz}
                      </div>

                      {word.ieltsTopics && word.ieltsTopics.length > 0 && (
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: 5,
                            marginTop: 6,
                          }}
                        >
                          {word.ieltsTopics.map((topic) => (
                            <span
                              key={topic}
                              style={{
                                fontSize: "0.66rem",
                                fontWeight: 800,
                                padding: "2px 7px",
                                borderRadius: 999,
                                backgroundColor: "var(--brand-50)",
                                color: "var(--brand-600)",
                                border: "1px solid var(--brand-100)",
                              }}
                            >
                              IELTS · {IELTS_TOPIC_LABELS_AZ[topic] ?? topic}
                            </span>
                          ))}
                        </div>
                      )}

                      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                        <button
                          type="button"
                          className="audio-btn"
                          style={{ padding: "5px 10px", fontSize: "0.78rem" }}
                          onClick={() => playEnglishAudio(word.en)}
                        >
                          <Volume2 size={14} /> Söz
                        </button>
                        <button
                          type="button"
                          className="audio-btn turtle"
                          style={{ padding: "5px 10px", fontSize: "0.78rem" }}
                          onClick={() =>
                            playEnglishAudio(word.exampleEn, { slow: true })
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
                id="pack-load-more-btn"
                className="btn btn-secondary"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              >
                Daha çox göstər (+{Math.min(PAGE_SIZE, remainingCount)})
              </button>
            )}
          </>
        )}
      </main>

      <BottomNav />
    </>
  );
}
