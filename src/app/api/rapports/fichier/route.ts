// Ouverture d'une version du rapport déposée dans le Drive / OneDrive / Nuage du tuteur pédagogique,
// servie par SupStage : l'équipe de l'établissement (enseignants, jury) et l'élève lui-même.
//   GET ?etab=&eleve=&version=
import { personne, reponseErreur } from "@/server/acces";
import { requeteServeur } from "@/server/db";
import { ErreurCloud, lireFichierCloud, liaison, type Service } from "@/server/cloud";
import { estVersion } from "@/server/rapports";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  try {
    const u = new URL(req.url);
    const p = await personne(req, u.searchParams.get("etab"));
    const eleve = u.searchParams.get("eleve") ?? "", version = u.searchParams.get("version");
    if (!p.equipe && p.eleve !== eleve) throw new ErreurCloud("Accès refusé.", 403);
    if (!estVersion(version)) throw new ErreurCloud("Version inconnue.");
    const { rows } = await requeteServeur(
      "select nom, type_mime, fichier_id, service, proprietaire from ue13_rapports_cloud where etablissement_id = $1 and eleve_ref = $2 and version = $3 and fichier_id is not null",
      [p.etab, eleve, version]);
    const r = rows[0];
    if (!r) throw new ErreurCloud("Fichier introuvable.", 404);
    const l = await liaison(p.etab, r.proprietaire, r.service as Service);
    if (!l) throw new ErreurCloud("Le compte du tuteur pédagogique qui a reçu ce rapport n'est plus relié.", 409);
    const f = await lireFichierCloud(l, r.fichier_id);
    return new Response(f.body, {
      headers: {
        "content-type": r.type_mime ?? f.headers.get("content-type") ?? "application/octet-stream",
        "content-disposition": `inline; filename*=UTF-8''${encodeURIComponent(r.nom)}`,
        "x-content-type-options": "nosniff", "cache-control": "private, no-store",
      },
    });
  } catch (e) {
    if (e instanceof ErreurCloud) return new Response(e.message, { status: e.statut, headers: { "content-type": "text/plain; charset=utf-8" } });
    return reponseErreur(e);
  }
}
