"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Clock,
  Compass,
  Sparkles,
  Volume2,
} from "lucide-react";
import { BulbulMascot } from "@/components/BulbulMascot";
import {
  computeLiveStreak,
  type DailyGoalMinutes,
  GOAL_MINUTES_TO_XP,
  useLearnerStore,
} from "@/lib/store";
import { playTapSfx } from "@/lib/audio";
import { initAnalytics, trackEvent } from "@/lib/analytics";
import { PLACEMENT_TEST } from "@/lib/curriculum";
import { computeLearnerLevel } from "@/lib/levels";

const DAILY_GOALS: Array<{
  minutes: DailyGoalMinutes;
  labelAz: string;
  descAz: string;
}> = [
  { minutes: 5, labelAz: "5 dəq / gün", descAz: "Rahat başlanğıc" },
  { minutes: 10, labelAz: "10 dəq / gün", descAz: "Müntəzəm vərdiş" },
  { minutes: 15, labelAz: "15 dəq / gün", descAz: "Sürətli inkişaf" },
];

export default function HomePage() {
  const router = useRouter();
  const hasHydrated = useLearnerStore((s) => s.hasHydrated);
  const hasCompletedOnboarding = useLearnerStore(
    (s) => s.hasCompletedOnboarding
  );
  const storedGoal = useLearnerStore((s) => s.dailyGoalMinutes);
  const totalXp = useLearnerStore((s) => s.totalXp);
  const currentStreak = useLearnerStore((s) => s.currentStreak);
  const lastActiveDate = useLearnerStore((s) => s.lastActiveDate);
  const streakFreezes = useLearnerStore((s) => s.streakFreezes);
  const completedLessons = useLearnerStore((s) => s.completedLessons);
  const completedReadings = useLearnerStore((s) => s.completedReadings);
  const completedStudioPrompts = useLearnerStore(
    (s) => s.completedStudioPrompts
  );
  const srs = useLearnerStore((s) => s.srs);
  const unlockedUnit = useLearnerStore((s) => s.unlockedUnit);
  const levelScale = useLearnerStore((s) => s.levelScale);
  const soundEnabled = useLearnerStore((s) => s.soundEnabled);
  const completeOnboarding = useLearnerStore((s) => s.completeOnboarding);

  // Derive goal from hydrated store unless user explicitly clicks a different goal (fixes Bug #4)
  const [customGoal, setCustomGoal] = useState<DailyGoalMinutes | null>(null);
  const selectedGoal: DailyGoalMinutes = customGoal ?? storedGoal ?? 5;

  const liveStreak = computeLiveStreak({
    currentStreak,
    lastActiveDate,
    streakFreezes,
  });

  const levelInfo = computeLearnerLevel({
    completedLessons,
    unlockedUnit,
    scale: levelScale,
    srs,
    completedReadings,
    completedStudioPrompts,
  });

  const handleStartFromScratch = () => {
    initAnalytics();
    playTapSfx(soundEnabled);
    const goalToSave =
      customGoal ?? useLearnerStore.getState().dailyGoalMinutes ?? 5;
    completeOnboarding({ dailyGoalMinutes: goalToSave, unlockedUnit: 1 });
    trackEvent("onboarding_completed", {
      path: "scratch",
      dailyGoalMinutes: goalToSave,
    });
    router.push("/lesson/1-1");
  };

  const handlePlacementCheck = () => {
    initAnalytics();
    playTapSfx(soundEnabled);
    const goalToSave =
      customGoal ?? useLearnerStore.getState().dailyGoalMinutes ?? 5;
    completeOnboarding({ dailyGoalMinutes: goalToSave });
    trackEvent("onboarding_placement_started", {
      dailyGoalMinutes: goalToSave,
    });
    router.push("/placement");
  };

  return (
    <main
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        padding: "calc(22px + var(--sat)) 20px calc(32px + var(--sab))",
        gap: 22,
      }}
    >
      {/* Top Brand Bar */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              backgroundColor: "var(--brand-500)",
              color: "#fff",
              fontWeight: 900,
              fontSize: "1.05rem",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            B
          </span>
          <span
            style={{
              fontSize: "1.32rem",
              fontWeight: 900,
              letterSpacing: "-0.02em",
              color: "var(--brand-500)",
            }}
          >
            Bülbül
          </span>
        </div>

        <span
          style={{
            fontSize: "0.78rem",
            fontWeight: 800,
            padding: "5px 11px",
            borderRadius: 999,
            backgroundColor: "var(--saffron-50)",
            color: "var(--saffron-600)",
            border: "1.5px solid var(--saffron-100)",
          }}
        >
          🇦🇿 100% Pulsuz
        </span>
      </header>

      {/* Returning Learner Fast-Resume Banner */}
      {hasHydrated && hasCompletedOnboarding && (
        <section
          className="card"
          style={{
            backgroundColor: "var(--brand-50)",
            borderColor: "var(--brand-500)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <div
              style={{
                fontSize: "0.8rem",
                fontWeight: 800,
                color: "var(--brand-600)",
              }}
            >
              Xoş qayıtdın! 🔥 {liveStreak} gün • 🎓 {levelInfo.shortBadge} • ⚡{" "}
              {totalXp} XP
            </div>
            <div style={{ fontSize: "1rem", fontWeight: 900 }}>
              Qaldığın yerdən davam et
            </div>
          </div>
          <Link
            id="resume-learning-btn"
            href="/learn"
            className="btn btn-primary"
            style={{ width: "auto", minHeight: 44, paddingInline: 16 }}
          >
            Davam et <ArrowRight size={17} />
          </Link>
        </section>
      )}

      {/* Hero Mascot + Tagline */}
      <section
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          gap: 12,
          paddingTop: 4,
        }}
      >
        <BulbulMascot pose="encouraging" size={148} />
        <h1
          style={{
            fontSize: "1.88rem",
            fontWeight: 900,
            lineHeight: 1.18,
            letterSpacing: "-0.02em",
          }}
        >
          İngiliscə bülbül kimi danış!
        </h1>
        <p
          style={{
            fontSize: "1.02rem",
            fontWeight: 600,
            color: "var(--ink-secondary)",
            maxWidth: 380,
          }}
        >
          Öz ana dilində, gündə cəmi 5 dəqiqəyə öyrən. Qeydiyyatsız — dərhal
          başla!
        </p>
      </section>

      {/* Instant 15-Second Onboarding: Pick Daily Goal + Start */}
      <section
        className="card"
        style={{ display: "flex", flexDirection: "column", gap: 14 }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: "0.9rem",
              fontWeight: 900,
            }}
          >
            <Clock size={17} color="var(--brand-500)" /> Gündəlik hədəfini seç:
          </span>
          <span
            style={{
              fontSize: "0.8rem",
              fontWeight: 800,
              color: "var(--brand-600)",
            }}
          >
            {GOAL_MINUTES_TO_XP[selectedGoal]} XP / gün
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 8,
          }}
        >
          {DAILY_GOALS.map((g) => {
            const active = selectedGoal === g.minutes;
            return (
              <button
                key={g.minutes}
                type="button"
                id={`goal-${g.minutes}-btn`}
                onClick={() => {
                  playTapSfx(soundEnabled);
                  setCustomGoal(g.minutes);
                }}
                style={{
                  padding: "10px 8px",
                  borderRadius: 12,
                  border: `1.5px solid ${
                    active ? "var(--brand-500)" : "var(--border-card)"
                  }`,
                  backgroundColor: active ? "var(--brand-50)" : "var(--bg-card)",
                  boxShadow: active
                    ? "0 2px 0 var(--brand-500)"
                    : "0 2px 0 var(--border-card-lip)",
                  cursor: "pointer",
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    fontSize: "0.93rem",
                    fontWeight: 900,
                    color: active ? "var(--brand-600)" : "var(--ink-primary)",
                  }}
                >
                  {g.labelAz}
                </div>
                <div
                  style={{
                    fontSize: "0.73rem",
                    fontWeight: 700,
                    color: "var(--ink-secondary)",
                    marginTop: 2,
                  }}
                >
                  {g.descAz}
                </div>
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 10,
            marginTop: 4,
          }}
        >
          <button
            type="button"
            id="start-from-scratch-btn"
            className="btn btn-primary"
            onClick={handleStartFromScratch}
          >
            Sıfırdan başla (Dərs 1.1)
            <ArrowRight size={19} />
          </button>

          <button
            type="button"
            id="placement-check-btn"
            className="btn btn-secondary"
            onClick={handlePlacementCheck}
          >
            <Compass size={19} color="var(--saffron-500)" />
            Səviyyəni yoxla ({PLACEMENT_TEST.questions.length} sual)
          </button>
        </div>

        <div style={{ textAlign: "center" }}>
          <Link
            href="/learn"
            id="browse-curriculum-link"
            style={{
              fontSize: "0.85rem",
              fontWeight: 800,
              color: "var(--ink-secondary)",
              textDecoration: "underline",
            }}
          >
            Bütün dərslərə və tədris yoluna bax
          </Link>
        </div>
      </section>

      {/* Why Bülbül for Azerbaijani Speakers */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <h2
          style={{
            fontSize: "1.02rem",
            fontWeight: 900,
            color: "var(--ink-primary)",
          }}
        >
          Niyə məhz Bülbül?
        </h2>

        <div
          className="card"
          style={{
            padding: 14,
            display: "flex",
            gap: 12,
            alignItems: "flex-start",
          }}
        >
          <Sparkles
            size={21}
            color="var(--brand-500)"
            style={{ flexShrink: 0, marginTop: 2 }}
          />
          <div>
            <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>
              Azərbaycan dilinin məntiqinə uyğun izahlar
            </div>
            <p
              style={{
                fontSize: "0.85rem",
                color: "var(--ink-secondary)",
                marginTop: 2,
              }}
            >
              «O» və «onun» fərqi (he/she/it), mütləq «am/is/are», «alma» ilə
              «almanı» (a/an/the) və bizim «ə» səsimizlə tələffüz körpüləri.
            </p>
          </div>
        </div>

        <div
          className="card"
          style={{
            padding: 14,
            display: "flex",
            gap: 12,
            alignItems: "flex-start",
          }}
        >
          <Check
            size={21}
            color="var(--pomegranate-500)"
            style={{ flexShrink: 0, marginTop: 2 }}
          />
          <div>
            <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>
              Cəzasız, fasiləsiz öyrənmə mühiti
            </div>
            <p
              style={{
                fontSize: "0.85rem",
                color: "var(--ink-secondary)",
                marginTop: 2,
              }}
            >
              Səhv etdikdə bloklanmırsan — səhv suallar dərsin sonunda yenidən
              qarşına çıxır ki, 100% mənimsəyəsən.
            </p>
          </div>
        </div>

        <div
          className="card"
          style={{
            padding: 14,
            display: "flex",
            gap: 12,
            alignItems: "flex-start",
          }}
        >
          <Volume2
            size={21}
            color="var(--saffron-500)"
            style={{ flexShrink: 0, marginTop: 2 }}
          />
          <div>
            <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>
              Normal (1.0x) və Yavaş (0.72x) Dinləmə
            </div>
            <p
              style={{
                fontSize: "0.85rem",
                color: "var(--ink-secondary)",
                marginTop: 2,
              }}
            >
              İngiliscə danışıq səsini həm təbii sürətdə, həm də təmiz
              yavaşladılmış rejimdə dinlə və qur.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
