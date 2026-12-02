// Sélecteurs de fichiers Google Drive, OneDrive et Dropbox (niveau 1) : l'utilisateur choisit un fichier
// dans SON espace et l'application récupère un lien de partage. Aucun fichier ne transite par
// l'application, aucune clé secrète : seuls des identifiants publics d'application sont utilisés.
/* eslint-disable @typescript-eslint/no-explicit-any */

export interface FichierChoisi { url: string; nom: string }

const G_CLIENT = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const G_CLE = process.env.NEXT_PUBLIC_GOOGLE_API_KEY ?? "";
const G_APP = process.env.NEXT_PUBLIC_GOOGLE_APP_ID ?? ""; // numéro du projet Google Cloud
const OD_CLIENT = process.env.NEXT_PUBLIC_ONEDRIVE_CLIENT_ID ?? "";
const DB_CLE = process.env.NEXT_PUBLIC_DROPBOX_APP_KEY ?? "";

export const googleDisponible = () => Boolean(G_CLIENT && G_CLE);
export const oneDriveDisponible = () => Boolean(OD_CLIENT);
export const dropboxDisponible = () => Boolean(DB_CLE);

export type ServiceCloud = "google_drive" | "onedrive" | "dropbox";
/** Services dont l'application a été déclarée (identifiants publics présents à la construction) */
export function servicesDisponibles(): ServiceCloud[] {
  return [googleDisponible() && "google_drive", oneDriveDisponible() && "onedrive", dropboxDisponible() && "dropbox"].filter(Boolean) as ServiceCloud[];
}

const scripts = new Map<string, Promise<void>>();
function charger(src: string, attributs: Record<string, string> = {}): Promise<void> {
  if (!scripts.has(src)) {
    scripts.set(src, new Promise((ok, ko) => {
      const s = document.createElement("script");
      s.src = src; s.async = true;
      for (const [k, v] of Object.entries(attributs)) s.setAttribute(k, v);
      s.onload = () => ok(); s.onerror = () => { scripts.delete(src); ko(new Error("Chargement impossible : " + src)); };
      document.head.appendChild(s);
    }));
  }
  return scripts.get(src)!;
}

/* ---------------- Google Drive (Google Picker + Google Identity Services) ---------------- */
let jeton: { valeur: string; expire: number } | null = null;
let clientJeton: any = null;
let attenteJeton: { ok: (t: string) => void; ko: (e: Error) => void } | null = null;

/** À appeler à l'affichage du bouton : les scripts sont prêts au moment du clic (sinon la fenêtre est bloquée). */
export async function prechargerGoogle(): Promise<void> {
  if (!googleDisponible()) return;
  await Promise.all([charger("https://apis.google.com/js/api.js"), charger("https://accounts.google.com/gsi/client")]);
  const w = window as any;
  await new Promise<void>((ok) => w.gapi.load("picker", { callback: ok }));
  clientJeton ??= w.google.accounts.oauth2.initTokenClient({
    client_id: G_CLIENT,
    scope: "https://www.googleapis.com/auth/drive.file",
    callback: (r: any) => {
      if (r?.access_token) { jeton = { valeur: r.access_token, expire: Date.now() + (Number(r.expires_in) || 3600) * 1000 - 60_000 }; attenteJeton?.ok(r.access_token); }
      else attenteJeton?.ko(new Error(r?.error_description || r?.error || "Autorisation refusée"));
      attenteJeton = null;
    },
    error_callback: (e: any) => { attenteJeton?.ko(new Error(e?.type === "popup_closed" ? "Fenêtre Google fermée" : e?.message || "Autorisation Google impossible")); attenteJeton = null; },
  });
}

function obtenirJeton(): Promise<string> {
  if (jeton && jeton.expire > Date.now()) return Promise.resolve(jeton.valeur);
  return new Promise((ok, ko) => { attenteJeton = { ok, ko }; clientJeton.requestAccessToken({ prompt: "" }); });
}

export async function choisirDansGoogleDrive(): Promise<FichierChoisi | null> {
  if (!clientJeton) await prechargerGoogle();
  const token = await obtenirJeton();
  const g = (window as any).google;
  return new Promise((ok) => {
    const vue = new g.picker.DocsView(g.picker.ViewId.DOCS).setIncludeFolders(true).setSelectFolderEnabled(false);
    const b = new g.picker.PickerBuilder()
      .addView(vue)
      .setOAuthToken(token)
      .setDeveloperKey(G_CLE)
      .setLocale("fr")
      .setTitle("Choisir un document dans Google Drive")
      .setCallback((d: any) => {
        const action = d[g.picker.Response.ACTION];
        if (action === g.picker.Action.PICKED) {
          const doc = d[g.picker.Response.DOCUMENTS][0];
          ok({ url: doc[g.picker.Document.URL], nom: doc[g.picker.Document.NAME] });
        } else if (action === g.picker.Action.CANCEL) ok(null);
      });
    if (G_APP) b.setAppId(G_APP);
    b.build().setVisible(true);
  });
}

/* ---------------- OneDrive / SharePoint (sélecteur OneDrive v7.2) ---------------- */
export async function prechargerOneDrive(): Promise<void> {
  if (oneDriveDisponible()) await charger("https://js.live.net/v7.2/OneDrive.js");
}

export async function choisirDansOneDrive(): Promise<FichierChoisi | null> {
  await prechargerOneDrive();
  const od = (window as any).OneDrive;
  return new Promise((ok, ko) => {
    od.open({
      clientId: OD_CLIENT,
      action: "share", // crée un lien de partage en lecture
      multiSelect: false,
      viewType: "files",
      advanced: { redirectUri: process.env.NEXT_PUBLIC_STATIC_SITE ? `${window.location.origin}/?onedrive=1` : `${window.location.origin}/onedrive-retour.html` },
      success: (r: any) => {
        const f = r?.value?.[0];
        if (!f) return ok(null);
        const lien = f.permissions?.[0]?.link?.webUrl ?? f.webUrl;
        ok(lien ? { url: lien, nom: f.name ?? "Document OneDrive" } : null);
      },
      cancel: () => ok(null),
      error: (e: any) => {
        console.error("Sélecteur OneDrive", e);
        const detail = [e?.errorCode, e?.message].filter(Boolean).join(" : ");
        ko(new Error(detail ? `OneDrive : ${detail}` : "Sélecteur OneDrive indisponible"));
      },
    });
  });
}

/* ---------------- Dropbox (Dropbox Chooser) ---------------- */
export async function prechargerDropbox(): Promise<void> {
  if (dropboxDisponible()) await charger("https://www.dropbox.com/static/api/2/dropins.js", { id: "dropboxjs", "data-app-key": DB_CLE });
}

export async function choisirDansDropbox(): Promise<FichierChoisi | null> {
  await prechargerDropbox();
  const db = (window as any).Dropbox;
  if (!db?.choose) throw new Error("Sélecteur Dropbox indisponible");
  return new Promise((ok) => {
    db.choose({
      linkType: "preview", // lien de partage consultable (pas de lien de téléchargement temporaire)
      multiselect: false,
      folderselect: false,
      extensions: [".pdf", ".doc", ".docx", ".odt", ".jpg", ".jpeg", ".png", ".ppt", ".pptx", ".xls", ".xlsx"],
      success: (f: any[]) => ok(f?.[0]?.link ? { url: f[0].link, nom: f[0].name ?? "Document Dropbox" } : null),
      cancel: () => ok(null),
    });
  });
}
