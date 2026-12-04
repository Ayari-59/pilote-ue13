// Documents déposés (CV, rapports, attestations…) dans un espace Vercel Blob PRIVÉ.
//   POST   : jeton de dépôt direct navigateur → Blob (5 Mo max., PDF/JPEG/PNG ; Word ou ODT aussi pour le rapport), après
//            vérification des droits et du quota par la base (ue13_peut_deposer_doc).
//   GET    : ?chemin=… ouvre un fichier si la base autorise sa lecture (règles RLS).
//   DELETE : ?chemin=… supprime un fichier si la base l'autorise.
// L'enregistrement après dépôt se fait par /api/fichiers/enregistrer.
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { get, del } from "@vercel/blob";
import { emailSession, ipDe } from "@/server/auth";
import { sousIdentite } from "@/server/db";
import { TAILLE_MAX_FICHIER, typesPour, decouperChemin } from "@/server/fichiers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const erreur = (message: string, status = 400) => Response.json({ error: message }, { status });

export async function POST(req: Request) {
  const body = (await req.json()) as HandleUploadBody;
  try {
    const reponse = await handleUpload({
      body, request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const email = await emailSession(req.headers);
        if (!email) throw new Error("Session expirée : reconnectez-vous.");
        const p = decouperChemin(pathname);
        if (!p) throw new Error("Chemin de fichier invalide.");
        const taille = Number((JSON.parse(clientPayload || "{}") as { taille?: number }).taille) || 0;
        if (taille <= 0 || taille > TAILLE_MAX_FICHIER) throw new Error("Fichier trop lourd : 5 Mo maximum.");
        const ok = await sousIdentite({ email, ip: ipDe(req.headers) }, async (c) =>
          (await c.query("select ue13_peut_deposer_doc($1, $2, $3) as ok", [p.etab, p.eleve, taille])).rows[0]?.ok === true);
        if (!ok) throw new Error("Dépôt refusé : quota de stockage atteint, dépôt de fichiers désactivé ou droits insuffisants.");
        return {
          allowedContentTypes: typesPour(p.categorie), maximumSizeInBytes: TAILLE_MAX_FICHIER,
          addRandomSuffix: false, allowOverwrite: false, tokenPayload: email,
        };
      },
      // Pas de traitement au retour de Blob : l'appli enregistre le fichier juste après le dépôt
      onUploadCompleted: async () => undefined,
    });
    return Response.json(reponse);
  } catch (e) {
    return erreur(e instanceof Error ? e.message : "Dépôt impossible.");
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
