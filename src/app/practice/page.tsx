"use client";

import { useMemo } from "react";
import { buildSrsPracticeExercises } from "@/lib/curriculum";
import { selectWeakLexemeIds } from "@/lib/srs";
import { useLearnerStore } from "@/lib/store";
import { LessonPlayer } from "@/components/LessonPlayer";

export default function PracticePage() {
  const srs = useLearnerStore((s) => s.srs);

  const practiceExercises = useMemo(() => {
    const weakIds = selectWeakLexemeIds(srs, new Date(), 10);
    return buildSrsPracticeExercises(weakIds);
  }, [srs]);

  return (
    <LessonPlayer
      lessonId="practice"
      titleAz="Zəif Sözlərin Təkrarı (SM-2)"
      xpReward={15}
      exercises={practiceExercises}
    />
  );
}
