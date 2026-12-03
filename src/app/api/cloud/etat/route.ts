// Liaisons de l'enseignant connecté.
//   GET    ?etab=                    → { services: [{ service, configure, relie, compte, actif }], defaut, actif, compte }
//   PUT    { etab, service }         → reprend un service déjà relié comme service actif
//   DELETE ?etab=&service=           → délie ce service (par défaut : le service actif)
import { personne, reponseErreur } from "@/server/acces";
import { ErreurCloud, activer, delier, estService, liaisons, reglageServices, serviceConfigure } from "@/server/cloud";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const p = await personne(req, new URL(req.url).searchParams.get("etab"));
    const { services, defaut } = await reglageServices(p.etab);
    const ls = p.equipe ? await liaisons(p.etab, p.email) : [];
    const active = ls.find((l) => l.actif && services.includes(l.service)) ?? null;
    return Response.json({
      services: services.map((s) => {
        const l = ls.find((x) => x.service === s);
        return { service: s, configure: serviceConfigure(s), relie: Boolean(l), compte: l?.compte ?? null, actif: active?.service === s };
      }),
      defaut, actif: active?.service ?? null, compte: active?.compte ?? null,
    });
  } catch (e) { return reponseErreur(e); }
}

export async function PUT(req: Request) {
  try {
    const b = (await req.json().catch(() => ({}))) as { etab?: string; service?: unknown };
    const p = await personne(req, b.etab ?? null);
    if (!p.equipe || !estService(b.service)) throw new ErreurCloud("Accès refusé.", 403);
    if (!(await reglageServices(p.etab)).services.includes(b.service)) throw new ErreurCloud("Service non autorisé par l'établissement.", 409);
    if (!(await activer(p.etab, p.email, b.service))) throw new ErreurCloud("Ce service n'est pas relié.", 409, "non_relie");
    return Response.json({ ok: true });
  } catch (e) { return reponseErreur(e); }
}

export async function DELETE(req: Request) {
  try {
    const u = new URL(req.url);
    const p = await personne(req, u.searchParams.get("etab"));
    if (!p.equipe) throw new ErreurCloud("Accès refusé.", 403);
    const demande = u.searchParams.get("service");
    const service = estService(demande) ? demande : (await liaisons(p.etab, p.email)).find((l) => l.actif)?.service;
    if (service) await delier(p.etab, p.email, service);
    return Response.json({ ok: true });
  } catch (e) { return reponseErreur(e); }
}
