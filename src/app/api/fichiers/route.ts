// Documents déposés (CV, rapports, attestations…) dans un espace Vercel Blob PRIVÉ.
//   POST   : adresse présignée de dépôt direct navigateur → Blob (5 Mo max., PDF/JPEG/PNG ; Word ou ODT aussi pour le rapport), après
//            vérification des droits et du quota par la base (ue13_peut_deposer_doc).
//   GET    : ?chemin=… ouvre un fichier si la base autorise sa lecture (règles RLS).
//   DELETE : ?chemin=… supprime un fichier si la base l'autorise.
// L'enregistrement après dépôt se fait par /api/fichiers/enregistrer.
import { handleUploadPresigned, type HandleUploadPresignedBody } from "@vercel/blob/client";
import { get, del, issueSignedToken } from "@vercel/blob";
import { emailSession, ipDe } from "@/server/auth";
import { sousIdentite } from "@/server/db";
import { TAILLE_MAX_FICHIER, typesPour, decouperChemin } from "@/server/fichiers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const erreur = (message: string, status = 400) => Response.json({ error: message }, { status });

/** Droits, chemin, taille et quota avant tout dépôt ; renvoie la catégorie ou lève une erreur lisible */
async function controler(req: Request, pathname: string, clientPayload: string | null) {
  const email = await emailSession(req.headers);
  if (!email) throw new Error("Session expirée : reconnectez-vous.");
  const p = decouperChemin(pathname);
  if (!p) throw new Error("Chemin de fichier invalide.");
  let taille = 0;
  try { taille = Number((JSON.parse(clientPayload || "{}") as { taille?: number }).taille) || 0; } catch { /* taille absente */ }
  if (taille <= 0 || taille > TAILLE_MAX_FICHIER) throw new Error("Fichier trop lourd : 5 Mo maximum.");
  const ok = await sousIdentite({ email, ip: ipDe(req.headers) }, async (c) =>
    (await c.query("select ue13_peut_deposer_doc($1, $2, $3) as ok", [p.etab, p.eleve, taille])).rows[0]?.ok === true);
  if (!ok) throw new Error("Dépôt refusé : quota de stockage atteint, dépôt de fichiers désactivé ou droits insuffisants.");
  return p.categorie;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as (HandleUploadPresignedBody | { type: "supstage.verifier"; payload: { pathname: string; clientPayload: string | null } }) | null;
  if (!body) return erreur("Requête illisible.");
  try {
    // Vérification préalable : le navigateur obtient le vrai motif d'un refus (la bibliothèque Blob le masque)
    if (body.type === "supstage.verifier") {
      await controler(req, body.payload.pathname, body.payload.clientPayload);
      return Response.json({ ok: true });
    }
    // Dépôt direct navigateur → Blob par adresse présignée. Le magasin Blob est relié au projet par
    // OIDC (BLOB_STORE_ID) : il n'y a pas de BLOB_READ_WRITE_TOKEN, que l'ancien handleUpload exigeait.
    const reponse = await handleUploadPresigned({
      body: body as HandleUploadPresignedBody, request: req,
      getSignedToken: async (pathname, clientPayload) => {
        const categorie = await controler(req, pathname, clientPayload);
        const contraintes = { allowedContentTypes: typesPour(categorie), maximumSizeInBytes: TAILLE_MAX_FICHIER };
        const token = await issueSignedToken({ pathname, operations: ["put"], validUntil: Date.now() + 10 * 60_000, ...contraintes });
        return { token, urlOptions: { ...contraintes, addRandomSuffix: false, allowOverwrite: false } };
      },
      // Pas de traitement au retour de Blob : l'appli enregistre le fichier juste après le dépôt
    });
    return Response.json(reponse);
  } catch (e) {
    const m = e instanceof Error ? e.message : "Dépôt impossible.";
    if (!/reconnectez|invalide|lourd|refusé/.test(m)) console.error("[fichiers] jeton de dépôt :", e);
    return erreur(m);
  }
}

async function ligne(req: Request, chemin: string) {
  const email = await emailSession(req.headers);
  if (!email) return { email: null, url: null };
  const url = await sousIdentite({ email }, async (c) =>
    (await c.query("select url_blob from ue13_fichiers where chemin = $1", [chemin])).rows[0]?.url_blob as string | undefined);
  return { email, url: url ?? null };
}

export async function GET(req: Request) {
  const chemin = new URL(req.url).searchParams.get("chemin") ?? "";
  const { email, url } = await ligne(req, chemin);
  if (!email) return erreur("Session expirée : reconnectez-vous.", 401);
  if (!url) return erreur("Fichier introuvable ou accès refusé.", 404);
  const r = await get(url, { access: "private" });
  if (!r || r.statusCode !== 200 || !r.stream) return erreur("Fichier introuvable.", 404);
  const nom = chemin.split("/").pop()!.replace(/^\d+-/, "");
  return new Response(r.stream, {
    headers: {
      "content-type": r.blob.contentType ?? "application/octet-stream",
      "content-disposition": `inline; filename*=UTF-8''${encodeURIComponent(nom)}`,
      "x-content-type-options": "nosniff",
      "cache-control": "private, no-store",
    },
  });
}

/** Vérifie l'accès sans télécharger le fichier */
export async function HEAD(req: Request) {
  const { email, url } = await ligne(req, new URL(req.url).searchParams.get("chemin") ?? "");
  return new Response(null, { status: !email ? 401 : url ? 200 : 404 });
}

export async function DELETE(req: Request) {
  const chemin = new URL(req.url).searchParams.get("chemin") ?? "";
  const email = await emailSession(req.headers);
  if (!email) return erreur("Session expirée : reconnectez-vous.", 401);
  const url = await sousIdentite({ email }, async (c) =>
    (await c.query("delete from ue13_fichiers where chemin = $1 returning url_blob", [chemin])).rows[0]?.url_blob as string | undefined);
  if (!url) return erreur("Fichier introuvable ou suppression refusée.", 404);
  await del(url).catch((e) => console.error("[fichiers] suppression Blob :", e));
  return Response.json({ ok: true });
}
