import type React from "react";
import { createRoot } from "react-dom/client";
import { AppShell } from "@/components/AppShell";
import { Typographie } from "@/components/Typographie";
import { usePathname } from "./shims/router";
import Home from "@/app/page";
import Equipe from "@/app/equipe/page";
import Dcg1 from "@/app/equipe/dcg1/page";
import Admin from "@/app/admin/page";
import Plateforme from "@/app/plateforme/page";
import AdminImport from "@/app/admin/import/page";
import AdminReglages from "@/app/admin/reglages/page";
import Conventions from "@/app/equipe/conventions/page";
import Dcg2 from "@/app/equipe/dcg2/page";
import Dcg3 from "@/app/equipe/dcg3/page";
import Soutenances from "@/app/equipe/soutenances/page";
import Tutorats from "@/app/equipe/tutorats/page";
import Visites from "@/app/equipe/visites/page";
import Tuteurs from "@/app/equipe/tuteurs/page";
import Guides from "@/app/equipe/guides/page";
import Calendrier from "@/app/equipe/calendrier/page";
import EtudiantsEquipe from "@/app/equipe/etudiants/page";
import Entreprises from "@/app/equipe/entreprises/page";
import Evaluations from "@/app/equipe/evaluations/page";
import Statistiques from "@/app/equipe/statistiques/page";
import CoursEquipe from "@/app/equipe/cours/page";
import CoursEtudiant from "@/app/etudiant/cours/page";
import Etudiant from "@/app/etudiant/page";
import EtudiantGuides from "@/app/etudiant/guides/page";
import Tuteur from "@/app/tuteur/page";
import Livret from "@/app/tuteur/livret/page";
import Magic from "@/app/magic/[token]/page";
import RapportEquipe from "@/app/equipe/rapport/page";
import RapportEtudiant from "@/app/etudiant/rapport/page";
import Alternance from "@/app/equipe/alternance/page";
import { toast } from "@/components/ui";

// Le cadre de l'aperçu ne propose ni boîtes de dialogue ni impression : on les neutralise.
declare const __APERCU__: boolean;
if (__APERCU__) {
  window.confirm = () => true;
  window.prompt = (_m?: string, d?: string) => d ?? "";
  window.print = () => toast("Impression disponible dans la version en ligne ou installée.", "info");
}

const PAGES: Record<string, React.ComponentType> = {
  "/": Home, "/plateforme": Plateforme, "/admin": Admin, "/admin/import": AdminImport, "/admin/reglages": AdminReglages, "/equipe": Equipe, "/equipe/dcg1": Dcg1, "/equipe/dcg2": Dcg2, "/equipe/dcg3": Dcg3, "/equipe/dcg23": Dcg3, "/equipe/conventions": Conventions, "/equipe/soutenances": Soutenances,
  "/equipe/tutorats": Tutorats, "/equipe/visites": Visites, "/equipe/tuteurs": Tuteurs, "/equipe/guides": Guides, "/equipe/calendrier": Calendrier, "/equipe/etudiants": EtudiantsEquipe, "/equipe/entreprises": Entreprises, "/equipe/evaluations": Evaluations, "/equipe/statistiques": Statistiques, "/equipe/cours": CoursEquipe, "/etudiant/cours": CoursEtudiant, "/etudiant": Etudiant,
  "/etudiant/guides": EtudiantGuides, "/tuteur": Tuteur, "/tuteur/livret": Livret, "/equipe/rapport": RapportEquipe, "/etudiant/rapport": RapportEtudiant, "/equipe/alternance": Alternance,
};

function App() {
  const p = usePathname();
  const Page = p.startsWith("/magic/") ? Magic : PAGES[p] ?? Home;
  return <><AppShell><Page key={p} /></AppShell><Typographie /></>;
}
createRoot(document.getElementById("root")!).render(<App />);
