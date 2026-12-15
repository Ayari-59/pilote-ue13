// Mise à jour des contenus enregistrés par chaque établissement (guide DCG 1, cours) après le passage
// de la fiche d'observation en 3 temps (04/12/2026). Seuls les éléments restés identiques à une version
// précédente livrée par SupStage sont remplacés : un texte modifié par l'équipe n'est jamais touché.
import type { Guide, SequenceCours } from "./types";
import { GUIDES_INITIAUX } from "./guides";
import { COURS_DEMO } from "./cours";

/** Textes livrés avant le 04/12/2026 (v1 : 5 rubriques ; v2 : QQOQCCP + 2 rubriques) */
export const ANCIENNES_VERSIONS = [
 {
  "g1d": {
   "titre": "Grille d'observation Com. Pro DCG 1 — les 5 rubriques",
   "contenu": [
    "1. Cadre & acteurs : organisation, service, moment ; qui communique avec qui, quels statuts et quelles relations ?",
    "2. Canal & support : oral, écrit, numérique ; pourquoi ce canal et ce support ont-ils été choisis ?",
    "3. Nature de la situation : informer, convaincre, négocier, gérer un conflit, animer, rendre compte ; enjeux de chaque acteur.",
    "4. Leviers & freins / bruits communicationnels : ce qui a facilité ou perturbé l'échange (bruits techniques, sémantiques, psychologiques, culturels).",
    "5. Bilan réflexif : ce que vous en retenez et la piste d'analyse envisagée pour la Partie 2 en DCG 2.",
    "Respect du secret professionnel : anonymisez les personnes et, si besoin, l'organisation."
   ]
  },
  "phrase": "Observer et documenter une situation de communication professionnelle à l'aide de la fiche structurée en 5 rubriques : elle servira de point de départ à la Partie 2 du rapport.",
  "c16": "J'ai déposé ma fiche d'observation Com. Pro (5 rubriques)",
  "objectif": "Préparer l'observation menée en stage avec la grille en 5 rubriques.",
  "se17": {
   "titre": "La grille d'observation en 5 rubriques",
   "objectifs": [
    "S'approprier les 5 rubriques",
    "Anonymiser ses observations"
   ],
   "notions": [
    "Cadre & acteurs",
    "Canal & support",
    "Leviers & freins",
    "Bilan réflexif",
    "Secret professionnel"
   ]
  },
  "q4": {
   "id": "q4",
   "enonce": "Combien de rubriques compte la fiche d'observation Com. Pro ?",
   "choix": [
    "3",
    "4",
    "5",
    "6"
   ],
   "bonne": 2,
   "notion": "Grille d'observation"
  }
 },
 {
  "g1d": {
   "titre": "Fiche d'observation Com. Pro DCG 1 — méthode QQOQCCP",
   "contenu": [
    "Commencez par un intitulé : une phrase courte qui résume la situation observée, sans nom de personne.",
    "A. Décrire la situation avec les 7 questions QQOQCCP :",
    "Qui ? Émetteur(s) et récepteur(s), désignés par leur fonction ; statuts et relations (hiérarchiques, fonctionnelles).",
    "Quoi ? Objet de l'échange et nature de la situation : informer, convaincre, négocier, gérer un conflit, animer, rendre compte.",
    "Où ? Organisation, service, lieu physique ou virtuel. Quand ? Date, moment, durée et contexte.",
    "Comment ? Canal et support (oral, écrit, numérique), déroulé, verbal et non-verbal. Combien ? Participants, durée, fréquence, enjeu chiffré.",
    "Pourquoi ? Objectifs et enjeux de chaque acteur ; pourquoi ce canal plutôt qu'un autre.",
    "B. Analyser : 1. Leviers & freins / bruits communicationnels (techniques, sémantiques, psychologiques, culturels) ; 2. Bilan réflexif et piste d'analyse pour la Partie 2 en DCG 2.",
    "Respect du secret professionnel : anonymisez les personnes et, si besoin, l'organisation."
   ]
  },
  "phrase": "Observer et documenter une situation de communication professionnelle à l'aide de la fiche structurée selon la méthode QQOQCCP (décrire) puis en 2 rubriques d'analyse : elle servira de point de départ à la Partie 2 du rapport.",
  "c16": "J'ai déposé ma fiche d'observation Com. Pro (QQOQCCP + analyse)",
  "objectif": "Préparer l'observation menée en stage avec la méthode QQOQCCP.",
  "se17": {
   "titre": "La fiche d'observation : méthode QQOQCCP",
   "objectifs": [
    "Décrire une situation avec les 7 questions QQOQCCP",
    "Passer de la description à l'analyse",
    "Anonymiser ses observations"
   ],
   "notions": [
    "QQOQCCP : Qui, Quoi, Où, Quand, Comment, Combien, Pourquoi",
    "Leviers & freins",
    "Bilan réflexif",
    "Secret professionnel"
   ]
  },
  "q4": {
   "id": "q4",
   "enonce": "Dans la fiche d'observation, à quelle question QQOQCCP répond « visioconférence appuyée sur un tableau partagé » ?",
   "choix": [
    "Où ?",
    "Comment ?",
    "Combien ?",
    "Pourquoi ?"
   ],
   "bonne": 1,
   "explication": "Le canal et le support relèvent du « Comment ? ».",
   "notion": "Grille d'observation"
  }
 }
] as const;

const memes = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function actuel() {
  const g = GUIDES_INITIAUX.find((x) => x.id === "DCG1")!;
  const sq = COURS_DEMO.find((q) => q.id === "sq1-2")!;
  const se = sq.seances.find((x) => x.id === "se1-7")!;
  return {
    g1d: g.sections.find((s) => s.id === "g1-d")!,
    phrase: g.sections.flatMap((s) => s.contenu).find((t) => t.startsWith("Observer et documenter une situation"))!,
    c16: g.checklist.find((c) => c.id === "c1-6")!.libelle,
    objectif: sq.objectif,
    se17: { titre: se.titre, objectifs: se.objectifs, notions: se.notions },
    q4: sq.qcm.find((x) => x.id === "q4")!,
  };
}

/** Partie 1 en deux temps (05/12/2026) : textes et dates livrés auparavant dans les guides DCG 2 et DCG 3 */
export const PARTIE1_AVANT = {
  d23: "Dépôt Partie 1 (≤ 6 p.)",
  g2a: [
    "Présenter l'organisation (activité, structure, environnement, organigramme simplifié) et le service d'accueil.",
    "Objectif : Partie 1 finalisée à la fin du DCG 2.",
  ],
  datesDCG3: [
    { id: "d3-1", libelle: "Justification des 8 semaines de stage", date: "2026-12-18" },
    { id: "d3-2", libelle: "Dépôt V1 du rapport complet", date: "2026-10-16" },
    { id: "d3-3", libelle: "Dépôt V2", date: "2026-11-20" },
    { id: "d3-4", libelle: "Soutenances blanches", date: "2026-12-08" },
    { id: "d3-5", libelle: "Dépôt version définitive", date: "2027-01-29" },
  ],
} as const;

function migrerPartie1(g: Guide): Guide | null {
  const neuf = GUIDES_INITIAUX.find((x) => x.id === g.id);
  if (!neuf) return null;
  if (g.id === "DCG2") {
    let change = false;
    const dates = g.dates.map((d) => (d.id === "d2-3" && d.libelle === PARTIE1_AVANT.d23 ? (change = true, { ...d, libelle: neuf.dates.find((x) => x.id === "d2-3")!.libelle }) : d));
    const nouvA = neuf.sections.find((x) => x.id === "g2-a")!.contenu;
    const sections = g.sections.map((s) => (s.id !== "g2-a" ? s : { ...s, contenu: s.contenu.map((t) => {
      const i = PARTIE1_AVANT.g2a.indexOf(t as (typeof PARTIE1_AVANT.g2a)[number]);
      if (i < 0) return t;
      change = true;
      return i === 0 ? nouvA[0] : nouvA[nouvA.length - 1];
    }) }));
    return change ? { ...g, dates, sections } : null;
  }
  if (g.id === "DCG3" && !g.dates.some((d) => d.id === "d3-0") && memes(g.dates, PARTIE1_AVANT.datesDCG3))
    return { ...g, dates: [...neuf.dates.filter((d) => d.id === "d3-0" || d.id === "d3-p").map((d) => structuredClone(d)), ...g.dates] };
  return null;
}

/** Fiche d'observation du stage DCG 1 déposée à la rentrée de DCG 2 (05/12/2026) : textes livrés auparavant */
export const DEPOT_FICHE_AVANT = {
  d15: "Dépôt attestation employeur + fiche d'observation Com. Pro",
  c16: "J'ai déposé ma fiche d'observation Com. Pro (décrire, analyser, préconiser)",
  g1dApres: "Ces trois temps correspondent aux trois sections de la Partie 2 du rapport en DCG 2 (présentation, analyse, préconisations).",
} as const;

function migrerDepotFiche(g: Guide): Guide | null {
  const neuf = GUIDES_INITIAUX.find((x) => x.id === g.id);
  if (!neuf) return null;
  if (g.id === "DCG1") {
    let change = false;
    const d15 = neuf.dates.find((x) => x.id === "d1-5")!.libelle;
    const c16 = neuf.checklist.find((x) => x.id === "c1-6")!.libelle;
    const calendrier = neuf.sections.find((x) => x.id === "g1-d")!.contenu.find((t) => t.startsWith("Calendrier :"))!;
    const dates = g.dates.map((d) => (d.id === "d1-5" && d.libelle === DEPOT_FICHE_AVANT.d15 ? (change = true, { ...d, libelle: d15 }) : d));
    const checklist = g.checklist.map((c) => (c.id === "c1-6" && c.libelle === DEPOT_FICHE_AVANT.c16 ? (change = true, { ...c, libelle: c16 }) : c));
    const sections = g.sections.map((s) => {
      if (s.id !== "g1-d" || s.contenu.includes(calendrier)) return s;
      const i = s.contenu.indexOf(DEPOT_FICHE_AVANT.g1dApres);
      if (i < 0) return s;
      change = true;
      return { ...s, contenu: [...s.contenu.slice(0, i + 1), calendrier, ...s.contenu.slice(i + 1)] };
    });
    return change ? { ...g, dates, checklist, sections } : null;
  }
  if (g.id === "DCG2") {
    const d20 = neuf.dates.find((x) => x.id === "d2-0")!;
    const c20 = neuf.checklist.find((x) => x.id === "c2-0")!;
    const ajD = !g.dates.some((d) => d.id === "d2-0");
    const ajC = !g.checklist.some((c) => c.id === "c2-0");
    if (!ajD && !ajC) return null;
    return { ...g,
      dates: ajD ? [{ ...d20 }, ...g.dates] : g.dates,
      checklist: ajC ? [{ ...c20 }, ...g.checklist] : g.checklist };
  }
  return null;
}

/** Soutenance en deux exercices (webinaire de l'inspection, 09/12/2026) : lignes livrées auparavant dans le guide DCG 3 */
export const SOUTENANCE_AVANT = [
  "Texte officiel (arrêté du 4 août 2025, art. 9 et 10) : épreuve orale d'1 heure maximum devant une commission composée d'un enseignant et d'un professionnel, qui peut interroger le candidat sur le programme de l'UE 13.",
  "Règle de l'établissement : 15 minutes d'exposé suivies de 45 minutes d'entretien.",
] as const;

function migrerSoutenance(g: Guide): Guide | null {
  if (g.id !== "DCG3") return null;
  const neuf = GUIDES_INITIAUX.find((x) => x.id === "DCG3")!.sections.find((x) => x.id === "g3-d")!.contenu;
  let change = false;
  const sections = g.sections.map((s) => {
    if (s.id !== "g3-d") return s;
    const contenu = s.contenu.flatMap((t) => {
      if (t === SOUTENANCE_AVANT[0]) { change = true; return [neuf[0]]; }
      if (t === SOUTENANCE_AVANT[1]) { change = true; return [neuf[1], neuf[2]]; }
      return [t];
    });
    return { ...s, contenu };
  });
  return change ? { ...g, sections } : null;
}

/** Contexte unique, plan suggéré et situation recevable (webinaire de l'inspection, 09/12/2026) : textes livrés auparavant */
export const CONTEXTE_AVANT = {
  "g2a0": "Présenter chaque organisation d'accueil (activité, structure, environnement, organigramme simplifié) et le service d'accueil : les deux organisations si les stages ont eu lieu dans deux organisations différentes.",
  "g2a2": "En deux temps : l'organisation du stage de DCG 1 au printemps du DCG 2, puis celle du stage de DCG 2 (ou ce qui a changé, si c'est la même organisation) à la rentrée du DCG 3.",
  "g2b0": "S'appuyer sur la fiche d'observation validée en DCG 1 (rappel disponible dans votre portail) ou sur une nouvelle situation vécue ou observée.",
  "g3a3": "Partie 1 : présentation de l'organisation et des missions — 6 pages maximum.",
  "g3a5": "Partie 3 : partie structurée sur un sujet en rapport avec au moins une UE du DCG et les observations du stagiaire — de 20 à 30 pages, hors annexes et bibliographie.",
  "d30": "Partie 1, 2e temps : organisation du stage de DCG 2 ajoutée (≤ 6 p. au total)",
  "g3aTitre": "Structure du rapport (annexe 1 de l'arrêté du 4 août 2025)"
} as const;

function migrerContexteUnique(g: Guide): Guide | null {
  const neuf = GUIDES_INITIAUX.find((x) => x.id === g.id);
  if (!neuf || (g.id !== "DCG2" && g.id !== "DCG3")) return null;
  const sec = (id: string) => neuf.sections.find((x) => x.id === id)!;
  let change = false;
  const remplacer = (contenu: string[], avant: string, apres: string[]) => contenu.flatMap((t) => (t === avant ? (change = true, apres) : [t]));
  let sections = g.sections, dates = g.dates;
  if (g.id === "DCG2") {
    const a = sec("g2-a").contenu, b = sec("g2-b").contenu;
    sections = g.sections.map((x) => {
      if (x.id === "g2-a") return { ...x, contenu: remplacer(remplacer(x.contenu, CONTEXTE_AVANT.g2a0, [a[0]]), CONTEXTE_AVANT.g2a2, [a[2]]) };
      if (x.id === "g2-b" && !x.contenu.includes(b[1])) return { ...x, contenu: remplacer(x.contenu, CONTEXTE_AVANT.g2b0, [b[0], b[1]]) };
      return x;
    });
  } else {
    const a = sec("g3-a");
    const ajout = a.contenu.slice(a.contenu.indexOf(CONTEXTE_AVANT.g3a5) + 1);
    sections = g.sections.map((x) => {
      if (x.id !== "g3-a") return x;
      const titre = x.titre === CONTEXTE_AVANT.g3aTitre ? (change = true, a.titre) : x.titre;
      let contenu = remplacer(x.contenu, CONTEXTE_AVANT.g3a3, [a.contenu.find((t) => t.startsWith("Partie 1 :"))!]);
      if (!ajout.some((t) => contenu.includes(t))) contenu = remplacer(contenu, CONTEXTE_AVANT.g3a5, [CONTEXTE_AVANT.g3a5, ...ajout]);
      return { ...x, titre, contenu };
    });
    const d30 = neuf.dates.find((d) => d.id === "d3-0")!.libelle;
    dates = g.dates.map((d) => (d.id === "d3-0" && d.libelle === CONTEXTE_AVANT.d30 ? (change = true, { ...d, libelle: d30 }) : d));
  }
  return change ? { ...g, sections, dates } : null;
}

/** Discours de l'inspection sur l'IA (webinaire, 09/12/2026) : deux lignes ajoutées au guide DCG 3 après la ligne sur la fraude, si elle n'a pas été modifiée */
function migrerDiscoursIA(g: Guide): Guide | null {
  if (g.id !== "DCG3") return null;
  const neuf = GUIDES_INITIAUX.find((x) => x.id === "DCG3")!.sections.find((x) => x.id === "g3-b")!.contenu;
  const fraude = neuf.find((t) => t.startsWith("Texte officiel (arrêté du 4 août 2025, art. 9)"))!;
  const ajout = neuf.slice(neuf.indexOf(fraude) + 1, neuf.indexOf(fraude) + 3);
  let change = false;
  const sections = g.sections.map((s) => {
    if (s.id !== "g3-b" || !s.contenu.includes(fraude) || ajout.some((t) => s.contenu.includes(t))) return s;
    change = true;
    return { ...s, contenu: s.contenu.flatMap((t) => (t === fraude ? [t, ...ajout] : [t])) };
  });
  return change ? { ...g, sections } : null;
}

/** Thème et missions rattachés à un seul lieu de stage (webinaire de l'inspection, diapositive « lieu de stage ») : guide DCG 2 */
export const LIEU_UNIQUE_AVANT = { g2a1: "Décrire les missions réalisées lors des stages et les compétences mobilisées." } as const;

function migrerLieuUnique(g: Guide): Guide | null {
  if (g.id !== "DCG2") return null;
  const neuf = GUIDES_INITIAUX.find((x) => x.id === "DCG2")!;
  const a1 = neuf.sections.find((x) => x.id === "g2-a")!.contenu[1];
  const c = neuf.sections.find((x) => x.id === "g2-c")!.contenu;
  const ajoutC = c[c.length - 1];
  let change = false;
  const sections = g.sections.map((x) => {
    if (x.id === "g2-a" && x.contenu.includes(LIEU_UNIQUE_AVANT.g2a1)) { change = true; return { ...x, contenu: x.contenu.map((t) => (t === LIEU_UNIQUE_AVANT.g2a1 ? a1 : t)) }; }
    if (x.id === "g2-c" && !x.contenu.includes(ajoutC) && x.contenu.includes(c[1])) { change = true; return { ...x, contenu: x.contenu.flatMap((t) => (t === c[1] ? [t, ajoutC] : [t])) }; }
    return x;
  });
  return change ? { ...g, sections } : null;
}

/** Audit de la langue (15/12/2026, lots 1 et 2) : textes livrés auparavant → textes corrigés.
 *  Seules les lignes restées identiques au texte livré sont remplacées (une ligne modifiée par l'équipe est conservée). */
export const LANGUE_AVANT: Record<string, string> = {
  "Trame CV & lettre de motivation":
    "Trame CV et lettre de motivation",
  "Grille d'observation Com. Pro DCG 1":
    "Grille d'observation DCG 1 (communication professionnelle)",
  "Guide DCG 1 — Employabilité, immersion & observation":
    "Guide DCG 1 — Employabilité, immersion et observation",
  "Fiche d'observation Com. Pro DCG 1 — décrire, analyser, préconiser":
    "Fiche d'observation DCG 1 (communication professionnelle) — décrire, analyser, préconiser",
  "J'ai commencé ma fiche d'observation Com. Pro pendant le stage (décrire avec le QQOQCCP)":
    "J'ai commencé ma fiche d'observation pendant le stage (décrire avec le QQOQCCP)",
  "Dépôt de la fiche d'observation Com. Pro du stage de DCG 1 (décrire, analyser, préconiser)":
    "Dépôt de la fiche d'observation du stage de DCG 1 (décrire, analyser, préconiser)",
  "Consignes de l'inspection (webinaire DCG, décembre 2026) : l'annexe n° 1 n'est pas évaluée en elle-même, et un usage de l'IA déclaré et approprié n'est pas pénalisé. Il peut au contraire être valorisé à l'oral : le jury interroge toujours la démarche et les outils mobilisés, dont l'IA.":
    "Consignes de l'inspection (webinaire DCG, décembre 2026) : l'Annexe n° 1 « Usage de l'IA » n'est pas évaluée en elle-même, et un usage de l'IA déclaré et approprié n'est pas pénalisé. Il peut au contraire être valorisé à l'oral : le jury interroge toujours la démarche et les outils mobilisés, dont l'IA.",
  "Texte officiel (arrêté du 4 août 2025, art. 9 et 10) : épreuve orale d'1 heure maximum devant une commission composée d'un enseignant et d'un professionnel.":
    "Texte officiel (arrêté du 4 août 2025, art. 9 et 10) : épreuve orale d'une heure maximum devant une commission composée d'un enseignant et d'un professionnel.",
  "Accès sans mot de passe via un lien sécurisé personnel (Magic Link) transmis par l'équipe pédagogique.":
    "Accès sans mot de passe via un lien de connexion personnel transmis par l'équipe pédagogique.",
  "Distinguer informer, convaincre, négocier":
    "Distinguer : informer, convaincre, négocier",
};

/** Remplace, dans tout l'objet, les chaînes égales à un texte livré auparavant. Renvoie null si rien ne change. */
function corrigerLangue<T>(objet: T): T | null {
  let change = false;
  const visiter = (v: unknown): unknown => {
    if (typeof v === "string") { const n = LANGUE_AVANT[v]; if (n !== undefined) { change = true; return n; } return v; }
    if (Array.isArray(v)) return v.map(visiter);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, visiter(x)]));
    return v;
  };
  const r = visiter(objet) as T;
  return change ? r : null;
}

/** Guides : renvoie les guides mis à jour et la liste des identifiants modifiés */
export function migrerGuidesFiche(guides: Guide[]): { guides: Guide[]; modifies: string[] } {
  const n = actuel(); const modifies: string[] = [];
  const res = guides.map((g0) => {
    const g = migrerDepotFiche(g0) ?? g0;
    const depot = g !== g0;
    if (g.id === "DCG2" || g.id === "DCG3") {
      const m = migrerPartie1(g) ?? g;
      const m2 = migrerSoutenance(m) ?? m;
      const m3 = migrerContexteUnique(m2) ?? m2;
      const m4 = migrerDiscoursIA(m3) ?? m3;
      const m5 = migrerLieuUnique(m4) ?? m4;
      if (m5 !== g || depot) modifies.push(g.id);
      return m5;
    }
    if (g.id !== "DCG1") return g;
    let change = false;
    const sections = g.sections.map((s) => {
      let s2 = s;
      if (s.id === "g1-d" && ANCIENNES_VERSIONS.some((v) => s.titre === v.g1d.titre && memes(s.contenu, v.g1d.contenu))) { s2 = { ...s, titre: n.g1d.titre, contenu: [...n.g1d.contenu] }; change = true; }
      const contenu = s2.contenu.map((t) => (ANCIENNES_VERSIONS.some((v) => v.phrase === t) ? (change = true, n.phrase) : t));
      return { ...s2, contenu };
    });
    const checklist = g.checklist.map((c) => (c.id === "c1-6" && ANCIENNES_VERSIONS.some((v) => v.c16 === c.libelle) ? (change = true, { ...c, libelle: n.c16 }) : c));
    if (!change) { if (depot) modifies.push(g.id); return g; }
    modifies.push(g.id);
    return { ...g, sections, checklist };
  });
  const corriges = res.map((g) => { const l = corrigerLangue(g); if (l && !modifies.includes(g.id)) modifies.push(g.id); return l ?? g; });
  return { guides: corriges, modifies };
}

/** Préparation de l'oral en deux exercices (webinaire de l'inspection, 09/12/2026) : séquence DCG 3 et séance se2-5 livrées auparavant */
export const ORAL_AVANT = {
  objectif: "Construire un exposé clair et réussir l'entretien avec le jury.",
  seances: {
    "se3-1": { titre: "Construire l'exposé", objectifs: ["Tenir le temps imparti", "Mettre en valeur la problématique"], notions: ["Structure de l'exposé", "Supports visuels"] },
    "se3-2": { titre: "L'entretien avec le jury", objectifs: ["Anticiper les questions", "Argumenter"], notions: ["Posture", "Argumentation"] },
    "se3-3": { titre: "Soutenance blanche : retours et ajustements", objectifs: ["Exploiter la grille d'évaluation"], notions: ["Auto-évaluation"] },
  } as Record<string, { titre: string; objectifs: string[]; notions: string[] }>,
  se25: ["Anonymiser l'établissement et les personnes", "Remplir l'Annexe n° 1 « Usage de l'IA » (types A à D)"],
};

function migrerOral(q: SequenceCours): SequenceCours | null {
  const neuf = COURS_DEMO.find((x) => x.id === q.id);
  if (!neuf) return null;
  let change = false;
  if (q.id === "sq2-2") {
    const n25 = neuf.seances.find((x) => x.id === "se2-5")!;
    const seances = q.seances.map((x) => (x.id === "se2-5" && memes(x.objectifs, ORAL_AVANT.se25) ? (change = true, { ...x, objectifs: [...n25.objectifs] }) : x));
    return change ? { ...q, seances } : null;
  }
  if (q.id !== "sq3-1") return null;
  const objectif = q.objectif === ORAL_AVANT.objectif ? (change = true, neuf.objectif) : q.objectif;
  let seances = q.seances.map((x) => {
    const avant = ORAL_AVANT.seances[x.id];
    if (!avant || x.titre !== avant.titre || !memes(x.objectifs, avant.objectifs) || !memes(x.notions, avant.notions)) return x;
    const n = neuf.seances.find((y) => y.id === x.id)!;
    change = true;
    return { ...x, titre: n.titre, objectifs: [...n.objectifs], notions: [...n.notions], programme: x.programme };
  });
  // nouvelle séance « Exercice 2 » : ajoutée non publiée, à dater et publier par l'équipe
  if (change && !seances.some((x) => x.id === "se3-4")) {
    const n34 = structuredClone(neuf.seances.find((x) => x.id === "se3-4")!);
    const i = seances.findIndex((x) => x.id === "se3-1");
    seances = [...seances.slice(0, i + 1), { ...n34, publiee: false }, ...seances.slice(i + 1)];
  }
  const qcm = change ? [...q.qcm, ...neuf.qcm.filter((x) => (x.id === "q12" || x.id === "q13") && !q.qcm.some((y) => y.id === x.id)).map((x) => structuredClone(x))] : q.qcm;
  return change ? { ...q, objectif, seances, qcm } : null;
}

/** Cours : séquence « Observer une situation… », séance se1-7 et question q4 ; préparation de l'oral (sq3-1, se2-5) */
export function migrerCoursFiche(cours: SequenceCours[]): { cours: SequenceCours[]; modifies: string[] } {
  const n = actuel(); const modifies: string[] = [];
  const res = cours.map((q0) => {
    const o = migrerOral(q0);
    if (o) { modifies.push(q0.id); return o; }
    const q = q0;
    if (q.id !== "sq1-2") return q;
    let change = false;
    const objectif = ANCIENNES_VERSIONS.some((v) => v.objectif === q.objectif) ? (change = true, n.objectif) : q.objectif;
    const seances = q.seances.map((x) => {
      if (x.id !== "se1-7") return x;
      const v = ANCIENNES_VERSIONS.find((v) => v.se17.titre === x.titre);
      if (!v) return x;
      change = true;
      return { ...x, titre: n.se17.titre,
        objectifs: memes(x.objectifs, v.se17.objectifs) ? [...n.se17.objectifs] : x.objectifs,
        notions: memes(x.notions, v.se17.notions) ? [...n.se17.notions] : x.notions };
    });
    const qcm = q.qcm.map((x) => (x.id === "q4" && ANCIENNES_VERSIONS.some((v) => v.q4.enonce === x.enonce) ? (change = true, structuredClone(n.q4)) : x));
    if (!change) return q;
    modifies.push(q.id);
    return { ...q, objectif, seances, qcm };
  });
  const corriges = res.map((q) => { const l = corrigerLangue(q); if (l && !modifies.includes(q.id)) modifies.push(q.id); return l ?? q; });
  return { cours: corriges, modifies };
}
