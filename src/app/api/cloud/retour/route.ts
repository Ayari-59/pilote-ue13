// Retour de Google / Microsoft après autorisation : enregistre la liaison puis revient dans SupStage.
import { cookies } from "next/headers";
import { emailSession } from "@/server/auth";
import { ErreurCloud, LIBELLE, deballerEtat, terminerLiaison } from "@/server/cloud";
import { preparerDossiersRapports, referentRapports } from "@/server/rapports";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const etat = deballerEtat(u.searchParams.get("state") ?? "");
  const retour = etat?.retour ?? "/equipe/cours";
  const vers = (q: string) => Response.redirect(new URL(`${retour}?${q}`, u.origin), 303);
  const jar = await cookies();
  const nonce = jar.get("ue13_oauth")?.value;
  jar.delete({ name: "ue13_oauth", path: "/api/cloud" });
  if (!etat || !nonce || nonce !== etat.nonce) return vers(`cloud=erreur&message=${encodeURIComponent("Demande expirée : recommencez la liaison.")}`);
  const refus = u.searchParams.get("error");
  if (refus) return vers(`cloud=erreur&message=${encodeURIComponent(refus === "access_denied" ? "Autorisation refusée." : `${LIBELLE[etat.service]} : ${u.searchParams.get("error_description") ?? refus}`)}`);
  try {
    if ((await emailSession(req.headers)) !== etat.email) throw new ErreurCloud("Session SupStage différente : reconnectez-vous puis recommencez.");
    const compte = await terminerLiaison(etat, u.searchParams.get("code") ?? "");
    // Référent des rapports : ses dossiers « Rapports de stage » sont créés tout de suite
    if ((await referentRapports(etat.etab))?.email === etat.email.toLowerCase()) await preparerDossiersRapports(etat.etab).catch((e) => console.error("[rapports/dossiers]", e));
    return vers(`cloud=ok&compte=${encodeURIComponent(compte ?? "")}`);
  } catch (e) {
    if (!(e instanceof ErreurCloud)) console.error("[cloud/retour]", e);
    return vers(`cloud=erreur&message=${encodeURIComponent(e instanceof ErreurCloud ? e.message : "Liaison impossible.")}`);
  }
}
