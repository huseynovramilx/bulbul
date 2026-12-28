import { notFound } from "next/navigation";
import { loadStudioPrompt, STUDIO_CATALOG } from "@/lib/studio";
import { StudioPlayerClient } from "@/components/StudioPlayerClient";

export const dynamicParams = false;

export function generateStaticParams() {
  return STUDIO_CATALOG.map((item) => ({
    promptId: item.id,
  }));
}

interface StudioDetailPageProps {
  params: Promise<{ promptId: string }>;
}

export default async function StudioDetailPage({
  params,
}: StudioDetailPageProps) {
  const { promptId } = await params;
  const prompt = await loadStudioPrompt(promptId);

  if (!prompt) {
    notFound();
  }

  return <StudioPlayerClient prompt={prompt} />;
}
