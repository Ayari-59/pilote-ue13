// Identité SupStage, piste « S validé » (choisie le 01/12/2026) : un S très gras, lisible même en 16 px,
// accompagné d'une pastille vert d'eau cochée : le stage suivi… et validé. Fichiers sources : public/marque/.
import { cx } from "./ui";

/** Tracé du S (repère 48 × 48), réutilisé en filigrane dans les bandeaux */
export const TRACE_S = "M30.5 15.5c-1.5-2-4-3.2-7-3.2-4.3 0-7.3 2.3-7.3 5.6 0 3.4 2.9 4.7 7 5.7 4.2 1 7.1 2.3 7.1 5.9 0 3.5-3.2 5.9-7.6 5.9-3.4 0-6.2-1.3-7.8-3.5";

/** Pictogramme seul. Il reste identique sur fond clair ou foncé ; `sombre` est conservé pour compatibilité. */
export function Pictogramme({ taille = 40, className }: { taille?: number; sombre?: boolean; className?: string }) {
  const petit = taille < 24;
  return (
    <svg width={taille} height={taille} viewBox="0 0 48 48" aria-hidden="true" className={cx("shrink-0", className)}>
      <rect width="48" height="48" rx="13" fill="#1D4F91" />
      <path d={TRACE_S} fill="none" stroke="#fff" strokeWidth={petit ? 6.4 : 5.6} strokeLinecap="round" />
      <circle cx="36" cy="36" r={petit ? 10 : 9} fill="#3FD1BB" stroke="#1D4F91" strokeWidth="2.5" />
      <path d="M31.8 36.2l3 3 5.4-6" fill="none" stroke="#0F2240" strokeWidth={petit ? 3.6 : 2.8} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Nom de marque : « Sup » dans la couleur du texte, « Stage » en vert d'eau. */
export function NomMarque({ sombre = false, className }: { sombre?: boolean; className?: string }) {
  return (
    <span className={cx("font-display font-extrabold tracking-[-0.01em]", sombre ? "text-white" : "text-nuit-900", className)}>
      Sup<span className={sombre ? "text-jalon-300" : "text-jalon-500"}>Stage</span>
    </span>
  );
}
