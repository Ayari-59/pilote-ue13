// Couleurs de repère SupStage (piste « affirmée », 02/12/2026).
// Chaque module a sa teinte, chaque espace sa couleur de bandeau. Les couleurs d'état
// (vert = fait, ambre = en attente, rose = bloquant) restent réservées aux badges et aux points d'état.
// Les classes sont écrites en entier pour que Tailwind les conserve.
import { createContext, useContext } from "react";
import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard, CalendarDays, BarChart3, Users, GraduationCap, UserRound, UserCheck, Repeat, Briefcase, Building, Building2,
  FileSignature, FilePlus2, MapPin, Scale, ListTree, Mic, Award, FileText, FileStack, FileCheck2, PenLine, NotebookPen, ClipboardCheck,
  Library, BookOpen, Lightbulb, Layers, Target, MessagesSquare, Upload, KeyRound, Landmark, ShieldCheck, Trophy,
} from "lucide-react";

export type Teinte = "bleu" | "violet" | "ambre" | "jalon" | "ciel" | "orange" | "prune" | "ardoise" | "emeraude" | "rose";

export const TEINTES: Record<Teinte, {
  /** icône du menu, sur fond marine */ menu: string;
  /** pastille pleine (icône blanche) */ plein: string;
  /** surtitre et texte d'accent sur fond clair */ texte: string;
  /** carte indicateur teintée */ carte: string;
  /** point d'état / puce */ point: string;
}> = {
  bleu: { menu: "text-indigo-300", plein: "bg-indigo-600 text-white", texte: "text-indigo-700", carte: "bg-indigo-50/80 border-indigo-200/70", point: "bg-indigo-500" },
  violet: { menu: "text-violet-300", plein: "bg-violet-600 text-white", texte: "text-violet-700", carte: "bg-violet-50/80 border-violet-200/70", point: "bg-violet-500" },
  ambre: { menu: "text-amber-300", plein: "bg-amber-600 text-white", texte: "text-amber-800", carte: "bg-amber-50/80 border-amber-200/70", point: "bg-amber-500" },
  jalon: { menu: "text-jalon-300", plein: "bg-jalon-600 text-white", texte: "text-jalon-700", carte: "bg-jalon-50/80 border-jalon-200/70", point: "bg-jalon-500" },
  ciel: { menu: "text-sky-300", plein: "bg-sky-600 text-white", texte: "text-sky-700", carte: "bg-sky-50/80 border-sky-200/70", point: "bg-sky-500" },
  orange: { menu: "text-orange-300", plein: "bg-orange-600 text-white", texte: "text-orange-700", carte: "bg-orange-50/80 border-orange-200/70", point: "bg-orange-500" },
  prune: { menu: "text-pink-300", plein: "bg-pink-700 text-white", texte: "text-pink-700", carte: "bg-pink-50/80 border-pink-200/70", point: "bg-pink-500" },
  ardoise: { menu: "text-slate-300", plein: "bg-slate-600 text-white", texte: "text-slate-600", carte: "bg-slate-50 border-slate-200/90", point: "bg-slate-400" },
  emeraude: { menu: "text-emerald-300", plein: "bg-emerald-600 text-white", texte: "text-emerald-700", carte: "bg-emerald-50/80 border-emerald-200/70", point: "bg-emerald-500" },
  rose: { menu: "text-rose-300", plein: "bg-rose-600 text-white", texte: "text-rose-700", carte: "bg-rose-50/80 border-rose-200/70", point: "bg-rose-500" },
};

/** Teinte de chaque groupe du menu (= module) */
export const TEINTE_GROUPE: Record<string, Teinte> = {
  "Pilotage": "bleu", "Parcours étudiants": "violet", "Relations entreprises": "ambre", "Gestion administrative": "jalon", "Suivi des stages": "ciel",
  "Évaluation pédagogique": "orange", "Ressources pédagogiques": "prune", "Paramètres": "ardoise", "Plateforme": "ardoise", "Accès rapide": "bleu",
};

/** Bandeau d'accueil : couleur propre à chaque espace (dégradé vers une teinte plus sombre) */
export const BANDEAU_ESPACE: Record<string, { fond: string; surtitre: string }> = {
  equipe: { fond: "bg-gradient-to-br from-indigo-600 via-indigo-800 to-nuit-900", surtitre: "text-jalon-200" },
  etudiant: { fond: "bg-gradient-to-br from-jalon-800 via-jalon-900 to-nuit-900", surtitre: "text-jalon-100" },
  tuteur: { fond: "bg-gradient-to-br from-iris-600 via-iris-800 to-nuit-900", surtitre: "text-jalon-200" },
  admin: { fond: "bg-nuit-900", surtitre: "text-jalon-300" },
  plateforme: { fond: "bg-nuit-900", surtitre: "text-jalon-300" },
};

/** Teinte associée à une icône : un même objet garde la même couleur partout (une convention est toujours vert d'eau…) */
const PAR_ICONE = new Map<LucideIcon, Teinte>([
  [LayoutDashboard, "bleu"], [CalendarDays, "ciel"], [BarChart3, "bleu"],
  [Users, "violet"], [GraduationCap, "violet"], [UserRound, "violet"], [UserCheck, "violet"], [Repeat, "violet"], [Target, "violet"], [Upload, "violet"],
  [Briefcase, "ambre"], [Building, "ambre"], [Building2, "ambre"],
  [FileSignature, "jalon"], [FilePlus2, "jalon"], [ShieldCheck, "jalon"],
  [MapPin, "ciel"], [Scale, "ciel"], [MessagesSquare, "ciel"],
  [ListTree, "orange"], [Mic, "orange"], [Award, "orange"], [FileText, "orange"], [FileStack, "orange"], [FileCheck2, "orange"], [PenLine, "orange"], [NotebookPen, "orange"], [ClipboardCheck, "orange"], [Trophy, "orange"],
  [Library, "prune"], [BookOpen, "prune"], [Lightbulb, "prune"], [Layers, "prune"],
  [KeyRound, "ardoise"], [Landmark, "ardoise"],
]);
export const teinteIcone = (icone?: LucideIcon): Teinte | undefined => (icone ? PAR_ICONE.get(icone) : undefined);

/** Teinte du module de la page affichée (fournie par AppShell) */
export const TeinteContexte = createContext<{ module: Teinte; espace: string }>({ module: "bleu", espace: "equipe" });
export const useTeintePage = () => useContext(TeinteContexte);
