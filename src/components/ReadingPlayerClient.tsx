"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Headphones,
  Square,
  Turtle,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  playCorrectSfx,
  playEnglishAudio,
  playFanfareSfx,
  playMistakeSfx,
  playTapSfx,
  stopAllAudio,
} from "@/lib/audio";
import { gradeAnswer } from "@/lib/grader";
import type {
  ReadingGloss,
  ReadingPassage,
  ReadingQuestion,
} from "@/lib/readingSchema";
import {
  READING_CATALOG,
  segmentParagraphWithGlosses,
} from "@/lib/readings";
import { useLearnerStore } from "@/lib/store";
import { syncGuestToAccount } from "@/lib/sync";
import { BottomNav } from "./BottomNav";
import { VocabIllustration } from "./VocabIllustration";

interface ReadingPlayerClientProps {
  passage: ReadingPassage;
}

interface CheckedQuestionState {
  isCorrect: boolean;
  userAnswer: string;
  canonicalAnswer: string;
}

const TFNG_LABELS: Record<"True" | "False" | "Not Given", string> = {
  True: "True · Doğru",
  False: "False · Yanlış",
  "Not Given": "Not Given · Mətndə yoxdur",
};

const QUESTION_TYPE_BADGE: Record<ReadingQuestion["type"], string> = {
  true_false_ng: "True / False / Not Given",
  paraphrase_match: "IELTS Parafraz",
  multiple_choice: "Anlama Sualı",
  gap_summary: "Xülasə Tamamlama",
};

export function ReadingPlayerClient({ passage }: ReadingPlayerClientProps) {
  const soundEnabled = useLearnerStore((s) => s.soundEnabled);
  const completedReadings = useLearnerStore((s) => s.completedReadings);
  const recordExerciseReview = useLearnerStore((s) => s.recordExerciseReview);
  const completeLessonSession = useLearnerStore((s) => s.completeLessonSession);

  const [activeGloss, setActiveGloss] = useState<ReadingGloss | null>(null);
  const [showGlossary, setShowGlossary] = useState(false);
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [checkedMap, setCheckedMap] = useState<
    Record<string, CheckedQuestionState>
  >({});
  const [completionResult, setCompletionResult] = useState<{
    accuracy: number;
    earnedXp: number;
    gemsEarned: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, []);

  const fullText = useMemo(
    () => passage.paragraphs.join(" "),
    [passage.paragraphs]
  );

  const segmentedParagraphs = useMemo(
    () =>
      passage.paragraphs.map((p) =>
        segmentParagraphWithGlosses(p, passage.glosses)
      ),
    [passage.paragraphs, passage.glosses]
  );

  const nextReading = useMemo(() => {
    const idx = READING_CATALOG.findIndex((r) => r.id === passage.id);
    if (idx === -1) return null;
    return READING_CATALOG[(idx + 1) % READING_CATALOG.length];
  }, [passage.id]);

  const checkedCount = Object.keys(checkedMap).length;
  const allChecked = checkedCount === passage.questions.length;
  const correctCount = Object.values(checkedMap).filter(
    (c) => c.isCorrect
  ).length;

  const existingRecord = completedReadings?.[passage.id];

  const handleCheckQuestion = (q: ReadingQuestion) => {
    const userVal = (draftAnswers[q.id] ?? "").trim();
    if (!userVal || checkedMap[q.id]) return;

    let isCorrect = false;
    let canonicalAnswer = q.correctAnswer;

    if (q.type === "gap_summary") {
      const res = gradeAnswer(userVal, q.correctAnswer, {
        targetLanguage: "en",
        acceptedAnswers: q.acceptedAnswers,
      });
      isCorrect = res.isCorrect;
      canonicalAnswer = q.correctAnswer;
    } else {
      isCorrect = userVal === q.correctAnswer;
    }

    if (isCorrect) {
      playCorrectSfx(soundEnabled);
    } else {
      playMistakeSfx(soundEnabled);
    }

    setCheckedMap((prev) => ({
      ...prev,
      [q.id]: {
        isCorrect,
        userAnswer: userVal,
        canonicalAnswer,
      },
    }));
  };

  const handleFinishReading = () => {
    if (!allChecked || completionResult) return;

    const accuracy = Math.round(
      (correctCount / Math.max(1, passage.questions.length)) * 100
    );
    const comboBonusXp = accuracy === 100 ? 5 : accuracy >= 80 ? 2 : 0;

    recordExerciseReview(
      passage.glosses.map((g) => g.lexemeId),
      {
        isCorrect: accuracy >= 60,
        hasImperfection: accuracy < 100,
      }
    );

    const res = completeLessonSession({
      lessonId: `reading:${passage.id}`,
      baseXp: 20,
      comboBonusXp,
      accuracy,
    });

    playFanfareSfx(soundEnabled);

    syncGuestToAccount(useLearnerStore.getState()).then((syncRes) => {
      if (syncRes.synced && syncRes.merged) {
        useLearnerStore.getState().applyMergedSnapshot(syncRes.merged);
        useLearnerStore.getState().reconcileStreakForDate();
      }
    });

    setCompletionResult({
      accuracy,
      earnedXp: res.totalEarnedXp,
      gemsEarned: res.gemsEarned,
    });
  };

  return (
    <>
      <header
        className="top-stats-bar"
        style={{ gap: 10, justifyContent: "flex-start" }}
      >
        <Link
          href="/reading"
          id="reading-back-btn"
          aria-label="Oxu siyahısına qayıt"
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
              fontSize: "1rem",
              fontWeight: 900,
              lineHeight: 1.2,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {passage.titleAz}
          </h1>
          <div
            style={{
              fontSize: "0.73rem",
              fontWeight: 700,
              color: "var(--brand-600)",
            }}
          >
            CEFR {passage.cefrLevel} • {passage.ieltsBandHintAz} • ~
            {passage.estimatedMinutes} dəq
          </div>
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
        {/* Intro + Audio Controls Card */}
        <section
          className="card"
          style={{
            padding: 15,
            backgroundColor: "var(--brand-50)",
            borderColor: "var(--brand-100)",
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <VocabIllustration icon={passage.icon} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: "0.96rem",
                  fontWeight: 900,
                  lineHeight: 1.25,
                }}
              >
                {passage.titleEn}
              </div>
              <div
                style={{
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  color: "var(--ink-secondary)",
                  marginTop: 3,
                }}
              >
                {passage.summaryAz}
              </div>
              {existingRecord && (
                <div
                  style={{
                    fontSize: "0.73rem",
                    fontWeight: 800,
                    color: "var(--brand-600)",
                    marginTop: 4,
                  }}
                >
                  ✓ Ən yaxşı nəticə: {existingRecord.bestAccuracy}%
                </div>
              )}
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              id="reading-listen-full-btn"
              className="audio-btn"
              style={{ flex: 1, justifyContent: "center", minHeight: 38 }}
              onClick={() => playEnglishAudio(fullText)}
            >
              <Headphones size={15} /> Mətni dinlə (1.0x)
            </button>
            <button
              type="button"
              id="reading-listen-slow-btn"
              className="audio-btn turtle"
              style={{ flex: 1, justifyContent: "center", minHeight: 38 }}
              onClick={() => playEnglishAudio(fullText, { slow: true })}
            >
              <Turtle size={15} /> Yavaş (0.72x)
            </button>
            <button
              type="button"
              id="reading-stop-audio-btn"
              className="audio-btn"
              style={{ padding: "6px 10px", minHeight: 38 }}
              onClick={() => stopAllAudio()}
              aria-label="Səsi dayandır"
            >
              <Square size={14} />
            </button>
          </div>
        </section>

        {/* Interactive Passage Reader */}
        <section
          className="card"
          style={{
            padding: 16,
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div
            style={{
              fontSize: "0.76rem",
              fontWeight: 800,
              color: "var(--brand-600)",
            }}
          >
            💡 Altı xətli sözlərə toxunaraq tərcüməsini və tələffüzünü gör
          </div>

          {segmentedParagraphs.map((segments, pIdx) => (
            <div
              key={pIdx}
              style={{ display: "flex", flexDirection: "column", gap: 6 }}
            >
              <p
                style={{
                  fontSize: "0.97rem",
                  lineHeight: 1.72,
                  color: "var(--ink-primary)",
                  fontWeight: 500,
                }}
              >
                {segments.map((seg, sIdx) => {
                  if (!seg.gloss) {
                    return <span key={sIdx}>{seg.text}</span>;
                  }
                  const isSelected = activeGloss?.lexemeId === seg.gloss.lexemeId;
                  return (
                    <button
                      key={sIdx}
                      type="button"
                      onClick={() => {
                        playTapSfx(soundEnabled);
                        setActiveGloss(seg.gloss!);
                      }}
                      style={{
                        display: "inline",
                        border: "none",
                        backgroundColor: isSelected
                          ? "var(--brand-100)"
                          : "var(--brand-50)",
                        color: "var(--brand-600)",
                        fontWeight: 800,
                        padding: "0 4px",
                        borderRadius: 5,
                        borderBottom: "2px solid var(--brand-500)",
                        cursor: "pointer",
                        fontSize: "inherit",
                        lineHeight: "inherit",
                      }}
                    >
                      {seg.text}
                    </button>
                  );
                })}
              </p>

              <div>
                <button
                  type="button"
                  className="audio-btn"
                  style={{ padding: "3px 9px", fontSize: "0.72rem" }}
                  onClick={() => playEnglishAudio(passage.paragraphs[pIdx])}
                >
                  <Volume2 size={13} /> Abzas {pIdx + 1}
                </button>
              </div>
            </div>
          ))}
        </section>

        {/* Inline Gloss Popover Card */}
        {activeGloss && (
          <section
            id="reading-active-gloss-card"
            className="card"
            style={{
              padding: 14,
              backgroundColor: "var(--saffron-50)",
              borderColor: "var(--saffron-500)",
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
              <div>
                <strong style={{ fontSize: "1.05rem", fontWeight: 900 }}>
                  {activeGloss.wordEn}
                </strong>{" "}
                <span
                  style={{
                    fontSize: "0.82rem",
                    color: "var(--ink-muted)",
                    fontWeight: 600,
                  }}
                >
                  {activeGloss.ipa}
                </span>
              </div>

              <button
                type="button"
                className="audio-btn"
                style={{ padding: "4px 10px", fontSize: "0.76rem" }}
                onClick={() => playEnglishAudio(activeGloss.wordEn)}
              >
                <Volume2 size={14} /> Dinlə
              </button>
            </div>

            <div
              style={{
                fontSize: "0.95rem",
                fontWeight: 800,
                color: "var(--brand-600)",
              }}
            >
              {activeGloss.az}
            </div>

            <div
              style={{
                fontSize: "0.78rem",
                fontWeight: 700,
                color: "var(--saffron-600)",
              }}
            >
              🔊 {activeGloss.phoneticHintAz}
            </div>

            {activeGloss.collocationEn && activeGloss.collocationAz && (
              <div
                style={{
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  color: "var(--ink-secondary)",
                }}
              >
                Birləşmə: <strong>{activeGloss.collocationEn}</strong> —{" "}
                {activeGloss.collocationAz}
              </div>
            )}
          </section>
        )}

        {/* Collapsible Target Vocabulary Summary */}
        <section className="card" style={{ padding: 12 }}>
          <button
            type="button"
            id="reading-glossary-toggle-btn"
            onClick={() => setShowGlossary((s) => !s)}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              border: "none",
              background: "transparent",
              cursor: "pointer",
              fontSize: "0.88rem",
              fontWeight: 900,
              color: "var(--ink-primary)",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
              <BookOpen size={16} color="var(--brand-600)" />
              Mətnin Açar Sözləri ({passage.glosses.length})
            </span>
            {showGlossary ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
          </button>

          {showGlossary && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 6,
                marginTop: 10,
              }}
            >
              {passage.glosses.map((g) => (
                <button
                  key={g.lexemeId}
                  type="button"
                  className="chip-pill"
                  aria-pressed={activeGloss?.lexemeId === g.lexemeId}
                  onClick={() => {
                    playEnglishAudio(g.wordEn);
                    setActiveGloss(g);
                  }}
                >
                  <span>
                    <strong>{g.wordEn}</strong> — {g.az}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* IELTS Comprehension Questions */}
        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <h2 style={{ fontSize: "1.04rem", fontWeight: 900 }}>
              IELTS Anlama Sualları ({checkedCount}/{passage.questions.length})
            </h2>
            {checkedCount > 0 && (
              <span
                style={{
                  fontSize: "0.78rem",
                  fontWeight: 900,
                  color: "var(--brand-600)",
                }}
              >
                Doğru: {correctCount}/{checkedCount}
              </span>
            )}
          </div>

          {passage.questions.map((q, idx) => {
            const checked = checkedMap[q.id];
            const draft = draftAnswers[q.id] ?? "";

            return (
              <article
                key={q.id}
                className="card"
                style={{
                  padding: 15,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                  borderColor: checked
                    ? checked.isCorrect
                      ? "var(--valid-500)"
                      : "var(--invalid-500)"
                    : "var(--border-card)",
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
                  <span
                    style={{
                      fontSize: "0.7rem",
                      fontWeight: 900,
                      padding: "2px 8px",
                      borderRadius: 999,
                      backgroundColor: "var(--brand-50)",
                      color: "var(--brand-600)",
                      border: "1px solid var(--brand-100)",
                    }}
                  >
                    Sual {idx + 1} • {QUESTION_TYPE_BADGE[q.type]}
                  </span>
                  {checked &&
                    (checked.isCorrect ? (
                      <CheckCircle2 size={18} color="var(--valid-500)" />
                    ) : (
                      <XCircle size={18} color="var(--invalid-500)" />
                    ))}
                </div>

                <div
                  style={{
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    color: "var(--ink-secondary)",
                  }}
                >
                  {q.promptAz}
                </div>

                {q.type === "true_false_ng" && (
                  <>
                    <div
                      style={{
                        fontSize: "0.96rem",
                        fontWeight: 800,
                        color: "var(--ink-primary)",
                        padding: "8px 10px",
                        borderRadius: 10,
                        backgroundColor: "var(--bg-subtle)",
                      }}
                    >
                      “{q.statementEn}”
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 7,
                      }}
                    >
                      {(["True", "False", "Not Given"] as const).map((opt) => {
                        const selected = draft === opt;
                        const isRightOpt =
                          checked && opt === q.correctAnswer;
                        const isWrongSelected =
                          checked && selected && !checked.isCorrect;

                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={Boolean(checked)}
                            onClick={() => {
                              playTapSfx(soundEnabled);
                              setDraftAnswers((prev) => ({
                                ...prev,
                                [q.id]: opt,
                              }));
                            }}
                            style={{
                              textAlign: "left",
                              padding: "10px 12px",
                              borderRadius: 11,
                              cursor: checked ? "default" : "pointer",
                              fontSize: "0.88rem",
                              fontWeight: 800,
                              border: `1.5px solid ${
                                isRightOpt
                                  ? "var(--valid-500)"
                                  : isWrongSelected
                                  ? "var(--invalid-500)"
                                  : selected
                                  ? "var(--brand-500)"
                                  : "var(--border-card)"
                              }`,
                              backgroundColor: isRightOpt
                                ? "var(--valid-100)"
                                : isWrongSelected
                                ? "var(--invalid-100)"
                                : selected
                                ? "var(--brand-50)"
                                : "var(--bg-card)",
                              color: "var(--ink-primary)",
                            }}
                          >
                            {TFNG_LABELS[opt]}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {q.type === "paraphrase_match" && (
                  <>
                    <div
                      style={{
                        fontSize: "0.95rem",
                        fontWeight: 800,
                        color: "var(--brand-600)",
                        padding: "8px 10px",
                        borderRadius: 10,
                        backgroundColor: "var(--brand-50)",
                        border: "1px solid var(--brand-100)",
                      }}
                    >
                      «{q.passageQuoteEn}»
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 7,
                      }}
                    >
                      {q.options.map((opt) => {
                        const selected = draft === opt;
                        const isRightOpt =
                          checked && opt === q.correctAnswer;
                        const isWrongSelected =
                          checked && selected && !checked.isCorrect;

                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={Boolean(checked)}
                            onClick={() => {
                              playTapSfx(soundEnabled);
                              setDraftAnswers((prev) => ({
                                ...prev,
                                [q.id]: opt,
                              }));
                            }}
                            style={{
                              textAlign: "left",
                              padding: "10px 12px",
                              borderRadius: 11,
                              cursor: checked ? "default" : "pointer",
                              fontSize: "0.86rem",
                              fontWeight: 700,
                              border: `1.5px solid ${
                                isRightOpt
                                  ? "var(--valid-500)"
                                  : isWrongSelected
                                  ? "var(--invalid-500)"
                                  : selected
                                  ? "var(--brand-500)"
                                  : "var(--border-card)"
                              }`,
                              backgroundColor: isRightOpt
                                ? "var(--valid-100)"
                                : isWrongSelected
                                ? "var(--invalid-100)"
                                : selected
                                ? "var(--brand-50)"
                                : "var(--bg-card)",
                              color: "var(--ink-primary)",
                            }}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {q.type === "multiple_choice" && (
                  <>
                    <div
                      style={{
                        fontSize: "0.95rem",
                        fontWeight: 800,
                        color: "var(--ink-primary)",
                      }}
                    >
                      {q.questionEn}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 7,
                      }}
                    >
                      {q.options.map((opt) => {
                        const selected = draft === opt;
                        const isRightOpt =
                          checked && opt === q.correctAnswer;
                        const isWrongSelected =
                          checked && selected && !checked.isCorrect;

                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={Boolean(checked)}
                            onClick={() => {
                              playTapSfx(soundEnabled);
                              setDraftAnswers((prev) => ({
                                ...prev,
                                [q.id]: opt,
                              }));
                            }}
                            style={{
                              textAlign: "left",
                              padding: "10px 12px",
                              borderRadius: 11,
                              cursor: checked ? "default" : "pointer",
                              fontSize: "0.86rem",
                              fontWeight: 700,
                              border: `1.5px solid ${
                                isRightOpt
                                  ? "var(--valid-500)"
                                  : isWrongSelected
                                  ? "var(--invalid-500)"
                                  : selected
                                  ? "var(--brand-500)"
                                  : "var(--border-card)"
                              }`,
                              backgroundColor: isRightOpt
                                ? "var(--valid-100)"
                                : isWrongSelected
                                ? "var(--invalid-100)"
                                : selected
                                ? "var(--brand-50)"
                                : "var(--bg-card)",
                              color: "var(--ink-primary)",
                            }}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {q.type === "gap_summary" && (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    <div
                      style={{
                        fontSize: "0.94rem",
                        fontWeight: 700,
                        lineHeight: 1.6,
                        padding: "9px 11px",
                        borderRadius: 10,
                        backgroundColor: "var(--bg-subtle)",
                      }}
                    >
                      {q.sentenceBefore}{" "}
                      <span
                        style={{
                          padding: "1px 8px",
                          borderRadius: 6,
                          borderBottom: "2px solid var(--brand-500)",
                          backgroundColor: "var(--bg-card)",
                          color: "var(--brand-600)",
                          fontWeight: 900,
                        }}
                      >
                        {draft || "_____"}
                      </span>{" "}
                      {q.sentenceAfter}
                    </div>
                    {q.hintAz && (
                      <div
                        style={{
                          fontSize: "0.76rem",
                          fontWeight: 700,
                          color: "var(--saffron-600)",
                        }}
                      >
                        {q.hintAz}
                      </div>
                    )}
                    <input
                      type="text"
                      disabled={Boolean(checked)}
                      value={draft}
                      onChange={(e) =>
                        setDraftAnswers((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !checked) {
                          handleCheckQuestion(q);
                        }
                      }}
                      placeholder="İngiliscə cavabı yazın..."
                      className="lesson-input"
                      style={{ minHeight: 44, fontSize: "0.94rem" }}
                    />
                  </div>
                )}

                {!checked ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!draft.trim()}
                    style={{ minHeight: 42, fontSize: "0.9rem" }}
                    onClick={() => handleCheckQuestion(q)}
                  >
                    <Check size={16} /> Cavabı yoxla
                  </button>
                ) : (
                  <div
                    style={{
                      padding: "9px 11px",
                      borderRadius: 10,
                      backgroundColor: checked.isCorrect
                        ? "var(--valid-100)"
                        : "var(--invalid-100)",
                      color: checked.isCorrect
                        ? "var(--valid-600)"
                        : "var(--invalid-600)",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                    }}
                  >
                    <div style={{ fontWeight: 900, marginBottom: 2 }}>
                      {checked.isCorrect
                        ? "✓ Doğrudur!"
                        : `✕ Düzgün cavab: ${checked.canonicalAnswer}`}
                    </div>
                    <div>{q.explanationAz}</div>
                  </div>
                )}
              </article>
            );
          })}
        </section>

        {/* Completion Action / Summary */}
        {allChecked && !completionResult && (
          <button
            type="button"
            id="reading-complete-btn"
            className="btn btn-primary"
            onClick={handleFinishReading}
          >
            <CheckCircle2 size={18} />
            Mətni tamamla (+20 XP)
          </button>
        )}

        {completionResult && (
          <section
            id="reading-completion-card"
            className="card"
            style={{
              padding: 18,
              backgroundColor: "var(--brand-50)",
              borderColor: "var(--brand-500)",
              display: "flex",
              flexDirection: "column",
              gap: 10,
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontSize: "1.12rem",
                fontWeight: 900,
                color: "var(--brand-600)",
              }}
            >
              🎉 Oxu Məşqi Tamamlandı!
            </div>
            <div
              style={{
                fontSize: "0.9rem",
                fontWeight: 800,
                color: "var(--ink-primary)",
              }}
            >
              Dəqiqlik: {completionResult.accuracy}% • +
              {completionResult.earnedXp} XP • +{completionResult.gemsEarned} 💎
            </div>
            <div
              style={{
                fontSize: "0.78rem",
                fontWeight: 600,
                color: "var(--ink-secondary)",
              }}
            >
              Mətnin {passage.glosses.length} açar sözü SM-2 yaddaş sisteminə
              əlavə olundu.
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {nextReading && nextReading.id !== passage.id && (
                <Link
                  href={`/reading/${nextReading.id}`}
                  className="btn btn-primary"
                >
                  Növbəti mətn: {nextReading.titleAz}
                  <ArrowRight size={17} />
                </Link>
              )}
              <Link href="/reading" className="btn btn-secondary">
                Bütün oxu mətnlərinə qayıt
              </Link>
            </div>
          </section>
        )}
      </main>

      <BottomNav />
    </>
  );
}
