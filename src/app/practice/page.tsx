"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, RefreshCw } from "lucide-react";
import {
  buildGeneralReviewExercises,
  buildSrsPracticeExercises,
} from "@/lib/curriculum";
import {
  buildCombinedSrsExercises,
  isPackLexemeId,
  loadPacksForLexemeIds,
} from "@/lib/packs";
import type { Exercise } from "@/lib/schema";
import { selectWeakLexemeIds } from "@/lib/srs";
import { useLearnerStore } from "@/lib/store";
import { LessonPlayer } from "@/components/LessonPlayer";
import { BulbulMascot } from "@/components/BulbulMascot";
import { BottomNav } from "@/components/BottomNav";

interface PracticeSnapshot {
  weakIds: string[];
  completedLessons: string[];
  unlockedUnit: number;
  hasWeakPackIds: boolean;
}

function HydratedPracticeSession() {
  // Snapshot weak IDs once on mount (after IndexedDB hydration is guaranteed)
  // so mid-session SRS updates do not mutate the active exercise list.
  const [snapshot] = useState<PracticeSnapshot>(() => {
    const state = useLearnerStore.getState();
    const weakIds = selectWeakLexemeIds(state.srs, new Date(), 12);
    return {
      weakIds,
      completedLessons: Object.keys(state.completedLessons),
      unlockedUnit: state.unlockedUnit,
      hasWeakPackIds: weakIds.some(isPackLexemeId),
    };
  });

  const [initialWeakExercises, setInitialWeakExercises] = useState<
    Exercise[] | null
  >(() => {
    if (snapshot.hasWeakPackIds) return null;
    return buildSrsPracticeExercises(snapshot.weakIds, {
      completedLessons: snapshot.completedLessons,
      unlockedUnit: snapshot.unlockedUnit,
      maxCount: 8,
    });
  });

  useEffect(() => {
    if (!snapshot.hasWeakPackIds) return;
    let cancelled = false;
    const packWeakIds = snapshot.weakIds.filter(isPackLexemeId);

    loadPacksForLexemeIds(packWeakIds)
      .then((loadedPacks) => {
        if (cancelled) return;
        const combined = buildCombinedSrsExercises({
          weakIds: snapshot.weakIds,
          loadedPacks,
          completedLessons: snapshot.completedLessons,
          unlockedUnit: snapshot.unlockedUnit,
          maxCount: 8,
        });
        setInitialWeakExercises(combined);
      })
      .catch(() => {
        if (cancelled) return;
        setInitialWeakExercises(
          buildSrsPracticeExercises(
            snapshot.weakIds.filter((id) => !isPackLexemeId(id)),
            {
              completedLessons: snapshot.completedLessons,
              unlockedUnit: snapshot.unlockedUnit,
              maxCount: 8,
            }
          )
        );
      });

    return () => {
      cancelled = true;
    };
  }, [snapshot]);

  const [generalExercises, setGeneralExercises] = useState<Exercise[] | null>(
    null
  );

  if (initialWeakExercises === null) {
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
        Təkrar hazırlanır...
      </main>
    );
  }

  if (initialWeakExercises.length > 0) {
    return (
      <LessonPlayer
        key="weak-srs-session"
        lessonId="practice"
        titleAz="Zəif Sözlərin Təkrarı (SM-2)"
        xpReward={15}
        exercises={initialWeakExercises}
      />
    );
  }

  if (generalExercises && generalExercises.length > 0) {
    return (
      <LessonPlayer
        key="general-review-session"
        lessonId="practice"
        titleAz="Ümumi Təkrar Məşqi"
        xpReward={10}
        exercises={generalExercises}
      />
    );
  }

  const handleStartGeneralReview = () => {
    const state = useLearnerStore.getState();
    const mixed = buildGeneralReviewExercises({
      completedLessons: Object.keys(state.completedLessons),
      unlockedUnit: state.unlockedUnit,
      seed: `review-${Date.now()}`,
      maxCount: 8,
    });
    setGeneralExercises(mixed);
  };

  return (
    <>
      <header className="top-stats-bar">
        <h1 style={{ fontSize: "1.14rem", fontWeight: 900 }}>
          🏋️ SM-2 Söz Təkrarı
        </h1>
      </header>

      <main
        style={{
          flex: 1,
          padding: "28px 20px 26px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          gap: 14,
        }}
      >
        <BulbulMascot pose="celebrating" size={142} />
        <span
          style={{
            padding: "4px 12px",
            borderRadius: 999,
            backgroundColor: "var(--brand-100)",
            color: "var(--brand-600)",
            fontSize: "0.82rem",
            fontWeight: 900,
          }}
        >
          ✓ Hazırda zəif söz yoxdur!
        </span>

        <h2 style={{ fontSize: "1.45rem", fontWeight: 900, lineHeight: 1.25 }}>
          Bütün sözlərin möhkəmdir!
        </h2>

        <p
          style={{
            fontSize: "0.94rem",
            color: "var(--ink-secondary)",
            fontWeight: 600,
            maxWidth: 360,
          }}
        >
          SM-2 təkrar cədvəlinə görə hazırda təcili təkrar gözləyən zəif sözün
          yoxdur. İstəsən ümumi qarışıq məşq edə və ya yeni dərsə keçə bilərsən.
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
          <button
            type="button"
            id="start-general-review-btn"
            className="btn btn-primary"
            onClick={handleStartGeneralReview}
          >
            <RefreshCw size={18} />
            Ümumi təkrar məşqi başlat (+10 XP)
          </button>

          <Link
            href="/reading"
            id="practice-open-reading-btn"
            className="btn btn-secondary"
            style={{
              backgroundColor: "var(--brand-50)",
              borderColor: "var(--brand-500)",
              color: "var(--brand-600)",
            }}
          >
            <BookOpen size={18} />
            IELTS Oxu və Dinləmə Mətnləri (+20 XP)
          </Link>

          <Link
            href="/learn"
            id="practice-back-to-learn-btn"
            className="btn btn-secondary"
          >
            <ArrowLeft size={18} />
            Tədris yoluna qayıt
          </Link>
        </div>
      </main>

      <BottomNav />
    </>
  );
}

export default function PracticePage() {
  const hasHydrated = useLearnerStore((s) => s.hasHydrated);

  if (!hasHydrated) {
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
        Yaddaş yüklənir...
      </main>
    );
  }

  return <HydratedPracticeSession />;
}
