import "server-only";

export const TAILLE_MAX_FICHIER = 5 * 1024 * 1024; // 5 Mo
export const TYPES_FICHIERS = ["application/pdf", "image/jpeg", "image/png"];
/** Le rapport de stage peut aussi être déposé en Word ou OpenDocument */
export const TYPES_RAPPORT = [
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword", "application/vnd.oasis.opendocument.text",
];
export const typesPour = (categorie: string) => categorie === "rapport" ? [...TYPES_FICHIERS, ...TYPES_RAPPORT] : TYPES_FICHIERS;

/** <etab>/<eleve>/<categorie>/<fichier> (caractères sûrs uniquement) */
export function decouperChemin(chemin: string) {
  const m = /^([A-Za-z0-9_-]{1,64})\/([A-Za-z0-9_-]{1,64})\/([A-Za-z0-9_-]{1,64})\/([A-Za-z0-9._-]{1,120})$/.exec(chemin);
  if (!m || m[4].includes("..")) return null;
  return { etab: m[1], eleve: m[2], categorie: m[3], fichier: m[4] };
}
