// Point d'accès unique aux données : vérifie la session, puis exécute la requête sous
// l'identité de l'utilisateur (rôle authenticated, règles RLS de la base).
import { emailSession, ipDe } from "@/server/auth";
import { sousIdentite } from "@/server/db";
import { executer, ErreurRequete, type Requete } from "@/server/requetes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const email = await emailSession(req.headers);
  if (!email) return Response.json({ data: null, error: { message: "Session expirée : reconnectez-vous." } }, { status: 401 });
  let r: Requete;
  try { r = (await req.json()) as Requete; } catch { return Response.json({ data: null, error: { message: "Requête illisible." } }, { status: 400 }); }
  try {
    const data = await sousIdentite({ email, ip: ipDe(req.headers), userAgent: req.headers.get("user-agent") }, (c) => executer(c, r));
    return Response.json({ data, error: null });
  } catch (e) {
    const pg = e as { message?: string; code?: string };
    if (!(e instanceof ErreurRequete) && !pg.code) console.error("[api/db]", e);
    const statut = e instanceof ErreurRequete ? e.statut : pg.code ? 400 : 500;
    // Messages de la base (règles RLS, déclencheurs) renvoyés tels quels : l'appli les traduit
    return Response.json({ data: null, error: { message: pg.message ?? "Erreur serveur", code: pg.code ?? null } }, { status: statut });
  }
}
