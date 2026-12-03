import { notFound } from "next/navigation";
import { ALL_LESSONS, getLessonById } from "@/lib/curriculum";
import { LessonPlayer } from "@/components/LessonPlayer";

export const dynamicParams = false;

export function generateStaticParams() {
  return ALL_LESSONS.map((lesson) => ({
    lessonId: lesson.id,
  }));
}

interface LessonPageProps {
  params: Promise<{ lessonId: string }>;
}

export default async function LessonPage({ params }: LessonPageProps) {
  const { lessonId } = await params;
  const lesson = getLessonById(lessonId);

  if (!lesson) {
    notFound();
  }

  return (
    <LessonPlayer
      lessonId={lesson.id}
      titleAz={`${lesson.id} • ${lesson.titleAz}`}
      xpReward={lesson.xpReward}
      exercises={lesson.exercises}
    />
  );
}
