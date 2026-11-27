// Sélecteurs de fichiers Google Drive et OneDrive (niveau 1) : l'utilisateur choisit un fichier
// dans SON espace et l'application récupère un lien de partage. Aucun fichier ne transite par
// l'application, aucune clé secrète : seuls des identifiants publics d'application sont utilisés.
/* eslint-disable @typescript-eslint/no-explicit-any */

export interface FichierChoisi { url: string; nom: string }

const G_CLIENT = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const G_CLE = process.env.NEXT_PUBLIC_GOOGLE_API_KEY ?? "";
const G_APP = process.env.NEXT_PUBLIC_GOOGLE_APP_ID ?? ""; // numéro du projet Google Cloud
const OD_CLIENT = process.env.NEXT_PUBLIC_ONEDRIVE_CLIENT_ID ?? "";

export const googleDisponible = () => Boolean(G_CLIENT && G_CLE);
export const oneDriveDisponible = () => Boolean(OD_CLIENT);

const scripts = new Map<string, Promise<void>>();
function charger(src: string): Promise<void> {
  if (!scripts.has(src)) {
    scripts.set(src, new Promise((ok, ko) => {
      const s = document.createElement("script");
      s.src = src; s.async = true;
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
      error: (e: any) => ko(new Error(e?.message || "Sélecteur OneDrive indisponible")),
    });
  });
}
