// Graphiques SupStage : SVG pur, sans dépendance. Chaque graphique reste lisible sans couleur
// (libellés et valeurs écrits) et ne montre que des données réellement saisies dans l'application.
import type { ReactNode } from "react";
import { cx } from "./ui";

/** Palette des graphiques : couleurs de marque d'abord, puis couleurs d'état */
export const COULEURS = {
  bleu: "#1D4F91",
  jalon: "#13A38F",
  ciel: "#5B9BD5",
  ambre: "#F2A93B",
  corail: "#E8604C",
  violet: "#7B6CD9",
  gris: "#CBD5E1",
} as const;
const SUITE = [COULEURS.bleu, COULEURS.jalon, COULEURS.ciel, COULEURS.violet, COULEURS.ambre, COULEURS.corail];

export interface Segment { libelle: string; valeur: number; couleur?: string }

const fmtPct = (v: number, total: number) => (total ? Math.round((v / total) * 100) : 0);

/** Anneau (donut) avec total au centre et légende chiffrée */
export function Anneau({ segments, centre, sousCentre, taille = 148, epaisseur = 18, legende = true, className }: {
  segments: Segment[]; centre?: ReactNode; sousCentre?: ReactNode; taille?: number; epaisseur?: number; legende?: boolean; className?: string;
}) {
  const total = segments.reduce((n, s) => n + s.valeur, 0);
  const r = (taille - epaisseur) / 2; const c = 2 * Math.PI * r;
  let cumul = 0;
  return (
    <div className={cx("flex flex-wrap items-center justify-center gap-5", className)}>
      <div className="relative shrink-0" style={{ width: taille, height: taille }}>
        <svg width={taille} height={taille} viewBox={`0 0 ${taille} ${taille}`} role="img" aria-label={segments.map((s) => `${s.libelle} : ${s.valeur}`).join(", ")} className="-rotate-90">
          <circle cx={taille / 2} cy={taille / 2} r={r} fill="none" stroke="#EEF1F5" strokeWidth={epaisseur} />
          {total > 0 && segments.map((s, i) => {
            const long = (s.valeur / total) * c; const ecart = segments.filter((x) => x.valeur > 0).length > 1 ? 2.5 : 0;
            const el = s.valeur > 0 ? (
              <circle key={s.libelle} cx={taille / 2} cy={taille / 2} r={r} fill="none" stroke={s.couleur ?? SUITE[i % SUITE.length]} strokeWidth={epaisseur}
                strokeDasharray={`${Math.max(0, long - ecart)} ${c}`} strokeDashoffset={-cumul} strokeLinecap="butt" />
            ) : null;
            cumul += long; return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {centre !== undefined && <span className="font-display text-2xl font-extrabold leading-none tracking-[-0.02em] text-slate-900">{centre}</span>}
          {sousCentre && <span className="mt-1 max-w-[70%] text-[11px] leading-tight text-slate-500">{sousCentre}</span>}
        </div>
      </div>
      {legende && (
        <ul className="min-w-[11rem] flex-1 space-y-2">
          {segments.map((s, i) => (
            <li key={s.libelle} className="flex items-center gap-2.5 text-sm">
              <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: s.couleur ?? SUITE[i % SUITE.length] }} />
              <span className="min-w-0 flex-1 text-slate-600">{s.libelle}</span>
              <span className="tabular font-semibold text-slate-900">{s.valeur}</span>
              <span className="tabular w-10 text-right text-xs text-slate-400">{fmtPct(s.valeur, total)} %</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Barres horizontales : classement ou étapes successives (entonnoir) */
export function BarresH({ donnees, base, couleur = COULEURS.bleu, degrade = false, max: maxImpose, unite }: {
  donnees: { libelle: string; valeur: number; couleur?: string; detail?: string }[]; base?: number; couleur?: string; degrade?: boolean; max?: number; unite?: string;
}) {
  const max = maxImpose ?? Math.max(1, base ?? 0, ...donnees.map((d) => d.valeur));
  return (
    <ul className="space-y-3">
      {donnees.map((d, i) => {
        const w = (d.valeur / max) * 100;
        const opac = degrade ? 1 - (i / Math.max(1, donnees.length)) * 0.55 : 1;
        return (
          <li key={d.libelle}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-[13px]">
              <span className="min-w-0 truncate text-slate-700">{d.libelle}</span>
              <span className="tabular shrink-0 font-semibold text-slate-900">{d.valeur}{base !== undefined && <span className="font-normal text-slate-400"> / {base}</span>}{unite && <span className="font-normal text-slate-400"> {unite}</span>}</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-[#EEF1F5]" aria-hidden>
              <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.max(d.valeur ? 2 : 0, w)}%`, background: d.couleur ?? couleur, opacity: opac }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Colonnes verticales (répartition par tranches) avec valeurs au-dessus */
export function Colonnes({ donnees, hauteur = 150, couleur = COULEURS.bleu }: { donnees: { libelle: string; valeur: number; couleur?: string }[]; hauteur?: number; couleur?: string }) {
  const max = Math.max(1, ...donnees.map((d) => d.valeur));
  return (
    <div role="img" aria-label={donnees.map((d) => `${d.libelle} : ${d.valeur}`).join(", ")}>
      <div className="relative flex items-end gap-2 sm:gap-3" style={{ height: hauteur }}>
        {[0.25, 0.5, 0.75, 1].map((g) => <div key={g} aria-hidden className="absolute inset-x-0 border-t border-dashed border-slate-200" style={{ bottom: `${g * (hauteur - 22)}px` }} />)}
        {donnees.map((d) => (
          <div key={d.libelle} className="relative flex flex-1 flex-col items-center justify-end">
            <span className="tabular mb-1 text-xs font-semibold text-slate-700">{d.valeur}</span>
            <div className="w-full max-w-[44px] rounded-t-md" style={{ height: Math.max(d.valeur ? 4 : 2, (d.valeur / max) * (hauteur - 22)), background: d.valeur ? (d.couleur ?? couleur) : "#E2E8F0" }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2 border-t border-slate-200 pt-2 sm:gap-3">
        {donnees.map((d) => <span key={d.libelle} className="flex-1 text-center text-[11px] leading-tight text-slate-500">{d.libelle}</span>)}
      </div>
    </div>
  );
}

/** Jauge circulaire compacte (pourcentage) */
export function JaugeCercle({ valeur, base, couleur = COULEURS.jalon, taille = 44 }: { valeur: number; base: number; couleur?: string; taille?: number }) {
  const p = base ? valeur / base : 0; const e = 5; const r = (taille - e) / 2; const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: taille, height: taille }}>
      <svg width={taille} height={taille} className="-rotate-90" aria-hidden>
        <circle cx={taille / 2} cy={taille / 2} r={r} fill="none" stroke="#EEF1F5" strokeWidth={e} />
        <circle cx={taille / 2} cy={taille / 2} r={r} fill="none" stroke={couleur} strokeWidth={e} strokeLinecap="round" strokeDasharray={`${p * c} ${c}`} />
      </svg>
      <span className="tabular absolute inset-0 flex items-center justify-center text-[10px] font-bold text-slate-700">{Math.round(p * 100)}%</span>
    </div>
  );
}

/** Barre empilée sur une ligne (répartition d'un total), avec légende */
export function BarreEmpilee({ segments, hauteur = 12 }: { segments: Segment[]; hauteur?: number }) {
  const total = segments.reduce((n, s) => n + s.valeur, 0);
  return (
    <div>
      <div className="flex w-full gap-[3px] overflow-hidden rounded-full" style={{ height: hauteur }} role="img" aria-label={segments.map((s) => `${s.libelle} : ${s.valeur}`).join(", ")}>
        {total === 0 ? <div className="h-full w-full bg-[#EEF1F5]" /> : segments.filter((s) => s.valeur > 0).map((s, i) => (
          <div key={s.libelle} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${(s.valeur / total) * 100}%`, background: s.couleur ?? SUITE[i % SUITE.length] }} />
        ))}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1">
        {segments.map((s, i) => (
          <li key={s.libelle} className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className="h-2 w-2 rounded-[2px]" style={{ background: s.couleur ?? SUITE[i % SUITE.length] }} />{s.libelle} <b className="tabular text-slate-900">{s.valeur}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
