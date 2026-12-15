"use client";
// Rapport de stage envoyé dans le Google Drive / OneDrive / Nuage du tuteur pédagogique (côté
// navigateur). Le serveur dépose le fichier au nom du tuteur avec le compte qu'il a relié pour les
// devoirs : voir src/app/api/rapports. En démonstration, tout est simulé dans le navigateur.
import { useEffect, useState } from "react";
import { getStatutCloud } from "./cloud";
import { LIBELLE_SERVICE, lireDemo, type ServiceDossier } from "./devoirsCloud";
import type { VersionRapport } from "./types";

export const TAILLE_MAX_RAPPORT_DRIVE = 20 * 1024 * 1024;
export interface CibleRapport { service: ServiceDossier; libelle: string; tuteur: string }

const etab = () => { const s = getStatutCloud(); return s.etat === "pret" ? s.etab?.id ?? null : null; };
const demo = () => getStatutCloud().etat !== "pret";

/** Drive / OneDrive / Nuage où partira le rapport de l'élève connecté (null : dépôt dans SupStage) */
export function useCibleRapport(eleveId: string): { cible: CibleRapport | null; charge: boolean } {
  const [e, setE] = useState<{ cible: CibleRapport | null; charge: boolean }>({ cible: null, charge: false });
  useEffect(() => {
    let actif = true;
    void (async () => {
      let cible: CibleRapport | null = null;
      if (demo()) {
        // démonstration : le Drive relié dans le navigateur joue celui du tuteur pédagogique
        const d = lireDemo();
        if (d.actif && d.comptes[d.actif]) cible = { service: d.actif, libelle: LIBELLE_SERVICE[d.actif], tuteur: "votre tuteur pédagogique" };
      } else if (etab()) {
        const r = await fetch(`/api/rapports/cible?etab=${encodeURIComponent(etab()!)}`, { credentials: "same-origin" }).catch(() => null);
        const j = r?.ok ? ((await r.json()) as { service: ServiceDossier | null; libelle?: string; tuteur?: string }) : null;
        if (j?.service) cible = { service: j.service, libelle: j.libelle ?? LIBELLE_SERVICE[j.service], tuteur: j.tuteur || "votre tuteur pédagogique" };
      }
      if (actif) setE({ cible, charge: true });
    })();
    return () => { actif = false; };
  }, [eleveId]);
  return e;
}

/** Lien SupStage vers une version déposée dans le Drive du tuteur (servi après contrôle des droits) */
export const lienRapportCloud = (eleveId: string, version: VersionRapport["label"]) =>
  `/api/rapports/fichier?etab=${encodeURIComponent(etab() ?? "")}&eleve=${encodeURIComponent(eleveId)}&version=${encodeURIComponent(version)}`;

export type ResultatRapport = { ok: true; nom: string; lien?: string } | { ok: false; message: string; sansDrive?: boolean };

/** Envoie le fichier dans le dossier « Rapports de stage » du tuteur pédagogique */
export async function deposerRapportCloud(f: File, version: VersionRapport["label"], eleveId: string, progression: (p: number) => void): Promise<ResultatRapport> {
  if (f.size > TAILLE_MAX_RAPPORT_DRIVE) return { ok: false, message: `Fichier trop lourd (${(f.size / 1024 / 1024).toFixed(1)} Mo) : 20 Mo maximum.` };
  if (!f.size) return { ok: false, message: "Fichier vide." };
  if (demo()) {
    for (const p of [0.3, 0.7, 1]) { await new Promise((ok) => setTimeout(ok, 120)); progression(p); }
    const ext = /\.([a-z0-9]+)$/i.exec(f.name)?.[1] ?? "pdf";
    return { ok: true, nom: `${f.name.replace(/\.[^.]+$/, "")} — ${version}.${ext}` };
  }
  const id = etab();
  const r = await fetch("/api/rapports/depot", {
    method: "POST", headers: { "content-type": "application/json" }, credentials: "same-origin",
    body: JSON.stringify({ etab: id, version, nom: f.name, taille: f.size }),
  }).catch(() => null);
  const j = (await r?.json().catch(() => null)) as { morceau?: number; nom?: string; error?: string; code?: string } | null;
  if (!r?.ok || !j?.morceau) return { ok: false, message: j?.error ?? "Dépôt impossible.", sansDrive: j?.code === "sans_drive" };
  progression(0);
  for (let debut = 0; debut < f.size; debut += j.morceau) {
    const morceau = f.slice(debut, Math.min(debut + j.morceau, f.size));
    let rep: Response | null = null;
    for (let essai = 0; essai < 3 && !rep?.ok; essai++) {
      rep = await fetch(`/api/rapports/depot?etab=${encodeURIComponent(id ?? "")}&version=${encodeURIComponent(version)}&debut=${debut}`, {
        method: "PUT", credentials: "same-origin", headers: { "content-type": "application/octet-stream" }, body: morceau,
      }).catch(() => null);
      if (rep && rep.status < 500) break;
    }
    if (!rep?.ok) {
      const e = (await rep?.json().catch(() => null)) as { error?: string; code?: string } | null;
      return { ok: false, message: e?.error ?? "Envoi interrompu : vérifiez votre connexion et recommencez.", sansDrive: e?.code === "sans_drive" };
    }
    progression(Math.min(1, (debut + morceau.size) / f.size));
  }
  return { ok: true, nom: j.nom ?? f.name, lien: lienRapportCloud(eleveId, version) };
}

/** Crée à l'avance les dossiers « Rapports de stage » (DCG 2 et DCG 3) chez le référent des rapports */
export async function preparerDossiersRapports(): Promise<{ ok: true; dossiers: { promo: string; url: string }[] } | { ok: false; message: string }> {
  if (demo()) {
    await new Promise((ok) => setTimeout(ok, 200));
    return { ok: true, dossiers: [{ promo: "DCG2", url: "https://nuage.apps.education.fr/" }, { promo: "DCG3", url: "https://nuage.apps.education.fr/" }] };
  }
  const r = await fetch("/api/rapports/dossiers", {
    method: "POST", headers: { "content-type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ etab: etab() }),
  }).catch(() => null);
  const j = (await r?.json().catch(() => null)) as { dossiers?: { promo: string; url: string }[]; error?: string } | null;
  if (!r?.ok || !j?.dossiers) return { ok: false, message: j?.error ?? "Création des dossiers impossible : vérifiez votre connexion." };
  return { ok: true, dossiers: j.dossiers };
}
