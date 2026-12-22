import { notFound } from "next/navigation";
import { loadVocabPack, VOCAB_PACK_CATALOG } from "@/lib/packs";
import { VocabPackClient } from "@/components/VocabPackClient";

export const dynamicParams = false;

export function generateStaticParams() {
  return VOCAB_PACK_CATALOG.map((pack) => ({
    packId: pack.id,
  }));
}

interface VocabPackPageProps {
  params: Promise<{ packId: string }>;
}

export default async function VocabPackPage({ params }: VocabPackPageProps) {
  const { packId } = await params;
  const pack = await loadVocabPack(packId);

  if (!pack) {
    notFound();
  }

  return <VocabPackClient pack={pack} />;
}
