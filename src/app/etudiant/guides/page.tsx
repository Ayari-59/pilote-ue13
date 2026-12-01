"use client";
import Link from "next/link";
import { BookOpen, Printer, PenLine } from "lucide-react";
import { useAppState } from "@/lib/store";
import { promoLabel } from "@/lib/rules";
import { Button, Callout, PageHeader } from "@/components/ui";
import { GuideView } from "@/components/GuideView";

export default function GuidesEtudiant() {
  const s = useAppState();
  const e = s.etudiants.find((x) => x.id === s.session.etudiantId);
  if (!e) return null;
  const guide = s.guides.find((g) => g.id === e.promo);
  if (!guide) return null;
  return (
    <div>
      <PageHeader eyebrow="Mon espace" icon={BookOpen} title={`Guides & circulaires — ${promoLabel(e.promo)}`} subtitle="Consignes de votre période, checklist personnelle et trames modèles à télécharger."
        actions={<Button variant="secondary" icon={Printer} onClick={() => window.print()}>Imprimer</Button>} />
      {e.promo !== "DCG1" && (
        <div className="mb-5"><Callout icon={PenLine} title="Rédiger le rapport, partie par partie">Plan balisé, consignes, exemples et auto-vérification : <Link href="/etudiant/rapport" className="font-medium text-indigo-700 underline">ouvrir « Mon rapport de stage »</Link>.</Callout></div>
      )}
      <GuideView guide={guide} etudiant={e} />
    </div>
  );
}
