// Liaison du Nuage apps.education.fr d'un enseignant, par mot de passe d'application.
//   POST { etab, serveur, identifiant, motDePasse } → { compte }
// Le mot de passe est vérifié auprès du Nuage puis chiffré (AES-256-GCM) ; il n'est jamais renvoyé.
import { personne, reponseErreur } from "@/server/acces";
import { ErreurCloud, lierNuage, reglageServices } from "@/server/cloud";
import { preparerDossiersRapports, referentRapports } from "@/server/rapports";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const b = (await req.json().catch(() => ({}))) as { etab?: string; serveur?: unknown; identifiant?: unknown; motDePasse?: unknown };
    const p = await personne(req, b.etab ?? null);
    if (!p.equipe) throw new ErreurCloud("Réservé à l'équipe pédagogique.", 403);
    if (!(await reglageServices(p.etab)).services.includes("nuage")) throw new ErreurCloud("L'établissement n'autorise pas le Nuage pour les devoirs.", 409);
    const txt = (x: unknown, max: number) => (typeof x === "string" ? x.slice(0, max) : "");
    const compte = await lierNuage(p.etab, p.email, txt(b.serveur, 300), txt(b.identifiant, 200), txt(b.motDePasse, 200));
    // Référent des rapports : ses dossiers « Rapports de stage » sont créés tout de suite
    if ((await referentRapports(p.etab))?.email === p.email.toLowerCase()) await preparerDossiersRapports(p.etab).catch((e) => console.error("[rapports/dossiers]", e));
    return Response.json({ compte });
  } catch (e) { return reponseErreur(e); }
}
