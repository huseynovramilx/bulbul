"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Dumbbell,
  Flame,
  Gem,
  GraduationCap,
  Headphones,
  Lock,
  Mic,
  PenLine,
  Share2,
  Shield,
  Zap,
} from "lucide-react";
import { CEFR_TIER_GROUPS, UNITS, isLessonUnlocked } from "@/lib/curriculum";
import { computeLearnerLevel } from "@/lib/levels";
import {
  getRecommendedPacksForCefr,
  TOTAL_PACK_WORDS,
  VOCAB_PACK_CATALOG,
} from "@/lib/packs";
import {
  getRecommendedReadingsForCefr,
  READING_CATALOG,
} from "@/lib/readings";
import {
  getRecommendedStudioPromptsForCefr,
  STUDIO_CATALOG,
} from "@/lib/studio";
import type { CefrLevel, GrammarTip } from "@/lib/schema";
import {
  computeLiveStreak,
  STREAK_FREEZE_COST_GEMS,
  getLocalDateKey,
  useLearnerStore,
} from "@/lib/store";
import { getLexemeMasteryTier, selectWeakLexemeIds } from "@/lib/srs";
import { playCorrectSfx, playTapSfx } from "@/lib/audio";
import { BulbulMascot } from "@/components/BulbulMascot";
import { BottomNav } from "@/components/BottomNav";
import { GrammarTipDrawer } from "@/components/GrammarTipDrawer";
import { LevelProgressCard } from "@/components/LevelProgressCard";
import { StreakShareModal } from "@/components/StreakShareModal";
import { VocabIllustration } from "@/components/VocabIllustration";

const CEFR_STAGE_STYLE: Record<
  CefrLevel,
  { className: string; color: string; pillBg: string; pillBorder: string }
> = {
  A1: {
    className: "",
    color: "var(--brand-600)",
    pillBg: "var(--brand-50)",
    pillBorder: "var(--brand-100)",
  },
  A2: {
    className: "a2",
    color: "var(--saffron-600)",
    pillBg: "var(--saffron-50)",
    pillBorder: "var(--saffron-100)",
  },
  B1: {
    className: "b1",
    color: "var(--pomegranate-600)",
    pillBg: "var(--pomegranate-50)",
    pillBorder: "var(--pomegranate-100)",
  },
  B2: {
    className: "b2",
    color: "var(--lapis-600)",
    pillBg: "var(--lapis-50)",
    pillBorder: "var(--border-card)",
  },
};

export default function LearnPage() {
  const router = useRouter();

  const totalXp = useLearnerStore((s) => s.totalXp);
  const dailyGoalXp = useLearnerStore((s) => s.dailyGoalXp);
  const dailyXpHistory = useLearnerStore((s) => s.dailyXpHistory);
  const currentStreak = useLearnerStore((s) => s.currentStreak);
  const lastActiveDate = useLearnerStore((s) => s.lastActiveDate);
  const gems = useLearnerStore((s) => s.gems);
  const streakFreezes = useLearnerStore((s) => s.streakFreezes);
  const levelScale = useLearnerStore((s) => s.levelScale);
  const unlockedUnit = useLearnerStore((s) => s.unlockedUnit);
  const completedLessons = useLearnerStore((s) => s.completedLessons);
  const completedReadings = useLearnerStore((s) => s.completedReadings);
  const completedStudioPrompts = useLearnerStore(
    (s) => s.completedStudioPrompts
  );
  const srs = useLearnerStore((s) => s.srs);
  const soundEnabled = useLearnerStore((s) => s.soundEnabled);
  const setLevelScale = useLearnerStore((s) => s.setLevelScale);
  const purchaseStreakFreeze = useLearnerStore((s) => s.purchaseStreakFreeze);

  const liveStreak = computeLiveStreak({
    currentStreak,
    lastActiveDate,
    streakFreezes,
  });

  const [activeTip, setActiveTip] = useState<{
    tip: GrammarTip;
    unitNumber: number;
  } | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [freezeToast, setFreezeToast] = useState<string | null>(null);
  const [selectedTier, setSelectedTier] = useState<"all" | CefrLevel>("all");

  const completedIds = useMemo(
    () => Object.keys(completedLessons),
    [completedLessons]
  );

  const levelInfo = useMemo(
    () =>
      computeLearnerLevel({
        completedLessons: completedIds,
        unlockedUnit,
        scale: levelScale,
        srs,
        completedReadings,
        completedStudioPrompts,
      }),
    [
      completedIds,
      unlockedUnit,
      levelScale,
      srs,
      completedReadings,
      completedStudioPrompts,
    ]
  );

  const handleToggleScale = () => {
    playTapSfx(soundEnabled);
    setLevelScale(levelScale === "cefr" ? "ielts" : "cefr");
  };

  const todayKey = getLocalDateKey();
  const todayXp = dailyXpHistory[todayKey] ?? 0;
  const goalPct = Math.min(
    100,
    Math.round((todayXp / Math.max(1, dailyGoalXp)) * 100)
  );

  const weakLexemeIds = useMemo(
    () => selectWeakLexemeIds(srs, new Date(), 20),
    [srs]
  );

  const recommendedPacks = useMemo(
    () => getRecommendedPacksForCefr(levelInfo.cefrLevel, 3),
    [levelInfo.cefrLevel]
  );

  const recommendedReadings = useMemo(
    () => getRecommendedReadingsForCefr(levelInfo.cefrLevel, 2),
    [levelInfo.cefrLevel]
  );

  const completedReadingsCount = useMemo(
    () => Object.keys(completedReadings ?? {}).length,
    [completedReadings]
  );

  const recommendedStudioPrompts = useMemo(
    () => getRecommendedStudioPromptsForCefr(levelInfo.cefrLevel, 2),
    [levelInfo.cefrLevel]
  );

  const completedStudioCount = useMemo(
    () => Object.keys(completedStudioPrompts ?? {}).length,
    [completedStudioPrompts]
  );

  const nextActiveLessonId = useMemo(() => {
    for (const unit of UNITS) {
      for (const lesson of unit.lessons) {
        const unlocked = isLessonUnlocked(
          lesson.id,
          completedIds,
          unlockedUnit
        );
        if (unlocked && !completedLessons[lesson.id]) {
          return lesson.id;
        }
      }
    }
    return "1-1";
  }, [completedIds, completedLessons, unlockedUnit]);

  const handleBuyFreeze = () => {
    const ok = purchaseStreakFreeze();
    if (ok) {
      playCorrectSfx(soundEnabled);
      setFreezeToast("✓ Yeni Seriya Qoruyucusu aktivləşdirildi!");
    } else {
      playTapSfx(soundEnabled);
      setFreezeToast(
        `Kifayət qədər daş yoxdur (${STREAK_FREEZE_COST_GEMS} 💎 lazımdır).`
      );
    }
    setTimeout(() => setFreezeToast(null), 2800);
  };

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (goalPct / 100) * circumference;

  return (
    <>
      {/* Sticky Top Header */}
      <header className="top-stats-bar" style={{ gap: 6, flexWrap: "wrap" }}>
        <button
          type="button"
          id="header-streak-btn"
          className="stat-pill"
          style={{
            cursor: "pointer",
            color: "var(--saffron-600)",
            padding: "5px 9px",
            fontSize: "0.82rem",
          }}
          onClick={() => {
            playTapSfx(soundEnabled);
            setShareOpen(true);
          }}
          title="Seriyanı paylaş"
        >
          <Flame size={15} color="var(--saffron-500)" fill="var(--saffron-500)" />
          <span>{liveStreak}</span>
          <Share2 size={12} style={{ marginLeft: 1, opacity: 0.7 }} />
        </button>

        <button
          type="button"
          id="header-level-btn"
          className="stat-pill"
          style={{
            cursor: "pointer",
            color: "var(--brand-600)",
            backgroundColor: "var(--brand-50)",
            borderColor: "var(--brand-500)",
            padding: "5px 9px",
            fontSize: "0.81rem",
          }}
          onClick={handleToggleScale}
          aria-label={`${levelInfo.shortBadge} — şkalanı dəyiş`}
          title="Səviyyə şkalasını dəyiş (A1–B2 / IELTS)"
        >
          <GraduationCap
            size={15}
            color="var(--brand-500)"
            aria-hidden="true"
          />
          <span>{levelInfo.shortBadge}</span>
        </button>

        <div
          className="stat-pill"
          style={{
            color: "var(--pomegranate-600)",
            padding: "5px 9px",
            fontSize: "0.82rem",
          }}
        >
          <Gem size={14} color="var(--pomegranate-500)" />
          <span>{gems}</span>
        </div>

        <div
          className="stat-pill"
          style={{
            color: "var(--brand-600)",
            padding: "5px 9px",
            fontSize: "0.82rem",
          }}
        >
          <Zap size={14} color="var(--brand-500)" fill="var(--brand-500)" />
          <span>{totalXp} XP</span>
        </div>
      </header>

      <main
        style={{
          flex: 1,
          padding: "16px 16px 26px",
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        {/* Daily Goal Ring + Streak Freeze Card */}
        <section
          className="card"
          style={{
            padding: 15,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                position: "relative",
                width: 64,
                height: 64,
                flexShrink: 0,
              }}
            >
              <svg width="64" height="64" viewBox="0 0 64 64">
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  stroke="var(--bg-muted)"
                  strokeWidth="6"
                  fill="none"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  stroke="var(--brand-500)"
                  strokeWidth="6"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 32 32)"
                  style={{ transition: "stroke-dashoffset 0.4s ease" }}
                />
              </svg>
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.78rem",
                  fontWeight: 900,
                  color: "var(--brand-600)",
                }}
              >
                {goalPct >= 100 ? <Check size={20} /> : `${goalPct}%`}
              </div>
            </div>

            <div style={{ flex: 1 }}>
              <div style={{ fontSize: "0.98rem", fontWeight: 900 }}>
                {goalPct >= 100
                  ? "Gündəlik hədəf tamamlandı! 🎉"
                  : "Gündəlik XP Hədəfi"}
              </div>
              <div
                style={{
                  fontSize: "0.85rem",
                  fontWeight: 700,
                  color: "var(--ink-secondary)",
                }}
              >
                Bu gün: {todayXp} / {dailyGoalXp} XP
              </div>
            </div>
          </div>

          {/* Smooth English Level (A1-C2 / IELTS) Progress Bar */}
          <LevelProgressCard
            levelInfo={levelInfo}
            onToggleScale={handleToggleScale}
            embedded
          />

          {/* Streak Freeze (Seriya Qoruyucusu) Bar */}
          <div
            style={{
              padding: "9px 12px",
              borderRadius: 12,
              backgroundColor: "var(--bg-subtle)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Shield size={18} color="var(--brand-500)" />
              <div>
                <div style={{ fontSize: "0.83rem", fontWeight: 800 }}>
                  Seriya Qoruyucusu: {streakFreezes} aktiv
                </div>
                <div
                  style={{ fontSize: "0.73rem", color: "var(--ink-secondary)" }}
                >
                  1 buraxılan gündə seriyanı qoruyur
                </div>
              </div>
            </div>

            <button
              type="button"
              id="buy-streak-freeze-btn"
              onClick={handleBuyFreeze}
              style={{
                padding: "6px 11px",
                borderRadius: 10,
                border: "1.5px solid var(--brand-500)",
                backgroundColor: "var(--bg-card)",
                color: "var(--brand-600)",
                fontSize: "0.78rem",
                fontWeight: 900,
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              + Al ({STREAK_FREEZE_COST_GEMS} 💎)
            </button>
          </div>

          {freezeToast && (
            <div
              style={{
                fontSize: "0.8rem",
                fontWeight: 800,
                color: "var(--brand-600)",
                textAlign: "center",
              }}
            >
              {freezeToast}
            </div>
          )}
        </section>

        {/* SRS Weak Words Practice CTA ("Zəif sözləri təkrarla") */}
        <Link
          href="/practice"
          id="weak-words-practice-btn"
          className="card"
          style={{
            padding: "13px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            backgroundColor: "var(--saffron-50)",
            borderColor: "var(--saffron-500)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: "var(--saffron-500)",
                color: "#fff",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Dumbbell size={20} />
            </div>
            <div>
              <div
                style={{
                  fontSize: "0.96rem",
                  fontWeight: 900,
                  color: "var(--saffron-600)",
                }}
              >
                Zəif sözləri təkrarla
              </div>
              <div
                style={{
                  fontSize: "0.8rem",
                  fontWeight: 700,
                  color: "var(--ink-secondary)",
                }}
              >
                {weakLexemeIds.length > 0
                  ? `${weakLexemeIds.length} söz SM-2 təkrarı gözləyir`
                  : "Ağıllı SM-2 aralığı ilə sürətli məşq (+15 XP)"}
              </div>
            </div>
          </div>

          <span
            style={{
              padding: "5px 11px",
              borderRadius: 999,
              backgroundColor: "var(--saffron-500)",
              color: "#fff",
              fontSize: "0.76rem",
              fontWeight: 900,
              flexShrink: 0,
            }}
          >
            Başla
          </span>
        </Link>

        {/* Recommended Thematic Vocabulary Packs for Current Level */}
        <section
          className="card"
          style={{
            padding: 14,
            display: "flex",
            flexDirection: "column",
            gap: 10,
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
            <div>
              <h2 style={{ fontSize: "0.96rem", fontWeight: 900 }}>
                Səviyyənə Uyğun Söz Paketləri
              </h2>
              <div
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  color: "var(--ink-secondary)",
                }}
              >
                {VOCAB_PACK_CATALOG.length} tematik paket • +{TOTAL_PACK_WORDS}{" "}
                əlavə söz
              </div>
            </div>

            <Link
              href="/vocabulary"
              id="learn-all-packs-link"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                fontSize: "0.78rem",
                fontWeight: 900,
                color: "var(--brand-600)",
                flexShrink: 0,
              }}
            >
              Lüğət <ArrowRight size={14} />
            </Link>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {recommendedPacks.map((pack) => {
              const now = new Date();
              let learned = 0;
              let strong = 0;
              for (const id of pack.wordIds) {
                const tier = getLexemeMasteryTier(srs[id], now);
                if (tier === "strong") {
                  strong += 1;
                  learned += 1;
                } else if (tier === "learning") {
                  learned += 1;
                }
              }
              const pct = Math.round(
                (((learned - strong) * 0.5 + strong) /
                  Math.max(1, pack.wordCount)) *
                  100
              );

              return (
                <Link
                  key={pack.id}
                  href={`/vocabulary/pack/${pack.id}`}
                  id={`learn-rec-pack-${pack.id}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "10px 11px",
                    borderRadius: 12,
                    backgroundColor: "var(--bg-subtle)",
                    border: "1px solid var(--border-card)",
                  }}
                >
                  <VocabIllustration icon={pack.icon} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        marginBottom: 2,
                      }}
                    >
                      <span
                        style={{
                          fontSize: "0.66rem",
                          fontWeight: 900,
                          padding: "1px 6px",
                          borderRadius: 999,
                          backgroundColor: "var(--brand-50)",
                          color: "var(--brand-600)",
                          border: "1px solid var(--brand-100)",
                        }}
                      >
                        CEFR {pack.cefrLevel}
                      </span>
                      <span
                        style={{
                          fontSize: "0.7rem",
                          fontWeight: 700,
                          color: "var(--ink-muted)",
                        }}
                      >
                        {learned} / {pack.wordCount} söz
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: "0.88rem",
                        fontWeight: 900,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {pack.titleAz}
                    </div>
                    <div
                      style={{
                        width: "100%",
                        height: 5,
                        borderRadius: 999,
                        backgroundColor: "rgba(11, 36, 48, 0.08)",
                        marginTop: 5,
                        overflow: "hidden",
                      }}
                      aria-hidden="true"
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: "100%",
                          borderRadius: 999,
                          backgroundColor: "var(--brand-500)",
                        }}
                      />
                    </div>
                  </div>
                  <ChevronRight
                    size={16}
                    color="var(--ink-muted)"
                    style={{ flexShrink: 0 }}
                  />
                </Link>
              );
            })}
          </div>
        </section>

        {/* Recommended IELTS Reading & Listening Passages */}
        <section
          className="card"
          style={{
            padding: 14,
            display: "flex",
            flexDirection: "column",
            gap: 10,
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
            <div>
              <h2 style={{ fontSize: "0.96rem", fontWeight: 900 }}>
                Oxu və Dinləmə Mətnləri (IELTS)
              </h2>
              <div
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  color: "var(--ink-secondary)",
                }}
              >
                {READING_CATALOG.length} mətn • {completedReadingsCount}{" "}
                tamamlanıb
              </div>
            </div>

            <Link
              href="/reading"
              id="learn-all-readings-link"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                fontSize: "0.78rem",
                fontWeight: 900,
                color: "var(--brand-600)",
                flexShrink: 0,
              }}
            >
              Hamısı <ArrowRight size={14} />
            </Link>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {recommendedReadings.map((passage) => {
              const record = completedReadings[passage.id];
              return (
                <Link
                  key={passage.id}
                  href={`/reading/${passage.id}`}
                  id={`learn-rec-reading-${passage.id}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "10px 11px",
                    borderRadius: 12,
                    backgroundColor: "var(--bg-subtle)",
                    border: "1px solid var(--border-card)",
                  }}
                >
                  <VocabIllustration icon={passage.icon} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        flexWrap: "wrap",
                        marginBottom: 2,
                      }}
                    >
                      <span
                        style={{
                          fontSize: "0.66rem",
                          fontWeight: 900,
                          padding: "1px 6px",
                          borderRadius: 999,
                          backgroundColor: "var(--lapis-50)",
                          color: "var(--lapis-600)",
                          border: "1px solid var(--border-card)",
                        }}
                      >
                        CEFR {passage.cefrLevel}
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
                        <Headphones size={11} />
                        {passage.estimatedMinutes} dəq • {passage.questionCount}{" "}
                        sual
                      </span>
                      {record && (
                        <span
                          style={{
                            fontSize: "0.66rem",
                            fontWeight: 900,
                            padding: "1px 6px",
                            borderRadius: 999,
                            backgroundColor: "var(--brand-50)",
                            color: "var(--brand-600)",
                            border: "1px solid var(--brand-100)",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 3,
                          }}
                        >
                          <CheckCircle2 size={10} />
                          {record.bestAccuracy}%
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: "0.88rem",
                        fontWeight: 900,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {passage.titleAz}
                    </div>
                    <div
                      style={{
                        fontSize: "0.74rem",
                        fontWeight: 700,
                        color: "var(--ink-secondary)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        marginTop: 1,
                      }}
                    >
                      {passage.ieltsBandHintAz} • {passage.summaryAz}
                    </div>
                  </div>
                  <ChevronRight
                    size={16}
                    color="var(--ink-muted)"
                    style={{ flexShrink: 0 }}
                  />
                </Link>
              );
            })}
          </div>
        </section>

        {/* Recommended IELTS Writing & Speaking Studio Prompts */}
        <section
          className="card"
          style={{
            padding: 14,
            display: "flex",
            flexDirection: "column",
            gap: 10,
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
            <div>
              <h2 style={{ fontSize: "0.96rem", fontWeight: 900 }}>
                IELTS Yazı və Danışıq Studiyası
              </h2>
              <div
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  color: "var(--ink-secondary)",
                }}
              >
                {STUDIO_CATALOG.length} tapşırıq (IELTS 4.5–6.0) •{" "}
                {completedStudioCount} tamamlanıb
              </div>
            </div>

            <Link
              href="/studio"
              id="learn-all-studio-link"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                fontSize: "0.78rem",
                fontWeight: 900,
                color: "var(--brand-600)",
                flexShrink: 0,
              }}
            >
              Hamısı <ArrowRight size={14} />
            </Link>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {recommendedStudioPrompts.map((item) => {
              const record = completedStudioPrompts?.[item.id];
              const isWriting = item.mode === "writing_task2";
              return (
                <Link
                  key={item.id}
                  href={`/studio/${item.id}`}
                  id={`learn-rec-studio-${item.id}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "10px 11px",
                    borderRadius: 12,
                    backgroundColor: "var(--bg-subtle)",
                    border: "1px solid var(--border-card)",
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
                        marginBottom: 2,
                      }}
                    >
                      <span
                        style={{
                          fontSize: "0.66rem",
                          fontWeight: 900,
                          padding: "1px 6px",
                          borderRadius: 999,
                          backgroundColor: isWriting
                            ? "var(--lapis-50)"
                            : "var(--saffron-50)",
                          color: isWriting
                            ? "var(--lapis-600)"
                            : "var(--saffron-600)",
                          border: "1px solid var(--border-card)",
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
                        }}
                      >
                        {item.estimatedMinutes} dəq • {item.vocabCount} hədəf söz
                      </span>
                      {record && (
                        <span
                          style={{
                            fontSize: "0.66rem",
                            fontWeight: 900,
                            padding: "1px 6px",
                            borderRadius: 999,
                            backgroundColor: "var(--brand-50)",
                            color: "var(--brand-600)",
                            border: "1px solid var(--brand-100)",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 3,
                          }}
                        >
                          <CheckCircle2 size={10} />
                          {record.bestScore}%
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: "0.88rem",
                        fontWeight: 900,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {item.titleAz}
                    </div>
                    <div
                      style={{
                        fontSize: "0.74rem",
                        fontWeight: 700,
                        color: "var(--ink-secondary)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        marginTop: 1,
                      }}
                    >
                      {item.topicAz} • {item.ieltsBandHintAz}
                    </div>
                  </div>
                  <ChevronRight
                    size={16}
                    color="var(--ink-muted)"
                    style={{ flexShrink: 0 }}
                  />
                </Link>
              );
            })}
          </div>
        </section>

        {/* Dynamic Units Journey Timeline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 10,
            marginBottom: -6,
          }}
        >
          <h1 style={{ fontSize: "1.12rem", fontWeight: 900 }}>
            Tədris Yolu (Bölmə 1–{UNITS.length})
          </h1>

          <div
            className="chip-scroller"
            role="group"
            aria-label="CEFR səviyyə mərhələsi filtri"
          >
            <button
              type="button"
              id="learn-tier-filter-all"
              className="chip-pill"
              aria-pressed={selectedTier === "all"}
              onClick={(e) => {
                playTapSfx(soundEnabled);
                setSelectedTier("all");
                e.currentTarget.scrollIntoView({
                  block: "nearest",
                  inline: "nearest",
                });
              }}
            >
              {selectedTier === "all" && <Check size={13} strokeWidth={3} />}
              <span>Hamısı (1–{UNITS.length})</span>
            </button>

            {CEFR_TIER_GROUPS.map((group) => {
              const active = selectedTier === group.cefrLevel;
              return (
                <button
                  key={group.cefrLevel}
                  type="button"
                  id={`learn-tier-filter-${group.cefrLevel}`}
                  className="chip-pill"
                  aria-pressed={active}
                  onClick={(e) => {
                    playTapSfx(soundEnabled);
                    setSelectedTier(group.cefrLevel);
                    e.currentTarget.scrollIntoView({
                      block: "nearest",
                      inline: "nearest",
                    });
                  }}
                >
                  {active && <Check size={13} strokeWidth={3} />}
                  <span>
                    {group.cefrLevel} • {group.nameAz} ({group.firstUnitNumber}–
                    {group.lastUnitNumber})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {(selectedTier === "all"
          ? CEFR_TIER_GROUPS
          : CEFR_TIER_GROUPS.filter((g) => g.cefrLevel === selectedTier)
        ).map((group) => {
          const creditedInTier = group.units.reduce((sum, u) => {
            const bypassed = u.number < unlockedUnit;
            return (
              sum +
              u.lessons.filter((l) => bypassed || Boolean(completedLessons[l.id]))
                .length
            );
          }, 0);

          const stageStyle = CEFR_STAGE_STYLE[group.cefrLevel];

          return (
            <div
              key={group.cefrLevel}
              style={{ display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div
                className={`cefr-stage-card ${stageStyle.className}`.trim()}
              >
                <div>
                  <div
                    style={{
                      fontSize: "0.73rem",
                      fontWeight: 900,
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      color: stageStyle.color,
                    }}
                  >
                    CEFR {group.cefrLevel} — {group.nameAz}
                  </div>
                  <div
                    style={{
                      fontSize: "0.86rem",
                      fontWeight: 800,
                      color: "var(--ink-primary)",
                      marginTop: 1,
                    }}
                  >
                    {group.ieltsRangeAz} • Bölmə {group.firstUnitNumber}–
                    {group.lastUnitNumber}
                  </div>
                </div>

                <span
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 900,
                    padding: "4px 10px",
                    borderRadius: 999,
                    backgroundColor: stageStyle.pillBg,
                    color: stageStyle.color,
                    border: `1px solid ${stageStyle.pillBorder}`,
                    flexShrink: 0,
                  }}
                >
                  {creditedInTier} / {group.totalLessons} dərs
                </span>
              </div>

              {group.units.map((unit) => (
                <section
                  key={unit.id}
                  style={{ display: "flex", flexDirection: "column" }}
                >
                  {/* Unit Chapter Banner */}
                  <div className={`unit-banner ${unit.theme}`}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        justifyContent: "space-between",
                        gap: 10,
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontSize: "0.76rem",
                            fontWeight: 900,
                            textTransform: "uppercase",
                            letterSpacing: "0.05em",
                            opacity: 0.9,
                          }}
                        >
                          Bölmə {unit.number} • CEFR {unit.cefrLevel} • {unit.titleEn}
                        </div>
                        <h2
                          style={{
                            fontSize: "1.28rem",
                            fontWeight: 900,
                            lineHeight: 1.2,
                          }}
                        >
                          {unit.titleAz}
                        </h2>
                      </div>

                      <button
                        type="button"
                        id={`grammar-tip-unit-${unit.number}-btn`}
                        onClick={() => {
                          playTapSfx(soundEnabled);
                          setActiveTip({
                            tip: unit.grammarTip,
                            unitNumber: unit.number,
                          });
                        }}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "8px 12px",
                          borderRadius: 11,
                          border: "1.5px solid rgba(255,255,255,0.48)",
                          backgroundColor: "rgba(255,255,255,0.16)",
                          color: "#ffffff",
                          fontSize: "0.8rem",
                          fontWeight: 800,
                          cursor: "pointer",
                          flexShrink: 0,
                        }}
                      >
                        <BookOpen size={15} />
                        Qrammatika İpucu
                      </button>
                    </div>

                    <p style={{ fontSize: "0.86rem", fontWeight: 600, opacity: 0.94 }}>
                      {unit.descriptionAz}
                    </p>
                  </div>

                  {/* Vertical Connected Journey Timeline */}
                  <div className="journey-timeline">
                    {unit.lessons.map((lesson) => {
                      const record = completedLessons[lesson.id];
                      const isCompleted = Boolean(record);
                      const unlocked = isLessonUnlocked(
                        lesson.id,
                        completedIds,
                        unlockedUnit
                      );
                      const isCurrent = lesson.id === nextActiveLessonId;
                      const displayNumber = lesson.id.replace("-", ".");

                      return (
                        <div key={lesson.id} className="journey-row">
                          {/* Spine Milestone Marker */}
                          <div
                            className={`journey-marker ${
                              isCompleted
                                ? "completed"
                                : isCurrent
                                ? "current"
                                : unlocked
                                ? `unlocked ${unit.theme}`
                                : ""
                            }`}
                            aria-hidden="true"
                          >
                            {isCompleted ? (
                              <Check size={20} strokeWidth={3} />
                            ) : !unlocked ? (
                              <Lock size={17} />
                            ) : lesson.isReview ? (
                              <Award size={20} />
                            ) : (
                              displayNumber
                            )}
                          </div>

                          {/* Structured Lesson Card */}
                          <button
                            type="button"
                            id={`lesson-node-${lesson.id}`}
                            disabled={!unlocked}
                            onClick={() => {
                              playTapSfx(soundEnabled);
                              router.push(`/lesson/${lesson.id}`);
                            }}
                            className={`journey-card ${
                              isCurrent
                                ? "active-card"
                                : lesson.isReview && unlocked
                                ? "checkpoint-card"
                                : ""
                            }`}
                          >
                            <div
                              style={{
                                display: "flex",
                                alignItems: "flex-start",
                                justifyContent: "space-between",
                                gap: 10,
                                width: "100%",
                              }}
                            >
                              <div style={{ flex: 1 }}>
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 7,
                                    flexWrap: "wrap",
                                  }}
                                >
                                  <span
                                    style={{
                                      fontSize: "0.75rem",
                                      fontWeight: 900,
                                      color: isCurrent
                                        ? "var(--brand-600)"
                                        : lesson.isReview
                                        ? "var(--saffron-600)"
                                        : "var(--ink-muted)",
                                      textTransform: "uppercase",
                                      letterSpacing: "0.03em",
                                    }}
                                  >
                                    {lesson.isReview
                                      ? `Bölmə Sınağı • ${displayNumber}`
                                      : `Dərs ${displayNumber}`}
                                  </span>

                                  {record && (
                                    <span
                                      style={{
                                        fontSize: "0.72rem",
                                        fontWeight: 800,
                                        padding: "1px 7px",
                                        borderRadius: 999,
                                        backgroundColor: "var(--saffron-100)",
                                        color: "var(--saffron-600)",
                                      }}
                                    >
                                      ✓ {record.bestAccuracy}%
                                    </span>
                                  )}
                                </div>

                                <div
                                  style={{
                                    fontSize: "1.04rem",
                                    fontWeight: 900,
                                    color: "var(--ink-primary)",
                                    marginTop: 2,
                                  }}
                                >
                                  {lesson.titleAz}
                                </div>

                                <div
                                  style={{
                                    fontSize: "0.82rem",
                                    fontWeight: 600,
                                    color: "var(--ink-secondary)",
                                    marginTop: 2,
                                  }}
                                >
                                  {lesson.subtitleAz}
                                </div>
                              </div>

                              {isCurrent ? (
                                <BulbulMascot pose="idle" size={58} />
                              ) : (
                                <div
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                    fontSize: "0.78rem",
                                    fontWeight: 800,
                                    color: unlocked
                                      ? "var(--brand-600)"
                                      : "var(--ink-muted)",
                                    flexShrink: 0,
                                    marginTop: 2,
                                  }}
                                >
                                  <span>+{lesson.xpReward} XP</span>
                                  {unlocked && <ChevronRight size={16} />}
                                </div>
                              )}
                            </div>

                            {isCurrent && (
                              <div
                                style={{
                                  marginTop: 4,
                                  padding: "9px 14px",
                                  borderRadius: 10,
                                  backgroundColor: "var(--brand-500)",
                                  color: "#ffffff",
                                  fontSize: "0.88rem",
                                  fontWeight: 800,
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  width: "100%",
                                }}
                              >
                                <span>Dərsə başla (+{lesson.xpReward} XP)</span>
                                <ArrowRight size={17} />
                              </div>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          );
        })}
      </main>

      <BottomNav />

      <GrammarTipDrawer
        tip={activeTip?.tip ?? null}
        unitNumber={activeTip?.unitNumber}
        onClose={() => setActiveTip(null)}
      />

      <StreakShareModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        stats={{
          streakDays: liveStreak,
          totalXp,
          completedLessonsCount: completedIds.length,
          levelBadge: levelInfo.shortBadge,
        }}
      />
    </>
  );
}
