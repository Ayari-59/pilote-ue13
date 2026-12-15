// Dossiers « Rapports de stage » créés à l'avance chez le référent des rapports (réglage de l'établissement).
//   POST { etab } → { dossiers: [{ promo, url }] }
import { personne, reponseErreur } from "@/server/acces";
import { ErreurCloud } from "@/server/cloud";
import { preparerDossiersRapports, referentRapports } from "@/server/rapports";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const b = (await req.json().catch(() => ({}))) as { etab?: string };
    const p = await personne(req, b.etab ?? null);
    if (!p.equipe) throw new ErreurCloud("Réservé à l'équipe pédagogique.", 403);
    if (!(await referentRapports(p.etab))) throw new ErreurCloud("Aucun référent des rapports n'est choisi : enregistrez d'abord le réglage.", 409);
    const dossiers = await preparerDossiersRapports(p.etab);
    if (!dossiers) throw new ErreurCloud("Le référent des rapports n'a pas encore relié son Google Drive, OneDrive ou Nuage (page Cours UE 13).", 409, "non_relie");
    return Response.json({ dossiers });
  } catch (e) { return reponseErreur(e); }
}
