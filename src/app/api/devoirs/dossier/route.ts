// Création du dossier d'un devoir dans le service actif (Drive / OneDrive / Nuage) de l'enseignant connecté.
//   POST { etab, seanceId, chemin: ["DCG 1 — 2026-2027", "Titre du devoir"] } → { url, service }
import { personne, reponseErreur } from "@/server/acces";
import { ErreurCloud, LIBELLE, creerDossierDevoir, liaisons, reglageServices, serviceConfigure } from "@/server/cloud";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const b = (await req.json().catch(() => ({}))) as { etab?: string; seanceId?: string; chemin?: unknown };
    const p = await personne(req, b.etab ?? null);
    if (!p.equipe) throw new ErreurCloud("Réservé à l'équipe pédagogique.", 403);
    const chemin = Array.isArray(b.chemin) ? b.chemin.filter((x): x is string => typeof x === "string" && x.trim().length > 0).slice(0, 3) : [];
    if (!b.seanceId || !/^[A-Za-z0-9_-]{1,64}$/.test(b.seanceId) || !chemin.length) throw new ErreurCloud("Devoir incomplet.");
    const { services } = await reglageServices(p.etab);
    const l = (await liaisons(p.etab, p.email)).find((x) => x.actif && services.includes(x.service));
    if (!l) throw new ErreurCloud("Reliez d'abord votre Google Drive, OneDrive ou Nuage (bandeau en haut de la page Cours).", 409, "non_relie");
    if (!serviceConfigure(l.service)) throw new ErreurCloud(`${LIBELLE[l.service]} n'est pas encore configuré sur le serveur.`, 503);
    return Response.json(await creerDossierDevoir(l, b.seanceId, chemin));
  } catch (e) { return reponseErreur(e); }
}
