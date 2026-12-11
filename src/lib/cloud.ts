"use client";
// Mode connecté : connexion par lien ou code e-mail (Better Auth, serveur Vercel) et
// synchronisation des données avec la base Neon. Chaque fiche de l'état (élève, stage,
// candidature…) est une ligne de la table ue13_objets ; le serveur vérifie la session, puis
// la base applique ses règles RLS (voir neon/ et supabase/connexion-app.sql).

import { useSyncExternalStore } from "react";
import { base, type ClientBase, emailConnecte, demanderCode, validerCode, fermerSession } from "./base";
import type { AppState, AccesUtilisateur, TypeCompte, Role, ImportJournal } from "./types";
import { creerEtatVide } from "./seed";
import { definirReferentielPlateforme, ecartsAuReferentiel, listesModifiees, identiteDe, texteDe, remplirModele, TEXTES_DEFAUT } from "./rules";
import { GUIDES_INITIAUX } from "./guides";
import { migrerGuidesFiche, migrerCoursFiche } from "./migrations";
import { activerModeConnecte, remplacerEtat, getState } from "./store";
import { toast } from "@/components/ui";

const CLE_MODE = "ue13-mode";

/** Le site est relié à son serveur (Vercel + Neon) ; sinon : démonstration seule */
export const connexionConfiguree = process.env.NEXT_PUBLIC_MODE_CONNECTE === "1";

/** Le visiteur a choisi la démonstration (données fictives, dans son navigateur) */
function demoChoisie() {
  try { return window.localStorage.getItem(CLE_MODE) === "demo"; } catch { return false; }
}
export function choisirDemo(oui: boolean) {
  try { if (oui) window.localStorage.setItem(CLE_MODE, "demo"); else window.localStorage.removeItem(CLE_MODE); } catch { /* ignore */ }
  window.location.reload();
}

export interface Compte {
  type: TypeCompte; ref_id: string; email: string; actif: boolean; admin: boolean;
  invitation_le: string | null; derniere_connexion: string | null;
}

/** Un établissement auquel l'utilisateur a accès */
export interface EtabCompte { etablissement_id: string; etablissement_nom: string; type: TypeCompte; ref_id: string; admin: boolean }
export interface Etab { id: string; nom: string; stockage: string; quota_mo: number }
const CLE_ETAB = "ue13-etablissement";

export type StatutCloud =
  | { etat: "demo" }
  | { etat: "init" }
  | { etat: "deconnecte"; message?: string }
  | { etat: "sans-compte"; email: string }
  | { etat: "choix-etab"; email: string; etabs: EtabCompte[]; superadmin: boolean }
  | { etat: "chargement" }
  | { etat: "pret"; compte: Compte | null; email: string; etab: Etab | null; etabs: EtabCompte[]; superadmin: boolean }
  | { etat: "erreur"; message: string };

let statut: StatutCloud = { etat: "init" };
const ecouteurs = new Set<() => void>();
const setStatut = (s: StatutCloud) => { statut = s; ecouteurs.forEach((l) => l()); };
export const useStatutCloud = () => useSyncExternalStore(
  (l) => { ecouteurs.add(l); return () => { ecouteurs.delete(l); }; },
  () => statut, () => statut,
);
export const getStatutCloud = () => statut;

let sb: ClientBase | null = null;
let demarre = false;

/** Rôles accessibles pour le compte connecté (null = mode démo, tout est permis) */
export function rolesAutorises(): Role[] | null {
  if (statut.etat !== "pret") return null;
  const c = statut.compte;
  const roles: Role[] = !c ? [] : c.type === "enseignant" ? (c.admin ? ["admin", "equipe"] : ["equipe"]) : [c.type];
  return statut.superadmin ? [...roles, "plateforme"] : roles;
}

/** Client de données (console plateforme, réglages) */
export const clientBase = () => sb;

/** Change d'établissement (personne inscrite dans plusieurs établissements) */
export function choisirEtablissement(id: string | null) {
  try { window.localStorage.setItem(CLE_ETAB, id ?? "-"); } catch { /* ignore */ } // "-" : console plateforme
  const email = statut.etat === "pret" || statut.etat === "choix-etab" ? statut.email : null;
  allerAccueil();
  if (email) void charger(email, false, id ?? "");
}

/** Retour à la page d'accueil (le rôle choisit ensuite le bon espace) */
function allerAccueil() {
  if (process.env.NEXT_PUBLIC_STATIC_SITE) { window.location.hash = ""; return; }
  if (window.location.pathname !== "/") window.history.pushState(null, "", "/"); // usePathname suit pushState
}

// -------------------------------------------------------------------------------------
// Démarrage
// -------------------------------------------------------------------------------------
export function demarrerCloud() {
  if (demarre || typeof window === "undefined") return;
  demarre = true;
  if (!connexionConfiguree || demoChoisie()) { setStatut({ etat: "demo" }); return; }
  activerModeConnecte(creerEtatVide(), synchroniser);
  sb = base;
  // Session expirée pendant le travail : retour à l'écran de connexion
  window.addEventListener("ue13-session-expiree", () => {
    if (statut.etat === "deconnecte") return;
    remplacerEtat(creerEtatVide()); setStatut({ etat: "deconnecte" });
  });
  void (async () => {
    // Lien reçu par e-mail : …/?connexion=<adresse>&code=<6 chiffres>
    const p = new URLSearchParams(window.location.search);
    const lienEmail = p.get("connexion"), lienCode = p.get("code");
    if (lienEmail && lienCode) {
      window.history.replaceState(null, "", window.location.pathname + window.location.hash);
      lienRefuse = await verifierCode(lienEmail, lienCode, false);
    }
    const email = await emailConnecte();
    if (!email) { setStatut(lienRefuse ? { etat: "deconnecte", message: `Le lien de connexion n'a pas fonctionné : ${lienRefuse}` } : { etat: "deconnecte" }); return; }
    await charger(email);
  })();
  // Rafraîchit les données au retour sur l'onglet (travail à plusieurs)
  window.addEventListener("focus", () => {
    if (statut.etat === "pret" && statut.etab && Date.now() - dernierChargement > 60_000 && fileEcriture === 0) void charger(statut.email, true);
  });
}

/** Erreur du lien de connexion reçu par e-mail (affichée sur l'écran de connexion) */
let lienRefuse: string | null = null;

export async function envoyerLien(email: string): Promise<string | null> {
  if (!sb) return "Connexion indisponible.";
  const r = await demanderCode(email.trim().toLowerCase());
  if (r.ok) return null;
  if (r.status === 429) return "Plusieurs codes ont déjà été demandés pour cette adresse. Utilisez le dernier e-mail reçu, ou réessayez dans quelques minutes.";
  if (r.status === 0) return "Connexion internet interrompue.";
  return r.message ?? `Envoi impossible (erreur ${r.status}).`;
}

/** Connexion par le code à 6 chiffres reçu dans l'e-mail (le lien de l'e-mail transmet ce même code) */
export async function verifierCode(email: string, code: string, chargerEnsuite = true): Promise<string | null> {
  if (!sb) return "Connexion indisponible.";
  const otp = code.replace(/\D/g, "");
  if (!/^\d{6}$/.test(otp)) return "Saisissez le code à 6 chiffres reçu par e-mail.";
  const adresse = email.trim().toLowerCase();
  const r = await validerCode(adresse, otp);
  if (!r.ok) {
    if (r.status === 429 || /TOO_MANY/i.test(r.message ?? "")) return "Trop d'essais en peu de temps. Demandez un nouveau code dans quelques minutes.";
    if (r.status === 0) return "Connexion internet interrompue.";
    return "Code incorrect ou expiré. Vérifiez le dernier e-mail reçu, ou demandez un nouveau code.";
  }
  if (chargerEnsuite) await charger(adresse);
  return null;
}

export async function deconnexion() {
  await fermerSession();
  remplacerEtat(creerEtatVide());
  setStatut({ etat: "deconnecte" });
  allerAccueil();
}

// -------------------------------------------------------------------------------------
// Chargement de l'état depuis la base
// -------------------------------------------------------------------------------------
interface Ligne { etablissement_id?: string; collection: string; id: string; etudiant_ref: string | null; tuteur_ref: string | null; data: unknown }
let dernierChargement = 0;
let etabCourant = ""; // établissement des données chargées : toute écriture y est rattachée

async function toutesLesLignes(etab: string): Promise<Ligne[]> {
  const res: Ligne[] = [];
  for (let debut = 0; ; debut += 1000) {
    const { data, error } = await sb!.from("ue13_objets").select("collection,id,etudiant_ref,tuteur_ref,data").eq("etablissement_id", etab).order("collection").order("id").range(debut, debut + 999);
    if (error) throw error;
    res.push(...(data as Ligne[]));
    if (!data || data.length < 1000) return res;
  }
}

async function charger(email: string, silencieux = false, etabForce?: string) {
  if (!sb) return;
  if (!silencieux) setStatut({ etat: "chargement" });
  try {
    const [mc, sa] = await Promise.all([sb.rpc("ue13_mes_comptes"), sb.rpc("ue13_est_superadmin")]);
    if (mc.error) throw mc.error;
    const etabs = (mc.data ?? []) as EtabCompte[];
    const superadmin = sa.data === true;
    // Choix de l'établissement : forcé, mémorisé, ou unique
    let memo = etabForce;
    if (memo === undefined) { try { memo = window.localStorage.getItem(CLE_ETAB) ?? undefined; } catch { /* ignore */ } }
    if (memo === "-") memo = superadmin ? "" : undefined;
    const ids = [...new Set(etabs.map((e) => e.etablissement_id))];
    const etabId = memo && ids.includes(memo) ? memo : ids.length === 1 && memo !== "" ? ids[0] : null;
    if (!etabId) {
      remplacerEtat(creerEtatVide());
      if (superadmin && (ids.length === 0 || memo === "")) {
        etabCourant = "";
        const st = creerEtatVide(); st.session.role = "plateforme"; remplacerEtat(st);
        setStatut({ etat: "pret", compte: null, email, etab: null, etabs, superadmin });
        return;
      }
      if (ids.length === 0) { setStatut({ etat: "sans-compte", email }); return; }
      setStatut({ etat: "choix-etab", email, etabs, superadmin });
      return;
    }
    const infos = await sb.from("ue13_etablissements").select("stockage,quota_mo").eq("id", etabId).maybeSingle();
    const etab: Etab = {
      id: etabId, nom: etabs.find((e) => e.etablissement_id === etabId)!.etablissement_nom,
      stockage: (infos.data as { stockage?: string } | null)?.stockage ?? "supabase", quota_mo: (infos.data as { quota_mo?: number } | null)?.quota_mo ?? 200,
    };
    // Référentiel des règles du diplôme tenu par la plateforme (sans le script SQL : valeurs du code)
    const ref = await sb.from("ue13_referentiel").select("regles").eq("id", "national").maybeSingle();
    definirReferentielPlateforme(ref.error ? null : (ref.data as { regles?: unknown } | null)?.regles);
    const { data: moi, error: e1 } = await sb.rpc("ue13_moi", { etab: etabId });
    if (e1) throw e1;
    const compte = (moi as Compte[] | null)?.[0];
    if (!compte) { remplacerEtat(creerEtatVide()); setStatut({ etat: "sans-compte", email }); return; }
    etabCourant = etabId;
    if (!silencieux) await sb.rpc("ue13_connexion", { etab: etabId });
    const [lignes, comptesRes] = await Promise.all([toutesLesLignes(etabId), sb.from("ue13_comptes").select("*").eq("etablissement_id", etabId)]);
    if (comptesRes.error) throw comptesRes.error;
    const st = construireEtat(lignes, comptesRes.data as Compte[], compte);
    // Fiche d'observation en 3 temps (04/12/2026) : textes enregistrés restés identiques aux versions précédentes
    const migG = migrerGuidesFiche(st.guides); st.guides = migG.guides;
    const migC = migrerCoursFiche(st.cours ?? []); if (st.cours) st.cours = migC.cours;
    // Première connexion de l'équipe : on installe les guides et les paramètres par défaut
    if (compte.type === "enseignant") {
      const manquants: Ligne[] = [];
      if (!lignes.some((l) => l.collection === "guides")) {
        st.guides = structuredClone(GUIDES_INITIAUX);
        st.guides.forEach((g) => manquants.push(versLigne("guides", g)));
      }
      if (!lignes.some((l) => l.collection === "config")) manquants.push(ligneConfig(st));
      st.guides.filter((g) => migG.modifies.includes(g.id)).forEach((g) => manquants.push(versLigne("guides", g)));
      (st.cours ?? []).filter((q) => migC.modifies.includes(q.id)).forEach((q) => manquants.push(versLigne("cours", q)));
      // Renommage « CRM » → « Mes candidatures » dans les guides déjà enregistrés
      st.guides = st.guides.map((g) => {
        const txt = JSON.stringify(g);
        if (!txt.includes("CRM")) return g;
        const corrige = JSON.parse(txt.replace(/dans (le|mon) CRM/g, "dans « Mes candidatures »").replace(/CRM/g, "Mes candidatures"));
        manquants.push(versLigne("guides", corrige));
        return corrige;
      });
      if (manquants.length) {
        const { error } = await sb.from("ue13_objets").upsert(manquants, { onConflict: "etablissement_id,collection,id" });
        if (error) console.warn("Initialisation des guides :", error.message);
      }
    }
    // On garde la page consultée si le rôle reste autorisé
    const avant = getState().session;
    if (silencieux) st.session = avant;
    remplacerEtat(st);
    dernierChargement = Date.now();
    setStatut({ etat: "pret", compte, email, etab, etabs, superadmin });
  } catch (e) {
    const m = e instanceof Error ? e.message : (e as { message?: string })?.message ?? String(e);
    setStatut({ etat: "erreur", message: /ue13_|could not find the function|does not exist|schema cache/i.test(m)
      ? "La base de données n'est pas encore à jour. Exécutez les scripts du dossier neon/ (voir le README), puis rechargez la page."
      : m });
  }
}

const COLLECTIONS = ["enseignants", "tuteurs", "etudiants", "stages", "candidatures", "soutenances", "guides", "cours"] as const;
type Collection = (typeof COLLECTIONS)[number];
type Element = { id: string } & Record<string, unknown>;

function construireEtat(lignes: Ligne[], comptes: Compte[], moi: Compte): AppState {
  const st = creerEtatVide();
  const parCol = st as unknown as Record<Collection, Element[]>;
  for (const l of lignes) {
    if ((COLLECTIONS as readonly string[]).includes(l.collection)) parCol[l.collection as Collection].push(l.data as Element);
    else if (l.collection === "imports") st.imports.push(l.data as ImportJournal);
    else if (l.collection === "config" && l.id === "general") {
      const c = l.data as Partial<Pick<AppState, "anneeUniversitaire" | "dateClotureInscriptionsDCG3" | "parametres">>;
      if (c.parametres) st.parametres = c.parametres;
      if (c.anneeUniversitaire) st.anneeUniversitaire = c.anneeUniversitaire;
      if (c.dateClotureInscriptionsDCG3) st.dateClotureInscriptionsDCG3 = c.dateClotureInscriptionsDCG3;
    }
  }
  // Ordre d'affichage stable : guides dans l'ordre du référentiel, imports du plus récent au plus ancien
  const ordre = GUIDES_INITIAUX.map((g) => g.id);
  st.guides.sort((a, b) => ordre.indexOf(a.id) - ordre.indexOf(b.id));
  st.imports.sort((a, b) => b.date.localeCompare(a.date));
  st.etudiants.sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  for (const c of comptes) {
    st.acces[`${c.type}:${c.ref_id}`] = {
      actif: c.actif, admin: c.admin || undefined,
      invitationLe: c.invitation_le ?? undefined, derniereConnexion: c.derniere_connexion ?? undefined,
    };
  }
  // Session imposée par le compte connecté
  if (moi.type === "enseignant") st.session.role = moi.admin ? "admin" : "equipe";
  if (moi.type === "etudiant") { st.session.role = "etudiant"; st.session.etudiantId = moi.ref_id; }
  if (moi.type === "tuteur") { st.session.role = "tuteur"; st.session.tuteurId = moi.ref_id; }
  st.session.etudiantId ||= st.etudiants[0]?.id ?? "";
  st.session.tuteurId ||= st.tuteurs[0]?.id ?? "";
  return st;
}

// -------------------------------------------------------------------------------------
// Synchronisation : chaque mutation est comparée à l'état précédent, seules les fiches
// modifiées sont envoyées. Les écritures sont mises en file pour garder leur ordre.
// -------------------------------------------------------------------------------------
function versLigne(collection: string, el: object, id?: string): Ligne {
  const e = el as Record<string, unknown>;
  const etu = collection === "etudiants" ? e.id : collection === "stages" || collection === "candidatures" || collection === "soutenances" ? e.etudiantId : null;
  const tut = collection === "tuteurs" ? e.id : collection === "stages" ? e.tuteurId : null;
  return { etablissement_id: etabCourant, collection, id: id ?? String(e.id), etudiant_ref: (etu as string) || null, tuteur_ref: (tut as string) || null, data: el };
}
const ligneConfig = (s: AppState) => versLigne("config", { anneeUniversitaire: s.anneeUniversitaire, dateClotureInscriptionsDCG3: s.dateClotureInscriptionsDCG3, parametres: s.parametres ?? null }, "general");
const idImport = (j: ImportJournal) => `${j.date}|${j.fichier}`;

interface Lot { upserts: Ligne[]; maj: Ligne[]; suppr: { collection: string; id: string }[]; comptes: Record<string, unknown>[]; derogations?: Record<string, unknown> }

function calculerLot(avant: AppState, apres: AppState, equipe: boolean): Lot {
  const lot: Lot = { upserts: [], maj: [], suppr: [], comptes: [] };
  // Dérogations aux règles du diplôme : recopiées sur la fiche de l'établissement pour la console plateforme
  if (JSON.stringify([avant.parametres?.derogations ?? {}, avant.parametres?.listes ?? {}]) !== JSON.stringify([apres.parametres?.derogations ?? {}, apres.parametres?.listes ?? {}])) lot.derogations = resumeDerogations(apres);
  const comptesTouches = new Set<string>();
  for (const col of COLLECTIONS) {
    const a = new Map(((avant[col] ?? []) as unknown as Element[]).map((x) => [x.id, x]));
    const b = new Map(((apres[col] ?? []) as unknown as Element[]).map((x) => [x.id, x]));
    for (const [id, el] of b) {
      const ancien = a.get(id);
      if (ancien && JSON.stringify(ancien) === JSON.stringify(el)) continue;
      const ligne = versLigne(col, el);
      // un élève ou un tuteur ne peut que mettre à jour une fiche existante (sauf ses candidatures)
      if (!ancien || equipe) lot.upserts.push(ligne); else lot.maj.push(ligne);
      if ((col === "etudiants" || col === "tuteurs" || col === "enseignants") && (!ancien || ancien.email !== el.email)) {
        comptesTouches.add(`${col === "etudiants" ? "etudiant" : col === "tuteurs" ? "tuteur" : "enseignant"}:${id}`);
      }
    }
    for (const id of a.keys()) if (!b.has(id)) lot.suppr.push({ collection: col, id });
  }
  const nouveauxImports = apres.imports.filter((j) => !avant.imports.some((x) => idImport(x) === idImport(j)));
  nouveauxImports.forEach((j) => lot.upserts.push(versLigne("imports", j, idImport(j))));
  if (avant.anneeUniversitaire !== apres.anneeUniversitaire || avant.dateClotureInscriptionsDCG3 !== apres.dateClotureInscriptionsDCG3 || JSON.stringify(avant.parametres) !== JSON.stringify(apres.parametres)) lot.upserts.push(ligneConfig(apres));
  // Accès modifiés (activation, droits admin, invitation)
  for (const k of new Set([...Object.keys(avant.acces), ...Object.keys(apres.acces)])) {
    if (JSON.stringify(avant.acces[k]) !== JSON.stringify(apres.acces[k])) comptesTouches.add(k);
  }
  for (const k of comptesTouches) {
    const [type, id] = k.split(":") as [TypeCompte, string];
    const personne = (type === "etudiant" ? apres.etudiants : type === "tuteur" ? apres.tuteurs : apres.enseignants).find((x) => x.id === id);
    if (!personne?.email) continue;
    const ac: AccesUtilisateur = apres.acces[k] ?? { actif: true };
    lot.comptes.push({
      etablissement_id: etabCourant, type, ref_id: id, email: personne.email.trim().toLowerCase(), actif: ac.actif,
      admin: type === "enseignant" && Boolean(ac.admin), invitation_le: ac.invitationLe ?? null,
    });
  }
  return lot;
}

let fileEcriture = 0;
let chaine: Promise<void> = Promise.resolve();
const ecouteursSync = new Set<() => void>();
export const useEcrituresEnCours = () => useSyncExternalStore(
  (l) => { ecouteursSync.add(l); return () => { ecouteursSync.delete(l); }; },
  () => fileEcriture, () => 0,
);
const notifierSync = () => ecouteursSync.forEach((l) => l());

function synchroniser(avant: AppState, apres: AppState) {
  if (!sb || statut.etat !== "pret" || !statut.compte || !etabCourant) return;
  const equipe = statut.compte.type === "enseignant";
  const lot = calculerLot(avant, apres, equipe);
  if (!lot.upserts.length && !lot.maj.length && !lot.suppr.length && !lot.comptes.length && !lot.derogations) return;
  fileEcriture++; notifierSync();
  chaine = chaine.then(async () => {
    try {
      await ecrire(lot);
    } catch (e) {
      const msg = e instanceof Error ? e.message : (e as { message?: string })?.message ?? String(e);
      toast(`Enregistrement refusé par le serveur : ${traduire(msg)}. Les données ont été rechargées.`, "error");
      if (statut.etat === "pret" && statut.etab) await charger(statut.email, true);
    } finally {
      fileEcriture--; notifierSync();
    }
  });
}

async function ecrire(lot: Lot) {
  const s = sb!;
  // les comptes d'abord : un élève importé doit exister avant ses données
  if (lot.comptes.length) {
    const { error } = await s.from("ue13_comptes").upsert(lot.comptes, { onConflict: "etablissement_id,type,ref_id" });
    if (error) throw error;
  }
  for (let i = 0; i < lot.upserts.length; i += 500) {
    const { error } = await s.from("ue13_objets").upsert(lot.upserts.slice(i, i + 500), { onConflict: "etablissement_id,collection,id" });
    if (error) throw error;
  }
  for (const l of lot.maj) {
    const { error } = await s.from("ue13_objets").update({ data: l.data, etudiant_ref: l.etudiant_ref, tuteur_ref: l.tuteur_ref })
      .eq("etablissement_id", etabCourant).eq("collection", l.collection).eq("id", l.id);
    if (error) throw error;
  }
  for (const d of lot.suppr) {
    const { error } = await s.from("ue13_objets").delete().eq("etablissement_id", etabCourant).eq("collection", d.collection).eq("id", d.id);
    if (error) throw error;
  }
  if (lot.derogations) {
    // réservé aux administrateurs ; sans le script neon/30-parametrage.sql la colonne n'existe pas : on n'interrompt rien
    const { error } = await s.from("ue13_etablissements").update({ derogations: lot.derogations }).eq("id", etabCourant);
    if (error) console.warn("Dérogations non transmises à la plateforme :", error.message);
  }
}

/** Ce que la plateforme voit des dérogations : règle, valeur de l'établissement, valeur de référence, motif */
function resumeDerogations(s: AppState): Record<string, unknown> {
  return Object.fromEntries(ecartsAuReferentiel(s.parametres?.derogations).map((e): [string, unknown] => {
    const d = s.parametres?.derogations?.[e.meta.cle];
    return [e.meta.cle, { valeur: e.valeur, reference: e.reference, motif: e.motif ?? null, majLe: d?.majLe ?? null, majPar: d?.majPar ?? null }];
  }).concat(listesModifiees(s.parametres?.listes).map((nom): [string, unknown] => {
    const l = s.parametres?.listes?.[nom];
    return [`liste:${nom}`, { liste: true, elements: l?.valeurs.length ?? 0, majLe: l?.majLe ?? null, majPar: l?.majPar ?? null }];
  })));
}

function traduire(msg: string) {
  if (/row-level security/i.test(msg)) return "droits insuffisants pour cette action";
  if (/ue13_comptes_email|duplicate key/i.test(msg)) return "cette adresse e-mail est déjà utilisée par un autre compte";
  if (/administrateur/i.test(msg)) return msg;
  if (/fetch|network/i.test(msg)) return "connexion internet interrompue";
  return msg;
}

// -------------------------------------------------------------------------------------
// Invitations : le compte est créé dans la base ; on prépare l'e-mail d'invitation dans la
// messagerie de l'administrateur (aucune clé secrète n'est nécessaire côté navigateur).
// -------------------------------------------------------------------------------------
export function preparerEmailInvitation(emails: string[], modeleEtablissement = true): "mail" | "copie" | "aucun" {
  const dest = [...new Set(emails.map((e) => e.trim()).filter(Boolean))];
  if (!dest.length) return "aucun";
  const site = window.location.origin;
  // modèle de l'établissement courant (Réglages › Textes) ; la console plateforme garde le modèle par défaut
  const s = getState();
  const etablissement = identiteDe(s).nom || (statut.etat === "pret" ? statut.etab?.nom : undefined);
  const objet = remplirModele(modeleEtablissement ? texteDe(s, "invitationObjet") : TEXTES_DEFAUT.invitationObjet, { site, etablissement });
  const corps = remplirModele(modeleEtablissement ? texteDe(s, "invitationCorps") : TEXTES_DEFAUT.invitationCorps, { site, etablissement: modeleEtablissement ? etablissement : undefined });
  const url = `mailto:?bcc=${encodeURIComponent(dest.join(","))}&subject=${encodeURIComponent(objet)}&body=${encodeURIComponent(corps)}`;
  if (url.length < 1900) { window.location.href = url; return "mail"; }
  void navigator.clipboard?.writeText(dest.join("; ")).catch(() => undefined);
  return "copie";
}

/** Met à jour les informations de l'établissement courant après un changement de réglage */
export function majEtabCourant(patch: Partial<Etab>) {
  if (statut.etat === "pret" && statut.etab) setStatut({ ...statut, etab: { ...statut.etab, ...patch } });
}
