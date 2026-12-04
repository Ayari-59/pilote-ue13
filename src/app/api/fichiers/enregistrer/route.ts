// Enregistre dans la base un fichier qui vient d'être déposé dans Vercel Blob.
// Le serveur relit la taille et le type réels auprès de Blob (pas ceux annoncés par le
// navigateur) ; si la base refuse (droits, quota), le fichier est aussitôt supprimé.
import { head, del } from "@vercel/blob";
import { emailSession, ipDe } from "@/server/auth";
import { sousIdentite } from "@/server/db";
import { TAILLE_MAX_FICHIER, typesPour, decouperChemin } from "@/server/fichiers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const email = await emailSession(req.headers);
  if (!email) return Response.json({ error: "Session expirée : reconnectez-vous." }, { status: 401 });
  const { chemin, url, nom } = (await req.json().catch(() => ({}))) as { chemin?: string; url?: string; nom?: string };
  const p = decouperChemin(chemin ?? "");
  if (!p || !url) return Response.json({ error: "Dépôt incomplet." }, { status: 400 });
  const info = await head(url).catch(() => null);
  const refuser = async (error: string) => { await del(url).catch(() => undefined); return Response.json({ error }, { status: 400 }); };
  if (!info || info.pathname !== chemin) return refuser("Fichier introuvable dans l'espace de stockage.");
  if (!/\.private\.blob\.vercel-storage\.com$/.test(new URL(info.url).hostname)) return refuser("Le fichier doit être déposé en accès privé.");
  if (info.size > TAILLE_MAX_FICHIER) return refuser("Fichier trop lourd : 5 Mo maximum.");
  if (!typesPour(p.categorie).includes(info.contentType)) return refuser(p.categorie === "rapport" ? "Format refusé : PDF, Word (.docx, .doc) ou OpenDocument (.odt) uniquement." : "Format refusé : PDF, JPEG ou PNG uniquement.");
  try {
    await sousIdentite({ email, ip: ipDe(req.headers) }, (c) => c.query(
      `insert into ue13_fichiers (chemin, etablissement_id, eleve_ref, categorie, nom, type_mime, taille, url_blob)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [chemin, p.etab, p.eleve, p.categorie, (nom ?? p.fichier).slice(0, 200), info.contentType, info.size, info.url]));
  } catch (e) {
    const m = (e as { message?: string }).message ?? "";
    return refuser(/row-level security/i.test(m) ? "Dépôt refusé : quota de stockage de l'établissement atteint ou droits insuffisants." : `Dépôt impossible : ${m}`);
  }
  return Response.json({ ok: true });
}
