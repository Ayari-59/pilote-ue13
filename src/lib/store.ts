"use client";
// Couche de données — persistance localStorage (mode démo) avec API d'actions métier.
// En production, chaque action se mappe 1:1 sur une requête Supabase (voir supabase/schema.sql).

import { migrerGuidesFiche, migrerCoursFiche } from "./migrations";
import { useSyncExternalStore } from "react";
import type {
  AppState, Role, StatutValidation, Candidature, FicheObservation, FicheOrganisation, OrdreRapport, FicheProblematique, EvaluationStage, VersionRapport, RetourVersion,
  Problematique, Soutenance, RoleSignataire, ConventionStage, ConventionManuelle, GrilleSoutenance, GuideId, StatutInscription, Etudiant, Stage, Promo,
} from "./types";
import { creerEtatInitial } from "./seed";
import { construireSignature, empreinteDocument } from "./signature";
import type { AccesUtilisateur, TypeCompte, ImportJournal, Enseignant, TuteurEntreprise } from "./types";
import { conflitsProfil, PARAMETRES_DEFAUT, attributionAutomatique, proposerJury, uid, today, prochainSignataire, parametresDe, synchroniserRegles, decalerAnnee, anneeSuivanteLibelle, dureeCreneau, repartitionVisites, partiesAttendues, ouvertureFinStage, ficheRequise } from "./rules";
import { accordTuteurAModifier } from "./ficheProblematique";
import type { AutoPositionnement, EtiquetteJournal, ListesEtablissement, NomListe, TypeContrat, EntretienSuivi, Parametres, VisiteStage, CompteRenduVisite, SequenceCours, Seance, QuestionQcm, DossierDevoir, SuiviPartie, TrameRapport } from "./types";

const STORAGE_KEY = "ue13-suivi-dcg-v5";
const ANCIENNE_CLE = "ue13-suivi-dcg-v4";

let state: AppState = creerEtatInitial();
let hydrated = false;
const listeners = new Set<() => void>();

// --- Mode connecté (Supabase) : l'état vient de la base, chaque mutation y est synchronisée
type SyncHook = (avant: AppState, apres: AppState) => void;
let syncHook: SyncHook | null = null;
let modeConnecte = false;
/** Active le mode connecté : plus de localStorage, l'état initial est vide. */
export function activerModeConnecte(etatVide: AppState, hook: SyncHook) {
  modeConnecte = true;
  hydrated = true;
  syncHook = hook;
  state = etatVide;
  emit();
}
/** Remplace tout l'état (chargement depuis la base). */
export function remplacerEtat(st: AppState) {
  state = st;
  emit();
}
export const estModeConnecte = () => modeConnecte;

/** Démo : stages DCG 1 (3 sem.) et DCG 2 (5 sem.) à partir du premier lundi de juin (demande du 27/11/2026). */
function migrerCalendrierJuin(neuf: AppState) {
  if (!state.stages.some((st) => st.id === "s3" && st.dateDebut === "2026-11-02")) return;
  const ids = new Set(neuf.stages.map((st) => st.id));
  state = {
    ...state,
    stages: [...neuf.stages, ...state.stages.filter((st) => !ids.has(st.id))],
    guides: state.guides.map((g) => { const n = neuf.guides.find((x) => x.id === g.id); return n && (g.id === "DCG1" || g.id === "DCG2" || g.id === "TUTEUR") ? { ...g, sousTitre: n.sousTitre, dates: n.dates, sections: n.sections } : g; }),
    parametres: state.parametres ? { ...state.parametres, periodesStage: { ...PARAMETRES_DEFAUT.periodesStage } } : state.parametres,
    etudiants: state.etudiants.map((e) => (e.id === "e8" ? { ...e, journal: neuf.etudiants.find((x) => x.id === "e8")?.journal ?? e.journal } : e)),
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/** Fiche d'observation en 3 temps (04/12/2026) : guide DCG 1 et cours enregistrés mis à jour s'ils n'ont pas été modifiés */
function migrerFicheObservation() {
  const g = migrerGuidesFiche(state.guides);
  const c = migrerCoursFiche(state.cours ?? []);
  if (!g.modifies.length && !c.modifies.length) return;
  state = { ...state, guides: g.guides, cours: state.cours ? c.cours : state.cours };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function load() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(ANCIENNE_CLE);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && parsed.version === state.version) state = parsed.cours ? parsed : { ...parsed, cours: state.cours, etudiants: parsed.etudiants.map((e) => ({ ...e, suiviCours: e.suiviCours ?? state.etudiants.find((x) => x.id === e.id)?.suiviCours })) };
      else if (parsed && parsed.version === 4) {
        // migration v4 → v5 : ajout des accès et du journal d'import, données conservées
        state = { ...parsed, version: 5, acces: state.acces, imports: state.imports };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
    migrerCalendrierJuin(creerEtatInitial());
    migrerFicheObservation();
  } catch {
    /* stockage indisponible : on reste en mémoire */
  }
  synchroniserRegles(state.parametres);
}

function persist() {
  if (modeConnecte) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

function emit() {
  synchroniserRegles(state.parametres);
  listeners.forEach((l) => l());
}

/** Mutation immuable : on clone, on applique, on persiste, on notifie. */
export function update(fn: (draft: AppState) => void) {
  load();
  const avant = state;
  const draft = structuredClone(state);
  fn(draft);
  state = draft;
  persist();
  emit();
  if (modeConnecte && syncHook) syncHook(avant, draft);
}

export function subscribe(l: () => void) {
  load();
  listeners.add(l);
  const onStorage = (ev: StorageEvent) => {
    if (!modeConnecte && ev.key === STORAGE_KEY && ev.newValue) {
      try {
        state = JSON.parse(ev.newValue) as AppState;
        synchroniserRegles(state.parametres);
        l();
      } catch {
        /* ignore */
      }
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export const getState = () => {
  load();
  return state;
};

const serverState = creerEtatInitial();

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, () => serverState);
}

export function resetDemo() {
  if (modeConnecte) return;
  state = creerEtatInitial();
  persist();
  emit();
}

// ----------------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------------
const trouverSeq = (d: AppState, id: string) => {
  const q = (d.cours ?? []).find((x) => x.id === id);
  if (!q) throw new Error("Séquence introuvable");
  return q;
};
const findEtu = (d: AppState, id: string) => {
  const e = d.etudiants.find((x) => x.id === id);
  if (!e) throw new Error(`Étudiant ${id} introuvable`);
  return e;
};
const findStage = (d: AppState, id: string) => {
  const s = d.stages.find((x) => x.id === id);
  if (!s) throw new Error(`Stage ${id} introuvable`);
  return s;
};
const now = () => new Date().toISOString();
/** n-ième jour ouvré (lundi-vendredi) à partir de la date donnée */
function jourOuvre(iso: string, n: number): string {
  const d = new Date(iso + "T12:00:00");
  let reste = n;
  while (reste > 0) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) reste--; }
  return d.toISOString().slice(0, 10);
}

// ----------------------------------------------------------------------------------
// Session / rôles
// ----------------------------------------------------------------------------------
/** Jeton du lien d'accès d'un tuteur (démonstration) : 8 caractères hexadécimaux tirés par un générateur sécurisé */
function jetonAleatoire(): string {
  const o = new Uint8Array(4); crypto.getRandomValues(o);
  return Array.from(o, (x) => x.toString(16).padStart(2, "0")).join("");
}

/** Un seul enseignant référent : le tuteur pédagogique devient le visiteur des stages encore sans visiteur (modifiable ensuite) */
function visiteurParDefaut(d: AppState, etudiantId: string, enseignantId?: string) {
  if (!enseignantId) return;
  d.stages.filter((st) => st.etudiantId === etudiantId && !st.contrat && st.visite && !st.visite.enseignantId && st.visite.statut !== "Annulée" && st.visite.statut !== "Effectuée")
    .forEach((st) => { st.visite!.enseignantId = enseignantId; });
}

export const actions = {
  setRole: (role: Role) => update((d) => { d.session.role = role; }),
  setEtudiantCourant: (id: string) => update((d) => { d.session.etudiantId = id; d.session.role = "etudiant"; }),
  setTuteurCourant: (id: string) => update((d) => { d.session.tuteurId = id; d.session.role = "tuteur"; }),
  connexionMagicLink: (token: string): boolean => {
    const t = getState().tuteurs.find((x) => x.magicToken === token);
    if (!t || getState().acces[`tuteur:${t.id}`]?.actif === false) return false;
    update((d) => {
      const tu = d.tuteurs.find((x) => x.id === t.id);
      if (tu) tu.dernierAcces = now();
      d.session.role = "tuteur";
      d.session.tuteurId = t.id;
    });
    return true;
  },
  regenererMagicLink: (tuteurId: string) => update((d) => {
    const t = d.tuteurs.find((x) => x.id === tuteurId);
    if (t) t.magicToken = `mlk-${jetonAleatoire()}`;
  }),

  // ---------------- Étudiants ----------------
  setStatutInscription: (etudiantId: string, statut: StatutInscription) => update((d) => { findEtu(d, etudiantId).statutInscription = statut; }),
  /** Profil parcours scolaire / alternant ; refusé (false) si l'élève a des périodes en entreprise de l'autre profil */
  setProfilAlternance: (etudiantId: string, type?: TypeContrat): boolean => {
    if (conflitsProfil(state, etudiantId, type).length) return false;
    update((d) => {
      findEtu(d, etudiantId).alternance = type;
      if (type) d.stages.filter((st) => st.etudiantId === etudiantId && st.contrat).forEach((st) => { st.contrat!.type = type; });
    });
    return true;
  },
  /** Bascule de profil en supprimant les périodes de l'autre profil (après confirmation de l'équipe) */
  changerProfilEnSupprimant: (etudiantId: string, type?: TypeContrat) => update((d) => {
    d.stages = d.stages.filter((st) => !(st.etudiantId === etudiantId && (type ? !st.contrat : !!st.contrat)));
    findEtu(d, etudiantId).alternance = type;
  }),
  setPromo: (etudiantId: string, promo: Promo) => update((d) => { findEtu(d, etudiantId).promo = promo; }),
  ajouterEtudiant: (e: Pick<Etudiant, "prenom" | "nom" | "email" | "promo" | "statutInscription" | "alternance">): string => { const id = uid("e"); update((d) => {
    d.etudiants.push({
      id, ...e, cv: { statut: "Non déposé" }, lm: { statut: "Non déposé" },
      ficheObservation: { statut: "Non déposé", intitule: "", qui: "", quoi: "", ou: "", quand: "", comment: "", combien: "", pourquoi: "" },
      rapport: { partie1: { statut: "Non déposé", pages: 0 }, partie2: { statut: "Non déposé", pages: 0 }, partie3: { statut: "Non déposé", pages: 0 }, problematiques: [], versions: [], annexeCharteIA: false, anonymisation: false },
      journal: [], checklistGuide: {},
    });
  }); return id; },

  // CV / LM
  deposerDocument: (etudiantId: string, type: "cv" | "lm", fichier: string, ref: { chemin?: string; lien?: string } = {}) => update((d) => {
    const e = findEtu(d, etudiantId);
    e[type] = { statut: "Déposé", fichier, ...ref, dateDepot: today(), commentaire: e[type].commentaire };
  }),
  validerDocument: (etudiantId: string, type: "cv" | "lm", statut: StatutValidation, commentaire?: string) => update((d) => {
    const e = findEtu(d, etudiantId);
    e[type].statut = statut;
    e[type].commentaire = commentaire;
    e[type].valideLe = statut === "Validé" ? today() : undefined;
    // une validation « Fait et validé » annulée revient à « Non déposé » : aucun fichier n'a été remis
    if (statut !== "Validé" && e[type].faitEtValide) e[type] = { statut: "Non déposé", commentaire };
  }),

  // Mes candidatures (recherche de stage)
  ajouterCandidature: (c: Omit<Candidature, "id">) => update((d) => { d.candidatures.push({ ...c, id: uid("c") }); }),
  majCandidature: (id: string, patch: Partial<Candidature>) => update((d) => {
    const c = d.candidatures.find((x) => x.id === id);
    if (c) Object.assign(c, patch);
  }),
  relancerCandidature: (id: string) => update((d) => {
    const c = d.candidatures.find((x) => x.id === id);
    if (c) { c.relances += 1; if (c.statut === "Envoyée") c.statut = "Relancée"; }
  }),
  supprimerCandidature: (id: string) => update((d) => { d.candidatures = d.candidatures.filter((x) => x.id !== id); }),

  // Fiche d'observation
  enregistrerFiche: (etudiantId: string, contenu: Omit<FicheObservation, "statut" | "dateDepot" | "commentaire" | "valideLe">, deposer: boolean) => update((d) => {
    const e = findEtu(d, etudiantId);
    e.ficheObservation = { ...e.ficheObservation, ...contenu, ...(deposer ? { statut: "Déposé" as const, dateDepot: today() } : {}) };
  }),
  /** Ordre du rapport choisi par l'étudiant (webinaire de l'inspection : présentation du référentiel non obligatoire) */
  choisirOrdreRapport: (etudiantId: string, ordre: OrdreRapport) => update((d) => {
    findEtu(d, etudiantId).rapport.ordre = ordre;
  }),
  enregistrerFicheOrganisation: (etudiantId: string, fiche: FicheOrganisation) => update((d) => {
    findEtu(d, etudiantId).ficheOrganisation = { ...fiche, majLe: today() };
  }),
  /** Fiche « Thème et problématique » : un plan modifié après dépôt redevient un brouillon (à redéposer) */
  enregistrerFicheProblematique: (etudiantId: string, fiche: FicheProblematique) => update((d) => {
    const e = findEtu(d, etudiantId);
    const avant = e.ficheProblematique;
    const planModifie = !!avant && JSON.stringify(avant.plan) !== JSON.stringify(fiche.plan);
    const statutPlan = planModifie ? undefined : avant?.statutPlan;
    // L'accord du tuteur n'est jamais posé par l'élève ; il tombe si la question, le périmètre, les données ou l'UE changent
    const accordGarde = !!avant?.accordTuteur && !accordTuteurAModifier(avant, fiche);
    e.ficheProblematique = { ...fiche, statutPlan, commentairePlan: avant?.commentairePlan, deposeLe: statutPlan ? avant?.deposeLe : undefined, valideLe: statutPlan === "Validé" ? avant?.valideLe : undefined, majLe: today(),
      accordTuteur: accordGarde || undefined, accordTuteurPar: accordGarde ? avant?.accordTuteurPar : undefined, accordTuteurLe: accordGarde ? avant?.accordTuteurLe : undefined };
  }),
  accordSujetTuteur: (etudiantId: string, accord: boolean, signataire: string) => update((d) => {
    const f = findEtu(d, etudiantId).ficheProblematique;
    if (!f) return;
    f.accordTuteur = accord || undefined;
    f.accordTuteurPar = accord ? signataire : undefined;
    f.accordTuteurLe = accord ? now() : undefined;
  }),
  deposerPlanProblematique: (etudiantId: string) => update((d) => {
    const f = findEtu(d, etudiantId).ficheProblematique;
    if (f) { f.statutPlan = "Déposé"; f.deposeLe = today(); f.valideLe = undefined; }
  }),
  statuerPlanProblematique: (etudiantId: string, statut: "Validé" | "À revoir", commentaire?: string) => update((d) => {
    const f = findEtu(d, etudiantId).ficheProblematique;
    if (!f) return;
    f.statutPlan = statut;
    f.valideLe = statut === "Validé" ? today() : undefined;
    if (commentaire !== undefined) f.commentairePlan = commentaire;
  }),
  validerFiche: (etudiantId: string, statut: StatutValidation, commentaire?: string) => update((d) => {
    const f = findEtu(d, etudiantId).ficheObservation;
    f.statut = statut;
    f.commentaire = commentaire;
    f.valideLe = statut === "Validé" ? today() : undefined;
  }),

  // Stages
  ajouterStage: (s: Omit<Stage, "id" | "attestation" | "pointMiParcours" | "visaConfidentialite">) => update((d) => {
    d.stages.push({ ...s, id: uid("s"), attestation: { statut: "Manquante" }, pointMiParcours: { fait: false }, visaConfidentialite: false });
  }),
  // --- Alternance
  modifierContrat: (stageId: string, p: Partial<Pick<Stage, "entreprise" | "ville" | "secteur" | "missions" | "tuteurId" | "dateDebut" | "dateFin" | "semaines" | "contrat">>) => update((d) => {
    const st = findStage(d, stageId);
    Object.assign(st, p);
  }),
  enregistrerEntretien: (stageId: string, ent: Omit<EntretienSuivi, "id" | "redigeLe"> & { id?: string }) => update((d) => {
    const st = findStage(d, stageId);
    const liste = (st.entretiens ??= []);
    const i = ent.id ? liste.findIndex((x) => x.id === ent.id) : -1;
    const fiche: EntretienSuivi = { ...ent, id: ent.id ?? uid("ent"), redigeLe: now() };
    if (i >= 0) liste[i] = fiche; else liste.push(fiche);
    liste.sort((a, b) => a.date.localeCompare(b.date));
  }),
  supprimerEntretien: (stageId: string, entretienId: string) => update((d) => {
    const st = findStage(d, stageId);
    st.entretiens = (st.entretiens ?? []).filter((x) => x.id !== entretienId);
  }),
  validerPieceStage: (stageId: string, piece: "convention" | "ficheSignaletique", statut: StatutValidation) => update((d) => { findStage(d, stageId)[piece] = statut; }),
  /** Vérification par l'équipe de l'attestation officielle (mentions SIEC) : seule cette étape crédite les semaines */
  validerAttestationEquipe: (stageId: string, valider: boolean, signataire = "Équipe pédagogique", verif?: { mentions: string[]; dateEdition?: string }) => update((d) => {
    const s = findStage(d, stageId);
    s.attestation = valider
      ? { statut: "Validée équipe", dateSignature: today(), signataire, fichier: s.attestation.fichier, mentions: verif?.mentions, dateEdition: verif?.dateEdition }
      : { statut: "Manquante", fichier: s.attestation.fichier };
  }),
  /** Lieu du stage : type d'organisme, service, pays, fonction (recevabilité UE 13) */
  majLieuStage: (stageId: string, p: Pick<Stage, "typeOrganisme" | "service" | "serviceComptableFinancier" | "pays" | "fonction">) => update((d) => {
    Object.assign(findStage(d, stageId), p);
  }),
  signerAttestationTuteur: (stageId: string, signataire: string) => update((d) => {
    const s = findStage(d, stageId);
    if (today() < ouvertureFinStage(s).confirmation) return; // audit U7 : pas de confirmation avant la fin
    s.attestation = { statut: "Signée tuteur", dateSignature: now(), signataire };
  }),
  enregistrerEvaluation: (stageId: string, ev: Omit<EvaluationStage, "date">) => update((d) => {
    const s = findStage(d, stageId);
    if (!s.evaluation && today() < ouvertureFinStage(s).evaluation) return; // audit U7
    s.evaluation = { ...ev, date: today() };
  }),
  /**
   * Reprise en cours d'année : l'équipe enregistre une étape « faite et validée » hors SupStage
   * (fiche papier, plan, candidatures, évaluation ou visa du tuteur, accord sur le sujet, version du rapport).
   * fait = false annule l'enregistrement.
   */
  faitEtValide: (c: { type: "fiche" | "plan" | "accord" | "cv" | "lm"; etudiantId: string } | { type: "candidatures"; etudiantId: string; nombre: number }
    | { type: "annee"; etudiantId: string; niveau: "DCG1" | "DCG2"; semaines: number }
    | { type: "evaluation" | "visa"; stageId: string } | { type: "version"; etudiantId: string; label: VersionRapport["label"] }, par: string, fait = true) => update((d) => {
    const marque = { le: today(), par };
    if ("stageId" in c) {
      const st = findStage(d, c.stageId);
      if (c.type === "evaluation") {
        if (fait && !st.evaluation) st.evaluation = { competencesTechniques: 0, postureCommunication: 0, autonomie: 0, appreciationGlobale: 0, commentaire: "", date: today(), faitEtValide: marque };
        else if (!fait && st.evaluation?.faitEtValide) st.evaluation = undefined;
      } else {
        st.visaConfidentialite = fait; st.visaConfidentialiteDate = fait ? now() : undefined; st.visaFaitEtValide = fait ? marque : undefined;
      }
      return;
    }
    const e = findEtu(d, c.etudiantId);
    const marquerDoc = (k: "cv" | "lm") => {
      const doc = e[k];
      if (fait) { if (doc.statut !== "Validé") e[k] = { ...doc, statut: "Validé", valideLe: today(), dateDepot: doc.dateDepot ?? today(), faitEtValide: marque }; }
      else if (doc.faitEtValide) e[k] = { statut: "Non déposé", commentaire: doc.commentaire };
    };
    const marquerFiche = () => {
      const f = e.ficheObservation;
      if (fait) { if (f.statut !== "Validé") { f.statut = "Validé"; f.valideLe = today(); f.dateDepot ??= today(); f.faitEtValide = marque; } }
      else if (f.faitEtValide) { f.statut = "Non déposé"; f.valideLe = undefined; f.faitEtValide = undefined; }
    };
    if (c.type === "cv" || c.type === "lm") { marquerDoc(c.type); return; }
    if (c.type === "annee") {
      // Année antérieure validée avant SupStage : stage crédité (attestation vérifiée hors SupStage) ; en DCG 1, aussi CV, LM et fiche d'observation
      d.stages = d.stages.filter((st) => !(st.etudiantId === e.id && st.niveau === c.niveau && st.horsSupStage));
      if (!fait) return;
      const t = today();
      const rentree = Number(t.slice(0, 4)) - (t.slice(5, 7) < "08" ? 1 : 0); // année de la rentrée en cours
      const ecart = (Number(e.promo.slice(3)) || 2) - Number(c.niveau.slice(3)); // 1 = l'an dernier
      const debut = `${rentree - ecart + 1}-06-01`;
      const fin = new Date(new Date(`${debut}T12:00:00Z`).getTime() + (Math.max(1, c.semaines) * 7 - 1) * 864e5).toISOString().slice(0, 10);
      d.stages.push({
        id: uid("s"), etudiantId: e.id, niveau: c.niveau, entreprise: `Stage ${c.niveau.replace("DCG", "DCG ")} (hors SupStage)`, ville: "", secteur: "", missions: "",
        dateDebut: debut, dateFin: fin, semaines: Math.max(1, c.semaines), convention: "Validé", ficheSignaletique: "Validé",
        attestation: { statut: "Validée équipe", dateSignature: t, signataire: `${par} (fait et validé hors SupStage)` },
        pointMiParcours: { fait: true }, visaConfidentialite: true, visaConfidentialiteDate: now(), visaFaitEtValide: marque,
        evaluation: { competencesTechniques: 0, postureCommunication: 0, autonomie: 0, appreciationGlobale: 0, commentaire: "", date: t, faitEtValide: marque },
        horsSupStage: marque,
      });
      if (c.niveau === "DCG1") { marquerDoc("cv"); marquerDoc("lm"); if (ficheRequise(e)) marquerFiche(); }
      return;
    }
    if (c.type === "fiche") {
      const f = e.ficheObservation;
      if (fait) { f.statut = "Validé"; f.valideLe = today(); f.dateDepot ??= today(); f.faitEtValide = marque; }
      else if (f.faitEtValide) { f.statut = "Non déposé"; f.valideLe = undefined; f.faitEtValide = undefined; }
    } else if (c.type === "plan" || c.type === "accord") {
      e.ficheProblematique ??= { plan: [] };
      const f = e.ficheProblematique;
      if (c.type === "plan") {
        if (fait) { f.statutPlan = "Validé"; f.valideLe = today(); f.planFaitEtValide = marque; }
        else if (f.planFaitEtValide) { f.statutPlan = undefined; f.valideLe = undefined; f.planFaitEtValide = undefined; }
      } else {
        f.accordTuteur = fait || undefined;
        f.accordTuteurPar = fait ? `${par} (fait et validé hors SupStage)` : undefined;
        f.accordTuteurLe = fait ? now() : undefined;
      }
    } else if (c.type === "candidatures") {
      e.candidaturesFaitEtValide = fait && c.nombre > 0 ? { ...marque, nombre: c.nombre } : undefined;
    } else if (c.type === "version") {
      const annee = e.promo;
      e.rapport.versions = e.rapport.versions.filter((x) => !(x.label === c.label && (x.annee ?? annee) === annee));
      if (fait) {
        const r = e.rapport;
        e.rapport.versions.push({ id: uid("v"), label: c.label, date: today(), annee, fichier: "Remise hors SupStage", pagesP1: r.partie1.pages, pagesP2: r.partie2.pages, pagesP3: annee === "DCG3" ? r.partie3.pages : 0, pagesAnnexes: 0, checklist: { attestations: false, anonymisation: e.rapport.anonymisation, charteIA: e.rapport.annexeCharteIA }, faitEtValide: marque });
        const ordre = ["V1", "V2", "Définitive"]; const ans = ["DCG1", "DCG2", "DCG3"];
        e.rapport.versions.sort((a, b) => ans.indexOf(a.annee ?? annee) - ans.indexOf(b.annee ?? annee) || ordre.indexOf(a.label) - ordre.indexOf(b.label));
      }
    }
  }),
  setVisaConfidentialite: (stageId: string, visa: boolean) => update((d) => {
    const s = findStage(d, stageId);
    s.visaConfidentialite = visa;
    s.visaConfidentialiteDate = visa ? now() : undefined;
  }),
  enregistrerPointMiParcours: (stageId: string, commentaire: string) => update((d) => {
    findStage(d, stageId).pointMiParcours = { fait: true, date: today(), commentaire };
  }),

  // Conventions de stage (circuit : étudiant → tuteur → établissement)
  creerConvention: (stageId: string, p: Pick<ConventionStage, "horaires" | "gratificationHoraire" | "avantages">) => update((d) => {
    const s = findStage(d, stageId);
    s.conventionDoc = { ...p, reference: `CONV-${s.dateDebut.slice(0, 4)}-${stageId.toUpperCase()}`, dateCreation: now(), signatures: {} };
    s.convention = "Déposé";
  }),
  /** Signature électronique simple : fige le texte à la 1re signature, puis chaîne les empreintes. */
  signerConvention: (stageId: string, role: RoleSignataire, nom: string, qualite: string, email: string, texte: string): boolean => {
    const s0 = getState().stages.find((x) => x.id === stageId);
    if (!s0?.conventionDoc || prochainSignataire(s0) !== role) return false; // ordre du circuit imposé
    if (s0.conventionDoc.empreinteDoc && empreinteDocument(s0.conventionDoc.contenuFige ?? "") !== s0.conventionDoc.empreinteDoc) return false; // document altéré
    update((d) => {
      const s = findStage(d, stageId);
      const c = s.conventionDoc;
      if (!c) return;
      if (!c.contenuFige || Object.keys(c.signatures).length === 0) { c.contenuFige = texte; c.empreinteDoc = empreinteDocument(texte); }
      c.signatures[role] = construireSignature(c, role, nom, qualite, email.trim().toLowerCase(), now());
      if (prochainSignataire(s) === null) s.convention = "Validé";
    });
    return true;
  },
  /** Signature manuscrite : l'équipe coche « convention signée » ; vaut validation au même titre que la signature électronique. */
  validerConventionManuelle: (stageId: string, p: { validePar: string; email?: string; dateSignature?: string; scan?: { fichier: string; chemin?: string; lien?: string } }) => update((d) => {
    const s = findStage(d, stageId);
    const quand = now();
    const m: ConventionManuelle = { valideLe: quand, validePar: p.validePar, email: p.email || undefined, dateSignature: p.dateSignature || undefined };
    if (p.scan) m.scan = { ...p.scan, deposeLe: quand, deposePar: p.validePar };
    s.conventionManuelle = m;
    s.convention = "Validé";
    (s.journalConvention ??= []).push({ date: quand, par: p.validePar, email: p.email || undefined,
      action: `${s.contrat ? "Contrat" : "Convention"} validé${s.contrat ? "" : "e"} : signé${s.contrat ? "" : "e"} à la main${p.dateSignature ? ` le ${p.dateSignature.split("-").reverse().join("/")}` : ""}${p.scan ? ` (copie numérisée : ${p.scan.fichier})` : " (sans copie numérisée)"}` });
  }),
  /** Ajoute ou remplace la copie numérisée d'une convention signée à la main. */
  deposerScanConvention: (stageId: string, scan: { fichier: string; chemin?: string; lien?: string }, par: string, email?: string) => update((d) => {
    const s = findStage(d, stageId);
    if (!s.conventionManuelle) return;
    const remplace = !!s.conventionManuelle.scan;
    s.conventionManuelle.scan = { ...scan, deposeLe: now(), deposePar: par };
    (s.journalConvention ??= []).push({ date: now(), par, email: email || undefined, action: `${remplace ? "Copie numérisée remplacée" : "Copie numérisée ajoutée"} : ${scan.fichier}` });
  }),
  /** Retire la validation manuelle (erreur de saisie) ; la trace est conservée dans le journal. */
  retirerConventionManuelle: (stageId: string, par: string, email?: string) => update((d) => {
    const s = findStage(d, stageId);
    if (!s.conventionManuelle) return;
    s.conventionManuelle = undefined;
    s.convention = !s.conventionDoc ? "Non déposé" : prochainSignataire(s) === null ? "Validé" : "Déposé";
    (s.journalConvention ??= []).push({ date: now(), par, email: email || undefined, action: "Validation manuelle retirée" });
  }),
  annulerConvention: (stageId: string) => update((d) => {
    const s = findStage(d, stageId);
    s.conventionDoc = undefined;
    s.convention = "Non déposé";
  }),

  // Cours UE 13
  majSequence: (seqId: string, patch: Partial<Omit<SequenceCours, "id" | "seances">>) => update((d) => { Object.assign(trouverSeq(d, seqId), patch); }),
  ajouterSequence: (promo: Promo, titre: string) => update((d) => { (d.cours ??= []).push({ id: uid("sq"), promo, titre, objectif: "", seances: [], qcm: [] }); }),
  supprimerSequence: (seqId: string) => update((d) => { d.cours = (d.cours ?? []).filter((q) => q.id !== seqId); }),
  enregistrerSeance: (seqId: string, seance: Seance) => update((d) => {
    const q = trouverSeq(d, seqId);
    const i = q.seances.findIndex((x) => x.id === seance.id);
    if (i >= 0) q.seances[i] = seance; else q.seances.push(seance);
    q.seances.sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));
  }),
  supprimerSeance: (seqId: string, seanceId: string) => update((d) => { const q = trouverSeq(d, seqId); q.seances = q.seances.filter((x) => x.id !== seanceId); }),
  /** Dossier Drive / OneDrive créé pour le devoir d'une séance */
  lierDossierDevoir: (seqId: string, seanceId: string, dossier: DossierDevoir) => update((d) => {
    const x = trouverSeq(d, seqId).seances.find((y) => y.id === seanceId);
    if (x?.devoir) x.devoir.dossier = dossier;
  }),
  enregistrerQcm: (seqId: string, qcm: QuestionQcm[]) => update((d) => { trouverSeq(d, seqId).qcm = qcm; }),
  marquerSeanceVue: (etudiantId: string, seanceId: string, vue: boolean) => update((d) => {
    const e = findEtu(d, etudiantId);
    const sc = (e.suiviCours ??= { vues: [], qcm: {} });
    sc.vues = vue ? [...new Set([...sc.vues, seanceId])] : sc.vues.filter((x) => x !== seanceId);
  }),
  resultatQcm: (etudiantId: string, seqId: string, score: number, total: number, ratees: string[] = []) => update((d) => {
    const e = findEtu(d, etudiantId);
    (e.suiviCours ??= { vues: [], qcm: {} }).qcm[seqId] = { score, total, date: today(), ratees };
  }),
  rendreDevoir: (etudiantId: string, seanceId: string, r: { lien?: string; texte?: string; fichier?: string }) => update((d) => {
    const sc = (findEtu(d, etudiantId).suiviCours ??= { vues: [], qcm: {} });
    (sc.rendus ??= {})[seanceId] = { ...r, date: now(), statut: "Rendu" };
  }),
  corrigerDevoir: (etudiantId: string, seanceId: string, statut: "Validé" | "À revoir", commentaire?: string) => update((d) => {
    const r = findEtu(d, etudiantId).suiviCours?.rendus?.[seanceId];
    if (r) Object.assign(r, { statut, commentaire: commentaire?.trim() || undefined, corrigeLe: now() });
  }),

  // Journal
  ajouterJournal: (etudiantId: string, texte: string, etiquette?: EtiquetteJournal) => update((d) => { findEtu(d, etudiantId).journal.unshift({ id: uid("j"), date: today(), texte, ...(etiquette ? { etiquette } : {}) }); }),
  enregistrerAutoPositionnement: (etudiantId: string, promo: Promo, a: Omit<AutoPositionnement, "date">) => update((d) => {
    const e = findEtu(d, etudiantId);
    (e.autoPositionnement ??= {})[promo] = { ...a, date: today() };
  }),
  etiqueterJournal: (etudiantId: string, id: string, etiquette?: EtiquetteJournal) => update((d) => {
    const j = findEtu(d, etudiantId).journal.find((x) => x.id === id);
    if (j) j.etiquette = etiquette;
  }),
  /** Envoie une entrée étiquetée vers la fiche correspondante (audit P8) : mission (Partie 1), notes de la Partie 2, constat (Partie 3) */
  envoyerJournal: (etudiantId: string, id: string) => update((d) => {
    const e = findEtu(d, etudiantId);
    const j = e.journal.find((x) => x.id === id);
    if (!j?.etiquette || j.envoyeLe) return;
    const date = j.date.split("-").reverse().join("/");
    if (j.etiquette === "partie1") {
      const f = (e.ficheOrganisation ??= { missions: [] });
      // Mission rattachée au stage de l'entrée : celui en cours à cette date, sinon le dernier terminé (l'après-stage DCG 1 se fait en DCG 2)
      const stages = d.stages.filter((st) => st.etudiantId === e.id).sort((a, b) => a.dateDebut.localeCompare(b.dateDebut));
      const st = stages.find((x) => x.dateDebut <= j.date && j.date <= x.dateFin) ?? stages.filter((x) => x.dateFin <= j.date).slice(-1)[0];
      f.missions.push({ id: uid("m"), niveau: st?.niveau ?? e.promo, mission: j.texte, periode: date, competence: "", difficulte: "" });
      f.majLe = today();
    } else if (j.etiquette === "communication") {
      const suivi = (e.suiviRapport ??= {});
      const sp = suivi.partie2 ?? { etat: "a-faire", verifs: {} };
      sp.notes = [sp.notes?.trim(), `${date} : ${j.texte}`].filter(Boolean).join("\n");
      sp.majLe = now();
      suivi.partie2 = sp;
    } else {
      const f = (e.ficheProblematique ??= { plan: [] });
      f.constat = [f.constat?.trim(), `${date} : ${j.texte}`].filter(Boolean).join("\n");
      f.majLe = today();
    }
    j.envoyeLe = today();
  }),
  supprimerJournal: (etudiantId: string, id: string) => update((d) => { const e = findEtu(d, etudiantId); e.journal = e.journal.filter((j) => j.id !== id); }),

  // Rapport
  setPartie: (etudiantId: string, partie: "partie1" | "partie2" | "partie3", patch: Partial<Etudiant["rapport"]["partie1"]>) => update((d) => {
    Object.assign(findEtu(d, etudiantId).rapport[partie], patch);
  }),
  setConformite: (etudiantId: string, patch: Partial<Pick<Etudiant["rapport"], "annexeCharteIA" | "anonymisation">>) => update((d) => {
    Object.assign(findEtu(d, etudiantId).rapport, patch);
  }),
  ajouterProblematique: (etudiantId: string, p: Omit<Problematique, "id" | "statut">) => update((d) => {
    findEtu(d, etudiantId).rapport.problematiques.push({ ...p, id: uid("pb"), statut: "Proposée" });
  }),
  setStatutProblematique: (etudiantId: string, pbId: string, statut: Problematique["statut"], commentaire?: string) => update((d) => {
    const r = findEtu(d, etudiantId).rapport;
    if (statut === "Retenue") r.problematiques.forEach((p) => { if (p.statut === "Retenue") p.statut = "Validée"; });
    const p = r.problematiques.find((x) => x.id === pbId);
    if (p) { p.statut = statut; if (commentaire !== undefined) p.commentaire = commentaire; }
  }),
  supprimerProblematique: (etudiantId: string, pbId: string) => update((d) => {
    const r = findEtu(d, etudiantId).rapport;
    r.problematiques = r.problematiques.filter((p) => p.id !== pbId);
  }),
  retourVersion: (etudiantId: string, versionId: string, retour: RetourVersion | null) => update((d) => {
    const v = findEtu(d, etudiantId).rapport.versions.find((x) => x.id === versionId);
    if (!v) return;
    if (retour) v.retour = retour; else delete v.retour;
  }),
  deposerVersion: (etudiantId: string, v: Omit<VersionRapport, "id" | "date">) => update((d) => {
    const e = findEtu(d, etudiantId);
    // une seule version par libellé ET par année (V1, V2, Définitive) : un nouveau dépôt remplace celui de la même année ;
    // les dépôts de DCG 2 (Parties 1 et 2) restent quand l'élève dépose son rapport complet en DCG 3
    const annee = e.promo;
    e.rapport.versions = e.rapport.versions.filter((x) => !(x.label === v.label && (x.annee ?? annee) === annee));
    e.rapport.versions.push({ ...v, annee, id: uid("v"), date: today() });
    const ordre = ["V1", "V2", "Définitive"]; const ans = ["DCG1", "DCG2", "DCG3"];
    e.rapport.versions.sort((a, b) => ans.indexOf(a.annee ?? annee) - ans.indexOf(b.annee ?? annee) || ordre.indexOf(a.label) - ordre.indexOf(b.label));
    const pages = { partie1: v.pagesP1, partie2: v.pagesP2, partie3: v.pagesP3 };
    // seules les parties attendues cette année et réellement rédigées (au moins une page) passent à « Déposé »
    partiesAttendues(annee).forEach((k) => {
      e.rapport[k].pages = pages[k];
      if (e.rapport[k].statut === "Non déposé" && pages[k] > 0) e.rapport[k].statut = "Déposé";
    });
    e.rapport.annexeCharteIA = v.checklist.charteIA;
    e.rapport.anonymisation = v.checklist.anonymisation;
  }),

  // Checklist guide
  toggleChecklist: (etudiantId: string, itemId: string) => update((d) => {
    const e = findEtu(d, etudiantId);
    e.checklistGuide[itemId] = !e.checklistGuide[itemId];
  }),

  // Plan balisé du rapport : suivi personnel de l'étudiant (état, auto-vérification, notes)
  majSuiviRapport: (etudiantId: string, partieId: string, fn: (sp: SuiviPartie) => void) => update((d) => {
    const e = findEtu(d, etudiantId);
    const suivi = (e.suiviRapport ??= {});
    const sp = structuredClone(suivi[partieId] ?? { etat: "a-faire", verifs: {} }) as SuiviPartie;
    fn(sp);
    sp.majLe = now();
    suivi[partieId] = sp;
  }),
  /** Plan du rapport propre à l'établissement ; null rétablit la trame par défaut */
  majTrameRapport: (trame: TrameRapport | null, auteur: string) => update((d) => {
    const p = structuredClone(parametresDe(d));
    if (trame) p.trameRapport = { ...structuredClone(trame), majLe: now(), majPar: auteur };
    else delete p.trameRapport;
    d.parametres = p;
  }),

  // ---------------- Administration des accès ----------------
  majAcces: (type: TypeCompte, id: string, patch: Partial<AccesUtilisateur>) => update((d) => {
    const k = `${type}:${id}`;
    d.acces[k] = { ...(d.acces[k] ?? { actif: true }), ...patch };
  }),
  inviter: (cles: string[]) => update((d) => {
    const t = now();
    cles.forEach((k) => { d.acces[k] = { ...(d.acces[k] ?? { actif: true }), invitationLe: t }; });
  }),
  ajouterEnseignant: (e: Omit<Enseignant, "id">): string => { const id = uid("t"); update((d) => { d.enseignants.push({ ...e, id }); }); return id; },
  majVisite: (stageId: string, patch: Partial<VisiteStage>) => update((d) => {
    const st = d.stages.find((x) => x.id === stageId); if (!st) return;
    st.visite = { statut: "À planifier", mode: "Sur place", ...st.visite, ...patch };
    if (st.visite.statut === "À planifier" && st.visite.date && st.visite.enseignantId) st.visite.statut = "Planifiée";
  }),
  repartirVisites: () => {
    const props = repartitionVisites(getState());
    update((d) => props.forEach((p) => { const st = d.stages.find((x) => x.id === p.stageId); if (st) st.visite = { statut: "À planifier", mode: "Sur place", ...st.visite, enseignantId: p.enseignantId }; }));
    return props;
  },
  enregistrerCompteRendu: (stageId: string, cr: CompteRenduVisite) => update((d) => {
    const st = d.stages.find((x) => x.id === stageId); if (!st) return;
    st.visite = { statut: "Effectuée", mode: "Sur place", ...st.visite, compteRendu: cr };
    st.visite.statut = "Effectuée"; st.visite.date = cr.date;
  }),
  majEmail: (type: TypeCompte, id: string, email: string) => update((d) => {
    const liste: { id: string; email: string }[] = type === "etudiant" ? d.etudiants : type === "tuteur" ? d.tuteurs : d.enseignants;
    const p = liste.find((x) => x.id === id); if (p) p.email = email.trim().toLowerCase();
  }),
  majEnseignant: (id: string, patch: Partial<Enseignant>) => update((d) => { const e = d.enseignants.find((x) => x.id === id); if (e) Object.assign(e, patch); }),
  ajouterTuteur: (t: Omit<TuteurEntreprise, "id" | "magicToken">): string => { const id = uid("ty"); update((d) => { d.tuteurs.push({ ...t, id, magicToken: `mlk-${jetonAleatoire()}` }); }); return id; },
  importerEtudiants: (rows: Pick<Etudiant, "prenom" | "nom" | "email" | "promo" | "statutInscription" | "alternance">[], journal: Omit<ImportJournal, "date">) => update((d) => {
    rows.forEach((e) => d.etudiants.push({
      id: uid("e"), ...e, cv: { statut: "Non déposé" }, lm: { statut: "Non déposé" },
      ficheObservation: { statut: "Non déposé", intitule: "", qui: "", quoi: "", ou: "", quand: "", comment: "", combien: "", pourquoi: "" },
      rapport: { partie1: { statut: "Non déposé", pages: 0 }, partie2: { statut: "Non déposé", pages: 0 }, partie3: { statut: "Non déposé", pages: 0 }, problematiques: [], versions: [], annexeCharteIA: false, anonymisation: false },
      journal: [], checklistGuide: {},
    }));
    d.imports.unshift({ ...journal, date: now() });
  }),
  importerTuteurs: (rows: Omit<TuteurEntreprise, "id" | "magicToken">[], journal: Omit<ImportJournal, "date">) => update((d) => {
    rows.forEach((t) => d.tuteurs.push({ ...t, id: uid("ty"), magicToken: `mlk-${jetonAleatoire()}` }));
    d.imports.unshift({ ...journal, date: now() });
  }),

  // ---------------- Tutorats ----------------
  setTuteurPedagogique: (etudiantId: string, enseignantId?: string) => update((d) => { findEtu(d, etudiantId).tuteurPedagogiqueId = enseignantId || undefined; visiteurParDefaut(d, etudiantId, enseignantId); }),
  attributionAutomatique: () => {
    const props = attributionAutomatique(getState());
    update((d) => { props.forEach((p) => { findEtu(d, p.etudiantId).tuteurPedagogiqueId = p.enseignantId; visiteurParDefaut(d, p.etudiantId, p.enseignantId); }); });
    return props;
  },

  // ---------------- Soutenances ----------------
  enregistrerSoutenance: (s: Omit<Soutenance, "id"> & { id?: string }) => update((d) => {
    if (s.id) {
      const ex = d.soutenances.find((x) => x.id === s.id);
      if (ex) Object.assign(ex, s);
    } else d.soutenances.push({ ...s, id: uid("so") });
  }),
  supprimerSoutenance: (id: string) => update((d) => { d.soutenances = d.soutenances.filter((x) => x.id !== id); }),
  planifierAutomatiquement: (date: string, heureDebut: string, salle: string) => {
    const s = getState();
    const par = parametresDe(s);
    const creneau = dureeCreneau(par);
    const [hf, mf] = (par.soutenances.heureFin || "18:00").split(":").map(Number);
    const deja = new Set(s.soutenances.map((x) => x.etudiantId));
    const cibles = s.etudiants.filter((e) => e.promo === "DCG3" && !deja.has(e.id));
    const charge = new Map<string, number>();
    s.soutenances.forEach((so) => { [so.juryUE13Id, so.juryTechniqueId].forEach((id) => charge.set(id, (charge.get(id) ?? 0) + 1)); });
    const [h, m] = heureDebut.split(":").map(Number);
    const nouvelles: Soutenance[] = cibles.map((e, i) => {
      const jury = proposerJury(s, e.id, charge);
      charge.set(jury.juryUE13Id, (charge.get(jury.juryUE13Id) ?? 0) + 1);
      charge.set(jury.juryTechniqueId, (charge.get(jury.juryTechniqueId) ?? 0) + 1);
      // créneau = exercice 1 (sujet) + exercice 2 (situation) + pause (paramètres) ; au-delà de l'heure de fin, on passe au jour ouvré suivant
      const parJour = Math.max(1, Math.floor((hf * 60 + mf - (h * 60 + m)) / creneau));
      const minutes = h * 60 + m + (i % parJour) * creneau;
      const heure = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
      return { id: uid("so"), etudiantId: e.id, date: jourOuvre(date, Math.floor(i / parJour)), heure, salle, ...jury };
    });
    update((d) => { d.soutenances.push(...nouvelles); });
    return nouvelles.length;
  },
  enregistrerGrille: (soutenanceId: string, g: Omit<GrilleSoutenance, "date">) => update((d) => {
    const so = d.soutenances.find((x) => x.id === soutenanceId);
    if (so) so.grille = { ...g, date: today() };
  }),

  // ---------------- Guides ----------------
  majDateGuide: (guideId: GuideId, dateId: string, date: string) => update((d) => {
    const g = d.guides.find((x) => x.id === guideId);
    const dt = g?.dates.find((x) => x.id === dateId);
    if (dt) dt.date = date;
    if (guideId === "DCG3" && dateId === "d3-1") d.dateClotureInscriptionsDCG3 = date;
  }),
  // --- Calendrier & paramètres
  majEcheance: (guideId: GuideId, dateId: string, patch: { libelle?: string; date?: string }) => update((d) => {
    const dt = d.guides.find((x) => x.id === guideId)?.dates.find((x) => x.id === dateId);
    if (!dt) return;
    Object.assign(dt, patch);
    if (guideId === "DCG3" && dateId === "d3-1" && patch.date) d.dateClotureInscriptionsDCG3 = patch.date;
  }),
  ajouterEcheance: (guideId: GuideId, libelle: string, date: string) => update((d) => {
    d.guides.find((x) => x.id === guideId)?.dates.push({ id: uid("ech"), libelle, date });
  }),
  supprimerEcheance: (guideId: GuideId, dateId: string) => update((d) => {
    const g = d.guides.find((x) => x.id === guideId);
    if (g) g.dates = g.dates.filter((x) => x.id !== dateId);
  }),
  setClotureDCG3: (date: string) => update((d) => {
    d.dateClotureInscriptionsDCG3 = date;
    const dt = d.guides.find((x) => x.id === "DCG3")?.dates.find((x) => x.id === "d3-1");
    if (dt) dt.date = date;
  }),
  setAnneeUniversitaire: (annee: string) => update((d) => { d.anneeUniversitaire = annee; }),
  /** Dérogation de l'établissement à une règle du référentiel (null : revenir au référentiel) */
  majDerogation: (cle: string, valeur: number | null, motif: string, auteur: string) => update((d) => {
    const p = structuredClone(parametresDe(d));
    const der = { ...(p.derogations ?? {}) };
    if (valeur === null) delete der[cle];
    else der[cle] = { valeur, motif: motif.trim() || undefined, majLe: now(), majPar: auteur };
    p.derogations = Object.keys(der).length ? der : undefined;
    d.parametres = p;
  }),
  /** Liste de référence propre à l'établissement (null : revenir à la liste de SupStage) */
  majListe: <K extends NomListe>(nom: K, valeurs: NonNullable<ListesEtablissement[K]>["valeurs"] | null, auteur: string) => update((d) => {
    const p = structuredClone(parametresDe(d));
    const l: ListesEtablissement = { ...(p.listes ?? {}) };
    if (valeurs === null) delete l[nom];
    else l[nom] = { valeurs, majLe: now(), majPar: auteur } as ListesEtablissement[K];
    p.listes = Object.keys(l).length ? l : undefined;
    d.parametres = p;
  }),
  majParametres: (fn: (p: Parametres) => void) => update((d) => {
    const p = structuredClone(parametresDe(d));
    fn(p);
    d.parametres = p;
  }),
  /** Prépare l'année suivante : toutes les dates du calendrier sont décalées d'un an */
  passerAnneeSuivante: () => update((d) => {
    d.anneeUniversitaire = anneeSuivanteLibelle(d.anneeUniversitaire);
    d.dateClotureInscriptionsDCG3 = decalerAnnee(d.dateClotureInscriptionsDCG3);
    d.guides.forEach((g) => g.dates.forEach((x) => { x.date = decalerAnnee(x.date); }));
    const p = structuredClone(parametresDe(d));
    (["DCG1", "DCG2"] as const).forEach((n) => { p.periodesStage[n] = { debut: decalerAnnee(p.periodesStage[n].debut), fin: decalerAnnee(p.periodesStage[n].fin) }; });
    p.soutenances.dateDebut = decalerAnnee(p.soutenances.dateDebut);
    p.soutenances.dateFin = decalerAnnee(p.soutenances.dateFin);
    d.parametres = p;
    // Cours : la progression est reconduite, dates décalées d'un an
    (d.cours ?? []).forEach((q) => q.seances.forEach((x) => {
      if (x.date) x.date = decalerAnnee(x.date);
      if (x.devoir?.dateLimite) x.devoir.dateLimite = decalerAnnee(x.devoir.dateLimite);
    }));
  }),
  ajouterRessource: (guideId: GuideId, titre: string, url: string) => update((d) => {
    const g = d.guides.find((x) => x.id === guideId);
    if (g) g.ressources = [...(g.ressources ?? []), { id: uid("res"), titre, url }];
  }),
  supprimerRessource: (guideId: GuideId, id: string) => update((d) => {
    const g = d.guides.find((x) => x.id === guideId);
    if (g) g.ressources = (g.ressources ?? []).filter((r) => r.id !== id);
  }),
  ajouterConsigneLocale: (guideId: GuideId, texte: string) => update((d) => { d.guides.find((x) => x.id === guideId)?.consignesLocales.push(texte); }),
  supprimerConsigneLocale: (guideId: GuideId, index: number) => update((d) => { d.guides.find((x) => x.id === guideId)?.consignesLocales.splice(index, 1); }),
  diffuserGuide: (guideId: GuideId, cible: string, auteur: string) => update((d) => {
    d.guides.find((x) => x.id === guideId)?.diffusions.unshift({ date: now(), cible, auteur });
  }),
};
