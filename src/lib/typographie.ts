/**
 * Typographie française appliquée aux textes affichés (audit de la langue du 15/12/2026, lot 2).
 *
 * - espace insécable avant « : ; ? ! » et avant « » » ; après « « » ;
 * - espace insécable entre un nombre et son unité (5 Mo, 80 %, 15 min, 6 p.…) ;
 * - espace insécable dans « DCG 1 », « UE 13 », « Partie 2 », « n° 1 » (jamais coupés en fin de ligne) ;
 * - accord des « (s) » d'après le nombre qui précède : « 3 jour(s) » → « 3 jours », « 1 jour(s) » → « 1 jour ».
 *
 * Les textes du code gardent des espaces ordinaires (plus lisibles à écrire et à relire) :
 * la correction se fait à l'affichage (composant Typographie) et dans les documents générés
 * (trames Word, e-mails). Le texte signé des conventions n'est jamais modifié (son empreinte en dépend).
 */

export const INSECABLE = " ";

const UNITES = "(?:%|€|Mo|Ko|Go|h|min|p\\.|pts?|ans?|mois|semaines?|sem\\.|jours?|j)";
const R_PONCT = / +([:;?!»])/g;
const R_GUILLEMET = /« +/g;
const R_UNITE = new RegExp(`(\\d) +(${UNITES})(?=$|[\\s.,;:!?)»/·—–])`, "g");
const R_SIGLE = /\b(DCG|DSCG|UE|Partie|partie|Parties|parties|Annexe n°|annexe n°|n°|N°|art\.|Article) +(?=\d)/g;
const R_PLURIEL = /\(s\)/;

/** Applique les règles d'espacement à un texte brut (pas de HTML). */
export function espacesInsecables(texte: string): string {
  if (!texte) return texte;
  let t = texte;
  if (t.includes(":") || t.includes(";") || t.includes("?") || t.includes("!") || t.includes("»")) t = t.replace(R_PONCT, `${INSECABLE}$1`);
  if (t.includes("«")) t = t.replace(R_GUILLEMET, `«${INSECABLE}`);
  if (/\d/.test(t)) t = t.replace(R_UNITE, `$1${INSECABLE}$2`);
  t = t.replace(R_SIGLE, `$1${INSECABLE}`);
  return t;
}

/**
 * Accorde chaque « (s) » avec le nombre le plus proche qui le précède.
 * `avant` = texte qui précède immédiatement (nœuds voisins), pour « {n} élève(s) » découpé par React.
 * Sans nombre devant, le « (s) » est laissé tel quel.
 */
export function accorderPluriels(texte: string, avant = ""): string {
  if (!R_PLURIEL.test(texte)) return texte;
  let resultat = "";
  let reste = texte;
  let contexte = avant;
  for (;;) {
    const i = reste.indexOf("(s)");
    if (i < 0) break;
    const morceau = reste.slice(0, i);
    contexte += morceau;
    const nombres = contexte.match(/(\d[\d  ]*)(?!.*\d)/s);
    let rempl = "(s)";
    if (nombres) {
      const n = parseInt(nombres[1].replace(/[\s ]/g, ""), 10);
      if (!Number.isNaN(n)) rempl = n > 1 ? "s" : "";
    }
    resultat += morceau + rempl;
    contexte += rempl;
    reste = reste.slice(i + 3);
  }
  return resultat + reste;
}

/** Texte brut affiché : espaces insécables + pluriels. */
export function typographie(texte: string, avant = ""): string {
  return espacesInsecables(accorderPluriels(texte, avant));
}

/** Même traitement pour un document HTML généré : seul le texte entre les balises est touché. */
export function typographieHtml(html: string): string {
  return html.replace(/>([^<]+)</g, (_, t: string) => `>${espacesInsecables(t)}<`);
}
