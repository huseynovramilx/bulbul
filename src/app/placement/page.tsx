"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Volume2, X } from "lucide-react";
import {
  getUnitByNumber,
  PLACEMENT_TEST,
} from "@/lib/curriculum";
import { compareLevelTransition, computeLearnerLevel } from "@/lib/levels";
import {
  computePlacementOutcome,
  type PlacementAnswerRecord,
} from "@/lib/placement";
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

export default function PlacementPage() {
  const router = useRouter();
  const soundEnabled = useLearnerStore((s) => s.soundEnabled);
  const completedLessons = useLearnerStore((s) => s.completedLessons);
  const completedReadings = useLearnerStore((s) => s.completedReadings);
  const completedStudioPrompts = useLearnerStore(
    (s) => s.completedStudioPrompts
  );
  const srs = useLearnerStore((s) => s.srs);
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
  const [answersByIndex, setAnswersByIndex] = useState<
    Record<number, PlacementAnswerRecord>
  >({});
  const [finishedResult, setFinishedResult] = useState<{
    unit: number;
    rewarded: boolean;
    earnedXp: number;
    totalCorrect: number;
    a1Correct: number;
    a1Total: number;
    a2Correct: number;
    a2Total: number;
    b1Correct: number;
    b1Total: number;
    b2Correct: number;
    b2Total: number;
    preCompletedIds: string[];
    preUnlockedUnit: number;
  } | null>(null);

  const q = questions[index];

  const handleVerify = () => {
    if (!selected || checked) return;
    const isRight = selected === q.correctAnswer;
    if (isRight) {
      playCorrectSfx(soundEnabled);
      if (q.audioText) playEnglishAudio(q.audioText);
    } else {
      playMistakeSfx(soundEnabled);
    }
    setAnswersByIndex((prev) => ({
      ...prev,
      [index]: {
        difficultyUnit: q.difficultyUnit,
        isCorrect: isRight,
      },
    }));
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

    const finalRecords = questions.map((item, idx) => {
      const recorded = answersByIndex[idx];
      if (recorded) return recorded;
      return {
        difficultyUnit: item.difficultyUnit,
        isCorrect: idx === index ? selected === item.correctAnswer : false,
      };
    });

    const outcome = computePlacementOutcome(finalRecords);
    const rewardRes = completePlacementCheck({
      unlockedUnit: outcome.unlockedUnit,
      bonusXp: outcome.bonusXp,
      accuracy: Math.round((outcome.totalCorrect / questions.length) * 100),
    });

    playFanfareSfx(soundEnabled);
    trackEvent("placement_completed", {
      correctCount: outcome.totalCorrect,
      unlockedUnit: outcome.unlockedUnit,
      a1Correct: outcome.a1Correct,
      a2Correct: outcome.a2Correct,
      b1Correct: outcome.b1Correct,
      b2Correct: outcome.b2Correct,
      rewarded: rewardRes.rewarded,
    });
    setFinishedResult({
      unit: outcome.unlockedUnit,
      rewarded: rewardRes.rewarded,
      earnedXp: rewardRes.earnedXp,
      totalCorrect: outcome.totalCorrect,
      a1Correct: outcome.a1Correct,
      a1Total: outcome.a1Total,
      a2Correct: outcome.a2Correct,
      a2Total: outcome.a2Total,
      b1Correct: outcome.b1Correct,
      b1Total: outcome.b1Total,
      b2Correct: outcome.b2Correct,
      b2Total: outcome.b2Total,
      preCompletedIds,
      preUnlockedUnit,
    });
  };

  if (finishedResult) {
    const targetUnit = getUnitByNumber(finishedResult.unit);
    const unitCefr =
      targetUnit?.cefrLevel ??
      (finishedResult.unit <= 8
        ? "A1"
        : finishedResult.unit <= 16
        ? "A2"
        : finishedResult.unit <= 24
        ? "B1"
        : "B2");
    const unitName = targetUnit
      ? `Bölmə ${targetUnit.number} — ${targetUnit.titleAz}`
      : `Bölmə ${finishedResult.unit}`;

    const badgeStyle =
      unitCefr === "B2"
        ? {
            backgroundColor: "var(--lapis-50)",
            color: "var(--lapis-600)",
          }
        : unitCefr === "B1"
        ? {
            backgroundColor: "var(--pomegranate-100)",
            color: "var(--pomegranate-600)",
          }
        : unitCefr === "A2"
        ? {
            backgroundColor: "var(--saffron-100)",
            color: "var(--saffron-600)",
          }
        : {
            backgroundColor: "var(--bg-subtle)",
            color: "var(--ink-secondary)",
          };

    const levelBefore = computeLearnerLevel({
      completedLessons: finishedResult.preCompletedIds,
      unlockedUnit: finishedResult.preUnlockedUnit,
      scale: levelScale,
      srs,
      completedReadings,
      completedStudioPrompts,
    });
    const levelAfter = computeLearnerLevel({
      completedLessons,
      unlockedUnit: unlockedUnitInStore,
      scale: levelScale,
      srs,
      completedReadings,
      completedStudioPrompts,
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
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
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
              Nəticə: {finishedResult.totalCorrect} / {questions.length} doğru
            </span>
            <span
              style={{
                padding: "5px 14px",
                borderRadius: 999,
                ...badgeStyle,
                fontWeight: 900,
                fontSize: "0.85rem",
              }}
            >
              CEFR {unitCefr}
            </span>
          </div>

          <h1 style={{ fontSize: "1.6rem", fontWeight: 900, lineHeight: 1.2 }}>
            Sənin üçün açıldı: {unitName}!
          </h1>

          <p style={{ color: "var(--ink-secondary)", fontWeight: 600 }}>
            {finishedResult.unit === 1
              ? "Ən möhkəm təməldən — Dərs 1.1-dən başlayaraq addım-addım irəliləyək!"
              : `A1: ${finishedResult.a1Correct}/${finishedResult.a1Total} • A2: ${finishedResult.a2Correct}/${finishedResult.a2Total} • B1: ${finishedResult.b1Correct}/${finishedResult.b1Total} • B2: ${finishedResult.b2Correct}/${finishedResult.b2Total}. Əvvəlki bölmələr də açıqdır — istəsən birbaşa Bölmə ${finishedResult.unit}-dən başla!`}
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
                color:
                  q.difficultyUnit <= 8
                    ? "var(--brand-500)"
                    : q.difficultyUnit <= 16
                    ? "var(--saffron-600)"
                    : q.difficultyUnit <= 24
                    ? "var(--pomegranate-600)"
                    : "var(--lapis-600)",
                textTransform: "uppercase",
              }}
            >
              Səviyyə Yoxlaması • CEFR{" "}
              {q.difficultyUnit <= 8
                ? "A1"
                : q.difficultyUnit <= 16
                ? "A2"
                : q.difficultyUnit <= 24
                ? "B1"
                : "B2"}{" "}
              • Bölmə {q.difficultyUnit}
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

          {checked && q.audioText && (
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
