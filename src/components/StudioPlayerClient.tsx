"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  Headphones,
  Mic,
  Pause,
  PenLine,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Turtle,
  Volume2,
  Zap,
} from "lucide-react";
import {
  playCorrectSfx,
  playEnglishAudio,
  playTapSfx,
  stopAllAudio,
} from "@/lib/audio";
import {
  computeStudioSelfScore,
  countEnglishWords,
  detectUsedTargetVocab,
} from "@/lib/studio";
import type { StudioPrompt, StudioTargetVocab } from "@/lib/studioSchema";
import { useLearnerStore } from "@/lib/store";
import { BottomNav } from "./BottomNav";
import { BulbulMascot } from "./BulbulMascot";

interface StudioPlayerClientProps {
  prompt: StudioPrompt;
}

function formatSeconds(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function StudioPlayerClient({ prompt }: StudioPlayerClientProps) {
  const soundEnabled = useLearnerStore((s) => s.soundEnabled);
  const completedStudioPrompts = useLearnerStore(
    (s) => s.completedStudioPrompts
  );
  const recordExerciseReview = useLearnerStore((s) => s.recordExerciseReview);
  const completeLessonSession = useLearnerStore((s) => s.completeLessonSession);

  const isWriting = prompt.mode === "writing_task2";
  const previousRecord = completedStudioPrompts?.[prompt.id];

  const [draft, setDraft] = useState("");
  const [selectedVocab, setSelectedVocab] = useState<StudioTargetVocab | null>(
    null
  );
  const [showOutline, setShowOutline] = useState(true);
  const [showModel, setShowModel] = useState(false);
  const [checkedRubric, setCheckedRubric] = useState<Record<string, boolean>>(
    {}
  );
  const [speakingTag, setSpeakingTag] = useState<string | null>(null);

  // Speaking Part 2 prep (60s) / talk (120s) timer
  const [timerPreset, setTimerPreset] = useState<60 | 120>(60);
  const [secondsLeft, setSecondsLeft] = useState<number>(60);
  const [timerRunning, setTimerRunning] = useState(false);

  const [completionSummary, setCompletionSummary] = useState<{
    score: number;
    xpEarned: number;
    gemsEarned: number;
    wordCount: number;
    usedVocabCount: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const wordCount = useMemo(() => countEnglishWords(draft), [draft]);
  const usedVocabPhrases = useMemo(
    () => detectUsedTargetVocab(draft, prompt.targetVocab),
    [draft, prompt.targetVocab]
  );
  const usedVocabSet = useMemo(
    () => new Set(usedVocabPhrases),
    [usedVocabPhrases]
  );

  const checkedCount = useMemo(
    () => prompt.rubricChecks.filter((r) => Boolean(checkedRubric[r.id])).length,
    [prompt.rubricChecks, checkedRubric]
  );

  const wordProgressPct = Math.min(
    100,
    Math.round((wordCount / Math.max(1, prompt.targetWordCount)) * 100)
  );

  const handleSpeak = (text: string, tag: string, slow = false) => {
    stopAllAudio();
    setSpeakingTag(tag);
    void playEnglishAudio(text, { slow }).finally(() => {
      setSpeakingTag((cur) => (cur === tag ? null : cur));
    });
  };

  const handleStopAudio = () => {
    stopAllAudio();
    setSpeakingTag(null);
  };

  const handleInsertText = (snippet: string) => {
    playTapSfx(soundEnabled);
    setDraft((prev) => {
      const trimmed = prev.trimEnd();
      if (!trimmed) return snippet + " ";
      const separator = /[\n.!?]$/.test(trimmed) ? " " : " ";
      return `${trimmed}${separator}${snippet} `;
    });
  };

  const handleSelectTimerPreset = (preset: 60 | 120) => {
    playTapSfx(soundEnabled);
    setTimerRunning(false);
    setTimerPreset(preset);
    setSecondsLeft(preset);
  };

  const handleToggleRubric = (id: string) => {
    playTapSfx(soundEnabled);
    setCheckedRubric((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCompleteSession = () => {
    stopAllAudio();
    // For Speaking, learners often practice aloud without typing a full transcript;
    // grant baseline word credit when rubric checks are completed.
    const effectiveWordCount =
      !isWriting && checkedCount >= 2 && wordCount < prompt.targetWordCount
        ? Math.max(wordCount, prompt.targetWordCount)
        : wordCount;

    const effectiveVocabCount =
      !isWriting && checkedCount >= 2 && usedVocabPhrases.length === 0
        ? Math.min(4, prompt.targetVocab.length)
        : usedVocabPhrases.length;

    const score = Math.max(
      60,
      computeStudioSelfScore({
        checkedCount,
        totalChecks: prompt.rubricChecks.length,
        wordCount: effectiveWordCount,
        targetWordCount: prompt.targetWordCount,
        usedVocabCount: effectiveVocabCount,
        totalVocabCount: prompt.targetVocab.length,
      })
    );

    const creditLexemeIds = prompt.targetVocab
      .filter(
        (v) =>
          Boolean(v.lexemeId) &&
          (usedVocabSet.has(v.phraseEn) || (!isWriting && checkedCount >= 3))
      )
      .map((v) => v.lexemeId as string);

    if (creditLexemeIds.length > 0) {
      recordExerciseReview(creditLexemeIds, { isCorrect: true });
    }

    const res = completeLessonSession({
      lessonId: `studio:${prompt.id}`,
      baseXp: 25,
      comboBonusXp: score >= 85 ? 5 : 0,
      accuracy: score,
    });

    playCorrectSfx(soundEnabled);
    setCompletionSummary({
      score,
      xpEarned: res.totalEarnedXp,
      gemsEarned: res.gemsEarned,
      wordCount,
      usedVocabCount: usedVocabPhrases.length,
    });
  };

  if (completionSummary) {
    return (
      <>
        <header className="top-stats-bar">
          <Link
            href="/studio"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: "0.86rem",
              fontWeight: 900,
              color: "var(--brand-600)",
            }}
          >
            <ArrowLeft size={16} />
            IELTS Studiya
          </Link>
        </header>

        <main
          style={{
            flex: 1,
            padding: "24px 18px 28px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: 14,
          }}
        >
          <BulbulMascot pose="celebrating" size={132} />

          <span
            style={{
              padding: "4px 12px",
              borderRadius: 999,
              backgroundColor: "var(--brand-100)",
              color: "var(--brand-600)",
              fontSize: "0.8rem",
              fontWeight: 900,
            }}
          >
            {isWriting ? "IELTS Writing Task 2" : "IELTS Speaking Part 2–3"} •{" "}
            CEFR {prompt.cefrLevel}
          </span>

          <h1 style={{ fontSize: "1.42rem", fontWeight: 900, lineHeight: 1.25 }}>
            Əla məşq! Tapşırıq tamamlandı
          </h1>

          <p
            style={{
              fontSize: "0.9rem",
              fontWeight: 600,
              color: "var(--ink-secondary)",
              maxWidth: 360,
            }}
          >
            «{prompt.titleAz}» üzrə özünüqiymətləndirmən yadda saxlanıldı və
            istifadə etdiyin akademik sözlər SM-2 yaddaşında möhkəmləndirildi.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 8,
              width: "100%",
              maxWidth: 380,
            }}
          >
            <div className="card" style={{ padding: "11px 8px" }}>
              <div
                style={{
                  fontSize: "1.12rem",
                  fontWeight: 900,
                  color: "var(--brand-600)",
                }}
              >
                +{completionSummary.xpEarned} XP
              </div>
              <div
                style={{
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  color: "var(--ink-secondary)",
                }}
              >
                Qazanılan XP
              </div>
            </div>

            <div className="card" style={{ padding: "11px 8px" }}>
              <div
                style={{
                  fontSize: "1.12rem",
                  fontWeight: 900,
                  color: "var(--saffron-600)",
                }}
              >
                {completionSummary.score}%
              </div>
              <div
                style={{
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  color: "var(--ink-secondary)",
                }}
              >
                Hazırlıq balı
              </div>
            </div>

            <div className="card" style={{ padding: "11px 8px" }}>
              <div
                style={{
                  fontSize: "1.12rem",
                  fontWeight: 900,
                  color: "var(--pomegranate-600)",
                }}
              >
                +{completionSummary.gemsEarned} 💎
              </div>
              <div
                style={{
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  color: "var(--ink-secondary)",
                }}
              >
                Daş mükafatı
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
              width: "100%",
              maxWidth: 380,
              marginTop: 6,
            }}
          >
            <button
              type="button"
              id="studio-revise-again-btn"
              className="btn btn-secondary"
              onClick={() => {
                setCompletionSummary(null);
                setShowModel(true);
              }}
            >
              <BookOpen size={17} />
              Band 8.0 model cavaba yenidən bax
            </button>

            <Link
              href="/studio"
              id="studio-back-catalog-btn"
              className="btn btn-primary"
            >
              Bütün Yazı və Danışıq tapşırıqları
            </Link>
          </div>
        </main>

        <BottomNav />
      </>
    );
  }

  return (
    <>
      <header
        className="top-stats-bar"
        style={{ justifyContent: "space-between", gap: 8 }}
      >
        <Link
          href="/studio"
          id="studio-back-link"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            fontSize: "0.84rem",
            fontWeight: 900,
            color: "var(--brand-600)",
            flexShrink: 0,
          }}
        >
          <ArrowLeft size={16} />
          Studiya
        </Link>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            flexWrap: "wrap",
            justifyContent: "flex-end",
          }}
        >
          <span
            style={{
              fontSize: "0.7rem",
              fontWeight: 900,
              padding: "3px 8px",
              borderRadius: 999,
              backgroundColor: isWriting
                ? "var(--lapis-50)"
                : "var(--saffron-50)",
              color: isWriting ? "var(--lapis-600)" : "var(--saffron-600)",
              border: "1px solid var(--border-card)",
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            {isWriting ? <PenLine size={11} /> : <Mic size={11} />}
            {isWriting ? "Task 2" : "Speaking"} • {prompt.cefrLevel}
          </span>
          {previousRecord && (
            <span
              style={{
                fontSize: "0.7rem",
                fontWeight: 900,
                padding: "3px 8px",
                borderRadius: 999,
                backgroundColor: "var(--brand-50)",
                color: "var(--brand-600)",
                border: "1px solid var(--brand-100)",
              }}
            >
              ✓ {previousRecord.bestScore}%
            </span>
          )}
        </div>
      </header>

      <main
        style={{
          flex: 1,
          padding: "14px 16px 28px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        {/* Prompt Card */}
        <section
          className="card"
          style={{
            padding: 15,
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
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
                  fontSize: "0.74rem",
                  fontWeight: 900,
                  color: "var(--brand-600)",
                  marginBottom: 2,
                }}
              >
                {prompt.topicAz} • {prompt.ieltsBandHintAz}
              </div>
              <h1 style={{ fontSize: "1.1rem", fontWeight: 900, lineHeight: 1.3 }}>
                {prompt.titleAz}
              </h1>
            </div>

            <button
              type="button"
              id="studio-play-prompt-btn"
              onClick={() =>
                speakingTag === "prompt"
                  ? handleStopAudio()
                  : handleSpeak(prompt.promptEn, "prompt")
              }
              style={{
                padding: "7px 10px",
                borderRadius: 10,
                border: "1.5px solid var(--brand-500)",
                backgroundColor:
                  speakingTag === "prompt"
                    ? "var(--brand-500)"
                    : "var(--brand-50)",
                color:
                  speakingTag === "prompt" ? "#fff" : "var(--brand-600)",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                fontSize: "0.75rem",
                fontWeight: 900,
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              {speakingTag === "prompt" ? (
                <Square size={13} />
              ) : (
                <Volume2 size={14} />
              )}
              {speakingTag === "prompt" ? "Dayan" : "Dinlə"}
            </button>
          </div>

          <div
            style={{
              padding: "11px 12px",
              borderRadius: 12,
              backgroundColor: "var(--bg-subtle)",
              border: "1px solid var(--border-card)",
              fontSize: "0.93rem",
              fontWeight: 700,
              lineHeight: 1.5,
              color: "var(--ink-primary)",
            }}
          >
            {prompt.promptEn}
          </div>

          <p
            style={{
              fontSize: "0.82rem",
              fontWeight: 600,
              color: "var(--ink-secondary)",
              lineHeight: 1.45,
            }}
          >
            {prompt.promptAz}
          </p>

          <ul
            style={{
              margin: 0,
              paddingLeft: 18,
              display: "flex",
              flexDirection: "column",
              gap: 4,
              fontSize: "0.82rem",
              fontWeight: 700,
              color: "var(--ink-primary)",
            }}
          >
            {prompt.cuePointsEn.map((cue) => (
              <li key={cue}>{cue}</li>
            ))}
          </ul>
        </section>

        {/* Speaking Timer (Speaking Part 2 mode) */}
        {!isWriting && (
          <section
            className="card"
            style={{
              padding: 14,
              backgroundColor: "var(--saffron-50)",
              borderColor: "var(--saffron-500)",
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
              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <Clock size={17} color="var(--saffron-600)" />
                <span
                  style={{
                    fontSize: "0.9rem",
                    fontWeight: 900,
                    color: "var(--saffron-600)",
                  }}
                >
                  IELTS Danışıq Taymeri
                </span>
              </div>
              <div
                style={{
                  fontSize: "1.35rem",
                  fontWeight: 900,
                  fontVariantNumeric: "tabular-nums",
                  color:
                    secondsLeft === 0
                      ? "var(--pomegranate-600)"
                      : "var(--ink-primary)",
                }}
              >
                {formatSeconds(secondsLeft)}
              </div>
            </div>

            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button
                type="button"
                id="studio-timer-prep-btn"
                onClick={() => handleSelectTimerPreset(60)}
                style={{
                  flex: 1,
                  padding: "7px 10px",
                  borderRadius: 10,
                  border:
                    timerPreset === 60
                      ? "1.5px solid var(--saffron-600)"
                      : "1px solid var(--border-card)",
                  backgroundColor:
                    timerPreset === 60 ? "#fff" : "rgba(255,255,255,0.65)",
                  fontSize: "0.78rem",
                  fontWeight: 900,
                  cursor: "pointer",
                }}
              >
                1 dəq Hazırlıq
              </button>
              <button
                type="button"
                id="studio-timer-talk-btn"
                onClick={() => handleSelectTimerPreset(120)}
                style={{
                  flex: 1,
                  padding: "7px 10px",
                  borderRadius: 10,
                  border:
                    timerPreset === 120
                      ? "1.5px solid var(--saffron-600)"
                      : "1px solid var(--border-card)",
                  backgroundColor:
                    timerPreset === 120 ? "#fff" : "rgba(255,255,255,0.65)",
                  fontSize: "0.78rem",
                  fontWeight: 900,
                  cursor: "pointer",
                }}
              >
                2 dəq Çıxış
              </button>
              <button
                type="button"
                id="studio-timer-toggle-btn"
                onClick={() => {
                  playTapSfx(soundEnabled);
                  if (secondsLeft === 0) setSecondsLeft(timerPreset);
                  setTimerRunning((prev) => !prev);
                }}
                style={{
                  padding: "7px 14px",
                  borderRadius: 10,
                  border: "none",
                  backgroundColor: "var(--saffron-600)",
                  color: "#fff",
                  fontSize: "0.78rem",
                  fontWeight: 900,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                {timerRunning ? <Pause size={14} /> : <Play size={14} />}
                {timerRunning ? "Pauza" : "Başlat"}
              </button>
              <button
                type="button"
                id="studio-timer-reset-btn"
                onClick={() => {
                  playTapSfx(soundEnabled);
                  setTimerRunning(false);
                  setSecondsLeft(timerPreset);
                }}
                aria-label="Taymeri sıfırla"
                style={{
                  padding: "7px 10px",
                  borderRadius: 10,
                  border: "1px solid var(--border-card)",
                  backgroundColor: "#fff",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                <RotateCcw size={14} />
              </button>
            </div>
          </section>
        )}

        {/* Live Target Vocabulary Bank */}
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
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Sparkles size={16} color="var(--brand-600)" />
              <h2 style={{ fontSize: "0.92rem", fontWeight: 900 }}>
                Hədəf Band 8.0 Sözləri
              </h2>
            </div>
            <span
              style={{
                fontSize: "0.75rem",
                fontWeight: 900,
                color:
                  usedVocabPhrases.length >= 4
                    ? "var(--brand-600)"
                    : "var(--ink-secondary)",
              }}
            >
              {usedVocabPhrases.length} / {prompt.targetVocab.length} işlənib
            </span>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {prompt.targetVocab.map((item) => {
              const used = usedVocabSet.has(item.phraseEn);
              const active = selectedVocab?.phraseEn === item.phraseEn;
              return (
                <button
                  key={item.phraseEn}
                  type="button"
                  onClick={() => {
                    playTapSfx(soundEnabled);
                    setSelectedVocab(active ? null : item);
                  }}
                  style={{
                    padding: "6px 10px",
                    borderRadius: 999,
                    border: used
                      ? "1.5px solid var(--brand-500)"
                      : active
                      ? "1.5px solid var(--lapis-600)"
                      : "1px solid var(--border-card)",
                    backgroundColor: used
                      ? "var(--brand-50)"
                      : active
                      ? "var(--lapis-50)"
                      : "var(--bg-subtle)",
                    color: used
                      ? "var(--brand-600)"
                      : "var(--ink-primary)",
                    fontSize: "0.78rem",
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  {used && <Check size={12} strokeWidth={3} />}
                  {item.phraseEn}
                </button>
              );
            })}
          </div>

          {selectedVocab && (
            <div
              style={{
                padding: "10px 12px",
                borderRadius: 12,
                backgroundColor: "var(--brand-50)",
                border: "1px solid var(--brand-100)",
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
                <div style={{ fontSize: "0.88rem", fontWeight: 900 }}>
                  {selectedVocab.phraseEn} —{" "}
                  <span style={{ color: "var(--brand-600)" }}>
                    {selectedVocab.az}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleSpeak(
                      selectedVocab.phraseEn,
                      `vocab-${selectedVocab.phraseEn}`
                    )
                  }
                  style={{
                    padding: "4px 8px",
                    borderRadius: 8,
                    border: "1px solid var(--brand-500)",
                    backgroundColor: "#fff",
                    color: "var(--brand-600)",
                    fontSize: "0.72rem",
                    fontWeight: 900,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Volume2 size={13} />
                  Səs
                </button>
              </div>
              <div
                style={{
                  fontSize: "0.76rem",
                  fontWeight: 600,
                  color: "var(--ink-secondary)",
                }}
              >
                {selectedVocab.phoneticHintAz}
              </div>
              <button
                type="button"
                onClick={() => handleInsertText(selectedVocab.phraseEn)}
                style={{
                  alignSelf: "flex-start",
                  padding: "5px 10px",
                  borderRadius: 8,
                  border: "none",
                  backgroundColor: "var(--brand-500)",
                  color: "#fff",
                  fontSize: "0.74rem",
                  fontWeight: 900,
                  cursor: "pointer",
                }}
              >
                + Mətnə əlavə et
              </button>
            </div>
          )}
        </section>

        {/* Collapsible 4-Step Blueprint */}
        <section className="card" style={{ padding: 14 }}>
          <button
            type="button"
            id="studio-toggle-outline-btn"
            onClick={() => setShowOutline((v) => !v)}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: "none",
              border: "none",
              padding: 0,
              cursor: "pointer",
              color: "var(--ink-primary)",
            }}
          >
            <span style={{ fontSize: "0.92rem", fontWeight: 900 }}>
              🧭 Band 8.0 Struktur Planı (4 addım)
            </span>
            {showOutline ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>

          {showOutline && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                marginTop: 10,
              }}
            >
              {prompt.outlineStepsAz.map((step) => (
                <div
                  key={step.headingAz}
                  style={{
                    padding: "9px 11px",
                    borderRadius: 10,
                    backgroundColor: "var(--bg-subtle)",
                    border: "1px solid var(--border-card)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 4,
                  }}
                >
                  <div style={{ fontSize: "0.82rem", fontWeight: 900 }}>
                    {step.headingAz}
                  </div>
                  <div
                    style={{
                      fontSize: "0.76rem",
                      fontWeight: 600,
                      color: "var(--ink-secondary)",
                    }}
                  >
                    {step.tipAz}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                      marginTop: 2,
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.76rem",
                        fontWeight: 700,
                        fontStyle: "italic",
                        color: "var(--lapis-600)",
                      }}
                    >
                      “{step.starterEn}”
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleInsertText(step.starterEn.replace(/\.\.\.$/, ""))
                      }
                      style={{
                        padding: "3px 8px",
                        borderRadius: 8,
                        border: "1px solid var(--border-card)",
                        backgroundColor: "var(--bg-card)",
                        color: "var(--brand-600)",
                        fontSize: "0.7rem",
                        fontWeight: 900,
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      + Başlat
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Draft / Speaking Notes Editor */}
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
            <label
              htmlFor="studio-draft-textarea"
              style={{ fontSize: "0.92rem", fontWeight: 900 }}
            >
              {isWriting
                ? "✍️ Esse Qaralaması (İngiliscə)"
                : "🗣️ Çıxış Qeydləri və Əsas Cümlələr"}
            </label>
            <span
              style={{
                fontSize: "0.78rem",
                fontWeight: 900,
                color:
                  wordCount >= prompt.targetWordCount
                    ? "var(--brand-600)"
                    : "var(--ink-secondary)",
              }}
            >
              {wordCount} / {prompt.targetWordCount}+ söz
            </span>
          </div>

          <div
            style={{
              width: "100%",
              height: 6,
              borderRadius: 999,
              backgroundColor: "rgba(11, 36, 48, 0.08)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${wordProgressPct}%`,
                height: "100%",
                borderRadius: 999,
                backgroundColor:
                  wordCount >= prompt.targetWordCount
                    ? "var(--brand-500)"
                    : "var(--saffron-500)",
                transition: "width 0.25s ease",
              }}
            />
          </div>

          <textarea
            id="studio-draft-textarea"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={isWriting ? 10 : 6}
            placeholder={
              isWriting
                ? "Start writing your IELTS Task 2 essay here. Try weaving in at least 4 target Band 8.0 phrases..."
                : "Write bullet notes or key sentences for your 2-minute talk, then practice speaking aloud with the timer..."
            }
            style={{
              width: "100%",
              padding: "11px 12px",
              borderRadius: 12,
              border: "1.5px solid var(--border-card)",
              backgroundColor: "var(--bg-subtle)",
              fontSize: "0.92rem",
              lineHeight: 1.55,
              fontFamily: "inherit",
              color: "var(--ink-primary)",
              resize: "vertical",
            }}
          />

          {draft.trim().length > 0 && (
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <button
                type="button"
                onClick={() => handleSpeak(draft, "user-draft")}
                style={{
                  padding: "6px 10px",
                  borderRadius: 9,
                  border: "1px solid var(--border-card)",
                  backgroundColor: "var(--bg-card)",
                  color: "var(--brand-600)",
                  fontSize: "0.75rem",
                  fontWeight: 900,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <Volume2 size={14} />
                Yazdığımı dinlə
              </button>

              <button
                type="button"
                onClick={() => setDraft("")}
                style={{
                  padding: "6px 10px",
                  borderRadius: 9,
                  border: "1px solid var(--border-card)",
                  backgroundColor: "var(--bg-card)",
                  color: "var(--ink-secondary)",
                  fontSize: "0.75rem",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Təmizlə
              </button>
            </div>
          )}
        </section>

        {/* Follow-up Discussion Questions */}
        <section
          className="card"
          style={{
            padding: 14,
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <h2 style={{ fontSize: "0.9rem", fontWeight: 900 }}>
            {isWriting
              ? "💡 Əlavə Müzakirə Sualları"
              : "🎤 Part 3 Davam Sualları"}
          </h2>
          {prompt.followUpQuestionsEn.map((q, idx) => (
            <div
              key={q}
              style={{
                padding: "8px 10px",
                borderRadius: 10,
                backgroundColor: "var(--bg-subtle)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <span style={{ fontSize: "0.82rem", fontWeight: 700 }}>{q}</span>
              <button
                type="button"
                onClick={() => handleSpeak(q, `followup-${idx}`)}
                aria-label="Sualı dinlə"
                style={{
                  padding: "5px 8px",
                  borderRadius: 8,
                  border: "1px solid var(--border-card)",
                  backgroundColor: "var(--bg-card)",
                  color: "var(--brand-600)",
                  cursor: "pointer",
                  flexShrink: 0,
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                <Volume2 size={14} />
              </button>
            </div>
          ))}
        </section>

        {/* Band 8.0 Model Response + Shadowing Audio */}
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
              <h2 style={{ fontSize: "0.94rem", fontWeight: 900 }}>
                ⭐ Band 8.0 Model Cavab &amp; Audio
              </h2>
              <div
                style={{
                  fontSize: "0.74rem",
                  fontWeight: 700,
                  color: "var(--ink-secondary)",
                }}
              >
                Öz cəhdindən sonra aç, dinlə və ekspert qeydləri ilə müqayisə et
              </div>
            </div>

            <button
              type="button"
              id="studio-toggle-model-btn"
              onClick={() => {
                playTapSfx(soundEnabled);
                setShowModel((v) => !v);
              }}
              style={{
                padding: "7px 11px",
                borderRadius: 10,
                border: "1.5px solid var(--brand-500)",
                backgroundColor: showModel
                  ? "var(--brand-500)"
                  : "var(--brand-50)",
                color: showModel ? "#fff" : "var(--brand-600)",
                fontSize: "0.76rem",
                fontWeight: 900,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                flexShrink: 0,
              }}
            >
              {showModel ? <EyeOff size={14} /> : <Eye size={14} />}
              {showModel ? "Gizlət" : "Göstər"}
            </button>
          </div>

          {showModel && (
            <>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button
                  type="button"
                  id="studio-model-play-btn"
                  onClick={() =>
                    handleSpeak(
                      prompt.modelAnswerParagraphs.join(" "),
                      "model-full",
                      false
                    )
                  }
                  style={{
                    flex: 1,
                    padding: "8px 10px",
                    borderRadius: 10,
                    border: "none",
                    backgroundColor: "var(--brand-500)",
                    color: "#fff",
                    fontSize: "0.78rem",
                    fontWeight: 900,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 5,
                  }}
                >
                  <Headphones size={15} />
                  Tam Dinlə (1.0x)
                </button>

                <button
                  type="button"
                  id="studio-model-slow-btn"
                  onClick={() =>
                    handleSpeak(
                      prompt.modelAnswerParagraphs.join(" "),
                      "model-slow",
                      true
                    )
                  }
                  style={{
                    flex: 1,
                    padding: "8px 10px",
                    borderRadius: 10,
                    border: "1.5px solid var(--brand-500)",
                    backgroundColor: "var(--brand-50)",
                    color: "var(--brand-600)",
                    fontSize: "0.78rem",
                    fontWeight: 900,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 5,
                  }}
                >
                  <Turtle size={15} />
                  Yavaş Kölgələmə
                </button>

                {speakingTag && (
                  <button
                    type="button"
                    onClick={handleStopAudio}
                    style={{
                      padding: "8px 11px",
                      borderRadius: 10,
                      border: "1px solid var(--border-card)",
                      backgroundColor: "var(--bg-card)",
                      color: "var(--pomegranate-600)",
                      fontSize: "0.76rem",
                      fontWeight: 900,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Square size={12} />
                    Dayan
                  </button>
                )}
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: 10 }}
              >
                {prompt.modelAnswerParagraphs.map((para, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: "11px 12px",
                      borderRadius: 12,
                      backgroundColor: "var(--bg-subtle)",
                      border: "1px solid var(--border-card)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                    }}
                  >
                    <p
                      style={{
                        margin: 0,
                        fontSize: "0.9rem",
                        lineHeight: 1.6,
                        fontWeight: 600,
                      }}
                    >
                      {para}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSpeak(para, `para-${idx}`)}
                      style={{
                        alignSelf: "flex-end",
                        padding: "3px 8px",
                        borderRadius: 8,
                        border: "1px solid var(--border-card)",
                        backgroundColor: "var(--bg-card)",
                        color: "var(--brand-600)",
                        fontSize: "0.7rem",
                        fontWeight: 900,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Volume2 size={12} />
                      Abzası dinlə
                    </button>
                  </div>
                ))}
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  marginTop: 2,
                }}
              >
                <div
                  style={{
                    fontSize: "0.82rem",
                    fontWeight: 900,
                    color: "var(--lapis-600)",
                  }}
                >
                  🔍 Niyə bu cavab Band 8.0 alır?
                </div>
                {prompt.modelAnnotations.map((ann) => (
                  <div
                    key={ann.excerptEn}
                    style={{
                      padding: "8px 10px",
                      borderRadius: 10,
                      backgroundColor: "var(--lapis-50)",
                      border: "1px solid var(--border-card)",
                      fontSize: "0.78rem",
                      lineHeight: 1.45,
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 900,
                        color: "var(--lapis-600)",
                        marginBottom: 2,
                      }}
                    >
                      “{ann.excerptEn}”
                    </div>
                    <div
                      style={{ fontWeight: 600, color: "var(--ink-primary)" }}
                    >
                      {ann.noteAz}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        {/* 4-Criterion Self-Assessment Rubric */}
        <section
          className="card"
          style={{
            padding: 14,
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <div>
            <h2 style={{ fontSize: "0.94rem", fontWeight: 900 }}>
              ✅ IELTS Özünüqiymətləndirmə (4 meyar)
            </h2>
            <div
              style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "var(--ink-secondary)",
              }}
            >
              Yerinə yetirdiyin bəndləri işarələ və +25 XP qazan:
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {prompt.rubricChecks.map((item) => {
              const checked = Boolean(checkedRubric[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleToggleRubric(item.id)}
                  aria-pressed={checked}
                  style={{
                    textAlign: "left",
                    padding: "10px 11px",
                    borderRadius: 12,
                    border: checked
                      ? "1.5px solid var(--brand-500)"
                      : "1px solid var(--border-card)",
                    backgroundColor: checked
                      ? "var(--brand-50)"
                      : "var(--bg-subtle)",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 10,
                    cursor: "pointer",
                  }}
                >
                  <span
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 7,
                      border: checked
                        ? "none"
                        : "1.5px solid var(--border-card)",
                      backgroundColor: checked ? "var(--brand-500)" : "#fff",
                      color: "#fff",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      marginTop: 1,
                    }}
                  >
                    {checked && <Check size={14} strokeWidth={3} />}
                  </span>
                  <div>
                    <div
                      style={{
                        fontSize: "0.82rem",
                        fontWeight: 900,
                        color: "var(--ink-primary)",
                      }}
                    >
                      {item.criterionAz}
                    </div>
                    <div
                      style={{
                        fontSize: "0.76rem",
                        fontWeight: 600,
                        color: "var(--ink-secondary)",
                        marginTop: 1,
                      }}
                    >
                      {item.checkAz}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            id="studio-complete-btn"
            className="btn btn-primary"
            onClick={handleCompleteSession}
            disabled={checkedCount === 0}
            style={{
              opacity: checkedCount === 0 ? 0.55 : 1,
              cursor: checkedCount === 0 ? "not-allowed" : "pointer",
            }}
          >
            <CheckCircle2 size={18} />
            Məşqi tamamla (+25 XP)
            <Zap size={15} />
          </button>
        </section>
      </main>

      <BottomNav />
    </>
  );
}
