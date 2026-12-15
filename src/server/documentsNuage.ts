import "server-only";
// Documents de l'établissement (CV, lettres, conventions, attestations, rapport…) déposés dans le
// Nuage apps.education.fr de l'enseignant référent (mode de stockage « nuage » de l'établissement).
// SupStage dépose le fichier au nom de l'enseignant avec la liaison Nuage qu'il a faite pour les
// devoirs ; rien n'est gardé dans le stockage SupStage. Le document est désigné par une référence
// signée (« cloud:… ») conservée dans la fiche de l'élève : elle ne peut pas être falsifiée.
// Dossier : SupStage › <DCG x — année> › Documents › <NOM Prénom>.
import { emailSession, ipDe } from "./auth";
import { requeteServeur, sousIdentite } from "./db";
import { ErreurCloud, liaison, lireJeton, nomSur, signerJeton, type Liaison } from "./cloud";
import { referentRapports } from "./rapports";

export const PREFIXE = "cloud:";
export const TAILLE_MAX_DOC_NUAGE = 20 * 1024 * 1024; // pas de quota SupStage : jusqu'à 20 Mo
const TYPES: Record<string, string> = {
  pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", doc: "application/msword", odt: "application/vnd.oasis.opendocument.text",
};
/** Type du fichier d'après son extension (Word et OpenDocument : rapport seulement) */
export function typeDocument(nom: string, categorie: string): string | null {
  const ext = /\.([a-z0-9]{2,5})$/i.exec(nom)?.[1]?.toLowerCase() ?? "";
  const t = TYPES[ext];
  if (!t) return null;
  if (["docx", "doc", "odt"].includes(ext) && categorie !== "rapport") return null;
  return t;
}

/** Référence d'un document dans le Nuage du référent */
export interface RefNuage { etab: string; eleve: string; proprio: string; id: string; nom: string; type: string }
/** Envoi en cours (morceaux successifs) */
export interface EnvoiNuage { etab: string; eleve: string; proprio: string; email: string; session: string; cible: string; taille: number; nom: string; type: string; exp: number }

export const signerRef = (r: RefNuage) => PREFIXE + signerJeton("doc", r);
export const lireRef = (v: string) => (v.startsWith(PREFIXE) ? lireJeton<RefNuage>("doc", v.slice(PREFIXE.length)) : null);
export const signerEnvoi = (e: EnvoiNuage) => signerJeton("envoi-doc", e);
export const lireEnvoi = (v: string) => { const e = lireJeton<EnvoiNuage>("envoi-doc", v); return e && e.exp > Date.now() ? e : null; };

/** Personne connectée autorisée sur les documents de cet élève (équipe, l'élève, son tuteur en entreprise) */
export async function droitsDocument(req: Request, etab: string, eleve: string): Promise<{ email: string; equipe: boolean; lui: boolean }> {
  const email = await emailSession(req.headers);
  if (!email) throw new ErreurCloud("Session expirée : reconnectez-vous.", 401);
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(etab) || !/^[A-Za-z0-9_-]{1,64}$/.test(eleve)) throw new ErreurCloud("Document invalide.");
  const r = await sousIdentite({ email, ip: ipDe(req.headers) }, async (c) =>
    (await c.query("select ue13_peut_lire_doc($1, $2) as lire, ue13_est_equipe($1) as equipe, ue13_ref($1, 'etudiant') = $2 as lui", [etab, eleve])).rows[0] as { lire: boolean; equipe: boolean; lui: boolean | null });
  if (!r?.lire) throw new ErreurCloud("Accès refusé.", 403);
  return { email, equipe: Boolean(r.equipe), lui: Boolean(r.lui) };
}

/** Nuage du référent qui reçoit les documents de l'établissement */
export async function nuageReferent(etab: string): Promise<Liaison> {
  const { rows } = await requeteServeur("select stockage from ue13_etablissements where id = $1 and actif", [etab]);
  if (rows[0]?.stockage !== "nuage") throw new ErreurCloud("L'établissement n'a pas choisi le Nuage pour les documents.", 409);
  const ref = await referentRapports(etab);
  if (!ref) throw new ErreurCloud("Aucun enseignant référent n'est choisi pour recevoir les documents (Réglages › Destinataire des rapports de stage).", 409, "sans_referent");
  const l = await liaison(etab, ref.email, "nuage");
  if (!l) throw new ErreurCloud("L'enseignant référent n'a pas encore relié son Nuage (page Cours UE 13) : déposez un lien de partage en attendant.", 409, "non_relie");
  return l;
}

/** Chemin du dossier de l'élève : <DCG x — année> › Documents › <NOM Prénom> */
export async function cheminDocuments(etab: string, eleve: string): Promise<string[]> {
  const { rows } = await requeteServeur(
    `select e.data->>'nom' as nom, e.data->>'prenom' as prenom, e.data->>'promo' as promo,
            (select c.data->>'anneeUniversitaire' from ue13_objets c where c.etablissement_id = $1 and c.collection = 'config' and c.id = 'general') as annee
     from ue13_objets e where e.etablissement_id = $1 and e.collection = 'etudiants' and e.id = $2`, [etab, eleve]);
  const r = rows[0];
  if (!r) throw new ErreurCloud("Étudiant introuvable.", 404);
  const promo = String(r.promo ?? "").replace("DCG", "DCG ");
  return [`${promo}${r.annee ? ` — ${r.annee}` : ""}`, "Documents", nomSur(`${String(r.nom ?? "").toUpperCase()} ${r.prenom ?? ""}`)];
}

const LIBELLES: Record<string, string> = { cv: "CV", lm: "Lettre de motivation", lettre: "Lettre de motivation", convention: "Convention", attestation: "Attestation", rapport: "Rapport" };
/** Nom du fichier dans le Nuage : « CV 2026-12-15 14h32 — mon-cv.pdf » (jamais deux fois le même) */
export function nomDocument(categorie: string, original: string): string {
  const d = new Date();
  const h = d.toLocaleString("sv-SE", { timeZone: "Europe/Paris" }).slice(0, 16).replace(" ", " ").replace(":", "h");
  return nomSur(`${LIBELLES[categorie] ?? categorie} ${h} — ${original}`);
}
