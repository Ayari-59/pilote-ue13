// Ouverture d'un rendu déposé dans le Drive / OneDrive d'un enseignant, servi par SupStage :
// toute l'équipe de l'établissement et l'élève lui-même le consultent, sans partage à régler.
//   GET ?etab=&seance=&eleve=
import { personne, reponseErreur } from "@/server/acces";
import { requeteServeur } from "@/server/db";
import { ErreurCloud, lireFichierCloud, liaison, type Service } from "@/server/cloud";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  try {
    const u = new URL(req.url);
    const p = await personne(req, u.searchParams.get("etab"));
    const seance = u.searchParams.get("seance") ?? "", eleve = u.searchParams.get("eleve") ?? "";
    if (!p.equipe && p.eleve !== eleve) throw new ErreurCloud("Accès refusé.", 403);
    const { rows } = await requeteServeur(
      `select r.nom, r.type_mime, r.fichier_id, d.service, d.proprietaire from ue13_rendus_cloud r
       join ue13_dossiers_devoirs d using (etablissement_id, seance_id)
       where r.etablissement_id = $1 and r.seance_id = $2 and r.eleve_ref = $3 and r.fichier_id is not null`, [p.etab, seance, eleve]);
    const r = rows[0];
    if (!r) throw new ErreurCloud("Fichier introuvable.", 404);
    const l = await liaison(p.etab, r.proprietaire, r.service as Service);
    if (!l) throw new ErreurCloud("Le compte de l'enseignant propriétaire du dossier n'est plus relié.", 409);
    const f = await lireFichierCloud(l, r.fichier_id);
    return new Response(f.body, {
      headers: {
        "content-type": r.type_mime ?? f.headers.get("content-type") ?? "application/octet-stream",
        "content-disposition": `inline; filename*=UTF-8''${encodeURIComponent(r.nom)}`,
        "x-content-type-options": "nosniff", "cache-control": "private, no-store",
      },
    });
  } catch (e) {
    const m = e instanceof ErreurCloud ? e.message : "Erreur du serveur.";
    if (e instanceof ErreurCloud) return new Response(m, { status: e.statut, headers: { "content-type": "text/plain; charset=utf-8" } });
    return reponseErreur(e);
  }
}
