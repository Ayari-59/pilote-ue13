// Règles métier réglementaires — UE 13 Communication professionnelle (session 2027)
// Les valeurs marquées HYPOTHÈSE sont des paramètres à confirmer dans le texte officiel
// (arrêté du 4 août 2025 et circulaire nationale d'organisation).

import { LIBELLES_ORGANISATION_DEFAUT, partie1Completee, type LibelleFiche } from "./ficheOrganisation";
import { LIBELLES_PROBLEMATIQUE_DEFAUT } from "./ficheProblematique";
import type {
  AppState, Parametres, Derogation, ListesEtablissement, NomListe, ModuleOptionnel, IdentiteEtablissement, TextesEtablissement, GuideId, Etudiant, Stage, Enseignant, UE, Promo, Soutenance, GrilleSoutenance, RoleSignataire, TypeContrat, TypeOrganisme, VersionRapport, StatutValidation, NiveauStage,
} from "./types";

// --------------------------------------------------------------------------------------
// Règles du diplôme : trois niveaux (décision de Hamdi, 02/12/2026 « plateforme + dérogation »)
//   1. valeurs inscrites dans le code (REGLES_TEXTE, textes officiels connus au 02/12/2026) ;
//   2. référentiel de la plateforme (table ue13_referentiel), tenu à jour par l'administrateur de la plateforme ;
//   3. dérogations de l'établissement (parametres.derogations), signalées et visibles depuis la console plateforme.
// REGLES contient les valeurs en vigueur pour l'établissement courant : il est recalculé par le store
// à chaque changement d'état (synchroniserRegles), on le lit donc toujours au moment du rendu.
// --------------------------------------------------------------------------------------
export interface Regles {
  semainesMinimum: number;
  semainesDCG1: number;
  semainesDCG2: number;
  candidaturesMinDCG1: number;
  pagesMaxTotal: number; // hors annexes et bibliographie
  pagesMaxP1: number;
  pagesMaxP2: number;
  pagesMinP3: number;
  pagesMaxP3: number;
  dureeSoutenanceMax: number; // minutes
  equivalenceBTSCG: number; // HYPOTHÈSE : équivalence de stage des titulaires du BTS CG
  // Gratification (Code de l'éducation, art. L124-6 et D124-6) : obligatoire au-delà de 2 mois de présence
  // dans le même organisme au cours d'une même année d'enseignement, soit plus de 44 jours de 7 heures.
  // Minimum légal : 15 % du plafond horaire de la Sécurité sociale = 4,50 € en 2026 (à mettre à jour chaque 1er janvier).
  gratificationSeuilJours: number;
  gratificationHoraireMin: number;
  gratificationAnnee: number;
}
export type CleRegle = keyof Regles;

export const REGLES_TEXTE: Regles = {
  semainesMinimum: 8,
  semainesDCG1: 3,
  semainesDCG2: 5,
  candidaturesMinDCG1: 5,
  pagesMaxTotal: 40,
  pagesMaxP1: 6,
  pagesMaxP2: 4,
  pagesMinP3: 20,
  pagesMaxP3: 30,
  dureeSoutenanceMax: 60,
  equivalenceBTSCG: 8,
  gratificationSeuilJours: 44,
  gratificationHoraireMin: 4.5,
  gratificationAnnee: 2026,
};

/** officiel : texte du diplôme ; etablissement : usage recommandé que chaque établissement adapte ; legal : loi, non dérogeable */
export type NatureRegle = "officiel" | "etablissement" | "legal";
export interface MetaRegle { cle: CleRegle; groupe: string; libelle: string; unite: string; nature: NatureRegle; source: string; min: number; max: number; pas?: number }
export const REGLES_META: MetaRegle[] = [
  { cle: "semainesMinimum", groupe: "Stages", libelle: "Durée minimale de stage sur le cursus", unite: "semaines", nature: "officiel", source: "Arrêté du 4 août 2025, art. 10", min: 1, max: 52 },
  { cle: "semainesDCG1", groupe: "Stages", libelle: "Stage de DCG 1", unite: "semaines", nature: "etablissement", source: "Répartition recommandée (3 + 5 semaines)", min: 0, max: 52 },
  { cle: "semainesDCG2", groupe: "Stages", libelle: "Stage de DCG 2", unite: "semaines", nature: "etablissement", source: "Répartition recommandée (3 + 5 semaines)", min: 0, max: 52 },
  { cle: "candidaturesMinDCG1", groupe: "Stages", libelle: "Candidatures minimales en DCG 1", unite: "candidatures", nature: "etablissement", source: "Démarche de prospection du DCG 1", min: 0, max: 50 },
  { cle: "equivalenceBTSCG", groupe: "Stages", libelle: "Équivalence accordée aux titulaires du BTS CG", unite: "semaines", nature: "etablissement", source: "Hypothèse à confirmer", min: 0, max: 52 },
  { cle: "pagesMaxTotal", groupe: "Rapport", libelle: "Développement (trois parties)", unite: "pages max.", nature: "officiel", source: "Arrêté du 4 août 2025, annexe 1", min: 1, max: 200 },
  { cle: "pagesMaxP1", groupe: "Rapport", libelle: "Partie 1", unite: "pages max.", nature: "officiel", source: "Arrêté du 4 août 2025, annexe 1 : repère de la présentation suggérée, non obligatoire (webinaire de l'inspection)", min: 1, max: 100 },
  { cle: "pagesMaxP2", groupe: "Rapport", libelle: "Partie 2", unite: "pages max.", nature: "officiel", source: "Arrêté du 4 août 2025, annexe 1 : repère de la présentation suggérée, non obligatoire (webinaire de l'inspection)", min: 1, max: 100 },
  { cle: "pagesMinP3", groupe: "Rapport", libelle: "Partie 3, minimum", unite: "pages", nature: "officiel", source: "Arrêté du 4 août 2025, annexe 1 : repère de la présentation suggérée, non obligatoire (webinaire de l'inspection)", min: 0, max: 200 },
  { cle: "pagesMaxP3", groupe: "Rapport", libelle: "Partie 3, maximum", unite: "pages", nature: "officiel", source: "Arrêté du 4 août 2025, annexe 1 : repère de la présentation suggérée, non obligatoire (webinaire de l'inspection)", min: 1, max: 200 },
  { cle: "dureeSoutenanceMax", groupe: "Soutenance", libelle: "Durée maximale de l'épreuve orale", unite: "minutes", nature: "officiel", source: "Arrêté du 4 août 2025, art. 10", min: 10, max: 240 },
  { cle: "gratificationSeuilJours", groupe: "Gratification", libelle: "Seuil de gratification obligatoire", unite: "jours de présence", nature: "legal", source: "Code de l'éducation, art. L124-6", min: 1, max: 365 },
  { cle: "gratificationHoraireMin", groupe: "Gratification", libelle: "Gratification minimale", unite: "€ par heure", nature: "legal", source: "Code de l'éducation, art. D124-6 (15 % du plafond horaire de la Sécurité sociale)", min: 0, max: 100, pas: 0.01 },
  { cle: "gratificationAnnee", groupe: "Gratification", libelle: "Année du montant", unite: "", nature: "legal", source: "À mettre à jour chaque 1er janvier", min: 2024, max: 2100 },
];
export const metaRegle = (c: CleRegle) => REGLES_META.find((m) => m.cle === c)!;
export const regleDerogeable = (c: CleRegle) => metaRegle(c).nature !== "legal";
export const LIBELLE_NATURE: Record<NatureRegle, string> = { officiel: "Texte officiel", etablissement: "Usage recommandé", legal: "Loi (non modifiable)" };

/** Valeurs en vigueur pour l'établissement courant (mutables : voir synchroniserRegles) */
export const REGLES = {
  ...REGLES_TEXTE,
  semainesParStage: { DCG1: REGLES_TEXTE.semainesDCG1, DCG2: REGLES_TEXTE.semainesDCG2 } as Record<string, number>,
  // durées par défaut des soutenances blanches (réglables dans les paramètres de l'établissement)
  // webinaire de l'inspection DCG (décembre 2026) : exercice 1, sujet = 15 min de présentation + 30 min de questions ;
  // exercice 2, situation de communication = 5 min de présentation + 10 min de questions
  dureeExposeMin: 15,
  dureeEntretienMin: 30,
  dureeSituationExposeMin: 5,
  dureeSituationQuestionsMin: 10,
};

/** Nettoie un jeu de règles venu de la base : seules les clés connues et les nombres valides sont gardés */
export function reglesValides(x: unknown): Partial<Regles> {
  const r: Partial<Regles> = {};
  if (!x || typeof x !== "object") return r;
  for (const m of REGLES_META) {
    const v = (x as Record<string, unknown>)[m.cle];
    if (typeof v === "number" && Number.isFinite(v) && v >= m.min && v <= m.max) r[m.cle] = v;
  }
  return r;
}

let referentielPlateforme: Partial<Regles> = {};
/** Référentiel de la plateforme (chargé depuis la base ; vide en démonstration) */
export function definirReferentielPlateforme(r: unknown) { referentielPlateforme = reglesValides(r); }
export const referentielPlateformeBrut = () => ({ ...referentielPlateforme });
/** Règles de référence : code + référentiel de la plateforme */
export const reglesReference = (): Regles => ({ ...REGLES_TEXTE, ...referentielPlateforme });

/** Dérogations de l'établissement réellement applicables (clés dérogeables, valeurs valides) */
export function derogationsValides(d?: Partial<Record<CleRegle, Derogation>>): Partial<Regles> {
  const brut: Record<string, number> = {};
  for (const [k, v] of Object.entries(d ?? {})) if (v && regleDerogeable(k as CleRegle)) brut[k] = v.valeur;
  return reglesValides(brut);
}
/** Règles en vigueur : référence + dérogations */
export const reglesEnVigueur = (d?: Partial<Record<CleRegle, Derogation>>): Regles => ({ ...reglesReference(), ...derogationsValides(d) });

/** Remplace le contenu d'un tableau exporté sans changer sa référence (les modules qui l'importent le voient) */
function remplir<T>(cible: T[], valeurs: T[]) { cible.splice(0, cible.length, ...valeurs); }
const texte = (v: unknown, max = 400) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Listes de l'établissement nettoyées ; une liste vide ou invalide revient à celle de référence */
export function listesValides(l?: ListesEtablissement) {
  const lieux = (l?.lieux?.valeurs ?? []).map((x) => ({ value: texte(x?.value, 80), aide: texte(x?.aide), recevabilite: x?.recevabilite }))
    .filter((x): x is TypeOrganismeListe => !!x.value && (x.recevabilite === "recevable" || x.recevabilite === "service" || x.recevabilite === "non"));
  const mentions = (l?.mentions?.valeurs ?? []).map((x) => ({ id: texte(x?.id, 40), libelle: texte(x?.libelle) })).filter((x) => x.id && x.libelle);
  const rubriques = RUBRIQUES_FICHE_DEFAUT.map((d) => {
    const x = l?.rubriques?.valeurs.find((r) => r?.key === d.key);
    return { key: d.key as RubriqueKey, bloc: d.bloc as BlocFicheKey, lettre: d.lettre, min: d.min, titre: texte(x?.titre, 120) || d.titre, aide: texte(x?.aide) || d.aide };
  });
  const libelles = (defaut: LibelleFiche[], liste?: { valeurs: { key: string; titre: string; aide: string }[] }) => defaut.map((d) => {
    const x = liste?.valeurs.find((r) => r?.key === d.key);
    return { key: d.key, titre: texte(x?.titre, 160) || d.titre, aide: x ? texte(x.aide, 600) : d.aide };
  });
  const organisation = libelles(LIBELLES_ORGANISATION_DEFAUT, l?.organisation);
  const problematique = libelles(LIBELLES_PROBLEMATIQUE_DEFAUT, l?.problematique);
  const criteres = (l?.criteres?.valeurs ?? []).map((x) => ({ key: texte(x?.key, 40), libelle: texte(x?.libelle, 160), bloc: texte(x?.bloc, 60) || BLOC_SUJET, max: Math.round(Number(x?.max)),
      famille: FAMILLES_COMPETENCE.some((f) => f.id === x?.famille) ? x?.famille as FamilleCompetence : undefined }))
    .filter((x) => x.key && x.libelle && x.max >= 1 && x.max <= 100);
  const objets = (l?.objetsEntretien?.valeurs ?? []).map((x) => texte(x, 80)).filter(Boolean);
  const competences = (l?.competencesUE13?.valeurs ?? []).map((x) => ({ key: texte(x?.key, 40), libelle: texte(x?.libelle, 120), observable: texte(x?.observable, 300) })).filter((x) => x.key && x.libelle);
  return {
    lieux: lieux.length ? lieux : TYPES_ORGANISME_DEFAUT,
    mentions: mentions.length ? mentions : MENTIONS_ATTESTATION_DEFAUT,
    rubriques,
    organisation,
    problematique,
    criteres: criteres.length ? criteres : CRITERES_SOUTENANCE_DEFAUT,
    objetsEntretien: objets.length ? [...new Set(objets)] : OBJETS_ENTRETIEN_DEFAUT,
    competencesUE13: competences.length ? competences : COMPETENCES_UE13_DEFAUT,
  };
}

/** Recalcule REGLES et les listes de référence (appelé par le store à chaque changement d'état) */
export function synchroniserRegles(p?: Pick<Parametres, "derogations" | "listes">) {
  const r = reglesEnVigueur(p?.derogations);
  Object.assign(REGLES, r);
  REGLES.semainesParStage = { DCG1: r.semainesDCG1, DCG2: r.semainesDCG2 };
  const l = listesValides(p?.listes);
  remplir(TYPES_ORGANISME, l.lieux);
  remplir(MENTIONS_ATTESTATION, l.mentions);
  remplir(RUBRIQUES_FICHE, l.rubriques);
  remplir(CRITERES_SOUTENANCE, l.criteres);
  remplir(OBJETS_ENTRETIEN, l.objetsEntretien);
  remplir(COMPETENCES_UE13, l.competencesUE13);
  NOTE_MAX_SOUTENANCE = CRITERES_SOUTENANCE.reduce((s, c) => s + c.max, 0);
}

// --------------------------------------------------------------------------------------
// Modules optionnels et identité de l'établissement (lot 3)
// --------------------------------------------------------------------------------------
export const MODULES: { id: ModuleOptionnel; libelle: string; detail: string; chemins: string[] }[] = [
  { id: "cours", libelle: "Cours UE 13", detail: "Séquences, séances, QCM et devoirs pour l'équipe et les étudiants.", chemins: ["/equipe/cours", "/etudiant/cours"] },
  { id: "alternance", libelle: "Suivi des alternants", detail: "Page Alternants, entretiens de suivi et alertes d'entretien en retard. Les contrats restent enregistrés et comptés.", chemins: ["/equipe/alternance"] },
  { id: "visites", libelle: "Visites de stage", detail: "Répartition des visites entre professeurs, consignes et comptes rendus.", chemins: ["/equipe/visites"] },
  { id: "soutenances", libelle: "Soutenances blanches", detail: "Planification, jurys et grille d'entraînement de l'établissement.", chemins: ["/equipe/soutenances"] },
  { id: "autopositionnement", libelle: "Auto-positionnement des élèves", detail: "Après chaque stage (l'année suivante : stage DCG 1 en DCG 2, stage DCG 2 en DCG 3) puis avant la soutenance, l'élève se situe sur les compétences UE 13 et compare avec le regard de son tuteur.", chemins: [] },
  { id: "statistiques", libelle: "Statistiques", detail: "Tableaux et graphiques de pilotage de l'équipe.", chemins: ["/equipe/statistiques"] },
];
export const moduleActif = (s: AppState, m: ModuleOptionnel) => parametresDe(s).modules?.[m] !== false;
/** Module désactivé auquel appartient une page (null : page toujours disponible) */
export const moduleDeLaPage = (s: AppState, chemin: string) =>
  MODULES.find((m) => m.chemins.some((c) => chemin === c || chemin.startsWith(c + "/")) && !moduleActif(s, m.id)) ?? null;

export const identiteDe = (s: AppState): IdentiteEtablissement => parametresDe(s).etablissement ?? {};
/** Coordonnées sur une ligne : adresse, code postal et ville */
export const adresseEtablissement = (i: IdentiteEtablissement) =>
  [i.adresse, [i.codePostal, i.ville].filter(Boolean).join(" ")].map((x) => x?.trim()).filter(Boolean).join(", ");

// --------------------------------------------------------------------------------------
// Textes de l'établissement (lot 4)
// --------------------------------------------------------------------------------------
export const TEXTES_DEFAUT: Required<TextesEtablissement> = {
  invitationObjet: "Votre accès à SupStage, la plateforme de suivi de l'UE 13 (DCG)",
  invitationCorps: "Bonjour,\n\nVotre accès à SupStage, la plateforme de suivi de l'UE 13 (DCG – Communication professionnelle), est ouvert.\n\n" +
    "1. Rendez-vous sur {site}\n2. Saisissez votre adresse e-mail (celle à laquelle vous recevez ce message)\n" +
    "3. Cliquez sur le lien de connexion que vous recevrez, ou saisissez le code à 6 chiffres indiqué dans le même e-mail : aucun mot de passe n'est nécessaire.\n\nCordialement,\nL'équipe pédagogique\n{etablissement}",
  clausesConvention: "",
  accueilEtudiant: "",
  accueilTuteur: "",
};
export const VARIABLES_TEXTES = [
  { cle: "{site}", sens: "adresse du site" },
  { cle: "{etablissement}", sens: "nom de l'établissement" },
];
/** Texte en vigueur (celui de l'établissement, sinon celui par défaut) */
export const texteDe = (s: AppState, k: keyof TextesEtablissement) => parametresDe(s).textes?.[k]?.trim() || TEXTES_DEFAUT[k];
/** Remplace les variables d'un modèle */
export function remplirModele(t: string, v: { site: string; etablissement?: string }) {
  // sans nom d'établissement, la signature ne laisse pas de ligne vide
  return t.replaceAll("{site}", v.site).replaceAll("{etablissement}", v.etablissement ?? "").trimEnd();
}

/** Listes de l'établissement qui diffèrent de la liste de référence */
export const LIBELLE_LISTE: Record<NomListe, string> = {
  lieux: "Lieux de stage recevables", mentions: "Mentions de l'attestation", organisation: "Fiche « Mon organisation et mes missions » (Partie 1)",
  rubriques: "Fiche d'observation (Partie 2)", problematique: "Fiche « Thème et problématique » (Partie 3)",
  criteres: "Grille de soutenance", objetsEntretien: "Objets des entretiens d'alternance", competencesUE13: "Compétences UE 13 observées en stage",
};
export function listesModifiees(l?: ListesEtablissement): NomListe[] {
  const v = listesValides(l);
  const ref = listesValides();
  return (Object.keys(LIBELLE_LISTE) as NomListe[]).filter((k) => l?.[k] && JSON.stringify(v[k]) !== JSON.stringify(ref[k]));
}

/** Écarts de l'établissement par rapport au référentiel (valeur différente seulement) */
export function ecartsAuReferentiel(d?: Partial<Record<CleRegle, Derogation>>) {
  const ref = reglesReference();
  const val = derogationsValides(d);
  return REGLES_META.filter((m) => val[m.cle] !== undefined && val[m.cle] !== ref[m.cle])
    .map((m) => ({ meta: m, reference: ref[m.cle], valeur: val[m.cle]!, motif: d?.[m.cle]?.motif }));
}

/** Contrôles de cohérence des règles en vigueur (affichés dans les réglages) */
export function incoherencesRegles(r: Regles): string[] {
  const out: string[] = [];
  if (r.pagesMinP3 > r.pagesMaxP3) out.push("La Partie 3 a un minimum supérieur à son maximum.");
  if (r.pagesMaxP1 + r.pagesMaxP2 + r.pagesMinP3 > r.pagesMaxTotal) out.push(`Parties 1 et 2 au maximum et Partie 3 au minimum dépassent déjà les ${r.pagesMaxTotal} pages.`);
  if (r.semainesDCG1 + r.semainesDCG2 < r.semainesMinimum) out.push(`Les stages de DCG 1 et DCG 2 (${r.semainesDCG1} + ${r.semainesDCG2} semaines) n'atteignent pas les ${r.semainesMinimum} semaines exigées.`);
  return out;
}

// --------------------------------------------------------------------------------------
// Lieu de stage recevable (annexe 1 de l'arrêté du 4 août 2025, partie 3 de l'UE 13 ; page « Épreuves » du SIEC) :
// cabinet d'expertise comptable, commissariat aux comptes, ou services comptables et financiers
// d'une entreprise, d'une collectivité publique ou d'une association, en France ou à l'étranger.
// --------------------------------------------------------------------------------------
/** recevable : sans condition ; service : seulement dans un service comptable et financier ; non : non recevable */
export type Recevabilite = "recevable" | "service" | "non";
export interface TypeOrganismeListe { value: TypeOrganisme; aide: string; recevabilite: Recevabilite }
export const TYPES_ORGANISME_DEFAUT: TypeOrganismeListe[] = [
  { value: "Cabinet d'expertise comptable", aide: "Recevable quel que soit le service.", recevabilite: "recevable" },
  { value: "Commissariat aux comptes", aide: "Recevable quel que soit le service.", recevabilite: "recevable" },
  { value: "Entreprise", aide: "Recevable seulement dans les services comptables et financiers.", recevabilite: "service" },
  { value: "Collectivité publique", aide: "Recevable seulement dans les services comptables et financiers.", recevabilite: "service" },
  { value: "Association", aide: "Recevable seulement dans les services comptables et financiers.", recevabilite: "service" },
  { value: "Autre organisme", aide: "Non recevable pour l'UE 13.", recevabilite: "non" },
];
/** Types d'organisme en vigueur pour l'établissement (mutable : voir synchroniserRegles) */
export const TYPES_ORGANISME: TypeOrganismeListe[] = [...TYPES_ORGANISME_DEFAUT];
export const recevabiliteDe = (t?: TypeOrganisme): Recevabilite | undefined => TYPES_ORGANISME.find((x) => x.value === t)?.recevabilite;
export const organismeSansCondition = (t?: TypeOrganisme) => recevabiliteDe(t) === "recevable";
/** le type d'organisme impose de préciser si le service est comptable et financier */
export const organismeAvecConditionService = (t?: TypeOrganisme) => recevabiliteDe(t) === "service";
export type EtatLieu = "Recevable" | "À préciser" | "Non recevable";
/** Recevabilité du lieu de stage (ou de l'employeur d'un alternant) pour l'UE 13 */
export function etatLieu(st: Pick<Stage, "typeOrganisme" | "serviceComptableFinancier">): EtatLieu {
  if (!st.typeOrganisme) return "À préciser";
  const rec = recevabiliteDe(st.typeOrganisme);
  if (!rec) return "À préciser"; // type retiré de la liste de l'établissement
  if (rec === "non") return "Non recevable";
  if (rec === "recevable") return "Recevable";
  if (st.serviceComptableFinancier === undefined) return "À préciser";
  return st.serviceComptableFinancier ? "Recevable" : "Non recevable";
}
export const MOTIF_LIEU: Record<EtatLieu, string> = {
  "Recevable": "Lieu recevable pour l'UE 13",
  "À préciser": "Type d'organisme ou service d'accueil à préciser",
  "Non recevable": "Lieu non recevable : hors cabinet, commissariat aux comptes ou service comptable et financier",
};

// --------------------------------------------------------------------------------------
// Attestation de stage ou d'employeur : mentions exigées par le SIEC (page « Épreuves » du DCG, zoom UE 13)
// --------------------------------------------------------------------------------------
export const MENTIONS_ATTESTATION_DEFAUT: { id: string; libelle: string }[] = [
  { id: "organisme", libelle: "Identité de l'organisme, avec son logo et/ou son cachet" },
  { id: "candidat", libelle: "Identité du candidat" },
  { id: "dates", libelle: "Dates d'entrée et de sortie" },
  { id: "fonction", libelle: "Fonction occupée" },
  { id: "missions", libelle: "Missions effectuées" },
  { id: "edition", libelle: "Date d'édition, postérieure à la fin de la période attestée" },
  { id: "signature", libelle: "Nom et signature de l'employeur ou du dirigeant" },
];
/** Mentions exigées par l'établissement (mutable : voir synchroniserRegles) */
export const MENTIONS_ATTESTATION: { id: string; libelle: string }[] = [...MENTIONS_ATTESTATION_DEFAUT];

/** Jours de présence (5 par semaine de stage) dans le même organisme au cours de l'année d'enseignement du stage */
export function joursPresenceMemeOrganisme(s: AppState, st: Stage): number {
  const annee = (iso: string) => Number(iso.slice(0, 4)) - (iso.slice(5, 7) < "09" ? 1 : 0);
  const a = annee(st.dateDebut);
  const nom = st.entreprise.trim().toLowerCase();
  return s.stages
    .filter((x) => x.etudiantId === st.etudiantId && !x.contrat && x.entreprise.trim().toLowerCase() === nom && annee(x.dateDebut) === a)
    .reduce((n, x) => n + x.semaines * 5, 0);
}
export const gratificationObligatoire = (s: AppState, st: Stage) => !st.contrat && joursPresenceMemeOrganisme(s, st) > REGLES.gratificationSeuilJours;
/** Erreur bloquante si la gratification saisie est inférieure au minimum légal pour un stage de plus de 2 mois */
export function controleGratification(s: AppState, st: Stage, montantHoraire: number): string | null {
  if (!gratificationObligatoire(s, st) || montantHoraire >= REGLES.gratificationHoraireMin) return null;
  return `Plus de 2 mois de présence dans cet organisme sur l'année (${joursPresenceMemeOrganisme(s, st)} jours) : gratification obligatoire d'au moins ${REGLES.gratificationHoraireMin.toFixed(2).replace(".", ",")} € par heure (minimum légal ${REGLES.gratificationAnnee}).`;
}

export const UES: { code: UE; libelle: string; technique: boolean }[] = [
  { code: "UE 1", libelle: "Fondamentaux du droit", technique: true },
  { code: "UE 2", libelle: "Droit des affaires", technique: true },
  { code: "UE 3", libelle: "Droit social", technique: true },
  { code: "UE 4", libelle: "Droit fiscal", technique: true },
  { code: "UE 5", libelle: "Économie contemporaine", technique: true },
  { code: "UE 6", libelle: "Finance d'entreprise", technique: true },
  { code: "UE 7", libelle: "Management", technique: true },
  { code: "UE 8", libelle: "Systèmes d'information de gestion", technique: true },
  { code: "UE 9", libelle: "Comptabilité", technique: true },
  { code: "UE 10", libelle: "Comptabilité approfondie", technique: true },
  { code: "UE 11", libelle: "Contrôle de gestion", technique: true },
  { code: "UE 12", libelle: "Anglais des affaires", technique: true },
  { code: "UE 13", libelle: "Communication professionnelle", technique: false },
];

export const libelleUE = (ue: UE) => UES.find((u) => u.code === ue)?.libelle ?? ue;

/** Fiche d'observation DCG 1 en 3 temps, calqués sur la Partie 2 du rapport (2.1 présentation, 2.2 analyse, 2.3 préconisations) :
 *  A « Décrire » (intitulé + QQOQCCP, réponses courtes), B « Analyser » (schéma de la communication), C « Préconiser ». */
export const RUBRIQUES_FICHE_DEFAUT = [
  { key: "qui", bloc: "decrire", lettre: "Q", min: 5, titre: "Qui ?", aide: "Qui communique avec qui ? Fonctions des personnes (anonymisées)." },
  { key: "quoi", bloc: "decrire", lettre: "Q", min: 5, titre: "Quoi ?", aide: "De quoi s'agit-il ? Objet de l'échange (informer, convaincre, négocier, gérer un conflit…)." },
  { key: "ou", bloc: "decrire", lettre: "O", min: 5, titre: "Où ?", aide: "Organisation, service, lieu physique ou virtuel." },
  { key: "quand", bloc: "decrire", lettre: "Q", min: 5, titre: "Quand ?", aide: "Date, moment, contexte (clôture, urgence, réunion habituelle…)." },
  { key: "comment", bloc: "decrire", lettre: "C", min: 5, titre: "Comment ?", aide: "Par quel canal et quel support (réunion, mail, téléphone, visio…) ; déroulé en bref." },
  { key: "combien", bloc: "decrire", lettre: "C", min: 5, titre: "Combien ?", aide: "Nombre de participants, durée, fréquence, enjeu chiffré éventuel." },
  { key: "pourquoi", bloc: "decrire", lettre: "P", min: 5, titre: "Pourquoi ?", aide: "Pourquoi cet échange a-t-il lieu ? Objectif de l'émetteur." },
  { key: "acteurs", bloc: "analyser", lettre: "1", min: 20, titre: "Les acteurs", aide: "Rôles, statuts et postures ; relations (hiérarchie, coopération, rapport de force) ; intérêts et cadre de référence de chacun." },
  { key: "message", bloc: "analyser", lettre: "2", min: 20, titre: "Le message", aide: "Contenu, objectif et forme (registre, ton, clarté, argumentation) ; a-t-il été compris comme prévu ?" },
  { key: "canal", bloc: "analyser", lettre: "3", min: 20, titre: "Le canal", aide: "Canal et support étaient-ils adaptés (urgence, confidentialité, nombre de destinataires, trace écrite) ? Verbal, non-verbal, para-verbal." },
  { key: "freinsBruits", bloc: "analyser", lettre: "4", min: 20, titre: "Freins & bruits", aide: "Bruits techniques, sémantiques, psychologiques, culturels ; ce qui a au contraire facilité l'échange (écoute, reformulation, feed-back)." },
  { key: "resultats", bloc: "analyser", lettre: "5", min: 20, titre: "Les résultats", aide: "À l'issue de l'échange : objectif atteint ou non, décisions prises, effets sur la relation, rétroaction observée." },
  { key: "preconisations", bloc: "preconiser", lettre: "✓", min: 20, titre: "Mes préconisations", aide: "Ce qu'il faudrait améliorer et comment (canal, support, préparation, reformulation, gestion du conflit…). Reliez chaque préconisation à un frein identifié et à une notion du cours." },
] as const;
export type RubriqueKey = (typeof RUBRIQUES_FICHE_DEFAUT)[number]["key"];
export type BlocFicheKey = "decrire" | "analyser" | "preconiser";
/** Rubriques de la fiche d'observation : clés fixes, titres et aides propres à l'établissement (mutable) */
export type RubriqueFiche = { key: RubriqueKey; bloc: BlocFicheKey; lettre: string; min: number; titre: string; aide: string };
export const RUBRIQUES_FICHE: RubriqueFiche[] = RUBRIQUES_FICHE_DEFAUT.map((x) => ({ ...x }));
export const NB_RUBRIQUES_FICHE = RUBRIQUES_FICHE_DEFAUT.length;
export const BLOCS_FICHE: { key: BlocFicheKey; lettre: string; titre: string }[] = [
  { key: "decrire", lettre: "A", titre: "Décrire la situation : QQOQCCP" },
  { key: "analyser", lettre: "B", titre: "Analyser la situation" },
  { key: "preconiser", lettre: "C", titre: "Préconiser" },
];
export const MIN_INTITULE_FICHE = 5;

/** Rubriques des versions précédentes de la fiche (5 rubriques jusqu'au 04/12/2026, puis « Leviers & freins » et « Bilan réflexif ») : lecture seule */
export const RUBRIQUES_FICHE_ANCIENNES = [
  { key: "cadreActeurs", titre: "Cadre & acteurs" },
  { key: "canalSupport", titre: "Canal & support" },
  { key: "natureSituation", titre: "Nature de la situation" },
  { key: "leviersFreins", titre: "Leviers & freins / bruits communicationnels" },
  { key: "bilanReflexif", titre: "Bilan réflexif" },
] as const;

const champsFiche = (f: object) => f as Record<string, unknown>;
/** Contenu de la fiche dans le format actuel (champ absent = vide) */
export const contenuFiche = (fiche: object): Record<RubriqueKey, string> => {
  const f = champsFiche(fiche);
  return Object.fromEntries(RUBRIQUES_FICHE_DEFAUT.map((r) => [r.key, typeof f[r.key] === "string" ? (f[r.key] as string) : ""])) as Record<RubriqueKey, string>;
};

/** Rubriques des anciennes versions encore renseignées */
export const anciennesRubriques = (fiche: object) => {
  const f = champsFiche(fiche);
  return RUBRIQUES_FICHE_ANCIENNES.map((r) => ({ ...r, texte: typeof f[r.key] === "string" ? (f[r.key] as string).trim() : "" })).filter((r) => r.texte);
};

/** Fiche rédigée dans une ancienne version : rubriques anciennes renseignées et rien dans « Analyser » / « Préconiser » */
export function ficheAncienFormat(fiche: object) {
  const c = contenuFiche(fiche);
  return anciennesRubriques(fiche).length > 0 && !RUBRIQUES_FICHE_DEFAUT.some((r) => r.bloc !== "decrire" && c[r.key].trim());
}

/** Correspondance ancienne rubrique → rubrique actuelle, pour reprendre une ancienne fiche dans la nouvelle forme */
export const REPRISE_ANCIENNE_FICHE: Record<(typeof RUBRIQUES_FICHE_ANCIENNES)[number]["key"], RubriqueKey> = {
  cadreActeurs: "qui", canalSupport: "comment", natureSituation: "quoi", leviersFreins: "freinsBruits", bilanReflexif: "preconisations",
};

/** Contenu pré-rempli d'une ancienne fiche : chaque ancienne rubrique est recopiée dans la rubrique actuelle correspondante si celle-ci est vide */
export function preremplirFiche(fiche: object): { contenu: Record<RubriqueKey, string>; repris: RubriqueKey[] } {
  const contenu = contenuFiche(fiche); const repris: RubriqueKey[] = [];
  for (const r of anciennesRubriques(fiche)) {
    const cible = REPRISE_ANCIENNE_FICHE[r.key];
    if (!contenu[cible].trim()) { contenu[cible] = r.texte; repris.push(cible); }
  }
  return { contenu, repris };
}

/** Avancement de la fiche. strict = longueurs minimales de dépôt (5 car. pour le QQOQCCP, 20 pour l'analyse et les préconisations).
 *  Ancienne fiche : comptée dans son format d'origine (5 rubriques, ou QQOQCCP + 2 rubriques = 9). */
export function avancementFiche(f: object, strict = false) {
  const c = contenuFiche(f);
  const ok = (texte: string, min: number) => texte.trim().length >= (strict ? min : 1);
  if (ficheAncienFormat(f)) {
    const anc = anciennesRubriques(f);
    const v1 = anc.some((r) => r.key === "cadreActeurs" || r.key === "canalSupport" || r.key === "natureSituation");
    const n = anc.filter((r) => ok(r.texte, 20)).length + (v1 ? 0 : RUBRIQUES_FICHE_DEFAUT.filter((r) => r.bloc === "decrire" && ok(c[r.key], r.min)).length);
    return { remplies: n, total: v1 ? 5 : 9, ancienFormat: true };
  }
  const remplies = RUBRIQUES_FICHE_DEFAUT.filter((r) => ok(c[r.key], r.min)).length;
  return { remplies, total: NB_RUBRIQUES_FICHE, ancienFormat: false };
}


// Grille d'entraînement de l'établissement, alignée sur le webinaire de l'inspection DCG (décembre 2026) : l'oral comprend
// deux exercices notés séparément, le sujet (15 points) puis la situation de communication (5 points), et chaque partie
// est évaluée par des compétences de forme, d'argumentation et de structuration, d'explicitation. La compétence
// « expliciter la démarche et les outils, dont l'IA » est systématiquement interrogée par le jury. La grille officielle
// n'est pas encore diffusée : celle-ci sera réalignée dès sa publication.
export type FamilleCompetence = "Forme" | "Argumentation" | "Explicitation";
export const FAMILLES_COMPETENCE: { id: FamilleCompetence; libelle: string }[] = [
  { id: "Forme", libelle: "Forme : normes de communication, valorisation du rapport" },
  { id: "Argumentation", libelle: "Argumentation et structuration de la pensée : plan, concepts, exposé" },
  { id: "Explicitation", libelle: "Explicitation : maîtrise des concepts, réponses au jury" },
];
export interface CritereSoutenance { key: string; libelle: string; bloc: string; max: number; famille?: FamilleCompetence }
export const BLOC_SUJET = "Exercice 1 — Sujet";
export const BLOC_SITUATION = "Exercice 2 — Situation de communication";
export const CRITERES_SOUTENANCE_DEFAUT: CritereSoutenance[] = [
  { key: "s-normes", libelle: "Respecter les normes de communication écrite (présentation, orthographe, nombre de pages)", bloc: BLOC_SUJET, famille: "Forme", max: 3 },
  { key: "s-valoriser", libelle: "Valoriser le rapport à l'oral (support, expression, gestion du temps)", bloc: BLOC_SUJET, famille: "Forme", max: 2 },
  { key: "s-structurer", libelle: "Structurer l'exposé et le plan", bloc: BLOC_SUJET, famille: "Argumentation", max: 2 },
  { key: "s-concepts", libelle: "Mobiliser les concepts de l'UE du DCG au service du sujet", bloc: BLOC_SUJET, famille: "Argumentation", max: 3 },
  { key: "s-maitrise", libelle: "Maîtriser les concepts et répondre au jury", bloc: BLOC_SUJET, famille: "Explicitation", max: 3 },
  { key: "s-demarche", libelle: "Expliciter la démarche méthodologique et les outils mobilisés, dont l'usage de l'IA (annexe n° 1)", bloc: BLOC_SUJET, famille: "Explicitation", max: 2 },
  { key: "c-presenter", libelle: "Présenter la situation de façon claire et contextualisée", bloc: BLOC_SITUATION, famille: "Forme", max: 1 },
  { key: "c-analyser", libelle: "Analyser la situation avec les concepts de l'UE 13", bloc: BLOC_SITUATION, famille: "Argumentation", max: 2 },
  { key: "c-justifier", libelle: "Justifier l'analyse et les préconisations face au jury", bloc: BLOC_SITUATION, famille: "Explicitation", max: 2 },
];
/** Grille utilisée jusqu'au 9 décembre 2026 (blocs Exposé / Entretien) : sert à relire les soutenances déjà notées */
export const CRITERES_SOUTENANCE_V1: CritereSoutenance[] = [
  { key: "structure", libelle: "Structure et clarté de l'exposé", bloc: "Exposé", max: 3 },
  { key: "oral", libelle: "Communication orale et non verbale", bloc: "Exposé", max: 2 },
  { key: "temps", libelle: "Gestion du temps et supports", bloc: "Exposé", max: 2 },
  { key: "problematique", libelle: "Maîtrise de la problématique et lien avec l'UE du DCG", bloc: "Entretien", max: 4 },
  { key: "analyse", libelle: "Analyse de la situation de communication (Partie 2)", bloc: "Entretien", max: 3 },
  { key: "programme", libelle: "Maîtrise des notions du programme de l'UE 13", bloc: "Entretien", max: 2 },
  { key: "argumentation", libelle: "Qualité de l'argumentation et des réponses", bloc: "Entretien", max: 2 },
  { key: "posture", libelle: "Posture professionnelle et réflexivité", bloc: "Entretien", max: 2 },
];
/** Grille de soutenance de l'établissement (mutable : voir synchroniserRegles) */
export const CRITERES_SOUTENANCE: CritereSoutenance[] = CRITERES_SOUTENANCE_DEFAUT.map((x) => ({ ...x }));

// liaison vivante : les modules qui l'importent voient la valeur recalculée par synchroniserRegles
export let NOTE_MAX_SOUTENANCE = CRITERES_SOUTENANCE.reduce((s, c) => s + c.max, 0);

// --------------------------------------------------------------------------------------
// Calculs étudiants
// --------------------------------------------------------------------------------------

export const stagesDe = (s: AppState, etudiantId: string) =>
  s.stages.filter((st) => st.etudiantId === etudiantId).sort((a, b) => a.dateDebut.localeCompare(b.dateDebut));

/**
 * Semaines justifiées : seule l'attestation officielle (employeur ou dirigeant, mentions SIEC), vérifiée
 * par l'équipe, crédite le compteur ; un lieu non recevable n'est jamais crédité.
 * La confirmation de fin de stage signée en ligne par le tuteur (« Signée tuteur ») reste à vérifier.
 */
export const stageCredite = (st: Stage) => st.attestation.statut === "Validée équipe" && etatLieu(st) !== "Non recevable";
export const attestationAVerifier = (st: Stage) => st.attestation.statut === "Signée tuteur";

export function semainesValidees(s: AppState, e: Etudiant): number {
  const credit = stagesDe(s, e.id).reduce((n, st) => n + (stageCredite(st) ? st.semaines : 0), 0);
  const equivalence = e.statutInscription === "Dispensé BTS CG" ? REGLES.equivalenceBTSCG : 0;
  return Math.min(credit + equivalence, 52);
}

/**
 * Semaines effectuées mais pas encore justifiées (indicatif, jamais compté dans le contrôle pré-SIEC) :
 * stages confirmés par le tuteur en attente de l'attestation vérifiée, semaines déjà écoulées d'un contrat
 * d'alternance signé (HYPOTHÈSE H19 : l'attestation de l'employeur crédite la durée totale).
 */
export function semainesEnAttente(s: AppState, e: Etudiant): number {
  return stagesDe(s, e.id).reduce((n, st) => {
    if (stageCredite(st) || etatLieu(st) === "Non recevable") return n;
    if (st.contrat) return n + (etatConvention(st) === "Signée" ? semainesEcoulees(st) : 0);
    return n + (attestationAVerifier(st) ? st.semaines : 0);
  }, 0);
}

export const semainesPlanifiees = (s: AppState, e: Etudiant) =>
  stagesDe(s, e.id).reduce((n, st) => n + st.semaines, 0);

export const today = () => new Date().toISOString().slice(0, 10);

/**
 * Ouverture des actions de fin de stage pour le tuteur (audit U7) :
 * évaluation à partir de la dernière semaine du stage (dès le début pour un contrat d'alternance),
 * confirmation de fin de stage à partir du dernier jour.
 */
export function ouvertureFinStage(st: Pick<Stage, "dateDebut" | "dateFin" | "contrat">) {
  const d = new Date(st.dateFin + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - 6);
  const evaluation = st.contrat ? st.dateDebut : (d.toISOString().slice(0, 10) < st.dateDebut ? st.dateDebut : d.toISOString().slice(0, 10));
  return { evaluation, confirmation: st.dateFin };
}

export const stageTermine = (st: Stage) => st.dateFin <= today();

export function pagination(e: Etudiant) {
  const { partie1, partie2, partie3 } = e.rapport;
  const derniere = versionsAnnee(e).slice(-1)[0] ?? e.rapport.versions[e.rapport.versions.length - 1];
  const p1 = derniere ? derniere.pagesP1 : partie1.pages;
  const p2 = derniere ? derniere.pagesP2 : partie2.pages;
  const p3 = derniere ? derniere.pagesP3 : partie3.pages;
  const total = p1 + p2 + p3;
  return {
    p1, p2, p3, total,
    okP1: p1 <= REGLES.pagesMaxP1,
    okP2: p2 <= REGLES.pagesMaxP2,
    okP3: p3 === 0 || (p3 >= REGLES.pagesMinP3 && p3 <= REGLES.pagesMaxP3),
    p3Plancher: p3 >= REGLES.pagesMinP3,
    okTotal: total <= REGLES.pagesMaxTotal,
  };
}

/** Versions du rapport de l'année en cours (les dépôts antérieurs au 05/12/2026, sans année, comptent pour l'année en cours) */
export const versionsAnnee = (e: Pick<Etudiant, "promo" | "rapport">) => e.rapport.versions.filter((v) => (v.annee ?? e.promo) === e.promo);
/** Parties du rapport attendues dans l'année : Parties 1 et 2 en DCG 2, les trois en DCG 3 */
export const partiesAttendues = (promo: Promo): ("partie1" | "partie2" | "partie3")[] => (promo === "DCG2" ? ["partie1", "partie2"] : ["partie1", "partie2", "partie3"]);
/** Libellé d'une version selon l'année : en DCG 2, V1 = Partie 1 et V2 = Partie 2 */
export const libelleVersion = (label: VersionRapport["label"], annee?: Promo) =>
  annee === "DCG2" ? (label === "V1" ? "V1 · Partie 1" : label === "V2" ? "V2 · Partie 2" : label) : label;

/** Contrôle de pagination ; `partiel` (DCG 2) : la Partie 3 n'est pas encore attendue */
export function controlePagination(p1: number, p2: number, p3: number, partiel = false) {
  const erreurs: string[] = [];
  if (p1 > REGLES.pagesMaxP1) erreurs.push(`Partie 1 : ${p1} p. (maximum ${REGLES.pagesMaxP1} p.)`);
  if (p2 > REGLES.pagesMaxP2) erreurs.push(`Partie 2 : ${p2} p. (maximum ${REGLES.pagesMaxP2} p.)`);
  if (p3 < REGLES.pagesMinP3 && !partiel) erreurs.push(`Partie 3 : ${p3} p. (attendu : de ${REGLES.pagesMinP3} à ${REGLES.pagesMaxP3} p.)`);
  if (p3 > REGLES.pagesMaxP3) erreurs.push(`Partie 3 : ${p3} p. (maximum ${REGLES.pagesMaxP3} p.)`);
  if (p1 + p2 + p3 > REGLES.pagesMaxTotal) erreurs.push(`Total : ${p1 + p2 + p3} p. (maximum ${REGLES.pagesMaxTotal} p. de développement ; l'établissement y inclut introduction et conclusion ; hors annexes et bibliographie)`);
  return erreurs;
}

/** Piste retenue par l'équipe (à défaut, une piste jugée recevable) */
export const pisteRetenue = (e: Etudiant) =>
  e.rapport.problematiques.find((p) => p.statut === "Retenue") ??
  e.rapport.problematiques.find((p) => p.statut === "Validée");

/** Sujet du rapport : la question et l'UE de la fiche « Thème et problématique » dès que le plan est déposé, sinon la piste retenue */
export function problematiqueRetenue(e: Etudiant) {
  const p = pisteRetenue(e);
  const f = e.ficheProblematique;
  if (f?.statutPlan && f.question?.trim() && f.uePrincipale)
    return { ...(p ?? { id: "fiche", statut: "Retenue" as const }), intitule: f.question.trim(), ue: f.uePrincipale };
  return p;
}

/** Une seule progression pour la problématique : des pistes au plan de la Partie 3 validé */
export const ETAPES_PROBLEMATIQUE = ["Pistes à proposer", "Pistes proposées", "Piste retenue", "Plan déposé", "Plan à revoir", "Plan validé"] as const;
export type EtapeProblematique = (typeof ETAPES_PROBLEMATIQUE)[number];
export function etapeProblematique(e: Etudiant): EtapeProblematique {
  const sp = e.ficheProblematique?.statutPlan;
  if (sp === "Validé") return "Plan validé";
  if (sp === "À revoir") return "Plan à revoir";
  if (sp === "Déposé") return "Plan déposé";
  if (pisteRetenue(e)) return "Piste retenue";
  return e.rapport.problematiques.length ? "Pistes proposées" : "Pistes à proposer";
}
/** Piste retenue (ou plan déposé) : les pistes sont figées */
export const pisteChoisie = (e: Etudiant) => ETAPES_PROBLEMATIQUE.indexOf(etapeProblematique(e)) >= 2;
/** Sujet validé : plan de la Partie 3 validé par l'équipe ; dossiers antérieurs sans plan : piste retenue */
export const sujetValide = (e: Etudiant) =>
  (e.ficheProblematique?.plan?.length ? e.ficheProblematique.statutPlan === "Validé" : !!pisteRetenue(e));

/** Contexte du rapport prêt (DCG 3) : organisation présentée choisie et décrite dans la fiche, ou rapport final déjà remis / validé */
export const partie1DeuxiemeTemps = (e: Etudiant) =>
  partie1Completee(e.ficheOrganisation) || versionsAnnee(e).some((v) => v.label === "Définitive") || e.rapport.partie3?.statut === "Validé";

export const ficheRequise = (e: Etudiant) => e.statutInscription === "Inscrit cursus complet";

/** Contrôle de conformité pré-SIEC / Cyclades */
export function conformiteSIEC(s: AppState, e: Etudiant) {
  const pag = pagination(e);
  const sem = semainesValidees(s, e);
  const stages = stagesDe(s, e.id);
  const attestationsOk = stages.length > 0 ? stages.filter(stageTermine).every((st) => st.attestation.statut === "Validée équipe") : e.statutInscription === "Dispensé BTS CG";
  const lieuxOk = stages.every((st) => !!st.horsSupStage || etatLieu(st) === "Recevable"); // stage antérieur validé hors SupStage : lieu déjà contrôlé
  const derniere = versionsAnnee(e).slice(-1)[0];
  const points = [
    { id: "sem", libelle: `Cumul de stage ≥ ${REGLES.semainesMinimum} semaines (${sem} sem.)`, ok: sem >= REGLES.semainesMinimum },
    { id: "att", libelle: "Attestations employeur vérifiées (mentions SIEC)", ok: attestationsOk },
    { id: "lieu", libelle: "Lieux de stage recevables (cabinet, CAC ou service comptable et financier)", ok: lieuxOk },
    { id: "p1", libelle: `Partie 1 ≤ ${REGLES.pagesMaxP1} p. (${pag.p1} p.)`, ok: pag.p1 > 0 && pag.okP1 },
    { id: "p2", libelle: `Partie 2 ≤ ${REGLES.pagesMaxP2} p. (${pag.p2} p.)`, ok: pag.p2 > 0 && pag.okP2 },
    { id: "p3", libelle: `Partie 3 entre ${REGLES.pagesMinP3} et ${REGLES.pagesMaxP3} p. (${pag.p3} p.)`, ok: pag.p3 >= REGLES.pagesMinP3 && pag.p3 <= REGLES.pagesMaxP3 },
    { id: "tot", libelle: `Développement ≤ ${REGLES.pagesMaxTotal} p., introduction et conclusion comprises (choix de l'établissement), hors annexes (${pag.total} p.)`, ok: pag.total > 0 && pag.okTotal },
    { id: "ia", libelle: "Annexe n° 1 « Usage de l'IA » (modèle SIEC, signée) au début du rapport", ok: e.rapport.annexeCharteIA },
    { id: "ano", libelle: "Anonymisation de l'établissement de formation", ok: e.rapport.anonymisation },
    { id: "pb", libelle: "Problématique reliée à une UE, plan de la Partie 3 validé par l'équipe", ok: sujetValide(e) },
    { id: "def", libelle: "Version définitive déposée", ok: derniere?.label === "Définitive" },
  ];
  return { points, pret: points.every((p) => p.ok), score: points.filter((p) => p.ok).length };
}

// --------------------------------------------------------------------------------------
// Conventions de stage — circuit de signature : étudiant → tuteur entreprise → établissement
// --------------------------------------------------------------------------------------

export const ORDRE_SIGNATURE: RoleSignataire[] = ["etudiant", "tuteur", "etablissement"];
export const LIBELLE_SIGNATAIRE: Record<RoleSignataire, string> = { etudiant: "Étudiant(e)", tuteur: "Organisme d'accueil (tuteur)", etablissement: "Établissement de formation" };

export type EtatConvention = "Non créée" | "Attente étudiant" | "Attente tuteur" | "Attente établissement" | "Signée";

export function prochainSignataire(st: Stage): RoleSignataire | null {
  if (!st.conventionDoc || st.conventionManuelle) return null; // signée à la main : circuit électronique clos
  return ORDRE_SIGNATURE.find((r) => !st.conventionDoc?.signatures[r]) ?? null;
}

export function etatConvention(st: Stage): EtatConvention {
  if (st.conventionManuelle) return "Signée"; // signature manuscrite validée : même valeur qu'une signature électronique
  if (!st.conventionDoc) return "Non créée";
  const r = prochainSignataire(st);
  return r === null ? "Signée" : r === "etudiant" ? "Attente étudiant" : r === "tuteur" ? "Attente tuteur" : "Attente établissement";
}

// --------------------------------------------------------------------------------------
// Alternance : contrat d'apprentissage ou de professionnalisation à la place du stage
// --------------------------------------------------------------------------------------
export const estContrat = (st: Stage) => !!st.contrat;
/**
 * Profil de l'élève : parcours scolaire (stages) OU alternant (contrat), jamais les deux.
 * Fixé sur la fiche élève ; pour les fiches antérieures sans profil, déduit d'un contrat déjà enregistré.
 */
export function profilAlternance(s: AppState, etudiantId: string): TypeContrat | undefined {
  const e = s.etudiants.find((x) => x.id === etudiantId);
  if (e?.alternance) return e.alternance;
  return s.stages.find((st) => st.etudiantId === etudiantId && st.contrat)?.contrat?.type;
}
/** Candidatures de l'élève : saisies dans SupStage + celles « faites et validées » hors SupStage par l'équipe */
export const nbCandidatures = (s: Pick<AppState, "candidatures">, e: Pick<Etudiant, "id" | "candidaturesFaitEtValide">): number =>
  s.candidatures.filter((c) => c.etudiantId === e.id).length + (e.candidaturesFaitEtValide?.nombre ?? 0);
export const estAlternant = (s: AppState, etudiantId: string) => !!profilAlternance(s, etudiantId);
export const LIBELLES_PROFIL: { value: "" | TypeContrat; label: string }[] = [
  { value: "", label: "Parcours scolaire (stages)" },
  { value: "Apprentissage", label: "Alternant : contrat d'apprentissage" },
  { value: "Contrat de professionnalisation", label: "Alternant : contrat de professionnalisation" },
];
export const libelleProfil = (t?: TypeContrat) => LIBELLES_PROFIL.find((x) => x.value === (t ?? ""))!.label;
/** Périodes en entreprise incompatibles avec le profil visé (stages pour un alternant, contrat pour un élève en parcours scolaire) */
export const conflitsProfil = (s: AppState, etudiantId: string, cible?: TypeContrat) =>
  s.stages.filter((st) => st.etudiantId === etudiantId && (cible ? !st.contrat : !!st.contrat));
/** Lecture d'une colonne d'import (ou d'un libellé de classe) : apprentissage, contrat pro, ou rien */
export function profilDepuisTexte(t?: string): TypeContrat | undefined {
  const n = (t ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (!n.trim() || /\b(non|scolaire|initial|initiale|stage|stagiaire)\b/.test(n)) return undefined;
  if (/profession|contrat pro|\bpro\b|\bcp\b/.test(n)) return "Contrat de professionnalisation";
  if (/apprenti|apprentissage|alternan|\balt\b|\bapp\b|\boui\b|\bca\b/.test(n)) return "Apprentissage";
  return undefined;
}
/** Contrat d'alternance de l'élève : celui en cours, sinon le plus récent */
export function contratDe(s: AppState, etudiantId: string): Stage | undefined {
  const c = stagesDe(s, etudiantId).filter((st) => st.contrat);
  return c.find((st) => st.dateDebut <= today() && st.dateFin >= today()) ?? c[c.length - 1];
}
/** « Stage DCG 1 », « Apprentissage », « Contrat de professionnalisation » */
export const libelleStage = (st: Stage) => st.contrat ? st.contrat.type : `Stage ${st.niveau.replace("DCG", "DCG ")}`;
/** Document qui encadre la période en entreprise : convention (stage) ou contrat (alternance) */
export const libelleDocument = (st: Stage) => st.contrat ? (st.contrat.type === "Apprentissage" ? "contrat d'apprentissage" : "contrat de professionnalisation") : "convention";
export const libelleTuteur = (st: Stage) => st.contrat ? (st.contrat.type === "Apprentissage" ? "Maître d'apprentissage" : "Tuteur (contrat de professionnalisation)") : "Tuteur entreprise";

/** Semaines calendaires de contrat (date à date) */
export const semainesContrat = (debut: string, fin: string) =>
  Math.max(0, Math.round((new Date(fin + "T12:00:00").getTime() - new Date(debut + "T12:00:00").getTime()) / (7 * 86400000)));
/** Semaines passées en entreprise, au prorata du rythme (jours en entreprise sur 5) */
export const semainesEntreprise = (debut: string, fin: string, joursEntreprise = 3) =>
  Math.max(1, Math.min(52, Math.round(semainesContrat(debut, fin) * Math.min(5, Math.max(1, joursEntreprise)) / 5)));
/** Semaines en entreprise déjà écoulées (contrat en cours) */
export function semainesEcoulees(st: Stage): number {
  if (st.dateDebut > today()) return 0;
  const fin = st.dateFin < today() ? st.dateFin : today();
  const total = semainesContrat(st.dateDebut, st.dateFin);
  return total ? Math.min(st.semaines, Math.floor(st.semaines * semainesContrat(st.dateDebut, fin) / total)) : 0;
}

// HYPOTHÈSE H20 : premier entretien dans les 2 mois du contrat, puis au moins un entretien par trimestre (réglables)
export const ALTERNANCE_DEFAUT = { premierEntretienJours: 60, intervalleEntretiensJours: 90 };
export const OBJETS_ENTRETIEN_DEFAUT: string[] = ["Entretien de démarrage", "Point d'étape", "Bilan de fin d'année"];
/** Objets des entretiens de suivi des alternants (mutable : voir synchroniserRegles) */
export const OBJETS_ENTRETIEN: string[] = [...OBJETS_ENTRETIEN_DEFAUT];

/**
 * Compétences de communication professionnelle (UE 13) observables en stage (audit P5) : le tuteur les situe
 * sur des niveaux décrits, l'élève s'y positionne en fin d'année (P9). Liste réglable par l'établissement.
 */
export interface CompetenceUE13 { key: string; libelle: string; observable: string }
export const COMPETENCES_UE13_DEFAUT: CompetenceUE13[] = [
  { key: "oral", libelle: "S'exprimer à l'oral", observable: "Échanger avec un client, un fournisseur ou un collègue : clarté, registre adapté, écoute." },
  { key: "ecrit", libelle: "Rédiger un écrit professionnel", observable: "Courriel, note ou compte rendu : objet clair, structure, orthographe, ton adapté au destinataire." },
  { key: "information", libelle: "Rechercher une information fiable", observable: "Trouver l'information utile (logiciel, dossier, interlocuteur, source externe), vérifier sa fiabilité et la restituer." },
  { key: "equipe", libelle: "S'intégrer et coopérer", observable: "Trouver sa place dans l'équipe, demander de l'aide à bon escient, rendre compte de son travail." },
  { key: "confidentialite", libelle: "Respecter la confidentialité", observable: "Secret professionnel, discrétion sur les données des clients et de l'organisation." },
];
export const COMPETENCES_UE13: CompetenceUE13[] = COMPETENCES_UE13_DEFAUT.map((x) => ({ ...x }));
/** Niveaux décrits (0 = non observé pendant le stage) */
export const NIVEAUX_UE13: { valeur: number; libelle: string; detail: string }[] = [
  { valeur: 1, libelle: "À travailler", detail: "Ne le fait pas encore seul(e), ou avec des erreurs importantes." },
  { valeur: 2, libelle: "En progrès", detail: "Le fait avec de l'aide ou des reprises." },
  { valeur: 3, libelle: "Acquis", detail: "Le fait seul(e), de façon fiable, dans les situations courantes." },
  { valeur: 4, libelle: "Maîtrisé", detail: "Le fait seul(e) aussi dans des situations nouvelles ou délicates." },
  { valeur: 0, libelle: "Non observé", detail: "La situation ne s'est pas présentée pendant le stage." },
];
export const libelleNiveauUE13 = (v?: number) => NIVEAUX_UE13.find((n) => n.valeur === v)?.libelle ?? "—";
/** Évaluation UE 13 complète : un niveau (ou « non observé ») pour chaque compétence */
export const ue13Complet = (n?: Record<string, number>) => COMPETENCES_UE13.every((c) => typeof n?.[c.key] === "number");
/** Regard du tuteur (évaluation UE 13) : celui du stage de l'année demandée, sinon le plus récent */
export function regardTuteurUE13(s: Pick<AppState, "stages">, etudiantId: string, niveau?: Promo) {
  const l = s.stages.filter((st) => st.etudiantId === etudiantId && st.evaluation?.ue13)
    .sort((a, b) => (a.evaluation!.date).localeCompare(b.evaluation!.date));
  return niveau ? l.filter((st) => st.niveau === niveau).slice(-1)[0] : l.slice(-1)[0];
}

/**
 * Auto-positionnement (audit P9) : l'après-stage DCG 1 se fait en DCG 2, l'après-stage DCG 2 en DCG 3.
 * DCG 1 : rien (le stage est en fin d'année) ; DCG 2 : sur le stage de DCG 1, puis sur celui de DCG 2 une fois terminé ;
 * DCG 3 : sur le stage de DCG 2, puis bilan avant la soutenance.
 */
export const LIBELLE_AUTO_POSITIONNEMENT: Record<Promo, string> = { DCG1: "Après le stage de DCG 1", DCG2: "Après le stage de DCG 2", DCG3: "Bilan avant la soutenance" };
export function periodeAutoPositionnement(s: Pick<AppState, "stages">, e: Pick<Etudiant, "id" | "promo" | "autoPositionnement">): Promo | null {
  const fait = (p: Promo) => !!e.autoPositionnement?.[p];
  const stage2Fini = s.stages.some((st) => st.etudiantId === e.id && st.niveau === "DCG2" && stageTermine(st));
  if (e.promo === "DCG1") return null;
  if (e.promo === "DCG2") return stage2Fini && fait("DCG1") ? "DCG2" : "DCG1";
  return fait("DCG2") ? "DCG3" : "DCG2";
}

/** Prochain entretien attendu pour un contrat (null : contrat terminé ou pas encore commencé) */
export function prochainEntretien(s: AppState, st: Stage): { date: string; jours: number; retard: boolean } | null {
  if (!st.contrat || st.dateFin < today()) return null;
  const p = parametresDe(s).alternance ?? ALTERNANCE_DEFAUT;
  const faits = (st.entretiens ?? []).map((x) => x.date).sort();
  const dernier = faits[faits.length - 1];
  const base = dernier ?? st.dateDebut;
  const d = new Date(base + "T12:00:00");
  d.setDate(d.getDate() + (dernier ? p.intervalleEntretiensJours : p.premierEntretienJours));
  let date = d.toISOString().slice(0, 10);
  if (date > st.dateFin) date = st.dateFin;
  const jours = joursAvant(date);
  return { date, jours, retard: jours < 0 };
}

export const joursAvantDebut = (st: Stage) => Math.round((new Date(st.dateDebut + "T12:00:00").getTime() - new Date(today() + "T12:00:00").getTime()) / 86400000);

// HYPOTHÈSE : alerte « à surveiller » 15 jours avant le début du stage (réglable)
export const DELAI_ALERTE_CONVENTION = 15;

// --------------------------------------------------------------------------------------
// Paramètres de calendrier (réglables dans « Calendrier & échéances »)
// --------------------------------------------------------------------------------------
export const PARAMETRES_DEFAUT: Parametres = {
  delaiAlerteConvention: DELAI_ALERTE_CONVENTION,
  delaiRappelEcheance: 14,
  periodesStage: { DCG1: { debut: "2027-06-07", fin: "2027-06-25" }, DCG2: { debut: "2027-06-07", fin: "2027-07-09" } },
  soutenances: { dateDebut: "2026-11-24", dateFin: "2026-12-10", heureDebut: "09:00", heureFin: "17:00", salle: "B204", dureeExposeMin: REGLES.dureeExposeMin, dureeEntretienMin: REGLES.dureeEntretienMin, dureeSituationExposeMin: REGLES.dureeSituationExposeMin, dureeSituationQuestionsMin: REGLES.dureeSituationQuestionsMin, pauseMin: 0 },
  visites: { maxParEnseignant: 0, consignes: [] },
  alternance: { premierEntretienJours: 60, intervalleEntretiensJours: 90 },
};

/**
 * Consignes par défaut du professeur visiteur (HYPOTHÈSE H15 : trame de l'application, à adapter
 * par chaque établissement dans la page « Visites de stage »).
 */
export const CONSIGNES_VISITE_DEFAUT: { titre: string; texte: string }[] = [
  { titre: "Préparer la visite", texte: "Relire la convention (missions, horaires, durée, tuteur), la fiche signalétique et le dossier de l'étudiant : en DCG 1, la trame de la fiche d'observation ; en DCG 2, les pistes de problématique." },
  { titre: "Prendre rendez-vous", texte: "Contacter le tuteur entreprise au moins 10 jours avant, de préférence à mi-parcours du stage, et prévenir l'étudiant de la date retenue. Enregistrer la date dans l'application." },
  { titre: "Présenter l'objet de la visite", texte: "Se présenter comme représentant de l'établissement : la visite est un suivi pédagogique, pas un contrôle de l'entreprise. Remercier l'organisation d'accueil." },
  { titre: "Entretien avec le tuteur", texte: "Faire le point sur l'intégration, les missions réellement confiées au regard de la convention, l'autonomie, l'assiduité, la posture et la communication professionnelle de l'étudiant." },
  { titre: "Entretien avec l'étudiant seul", texte: "Recueillir son ressenti et ses difficultés. DCG 1 : vérifier qu'il a repéré une situation de communication à analyser dans sa fiche d'observation. DCG 2 : vérifier l'accès aux informations nécessaires au rapport et les règles de confidentialité." },
  { titre: "Points de conformité", texte: "Vérifier que la convention est signée par toutes les parties, que les horaires et la durée sont respectés, que la gratification est versée si le stage dépasse deux mois, et que les tâches sont en lien avec la formation." },
  { titre: "Confidentialité", texte: "Ne pas emporter ni photographier de document interne de l'entreprise. Les informations recueillies servent uniquement au suivi de l'étudiant." },
  { titre: "En cas de difficulté", texte: "Missions non conformes, absence d'encadrement, comportement inapproprié ou mise en danger : prévenir la coordination UE 13 le jour même et cocher « Alerte » dans le compte rendu. Ne rien signer sur place." },
  { titre: "Après la visite", texte: "Rédiger le compte rendu dans l'application sous 48 heures. Il rejoint le dossier pluriannuel de l'étudiant et sert à l'équipe pour l'évaluation et l'accompagnement." },
];
export function parametresDe(s: AppState): Parametres {
  const p = s.parametres;
  if (!p) return PARAMETRES_DEFAUT;
  return {
    ...PARAMETRES_DEFAUT, ...p,
    periodesStage: { ...PARAMETRES_DEFAUT.periodesStage, ...p.periodesStage },
    soutenances: soutenancesAJour({ ...PARAMETRES_DEFAUT.soutenances, ...p.soutenances }, p.soutenances),
    visites: { ...PARAMETRES_DEFAUT.visites, ...p.visites },
    alternance: { ...ALTERNANCE_DEFAUT, ...p.alternance },
  };
}
/** Réponse de l'inspection (M. Labbouz, 17/12/2026) : le thème de la Partie 3 ne peut pas porter sur l'UE 13 */
export const CONSIGNE_THEME_UE13 =
  "Le thème ne peut pas porter sur l'UE 13. Réponse de l'inspection (décembre 2026) : « a priori, la partie 3 ne peut pas porter sur des situations de communication réalisées en cours d'UE 13 (contexte non professionnel) ».";

/** Le texte ou l'UE de rattachement renvoie à l'UE 13 (aide à la relecture, pas une validation) */
export const renvoieAUE13 = (ue?: string, ...textes: (string | undefined)[]) =>
  ue === "UE 13" || textes.some((t) => /\bUE\s?13\b/i.test(t ?? ""));

/** Une piste encore en jeu (pas « À revoir ») ou la fiche « Thème et problématique » renvoie à l'UE 13 */
export function sujetSurUE13(e: Etudiant) {
  const f = e.ficheProblematique;
  return e.rapport.problematiques.some((p) => p.statut !== "À revoir" && renvoieAUE13(p.ue, p.intitule))
    || (!!f && (renvoieAUE13(f.uePrincipale, f.theme, f.constat, f.question) || f.ueSecondaire === "UE 13"));
}

/** UE proposées pour la problématique de la Partie 3 : UE techniques seulement (l'UE 13 est exclue, consigne de l'inspection) */
export const uesProblematique = (_s?: AppState) => UES.filter((u) => u.technique);
/** Réglages enregistrés avant le découpage en deux exercices : l'ancien défaut (15 + 45 min) devient 15 + 30 min,
 *  pour laisser les 15 min de l'exercice 2 ; un découpage choisi par l'établissement est gardé tel quel. */
function soutenancesAJour(fus: Parametres["soutenances"], brut?: Partial<Parametres["soutenances"]>): Parametres["soutenances"] {
  if (brut && brut.dureeSituationExposeMin === undefined && brut.dureeExposeMin === 15 && brut.dureeEntretienMin === 45) return { ...fus, dureeEntretienMin: 30 };
  return fus;
}
/** Durée de l'oral, exercice 1 (sujet) + exercice 2 (situation de communication) */
export const dureeOral = (p: Parametres) =>
  p.soutenances.dureeExposeMin + p.soutenances.dureeEntretienMin + p.soutenances.dureeSituationExposeMin + p.soutenances.dureeSituationQuestionsMin;
export const dureeCreneau = (p: Parametres) => dureeOral(p) + p.soutenances.pauseMin;

/** Décale une date ISO (AAAA-MM-JJ) d'un nombre d'années, en gardant le 28/02 pour un 29/02 */
export function decalerAnnee(iso: string, n = 1): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const [a, m, j] = iso.split("-").map(Number);
  const jour = m === 2 && j === 29 ? 28 : j;
  return `${a + n}-${String(m).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;
}
export const anneeSuivanteLibelle = (a: string) => a.replace(/(\d{4})\s*[-–\/]\s*(\d{4})/, (_, x, y) => `${+x + 1}-${+y + 1}`);

export const joursAvant = (iso: string) => Math.round((new Date(iso + "T12:00:00").getTime() - new Date(today() + "T12:00:00").getTime()) / 86400000);

export interface EcheanceCalendrier { guideId: GuideId; id: string; libelle: string; date: string; jours: number }
/** Toutes les échéances des guides, triées par date */
export function echeances(s: AppState, guides?: GuideId[]): EcheanceCalendrier[] {
  return s.guides.filter((g) => !guides || guides.includes(g.id))
    .flatMap((g) => g.dates.map((d) => ({ guideId: g.id, id: d.id, libelle: d.libelle, date: d.date, jours: d.date ? joursAvant(d.date) : 9999 })))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// --------------------------------------------------------------------------------------
// Alertes bloquantes
// --------------------------------------------------------------------------------------

export type Gravite = "bloquant" | "attention";
export interface Alerte {
  id: string;
  etudiantId: string;
  type: "convention" | "attestation" | "entretien" | "candidatures" | "fiche" | "pagination" | "charteIA" | "semaines" | "anonymisation" | "lieu" | "gratification" | "problematique";
  gravite: Gravite;
  message: string;
}

export function calculerAlertes(s: AppState): Alerte[] {
  const alertes: Alerte[] = [];
  for (const e of s.etudiants) {
    const nom = `${e.prenom} ${e.nom}`;
    for (const st of stagesDe(s, e.id)) {
      const etat = etatConvention(st);
      const j = joursAvantDebut(st);
      const lieu = etatLieu(st);
      if (lieu === "Non recevable") alertes.push({ id: `lieu-${st.id}`, etudiantId: e.id, type: "lieu", gravite: "bloquant", message: `${nom} : ${st.entreprise} n'est pas un lieu recevable pour l'UE 13 (${st.service || st.typeOrganisme}) : ces semaines ne comptent pas` });
      else if (lieu === "À préciser" && !stageTermine(st)) alertes.push({ id: `lieu-${st.id}`, etudiantId: e.id, type: "lieu", gravite: "attention", message: `${nom} : type d'organisme ou service d'accueil à préciser pour ${st.entreprise}` });
      if (attestationAVerifier(st)) alertes.push({ id: `attv-${st.id}`, etudiantId: e.id, type: "attestation", gravite: "attention", message: `${nom} : fin de stage confirmée par le tuteur (${st.entreprise}) ; attestation officielle à vérifier par l'équipe` });
      if (st.contrat) {
        const doc = libelleDocument(st);
        if (etat !== "Signée" && !stageTermine(st)) {
          if (j <= 0) alertes.push({ id: `conv-${st.id}`, etudiantId: e.id, type: "convention", gravite: "bloquant", message: `${nom} : ${doc} chez ${st.entreprise} commencé sans contrat signé validé par l'équipe` });
          else if (j <= parametresDe(s).delaiAlerteConvention) alertes.push({ id: `conv-${st.id}`, etudiantId: e.id, type: "convention", gravite: "attention", message: `${nom} : ${doc} non validé à J-${j} du début chez ${st.entreprise}` });
        }
        const pe = prochainEntretien(s, st);
        if (pe?.retard && j <= 0 && moduleActif(s, "alternance")) alertes.push({ id: `ent-${st.id}`, etudiantId: e.id, type: "entretien", gravite: "attention", message: `${nom} : entretien de suivi d'alternance en retard (attendu le ${formatDate(pe.date)}, ${st.entreprise})` });
        if (stageTermine(st) && st.attestation.statut === "Manquante") {
          alertes.push({ id: `att-${st.id}`, etudiantId: e.id, type: "attestation", gravite: "bloquant", message: `${nom} : attestation employeur de fin de contrat manquante (${st.entreprise}, terminé le ${formatDate(st.dateFin)})` });
        }
        continue;
      }
      if (etat !== "Signée" && !stageTermine(st)) {
        if (j <= 0) alertes.push({ id: `conv-${st.id}`, etudiantId: e.id, type: "convention", gravite: "bloquant", message: `${nom} : stage ${st.niveau} chez ${st.entreprise} commencé sans convention entièrement signée (${etat.toLowerCase()})` });
        else if (j <= parametresDe(s).delaiAlerteConvention) alertes.push({ id: `conv-${st.id}`, etudiantId: e.id, type: "convention", gravite: "attention", message: `${nom} : convention non signée à J-${j} du stage chez ${st.entreprise} (${etat.toLowerCase()})` });
      }
      if (stageTermine(st) && st.attestation.statut === "Manquante") {
        alertes.push({ id: `att-${st.id}`, etudiantId: e.id, type: "attestation", gravite: "bloquant", message: `${nom} : attestation employeur manquante (stage ${st.niveau} – ${st.entreprise}, terminé le ${formatDate(st.dateFin)})` });
      }
      if (st.conventionDoc && !stageTermine(st) && controleGratification(s, st, st.conventionDoc.gratificationHoraire)) {
        alertes.push({ id: `grat-${st.id}`, etudiantId: e.id, type: "gratification", gravite: "bloquant", message: `${nom} : stage de plus de 2 mois chez ${st.entreprise} sans gratification au minimum légal (${REGLES.gratificationHoraireMin.toFixed(2).replace(".", ",")} €/h)` });
      }
    }
    if (estAlternant(s, e.id) && !stagesDe(s, e.id).some((st) => st.contrat)) {
      alertes.push({ id: `contrat-${e.id}`, etudiantId: e.id, type: "convention", gravite: "attention", message: `${nom} : alternant sans contrat enregistré (page Alternants)` });
    }
    if (e.promo === "DCG1" && !estAlternant(s, e.id)) {
      const n = nbCandidatures(s, e);
      const aStage = stagesDe(s, e.id).some((st) => st.niveau === "DCG1" || !!st.contrat);
      if (n < REGLES.candidaturesMinDCG1 && !aStage) {
        alertes.push({ id: `cand-${e.id}`, etudiantId: e.id, type: "candidatures", gravite: "attention", message: `${nom} : seulement ${n} candidature(s) enregistrée(s) (minimum ${REGLES.candidaturesMinDCG1})` });
      }
      // La fiche d'observation du stage DCG 1 se finit et se dépose à la rentrée de DCG 2 : pas d'alerte en DCG 1
    }
    if (e.promo === "DCG2" && ficheRequise(e) && e.ficheObservation.statut !== "Validé") {
      const lim = echeanceFicheObservation(s);
      const depose = e.ficheObservation.statut === "Déposé";
      const retard = !!lim && today() > lim.date && !depose;
      alertes.push({ id: `fiche-${e.id}`, etudiantId: e.id, type: "fiche", gravite: retard ? "bloquant" : "attention",
        message: depose ? `${nom} : fiche d'observation du stage DCG 1 déposée, à valider (base de la Partie 2)`
          : `${nom} : fiche d'observation du stage DCG 1 à déposer${lim ? ` avant le ${formatDate(lim.date)}` : " à la rentrée de DCG 2"}${retard ? " (en retard)" : ""}` });
    }
    if (e.promo === "DCG3" && ficheRequise(e) && e.ficheObservation.statut !== "Validé") {
      alertes.push({ id: `fiche-${e.id}`, etudiantId: e.id, type: "fiche", gravite: "bloquant", message: `${nom} : fiche d'observation du stage DCG 1 manquante ou non validée (passerelle Partie 2)` });
    }
    if (e.promo === "DCG2" || e.promo === "DCG3") {
      const pag = pagination(e);
      const depass: string[] = [];
      if (!pag.okP1) depass.push(`P1 ${pag.p1}/${REGLES.pagesMaxP1} p.`);
      if (!pag.okP2) depass.push(`P2 ${pag.p2}/${REGLES.pagesMaxP2} p.`);
      if (pag.p3 > REGLES.pagesMaxP3) depass.push(`P3 ${pag.p3}/${REGLES.pagesMaxP3} p.`);
      if (e.promo === "DCG3" && e.rapport.versions.length > 0 && pag.p3 < REGLES.pagesMinP3) depass.push(`P3 sous le plancher (${pag.p3}/${REGLES.pagesMinP3} p.)`);
      if (!pag.okTotal) depass.push(`Total ${pag.total}/${REGLES.pagesMaxTotal} p.`);
      if (depass.length) alertes.push({ id: `pag-${e.id}`, etudiantId: e.id, type: "pagination", gravite: "bloquant", message: `${nom} : non-conformité de pagination (${depass.join(", ")})` });
    }
    if (sujetSurUE13(e))
      alertes.push({ id: `ue13-${e.id}`, etudiantId: e.id, type: "problematique", gravite: "attention", message: `${nom} : piste ou thème de la Partie 3 rattaché à l'UE 13, à faire revoir (le thème ne peut pas porter sur l'UE 13, réponse de l'inspection)` });
    if (e.ficheProblematique?.statutPlan === "Déposé")
      alertes.push({ id: `plan-${e.id}`, etudiantId: e.id, type: "problematique", gravite: "attention", message: `${nom} : plan de la Partie 3 déposé le ${formatDate(e.ficheProblematique.deposeLe)}, à valider` });
    if (e.promo === "DCG3") {
      if (e.rapport.versions.length > 0 && !e.rapport.annexeCharteIA) {
        alertes.push({ id: `ia-${e.id}`, etudiantId: e.id, type: "charteIA", gravite: "bloquant", message: `${nom} : annexe n° 1 « Usage de l'IA » (modèle SIEC) absente du début du rapport` });
      }
      if (e.rapport.versions.length > 0 && !e.rapport.anonymisation) {
        alertes.push({ id: `ano-${e.id}`, etudiantId: e.id, type: "anonymisation", gravite: "attention", message: `${nom} : anonymisation de l'établissement de formation non confirmée` });
      }
      const sem = semainesValidees(s, e);
      if (sem < REGLES.semainesMinimum) {
        alertes.push({ id: `sem-${e.id}`, etudiantId: e.id, type: "semaines", gravite: "bloquant", message: `${nom} : ${sem}/${REGLES.semainesMinimum} semaines validées avant clôture des inscriptions (${formatDate(s.dateClotureInscriptionsDCG3)})` });
      }
    }
  }
  return alertes.sort((a, b) => (a.gravite === b.gravite ? 0 : a.gravite === "bloquant" ? -1 : 1));
}

// --------------------------------------------------------------------------------------
// Tutorats & jurys
// --------------------------------------------------------------------------------------

export const chargeTutorat = (s: AppState, enseignantId: string) =>
  s.etudiants.filter((e) => e.tuteurPedagogiqueId === enseignantId).length;

export const estEnseignantUE13 = (t: Enseignant) => t.specialites.includes("UE 13");

/** Attribution automatique équitable : UE de la problématique × spécialité × charge disponible. */
export function attributionAutomatique(s: AppState): { etudiantId: string; enseignantId: string; raison: string }[] {
  const charges = new Map(s.enseignants.map((t) => [t.id, chargeTutorat(s, t.id)]));
  const result: { etudiantId: string; enseignantId: string; raison: string }[] = [];
  const aAttribuer = s.etudiants
    .filter((e) => (e.promo === "DCG2" || e.promo === "DCG3") && !e.tuteurPedagogiqueId)
    .sort((a, b) => (a.promo === b.promo ? 0 : a.promo === "DCG3" ? -1 : 1));
  for (const e of aAttribuer) {
    const pb = problematiqueRetenue(e) ?? e.rapport.problematiques[0];
    const ue = pb?.ue;
    const ratio = (t: Enseignant) => (charges.get(t.id) ?? 0) / Math.max(1, t.capaciteTutorat);
    const dispo = s.enseignants.filter((t) => (charges.get(t.id) ?? 0) < t.capaciteTutorat);
    const specialistes = ue ? dispo.filter((t) => t.specialites.includes(ue)) : [];
    const pool = specialistes.length ? specialistes : dispo;
    if (!pool.length) continue;
    const choisi = [...pool].sort((a, b) => ratio(a) - ratio(b) || a.nom.localeCompare(b.nom))[0];
    charges.set(choisi.id, (charges.get(choisi.id) ?? 0) + 1);
    result.push({
      etudiantId: e.id,
      enseignantId: choisi.id,
      raison: specialistes.length ? `Spécialiste ${ue} – charge la plus faible` : ue ? `Aucun spécialiste ${ue} disponible – charge la plus faible` : "Pas de problématique – charge la plus faible",
    });
  }
  return result;
}

export function controleJury(s: AppState, sout: Pick<Soutenance, "etudiantId" | "juryUE13Id" | "juryTechniqueId">): string[] {
  const erreurs: string[] = [];
  const e = s.etudiants.find((x) => x.id === sout.etudiantId);
  const j1 = s.enseignants.find((t) => t.id === sout.juryUE13Id);
  const j2 = s.enseignants.find((t) => t.id === sout.juryTechniqueId);
  if (!j1 || !j2) return ["Le jury doit comporter deux membres."];
  if (j1.id === j2.id) erreurs.push("Les deux membres du jury doivent être différents.");
  if (!estEnseignantUE13(j1)) erreurs.push(`${j1.prenom} ${j1.nom} n'enseigne pas l'UE 13.`);
  if (j2.fonction !== "Enseignant technique" && !j2.specialites.some((u) => u !== "UE 13")) erreurs.push(`${j2.prenom} ${j2.nom} n'est pas enseignant d'une UE technique.`);
  if (e?.tuteurPedagogiqueId && (e.tuteurPedagogiqueId === j1.id || e.tuteurPedagogiqueId === j2.id)) erreurs.push("Un membre du jury est le tuteur pédagogique de l'étudiant (auto-évaluation interdite).");
  return erreurs;
}

export function proposerJury(s: AppState, etudiantId: string, chargeJury: Map<string, number>) {
  const e = s.etudiants.find((x) => x.id === etudiantId);
  const exclu = e?.tuteurPedagogiqueId;
  const ue = e ? problematiqueRetenue(e)?.ue : undefined;
  const c = (id: string) => chargeJury.get(id) ?? 0;
  const ue13 = s.enseignants.filter((t) => estEnseignantUE13(t) && t.id !== exclu).sort((a, b) => c(a.id) - c(b.id));
  // tri : spécialistes de l'UE de la problématique d'abord, puis charge de jury
  const tech = s.enseignants.filter((t) => t.fonction === "Enseignant technique" && t.id !== exclu);
  tech.sort((a, b) => {
    const sa = ue && a.specialites.includes(ue) ? 0 : 1;
    const sb = ue && b.specialites.includes(ue) ? 0 : 1;
    return sa - sb || c(a.id) - c(b.id);
  });
  return { juryUE13Id: ue13[0]?.id ?? "", juryTechniqueId: tech[0]?.id ?? "" };
}

export const noteSoutenance = (sout: Soutenance) =>
  sout.grille ? Object.values(sout.grille.criteres).reduce((a, b) => a + b, 0) : null;

/** Critères avec lesquels une grille a été saisie : la grille en vigueur, sinon l'ancienne grille Exposé / Entretien
 *  (soutenances notées avant le 9 décembre 2026), sinon des critères reconstitués à partir des clés enregistrées. */
export function criteresDeGrille(g?: GrilleSoutenance): CritereSoutenance[] {
  const cles = g ? Object.keys(g.criteres) : [];
  if (!cles.length || cles.every((k) => CRITERES_SOUTENANCE.some((c) => c.key === k))) return CRITERES_SOUTENANCE;
  if (cles.every((k) => CRITERES_SOUTENANCE_V1.some((c) => c.key === k))) return CRITERES_SOUTENANCE_V1;
  return cles.map((k) => CRITERES_SOUTENANCE.find((c) => c.key === k) ?? CRITERES_SOUTENANCE_V1.find((c) => c.key === k) ?? { key: k, libelle: k, bloc: "Grille précédente", max: 0 });
}
/** Points obtenus et maximum par bloc (exercice) d'une grille saisie */
export function sousTotauxGrille(g: GrilleSoutenance) {
  const crit = criteresDeGrille(g);
  return Array.from(new Set(crit.map((c) => c.bloc))).map((bloc) => {
    const cs = crit.filter((c) => c.bloc === bloc);
    return { bloc, note: cs.reduce((n, c) => n + (g.criteres[c.key] ?? 0), 0), max: cs.reduce((n, c) => n + c.max, 0) };
  });
}

// --------------------------------------------------------------------------------------
// Utilitaires
// --------------------------------------------------------------------------------------

export function formatDate(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso.length === 10 ? iso + "T12:00:00" : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateHeure(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("fr-FR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export const promoLabel = (p: Promo) => p.replace("DCG", "DCG ");

export const uid = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;

/** Lit un fichier d'une archive ZIP (.docx, .odt) par son répertoire central ; undefined si absent. */
async function lireDansZip(buf: ArrayBuffer, nom: string): Promise<string | undefined> {
  const v = new DataView(buf); const u8 = new Uint8Array(buf);
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) return undefined;
  const nb = v.getUint16(eocd + 10, true); let pos = v.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  for (let k = 0; k < nb && pos + 46 <= buf.byteLength; k++) {
    if (v.getUint32(pos, true) !== 0x02014b50) return undefined;
    const methode = v.getUint16(pos + 10, true), taille = v.getUint32(pos + 20, true);
    const ln = v.getUint16(pos + 28, true), lx = v.getUint16(pos + 30, true), lc = v.getUint16(pos + 32, true);
    const local = v.getUint32(pos + 42, true);
    if (dec.decode(u8.subarray(pos + 46, pos + 46 + ln)) === nom) {
      const debut = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      const brut = u8.slice(debut, debut + taille);
      if (methode === 0) return dec.decode(brut);
      if (methode !== 8 || typeof DecompressionStream === "undefined") return undefined;
      const flux = new Blob([brut]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return await new Response(flux).text();
    }
    pos += 46 + ln + lx + lc;
  }
  return undefined;
}

/** Comptage des pages d'un rapport : PDF (objets /Type /Page), Word .docx (docProps/app.xml)
 *  ou OpenDocument .odt (meta.xml). Pour Word et ODT, c'est le nombre de pages enregistré par
 *  le traitement de texte au dernier enregistrement. */
export async function compterPagesPdf(file: File): Promise<number | undefined> {
  const n = file.name.toLowerCase();
  if (n.endsWith(".docx") || n.endsWith(".odt")) {
    try {
      const xml = await lireDansZip(await file.arrayBuffer(), n.endsWith(".docx") ? "docProps/app.xml" : "meta.xml");
      const m = xml && (n.endsWith(".docx") ? /<Pages>(\d+)<\/Pages>/.exec(xml) : /meta:page-count="(\d+)"/.exec(xml));
      return m ? Number(m[1]) || undefined : undefined;
    } catch { return undefined; }
  }
  if (!n.endsWith(".pdf")) return undefined;
  const buf = await file.arrayBuffer();
  const txt = new TextDecoder("latin1").decode(new Uint8Array(buf));
  const m = txt.match(/\/Type\s*\/Page(?!s)/g);
  return m ? m.length : undefined;
}

// --------------------------------------------------------------------------------------
// Accès
// --------------------------------------------------------------------------------------
export const cleAcces = (type: "enseignant" | "etudiant" | "tuteur", id: string) => `${type}:${id}`;
export const accesDe = (s: AppState, type: "enseignant" | "etudiant" | "tuteur", id: string) => s.acces[cleAcces(type, id)] ?? { actif: true };


// ---------------------------------------------------------------------------
// Visites de stage
// ---------------------------------------------------------------------------
export const consignesVisite = (s: AppState) => {
  const c = parametresDe(s).visites.consignes;
  return c.length ? c : CONSIGNES_VISITE_DEFAUT;
};
const visiteActive = (st: Stage) => st.visite?.statut !== "Annulée";
/** Nombre de visites (non annulées) confiées à un enseignant */
export const chargeVisites = (s: AppState, enseignantId: string) =>
  s.stages.filter((st) => st.visite?.enseignantId === enseignantId && visiteActive(st)).length;
/** Stages qui donnent lieu à une visite : DCG 1 et DCG 2 hors alternance (suivi par entretiens), en cours ou à venir (ou déjà concernés par une visite) */
export const stagesAVisiter = (s: AppState) => s.stages.filter((st) => st.entreprise && !st.contrat && (st.niveau === "DCG1" || st.niveau === "DCG2") && (st.dateFin >= today() || !!st.visite?.enseignantId));

/**
 * Répartition équitable des visites sans enseignant.
 * Pour chaque stage (par date de début) : 1) le tuteur pédagogique de l'étudiant s'il en a un et qu'il lui reste
 * de la place ; 2) un enseignant qui visite déjà une entreprise de la même ville (déplacements regroupés), si sa
 * charge ne dépasse pas la moyenne + 1 ; 3) sinon l'enseignant qui a le moins de visites.
 */
export function repartitionVisites(s: AppState): { stageId: string; enseignantId: string; raison: string }[] {
  const max = parametresDe(s).visites.maxParEnseignant;
  const charge = new Map(s.enseignants.map((t) => [t.id, chargeVisites(s, t.id)]));
  const villes = new Map<string, Set<string>>(); // enseignant -> villes déjà visitées
  s.stages.forEach((st) => { const id = st.visite?.enseignantId; if (id && visiteActive(st)) { if (!villes.has(id)) villes.set(id, new Set()); villes.get(id)!.add(normVille(st.ville)); } });
  const libre = (id: string) => !max || (charge.get(id) ?? 0) < max;
  const res: { stageId: string; enseignantId: string; raison: string }[] = [];
  const aTraiter = stagesAVisiter(s).filter((st) => !st.visite?.enseignantId && st.visite?.statut !== "Annulée" && st.visite?.statut !== "Effectuée")
    .sort((a, b) => a.dateDebut.localeCompare(b.dateDebut));
  for (const st of aTraiter) {
    const e = s.etudiants.find((x) => x.id === st.etudiantId);
    const tp = e?.tuteurPedagogiqueId;
    const moyenne = s.enseignants.length ? [...charge.values()].reduce((a, b) => a + b, 0) / s.enseignants.length : 0;
    let choix: { id: string; raison: string } | undefined;
    if (tp && s.enseignants.some((t) => t.id === tp) && libre(tp)) choix = { id: tp, raison: "Tuteur pédagogique de l'étudiant" };
    if (!choix && st.ville) {
      const v = normVille(st.ville);
      const proches = s.enseignants.filter((t) => villes.get(t.id)?.has(v) && libre(t.id) && (charge.get(t.id) ?? 0) <= moyenne + 1)
        .sort((a, b) => (charge.get(a.id) ?? 0) - (charge.get(b.id) ?? 0));
      if (proches[0]) choix = { id: proches[0].id, raison: `Visite déjà prévue à ${st.ville} (déplacement regroupé)` };
    }
    if (!choix) {
      const dispo = s.enseignants.filter((t) => libre(t.id)).sort((a, b) => (charge.get(a.id) ?? 0) - (charge.get(b.id) ?? 0) || a.nom.localeCompare(b.nom));
      if (dispo[0]) choix = { id: dispo[0].id, raison: "Enseignant ayant le moins de visites" };
    }
    if (!choix) continue;
    res.push({ stageId: st.id, enseignantId: choix.id, raison: choix.raison });
    charge.set(choix.id, (charge.get(choix.id) ?? 0) + 1);
    if (!villes.has(choix.id)) villes.set(choix.id, new Set());
    if (st.ville) villes.get(choix.id)!.add(normVille(st.ville));
  }
  return res;
}
const normVille = (v: string) => v.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]+/g, " ").trim();

// --------------------------------------------------------------------------------------
// Dépôt du rapport : échéances des versions
// --------------------------------------------------------------------------------------
const MOTIF_VERSION: Record<VersionRapport["label"], RegExp> = {
  V1: /\bV1\b|partie\s*1\b/i,
  V2: /\bV2\b|partie\s*2\b/i,
  "Définitive": /d[ée]finitive/i,
};
/** Date limite d'une version, lue dans le calendrier du guide de la promotion de l'étudiant
 *  (libellés « Dépôt V1… », « Dépôt V2 », « Dépôt version définitive » ; en DCG 2 : « Dépôt Partie 1 / 2 »). */
export function echeanceVersion(s: AppState, e: Etudiant, label: VersionRapport["label"]): { date: string; libelle: string } | undefined {
  const g = s.guides.find((x) => x.id === e.promo);
  const d = g?.dates.find((x) => x.date && /d[ée]p[ôo]t/i.test(x.libelle) && MOTIF_VERSION[label].test(x.libelle));
  return d ? { date: d.date, libelle: d.libelle } : undefined;
}
/** Date limite de dépôt de la fiche d'observation du stage DCG 1, lue dans le guide DCG 2 (« Dépôt de la fiche d'observation… ») */
export function echeanceFicheObservation(s: AppState): { date: string; libelle: string } | undefined {
  const d = s.guides.find((x) => x.id === "DCG2")?.dates.find((x) => x.date && /d[ée]p[ôo]t/i.test(x.libelle) && /fiche d.observation/i.test(x.libelle));
  return d ? { date: d.date, libelle: d.libelle } : undefined;
}
/** Une version déposée après sa date limite */
export const versionEnRetard = (v: VersionRapport) => !!v.echeance && v.date > v.echeance;
/** Version à transmettre au jury : la dernière déposée au plus tard le jour de la soutenance */
export function versionPourSoutenance(e: Etudiant, date: string): VersionRapport | undefined {
  const avant = e.rapport.versions.filter((v) => v.date <= date);
  return (avant.length ? avant : e.rapport.versions).slice(-1)[0];
}

// --------------------------------------------------------------------------------------
// Échéances personnelles : une échéance déjà remplie par l'élève n'est plus « à venir »
// --------------------------------------------------------------------------------------

export type EtatEcheance = "à faire" | "fait" | "sans objet";
const depose = (st: StatutValidation | undefined) => !!st && st !== "Non déposé";

/** État d'une échéance du calendrier pour un élève donné : « fait » si la condition est déjà remplie,
 *  « sans objet » si elle ne le concerne pas (alternant, dispense), sinon « à faire ». */
export function etatEcheancePour(s: AppState, e: Etudiant, id: string): EtatEcheance {
  const alternant = estAlternant(s, e.id);
  const stages = stagesDe(s, e.id);
  const stagePromo = (n: NiveauStage) => stages.find((st) => st.niveau === n && !st.contrat);
  const versions = versionsAnnee(e).map((v) => v.label);
  const p3Valide = e.rapport.partie3?.statut === "Validé";
  switch (id) {
    case "d1-1": return depose(e.cv.statut) && depose(e.lm.statut) ? "fait" : "à faire";
    case "d1-2":
      if (alternant) return "sans objet";
      return nbCandidatures(s, e) >= REGLES.candidaturesMinDCG1 ? "fait" : "à faire";
    case "d1-3": {
      if (alternant) return "sans objet";
      const st = stagePromo("DCG1");
      return st && etatConvention(st) === "Signée" ? "fait" : "à faire";
    }
    case "d1-4": case "d2-1": return alternant ? "sans objet" : "à faire";
    case "d1-5": case "d2-5": {
      // alternant : l'attestation de l'employeur reste due (elle justifie les semaines), on ne la marque jamais « faite » ici
      const st = stagePromo(id === "d1-5" ? "DCG1" : "DCG2");
      return st && st.attestation.statut === "Validée équipe" ? "fait" : "à faire";
    }
    case "d2-0":
      if (!ficheRequise(e)) return "sans objet";
      return depose(e.ficheObservation.statut) ? "fait" : "à faire";
    case "d2-2": return etapeProblematique(e) !== "Pistes à proposer" && (e.rapport.problematiques.length >= 3 || etapeProblematique(e) !== "Pistes proposées") ? "fait" : "à faire";
    case "d2-3": return depose(e.rapport.partie1.statut) ? "fait" : "à faire";
    case "d2-4": return depose(e.rapport.partie2.statut) ? "fait" : "à faire";
    case "d3-0": return partie1DeuxiemeTemps(e) ? "fait" : "à faire";
    case "d3-p": return e.ficheProblematique?.statutPlan === "Validé" || p3Valide ? "fait" : "à faire";
    case "d3-1": return semainesValidees(s, e) >= REGLES.semainesMinimum ? "fait" : "à faire";
    case "d3-2": return versions.length || depose(e.rapport.partie3?.statut) ? "fait" : "à faire";
    case "d3-3": return versions.some((l) => l === "V2" || l === "Définitive") ? "fait" : "à faire";
    case "d3-5": return versions.includes("Définitive") ? "fait" : "à faire";
    default: return "à faire";
  }
}

/** Échéances propres à un alternant (contrat à remettre, prochain entretien de suivi), en plus du guide de sa promotion */
export function echeancesAlternant(s: AppState, e: Etudiant): EcheanceCalendrier[] {
  if (!estAlternant(s, e.id)) return [];
  const contrats = stagesDe(s, e.id).filter((st) => st.contrat);
  const guideId = e.promo as GuideId;
  if (!contrats.length) return [{ guideId, id: "alt-contrat", libelle: "Remettre mon contrat d'alternance signé à l'équipe pédagogique", date: today(), jours: 0 }];
  return contrats.flatMap((st) => {
    const p = prochainEntretien(s, st);
    return p ? [{ guideId, id: `alt-ent-${st.id}`, libelle: p.retard ? "Entretien de suivi en retard : à planifier avec mon enseignant et mon tuteur" : "Prochain entretien de suivi (enseignant, tuteur et moi)", date: p.date, jours: Math.max(0, p.jours) }] : [];
  });
}

/** Année (civile) de clôture des inscriptions en DCG 3 pour un élève, déduite de sa promotion :
 *  la date réglée vaut pour la promotion de DCG 3 de l'année en cours. */
export function dateClotureDe(s: AppState, e: Pick<Etudiant, "promo">): string {
  const d = s.dateClotureInscriptionsDCG3;
  if (!d) return d;
  const decalage = e.promo === "DCG1" ? 2 : e.promo === "DCG2" ? 1 : 0;
  return decalage ? `${Number(d.slice(0, 4)) + decalage}${d.slice(4)}` : d;
}

/** Partie 3 déjà déposée ou validée (ou rapport complet déposé en DCG 3) : l'étape « plan » est dépassée,
 *  même si la fiche « Thème et problématique » n'a pas servi (élève arrivé avant cette fiche). */
export const partie3Avancee = (e: Etudiant) =>
  e.rapport.partie3?.statut === "Validé" || e.rapport.partie3?.statut === "Déposé" || (e.promo === "DCG3" && versionsAnnee(e).length > 0);
