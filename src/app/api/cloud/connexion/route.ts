// Début de la liaison Drive / OneDrive d'un enseignant : redirige vers Google ou Microsoft.
//   GET /api/cloud/connexion?etab=<id>&retour=/equipe/cours
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { personne } from "@/server/acces";
import { ErreurCloud, LIBELLE, emballerEtat, serviceConfigure, urlAutorisation } from "@/server/cloud";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const retour = /^\/[a-z0-9/_-]*$/i.test(u.searchParams.get("retour") ?? "") ? u.searchParams.get("retour")! : "/equipe/cours";
  const vers = (m: string) => Response.redirect(new URL(`${retour}?cloud=erreur&message=${encodeURIComponent(m)}`, u.origin), 303);
  try {
    const p = await personne(req, u.searchParams.get("etab"));
    if (!p.equipe) throw new ErreurCloud("Réservé à l'équipe pédagogique.", 403);
    if (!p.service) throw new ErreurCloud("L'établissement n'a pas choisi Google Drive ni OneDrive pour les documents.", 409);
    if (!serviceConfigure(p.service)) throw new ErreurCloud(`${LIBELLE[p.service]} n'est pas encore configuré sur le serveur (secret manquant).`, 503);
    const nonce = randomBytes(16).toString("base64url");
    (await cookies()).set("ue13_oauth", nonce, { httpOnly: true, secure: u.protocol === "https:", sameSite: "lax", path: "/api/cloud", maxAge: 600 });
    const etat = emballerEtat({ email: p.email, etab: p.etab, service: p.service, nonce, retour, exp: Date.now() + 600_000 });
    return Response.redirect(urlAutorisation(p.service, etat, p.email), 303);
  } catch (e) {
    return vers(e instanceof ErreurCloud ? e.message : "Liaison impossible.");
  }
}
