// Où part le rapport de l'élève connecté : Drive / OneDrive / Nuage de son tuteur pédagogique, ou rien.
//   GET ?etab= → { service, libelle, tuteur } ou { service: null }
import { personne, reponseErreur } from "@/server/acces";
import { ErreurCloud } from "@/server/cloud";
import { cibleRapport, libelleCible } from "@/server/rapports";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const p = await personne(req, new URL(req.url).searchParams.get("etab"));
    if (!p.eleve) throw new ErreurCloud("Réservé aux élèves.", 403);
    const c = await cibleRapport(p.etab, p.eleve);
    return Response.json(c ? libelleCible(c) : { service: null });
  } catch (e) { return reponseErreur(e); }
}
