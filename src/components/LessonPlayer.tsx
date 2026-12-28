"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Compass,
  Flag,
  Flame,
  Lock,
  RotateCcw,
  Share2,
  Sparkles,
  Turtle,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import type { Exercise } from "@/lib/schema";
import { isLessonUnlocked, PLACEMENT_TEST } from "@/lib/curriculum";
import { compareLevelTransition, computeLearnerLevel } from "@/lib/levels";
import {
  formatHelperTokenForInput,
  formatTileForBank,
  formatTileForTray,
  resolveLexemeIdsForPairs,
} from "@/lib/lessonHelpers";
import { gradeAnswer, type GradeResult } from "@/lib/grader";
import {
  playCorrectSfx,
  playEnglishAudio,
  playFanfareSfx,
  playMistakeSfx,
  playTapSfx,
} from "@/lib/audio";
import { useLearnerStore } from "@/lib/store";
import { pushContentReportToSupabase, syncGuestToAccount } from "@/lib/sync";
import { trackEvent } from "@/lib/analytics";
import { BulbulMascot } from "./BulbulMascot";
import { LevelProgressCard } from "./LevelProgressCard";
import { VocabIllustration } from "./VocabIllustration";
import { StreakShareModal } from "./StreakShareModal";

interface QueueItem {
  itemKey: string;
  exercise: Exercise;
  isRetry: boolean;
}

interface LessonPlayerProps {
  lessonId: string;
  titleAz: string;
  xpReward: number;
  exercises: Exercise[];
  onExit?: () => void;
}

const AZ_CHARS = ["ə", "ı", "ö", "ü", "ğ", "ş", "ç"] as const;

function deterministicShuffle<T>(arr: T[], seedStr: string): T[] {
  const copy = [...arr];
  let seed = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    seed ^= seedStr.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  for (let i = copy.length - 1; i > 0; i--) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const j = Math.abs(seed) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  if (copy.length >= 3 && copy.every((item, idx) => item === arr[idx])) {
    [copy[0], copy[1]] = [copy[1], copy[0]];
  }
  return copy;
}

export function LessonPlayer({
  lessonId,
  titleAz,
  xpReward,
  exercises,
  onExit,
}: LessonPlayerProps) {
  const router = useRouter();
  const isPracticeOrPack =
    lessonId === "practice" || lessonId.startsWith("pack:");
  const hasHydrated = useLearnerStore((s) => s.hasHydrated);
  const completedLessons = useLearnerStore((s) => s.completedLessons);
  const completedReadings = useLearnerStore((s) => s.completedReadings);
  const completedStudioPrompts = useLearnerStore(
    (s) => s.completedStudioPrompts
  );
  const srs = useLearnerStore((s) => s.srs);
  const unlockedUnit = useLearnerStore((s) => s.unlockedUnit);
  const levelScale = useLearnerStore((s) => s.levelScale);
  const setLevelScale = useLearnerStore((s) => s.setLevelScale);
  const soundEnabled = useLearnerStore((s) => s.soundEnabled);
  const toggleSound = useLearnerStore((s) => s.toggleSound);
  const recordExerciseReview = useLearnerStore((s) => s.recordExerciseReview);
  const completeLessonSession = useLearnerStore((s) => s.completeLessonSession);
  const addContentReport = useLearnerStore((s) => s.addContentReport);
  const totalXpInStore = useLearnerStore((s) => s.totalXp);
  const [initialSrs] = useState(() => useLearnerStore.getState().srs);

  const completedIds = useMemo(
    () => Object.keys(completedLessons),
    [completedLessons]
  );
  const completedLessonsCount = completedIds.length;

  const isLockedRoute = useMemo(() => {
    if (isPracticeOrPack) return false;
    if (!hasHydrated) return false;
    return !isLessonUnlocked(lessonId, completedIds, unlockedUnit);
  }, [lessonId, isPracticeOrPack, hasHydrated, completedIds, unlockedUnit]);

  const initialCount = exercises.length;

  const [queue, setQueue] = useState<QueueItem[]>(() =>
    exercises.map((ex, idx) => ({
      itemKey: `${ex.id}_${idx}`,
      exercise: ex,
      isRetry: false,
    }))
  );
  const [cursor, setCursor] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [firstTryCorrectCount, setFirstTryCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);

  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [selectedTileIndices, setSelectedTileIndices] = useState<number[]>([]);
  const [typedText, setTypedText] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [selectedAzPairId, setSelectedAzPairId] = useState<string | null>(null);
  const [selectedEnPairId, setSelectedEnPairId] = useState<string | null>(null);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [mismatchedPairIds, setMismatchedPairIds] = useState<string[]>([]);
  const [wrongFlashPair, setWrongFlashPair] = useState<{
    azId: string;
    enId: string;
  } | null>(null);
  const [pairMistakes, setPairMistakes] = useState(0);
  const wrongFlashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    userAnswer: string;
    canonicalAnswer: string;
    diacriticMessageAz?: string;
    hasTypo?: boolean;
    explanationAz: string;
    reported?: boolean;
  } | null>(null);

  const [completionSummary, setCompletionSummary] = useState<{
    totalEarnedXp: number;
    comboBonusXp: number;
    accuracy: number;
    gemsEarned: number;
    newStreak: number;
    preCompletedIds: string[];
    preUnlockedUnit: number;
  } | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);

  const currentItem = queue[cursor] as QueueItem | undefined;
  const currentEx = currentItem?.exercise;

  const shuffledTiles = useMemo(() => {
    if (!currentEx || !currentItem) return [];
    if (
      currentEx.type === "word_bank" ||
      currentEx.type === "listen_and_build"
    ) {
      const tileLang: "en" | "az" =
        currentEx.type === "word_bank" && currentEx.direction === "en_to_az"
          ? "az"
          : "en";
      return deterministicShuffle(currentEx.tiles, currentItem.itemKey).map(
        (tile) => formatTileForBank(tile, tileLang)
      );
    }
    return [];
  }, [currentEx, currentItem]);

  const shuffledMcOptions = useMemo(() => {
    if (!currentEx || !currentItem) return [];
    if (
      currentEx.type === "multiple_choice_intro" ||
      currentEx.type === "fill_blank"
    ) {
      return deterministicShuffle(currentEx.options, currentItem.itemKey);
    }
    return [];
  }, [currentEx, currentItem]);

  const shuffledRightPairs = useMemo(() => {
    if (!currentEx || !currentItem || currentEx.type !== "match_pairs") {
      return [];
    }
    return deterministicShuffle(currentEx.pairs, `${currentItem.itemKey}_en`);
  }, [currentEx, currentItem]);

  // Clean up flash timer on unmount
  useEffect(() => {
    return () => {
      if (wrongFlashTimerRef.current) {
        clearTimeout(wrongFlashTimerRef.current);
      }
    };
  }, []);

  // Auto-play English audio when entering a new unlocked exercise
  useEffect(() => {
    if (!currentEx || (!isPracticeOrPack && !hasHydrated) || isLockedRoute) {
      return;
    }

    if (
      currentEx.type === "multiple_choice_intro" ||
      currentEx.type === "listen_and_build"
    ) {
      playEnglishAudio(currentEx.audioText);
    } else if (
      (currentEx.type === "word_bank" || currentEx.type === "type_answer") &&
      currentEx.direction === "en_to_az"
    ) {
      playEnglishAudio(currentEx.audioText);
    }
  }, [
    currentItem?.itemKey,
    currentEx,
    isPracticeOrPack,
    hasHydrated,
    isLockedRoute,
  ]);

  const handlePairSelect = (
    side: "az" | "en",
    pairId: string,
    audioText?: string
  ) => {
    if (
      feedback ||
      matchedPairIds.includes(pairId) ||
      !currentEx ||
      currentEx.type !== "match_pairs"
    ) {
      return;
    }

    // Cancel any active wrong-flash highlight immediately so new clicks never lag or get wiped (Bug #10)
    if (wrongFlashTimerRef.current) {
      clearTimeout(wrongFlashTimerRef.current);
      wrongFlashTimerRef.current = null;
    }
    if (wrongFlashPair) {
      setWrongFlashPair(null);
    }

    playTapSfx(soundEnabled);
    if (side === "en" && audioText) {
      playEnglishAudio(audioText);
    }

    const nextAz = side === "az" ? pairId : selectedAzPairId;
    const nextEn = side === "en" ? pairId : selectedEnPairId;

    if (!nextAz || !nextEn) {
      if (side === "az") setSelectedAzPairId(pairId);
      if (side === "en") setSelectedEnPairId(pairId);
      return;
    }

    // Both sides selected — clear active selection synchronously!
    setSelectedAzPairId(null);
    setSelectedEnPairId(null);

    if (nextAz === nextEn) {
      const updatedMatched = [...matchedPairIds, nextAz];
      setMatchedPairIds(updatedMatched);

      if (updatedMatched.length === currentEx.pairs.length) {
        if (pairMistakes === 0) {
          playCorrectSfx(soundEnabled);
          const nextCombo = combo + 1;
          setCombo(nextCombo);
          setMaxCombo((m) => Math.max(m, nextCombo));
          setSolvedCount((c) => c + 1);
          if (!currentItem?.isRetry) {
            setFirstTryCorrectCount((c) => c + 1);
          }
          recordExerciseReview(currentEx.lexemeIds, {
            isCorrect: true,
            isRetry: currentItem?.isRetry,
          });
          setFeedback({
            isCorrect: true,
            userAnswer: "5 / 5 cütlük",
            canonicalAnswer: "5 / 5 cütlük",
            explanationAz: currentEx.explanationAz,
          });
        } else {
          // Mistakes occurred during match_pairs: mark missed lexemes weak & re-queue (Bug #8)!
          const failedLexemes = resolveLexemeIdsForPairs(
            currentEx,
            new Set(mismatchedPairIds)
          );
          recordExerciseReview(failedLexemes, { isCorrect: false });
          setQueue((prev) => [
            ...prev,
            {
              itemKey: `${currentEx.id}_retry_${prev.length}`,
              exercise: currentEx,
              isRetry: true,
            },
          ]);
          setFeedback({
            isCorrect: false,
            userAnswer: `${pairMistakes} xəta ilə tamamlandı`,
            canonicalAnswer: "Bütün 5 cütlüyü səhvsiz birləşdirin",
            explanationAz: `${pairMistakes} yanlış cəhd oldu — dərsin sonunda bu cütlükləri yenidən təkrar edəcəyik!`,
          });
        }
      }
    } else {
      playMistakeSfx(soundEnabled);
      setCombo(0);
      setPairMistakes((m) => m + 1);
      setMismatchedPairIds((prev) =>
        Array.from(new Set([...prev, nextAz, nextEn]))
      );
      setWrongFlashPair({ azId: nextAz, enId: nextEn });
      wrongFlashTimerRef.current = setTimeout(() => {
        setWrongFlashPair(null);
        wrongFlashTimerRef.current = null;
      }, 360);
    }
  };

  const canCheckAnswer = useMemo(() => {
    if (!currentEx || feedback) return false;
    switch (currentEx.type) {
      case "multiple_choice_intro":
      case "fill_blank":
        return Boolean(selectedOption);
      case "word_bank":
      case "listen_and_build":
        return selectedTileIndices.length > 0;
      case "type_answer":
        return typedText.trim().length > 0;
      case "match_pairs":
        return false;
    }
  }, [currentEx, feedback, selectedOption, selectedTileIndices, typedText]);

  const handleCheck = () => {
    if (!currentEx || !currentItem || feedback) return;

    let isCorrect = false;
    let userAnswer = "";
    let canonicalAnswer = "";
    let gradeRes: GradeResult | null = null;

    if (
      currentEx.type === "multiple_choice_intro" ||
      currentEx.type === "fill_blank"
    ) {
      userAnswer = selectedOption ?? "";
      canonicalAnswer = currentEx.correctAnswer;
      isCorrect = userAnswer === currentEx.correctAnswer;
      if (isCorrect) {
        playEnglishAudio(currentEx.audioText);
      }
    } else if (currentEx.type === "word_bank") {
      const targetLanguage = currentEx.direction === "az_to_en" ? "en" : "az";
      userAnswer = selectedTileIndices
        .map((idx, pos) =>
          formatTileForTray(shuffledTiles[idx], pos, targetLanguage)
        )
        .join(" ");
      canonicalAnswer = currentEx.correctSentence;
      gradeRes = gradeAnswer(userAnswer, currentEx.correctSentence, {
        targetLanguage,
        acceptedAnswers: currentEx.acceptedAnswers,
      });
      isCorrect = gradeRes.isCorrect;
      if (isCorrect && targetLanguage === "en") {
        playEnglishAudio(currentEx.audioText);
      }
    } else if (currentEx.type === "listen_and_build") {
      userAnswer = selectedTileIndices
        .map((idx, pos) => formatTileForTray(shuffledTiles[idx], pos, "en"))
        .join(" ");
      canonicalAnswer = `${currentEx.correctSentence} (${currentEx.meaningAz})`;
      gradeRes = gradeAnswer(userAnswer, currentEx.correctSentence, {
        targetLanguage: "en",
        acceptedAnswers: currentEx.acceptedAnswers,
      });
      isCorrect = gradeRes.isCorrect;
    } else if (currentEx.type === "type_answer") {
      userAnswer = typedText.trim();
      canonicalAnswer = currentEx.correctAnswer;
      const targetLanguage = currentEx.direction === "az_to_en" ? "en" : "az";
      gradeRes = gradeAnswer(userAnswer, currentEx.correctAnswer, {
        targetLanguage,
        acceptedAnswers: currentEx.acceptedAnswers,
      });
      isCorrect = gradeRes.isCorrect;
      if (isCorrect && targetLanguage === "en") {
        playEnglishAudio(currentEx.audioText);
      }
    }

    if (isCorrect) {
      playCorrectSfx(soundEnabled);
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setSolvedCount((c) => c + 1);
      if (!currentItem.isRetry) {
        setFirstTryCorrectCount((c) => c + 1);
      }
      recordExerciseReview(currentEx.lexemeIds, {
        isCorrect: true,
        isRetry: currentItem.isRetry,
        hasImperfection: Boolean(
          gradeRes?.diacriticReminder || gradeRes?.hasTypo
        ),
      });
    } else {
      playMistakeSfx(soundEnabled);
      setCombo(0);
      recordExerciseReview(currentEx.lexemeIds, { isCorrect: false });
      setQueue((prev) => [
        ...prev,
        {
          itemKey: `${currentEx.id}_retry_${prev.length}`,
          exercise: currentEx,
          isRetry: true,
        },
      ]);
    }

    setFeedback({
      isCorrect,
      userAnswer,
      canonicalAnswer: gradeRes?.matchedAnswer || canonicalAnswer,
      diacriticMessageAz: gradeRes?.diacriticMessageAz,
      hasTypo: gradeRes?.hasTypo,
      explanationAz: currentEx.explanationAz,
    });
  };

  const handleContinue = () => {
    if (cursor + 1 < queue.length) {
      if (wrongFlashTimerRef.current) {
        clearTimeout(wrongFlashTimerRef.current);
        wrongFlashTimerRef.current = null;
      }
      setSelectedOption(null);
      setSelectedTileIndices([]);
      setTypedText("");
      setSelectedAzPairId(null);
      setSelectedEnPairId(null);
      setMatchedPairIds([]);
      setMismatchedPairIds([]);
      setWrongFlashPair(null);
      setPairMistakes(0);
      setFeedback(null);
      setCursor((c) => c + 1);
      return;
    }

    const accuracy = Math.round((firstTryCorrectCount / initialCount) * 100);
    const comboBonusXp =
      accuracy === 100 ? 5 : maxCombo >= 5 ? 3 : maxCombo >= 3 ? 2 : 0;

    const preState = useLearnerStore.getState();
    const preCompletedIds = Object.keys(preState.completedLessons);
    const preUnlockedUnit = preState.unlockedUnit;

    playFanfareSfx(soundEnabled);
    const result = completeLessonSession({
      lessonId,
      baseXp: xpReward,
      comboBonusXp,
      accuracy,
    });

    trackEvent("lesson_completed", {
      lessonId,
      accuracy,
      earnedXp: result.totalEarnedXp,
      streak: result.newStreak,
    });

    syncGuestToAccount(useLearnerStore.getState()).then((syncRes) => {
      if (syncRes.synced && syncRes.merged) {
        useLearnerStore.getState().applyMergedSnapshot(syncRes.merged);
        useLearnerStore.getState().reconcileStreakForDate();
      }
    });

    setCompletionSummary({
      totalEarnedXp: result.totalEarnedXp,
      comboBonusXp,
      accuracy,
      gemsEarned: result.gemsEarned,
      newStreak: result.newStreak,
      preCompletedIds,
      preUnlockedUnit,
    });
  };

  /**
   * Inserts either a single Azerbaijani diacritic letter or an English contraction helper chip,
   * capitalizing ONLY the first character when at index 0 (fixes Bug #9: I'm -> I'm, don't -> Don't).
   */
  const handleInsertHelperToken = (
    rawToken: string,
    mode: "az_char" | "en_chip"
  ) => {
    playTapSfx(soundEnabled);
    const el = inputRef.current;
    const start = el?.selectionStart ?? typedText.length;
    const end = el?.selectionEnd ?? typedText.length;

    const { nextValue, nextCursorPos } = formatHelperTokenForInput({
      rawToken,
      mode,
      currentValue: typedText,
      selectionStart: start,
      selectionEnd: end,
    });
    setTypedText(nextValue);

    if (el) {
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(nextCursorPos, nextCursorPos);
      });
    }
  };

  const handleReportIssue = () => {
    if (!feedback || !currentEx || feedback.reported) return;
    const report = addContentReport({
      lessonId,
      exerciseId: currentEx.id,
      userAnswer: feedback.userAnswer,
      expectedAnswer: feedback.canonicalAnswer,
    });
    pushContentReportToSupabase(report);
    setFeedback({ ...feedback, reported: true });
  };

  // Wait for IndexedDB hydration on curriculum lessons before checking lock status
  if (!isPracticeOrPack && !hasHydrated) {
    return (
      <main
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          color: "var(--ink-secondary)",
          fontWeight: 800,
        }}
      >
        Dərs yüklənir...
      </main>
    );
  }

  // Direct-URL guard for locked lessons (Bug #5)
  if (isLockedRoute && !completionSummary) {
    return (
      <main
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "28px 20px",
          textAlign: "center",
          gap: 14,
        }}
      >
        <BulbulMascot pose="grammar-tip" size={132} />
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "5px 12px",
            borderRadius: 999,
            backgroundColor: "var(--bg-subtle)",
            color: "var(--ink-secondary)",
            fontSize: "0.82rem",
            fontWeight: 900,
          }}
        >
          <Lock size={14} /> Dərs {lessonId.replace("-", ".")} kilidlidir
        </span>

        <h1 style={{ fontSize: "1.45rem", fontWeight: 900, lineHeight: 1.25 }}>
          Bu dərs hələ açılmayıb
        </h1>

        <p
          style={{
            color: "var(--ink-secondary)",
            fontWeight: 600,
            fontSize: "0.94rem",
            maxWidth: 360,
          }}
        >
          Dərsləri ardıcıllıqla tamamladıqca yeni dərslər açılır. Əgər bu
          mövzunu artıq bilirsənsə, {PLACEMENT_TEST.questions.length} suallıq
          səviyyə yoxlamasından keçərək bölməni dərhal aça bilərsən!
        </p>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 10,
            width: "100%",
            marginTop: 8,
          }}
        >
          <Link
            href="/learn"
            id="locked-back-to-learn-btn"
            className="btn btn-primary"
          >
            <ArrowLeft size={18} /> Tədris yoluna qayıt
          </Link>

          <Link
            href="/placement"
            id="locked-go-placement-btn"
            className="btn btn-secondary"
          >
            <Compass size={18} color="var(--saffron-500)" /> Səviyyəni yoxla
          </Link>
        </div>
      </main>
    );
  }

  // Celebration Screen
  if (completionSummary) {
    const levelBefore = computeLearnerLevel({
      completedLessons: completionSummary.preCompletedIds,
      unlockedUnit: completionSummary.preUnlockedUnit,
      scale: levelScale,
      srs: initialSrs,
      completedReadings,
      completedStudioPrompts,
    });
    const levelAfter = computeLearnerLevel({
      completedLessons: completedIds,
      unlockedUnit,
      scale: levelScale,
      srs,
      completedReadings,
      completedStudioPrompts,
    });
    const levelTransition = compareLevelTransition(levelBefore, levelAfter);

    return (
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "28px 20px 24px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: 12,
            marginTop: 12,
          }}
        >
          <BulbulMascot pose="celebrating" size={146} />
          <span
            style={{
              padding: "5px 14px",
              borderRadius: 999,
              backgroundColor: "var(--saffron-100)",
              color: "var(--saffron-600)",
              fontWeight: 800,
              fontSize: "0.86rem",
            }}
          >
            🎉 Dərs Tamamlandı!
          </span>
          <h1 style={{ fontSize: "1.72rem", fontWeight: 900, lineHeight: 1.2 }}>
            Afərin! Bülbül kimi öyrənirsən!
          </h1>
          <p style={{ color: "var(--ink-secondary)", fontWeight: 600 }}>
            «{titleAz}» dərsinin bütün tapşırıqlarını 100% düzgün tamamladın.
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
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 10,
              width: "100%",
              marginTop: 4,
            }}
          >
            <div
              className="card"
              style={{ padding: "14px 10px", textAlign: "center" }}
            >
              <div
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 800,
                  color: "var(--ink-muted)",
                }}
              >
                QAZANILAN XP
              </div>
              <div
                style={{
                  fontSize: "1.35rem",
                  fontWeight: 900,
                  color: "var(--brand-500)",
                  marginTop: 4,
                }}
              >
                +{completionSummary.totalEarnedXp}
              </div>
              {completionSummary.comboBonusXp > 0 && (
                <div
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 800,
                    color: "var(--saffron-600)",
                  }}
                >
                  +{completionSummary.comboBonusXp} kombo!
                </div>
              )}
            </div>

            <div
              className="card"
              style={{ padding: "14px 10px", textAlign: "center" }}
            >
              <div
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 800,
                  color: "var(--ink-muted)",
                }}
              >
                DƏQİQLİK
              </div>
              <div
                style={{
                  fontSize: "1.35rem",
                  fontWeight: 900,
                  color: "var(--pomegranate-500)",
                  marginTop: 4,
                }}
              >
                {completionSummary.accuracy}%
              </div>
              <div
                style={{
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  color: "var(--ink-secondary)",
                }}
              >
                İlk cəhddən
              </div>
            </div>

            <div
              className="card"
              style={{ padding: "14px 10px", textAlign: "center" }}
            >
              <div
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 800,
                  color: "var(--ink-muted)",
                }}
              >
                SERİYA
              </div>
              <div
                style={{
                  fontSize: "1.35rem",
                  fontWeight: 900,
                  color: "var(--saffron-500)",
                  marginTop: 4,
                }}
              >
                🔥 {completionSummary.newStreak}
              </div>
              <div
                style={{
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  color: "var(--ink-secondary)",
                }}
              >
                +{completionSummary.gemsEarned} 💎 daş
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 10,
            marginTop: 24,
          }}
        >
          <button
            type="button"
            id="celebration-share-streak-btn"
            className="btn btn-secondary"
            onClick={() => setShareModalOpen(true)}
          >
            <Share2 size={18} />
            Seriya Uğur Kartını Paylaş
          </button>

          <button
            type="button"
            id="celebration-continue-btn"
            className="btn btn-primary"
            onClick={() => (onExit ? onExit() : router.push("/learn"))}
          >
            Davam et
          </button>
        </div>

        <StreakShareModal
          isOpen={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          stats={{
            streakDays: completionSummary.newStreak,
            totalXp: totalXpInStore,
            completedLessonsCount: Math.max(1, completedLessonsCount),
            levelBadge: levelAfter.shortBadge,
          }}
        />
      </div>
    );
  }

  if (!currentEx || !currentItem) {
    return null;
  }

  const progressPct = Math.min(
    100,
    Math.round((solvedCount / initialCount) * 100)
  );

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
      {/* Top Lesson Progress Header */}
      <header
        style={{
          padding: "calc(14px + var(--sat)) 16px 10px",
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        <button
          type="button"
          id="exit-lesson-btn"
          onClick={() => (onExit ? onExit() : router.push("/learn"))}
          aria-label="Dərsdən çıx"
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
            flexShrink: 0,
          }}
        >
          <X size={19} color="var(--ink-secondary)" />
        </button>

        <div
          style={{
            flex: 1,
            height: 10,
            borderRadius: 999,
            backgroundColor: "var(--bg-muted)",
            overflow: "hidden",
          }}
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <motion.div
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            style={{
              height: "100%",
              borderRadius: 999,
              backgroundColor: "var(--brand-500)",
            }}
          />
        </div>

        <span
          style={{
            fontSize: "0.78rem",
            fontWeight: 900,
            color: "var(--ink-secondary)",
            flexShrink: 0,
          }}
        >
          {solvedCount}/{initialCount}
        </span>

        {combo >= 2 && (
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 3,
              padding: "3px 8px",
              borderRadius: 999,
              backgroundColor: "var(--saffron-100)",
              color: "var(--saffron-600)",
              fontSize: "0.78rem",
              fontWeight: 900,
              flexShrink: 0,
            }}
          >
            <Flame size={13} /> {combo}x
          </span>
        )}

        <button
          type="button"
          id="toggle-sound-btn"
          onClick={toggleSound}
          aria-label={
            soundEnabled ? "Səs effektlərini söndür" : "Səs effektlərini yandır"
          }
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
            flexShrink: 0,
          }}
        >
          {soundEnabled ? (
            <Volume2 size={17} color="var(--brand-500)" />
          ) : (
            <VolumeX size={17} color="var(--ink-muted)" />
          )}
        </button>
      </header>

      {/* Main Exercise Body */}
      <main
        style={{
          flex: 1,
          padding: "8px 18px 20px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={currentItem.itemKey}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.2 }}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 16,
              flex: 1,
            }}
          >
            {currentItem.isRetry && (
              <div
                style={{
                  alignSelf: "flex-start",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "4px 12px",
                  borderRadius: 999,
                  backgroundColor: "var(--saffron-100)",
                  color: "var(--saffron-600)",
                  fontSize: "0.8rem",
                  fontWeight: 800,
                }}
              >
                <RotateCcw size={14} /> Əvvəlki səhvi düzəldək!
              </div>
            )}

            {/* 1. MULTIPLE CHOICE INTRO */}
            {currentEx.type === "multiple_choice_intro" && (
              <>
                <span
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 900,
                    color: "var(--brand-500)",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                  }}
                >
                  ✨ Yeni Söz və İfadə
                </span>
                <h1
                  style={{
                    fontSize: "1.28rem",
                    fontWeight: 900,
                    lineHeight: 1.3,
                  }}
                >
                  {currentEx.promptAz}
                </h1>

                <div
                  className="card"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    backgroundColor: "var(--bg-card)",
                  }}
                >
                  <VocabIllustration icon={currentEx.icon} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: "1.34rem", fontWeight: 900 }}>
                      {currentEx.wordEn}
                    </div>
                    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                      <button
                        type="button"
                        className="audio-btn"
                        style={{ padding: "6px 12px", fontSize: "0.85rem" }}
                        onClick={() => playEnglishAudio(currentEx.audioText)}
                      >
                        <Volume2 size={16} /> Dinlə
                      </button>
                      <button
                        type="button"
                        className="audio-btn turtle"
                        style={{ padding: "6px 11px", fontSize: "0.85rem" }}
                        onClick={() =>
                          playEnglishAudio(currentEx.audioText, { slow: true })
                        }
                        aria-label="Yavaş dinlə (0.72x)"
                      >
                        <Turtle size={16} /> 0.72x
                      </button>
                    </div>
                  </div>
                </div>

                {currentEx.phoneticHintAz && (
                  <div
                    style={{
                      padding: "10px 13px",
                      borderRadius: 12,
                      backgroundColor: "var(--saffron-50)",
                      border: "1.5px solid var(--saffron-100)",
                      color: "var(--saffron-600)",
                      fontSize: "0.86rem",
                      fontWeight: 700,
                    }}
                  >
                    🔊 Tələffüz körpüsü: {currentEx.phoneticHintAz}
                  </div>
                )}

                <div
                  style={{ display: "flex", flexDirection: "column", gap: 10 }}
                >
                  {shuffledMcOptions.map((opt, idx) => {
                    const isSel = selectedOption === opt;
                    const cls = feedback
                      ? opt === currentEx.correctAnswer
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
                        id={`mc-option-${idx}`}
                        disabled={Boolean(feedback)}
                        className={`option-card ${cls}`}
                        onClick={() => {
                          playTapSfx(soundEnabled);
                          setSelectedOption(opt);
                        }}
                      >
                        <span>{opt}</span>
                        <span
                          style={{
                            width: 25,
                            height: 25,
                            borderRadius: 7,
                            border: "1.5px solid var(--border-card)",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "0.78rem",
                            color: "var(--ink-muted)",
                          }}
                        >
                          {idx + 1}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* 2. WORD BANK */}
            {currentEx.type === "word_bank" && (
              <>
                <h1 style={{ fontSize: "1.26rem", fontWeight: 900 }}>
                  {currentEx.direction === "az_to_en"
                    ? "Bu cümləni İngiliscə qurun:"
                    : "Bu cümləni Azərbaycanca qurun:"}
                </h1>

                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <BulbulMascot pose="encouraging" size={76} />
                  <div className="card" style={{ flex: 1, padding: "12px 15px" }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <span style={{ fontSize: "1.06rem", fontWeight: 800 }}>
                        {currentEx.prompt}
                      </span>
                      {currentEx.direction === "en_to_az" && (
                        <button
                          type="button"
                          className="audio-btn"
                          style={{
                            width: 36,
                            height: 36,
                            padding: 0,
                            flexShrink: 0,
                          }}
                          onClick={() => playEnglishAudio(currentEx.audioText)}
                          aria-label="Cümləni dinlə"
                        >
                          <Volume2 size={17} />
                        </button>
                      )}
                    </div>
                    {currentEx.contextHintAz && (
                      <div
                        style={{
                          marginTop: 6,
                          fontSize: "0.82rem",
                          fontWeight: 800,
                          color: "var(--brand-600)",
                        }}
                      >
                        👤 İpucu: {currentEx.contextHintAz}
                      </div>
                    )}
                  </div>
                </div>

                {/* Selected Tiles Tray */}
                <div
                  style={{
                    minHeight: 74,
                    padding: 12,
                    borderRadius: 14,
                    backgroundColor: "var(--bg-subtle)",
                    border: "1.5px dashed var(--border-card-lip)",
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                    alignContent: "flex-start",
                  }}
                >
                  {selectedTileIndices.length === 0 && (
                    <span
                      style={{
                        color: "var(--ink-muted)",
                        fontSize: "0.92rem",
                        fontWeight: 600,
                        margin: "auto 4px",
                      }}
                    >
                      Aşağıdakı sözlərə toxunaraq cümləni düzün...
                    </span>
                  )}
                  {selectedTileIndices.map((tileIdx, pos) => (
                    <button
                      key={`sel-${tileIdx}-${pos}`}
                      type="button"
                      disabled={Boolean(feedback)}
                      className="word-tile selected-tray"
                      onClick={() => {
                        playTapSfx(soundEnabled);
                        setSelectedTileIndices((prev) =>
                          prev.filter((_, i) => i !== pos)
                        );
                      }}
                    >
                      {formatTileForTray(
                        shuffledTiles[tileIdx],
                        pos,
                        currentEx.direction === "az_to_en" ? "en" : "az"
                      )}
                    </button>
                  ))}
                </div>

                {/* Available Word Bank */}
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                    justifyContent: "center",
                    marginTop: 4,
                  }}
                >
                  {shuffledTiles.map((tile, idx) => {
                    const isUsed = selectedTileIndices.includes(idx);
                    return (
                      <button
                        key={`bank-${idx}-${tile}`}
                        type="button"
                        id={`word-tile-${idx}`}
                        disabled={isUsed || Boolean(feedback)}
                        className={`word-tile ${isUsed ? "used" : ""}`}
                        onClick={() => {
                          playTapSfx(soundEnabled);
                          if (currentEx.direction === "az_to_en") {
                            playEnglishAudio(tile);
                          }
                          setSelectedTileIndices((prev) => [...prev, idx]);
                        }}
                      >
                        {tile}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* 3. LISTEN AND BUILD */}
            {currentEx.type === "listen_and_build" && (
              <>
                <h1 style={{ fontSize: "1.26rem", fontWeight: 900 }}>
                  {currentEx.promptAz}
                </h1>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 14,
                    padding: "12px 0 6px",
                  }}
                >
                  <button
                    type="button"
                    id="listen-normal-btn"
                    className="audio-btn"
                    style={{ width: 82, height: 82, borderRadius: 22 }}
                    onClick={() => playEnglishAudio(currentEx.audioText)}
                    aria-label="Normal sürətlə dinlə (1.0x)"
                  >
                    <Volume2 size={34} />
                  </button>

                  <button
                    type="button"
                    id="listen-slow-btn"
                    className="audio-btn turtle"
                    style={{
                      height: 82,
                      paddingInline: 18,
                      borderRadius: 22,
                      flexDirection: "column",
                      gap: 3,
                    }}
                    onClick={() =>
                      playEnglishAudio(currentEx.audioText, { slow: true })
                    }
                    aria-label="Yavaş sürətlə dinlə (0.72x)"
                  >
                    <Turtle size={26} />
                    <span style={{ fontSize: "0.75rem", fontWeight: 900 }}>
                      0.72x Yavaş
                    </span>
                  </button>
                </div>

                {/* Selected Tiles Tray */}
                <div
                  style={{
                    minHeight: 74,
                    padding: 12,
                    borderRadius: 14,
                    backgroundColor: "var(--bg-subtle)",
                    border: "1.5px dashed var(--border-card-lip)",
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                    alignContent: "flex-start",
                  }}
                >
                  {selectedTileIndices.length === 0 && (
                    <span
                      style={{
                        color: "var(--ink-muted)",
                        fontSize: "0.92rem",
                        fontWeight: 600,
                        margin: "auto 4px",
                      }}
                    >
                      Eşitdiyiniz sözləri sırayla seçin...
                    </span>
                  )}
                  {selectedTileIndices.map((tileIdx, pos) => (
                    <button
                      key={`lsel-${tileIdx}-${pos}`}
                      type="button"
                      disabled={Boolean(feedback)}
                      className="word-tile selected-tray"
                      onClick={() => {
                        playTapSfx(soundEnabled);
                        setSelectedTileIndices((prev) =>
                          prev.filter((_, i) => i !== pos)
                        );
                      }}
                    >
                      {formatTileForTray(shuffledTiles[tileIdx], pos, "en")}
                    </button>
                  ))}
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                    justifyContent: "center",
                  }}
                >
                  {shuffledTiles.map((tile, idx) => {
                    const isUsed = selectedTileIndices.includes(idx);
                    return (
                      <button
                        key={`lbank-${idx}-${tile}`}
                        type="button"
                        id={`listen-tile-${idx}`}
                        disabled={isUsed || Boolean(feedback)}
                        className={`word-tile ${isUsed ? "used" : ""}`}
                        onClick={() => {
                          playTapSfx(soundEnabled);
                          setSelectedTileIndices((prev) => [...prev, idx]);
                        }}
                      >
                        {tile}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* 4. MATCH PAIRS (5 AZ <-> 5 EN) */}
            {currentEx.type === "match_pairs" && (
              <>
                <h1 style={{ fontSize: "1.26rem", fontWeight: 900 }}>
                  {currentEx.promptAz}
                </h1>
                <p
                  style={{
                    fontSize: "0.88rem",
                    color: "var(--ink-secondary)",
                    marginTop: -8,
                  }}
                >
                  Sol sütundakı Azərbaycanca sözü sağdakı İngiliscə qarşılığı ilə
                  birləşdirin:
                </p>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 10,
                    marginTop: 4,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    {currentEx.pairs.map((p) => {
                      const isMatched = matchedPairIds.includes(p.id);
                      const isSelected = selectedAzPairId === p.id;
                      const isWrong = wrongFlashPair?.azId === p.id;
                      const cls = isMatched
                        ? "correct"
                        : isWrong
                        ? "wrong"
                        : isSelected
                        ? "selected"
                        : "";

                      return (
                        <button
                          key={`az-${p.id}`}
                          type="button"
                          id={`pair-az-${p.id}`}
                          disabled={isMatched || Boolean(feedback)}
                          className={`option-card ${cls}`}
                          style={{
                            justifyContent: "center",
                            textAlign: "center",
                            minHeight: 52,
                            opacity: isMatched ? 0.58 : 1,
                          }}
                          onClick={() => handlePairSelect("az", p.id)}
                        >
                          <span>{p.az}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    {shuffledRightPairs.map((p) => {
                      const isMatched = matchedPairIds.includes(p.id);
                      const isSelected = selectedEnPairId === p.id;
                      const isWrong = wrongFlashPair?.enId === p.id;
                      const cls = isMatched
                        ? "correct"
                        : isWrong
                        ? "wrong"
                        : isSelected
                        ? "selected"
                        : "";

                      return (
                        <button
                          key={`en-${p.id}`}
                          type="button"
                          id={`pair-en-${p.id}`}
                          disabled={isMatched || Boolean(feedback)}
                          className={`option-card ${cls}`}
                          style={{
                            justifyContent: "center",
                            textAlign: "center",
                            minHeight: 52,
                            opacity: isMatched ? 0.58 : 1,
                          }}
                          onClick={() =>
                            handlePairSelect("en", p.id, p.audioText || p.en)
                          }
                        >
                          <span>{p.en}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* 5. FILL BLANK */}
            {currentEx.type === "fill_blank" && (
              <>
                <h1 style={{ fontSize: "1.24rem", fontWeight: 900 }}>
                  {currentEx.promptAz}
                </h1>

                <div className="card" style={{ padding: 18 }}>
                  <div
                    style={{
                      fontSize: "0.92rem",
                      fontWeight: 700,
                      color: "var(--ink-secondary)",
                      marginBottom: 10,
                    }}
                  >
                    🇦🇿 {currentEx.translationAz}
                  </div>
                  <div
                    style={{
                      fontSize: "1.24rem",
                      fontWeight: 900,
                      lineHeight: 1.6,
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: 7,
                    }}
                  >
                    {currentEx.sentenceBefore && (
                      <span>{currentEx.sentenceBefore}</span>
                    )}
                    <span
                      style={{
                        minWidth: 74,
                        padding: "3px 14px",
                        borderRadius: 10,
                        borderBottom: "2.5px solid var(--brand-500)",
                        backgroundColor: selectedOption
                          ? "var(--brand-50)"
                          : "var(--bg-subtle)",
                        color: selectedOption
                          ? "var(--brand-600)"
                          : "var(--ink-muted)",
                        textAlign: "center",
                      }}
                    >
                      {selectedOption || "___"}
                    </span>
                    {currentEx.sentenceAfter && (
                      <span>{currentEx.sentenceAfter}</span>
                    )}
                  </div>
                </div>

                <div
                  style={{ display: "flex", flexDirection: "column", gap: 10 }}
                >
                  {shuffledMcOptions.map((opt, idx) => {
                    const isSel = selectedOption === opt;
                    const cls = feedback
                      ? opt === currentEx.correctAnswer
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
                        id={`cloze-option-${idx}`}
                        disabled={Boolean(feedback)}
                        className={`option-card ${cls}`}
                        onClick={() => {
                          playTapSfx(soundEnabled);
                          setSelectedOption(opt);
                        }}
                      >
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* 6. TYPE ANSWER */}
            {currentEx.type === "type_answer" && (
              <>
                <h1 style={{ fontSize: "1.25rem", fontWeight: 900 }}>
                  {currentEx.direction === "az_to_en"
                    ? "İngiliscə tərcüməni yazın:"
                    : "Azərbaycanca tərcüməni yazın:"}
                </h1>

                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <BulbulMascot pose="idle" size={74} />
                  <div className="card" style={{ flex: 1, padding: "12px 15px" }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <span style={{ fontSize: "1.06rem", fontWeight: 800 }}>
                        {currentEx.prompt}
                      </span>
                      {currentEx.direction === "en_to_az" && (
                        <button
                          type="button"
                          className="audio-btn"
                          style={{
                            width: 36,
                            height: 36,
                            padding: 0,
                            flexShrink: 0,
                          }}
                          onClick={() => playEnglishAudio(currentEx.audioText)}
                          aria-label="Tələffüzü dinlə"
                        >
                          <Volume2 size={17} />
                        </button>
                      )}
                    </div>
                    {currentEx.contextHintAz && (
                      <div
                        style={{
                          marginTop: 6,
                          fontSize: "0.82rem",
                          fontWeight: 800,
                          color: "var(--brand-600)",
                        }}
                      >
                        👤 İpucu: {currentEx.contextHintAz}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <input
                    ref={inputRef}
                    id="type-answer-input"
                    type="text"
                    className="lesson-input"
                    disabled={Boolean(feedback)}
                    value={typedText}
                    onChange={(e) => setTypedText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && canCheckAnswer) {
                        e.preventDefault();
                        handleCheck();
                      }
                    }}
                    placeholder={
                      currentEx.direction === "az_to_en"
                        ? "İngiliscə yazın (məs: She is a doctor)..."
                        : "Azərbaycanca yazın..."
                    }
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                  />

                  {/* On-Screen Azerbaijani Tap Bar */}
                  {currentEx.direction === "en_to_az" && (
                    <div>
                      <div
                        style={{
                          fontSize: "0.76rem",
                          fontWeight: 700,
                          color: "var(--ink-muted)",
                          marginTop: 8,
                        }}
                      >
                        Azərbaycan hərfləri:
                      </div>
                      <div className="az-char-bar">
                        {AZ_CHARS.map((ch) => (
                          <button
                            key={ch}
                            type="button"
                            id={`az-chip-${ch}`}
                            disabled={Boolean(feedback)}
                            className="az-char-chip"
                            onClick={() =>
                              handleInsertHelperToken(ch, "az_char")
                            }
                          >
                            {ch}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {currentEx.direction === "az_to_en" && (
                    <div className="az-char-bar">
                      {[
                        "'",
                        "I'm",
                        "isn't",
                        "aren't",
                        "don't",
                        "doesn't",
                        "didn't",
                        "can't",
                      ].map((token) => (
                        <button
                          key={token}
                          type="button"
                          id={`en-chip-${token.replace("'", "") || "apostrophe"}`}
                          disabled={Boolean(feedback)}
                          className="az-char-chip"
                          style={{ fontSize: "0.88rem", paddingInline: 12 }}
                          onClick={() =>
                            handleInsertHelperToken(token, "en_chip")
                          }
                        >
                          {token}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Action Bar OR Elevated Feedback Callout Card */}
      {!feedback ? (
        currentEx.type !== "match_pairs" && (
          <footer className="feedback-footer-wrap">
            <button
              type="button"
              id="check-answer-btn"
              className="btn btn-primary"
              disabled={!canCheckAnswer}
              onClick={handleCheck}
            >
              Yoxla
            </button>
          </footer>
        )
      ) : (
        <motion.footer
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.16 }}
          className="feedback-footer-wrap"
        >
          <div
            className={`feedback-callout ${
              feedback.isCorrect ? "correct" : "wrong"
            }`}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                marginBottom: 6,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 8,
                    backgroundColor: feedback.isCorrect
                      ? "var(--valid-500)"
                      : "var(--invalid-500)",
                    color: "#fff",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {feedback.isCorrect ? <Check size={16} /> : <X size={16} />}
                </span>
                <strong
                  style={{
                    fontSize: "1.05rem",
                    fontWeight: 900,
                    color: feedback.isCorrect
                      ? "var(--valid-600)"
                      : "var(--invalid-600)",
                  }}
                >
                  {feedback.isCorrect ? "Əla!" : "Doğru cavab:"}
                </strong>
              </div>

              {!feedback.isCorrect && currentEx.type !== "match_pairs" && (
                <button
                  type="button"
                  id="report-answer-btn"
                  onClick={handleReportIssue}
                  disabled={Boolean(feedback.reported)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    padding: "4px 9px",
                    borderRadius: 8,
                    border: "1.5px solid var(--invalid-500)",
                    backgroundColor: "#ffffff",
                    color: "var(--invalid-600)",
                    fontSize: "0.74rem",
                    fontWeight: 800,
                    cursor: feedback.reported ? "default" : "pointer",
                  }}
                >
                  <Flag size={12} />
                  {feedback.reported
                    ? "Bildiriş göndərildi ✓"
                    : "Cavabım qəbul edilməli idi"}
                </button>
              )}
            </div>

            {!feedback.isCorrect && (
              <div
                style={{
                  fontSize: "1.02rem",
                  fontWeight: 900,
                  color: "var(--invalid-600)",
                  marginBottom: 6,
                }}
              >
                {feedback.canonicalAnswer}
              </div>
            )}

            {feedback.diacriticMessageAz && (
              <div
                style={{
                  padding: "7px 11px",
                  borderRadius: 10,
                  backgroundColor: "var(--saffron-100)",
                  color: "var(--saffron-600)",
                  fontSize: "0.86rem",
                  fontWeight: 800,
                  marginBottom: 6,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Sparkles size={15} />
                <span>
                  {feedback.diacriticMessageAz} («{feedback.canonicalAnswer}»)
                </span>
              </div>
            )}

            {feedback.hasTypo && (
              <div
                style={{
                  fontSize: "0.84rem",
                  fontWeight: 800,
                  color: "var(--valid-600)",
                  marginBottom: 6,
                }}
              >
                <Zap size={14} style={{ verticalAlign: "middle" }} /> Kiçik hərf
                xətası bağışlandı — dəqiq yazılış: «{feedback.canonicalAnswer}»
              </div>
            )}

            <p
              style={{
                fontSize: "0.88rem",
                fontWeight: 700,
                color: "var(--ink-primary)",
              }}
            >
              💡 {feedback.explanationAz}
            </p>
          </div>

          <button
            type="button"
            id="continue-feedback-btn"
            className={`btn ${
              feedback.isCorrect ? "btn-valid" : "btn-pomegranate"
            }`}
            onClick={handleContinue}
          >
            Davam et
          </button>
        </motion.footer>
      )}
    </div>
  );
}
