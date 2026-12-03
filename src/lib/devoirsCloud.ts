"use client";
// Dossier de devoir dans le Google Drive / OneDrive de l'enseignant et dépôt direct des élèves
// (côté navigateur). Le serveur fait tout le travail avec le compte relié par l'enseignant :
// voir src/server/cloud.ts. En démonstration, tout est simulé dans le navigateur.
import { useEffect, useState } from "react";
import { getStatutCloud } from "./cloud";
import type { DossierDevoir, Promo } from "./types";
import { promoLabel } from "./rules";

export type ServiceDossier = DossierDevoir["service"];
export const LIBELLE_SERVICE: Record<ServiceDossier, string> = { google_drive: "Google Drive", onedrive: "OneDrive" };
export const EXTENSIONS_RENDU = ".pdf,.doc,.docx,.odt,.ppt,.pptx,.odp,.xls,.xlsx,.ods,.jpg,.jpeg,.png";
export const TAILLE_MAX_RENDU = 20 * 1024 * 1024;

const demo = () => getStatutCloud().etat !== "pret";
const etab = () => { const s = getStatutCloud(); return s.etat === "pret" ? s.etab?.id ?? null : null; };

/** Service de dossiers de devoirs de l'établissement (null : liens de partage ou stockage intégré) */
export function serviceDossiers(): ServiceDossier | null {
  const s = getStatutCloud();
  if (s.etat !== "pret") return "google_drive"; // démonstration : parcours simulé avec Google Drive
  const x = s.etab?.stockage;
  return x === "google_drive" || x === "onedrive" ? x : null;
}

export interface EtatLiaison { service: ServiceDossier | null; configure: boolean; relie: boolean; compte: string | null; charge: boolean }
const CLE_DEMO = "ue13-demo-liaison";
let enCache: EtatLiaison | null = null;
const abonnes = new Set<(e: EtatLiaison) => void>();
const publier = (e: EtatLiaison) => { enCache = e; abonnes.forEach((f) => f(e)); };

export async function rafraichirLiaison(): Promise<EtatLiaison> {
  if (demo()) {
    let compte: string | null = null;
    try { compte = window.localStorage.getItem(CLE_DEMO); } catch { /* ignore */ }
    const e = { service: "google_drive" as const, configure: true, relie: Boolean(compte), compte, charge: true };
    publier(e); return e;
  }
  const id = etab();
  const vide: EtatLiaison = { service: serviceDossiers(), configure: false, relie: false, compte: null, charge: true };
  if (!id || !serviceDossiers()) { publier(vide); return vide; }
  const r = await fetch(`/api/cloud/etat?etab=${encodeURIComponent(id)}`, { credentials: "same-origin" }).catch(() => null);
  const j = r?.ok ? ((await r.json()) as Omit<EtatLiaison, "charge">) : null;
  const e = j ? { ...j, charge: true } : vide;
  publier(e); return e;
}

/** État de la liaison de l'enseignant connecté (chargé une fois, partagé entre composants) */
export function useLiaison(): EtatLiaison {
  const [e, setE] = useState<EtatLiaison>(enCache ?? { service: serviceDossiers(), configure: false, relie: false, compte: null, charge: false });
  useEffect(() => {
    abonnes.add(setE);
    if (!enCache) void rafraichirLiaison();
    return () => { abonnes.delete(setE); };
  }, []);
  return e;
}

/** Relie le compte : départ vers Google / Microsoft, retour sur la page courante */
export function relierCompte() {
  if (demo()) {
    try { window.localStorage.setItem(CLE_DEMO, "prof.demo@gmail.com"); } catch { /* ignore */ }
    void rafraichirLiaison(); return;
  }
  const id = etab(); if (!id) return;
  window.location.href = `/api/cloud/connexion?etab=${encodeURIComponent(id)}&retour=${encodeURIComponent(window.location.pathname)}`;
}

export async function delierCompte(): Promise<void> {
  if (demo()) { try { window.localStorage.removeItem(CLE_DEMO); } catch { /* ignore */ } void rafraichirLiaison(); return; }
  const id = etab(); if (!id) return;
  await fetch(`/api/cloud/etat?etab=${encodeURIComponent(id)}`, { method: "DELETE", credentials: "same-origin" }).catch(() => null);
  await rafraichirLiaison();
}

/** Chemin du dossier : SupStage › <promo — année> › <titre du devoir> */
export const cheminDossier = (promo: Promo, annee: string, titre: string) => [`${promoLabel(promo)} — ${annee}`, titre];

export type ResultatDossier = { ok: true; dossier: DossierDevoir } | { ok: false; message: string; nonRelie?: boolean };

export async function creerDossier(seanceId: string, chemin: string[]): Promise<ResultatDossier> {
  const service = serviceDossiers();
  if (!service) return { ok: false, message: "L'établissement n'utilise ni Google Drive ni OneDrive." };
  if (demo()) {
    if (!enCache?.relie) return { ok: false, message: "Reliez d'abord votre Google Drive.", nonRelie: true };
    return { ok: true, dossier: { service, url: "https://drive.google.com/drive/my-drive", proprietaire: enCache.compte ?? undefined, creeLe: new Date().toISOString() } };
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
  return { ok: true, dossier: { service: j.service ?? service, url: j.url, proprietaire: s.etat === "pret" ? s.email : undefined, creeLe: new Date().toISOString() } };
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
