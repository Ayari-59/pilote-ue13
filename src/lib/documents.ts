"use client";
// Dépôt et consultation des documents : stockage intégré (Supabase Storage) ou lien de partage.
// En démonstration, seul le nom du fichier est conservé.
import { clientSupabase, getStatutCloud } from "./cloud";

export const BUCKET = "ue13-documents";
export const TAILLE_MAX = 5 * 1024 * 1024; // 5 Mo
export const TYPES_ACCEPTES = ["application/pdf", "image/jpeg", "image/png"];
export const ACCEPT = ".pdf,.jpg,.jpeg,.png";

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

export function verifierFichier(f: File): string | null {
  if (!TYPES_ACCEPTES.includes(f.type) && !/\.(pdf|jpe?g|png)$/i.test(f.name)) return "Format refusé : déposez un PDF (ou une photo JPEG / PNG pour une attestation scannée).";
  if (f.size > TAILLE_MAX) return `Fichier trop lourd (${(f.size / 1024 / 1024).toFixed(1)} Mo) : 5 Mo maximum. Compressez le PDF (par ex. « Enregistrer sous… PDF réduit ») ou déposez un lien de partage.`;
  return null;
}

/** Téléverse un fichier dans le dossier de l'élève ; renvoie sa référence ou un message d'erreur */
export async function televerser(f: File, eleveId: string, categorie: string): Promise<RefDocument | string> {
  const st = getStatutCloud(); const sb = clientSupabase();
  if (st.etat !== "pret" || !st.etab || !sb) return { fichier: f.name };
  const err = verifierFichier(f); if (err) return err;
  const chemin = `${st.etab.id}/${eleveId}/${categorie}/${Date.now()}-${nettoyer(f.name)}`;
  const { error } = await sb.storage.from(BUCKET).upload(chemin, f, { contentType: f.type || "application/pdf", upsert: false });
  if (error) {
    if (/row-level security|unauthorized|403/i.test(error.message)) return "Dépôt refusé : quota de stockage de l'établissement atteint ou dépôt de fichiers désactivé. Utilisez un lien de partage ou contactez l'administrateur.";
    if (/size|too large|413/i.test(error.message)) return "Fichier trop lourd : 5 Mo maximum.";
    if (/mime|type/i.test(error.message)) return "Format refusé : PDF, JPEG ou PNG uniquement.";
    return `Dépôt impossible : ${error.message}`;
  }
  return { fichier: f.name, chemin };
}

/** Supprime un ancien fichier remplacé (sans bloquer en cas d'échec) */
export async function supprimerFichier(chemin?: string) {
  const sb = clientSupabase();
  if (!chemin || !sb) return;
  await sb.storage.from(BUCKET).remove([chemin]).catch(() => undefined);
}

export const lienValide = (u: string) => /^https:\/\/[^\s]+\.[^\s]+/i.test(u.trim());

/** Ouvre un document (lien signé valable 5 minutes, ou lien de partage) */
export async function ouvrirDocument(d: { chemin?: string; lien?: string }): Promise<string | null> {
  if (d.lien) { window.open(d.lien, "_blank", "noopener"); return null; }
  const sb = clientSupabase();
  if (!d.chemin || !sb) return "Document non disponible (démonstration).";
  const w = window.open("about:blank", "_blank"); // ouvert tout de suite pour ne pas être bloqué
  const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(d.chemin, 300);
  if (error || !data) { w?.close(); return "Ouverture impossible : fichier introuvable ou accès refusé."; }
  if (w) w.location.href = data.signedUrl; else window.location.href = data.signedUrl;
  return null;
}

/** Volume occupé par l'établissement courant (octets) */
export async function usageStockage(): Promise<number | null> {
  const st = getStatutCloud(); const sb = clientSupabase();
  if (st.etat !== "pret" || !st.etab || !sb) return null;
  const { data, error } = await sb.rpc("ue13_usage_stockage", { etab: st.etab.id });
  if (error) return null;
  const v = Array.isArray(data) ? Object.values((data[0] ?? {}) as Record<string, unknown>)[0] : data;
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : null;
}
