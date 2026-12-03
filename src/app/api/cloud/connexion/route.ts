// Début de la liaison Google Drive / OneDrive d'un enseignant : redirige vers Google ou Microsoft.
//   GET /api/cloud/connexion?etab=<id>&service=google_drive|onedrive&retour=/equipe/cours
// (Le Nuage se relie par mot de passe d'application : POST /api/cloud/nuage.)
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { personne } from "@/server/acces";
import { ErreurCloud, LIBELLE, emballerEtat, reglageServices, serviceConfigure, urlAutorisation } from "@/server/cloud";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const retour = /^\/[a-z0-9/_-]*$/i.test(u.searchParams.get("retour") ?? "") ? u.searchParams.get("retour")! : "/equipe/cours";
  const vers = (m: string) => Response.redirect(new URL(`${retour}?cloud=erreur&message=${encodeURIComponent(m)}`, u.origin), 303);
  try {
    const p = await personne(req, u.searchParams.get("etab"));
    if (!p.equipe) throw new ErreurCloud("Réservé à l'équipe pédagogique.", 403);
    const { services, defaut } = await reglageServices(p.etab);
    const demande = u.searchParams.get("service") ?? defaut;
    if (demande !== "google_drive" && demande !== "onedrive") throw new ErreurCloud("Service inconnu.");
    if (!services.includes(demande)) throw new ErreurCloud(`L'établissement n'autorise pas ${LIBELLE[demande]} pour les devoirs.`, 409);
    if (!serviceConfigure(demande)) throw new ErreurCloud(`${LIBELLE[demande]} n'est pas encore configuré sur le serveur (secret manquant).`, 503);
    const nonce = randomBytes(16).toString("base64url");
    (await cookies()).set("ue13_oauth", nonce, { httpOnly: true, secure: u.protocol === "https:", sameSite: "lax", path: "/api/cloud", maxAge: 600 });
    const etat = emballerEtat({ email: p.email, etab: p.etab, service: demande, nonce, retour, exp: Date.now() + 600_000 });
    return Response.redirect(urlAutorisation(demande, etat, p.email), 303);
  } catch (e) {
    return vers(e instanceof ErreurCloud ? e.message : "Liaison impossible.");
  }
}
