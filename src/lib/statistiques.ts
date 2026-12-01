// Statistiques de l'établissement : calculs purs à partir des données existantes (aucune donnée nouvelle).
// Chaque bloc renvoie des lignes « libellé / valeur / base » que la page affiche en tableau et exporte en CSV.
import type { AppState, Etudiant, Promo, Stage } from "./types";
import { estAlternant, etatConvention, NOTE_MAX_SOUTENANCE, noteSoutenance, problematiqueRetenue, stageTermine } from "./rules";

export type FiltrePromo = "toutes" | Promo;
export type FiltreProfil = "tous" | "scolaires" | "alternants";

/** Une ligne de tableau : `valeur` sur `base` (la part est calculée si `base` > 0) */
export interface LigneStat {
  libelle: string;
  valeur: number;
  base?: number;
  /** Texte affiché à la place de la valeur (moyenne, durée…) */
  texte?: string;
  /** Ligne de détail, en retrait sous la précédente */
  detail?: boolean;
  /** Sens de lecture : « bon » (vert si élevé), « vigilance » (ambre si élevé), neutre par défaut */
  sens?: "bon" | "vigilance";
}

export interface BlocStat { id: string; titre: string; colonneValeur?: string; lignes: LigneStat[]; note?: string }

export const part = (valeur: number, base?: number) => (base ? Math.round((valeur / base) * 100) : null);

/** Document d'entrée en entreprise signé : convention (électronique ou manuscrite validée) ou contrat validé */
export const documentSigne = (st: Stage) => (st.contrat ? !!st.conventionManuelle : etatConvention(st) === "Signée");

export function filtrerEtudiants(s: AppState, promo: FiltrePromo, profil: FiltreProfil): Etudiant[] {
  return s.etudiants.filter((e) =>
    (promo === "toutes" || e.promo === promo) &&
    (profil === "tous" || (profil === "alternants") === estAlternant(s, e.id)));
}

const moyenne = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
const fmt = (n: number | null, d = 1) => (n === null ? "—" : n.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d }));

export interface Statistiques {
  effectif: number;
  cles: { signes: number; documents: number; definitifs: number; dcg3: number; moyenne: number | null; notees: number };
  blocs: BlocStat[];
}

export function calculerStatistiques(s: AppState, etudiants: Etudiant[]): Statistiques {
  const ids = new Set(etudiants.map((e) => e.id));
  const stages = s.stages.filter((st) => ids.has(st.etudiantId) && st.entreprise);
  const conventions = stages.filter((st) => !st.contrat);
  const contrats = stages.filter((st) => st.contrat);
  const termines = conventions.filter(stageTermine);
  const etats = conventions.map(etatConvention);
  const nEtat = (...e: string[]) => etats.filter((x) => e.includes(x)).length;

  // --- Conventions et documents
  const visitables = conventions.filter((st) => st.niveau === "DCG1" || st.niveau === "DCG2");
  const docs: LigneStat[] = [
    { libelle: "Stages enregistrés", valeur: conventions.length },
    { libelle: "Conventions signées", valeur: nEtat("Signée"), base: conventions.length, sens: "bon" },
    { libelle: "dont signées à la main (validées par l'équipe)", valeur: conventions.filter((st) => st.conventionManuelle).length, base: conventions.length, detail: true },
    { libelle: "En cours de signature", valeur: nEtat("Attente étudiant", "Attente tuteur", "Attente établissement"), base: conventions.length, sens: "vigilance" },
    { libelle: "Convention non créée", valeur: nEtat("Non créée"), base: conventions.length, sens: "vigilance" },
    { libelle: "Stages terminés", valeur: termines.length },
    { libelle: "Attestations validées par l'équipe", valeur: termines.filter((st) => st.attestation.statut === "Validée équipe").length, base: termines.length, sens: "bon" },
    { libelle: "Attestations manquantes", valeur: termines.filter((st) => st.attestation.statut === "Manquante").length, base: termines.length, sens: "vigilance" },
    { libelle: "Évaluations de fin de stage reçues", valeur: termines.filter((st) => st.evaluation).length, base: termines.length, sens: "bon" },
    { libelle: "Visites de stage effectuées (DCG 1 et 2)", valeur: visitables.filter((st) => st.visite?.statut === "Effectuée").length, base: visitables.length, sens: "bon" },
  ];
  if (contrats.length) docs.push(
    { libelle: "Contrats d'alternance enregistrés", valeur: contrats.length },
    { libelle: "Contrats signés et validés", valeur: contrats.filter((st) => st.conventionManuelle).length, base: contrats.length, sens: "bon" },
  );

  // --- Entreprises d'accueil (stages et contrats)
  const compter = (cle: (st: Stage) => string) => {
    const m = new Map<string, number>();
    for (const st of stages) { const k = cle(st).trim() || "Non renseigné"; m.set(k, (m.get(k) ?? 0) + 1); }
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fr"));
  };
  const secteurs: LigneStat[] = compter((st) => st.secteur).map(([k, n]) => ({ libelle: k, valeur: n, base: stages.length }));
  const parEntreprise = compter((st) => st.entreprise);
  const entreprises: LigneStat[] = [
    { libelle: "Organisations d'accueil distinctes", valeur: parEntreprise.length },
    { libelle: "Organisations ayant accueilli plusieurs élèves", valeur: parEntreprise.filter(([, n]) => n > 1).length, base: parEntreprise.length },
    { libelle: "Durée moyenne d'un stage", valeur: 0, texte: conventions.length ? `${fmt(moyenne(conventions.map((st) => st.semaines)))} sem.` : "—" },
    ...parEntreprise.slice(0, 10).map(([k, n]) => ({ libelle: k, valeur: n, base: stages.length, detail: true })),
  ];

  // --- Rapport (parties travaillées en DCG 2 et 3, partie 3 et versions en DCG 3)
  const dcg23 = etudiants.filter((e) => e.promo !== "DCG1");
  const dcg3 = etudiants.filter((e) => e.promo === "DCG3");
  const valide = (l: Etudiant[], k: "partie1" | "partie2" | "partie3") => l.filter((e) => e.rapport[k].statut === "Validé").length;
  const version = (l: Etudiant[], v: string) => l.filter((e) => e.rapport.versions.some((x) => x.label === v)).length;
  const definitifs = version(dcg3, "Définitive");
  const rapport: LigneStat[] = [
    { libelle: "Partie 1 validée (DCG 2 et 3)", valeur: valide(dcg23, "partie1"), base: dcg23.length, sens: "bon" },
    { libelle: "Partie 2 validée (DCG 2 et 3)", valeur: valide(dcg23, "partie2"), base: dcg23.length, sens: "bon" },
    { libelle: "Partie 3 validée (DCG 3)", valeur: valide(dcg3, "partie3"), base: dcg3.length, sens: "bon" },
    { libelle: "Problématique retenue ou validée (DCG 3)", valeur: dcg3.filter((e) => problematiqueRetenue(e)).length, base: dcg3.length, sens: "bon" },
    { libelle: "Version V1 déposée (DCG 3)", valeur: version(dcg3, "V1"), base: dcg3.length },
    { libelle: "Version V2 déposée (DCG 3)", valeur: version(dcg3, "V2"), base: dcg3.length },
    { libelle: "Version définitive déposée (DCG 3)", valeur: definitifs, base: dcg3.length, sens: "bon" },
  ];

  // --- Soutenances blanches
  const souts = s.soutenances.filter((x) => ids.has(x.etudiantId));
  const notes = souts.map(noteSoutenance).filter((n): n is number => n !== null);
  const moy = moyenne(notes);
  const m = NOTE_MAX_SOUTENANCE;
  const tranches = [[0, 8], [8, 10], [10, 12], [12, 14], [14, 16], [16, m + 1]].map(([a, b]) => [a * m / 20, b * m / 20]);
  const soutenances: LigneStat[] = [
    { libelle: "Soutenances planifiées", valeur: souts.length },
    { libelle: "Soutenances notées", valeur: notes.length, base: souts.length },
    { libelle: "Moyenne", valeur: 0, texte: moy === null ? "—" : `${fmt(moy)} / ${m}` },
    { libelle: "Note la plus basse", valeur: 0, texte: notes.length ? `${fmt(Math.min(...notes))} / ${m}` : "—" },
    { libelle: "Note la plus haute", valeur: 0, texte: notes.length ? `${fmt(Math.max(...notes))} / ${m}` : "—" },
    { libelle: "Notes à partir de la moyenne", valeur: notes.filter((n) => n >= m / 2).length, base: notes.length, sens: "bon" },
    ...tranches.map(([a, b], i) => ({
      libelle: i === 0 ? `Moins de ${fmt(b, 0)}` : i === tranches.length - 1 ? `${fmt(a, 0)} et plus` : `De ${fmt(a, 0)} à moins de ${fmt(b, 0)}`,
      valeur: notes.filter((n) => n >= a && n < b).length, base: notes.length, detail: true,
    })),
  ];

  const blocs: BlocStat[] = [
    { id: "documents", titre: "Conventions et documents", lignes: docs, note: "Conventions de stage de l'année, hors contrats d'alternance (comptés à part ; l'indicateur « Conventions et contrats signés » réunit les deux). Une convention signée à la main et validée par l'équipe compte comme signée." },
    { id: "secteurs", titre: "Stages par secteur", colonneValeur: "Stages", lignes: secteurs, note: "Stages et contrats d'alternance, selon le secteur saisi sur la fiche du stage." },
    { id: "entreprises", titre: "Entreprises d'accueil", lignes: entreprises, note: "En retrait : les 10 organisations qui accueillent le plus d'élèves." },
    { id: "rapport", titre: "Rapport de stage", lignes: rapport, note: "Statuts posés par l'équipe sur chaque partie ; versions déposées par l'élève." },
    { id: "soutenances", titre: "Soutenances blanches", lignes: soutenances, note: `Note sur ${m}, somme des critères de la grille.` },
  ];
  return {
    effectif: etudiants.length,
    cles: { signes: stages.filter(documentSigne).length, documents: stages.length, definitifs, dcg3: dcg3.length, moyenne: moy, notees: notes.length },
    blocs,
  };
}

/** Comparaison scolaires / alternants, sur les mêmes indicateurs */
export interface LigneComparaison { libelle: string; scolaires: LigneStat; alternants: LigneStat }

export function comparerProfils(s: AppState, promo: FiltrePromo): LigneComparaison[] {
  const calc = (profil: FiltreProfil) => {
    const etu = filtrerEtudiants(s, promo, profil);
    const ids = new Set(etu.map((e) => e.id));
    const stages = s.stages.filter((st) => ids.has(st.etudiantId) && st.entreprise);
    const st = calculerStatistiques(s, etu);
    const r = st.blocs.find((b) => b.id === "rapport")!.lignes;
    const termines = stages.filter(stageTermine);
    return {
      effectif: { libelle: "", valeur: etu.length },
      signes: { libelle: "", valeur: st.cles.signes, base: stages.length, sens: "bon" as const },
      evaluations: { libelle: "", valeur: termines.filter((x) => x.evaluation).length, base: termines.length, sens: "bon" as const },
      p1: r[0], p2: r[1], p3: r[2], def: r[6],
      moyenne: { libelle: "", valeur: 0, texte: st.cles.moyenne === null ? "—" : `${fmt(st.cles.moyenne)} / ${NOTE_MAX_SOUTENANCE}` },
    };
  };
  const a = calc("scolaires"), b = calc("alternants");
  const lignes: [string, keyof typeof a][] = [
    ["Effectif", "effectif"], ["Convention ou contrat signé", "signes"], ["Évaluations de fin de période reçues", "evaluations"],
    ["Partie 1 validée (DCG 2 et 3)", "p1"], ["Partie 2 validée (DCG 2 et 3)", "p2"], ["Partie 3 validée (DCG 3)", "p3"],
    ["Version définitive déposée (DCG 3)", "def"], ["Moyenne des soutenances blanches", "moyenne"],
  ];
  return lignes.map(([libelle, k]) => ({ libelle, scolaires: a[k], alternants: b[k] }));
}

// ---------------------------------------------------------------- Export CSV (séparateur « ; », lisible par Excel)
const cellule = (v: string) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const valeurTexte = (l: LigneStat) => l.texte ?? String(l.valeur);
const partTexte = (l: LigneStat) => { const p = part(l.valeur, l.base); return p === null ? "" : `${p} %`; };

export function statistiquesCsv(titre: string, stats: Statistiques, comparaison?: LigneComparaison[]): string {
  const lignes: string[][] = [[titre], []];
  for (const b of stats.blocs) {
    lignes.push([b.titre], ["Indicateur", b.colonneValeur ?? "Valeur", "Sur", "Part"]);
    for (const l of b.lignes) lignes.push([(l.detail ? "  " : "") + l.libelle, valeurTexte(l), l.base !== undefined && !l.texte ? String(l.base) : "", partTexte(l)]);
    lignes.push([]);
  }
  if (comparaison) {
    lignes.push(["Scolaires et alternants"], ["Indicateur", "Scolaires", "Part scolaires", "Alternants", "Part alternants"]);
    for (const c of comparaison) lignes.push([c.libelle, valeurTexte(c.scolaires), partTexte(c.scolaires), valeurTexte(c.alternants), partTexte(c.alternants)]);
  }
  return lignes.map((l) => l.map(cellule).join(";")).join("\r\n");
}
