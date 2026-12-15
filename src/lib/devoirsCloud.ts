"use client";
// Dossier de devoir dans le Google Drive / OneDrive / Nuage de l'enseignant et dépôt direct des élèves
// (côté navigateur). Le serveur fait tout le travail avec le compte relié par l'enseignant :
// voir src/server/cloud.ts. En démonstration, tout est simulé dans le navigateur.
import { useEffect, useState } from "react";
import { getStatutCloud } from "./cloud";
import { getState } from "./store";
import type { DossierDevoir, Promo, ServiceDevoirs } from "./types";
import { parametresDe, promoLabel } from "./rules";

export type ServiceDossier = ServiceDevoirs;
/** Le Nuage apps.education.fr vient en premier : c'est le service recommandé */
export const SERVICES_DOSSIERS: ServiceDossier[] = ["nuage", "google_drive", "onedrive"];
export const SERVICE_RECOMMANDE: ServiceDossier = "nuage";
export const LIBELLE_SERVICE: Record<ServiceDossier, string> = { google_drive: "Google Drive", onedrive: "OneDrive", nuage: "Nuage" };
export const DETAIL_SERVICE: Record<ServiceDossier, string> = {
  google_drive: "Compte Google personnel ou d'établissement",
  onedrive: "Compte Microsoft (OneDrive, Teams)",
  nuage: "Nuage apps.education.fr : service gratuit de l'Éducation nationale, fichiers gardés par le ministère, sans compte Google ni Microsoft",
};
export const EXTENSIONS_RENDU = ".pdf,.doc,.docx,.odt,.ppt,.pptx,.odp,.xls,.xlsx,.ods,.jpg,.jpeg,.png";
export const TAILLE_MAX_RENDU = 20 * 1024 * 1024;

const demo = () => getStatutCloud().etat !== "pret";
const etab = () => { const s = getStatutCloud(); return s.etat === "pret" ? s.etab?.id ?? null : null; };

/** Réglage de l'établissement : services que les enseignants peuvent relier, et celui conseillé */
export function reglageDevoirs(): { services: ServiceDossier[]; defaut: ServiceDossier | null } {
  const r = parametresDe(getState()).devoirs;
  const services = r?.services ? SERVICES_DOSSIERS.filter((x) => r.services.includes(x)) : [...SERVICES_DOSSIERS];
  const voulu = r?.defaut ?? SERVICE_RECOMMANDE;
  return { services, defaut: services.includes(voulu as ServiceDossier) ? (voulu as ServiceDossier) : services[0] ?? null };
}

export interface EtatService { service: ServiceDossier; configure: boolean; relie: boolean; compte: string | null; actif: boolean }
/** Liaisons de l'enseignant connecté ; actif : service où sont créés ses nouveaux dossiers */
export interface EtatLiaison { services: EtatService[]; defaut: ServiceDossier | null; actif: ServiceDossier | null; compte: string | null; relie: boolean; charge: boolean }
const CLE_DEMO = "ue13-demo-liaisons";
const COMPTE_DEMO: Record<ServiceDossier, string> = { google_drive: "prof.demo@gmail.com", onedrive: "prof.demo@outlook.fr", nuage: "prof.demo@ac-lille.fr" };
let enCache: EtatLiaison | null = null;
const abonnes = new Set<(e: EtatLiaison) => void>();
const publier = (e: EtatLiaison) => { enCache = e; abonnes.forEach((f) => f(e)); };
const initial = (charge: boolean): EtatLiaison => {
  const { services, defaut } = reglageDevoirs();
  return { services: services.map((x) => ({ service: x, configure: false, relie: false, compte: null, actif: false })), defaut, actif: null, compte: null, relie: false, charge };
};

type Demo = { actif: ServiceDossier | null; comptes: Partial<Record<ServiceDossier, string>> };
export const lireDemo = (): Demo => { try { return JSON.parse(window.localStorage.getItem(CLE_DEMO) ?? "") as Demo; } catch { return { actif: null, comptes: {} }; } };
const ecrireDemo = (d: Demo) => { try { window.localStorage.setItem(CLE_DEMO, JSON.stringify(d)); } catch { /* ignore */ } };

export async function rafraichirLiaison(): Promise<EtatLiaison> {
  if (demo()) {
    const d = lireDemo();
    const { services, defaut } = reglageDevoirs();
    const actif = d.actif && services.includes(d.actif) && d.comptes[d.actif] ? d.actif : null;
    const e: EtatLiaison = {
      services: services.map((x) => ({ service: x, configure: true, relie: Boolean(d.comptes[x]), compte: d.comptes[x] ?? null, actif: x === actif })),
      defaut, actif, compte: actif ? d.comptes[actif] ?? null : null, relie: Boolean(actif), charge: true,
    };
    publier(e); return e;
  }
  const id = etab();
  if (!id) { const e = initial(true); publier(e); return e; }
  const r = await fetch(`/api/cloud/etat?etab=${encodeURIComponent(id)}`, { credentials: "same-origin" }).catch(() => null);
  const j = r?.ok ? ((await r.json()) as Omit<EtatLiaison, "charge" | "relie">) : null;
  const e: EtatLiaison = j ? { ...j, relie: Boolean(j.actif), charge: true } : initial(true);
  publier(e); return e;
}

/** État des liaisons de l'enseignant connecté (chargé une fois, partagé entre composants) */
export function useLiaison(): EtatLiaison {
  const [e, setE] = useState<EtatLiaison>(enCache ?? initial(false));
  useEffect(() => {
    abonnes.add(setE);
    if (!enCache) void rafraichirLiaison();
    return () => { abonnes.delete(setE); };
  }, []);
  return e;
}
/** L'enseignant a un service actif : les dossiers des devoirs peuvent être créés */
export const dossiersPossibles = () => Boolean(enCache?.actif);

/** Relie Google Drive ou OneDrive : départ vers Google / Microsoft, retour sur la page courante */
export function relierCompte(service: "google_drive" | "onedrive") {
  if (demo()) { const d = lireDemo(); ecrireDemo({ actif: service, comptes: { ...d.comptes, [service]: COMPTE_DEMO[service] } }); void rafraichirLiaison(); return; }
  const id = etab(); if (!id) return;
  window.location.href = `/api/cloud/connexion?etab=${encodeURIComponent(id)}&service=${service}&retour=${encodeURIComponent(window.location.pathname)}`;
}

/** Relie le Nuage apps.education.fr avec un mot de passe d'application */
export async function relierNuage(serveur: string, identifiant: string, motDePasse: string): Promise<{ ok: true; compte: string } | { ok: false; message: string }> {
  if (!/(^|\.|\/\/)[a-z0-9-]+(\.[a-z0-9-]+)*\.apps\.education\.fr(\/|$)/i.test(serveur.trim())) return { ok: false, message: "Adresse refusée : seul le Nuage apps.education.fr est accepté (par exemple https://nuage03.apps.education.fr)." };
  if (!identifiant.trim() || !motDePasse.trim()) return { ok: false, message: "Indiquez le nom d'utilisateur et le mot de passe d'application." };
  if (demo()) { const d = lireDemo(); ecrireDemo({ actif: "nuage", comptes: { ...d.comptes, nuage: COMPTE_DEMO.nuage } }); await rafraichirLiaison(); return { ok: true, compte: COMPTE_DEMO.nuage }; }
  const r = await fetch("/api/cloud/nuage", {
    method: "POST", headers: { "content-type": "application/json" }, credentials: "same-origin",
    body: JSON.stringify({ etab: etab(), serveur, identifiant, motDePasse }),
  }).catch(() => null);
  const j = (await r?.json().catch(() => null)) as { compte?: string; error?: string } | null;
  if (!r?.ok || !j?.compte) return { ok: false, message: j?.error ?? "Liaison impossible : vérifiez votre connexion." };
  await rafraichirLiaison();
  return { ok: true, compte: j.compte };
}

/** Reprend un service déjà relié pour les nouveaux devoirs */
export async function choisirService(service: ServiceDossier): Promise<void> {
  if (demo()) { const d = lireDemo(); ecrireDemo({ ...d, actif: service }); await rafraichirLiaison(); return; }
  const id = etab(); if (!id) return;
  await fetch("/api/cloud/etat", { method: "PUT", headers: { "content-type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ etab: id, service }) }).catch(() => null);
  await rafraichirLiaison();
}

export async function delierCompte(service: ServiceDossier): Promise<void> {
  if (demo()) { const d = lireDemo(); const c = { ...d.comptes }; delete c[service]; ecrireDemo({ actif: d.actif === service ? null : d.actif, comptes: c }); await rafraichirLiaison(); return; }
  const id = etab(); if (!id) return;
  await fetch(`/api/cloud/etat?etab=${encodeURIComponent(id)}&service=${service}`, { method: "DELETE", credentials: "same-origin" }).catch(() => null);
  await rafraichirLiaison();
}

/** Chemin du dossier : SupStage › <promo — année> › <titre du devoir> */
export const cheminDossier = (promo: Promo, annee: string, titre: string) => [`${promoLabel(promo)} — ${annee}`, titre];

export type ResultatDossier = { ok: true; dossier: DossierDevoir } | { ok: false; message: string; nonRelie?: boolean };

export async function creerDossier(seanceId: string, chemin: string[]): Promise<ResultatDossier> {
  const service = enCache?.actif ?? null;
  if (demo()) {
    if (!service) return { ok: false, message: "Reliez d'abord votre Nuage, Google Drive ou OneDrive.", nonRelie: true };
    const url = { google_drive: "https://drive.google.com/drive/my-drive", onedrive: "https://onedrive.live.com/", nuage: "https://nuage.apps.education.fr/" }[service];
    return { ok: true, dossier: { service, url, proprietaire: enCache?.compte ?? undefined, creeLe: new Date().toISOString() } };
  }
  const r = await fetch("/api/devoirs/dossier", {
    method: "POST", headers: { "content-type": "application/json" }, credentials: "same-origin",
    body: JSON.stringify({ etab: etab(), seanceId, chemin }),
  }).catch(() => null);
  const j = (await r?.json().catch(() => null)) as { url?: string; service?: ServiceDossier; error?: string; code?: string } | null;
  if (!r?.ok || !j?.url) {
    if (j?.code === "non_relie") void rafraichirLiaison();
    return { ok: false, message: j?.error ?? "Création du dossier impossible.", nonRelie: j?.code === "non_relie" };
  }
  const s = getStatutCloud();
  return { ok: true, dossier: { service: j.service ?? service ?? "google_drive", url: j.url, proprietaire: s.etat === "pret" ? s.email : undefined, creeLe: new Date().toISOString() } };
}

/** Lien SupStage vers le rendu déposé (servi après contrôle des droits) */
export const lienRendu = (seanceId: string, eleveId: string) =>
  `/api/devoirs/fichier?etab=${encodeURIComponent(etab() ?? "")}&seance=${encodeURIComponent(seanceId)}&eleve=${encodeURIComponent(eleveId)}`;

/** Envoie le fichier de l'élève dans le dossier du devoir ; renvoie le nom donné au fichier ou un message d'erreur */
export async function deposerRendu(f: File, seanceId: string, eleveId: string, progression: (p: number) => void): Promise<{ ok: true; nom: string; lien?: string } | { ok: false; message: string }> {
  if (!/\.(pdf|docx?|odt|pptx?|odp|xlsx?|ods|jpe?g|png)$/i.test(f.name)) return { ok: false, message: "Format refusé : PDF, Word, PowerPoint, Excel, OpenDocument, JPEG ou PNG." };
  if (f.size > TAILLE_MAX_RENDU) return { ok: false, message: `Fichier trop lourd (${(f.size / 1024 / 1024).toFixed(1)} Mo) : 20 Mo maximum.` };
  if (!f.size) return { ok: false, message: "Fichier vide." };
  if (demo()) {
    for (const p of [0.3, 0.7, 1]) { await new Promise((ok) => setTimeout(ok, 150)); progression(p); }
    return { ok: true, nom: f.name };
  }
  const id = etab();
  const r = await fetch("/api/devoirs/depot", {
    method: "POST", headers: { "content-type": "application/json" }, credentials: "same-origin",
    body: JSON.stringify({ etab: id, seanceId, nom: f.name, taille: f.size }),
  }).catch(() => null);
  const j = (await r?.json().catch(() => null)) as { morceau?: number; nom?: string; error?: string } | null;
  if (!r?.ok || !j?.morceau) return { ok: false, message: j?.error ?? "Dépôt impossible." };
  progression(0);
  for (let debut = 0; debut < f.size; debut += j.morceau) {
    const morceau = f.slice(debut, Math.min(debut + j.morceau, f.size));
    let rep: Response | null = null;
    for (let essai = 0; essai < 3 && !rep?.ok; essai++) {
      rep = await fetch(`/api/devoirs/depot?etab=${encodeURIComponent(id ?? "")}&seance=${encodeURIComponent(seanceId)}&debut=${debut}`, {
        method: "PUT", credentials: "same-origin", headers: { "content-type": "application/octet-stream" }, body: morceau,
      }).catch(() => null);
      if (rep && rep.status < 500) break; // erreur définitive : inutile de réessayer
    }
    if (!rep?.ok) return { ok: false, message: ((await rep?.json().catch(() => null)) as { error?: string } | null)?.error ?? "Envoi interrompu : vérifiez votre connexion et recommencez." };
    progression(Math.min(1, (debut + morceau.size) / f.size));
  }
  return { ok: true, nom: j.nom ?? f.name, lien: lienRendu(seanceId, eleveId) };
}
