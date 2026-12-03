// Création du dossier d'un devoir dans le Drive / OneDrive de l'enseignant connecté.
//   POST { etab, seanceId, chemin: ["DCG 1 — 2026-2027", "Titre du devoir"] } → { url, service }
import { personne, reponseErreur } from "@/server/acces";
import { ErreurCloud, LIBELLE, creerDossierDevoir, liaison, serviceConfigure } from "@/server/cloud";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const b = (await req.json().catch(() => ({}))) as { etab?: string; seanceId?: string; chemin?: unknown };
    const p = await personne(req, b.etab ?? null);
    if (!p.equipe) throw new ErreurCloud("Réservé à l'équipe pédagogique.", 403);
    if (!p.service) throw new ErreurCloud("L'établissement n'a pas choisi Google Drive ni OneDrive pour les documents.", 409);
    if (!serviceConfigure(p.service)) throw new ErreurCloud(`${LIBELLE[p.service]} n'est pas encore configuré sur le serveur.`, 503);
    const chemin = Array.isArray(b.chemin) ? b.chemin.filter((x): x is string => typeof x === "string" && x.trim().length > 0).slice(0, 3) : [];
    if (!b.seanceId || !/^[A-Za-z0-9_-]{1,64}$/.test(b.seanceId) || !chemin.length) throw new ErreurCloud("Devoir incomplet.");
    const l = await liaison(p.etab, p.email, p.service);
    if (!l) throw new ErreurCloud(`Reliez d'abord votre ${LIBELLE[p.service]}.`, 409, "non_relie");
    return Response.json(await creerDossierDevoir(l, b.seanceId, chemin));
  } catch (e) { return reponseErreur(e); }
}
