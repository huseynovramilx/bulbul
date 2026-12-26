import { notFound } from "next/navigation";
import { loadReadingPassage, READING_CATALOG } from "@/lib/readings";
import { ReadingPlayerClient } from "@/components/ReadingPlayerClient";

export const dynamicParams = false;

export function generateStaticParams() {
  return READING_CATALOG.map((item) => ({
    readingId: item.id,
  }));
}

interface ReadingDetailPageProps {
  params: Promise<{ readingId: string }>;
}

export default async function ReadingDetailPage({
  params,
}: ReadingDetailPageProps) {
  const { readingId } = await params;
  const passage = await loadReadingPassage(readingId);

  if (!passage) {
    notFound();
  }

  return <ReadingPlayerClient passage={passage} />;
}
