import "server-only";
// Contrôle d'identité commun aux routes Drive / OneDrive : session vérifiée, puis rôle de la
// personne dans l'établissement demandé, lu sous son identité (fonctions de la base).
import { emailSession, ipDe } from "./auth";
import { sousIdentite, requeteServeur } from "./db";
import { ErreurCloud, SERVICES, type Service } from "./cloud";

export interface Personne { email: string; etab: string; equipe: boolean; eleve: string | null; service: Service | null }

export async function personne(req: Request, etab: string | null): Promise<Personne> {
  const email = await emailSession(req.headers);
  if (!email) throw new ErreurCloud("Session expirée : reconnectez-vous.", 401);
  if (!etab || !/^[A-Za-z0-9_-]{1,64}$/.test(etab)) throw new ErreurCloud("Établissement inconnu.", 400);
  const r = await sousIdentite({ email, ip: ipDe(req.headers) }, async (c) =>
    (await c.query("select ue13_est_equipe($1) as equipe, ue13_ref($1, 'etudiant') as eleve", [etab])).rows[0] as { equipe: boolean; eleve: string | null });
  if (!r.equipe && !r.eleve) throw new ErreurCloud("Accès refusé.", 403);
  const { rows } = await requeteServeur("select stockage from ue13_etablissements where id = $1 and actif", [etab]);
  const s = rows[0]?.stockage as string | undefined;
  return { email, etab, equipe: r.equipe, eleve: r.eleve, service: SERVICES.includes(s as Service) ? (s as Service) : null };
}

export function reponseErreur(e: unknown) {
  if (e instanceof ErreurCloud) return Response.json({ error: e.message, code: e.code ?? null }, { status: e.statut });
  console.error("[cloud]", e);
  return Response.json({ error: "Erreur du serveur." }, { status: 500 });
}
