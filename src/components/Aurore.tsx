// Direction visuelle « Aurore » (04/12/2026) : fond animé et tracé du parcours en trois jalons.
// Éléments purement décoratifs (aria-hidden) ; les animations sont coupées par prefers-reduced-motion (globals.css).
import { cx } from "./ui";

/** Teintes des trois halos selon l'espace : bleu institutionnel, vert d'eau, et une troisième couleur de repère */
const HALOS: Record<string, [string, string, string]> = {
  connexion: ["#1D4F91", "#13A38F", "#4A3A9A"],
  equipe: ["#346bb0", "#13A38F", "#4A3A9A"],
  etudiant: ["#13A38F", "#1D4F91", "#22b9a3"],
  tuteur: ["#4a3a9a", "#1D4F91", "#13A38F"],
  admin: ["#1D4F91", "#13A38F", "#1f3a63"],
};

/** Fond animé : trois halos flous qui dérivent lentement + trame discrète */
export function FondAurore({ espace = "connexion", intensite = 1, interne = false, className }: { espace?: string; intensite?: number; interne?: boolean; className?: string }) {
  const [a, b, c] = HALOS[espace] ?? HALOS.connexion;
  // interne : halos gardés dans le cadre (bandeau), pour que rien ne déborde sous la barre du haut
  const pos = interne
    ? [{ left: "0", top: "0", width: "55%", height: "100%" }, { right: "0", bottom: "0", width: "45%", height: "100%" }, { left: "40%", top: "0", width: "35%", height: "80%" }]
    : [{ left: "-14%", top: "-40%", width: "62%", height: "120%" }, { right: "-10%", bottom: "-45%", width: "50%", height: "110%" }, { left: "42%", top: "-35%", width: "40%", height: "90%" }];
  return (
    <div aria-hidden className={cx("pointer-events-none absolute inset-0 overflow-hidden [contain:paint]", className)}>
      <div className="aurore-blob aurore-1" style={{ ...pos[0], background: a, opacity: 0.9 * intensite }} />
      <div className="aurore-blob aurore-2" style={{ ...pos[1], background: b, opacity: 0.55 * intensite }} />
      <div className="aurore-blob aurore-3" style={{ ...pos[2], background: c, opacity: 0.5 * intensite }} />
      <div className="absolute inset-0 opacity-[0.05] [background-image:linear-gradient(rgba(255,255,255,1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,1)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_35%_40%,black,transparent_70%)]" />
    </div>
  );
}

const PARCOURS = [
  { titre: "Candidatures", texte: "CV, lettres, envois", couleur: "#5c8bc4", x: 30, y: 170, label: "bas" },
  { titre: "Stage et convention", texte: "signée, visitée, attestée", couleur: "#3FD1BB", x: 300, y: 60, label: "haut" },
  { titre: "Rapport et soutenance", texte: "plan, dépôts, jury", couleur: "#b3a8e6", x: 560, y: 150, label: "bas" },
] as const;
const TRACE = "M30 170 C 160 170, 170 60, 300 60 S 450 170, 560 150 S 690 60, 730 60";

/** Le parcours suivi par SupStage, dessiné comme le S du logo : trois jalons reliés par un tracé animé */
export function TraceParcours() {
  return (
    <div className="relative w-full max-w-[640px]" style={{ aspectRatio: "760 / 290" }}>
      <svg aria-hidden viewBox="0 -30 760 290" className="absolute inset-0 h-full w-full overflow-visible">
        <defs><linearGradient id="trace-aurore" x1="0" x2="1"><stop offset="0" stopColor="#5c8bc4" /><stop offset=".55" stopColor="#3FD1BB" /><stop offset="1" stopColor="#b3a8e6" /></linearGradient></defs>
        <path d={TRACE} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="3" />
        <path className="aurore-trace" d={TRACE} fill="none" stroke="url(#trace-aurore)" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
      <ol className="absolute inset-0">
        {PARCOURS.map((j, i) => (
          <li key={j.titre} className="absolute" style={{ left: `${(j.x / 760) * 100}%`, top: `${((j.y + 30) / 290) * 100}%` }}>
            <span className="aurore-pulse absolute -left-2 -top-2 h-4 w-4 rounded-full border-[3px] border-[#0A1830]" style={{ background: j.couleur, animationDelay: `${i * 0.8}s` }} />
            <span className={cx("absolute -left-3 block whitespace-nowrap", j.label === "haut" ? "bottom-4" : "top-4")}>
              <span className="block font-display text-[15px] font-bold text-white">{j.titre}</span>
              <span className="block text-[13px] text-slate-300">{j.texte}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
