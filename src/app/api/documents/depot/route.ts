// Dépôt d'un document de l'établissement dans le Nuage de l'enseignant référent (mode « nuage »).
//   POST { etab, eleve, categorie, nom, taille } → { jeton, morceau }      (ouvre l'envoi)
//   PUT  ?jeton=&debut=<octet>  corps = un morceau → { fini, chemin? }    (chemin : référence signée « cloud:… »)
// Le fichier ne passe que par la mémoire du serveur ; rien n'est stocké dans SupStage.
import { reponseErreur } from "@/server/acces";
import { ErreurCloud, MORCEAU, creerDossier, envoyerMorceau, liaison, ouvrirSessionEnvoi } from "@/server/cloud";
import { TAILLE_MAX_DOC_NUAGE, cheminDocuments, droitsDocument, lireEnvoi, nomDocument, nuageReferent, signerEnvoi, signerRef, typeDocument } from "@/server/documentsNuage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const b = (await req.json().catch(() => ({}))) as { etab?: string; eleve?: string; categorie?: string; nom?: string; taille?: number };
    const etab = String(b.etab ?? ""), eleve = String(b.eleve ?? ""), categorie = String(b.categorie ?? "");
    if (!/^[a-z0-9_-]{1,32}$/i.test(categorie)) throw new ErreurCloud("Catégorie de document invalide.");
    const { email } = await droitsDocument(req, etab, eleve);
    const taille = Number(b.taille) || 0;
    if (taille <= 0 || taille > TAILLE_MAX_DOC_NUAGE) throw new ErreurCloud("Fichier trop lourd : 20 Mo maximum.", 413);
    const type = typeDocument(String(b.nom ?? ""), categorie);
    if (!type) throw new ErreurCloud(categorie === "rapport" ? "Format refusé : PDF, Word (.docx, .doc) ou OpenDocument (.odt)." : "Format refusé : PDF, JPEG ou PNG.", 415);
    const l = await nuageReferent(etab);
    const d = await creerDossier(l, await cheminDocuments(etab, eleve));
    const nom = nomDocument(categorie, String(b.nom));
    const session = await ouvrirSessionEnvoi(l, d.id, nom, taille, type);
    const jeton = signerEnvoi({ etab, eleve, proprio: l.email, email, session, cible: `${d.id}/${nom}`, taille, nom: String(b.nom).slice(0, 200), type, exp: Date.now() + 30 * 60_000 });
    return Response.json({ jeton, morceau: MORCEAU });
  } catch (e) { return reponseErreur(e); }
}

export async function PUT(req: Request) {
  try {
    const u = new URL(req.url);
    const e = lireEnvoi(u.searchParams.get("jeton") ?? "");
    const debut = Number(u.searchParams.get("debut"));
    if (!e || !Number.isInteger(debut) || debut < 0) throw new ErreurCloud("Envoi expiré ou invalide : recommencez le dépôt.", 409);
    const { email } = await droitsDocument(req, e.etab, e.eleve);
    if (email !== e.email) throw new ErreurCloud("Accès refusé.", 403);
    const morceau = await req.arrayBuffer();
    if (!morceau.byteLength || morceau.byteLength > MORCEAU || debut + morceau.byteLength > e.taille) throw new ErreurCloud("Morceau invalide.");
    const l = await liaison(e.etab, e.proprio, "nuage");
    if (!l) throw new ErreurCloud("Le Nuage de l'enseignant référent n'est plus relié.", 409, "non_relie");
    const id = await envoyerMorceau(l, e.session, morceau, debut, e.taille, e.cible);
    if (debut + morceau.byteLength < e.taille) return Response.json({ fini: false });
    if (!id) throw new ErreurCloud("Envoi incomplet : recommencez le dépôt.", 502);
    return Response.json({ fini: true, chemin: signerRef({ etab: e.etab, eleve: e.eleve, proprio: e.proprio, id, nom: e.nom, type: e.type }) });
  } catch (x) { return reponseErreur(x); }
}
