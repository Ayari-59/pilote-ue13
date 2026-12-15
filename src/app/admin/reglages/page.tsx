"use client";
import { useEffect, useState } from "react";
import { SlidersHorizontal, Scale, CalendarDays, Mic, MapPin, ListTree, ListChecks, Landmark, Mail } from "lucide-react";
import { PageHeader, Tabs } from "@/components/ui";
import { ReglagesDocuments } from "@/components/ReglagesDocuments";
import { CarteDevoirsServices, CarteRapportsDestinataire, CarteIdentite, CarteModules, ListesReference, CarteAnnee, CarteDelais, CartePeriodes, CarteRapport, CarteSoutenances, CarteSuivi, ReglesDiplome, TextesEtablissementReglages } from "@/components/Reglages";

type Onglet = "etablissement" | "regles" | "listes" | "calendrier" | "soutenances" | "suivi" | "rapport" | "textes";
const ONGLETS: { id: Onglet; label: string; icon: typeof Scale }[] = [
  { id: "etablissement", label: "Établissement", icon: Landmark },
  { id: "regles", label: "Règles du diplôme", icon: Scale },
  { id: "listes", label: "Listes de référence", icon: ListChecks },
  { id: "calendrier", label: "Calendrier", icon: CalendarDays },
  { id: "soutenances", label: "Soutenances", icon: Mic },
  { id: "suivi", label: "Visites & alternance", icon: MapPin },
  { id: "rapport", label: "Rapport", icon: ListTree },
  { id: "textes", label: "Textes", icon: Mail },
];

export default function ReglagesEtablissement() {
  const [onglet, setOnglet] = useState<Onglet>("etablissement");
  // ouverture directe d'un onglet : /admin/reglages#calendrier
  useEffect(() => { const h = window.location.hash.slice(1) as Onglet; if (ONGLETS.some((o) => o.id === h)) setOnglet(h); }, []);
  return (
    <div>
      <PageHeader eyebrow="Paramètres" icon={SlidersHorizontal} title="Réglages de l'établissement"
        subtitle="Toutes les règles et options de votre établissement au même endroit. Chaque modification s'applique aussitôt aux alertes, aux contrôles et aux espaces étudiants et tuteurs." />
      <Tabs tabs={ONGLETS} active={onglet} onChange={setOnglet} />
      {onglet === "etablissement" && <div className="space-y-5"><CarteIdentite /><CarteModules /><ReglagesDocuments /><CarteDevoirsServices /><CarteRapportsDestinataire /></div>}
      {onglet === "regles" && <ReglesDiplome />}
      {onglet === "listes" && <ListesReference />}
      {onglet === "calendrier" && <div className="grid gap-5 lg:grid-cols-3"><CarteAnnee /><CarteDelais /><CartePeriodes /></div>}
      {onglet === "soutenances" && <CarteSoutenances />}
      {onglet === "suivi" && <CarteSuivi />}
      {onglet === "rapport" && <CarteRapport />}
      {onglet === "textes" && <TextesEtablissementReglages />}
    </div>
  );
}
