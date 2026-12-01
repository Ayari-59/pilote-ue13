"use client";
import { BookOpen, Printer } from "lucide-react";
import { useAppState } from "@/lib/store";
import { Button, PageHeader } from "@/components/ui";
import { GuideView } from "@/components/GuideView";

export default function LivretTuteur() {
  const s = useAppState();
  const guide = s.guides.find((g) => g.id === "TUTEUR");
  if (!guide) return null;
  return (
    <div>
      <PageHeader eyebrow="Mon espace" icon={BookOpen} title="Livret d'accueil — Tuteur entreprise" subtitle="Votre rôle, le calendrier et les modalités d'évaluation du stagiaire."
        actions={<Button variant="secondary" icon={Printer} onClick={() => window.print()}>Imprimer</Button>} />
      <GuideView guide={guide} />
    </div>
  );
}
