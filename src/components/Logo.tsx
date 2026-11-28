// Identité SupStage, piste « Jalon » : le S est un parcours à trois étapes
// (candidature, stage, soutenance). Fichiers sources : public/marque/.
import { cx } from "./ui";

const TRACE = "M33 13H20.5a6.5 6.5 0 0 0 0 13h7a6.5 6.5 0 0 1 0 13H15";

/** Pictogramme seul. `sombre` : version pour fond foncé (fond bleu, jalons clairs). */
export function Pictogramme({ taille = 40, sombre = false, className }: { taille?: number; sombre?: boolean; className?: string }) {
  const petit = taille < 24;
  const jalon = sombre ? "#3FD1BB" : "#13A38F";
  return (
    <svg width={taille} height={taille} viewBox="0 0 48 48" aria-hidden="true" className={cx("shrink-0", className)}>
      <rect width="48" height="48" rx="12" fill={sombre ? "#1D4F91" : "#0F2240"} />
      <path d={TRACE} fill="none" stroke="#fff" strokeWidth={petit ? 5 : 4} strokeLinecap="round" />
      <circle cx="33" cy="13" r={petit ? 4 : 3.4} fill={jalon} />
      {!petit && <circle cx="24" cy="26" r="2.6" fill={jalon} />}
      <circle cx="15" cy="39" r={petit ? 4 : 3.4} fill={jalon} />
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
