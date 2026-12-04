// Activité de la promotion (direction « Tableau vivant », 04/12/2026).
// Uniquement des dates réellement saisies dans l'application : rien n'est estimé ni projeté.
import type { AppState, Stage } from "./types";
import { etatConvention, today } from "./rules";

const jour = (d?: string) => (d ? d.slice(0, 10) : undefined);
const defini = (x: string | undefined): x is string => !!x;

/** Date de signature complète d'une convention (dernière signature, ou signature manuscrite validée) */
export function dateSignatureConvention(st: Stage): string | undefined {
  if (etatConvention(st) !== "Signée") return undefined;
  if (st.conventionManuelle) return jour(st.conventionManuelle.dateSignature ?? st.conventionManuelle.valideLe);
  const dates = Object.values(st.conventionDoc?.signatures ?? {}).map((x) => jour(x?.date)).filter(defini).sort();
  return dates[dates.length - 1];
}

export interface Activite { candidatures: string[]; conventions: string[]; depots: string[]; visites: string[] }

/** Dates des événements de l'année : candidatures envoyées, conventions signées, versions de rapport déposées, visites effectuées */
export function activitePromotion(s: AppState): Activite {
  return {
    candidatures: s.candidatures.map((c) => jour(c.date)).filter(defini),
    conventions: s.stages.map(dateSignatureConvention).filter(defini),
    depots: s.etudiants.flatMap((e) => e.rapport.versions.map((v) => jour(v.date))).filter(defini),
    visites: s.stages.filter((st) => st.visite?.statut === "Effectuée").map((st) => jour(st.visite?.compteRendu?.date ?? st.visite?.date)).filter(defini),
  };
}

const ajouterJours = (d: string, n: number) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

/** Nombre d'événements par semaine sur les `n` dernières semaines (la dernière se termine aujourd'hui) */
export function parSemaine(dates: string[], n = 10, fin = today()): number[] {
  return Array.from({ length: n }, (_, i) => {
    const hi = ajouterJours(fin, -7 * (n - 1 - i)); const lo = ajouterJours(hi, -7);
    return dates.filter((d) => d > lo && d <= hi).length;
  });
}

/** Début de l'année universitaire (1er septembre) d'après « 2026-2027 » */
export const rentree = (annee: string) => `${annee.slice(0, 4)}-09-01`;

/** Cumul semaine par semaine depuis la rentrée (les événements antérieurs forment le point de départ) */
export function cumulDepuis(dates: string[], debut: string, fin = today()): { semaine: string; valeur: number }[] {
  const pts: { semaine: string; valeur: number }[] = [];
  for (let d = debut; d <= fin; d = ajouterJours(d, 7)) pts.push({ semaine: d, valeur: dates.filter((x) => x <= d).length });
  if (!pts.length || pts[pts.length - 1].semaine !== fin) pts.push({ semaine: fin, valeur: dates.filter((x) => x <= fin).length });
  return pts;
}
