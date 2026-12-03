// État de la liaison Drive / OneDrive de l'enseignant connecté (GET) ; DELETE : délier.
import { personne, reponseErreur } from "@/server/acces";
import { ErreurCloud, delier, liaison, serviceConfigure } from "@/server/cloud";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const p = await personne(req, new URL(req.url).searchParams.get("etab"));
    if (!p.service) return Response.json({ service: null, configure: false, relie: false, compte: null });
    const l = p.equipe ? await liaison(p.etab, p.email, p.service) : null;
    return Response.json({ service: p.service, configure: serviceConfigure(p.service), relie: Boolean(l), compte: l?.compte ?? null });
  } catch (e) { return reponseErreur(e); }
}

export async function DELETE(req: Request) {
  try {
    const p = await personne(req, new URL(req.url).searchParams.get("etab"));
    if (!p.equipe || !p.service) throw new ErreurCloud("Accès refusé.", 403);
    await delier(p.etab, p.email, p.service);
    return Response.json({ ok: true });
  } catch (e) { return reponseErreur(e); }
}
