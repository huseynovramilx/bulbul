"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Volume2, X } from "lucide-react";
import { PLACEMENT_TEST } from "@/lib/curriculum";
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

export default function PlacementPage() {
  const router = useRouter();
  const soundEnabled = useLearnerStore((s) => s.soundEnabled);
  const completePlacementCheck = useLearnerStore(
    (s) => s.completePlacementCheck
  );

  const questions = PLACEMENT_TEST.questions;
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finishedResult, setFinishedResult] = useState<{
    unit: 1 | 2 | 3;
    rewarded: boolean;
    earnedXp: number;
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

    const unlocked: 1 | 2 | 3 =
      correctCount >= 7 ? 3 : correctCount >= 4 ? 2 : 1;
    const bonusXp = unlocked === 3 ? 40 : unlocked === 2 ? 25 : 15;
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
    });
  };

  if (finishedResult) {
    const unitName =
      finishedResult.unit === 3
        ? "Bölmə 3 — Ətrafımız və Ailə"
        : finishedResult.unit === 2
        ? "Bölmə 2 — Gündəlik Həyat"
        : "Bölmə 1 — İlk Addımlar";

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
          <BulbulMascot pose="celebrating" size={150} />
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

          <h1 style={{ fontSize: "1.65rem", fontWeight: 900, lineHeight: 1.2 }}>
            Sənin üçün açıldı: {unitName}!
          </h1>

          <p style={{ color: "var(--ink-secondary)", fontWeight: 600 }}>
            {finishedResult.unit === 1
              ? "Ən möhkəm təməldən — Dərs 1.1-dən başlayaraq addım-addım irəliləyək!"
              : `Əvvəlki bölmələr də açıqdır! İstəsən birbaşa ${finishedResult.unit}-ci Bölmədən başlaya bilərsən.`}
          </p>

          <div
            className="card"
            style={{
              padding: "10px 16px",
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
          padding: "16px 18px 10px",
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
