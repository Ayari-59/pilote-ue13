import "server-only";
// Dossiers de devoirs dans le Google Drive, le OneDrive ou le Nuage (apps.education.fr) d'un
// enseignant. L'établissement choisit les services autorisés ; chaque enseignant relie UNE fois
// celui qu'il préfère (Google / Microsoft : autorisation OAuth « hors connexion » ; Nuage :
// mot de passe d'application). Le serveur garde ce secret, chiffré, dans ue13_liaisons_cloud.
// La liaison « active » de l'enseignant reçoit ses nouveaux dossiers ; les autres restent pour
// ouvrir les rendus des anciens devoirs. Ensuite :
//   • à la création d'un devoir, le serveur crée « SupStage › <promo> › <devoir> » chez lui ;
//   • chaque élève envoie son fichier à SupStage, qui le dépose dans ce dossier au nom de
//     l'enseignant : l'élève n'a besoin d'aucun compte Google ou Microsoft, rien à partager.
// Droits demandés, les plus étroits possibles :
//   • Google : drive.file (uniquement les fichiers et dossiers créés par SupStage) ;
//   • Microsoft : Files.ReadWrite.AppFolder (uniquement le dossier « Applications/SupStage ») ;
//   • Nuage : mot de passe d'application révocable, utilisé seulement dans « SupStage ».
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { requeteServeur } from "./db";
import { urlSite } from "./auth";

export type Service = "google_drive" | "onedrive" | "nuage";
export type ServiceOAuth = Exclude<Service, "nuage">;
/** Ordre d'affichage : le Nuage apps.education.fr (service recommandé) en premier */
export const SERVICES: Service[] = ["nuage", "google_drive", "onedrive"];
export const LIBELLE: Record<Service, string> = { google_drive: "Google Drive", onedrive: "OneDrive", nuage: "Nuage" };
export const estService = (x: unknown): x is Service => SERVICES.includes(x as Service);

const G_ID = () => process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const G_SECRET = () => process.env.GOOGLE_CLIENT_SECRET ?? "";
const M_ID = () => process.env.NEXT_PUBLIC_ONEDRIVE_CLIENT_ID ?? "";
const M_SECRET = () => process.env.ONEDRIVE_CLIENT_SECRET ?? "";
const M_BASE = "https://login.microsoftonline.com/common/oauth2/v2.0";
const G_SCOPES = "openid email https://www.googleapis.com/auth/drive.file";
const M_SCOPES = "openid email profile offline_access Files.ReadWrite.AppFolder";
const GRAPH = "https://graph.microsoft.com/v1.0";
const DRIVE = "https://www.googleapis.com/drive/v3";

export class ErreurCloud extends Error { constructor(m: string, public statut = 400, public code?: string) { super(m); } }

/** Le service est utilisable : identifiant public ET secret serveur présents */
export const serviceConfigure = (s: Service) => (s === "nuage" ? true : s === "google_drive" ? Boolean(G_ID() && G_SECRET()) : Boolean(M_ID() && M_SECRET()));
export const redirection = () => `${urlSite()}/api/cloud/retour`;

/* ---------------- Chiffrement du jeton et état OAuth signé ---------------- */
function cle(usage: string) {
  const s = process.env.UE13_CLE_CLOUD || process.env.BETTER_AUTH_SECRET;
  if (!s) throw new ErreurCloud("Serveur non configuré (secret absent).", 500);
  return createHash("sha256").update(`supstage:${usage}:${s}`).digest();
}
export function chiffrer(t: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", cle("jeton"), iv);
  const ct = Buffer.concat([c.update(t, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), ct].map((b) => b.toString("base64url")).join(".");
}
export function dechiffrer(v: string): string {
  const [iv, tag, ct] = v.split(".").map((x) => Buffer.from(x, "base64url"));
  const d = createDecipheriv("aes-256-gcm", cle("jeton"), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(ct), d.final()]).toString("utf8");
}

/** Jeton signé (HMAC) et horodaté : référence d'un document ou envoi en cours, infalsifiable côté navigateur */
export function signerJeton(usage: string, donnees: object): string {
  const p = Buffer.from(JSON.stringify(donnees)).toString("base64url");
  return `${p}.${createHmac("sha256", cle(`jeton-${usage}`)).update(p).digest("base64url")}`;
}
export function lireJeton<T>(usage: string, v: string): T | null {
  const [p, s] = (v ?? "").split(".");
  if (!p || !s) return null;
  const a = Buffer.from(createHmac("sha256", cle(`jeton-${usage}`)).update(p).digest("base64url")), b = Buffer.from(s);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try { return JSON.parse(Buffer.from(p, "base64url").toString("utf8")) as T; } catch { return null; }
}

export interface EtatOAuth { email: string; etab: string; service: ServiceOAuth; nonce: string; retour: string; exp: number }
const signer = (p: string) => createHmac("sha256", cle("etat")).update(p).digest("base64url");
export function emballerEtat(e: EtatOAuth): string {
  const p = Buffer.from(JSON.stringify(e)).toString("base64url");
  return `${p}.${signer(p)}`;
}
export function deballerEtat(v: string): EtatOAuth | null {
  const [p, s] = v.split(".");
  if (!p || !s) return null;
  const a = Buffer.from(signer(p)), b = Buffer.from(s);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const e = JSON.parse(Buffer.from(p, "base64url").toString("utf8")) as EtatOAuth;
  return e.exp > Date.now() ? e : null;
}

/* ---------------- Autorisation OAuth ---------------- */
export function urlAutorisation(service: ServiceOAuth, etat: string, indice?: string): string {
  const p = new URLSearchParams(service === "google_drive"
    ? { client_id: G_ID(), redirect_uri: redirection(), response_type: "code", scope: G_SCOPES, access_type: "offline", prompt: "consent", include_granted_scopes: "true", state: etat }
    : { client_id: M_ID(), redirect_uri: redirection(), response_type: "code", response_mode: "query", scope: M_SCOPES, prompt: "select_account", state: etat });
  if (indice) p.set("login_hint", indice);
  return service === "google_drive" ? `https://accounts.google.com/o/oauth2/v2/auth?${p}` : `${M_BASE}/authorize?${p}`;
}

interface Jetons { access_token: string; refresh_token?: string; expires_in?: number; id_token?: string; error?: string; error_description?: string }
async function jetons(service: ServiceOAuth, corps: Record<string, string>): Promise<Jetons> {
  const r = await fetch(service === "google_drive" ? "https://oauth2.googleapis.com/token" : `${M_BASE}/token`, {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(service === "google_drive"
      ? { client_id: G_ID(), client_secret: G_SECRET(), ...corps }
      : { client_id: M_ID(), client_secret: M_SECRET(), scope: M_SCOPES, ...corps }),
  });
  const j = (await r.json().catch(() => ({}))) as Jetons;
  if (!r.ok || !j.access_token) {
    const invalide = j.error === "invalid_grant";
    throw new ErreurCloud(invalide
      ? `L'autorisation ${LIBELLE[service]} a expiré ou a été retirée : reliez à nouveau votre compte.`
      : `${LIBELLE[service]} refuse la connexion (${j.error_description || j.error || r.status}).`, invalide ? 409 : 502, invalide ? "non_relie" : undefined);
  }
  return j;
}

const compteDuJeton = (id?: string) => {
  try {
    const c = JSON.parse(Buffer.from((id ?? "").split(".")[1] ?? "", "base64url").toString("utf8")) as Record<string, string>;
    return (c.email || c.preferred_username || c.upn || "").toLowerCase() || null;
  } catch { return null; }
};

/** Échange le code reçu au retour d'autorisation et enregistre la liaison */
export async function terminerLiaison(e: EtatOAuth, code: string): Promise<string | null> {
  const j = await jetons(e.service, { code, grant_type: "authorization_code", redirect_uri: redirection() });
  if (!j.refresh_token) throw new ErreurCloud(`${LIBELLE[e.service]} n'a pas accordé l'accès durable : recommencez et acceptez toutes les autorisations.`, 502);
  const compte = compteDuJeton(j.id_token);
  await enregistrerLiaison(e.etab, e.email, e.service, compte, chiffrer(j.refresh_token));
  cache.set(`${e.etab}|${e.email}|${e.service}`, { valeur: j.access_token, expire: Date.now() + (j.expires_in ?? 3600) * 1000 - 120_000 });
  return compte;
}

/** Enregistre une liaison et en fait le service actif de l'enseignant (une seule active) */
async function enregistrerLiaison(etab: string, email: string, service: Service, compte: string | null, jeton: string, nuage?: { serveur: string; utilisateur: string }) {
  await requeteServeur("update ue13_liaisons_cloud set actif = false where etablissement_id = $1 and email = $2 and service <> $3 and actif", [etab, email, service]);
  await requeteServeur(
    `insert into ue13_liaisons_cloud (etablissement_id, email, service, compte, jeton, serveur, utilisateur, actif) values ($1, $2, $3, $4, $5, $6, $7, true)
     on conflict (etablissement_id, email, service) do update set compte = excluded.compte, jeton = excluded.jeton, serveur = excluded.serveur,
       utilisateur = excluded.utilisateur, racine_id = null, actif = true, lie_le = now()`,
    [etab, email, service, compte, jeton, nuage?.serveur ?? null, nuage?.utilisateur ?? null]);
}

export interface Liaison { etab: string; email: string; service: Service; compte: string | null; racine: string | null; jeton: string; actif: boolean; serveur: string | null; utilisateur: string | null }
const versLiaison = (etab: string, email: string, r: Record<string, string | boolean | null>): Liaison => ({
  etab, email, service: r.service as Service, compte: r.compte as string | null, racine: r.racine_id as string | null, jeton: r.jeton as string,
  actif: Boolean(r.actif), serveur: r.serveur as string | null, utilisateur: r.utilisateur as string | null,
});
const COLONNES = "service, compte, racine_id, jeton, actif, serveur, utilisateur";
export async function liaison(etab: string, email: string, service: Service): Promise<Liaison | null> {
  const { rows } = await requeteServeur(`select ${COLONNES} from ue13_liaisons_cloud where etablissement_id = $1 and email = $2 and service = $3`, [etab, email, service]);
  return rows[0] ? versLiaison(etab, email, rows[0]) : null;
}
/** Toutes les liaisons de l'enseignant (l'active en tête) */
export async function liaisons(etab: string, email: string): Promise<Liaison[]> {
  const { rows } = await requeteServeur(`select ${COLONNES} from ue13_liaisons_cloud where etablissement_id = $1 and email = $2 order by actif desc, lie_le desc`, [etab, email]);
  return rows.map((r) => versLiaison(etab, email, r));
}
/** Reprend un service déjà relié comme service actif */
export async function activer(etab: string, email: string, service: Service): Promise<boolean> {
  if (!(await liaison(etab, email, service))) return false;
  await requeteServeur("update ue13_liaisons_cloud set actif = false where etablissement_id = $1 and email = $2 and service <> $3 and actif", [etab, email, service]);
  await requeteServeur("update ue13_liaisons_cloud set actif = true where etablissement_id = $1 and email = $2 and service = $3", [etab, email, service]);
  return true;
}
export async function delier(etab: string, email: string, service: Service) {
  cache.delete(`${etab}|${email}|${service}`);
  await requeteServeur("delete from ue13_liaisons_cloud where etablissement_id = $1 and email = $2 and service = $3", [etab, email, service]);
}

/** Services que l'établissement autorise (réglage « devoirs ») et service conseillé.
 *  Sans réglage : tous les services ; conseillé = le Nuage apps.education.fr (recommandé). */
export async function reglageServices(etab: string): Promise<{ services: Service[]; defaut: Service | null }> {
  const { rows } = await requeteServeur(
    `select (select data->'parametres'->'devoirs' from ue13_objets where etablissement_id = $1 and collection = 'config' and id = 'general') as devoirs,
            (select stockage from ue13_etablissements where id = $1) as stockage`, [etab]);
  const d = rows[0]?.devoirs as { services?: unknown[]; defaut?: unknown } | null;
  const services = Array.isArray(d?.services) ? SERVICES.filter((s) => d!.services!.includes(s)) : [...SERVICES];
  const voulu = d?.defaut ?? "nuage";
  return { services, defaut: estService(voulu) && services.includes(voulu) ? voulu : services[0] ?? null };
}

const cache = new Map<string, { valeur: string; expire: number }>();
async function jetonAcces(l: Liaison): Promise<string> {
  const k = `${l.etab}|${l.email}|${l.service}`;
  const c = cache.get(k);
  if (c && c.expire > Date.now()) return c.valeur;
  const j = await jetons(l.service as ServiceOAuth, { grant_type: "refresh_token", refresh_token: dechiffrer(l.jeton) });
  cache.set(k, { valeur: j.access_token, expire: Date.now() + (j.expires_in ?? 3600) * 1000 - 120_000 });
  // Microsoft renouvelle le jeton de renouvellement à chaque usage : on garde le plus récent
  if (j.refresh_token) {
    l.jeton = chiffrer(j.refresh_token);
    await requeteServeur("update ue13_liaisons_cloud set jeton = $4 where etablissement_id = $1 and email = $2 and service = $3", [l.etab, l.email, l.service, l.jeton]);
  }
  return j.access_token;
}

async function api(l: Liaison, url: string, init: RequestInit = {}): Promise<Response> {
  const r = await fetch(url, { ...init, headers: { ...(init.headers as Record<string, string>), authorization: `Bearer ${await jetonAcces(l)}` } });
  if (r.status === 401) { cache.delete(`${l.etab}|${l.email}|${l.service}`); throw new ErreurCloud(`Accès ${LIBELLE[l.service]} refusé : reliez à nouveau votre compte.`, 409, "non_relie"); }
  return r;
}
async function json<T>(r: Response, quoi: string): Promise<T> {
  const j = (await r.json().catch(() => ({}))) as T & { error?: { message?: string } | string };
  if (!r.ok) {
    const m = typeof j.error === "string" ? j.error : j.error?.message;
    throw new ErreurCloud(`${quoi} impossible (${m ?? r.status}).`, 502);
  }
  return j;
}

/* ---------------- Nuage apps.education.fr (Nextcloud, WebDAV) ---------------- */
// Pas d'OAuth possible sans le ministère : l'enseignant crée un « mot de passe d'application »
// dans son Nuage (Paramètres › Sécurité) et le colle une fois dans SupStage. Seuls les serveurs
// https://….apps.education.fr sont acceptés (aucune autre adresse ne peut être appelée).
const HOTE_NUAGE = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.apps\.education\.fr$/;
/** Adresse du serveur à partir de ce que colle l'enseignant (une adresse quelconque de son Nuage) */
export function adresseNuage(saisie: string): string {
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(saisie.trim()) ? saisie.trim() : `https://${saisie.trim()}`); }
  catch { throw new ErreurCloud("Adresse du Nuage illisible : copiez l'adresse affichée dans votre navigateur quand vous êtes dans votre Nuage."); }
  const hote = u.hostname.toLowerCase();
  if (!HOTE_NUAGE.test(hote) || (u.port && u.port !== "443")) throw new ErreurCloud("Adresse refusée : seul le Nuage apps.education.fr est accepté (par exemple https://nuage03.apps.education.fr).");
  return `https://${hote}`;
}
const encChemin = (c: string) => c.split("/").map(encodeURIComponent).join("/");
interface SecretNuage { login: string; mdp: string }
const basic = (x: SecretNuage) => `Basic ${Buffer.from(`${x.login}:${x.mdp}`).toString("base64")}`;
const davFichiers = (l: Liaison, chemin = "") => `${adresseNuage(l.serveur ?? "")}/remote.php/dav/files/${encodeURIComponent(l.utilisateur ?? "")}${encChemin(chemin)}`;

async function nuage(l: Liaison, url: string, init: RequestInit = {}): Promise<Response> {
  // l'adresse vient toujours du serveur enregistré (vérifié) : aucune redirection suivie
  if (!url.startsWith(`${adresseNuage(l.serveur ?? "")}/`)) throw new ErreurCloud("Adresse du Nuage invalide.", 500);
  const secret = JSON.parse(dechiffrer(l.jeton)) as SecretNuage;
  const r = await fetch(url, { ...init, redirect: "manual", headers: { ...(init.headers as Record<string, string>), authorization: basic(secret) } });
  if (r.status === 401) throw new ErreurCloud("Le Nuage refuse le mot de passe d'application (révoqué ?) : reliez à nouveau votre Nuage.", 409, "non_relie");
  return r;
}
async function verifNuage(r: Response, quoi: string, ok: number[] = []) {
  if (r.ok || ok.includes(r.status)) return;
  const t = (await r.text().catch(() => "")).match(/<s:message>([^<]*)<\/s:message>/)?.[1];
  throw new ErreurCloud(`${quoi} impossible dans le Nuage (${t ?? r.status}).`, 502);
}

/** Vérifie l'identifiant et le mot de passe d'application, puis enregistre la liaison Nuage */
export async function lierNuage(etab: string, email: string, saisieServeur: string, login: string, mdp: string): Promise<string> {
  const serveur = adresseNuage(saisieServeur);
  login = login.trim(); mdp = mdp.trim();
  if (!login || !mdp) throw new ErreurCloud("Indiquez le nom d'utilisateur et le mot de passe d'application.");
  const r = await fetch(`${serveur}/ocs/v2.php/cloud/user?format=json`, {
    redirect: "manual", headers: { authorization: basic({ login, mdp }), "ocs-apirequest": "true", accept: "application/json" },
  }).catch(() => null);
  if (!r) throw new ErreurCloud("Nuage injoignable : vérifiez l'adresse.", 502);
  if (r.status === 401) throw new ErreurCloud("Nom d'utilisateur ou mot de passe d'application refusé par le Nuage.", 400);
  const j = (await r.json().catch(() => null)) as { ocs?: { data?: { id?: string; email?: string; "display-name"?: string; displayname?: string } } } | null;
  const id = j?.ocs?.data?.id;
  if (!r.ok || !id) throw new ErreurCloud(`Ce serveur ne répond pas comme un Nuage (${r.status}) : vérifiez l'adresse.`, 502);
  const d = j!.ocs!.data!;
  const compte = d.email || d["display-name"] || d.displayname || login;
  await enregistrerLiaison(etab, email, "nuage", compte, chiffrer(JSON.stringify({ login, mdp } satisfies SecretNuage)), { serveur, utilisateur: id });
  return compte;
}

async function dossierNuage(l: Liaison, chemin: string[]): Promise<{ id: string; url: string }> {
  let c = "";
  for (const nom of ["SupStage", ...chemin.map(nomSur)]) {
    c += `/${nom}`;
    // 405 : le dossier existe déjà
    await verifNuage(await nuage(l, davFichiers(l, c), { method: "MKCOL" }), "Création du dossier", [405]);
  }
  return { id: c, url: `${adresseNuage(l.serveur ?? "")}/apps/files/?dir=${encodeURIComponent(c)}` };
}

/* ---------------- Dossiers ---------------- */
/** Nom de fichier ou de dossier accepté par Drive et OneDrive */
export const nomSur = (n: string) => n.replace(/[\\/:*?"<>|#%\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().replace(/[. ]+$/, "").slice(0, 120) || "Sans titre";
const DOSSIER_G = "application/vnd.google-apps.folder";
const q = (s: string) => s.replace(/\\/g, "\\\\").replace(/'/g, "\\'");

async function sousDossierGoogle(l: Liaison, parent: string, nom: string): Promise<{ id: string; url: string }> {
  const rech = new URLSearchParams({ q: `name = '${q(nom)}' and mimeType = '${DOSSIER_G}' and '${parent}' in parents and trashed = false`, fields: "files(id,webViewLink)", spaces: "drive" });
  const t = await json<{ files: { id: string; webViewLink: string }[] }>(await api(l, `${DRIVE}/files?${rech}`), "Recherche du dossier");
  if (t.files[0]) return { id: t.files[0].id, url: t.files[0].webViewLink };
  const c = await json<{ id: string; webViewLink: string }>(await api(l, `${DRIVE}/files?fields=id,webViewLink`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: nom, mimeType: DOSSIER_G, parents: [parent] }),
  }), "Création du dossier");
  return { id: c.id, url: c.webViewLink };
}

async function sousDossierOneDrive(l: Liaison, parent: string, nom: string): Promise<{ id: string; url: string }> {
  const r = await api(l, `${GRAPH}/me/drive/items/${parent}:/${encodeURIComponent(nom)}?$select=id,webUrl,folder`);
  if (r.ok) { const x = (await r.json()) as { id: string; webUrl: string; folder?: unknown }; if (x.folder) return { id: x.id, url: x.webUrl }; }
  else if (r.status !== 404) await json(r, "Recherche du dossier");
  const c = await json<{ id: string; webUrl: string }>(await api(l, `${GRAPH}/me/drive/items/${parent}/children`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: nom, folder: {}, "@microsoft.graph.conflictBehavior": "rename" }),
  }), "Création du dossier");
  return { id: c.id, url: c.webUrl };
}

async function racine(l: Liaison): Promise<string> {
  if (l.racine) return l.racine;
  let id: string;
  if (l.service === "google_drive") id = (await sousDossierGoogle(l, "root", "SupStage")).id;
  // Dossier d'application : « Applications › SupStage » (créé par OneDrive au premier accès)
  else id = (await json<{ id: string }>(await api(l, `${GRAPH}/me/drive/special/approot?$select=id`), "Accès au dossier SupStage")).id;
  await requeteServeur("update ue13_liaisons_cloud set racine_id = $4 where etablissement_id = $1 and email = $2 and service = $3", [l.etab, l.email, l.service, id]);
  l.racine = id;
  return id;
}

/** Crée (ou retrouve) SupStage › <promo> › <devoir> et l'enregistre pour la séance */
export async function creerDossierDevoir(l: Liaison, seanceId: string, chemin: string[]): Promise<{ url: string; service: Service }> {
  const d = l.service === "nuage" ? await dossierNuage(l, chemin) : await dossierOAuth(l, chemin);
  await requeteServeur(
    `insert into ue13_dossiers_devoirs (etablissement_id, seance_id, service, proprietaire, dossier_id, dossier_url) values ($1, $2, $3, $4, $5, $6)
     on conflict (etablissement_id, seance_id) do update set service = excluded.service, proprietaire = excluded.proprietaire,
       dossier_id = excluded.dossier_id, dossier_url = excluded.dossier_url, cree_le = now()`,
    [l.etab, seanceId, l.service, l.email, d.id, d.url]);
  return { url: d.url, service: l.service };
}

/** Crée (ou retrouve) un dossier « SupStage › … » dans le service de la liaison (sans l'enregistrer) */
export const creerDossier = (l: Liaison, chemin: string[]) => (l.service === "nuage" ? dossierNuage(l, chemin) : dossierOAuth(l, chemin));

async function dossierOAuth(l: Liaison, chemin: string[]): Promise<{ id: string; url: string }> {
  const sous = l.service === "google_drive" ? sousDossierGoogle : sousDossierOneDrive;
  let parent = await racine(l);
  let d: { id: string; url: string } | null = null;
  for (const nom of chemin.map(nomSur)) {
    try { d = await sous(l, parent, nom); }
    catch (e) {
      // dossier racine supprimé par l'enseignant : on le recrée une fois
      if (parent !== l.racine || !(e instanceof ErreurCloud)) throw e;
      await requeteServeur("update ue13_liaisons_cloud set racine_id = null where etablissement_id = $1 and email = $2 and service = $3", [l.etab, l.email, l.service]);
      l.racine = null; parent = await racine(l); d = await sous(l, parent, nom);
    }
    parent = d.id;
  }
  return d!;
}

/* ---------------- Dépôt des rendus (envoi en plusieurs morceaux) ---------------- */
export const TAILLE_MAX_RENDU = 20 * 1024 * 1024; // 20 Mo
/** Morceau : multiple de 256 Kio (Google) et de 320 Kio (Microsoft), sous la limite de 4,5 Mo des fonctions Vercel */
export const MORCEAU = 3_932_160;
export const TYPES_RENDU: Record<string, string> = {
  pdf: "application/pdf", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  odt: "application/vnd.oasis.opendocument.text", ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  odp: "application/vnd.oasis.opendocument.presentation", xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ods: "application/vnd.oasis.opendocument.spreadsheet", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png",
};

export async function ouvrirSessionEnvoi(l: Liaison, dossier: string, nom: string, taille: number, type: string): Promise<string> {
  if (l.service === "nuage") {
    // Envoi en morceaux de Nextcloud : dossier temporaire, morceaux, puis assemblage (MOVE)
    const s = `${adresseNuage(l.serveur ?? "")}/remote.php/dav/uploads/${encodeURIComponent(l.utilisateur ?? "")}/supstage-${randomBytes(9).toString("hex")}`;
    await verifNuage(await nuage(l, s, { method: "MKCOL" }), "Préparation de l'envoi");
    return s;
  }
  if (l.service === "google_drive") {
    const r = await api(l, "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id", {
      method: "POST",
      headers: { "content-type": "application/json; charset=UTF-8", "x-upload-content-type": type, "x-upload-content-length": String(taille) },
      body: JSON.stringify({ name: nom, parents: [dossier] }),
    });
    const loc = r.headers.get("location");
    if (!r.ok || !loc) await json(r, "Préparation de l'envoi");
    return loc!;
  }
  const r = await json<{ uploadUrl: string }>(await api(l, `${GRAPH}/me/drive/items/${dossier}:/${encodeURIComponent(nom)}:/createUploadSession`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ item: { "@microsoft.graph.conflictBehavior": "replace", name: nom } }),
  }), "Préparation de l'envoi");
  return r.uploadUrl;
}

/** Envoie un morceau ; renvoie l'identifiant du fichier quand l'envoi est terminé.
 *  cible : chemin final du fichier (Nuage seulement : dossier du devoir + nom). */
export async function envoyerMorceau(l: Liaison, session: string, morceau: ArrayBuffer, debut: number, total: number, cible: string): Promise<string | null> {
  const service = l.service;
  if (service === "nuage") {
    if (!session.startsWith(`${adresseNuage(l.serveur ?? "")}/remote.php/dav/uploads/`)) throw new ErreurCloud("Envoi invalide.", 400);
    await verifNuage(await nuage(l, `${session}/${String(debut).padStart(15, "0")}`, { method: "PUT", body: morceau, headers: { "content-type": "application/octet-stream" } }), "Envoi");
    if (debut + morceau.byteLength < total) return null;
    await verifNuage(await nuage(l, `${session}/.file`, { method: "MOVE", headers: { destination: davFichiers(l, cible), overwrite: "T" } }), "Assemblage du fichier");
    return cible;
  }
  const fin = debut + morceau.byteLength - 1;
  // L'adresse de session porte l'autorisation : aucun jeton n'est envoyé avec les données
  const r = await fetch(session, { method: "PUT", redirect: "manual", body: morceau, headers: { "content-range": `bytes ${debut}-${fin}/${total}` } });
  if (r.status === 308 || r.status === 202) return null;
  if (r.ok) return ((await r.json().catch(() => ({}))) as { id?: string }).id ?? null;
  const t = await r.text().catch(() => "");
  throw new ErreurCloud(`Envoi vers ${LIBELLE[service]} interrompu (${r.status}${t ? " : " + t.slice(0, 120) : ""}).`, 502);
}

export async function supprimerFichierCloud(l: Liaison, id: string) {
  // Google : corbeille (récupérable) ; Microsoft : corbeille OneDrive
  if (l.service === "nuage") await nuage(l, davFichiers(l, id), { method: "DELETE" }).catch(() => undefined); // corbeille du Nuage
  else if (l.service === "google_drive") await api(l, `${DRIVE}/files/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ trashed: true }) }).catch(() => undefined);
  else await api(l, `${GRAPH}/me/drive/items/${id}`, { method: "DELETE" }).catch(() => undefined);
}

export async function lireFichierCloud(l: Liaison, id: string): Promise<Response> {
  const r = l.service === "nuage" ? await nuage(l, davFichiers(l, id))
    : await api(l, l.service === "google_drive" ? `${DRIVE}/files/${id}?alt=media` : `${GRAPH}/me/drive/items/${id}/content`);
  if (!r.ok || !r.body) throw new ErreurCloud(r.status === 404 ? "Fichier introuvable : il a peut-être été supprimé du dossier." : `Lecture impossible (${r.status}).`, r.status === 404 ? 404 : 502);
  return r;
}
