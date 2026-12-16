"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Volume2, X } from "lucide-react";
import {
  getUnitByNumber,
  MAX_UNIT_NUMBER,
  PLACEMENT_TEST,
} from "@/lib/curriculum";
import { compareLevelTransition, computeLearnerLevel } from "@/lib/levels";
import {
  playCorrectSfx,
  playEnglishAudio,
  playFanfareSfx,
  playMistakeSfx,
  playTapSfx,
} from "@/lib/audio";
import { useLearnerStore } from "@/lib/store";
import { trackEvent } from "@/lib/analytics";
import { BulbulMascot } from "@/components/BulbulMascot";
import { LevelProgressCard } from "@/components/LevelProgressCard";

function computePlacementOutcome(
  correctCount: number,
  totalQuestions: number
): { unlockedUnit: number; bonusXp: number } {
  const ratio = totalQuestions > 0 ? correctCount / totalQuestions : 0;
  // Map accuracy cleanly onto [1, MAX_UNIT_NUMBER]: e.g. for 12 questions & 6 units:
  // 0-2 -> U1, 3-4 -> U2, 5-6 -> U3, 7-8 -> U4, 9-10 -> U5, 11-12 -> U6
  const bucket = Math.min(
    MAX_UNIT_NUMBER,
    Math.max(1, Math.floor((correctCount + 1) / 2))
  );
  const unlockedUnit =
    totalQuestions === MAX_UNIT_NUMBER * 2
      ? bucket
      : Math.min(
          MAX_UNIT_NUMBER,
          Math.max(1, Math.round(ratio * (MAX_UNIT_NUMBER - 1)) + 1)
        );
  const bonusXp = Math.min(45, 10 + unlockedUnit * 5 + (unlockedUnit === MAX_UNIT_NUMBER ? 5 : 0));
  return { unlockedUnit, bonusXp };
}

export default function PlacementPage() {
  const router = useRouter();
  const soundEnabled = useLearnerStore((s) => s.soundEnabled);
  const completedLessons = useLearnerStore((s) => s.completedLessons);
  const unlockedUnitInStore = useLearnerStore((s) => s.unlockedUnit);
  const levelScale = useLearnerStore((s) => s.levelScale);
  const setLevelScale = useLearnerStore((s) => s.setLevelScale);
  const completePlacementCheck = useLearnerStore(
    (s) => s.completePlacementCheck
  );

  const questions = PLACEMENT_TEST.questions;
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finishedResult, setFinishedResult] = useState<{
    unit: number;
    rewarded: boolean;
    earnedXp: number;
    preCompletedIds: string[];
    preUnlockedUnit: number;
  } | null>(null);

  const q = questions[index];

  const handleVerify = () => {
    if (!selected || checked) return;
    const isRight = selected === q.correctAnswer;
    if (isRight) {
      playCorrectSfx(soundEnabled);
      setCorrectCount((c) => c + 1);
      if (q.audioText) playEnglishAudio(q.audioText);
    } else {
      playMistakeSfx(soundEnabled);
    }
    setChecked(true);
  };

  const handleNext = () => {
    if (index + 1 < questions.length) {
      setSelected(null);
      setChecked(false);
      setIndex((i) => i + 1);
      return;
    }

    const preState = useLearnerStore.getState();
    const preCompletedIds = Object.keys(preState.completedLessons);
    const preUnlockedUnit = preState.unlockedUnit;

    const { unlockedUnit: unlocked, bonusXp } = computePlacementOutcome(
      correctCount,
      questions.length
    );
    const rewardRes = completePlacementCheck({
      unlockedUnit: unlocked,
      bonusXp,
      accuracy: Math.round((correctCount / questions.length) * 100),
    });

    playFanfareSfx(soundEnabled);
    trackEvent("placement_completed", {
      correctCount,
      unlockedUnit: unlocked,
      rewarded: rewardRes.rewarded,
    });
    setFinishedResult({
      unit: unlocked,
      rewarded: rewardRes.rewarded,
      earnedXp: rewardRes.earnedXp,
      preCompletedIds,
      preUnlockedUnit,
    });
  };

  if (finishedResult) {
    const targetUnit = getUnitByNumber(finishedResult.unit);
    const unitName = targetUnit
      ? `Bölmə ${targetUnit.number} — ${targetUnit.titleAz}`
      : `Bölmə ${finishedResult.unit}`;

    const levelBefore = computeLearnerLevel({
      completedLessons: finishedResult.preCompletedIds,
      unlockedUnit: finishedResult.preUnlockedUnit,
      scale: levelScale,
    });
    const levelAfter = computeLearnerLevel({
      completedLessons,
      unlockedUnit: unlockedUnitInStore,
      scale: levelScale,
    });
    const levelTransition = compareLevelTransition(levelBefore, levelAfter);

    return (
      <main
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "32px 20px 26px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 14,
          }}
        >
          <BulbulMascot pose="celebrating" size={142} />
          <span
            style={{
              padding: "5px 14px",
              borderRadius: 999,
              backgroundColor: "var(--brand-100)",
              color: "var(--brand-600)",
              fontWeight: 900,
              fontSize: "0.85rem",
            }}
          >
            Nəticə: {correctCount} / {questions.length} doğru
          </span>

          <h1 style={{ fontSize: "1.6rem", fontWeight: 900, lineHeight: 1.2 }}>
            Sənin üçün açıldı: {unitName}!
          </h1>

          <p style={{ color: "var(--ink-secondary)", fontWeight: 600 }}>
            {finishedResult.unit === 1
              ? "Ən möhkəm təməldən — Dərs 1.1-dən başlayaraq addım-addım irəliləyək!"
              : `Əvvəlki bölmələr də açıqdır! İstəsən birbaşa Bölmə ${finishedResult.unit}-dən başlaya bilərsən.`}
          </p>

          <LevelProgressCard
            levelInfo={levelAfter}
            transition={levelTransition}
            onToggleScale={() => {
              playTapSfx(soundEnabled);
              setLevelScale(levelScale === "cefr" ? "ielts" : "cefr");
            }}
          />

          <div
            className="card"
            style={{
              padding: "10px 16px",
              width: "100%",
              backgroundColor: finishedResult.rewarded
                ? "var(--saffron-50)"
                : "var(--bg-subtle)",
              fontSize: "0.86rem",
              fontWeight: 800,
              color: finishedResult.rewarded
                ? "var(--saffron-600)"
                : "var(--ink-secondary)",
            }}
          >
            {finishedResult.rewarded
              ? `⚡ İlk səviyyə sınağı mükafatı: +${finishedResult.earnedXp} XP`
              : "✓ Səviyyəniz yeniləndi (ilk sınaq mükafatı artıq alınıb)"}
          </div>
        </div>

        <button
          type="button"
          id="placement-finish-btn"
          className="btn btn-primary"
          onClick={() => router.push("/learn")}
        >
          Tədris Yoluna Keç <ArrowRight size={19} />
        </button>
      </main>
    );
  }

  const pct = Math.round(((index + (checked ? 1 : 0)) / questions.length) * 100);

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        minHeight: "100dvh",
      }}
    >
      <header
        style={{
          padding: "calc(16px + var(--sat)) 18px 10px",
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <button
          type="button"
          id="exit-placement-btn"
          onClick={() => router.push("/")}
          aria-label="Geri qayıt"
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            border: "1.5px solid var(--border-card)",
            backgroundColor: "var(--bg-card)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <X size={19} />
        </button>

        <div
          style={{
            flex: 1,
            height: 10,
            borderRadius: 999,
            backgroundColor: "var(--bg-muted)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${pct}%`,
              height: "100%",
              backgroundColor: "var(--brand-500)",
              transition: "width 0.25s ease",
            }}
          />
        </div>

        <span
          style={{
            fontSize: "0.82rem",
            fontWeight: 900,
            color: "var(--ink-secondary)",
          }}
        >
          {index + 1}/{questions.length}
        </span>
      </header>

      <main
        style={{
          flex: 1,
          padding: "10px 18px 20px",
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <BulbulMascot pose="encouraging" size={64} />
          <div>
            <div
              style={{
                fontSize: "0.75rem",
                fontWeight: 900,
                color: "var(--brand-500)",
                textTransform: "uppercase",
              }}
            >
              Səviyyə Yoxlaması • Bölmə {q.difficultyUnit}
            </div>
            <h1
              style={{ fontSize: "1.18rem", fontWeight: 900, lineHeight: 1.3 }}
            >
              {q.promptAz}
            </h1>
          </div>
        </div>

        <div
          className="card"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontSize: "1.14rem", fontWeight: 900 }}>
              {q.sentenceContext}
            </div>
            {q.contextHintAz && (
              <div
                style={{
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  color: "var(--brand-600)",
                  marginTop: 4,
                }}
              >
                👤 {q.contextHintAz}
              </div>
            )}
          </div>

          {q.audioText && (
            <button
              type="button"
              className="audio-btn"
              style={{ width: 40, height: 40, padding: 0, flexShrink: 0 }}
              onClick={() => playEnglishAudio(q.audioText!)}
              aria-label="Tələffüzü dinlə"
            >
              <Volume2 size={18} />
            </button>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {q.options.map((opt, idx) => {
            const isSel = selected === opt;
            const cls = checked
              ? opt === q.correctAnswer
                ? "correct"
                : isSel
                ? "wrong"
                : ""
              : isSel
              ? "selected"
              : "";

            return (
              <button
                key={opt}
                type="button"
                id={`placement-opt-${idx}`}
                disabled={checked}
                className={`option-card ${cls}`}
                onClick={() => {
                  playTapSfx(soundEnabled);
                  setSelected(opt);
                }}
              >
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      </main>

      {!checked ? (
        <footer className="feedback-footer-wrap">
          <button
            type="button"
            id="placement-check-answer-btn"
            className="btn btn-primary"
            disabled={!selected}
            onClick={handleVerify}
          >
            Yoxla
          </button>
        </footer>
      ) : (
        <footer className="feedback-footer-wrap">
          <div
            className={`feedback-callout ${
              selected === q.correctAnswer ? "correct" : "wrong"
            }`}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 6,
              }}
            >
              <Check size={17} />
              <strong style={{ fontWeight: 900 }}>
                {selected === q.correctAnswer
                  ? "Doğrudur!"
                  : `Doğru cavab: ${q.correctAnswer}`}
              </strong>
            </div>
            <p style={{ fontSize: "0.88rem", fontWeight: 700 }}>
              💡 {q.explanationAz}
            </p>
          </div>
          <button
            type="button"
            id="placement-next-btn"
            className={`btn ${
              selected === q.correctAnswer ? "btn-valid" : "btn-pomegranate"
            }`}
            onClick={handleNext}
          >
            {index + 1 < questions.length ? "Növbəti sual" : "Nəticəni gör"}
          </button>
        </footer>
      )}
    </div>
  );
}
