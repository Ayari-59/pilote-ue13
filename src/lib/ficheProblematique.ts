// Fiche « Thème et problématique » : préparation de la Partie 3 du rapport (DCG 2 → DCG 3).
// A. du thème à la question, B. faisabilité, C. plan proposé (3.1 à 3.4) validé par l'équipe.
// Le plan proposé reprend les blocs du plan balisé de la Partie 3 (src/lib/rapport.ts).
import type { Etudiant, FicheProblematique, SousPartiePlan } from "./types";
import { libelleUE } from "./rules";

export type ChampProblematique = "theme" | "constat" | "enjeu" | "question" | "perimetre" | "donnees" | "methode" | "sources";

export const SECTIONS_FICHE_PROBLEMATIQUE: {
  id: "A" | "B"; titre: string; aide: string;
  champs: { key: ChampProblematique; libelle: string; aide: string; exemple?: string; long?: boolean }[];
}[] = [
  { id: "A", titre: "A. Du thème à la question", aide: "Un thème est un domaine ; une problématique est une question précise, posée par un constat de terrain.",
    champs: [
      { key: "theme", libelle: "Thème", aide: "Le domaine général du sujet.", exemple: "La clôture des comptes dans une PME" },
      { key: "constat", libelle: "Constat de terrain", aide: "Le fait observé ou le chiffre qui pose question.", exemple: "La clôture mensuelle prend 12 jours ouvrés ; la direction veut l'avoir en 5.", long: true },
      { key: "enjeu", libelle: "Enjeu pour l'organisation", aide: "Ce que l'organisation gagne ou risque.", exemple: "Piloter plus tôt la trésorerie et les marges.", long: true },
      { key: "question", libelle: "Question problématique", aide: "Une vraie question ouverte : « Comment… ? », « En quoi… ? », « Dans quelle mesure… ? »", exemple: "Comment fiabiliser et accélérer la clôture mensuelle d'une PME industrielle ?", long: true },
      { key: "perimetre", libelle: "Périmètre", aide: "Service, période, documents étudiés : ce que vous traitez et ce que vous laissez de côté.", exemple: "Service comptable, clôtures de janvier à juin 2027." },
    ] },
  { id: "B", titre: "B. Faisabilité", aide: "Une bonne problématique est une problématique que vous pouvez traiter avec les données auxquelles vous aurez accès.",
    champs: [
      { key: "donnees", libelle: "Données disponibles ou à recueillir", aide: "Documents, chiffres, tableaux de bord, procédures.", long: true },
      { key: "methode", libelle: "Méthode", aide: "Entretiens (avec qui ?), observations, analyse de documents, questionnaire…", long: true },
      { key: "sources", libelle: "Sources théoriques (2 ou 3)", aide: "Manuels, textes, articles qui serviront au cadre conceptuel (auteur, année).", long: true },
    ] },
];

export const CHAMPS_PROBLEMATIQUE = SECTIONS_FICHE_PROBLEMATIQUE.flatMap((s) => s.champs);

const DEBUTS_OUVERTS = /^(comment|en quoi|dans quelle mesure|de quelle(s)? mani[eè]re|quel(le)?s? |pourquoi|à quelles? conditions|jusqu'où)/i;
const DEBUTS_FERMES = /^(est-ce que|faut-il|peut-on|doit-on)/i;

/** Contrôle automatique de la question problématique (aide, pas une validation) */
export function controleQuestion(q?: string) {
  const t = (q ?? "").trim();
  const points = [
    { id: "question", libelle: "Se termine par un point d'interrogation", ok: t.endsWith("?") },
    { id: "ouverte", libelle: "Question ouverte (« Comment… », « En quoi… », « Dans quelle mesure… »)", ok: DEBUTS_OUVERTS.test(t) && !DEBUTS_FERMES.test(t) },
    { id: "precise", libelle: "Assez précise (au moins 40 caractères)", ok: t.length >= 40 },
  ];
  return { points, ok: points.every((p) => p.ok), fermee: DEBUTS_FERMES.test(t) };
}

export const ficheProblematiqueVide = (e?: Etudiant): FicheProblematique => {
  // Pré-remplissage à partir de la piste retenue (ou validée) par l'équipe
  const pb = e?.rapport.problematiques.find((p) => p.statut === "Retenue") ?? e?.rapport.problematiques.find((p) => p.statut === "Validée");
  return { question: pb?.intitule.trim().endsWith("?") ? pb.intitule : undefined, uePrincipale: pb?.ue, plan: [] };
};

const court = (s?: string, n = 90) => { const t = (s ?? "").trim().replace(/\s+/g, " ").replace(/[.;]+$/, ""); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
const minuscule = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);

/** Plan proposé à partir de la fiche : les quatre sous-parties du développement (3.1 à 3.4), à adapter par l'élève */
export function proposerPlan(f: FicheProblematique): SousPartiePlan[] {
  const ue = f.uePrincipale ? libelleUE(f.uePrincipale) : "l'UE mobilisée";
  const ue2 = f.ueSecondaire ? ` et de ${libelleUE(f.ueSecondaire)}` : "";
  const theme = court(f.theme, 70) || "le sujet";
  const constat = court(f.constat, 80);
  const perimetre = court(f.perimetre, 60);
  const enjeu = court(f.enjeu, 70);
  const question = (f.question ?? "").trim();
  return [
    { id: "p3-cadre", titre: `3.1 Cadre conceptuel : les notions de ${ue}${ue2} pour comprendre ${minuscule(theme)}`,
      contenu: `Définir les notions clés et présenter ce qu'en disent les sources${f.sources?.trim() ? ` (${court(f.sources, 120)})` : ""}. Chaque emprunt est cité.` },
    { id: "p3-diagnostic", titre: `3.2 Diagnostic : ${constat ? minuscule(constat) : "état des lieux sur le terrain"}${perimetre ? ` (${minuscule(perimetre)})` : ""}`,
      contenu: `Données : ${court(f.donnees, 120) || "à préciser"}. Méthode : ${court(f.methode, 120) || "à préciser"}. Analyser ce qui fonctionne, ce qui pose problème et pourquoi.` },
    { id: "p3-propositions", titre: `3.3 Propositions${enjeu ? ` pour ${minuscule(enjeu)}` : " et discussion"}`,
      contenu: "Propositions hiérarchisées, chiffrées si possible, avec leurs conditions de mise en œuvre et leurs limites ; confrontation au cadre conceptuel." },
    { id: "p3-conclusion", titre: "3.4 Conclusion : réponse à la problématique",
      contenu: question ? `Répondre clairement à « ${question} », puis limites et ouverture.` : "Répondre clairement à la question, puis limites et ouverture." },
  ];
}

/** Avancement : 5 champs A + UE principale + 3 champs B + accord du tuteur + plan (4 sous-parties titrées) = 11 */
export function avancementFicheProblematique(f?: FicheProblematique) {
  const champs = CHAMPS_PROBLEMATIQUE.filter((c) => (f?.[c.key] ?? "").trim()).length + (f?.uePrincipale ? 1 : 0) + (f?.accordTuteur ? 1 : 0);
  const plan = (f?.plan ?? []).filter((p) => p.titre.trim()).length >= 4;
  const total = CHAMPS_PROBLEMATIQUE.length + 2 + 1;
  return { champs, plan, remplis: champs + (plan ? 1 : 0), total, vide: !champs && !(f?.plan ?? []).length };
}

/** Le plan peut être déposé à l'équipe : question correcte, UE choisie, plan complet */
export const planDeposable = (f?: FicheProblematique) =>
  !!f && controleQuestion(f.question).ok && !!f.uePrincipale && avancementFicheProblematique(f).plan;
