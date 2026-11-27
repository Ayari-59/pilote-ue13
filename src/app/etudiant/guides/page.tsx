"use client";
import { BookOpen, Printer } from "lucide-react";
import { useAppState } from "@/lib/store";
import { promoLabel } from "@/lib/rules";
import { Button, PageHeader } from "@/components/ui";
import { GuideView } from "@/components/GuideView";

export default function GuidesEtudiant() {
  const s = useAppState();
  const e = s.etudiants.find((x) => x.id === s.session.etudiantId);
  if (!e) return null;
  const guide = s.guides.find((g) => g.id === e.promo);
  if (!guide) return null;
  return (
    <div>
      <PageHeader icon={BookOpen} title={`Guides & circulaires — ${promoLabel(e.promo)}`} subtitle="Consignes de votre période, checklist personnelle et trames modèles à télécharger."
        actions={<Button variant="secondary" icon={Printer} onClick={() => window.print()}>Imprimer</Button>} />
      <GuideView guide={guide} etudiant={e} />
    </div>
  );
}
