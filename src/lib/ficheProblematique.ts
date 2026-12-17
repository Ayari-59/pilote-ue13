// Fiche « Thème et problématique » : préparation de la Partie 3 du rapport (DCG 2 → DCG 3).
// A. du thème à la question, B. faisabilité, C. plan proposé (3.1 à 3.4) validé par l'équipe.
// Le plan proposé reprend les blocs du plan balisé de la Partie 3 (src/lib/rapport.ts).
import type { Etudiant, FicheProblematique, SousPartiePlan, UE } from "./types";
import type { LibelleFiche } from "./ficheOrganisation";

export type ChampProblematique = "theme" | "constat" | "enjeu" | "question" | "perimetre" | "donnees" | "methode" | "sources";

export const SECTIONS_FICHE_PROBLEMATIQUE: {
  id: "A" | "B"; titre: string; aide: string;
  champs: { key: ChampProblematique; libelle: string; aide: string; exemple?: string; long?: boolean }[];
}[] = [
  { id: "A", titre: "A. Du thème à la question", aide: "Un thème est un domaine ; une problématique est une question précise, posée par un constat de terrain.",
    champs: [
      { key: "theme", libelle: "Thème", aide: "Le domaine général du sujet, tiré de votre stage : pas de votre expérience personnelle, ni de l'UE 13.", exemple: "La clôture des comptes dans une PME" },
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

export const SECTION_PLAN_DEFAUT = {
  titre: "C. Plan proposé pour la Partie 3",
  aide: "L'appli propose un plan à partir de votre fiche ; adaptez chaque titre à votre sujet. Le plan est ensuite déposé à votre tuteur pédagogique, qui le valide ou le renvoie à revoir.",
};

/** Éléments réglables (structure fixe) : titres et aides des sections (clé « s:… ») et des champs */
export const LIBELLES_PROBLEMATIQUE_DEFAUT: LibelleFiche[] = [
  ...SECTIONS_FICHE_PROBLEMATIQUE.flatMap((s) => [{ key: `s:${s.id}`, titre: s.titre, aide: s.aide }, ...s.champs.map((c) => ({ key: c.key, titre: c.libelle, aide: c.aide }))]),
  { key: "s:C", ...SECTION_PLAN_DEFAUT },
];

/** Sections de la fiche avec les titres et aides de l'établissement */
export function sectionsProblematique(libelles: LibelleFiche[] = LIBELLES_PROBLEMATIQUE_DEFAUT) {
  const l = (key: string) => libelles.find((x) => x.key === key);
  return {
    sections: SECTIONS_FICHE_PROBLEMATIQUE.map((s) => ({
      ...s, titre: l(`s:${s.id}`)?.titre || s.titre, aide: l(`s:${s.id}`)?.aide ?? s.aide,
      champs: s.champs.map((c) => ({ ...c, libelle: l(c.key)?.titre || c.libelle, aide: l(c.key)?.aide ?? c.aide })),
    })),
    plan: { titre: l("s:C")?.titre || SECTION_PLAN_DEFAUT.titre, aide: l("s:C")?.aide ?? SECTION_PLAN_DEFAUT.aide },
  };
}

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

/** Structures de plan proposées (audit P3) : l'élève choisit, puis reformule chaque titre */
export const STRUCTURES_PLAN = [
  { id: "diagnostic", libelle: "Diagnostic puis propositions", aide: "Un problème constaté sur le terrain : on l'analyse, puis on propose des solutions." },
  { id: "comparative", libelle: "Étude comparative", aide: "Deux pratiques, deux périodes ou deux organisations comparées selon des critères." },
  { id: "evaluation", libelle: "Évaluation d'un dispositif existant", aide: "Un outil, une procédure ou un dispositif déjà en place : atteint-il ses objectifs ?" },
] as const;
export type StructurePlan = (typeof STRUCTURES_PLAN)[number]["id"];

/** Plan proposé à partir de la fiche : quatre sous-parties (3.1 à 3.4) données comme exemples, à reformuler par l'élève */
export function proposerPlan(f: FicheProblematique, libelleUE: (ue: UE) => string = (ue) => ue, structure: StructurePlan = "diagnostic"): SousPartiePlan[] {
  const ue = f.uePrincipale ? libelleUE(f.uePrincipale) : "l'UE mobilisée";
  const ue2 = f.ueSecondaire ? ` et de ${libelleUE(f.ueSecondaire)}` : "";
  const theme = court(f.theme, 70) || "le sujet";
  const constat = court(f.constat, 80);
  const perimetre = court(f.perimetre, 60);
  const enjeu = court(f.enjeu, 70);
  const question = (f.question ?? "").trim();
  const sources = f.sources?.trim() ? ` (${court(f.sources, 120)})` : "";
  const donnees = `Données : ${court(f.donnees, 120) || "à préciser"}. Méthode : ${court(f.methode, 120) || "à préciser"}.`;
  const conclusion = { id: "p3-conclusion", titre: "3.4 Conclusion : réponse à la problématique",
    contenu: question ? `Répondre clairement à « ${question} », puis limites et ouverture.` : "Répondre clairement à la question, puis limites et ouverture." };
  const parties: SousPartiePlan[] = structure === "comparative" ? [
    { id: "p3-cadre", titre: `3.1 Cadre et critères de comparaison : ${minuscule(theme)} au regard de ${ue}${ue2}`,
      contenu: `Définir les notions et fixer 3 ou 4 critères de comparaison tirés des sources${sources}.` },
    { id: "p3-comparaison", titre: `3.2 Deux pratiques comparées${perimetre ? ` (${minuscule(perimetre)})` : ""}`,
      contenu: `${donnees} Présenter les deux pratiques (deux services, deux périodes, deux organisations) critère par critère.` },
    { id: "p3-enseignements", titre: `3.3 Enseignements et recommandations${enjeu ? ` pour ${minuscule(enjeu)}` : ""}`,
      contenu: "Ce que la comparaison apprend, ce qui est transposable et à quelles conditions ; limites de la comparaison." },
    conclusion,
  ] : structure === "evaluation" ? [
    { id: "p3-dispositif", titre: `3.1 Le dispositif et ses objectifs, éclairés par ${ue}${ue2}`,
      contenu: `Présenter le dispositif (outil, procédure…), ses objectifs et le cadre théorique qui permet de l'évaluer${sources}.` },
    { id: "p3-evaluation", titre: `3.2 Évaluation : résultats obtenus et écarts${perimetre ? ` (${minuscule(perimetre)})` : ""}`,
      contenu: `${donnees} Mesurer ce que le dispositif produit, comparer aux objectifs, expliquer les écarts.` },
    { id: "p3-amelioration", titre: `3.3 Pistes d'amélioration${enjeu ? ` pour ${minuscule(enjeu)}` : ""}`,
      contenu: "Améliorations hiérarchisées, avec leur coût, leurs conditions de mise en œuvre et leurs limites." },
    conclusion,
  ] : [
    { id: "p3-cadre", titre: `3.1 Cadre conceptuel : les notions de ${ue}${ue2} pour comprendre ${minuscule(theme)}`,
      contenu: `Définir les notions clés et présenter ce qu'en disent les sources${sources}. Chaque emprunt est cité.` },
    { id: "p3-diagnostic", titre: `3.2 Diagnostic : ${constat ? minuscule(constat) : "état des lieux sur le terrain"}${perimetre ? ` (${minuscule(perimetre)})` : ""}`,
      contenu: `${donnees} Analyser ce qui fonctionne, ce qui pose problème et pourquoi.` },
    { id: "p3-propositions", titre: `3.3 Propositions${enjeu ? ` pour ${minuscule(enjeu)}` : " et discussion"}`,
      contenu: "Propositions hiérarchisées, chiffrées si possible, avec leurs conditions de mise en œuvre et leurs limites ; confrontation au cadre conceptuel." },
    conclusion,
  ];
  return parties.map((p) => ({ ...p, exemple: p.titre }));
}

/** Sous-parties dont le titre est encore l'exemple proposé par SupStage (à reformuler avant dépôt) */
export const titresNonReformules = (f?: FicheProblematique) =>
  (f?.plan ?? []).filter((p) => p.exemple && p.titre.trim() === p.exemple.trim());

/** Avancement : 5 champs A + UE principale + 3 champs B + accord du tuteur + plan (4 sous-parties titrées) = 11 */
export function avancementFicheProblematique(f?: FicheProblematique) {
  const champs = CHAMPS_PROBLEMATIQUE.filter((c) => (f?.[c.key] ?? "").trim()).length + (f?.uePrincipale ? 1 : 0) + (f?.accordTuteur ? 1 : 0);
  const plan = (f?.plan ?? []).filter((p) => p.titre.trim()).length >= 4;
  const total = CHAMPS_PROBLEMATIQUE.length + 2 + 1;
  return { champs, plan, remplis: champs + (plan ? 1 : 0), total, vide: !champs && !(f?.plan ?? []).length };
}

/** Champs sur lesquels porte l'accord du tuteur : s'ils changent, l'accord tombe */
export const CHAMPS_ACCORD_TUTEUR = ["question", "perimetre", "donnees", "uePrincipale"] as const;
export const accordTuteurAModifier = (avant?: FicheProblematique, apres?: FicheProblematique) =>
  !!avant && CHAMPS_ACCORD_TUTEUR.some((k) => (avant[k] ?? "").toString().trim() !== (apres?.[k] ?? "").toString().trim());

/** Le plan peut être déposé à l'équipe : question correcte, UE choisie, plan complet */
export const planDeposable = (f?: FicheProblematique) =>
  !!f && controleQuestion(f.question).ok && !!f.uePrincipale && avancementFicheProblematique(f).plan && titresNonReformules(f).length === 0;
