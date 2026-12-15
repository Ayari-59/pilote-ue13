// Ouverture ou suppression d'un document déposé dans le Nuage de l'enseignant référent.
//   GET / HEAD ?ref=cloud:…   (équipe, l'élève, son tuteur en entreprise : mêmes droits que les autres documents)
//   DELETE     ?ref=cloud:…   (équipe ou l'élève lui-même ; le fichier part dans la corbeille du Nuage)
import { reponseErreur } from "@/server/acces";
import { ErreurCloud, liaison, lireFichierCloud, supprimerFichierCloud } from "@/server/cloud";
import { droitsDocument, lireRef } from "@/server/documentsNuage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function preparer(req: Request) {
  const ref = lireRef(new URL(req.url).searchParams.get("ref") ?? "");
  if (!ref) throw new ErreurCloud("Document invalide.", 404);
  const droits = await droitsDocument(req, ref.etab, ref.eleve);
  const l = await liaison(ref.etab, ref.proprio, "nuage");
  if (!l) throw new ErreurCloud("Le Nuage de l'enseignant qui a reçu ce document n'est plus relié.", 409);
  return { ref, droits, l };
}

export async function GET(req: Request) {
  try {
    const { ref, l } = await preparer(req);
    const f = await lireFichierCloud(l, ref.id);
    return new Response(f.body, {
      headers: {
        "content-type": ref.type || "application/octet-stream",
        "content-disposition": `inline; filename*=UTF-8''${encodeURIComponent(ref.nom)}`,
        "x-content-type-options": "nosniff", "cache-control": "private, no-store",
      },
    });
  } catch (e) {
    if (e instanceof ErreurCloud) return new Response(e.message, { status: e.statut, headers: { "content-type": "text/plain; charset=utf-8" } });
    return reponseErreur(e);
  }
}

export async function HEAD(req: Request) {
  try { await preparer(req); return new Response(null, { status: 200 }); }
  catch (e) { return new Response(null, { status: e instanceof ErreurCloud ? e.statut : 500 }); }
}

export async function DELETE(req: Request) {
  try {
    const { ref, droits, l } = await preparer(req);
    if (!droits.equipe && !droits.lui) throw new ErreurCloud("Suppression refusée.", 403);
    await supprimerFichierCloud(l, ref.id);
    return Response.json({ ok: true });
  } catch (e) { return reponseErreur(e); }
}
