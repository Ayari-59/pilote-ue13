// Dépôt d'un rendu par un élève dans le dossier du devoir, au nom de l'enseignant propriétaire.
//   POST { etab, seanceId, nom, taille }   → ouvre l'envoi { morceau }  (le fichier est nommé « NOM Prénom.ext »)
//   PUT  ?etab=&seance=&debut=<octet>      → corps = un morceau du fichier ; { fini, nom? }
// Le fichier ne passe que par la mémoire du serveur (aucun stockage SupStage) ; le précédent
// rendu de l'élève est mis à la corbeille une fois le nouveau arrivé.
import { personne, reponseErreur } from "@/server/acces";
import { requeteServeur } from "@/server/db";
import { ErreurCloud, MORCEAU, TAILLE_MAX_RENDU, TYPES_RENDU, envoyerMorceau, liaison, nomSur, ouvrirSessionEnvoi, supprimerFichierCloud, type Service } from "@/server/cloud";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const idOk = (x: unknown): x is string => typeof x === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(x);

async function dossier(etab: string, seance: string) {
  const { rows } = await requeteServeur("select service, proprietaire, dossier_id from ue13_dossiers_devoirs where etablissement_id = $1 and seance_id = $2", [etab, seance]);
  if (!rows[0]) throw new ErreurCloud("Ce devoir n'a pas de dossier de dépôt.", 404);
  const l = await liaison(etab, rows[0].proprietaire, rows[0].service as Service);
  if (!l) throw new ErreurCloud("Le dossier de ce devoir n'est plus relié : prévenez votre enseignant (il doit relier à nouveau son compte).", 409);
  return { l, dossierId: rows[0].dossier_id as string };
}

export async function POST(req: Request) {
  try {
    const b = (await req.json().catch(() => ({}))) as { etab?: string; seanceId?: string; nom?: string; taille?: number };
    const p = await personne(req, b.etab ?? null);
    if (!p.eleve) throw new ErreurCloud("Réservé aux élèves.", 403);
    if (!idOk(b.seanceId)) throw new ErreurCloud("Devoir inconnu.");
    const taille = Number(b.taille) || 0;
    if (taille <= 0 || taille > TAILLE_MAX_RENDU) throw new ErreurCloud("Fichier trop lourd : 20 Mo maximum.", 413);
    const ext = /\.([a-z0-9]{2,5})$/i.exec(b.nom ?? "")?.[1]?.toLowerCase() ?? "";
    const type = TYPES_RENDU[ext];
    if (!type) throw new ErreurCloud("Format refusé : PDF, Word, PowerPoint, Excel, OpenDocument, JPEG ou PNG.", 415);
    // Le devoir doit appartenir à la promo de l'élève
    const { rows } = await requeteServeur(
      `select e.data->>'nom' as nom, e.data->>'prenom' as prenom, e.data->>'promo' as promo,
              (select c.data->>'promo' from ue13_objets c where c.etablissement_id = $1 and c.collection = 'cours'
                 and c.data->'seances' @> jsonb_build_array(jsonb_build_object('id', $3::text)) limit 1) as promo_devoir
       from ue13_objets e where e.etablissement_id = $1 and e.collection = 'etudiants' and e.id = $2`, [p.etab, p.eleve, b.seanceId]);
    const eleve = rows[0];
    if (!eleve || !eleve.promo_devoir || eleve.promo_devoir !== eleve.promo) throw new ErreurCloud("Ce devoir ne concerne pas votre promotion.", 403);
    const { l, dossierId } = await dossier(p.etab, b.seanceId);
    const nom = `${nomSur(`${(eleve.nom ?? "").toUpperCase()} ${eleve.prenom ?? ""}`)}.${ext}`;
    const session = await ouvrirSessionEnvoi(l, dossierId, nom, taille, type);
    await requeteServeur(
      `insert into ue13_rendus_cloud (etablissement_id, seance_id, eleve_ref, nom, taille, type_mime, session_url, fichier_id) values ($1, $2, $3, $4, $5, $6, $7, null)
       on conflict (etablissement_id, seance_id, eleve_ref) do update set nom = excluded.nom, taille = excluded.taille, type_mime = excluded.type_mime, session_url = excluded.session_url`,
      [p.etab, b.seanceId, p.eleve, nom, taille, type, session]);
    return Response.json({ morceau: MORCEAU, nom });
  } catch (e) { return reponseErreur(e); }
}

export async function PUT(req: Request) {
  try {
    const u = new URL(req.url);
    const p = await personne(req, u.searchParams.get("etab"));
    const seance = u.searchParams.get("seance");
    const debut = Number(u.searchParams.get("debut"));
    if (!p.eleve || !idOk(seance) || !Number.isInteger(debut) || debut < 0) throw new ErreurCloud("Envoi invalide.");
    const { rows } = await requeteServeur(
      "select nom, taille, session_url, fichier_id from ue13_rendus_cloud where etablissement_id = $1 and seance_id = $2 and eleve_ref = $3", [p.etab, seance, p.eleve]);
    const r = rows[0];
    if (!r?.session_url) throw new ErreurCloud("Aucun envoi en cours : recommencez le dépôt.", 409);
    const morceau = await req.arrayBuffer();
    const total = Number(r.taille);
    if (!morceau.byteLength || morceau.byteLength > MORCEAU || debut + morceau.byteLength > total) throw new ErreurCloud("Morceau invalide.");
    const { l, dossierId } = await dossier(p.etab, seance);
    const id = await envoyerMorceau(l, r.session_url, morceau, debut, total, `${dossierId}/${r.nom}`);
    if (debut + morceau.byteLength < total) return Response.json({ fini: false });
    if (!id) throw new ErreurCloud("Envoi incomplet : recommencez le dépôt.", 502);
    await requeteServeur("update ue13_rendus_cloud set fichier_id = $4, session_url = null, depose_le = now() where etablissement_id = $1 and seance_id = $2 and eleve_ref = $3", [p.etab, seance, p.eleve, id]);
    if (r.fichier_id && r.fichier_id !== id) await supprimerFichierCloud(l, r.fichier_id);
    return Response.json({ fini: true, nom: r.nom });
  } catch (e) { return reponseErreur(e); }
}
