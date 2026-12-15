// Dépôt d'une version du rapport de stage dans le Drive / OneDrive / Nuage du tuteur pédagogique,
// au nom de celui-ci (dossier « SupStage › <promo — année> › Rapports de stage »).
//   POST { etab, version, nom, taille }  → ouvre l'envoi { morceau, nom } (fichier « NOM Prénom — V1.ext »)
//   PUT  ?etab=&version=&debut=<octet>   → corps = un morceau du fichier ; { fini, nom? }
// Le fichier ne passe que par la mémoire du serveur ; la version précédente du même libellé est
// mise à la corbeille du service une fois la nouvelle arrivée.
import { personne, reponseErreur } from "@/server/acces";
import { requeteServeur } from "@/server/db";
import { ErreurCloud, MORCEAU, TAILLE_MAX_RENDU, creerDossier, envoyerMorceau, liaison, nomSur, ouvrirSessionEnvoi, supprimerFichierCloud, type Service } from "@/server/cloud";
import { cheminRapports, cibleRapport, estVersion } from "@/server/rapports";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const TYPES: Record<string, string> = {
  pdf: "application/pdf", doc: "application/msword", odt: "application/vnd.oasis.opendocument.text",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export async function POST(req: Request) {
  try {
    const b = (await req.json().catch(() => ({}))) as { etab?: string; version?: string; nom?: string; taille?: number };
    const p = await personne(req, b.etab ?? null);
    if (!p.eleve) throw new ErreurCloud("Réservé aux élèves.", 403);
    if (!estVersion(b.version)) throw new ErreurCloud("Version inconnue.");
    const taille = Number(b.taille) || 0;
    if (taille <= 0 || taille > TAILLE_MAX_RENDU) throw new ErreurCloud("Fichier trop lourd : 20 Mo maximum.", 413);
    const ext = /\.([a-z0-9]{2,5})$/i.exec(b.nom ?? "")?.[1]?.toLowerCase() ?? "";
    const type = TYPES[ext];
    if (!type || (b.version === "Définitive" && ext !== "pdf")) throw new ErreurCloud(b.version === "Définitive" ? "La version définitive se dépose en PDF." : "Format refusé : PDF, Word (.docx, .doc) ou OpenDocument (.odt).", 415);
    const c = await cibleRapport(p.etab, p.eleve);
    if (!c) throw new ErreurCloud("L'enseignant qui reçoit les rapports n'a pas relié de Drive : déposez votre rapport dans SupStage.", 409, "sans_drive");
    const d = await creerDossier(c.liaison, cheminRapports(c));
    const nom = `${nomSur(`${c.nom.toUpperCase()} ${c.prenom} — ${b.version}`)}.${ext}`;
    const session = await ouvrirSessionEnvoi(c.liaison, d.id, nom, taille, type);
    await requeteServeur(
      `insert into ue13_rapports_cloud (etablissement_id, eleve_ref, version, service, proprietaire, dossier_id, dossier_url, nom, taille, type_mime, session_url, fichier_id, ancien_fichier_id)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, null, null)
       on conflict (etablissement_id, eleve_ref, version) do update set
         ancien_fichier_id = case when ue13_rapports_cloud.service = excluded.service and ue13_rapports_cloud.proprietaire = excluded.proprietaire
                                  then coalesce(ue13_rapports_cloud.fichier_id, ue13_rapports_cloud.ancien_fichier_id) end,
         service = excluded.service, proprietaire = excluded.proprietaire, dossier_id = excluded.dossier_id, dossier_url = excluded.dossier_url,
         nom = excluded.nom, taille = excluded.taille, type_mime = excluded.type_mime, session_url = excluded.session_url, fichier_id = null`,
      [p.etab, p.eleve, b.version, c.liaison.service, c.liaison.email, d.id, d.url, nom, taille, type, session]);
    return Response.json({ morceau: MORCEAU, nom });
  } catch (e) { return reponseErreur(e); }
}

export async function PUT(req: Request) {
  try {
    const u = new URL(req.url);
    const p = await personne(req, u.searchParams.get("etab"));
    const version = u.searchParams.get("version");
    const debut = Number(u.searchParams.get("debut"));
    if (!p.eleve || !estVersion(version) || !Number.isInteger(debut) || debut < 0) throw new ErreurCloud("Envoi invalide.");
    const { rows } = await requeteServeur(
      "select service, proprietaire, dossier_id, nom, taille, session_url, ancien_fichier_id from ue13_rapports_cloud where etablissement_id = $1 and eleve_ref = $2 and version = $3",
      [p.etab, p.eleve, version]);
    const r = rows[0];
    if (!r?.session_url) throw new ErreurCloud("Aucun envoi en cours : recommencez le dépôt.", 409);
    const morceau = await req.arrayBuffer();
    const total = Number(r.taille);
    if (!morceau.byteLength || morceau.byteLength > MORCEAU || debut + morceau.byteLength > total) throw new ErreurCloud("Morceau invalide.");
    const l = await liaison(p.etab, r.proprietaire, r.service as Service);
    if (!l) throw new ErreurCloud("Le Drive de votre tuteur pédagogique n'est plus relié : déposez votre rapport dans SupStage.", 409, "sans_drive");
    const id = await envoyerMorceau(l, r.session_url, morceau, debut, total, `${r.dossier_id}/${r.nom}`);
    if (debut + morceau.byteLength < total) return Response.json({ fini: false });
    if (!id) throw new ErreurCloud("Envoi incomplet : recommencez le dépôt.", 502);
    await requeteServeur(
      "update ue13_rapports_cloud set fichier_id = $4, session_url = null, ancien_fichier_id = null, depose_le = now() where etablissement_id = $1 and eleve_ref = $2 and version = $3",
      [p.etab, p.eleve, version, id]);
    // Nuage : même nom = fichier remplacé sur place ; Google / Microsoft : l'ancien part à la corbeille
    if (r.ancien_fichier_id && r.ancien_fichier_id !== id) await supprimerFichierCloud(l, r.ancien_fichier_id);
    return Response.json({ fini: true, nom: r.nom });
  } catch (e) { return reponseErreur(e); }
}
