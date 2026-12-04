"use client";
// Dépôt et consultation des documents : stockage intégré (Vercel Blob privé) ou lien de partage.
// En démonstration, seul le nom du fichier est conservé.
import { clientBase, getStatutCloud } from "./cloud";

export const TAILLE_MAX = 5 * 1024 * 1024; // 5 Mo
export const TYPES_ACCEPTES = ["application/pdf", "image/jpeg", "image/png"];
export const ACCEPT = ".pdf,.jpg,.jpeg,.png";
/** Le rapport de stage peut aussi être déposé en Word ou OpenDocument */
export const TYPES_WORD: Record<string, string> = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  doc: "application/msword",
  odt: "application/vnd.oasis.opendocument.text",
};
export const ACCEPT_RAPPORT = ".pdf,.docx,.doc,.odt";
const estWord = (f: File) => /\.(docx?|odt)$/i.test(f.name) || Object.values(TYPES_WORD).includes(f.type);

/** Référence d'un document déposé */
export interface RefDocument { fichier: string; chemin?: string; lien?: string }

export type ModeDepot = "demo" | "fichier" | "lien";
export const LIBELLE_STOCKAGE: Record<string, string> = {
  supabase: "Stockage intégré (PDF ≤ 5 Mo)", lien: "Liens de partage uniquement",
  google_drive: "Google Drive", onedrive: "OneDrive / Teams", dropbox: "Dropbox",
};

export function modeDepot(): ModeDepot {
  const st = getStatutCloud();
  if (st.etat !== "pret" || !st.etab) return "demo";
  return st.etab.stockage === "supabase" ? "fichier" : "lien";
}

const nettoyer = (n: string) => n.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9._-]+/g, "_").slice(-80);

export function verifierFichier(f: File, categorie?: string): string | null {
  if (categorie === "rapport") {
    if (!estWord(f) && f.type !== "application/pdf" && !/\.pdf$/i.test(f.name)) return "Format refusé : déposez votre rapport en PDF, Word (.docx, .doc) ou OpenDocument (.odt).";
  } else if (!TYPES_ACCEPTES.includes(f.type) && !/\.(pdf|jpe?g|png)$/i.test(f.name)) return "Format refusé : déposez un PDF (ou une photo JPEG / PNG pour une attestation scannée).";
  if (f.size > TAILLE_MAX) return `Fichier trop lourd (${(f.size / 1024 / 1024).toFixed(1)} Mo) : 5 Mo maximum. Compressez le PDF (par ex. « Enregistrer sous… PDF réduit ») ou déposez un lien de partage.`;
  return null;
}

/** Téléverse un fichier dans le dossier de l'élève ; renvoie sa référence ou un message d'erreur.
 *  Le fichier part directement du navigateur vers l'espace Vercel Blob privé, avec un jeton
 *  délivré par le serveur après contrôle des droits et du quota ; le serveur l'enregistre ensuite. */
export async function televerser(f: File, eleveId: string, categorie: string): Promise<RefDocument | string> {
  const st = getStatutCloud();
  if (st.etat !== "pret" || !st.etab || !clientBase()) return { fichier: f.name };
  const err = verifierFichier(f, categorie); if (err) return err;
  const chemin = `${st.etab.id}/${eleveId}/${categorie}/${Date.now()}-${nettoyer(f.name)}`;
  const ext = (/\.([a-z]+)$/i.exec(f.name)?.[1] ?? "").toLowerCase();
  const type = categorie === "rapport" && TYPES_WORD[ext] ? TYPES_WORD[ext]
    : f.type || (ext === "pdf" ? "application/pdf" : ext === "png" ? "image/png" : "image/jpeg");
  try {
    const { upload } = await import("@vercel/blob/client");
    const blob = await upload(chemin, f, {
      access: "private", handleUploadUrl: "/api/fichiers", contentType: type,
      clientPayload: JSON.stringify({ taille: f.size }),
    });
    const r = await fetch("/api/fichiers/enregistrer", {
      method: "POST", headers: { "content-type": "application/json" }, credentials: "same-origin",
      body: JSON.stringify({ chemin, url: blob.url, nom: f.name }),
    });
    if (!r.ok) return ((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? `Dépôt impossible (erreur ${r.status}).`;
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    if (/quota|refusé|droits/i.test(m)) return "Dépôt refusé : quota de stockage de l'établissement atteint ou dépôt de fichiers désactivé. Utilisez un lien de partage ou contactez l'administrateur.";
    if (/size|too large|lourd|413/i.test(m)) return "Fichier trop lourd : 5 Mo maximum.";
    if (/content type|mime|type/i.test(m)) return categorie === "rapport" ? "Format refusé : PDF, Word ou OpenDocument uniquement." : "Format refusé : PDF, JPEG ou PNG uniquement.";
    return `Dépôt impossible : ${m}`;
  }
  return { fichier: f.name, chemin };
}

/** Supprime un ancien fichier remplacé (sans bloquer en cas d'échec) */
export async function supprimerFichier(chemin?: string) {
  if (!chemin || !clientBase()) return;
  await fetch(`/api/fichiers?chemin=${encodeURIComponent(chemin)}`, { method: "DELETE", credentials: "same-origin" }).catch(() => undefined);
}

export const lienValide = (u: string) => /^https:\/\/[^\s]+\.[^\s]+/i.test(u.trim());

/** Ouvre un document (fichier servi par le serveur après contrôle des droits, ou lien de partage) */
export async function ouvrirDocument(d: { chemin?: string; lien?: string }): Promise<string | null> {
  if (d.lien) { window.open(d.lien, "_blank", "noopener"); return null; }
  if (!d.chemin || !clientBase()) return "Document non disponible (démonstration).";
  const url = `/api/fichiers?chemin=${encodeURIComponent(d.chemin)}`;
  const w = window.open("about:blank", "_blank"); // ouvert tout de suite pour ne pas être bloqué
  const r = await fetch(url, { method: "HEAD", credentials: "same-origin" }).catch(() => null);
  if (!r || !r.ok) { w?.close(); return "Ouverture impossible : fichier introuvable ou accès refusé."; }
  if (w) { w.opener = null; w.location.href = url; } else window.location.href = url;
  return null;
}

/** Volume occupé par l'établissement courant (octets) */
export async function usageStockage(): Promise<number | null> {
  const st = getStatutCloud(); const sb = clientBase();
  if (st.etat !== "pret" || !st.etab || !sb) return null;
  const { data, error } = await sb.rpc("ue13_usage_stockage", { etab: st.etab.id });
  if (error) return null;
  const v = Array.isArray(data) ? Object.values((data[0] ?? {}) as Record<string, unknown>)[0] : data;
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : null;
}
