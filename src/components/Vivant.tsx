"use client";
// Direction « Tableau vivant » (04/12/2026) : mini-courbes, courbe cumulée, entonnoir et parcours de l'étudiant.
// Les tracés se dessinent à l'arrivée (classes vivant-* de globals.css, coupées par prefers-reduced-motion).
// Chaque graphique a un équivalent texte pour les lecteurs d'écran.
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, type LucideIcon } from "lucide-react";
import { cx } from "./ui";

const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

/** Mini-courbe (sparkline) avec aire en dégradé */
export function MiniCourbe({ valeurs, couleur, largeur = 96, hauteur = 36, id }: { valeurs: number[]; couleur: string; largeur?: number; hauteur?: number; id: string }) {
  const max = Math.max(1, ...valeurs); const n = valeurs.length;
  const pts = valeurs.map((v, i) => [(i * largeur) / Math.max(1, n - 1), hauteur - 4 - (v / max) * (hauteur - 8)] as const);
  const d = "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L");
  const der = pts[pts.length - 1];
  return (
    <svg aria-hidden width={largeur} height={hauteur} viewBox={`0 0 ${largeur} ${hauteur}`} className="shrink-0 overflow-visible">
      <defs><linearGradient id={`mc-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={couleur} stopOpacity=".28" /><stop offset="1" stopColor={couleur} stopOpacity="0" /></linearGradient></defs>
      <path className="vivant-fondu" d={`${d} L${largeur} ${hauteur} L0 ${hauteur} Z`} fill={`url(#mc-${id})`} />
      <path className="vivant-trace" pathLength={1} d={d} fill="none" stroke={couleur} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={der[0]} cy={der[1]} r="3.5" fill={couleur} />
    </svg>
  );
}

/** Carte d'activité : total, évolution sur 7 jours et mini-courbe des 10 dernières semaines */
export function CarteTendance({ titre, total, semaine, valeurs, couleur, href, icone: Icone, id, delai = 0 }: {
  titre: string; total: number; semaine: number; valeurs: number[]; couleur: string; href?: string; icone: LucideIcon; id: string; delai?: number;
}) {
  const corps = (
    <div className="aurore-entree flex h-full flex-col rounded-2xl border border-slate-200/70 bg-white p-4 shadow-carte transition duration-200 hover:-translate-y-0.5 hover:shadow-flottant sm:p-5" style={{ animationDelay: `${delai}s` }}>
      <p className="flex items-center gap-2 text-[13px] font-semibold text-slate-700"><Icone className="h-4 w-4" style={{ color: couleur }} aria-hidden />{titre}</p>
      <div className="mt-2 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-[2rem] font-extrabold leading-none tracking-[-0.02em] text-nuit-900">{total}</p>
          <p className="mt-2 flex items-center gap-1.5 whitespace-nowrap text-xs text-slate-500">
            <span className={cx("inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-bold", semaine ? "bg-jalon-50 text-jalon-700" : "bg-slate-100 text-slate-600")}>
              {semaine > 0 && <ArrowUpRight className="h-3 w-3" strokeWidth={2.6} aria-hidden />}{semaine > 0 ? `+${semaine}` : "0"}
            </span>en 7 jours
          </p>
        </div>
        <MiniCourbe valeurs={valeurs} couleur={couleur} id={id} />
      </div>
      <p className="sr-only">Par semaine sur les {valeurs.length} dernières semaines : {valeurs.join(", ")}.</p>
    </div>
  );
  return href ? <Link href={href} className="block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2">{corps}</Link> : corps;
}

export interface Serie { libelle: string; couleur: string; points: { semaine: string; valeur: number }[] }

/** Courbe cumulée de plusieurs séries depuis la rentrée, avec le point d'aujourd'hui mis en valeur */
export function CourbeCumul({ series, max: maxImpose }: { series: Serie[]; max?: number }) {
  const W = 640, H = 230, G = 34, B = 26, D = 14;
  const n = Math.max(...series.map((s) => s.points.length));
  const max = Math.max(1, maxImpose ?? 0, ...series.flatMap((s) => s.points.map((p) => p.valeur)));
  const pas = max <= 10 ? Math.ceil(max / 2) : Math.ceil(max / 4 / 5) * 5;
  const haut = Math.max(pas, Math.ceil(max / pas) * pas);
  const sx = (i: number) => G + (i * (W - G - D)) / Math.max(1, n - 1);
  const sy = (v: number) => H - B - (v / haut) * (H - B - 12);
  const ref = series[0]?.points ?? [];
  const reperes = ref.map((p, i) => ({ i, m: Number(p.semaine.slice(5, 7)) - 1, j: Number(p.semaine.slice(8, 10)) })).filter((x, k, a) => k === 0 || x.m !== a[k - 1].m);
  const grilles: number[] = []; for (let v = 0; v <= haut; v += pas) grilles.push(v);
  const resume = series.map((s) => `${s.libelle} : ${s.points[s.points.length - 1]?.valeur ?? 0}`).join(", ");
  return (
    <figure className="m-0">
      <svg role="img" aria-label={`Cumul depuis la rentrée. Aujourd'hui : ${resume}.`} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible">
        {grilles.map((v) => (
          <g key={v}><line x1={G} x2={W - D} y1={sy(v)} y2={sy(v)} stroke="#E8E8E1" /><text x={G - 8} y={sy(v) + 4} textAnchor="end" fontSize="11" fill="#5B6779">{v}</text></g>
        ))}
        {reperes.map((r) => <text key={r.i} x={sx(r.i)} y={H - 6} textAnchor={r.i === 0 ? "start" : "middle"} fontSize="11" fill="#5B6779">{MOIS[r.m]}</text>)}
        <line x1={sx(n - 1)} x2={sx(n - 1)} y1={8} y2={H - B} stroke="#0F2240" strokeDasharray="3 4" opacity=".3" />
        {series.map((s, k) => {
          const pts = s.points.map((p, i) => [sx(i), sy(p.valeur)] as const);
          const d = "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L");
          const der = pts[pts.length - 1];
          return (
            <g key={s.libelle}>
              <defs><linearGradient id={`cc-${k}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.couleur} stopOpacity={k === 0 ? 0.26 : 0.1} /><stop offset="1" stopColor={s.couleur} stopOpacity="0" /></linearGradient></defs>
              <path className="vivant-fondu" d={`${d} L${der[0]} ${H - B} L${pts[0][0]} ${H - B} Z`} fill={`url(#cc-${k})`} />
              <path className="vivant-trace" style={{ animationDelay: `${k * 0.2}s` }} pathLength={1} d={d} fill="none" stroke={s.couleur} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={der[0]} cy={der[1]} r="4.5" fill="#fff" stroke={s.couleur} strokeWidth="2.6" />
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-600">
        {series.map((s) => (
          <span key={s.libelle} className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s.couleur }} />{s.libelle} <b className="tabular text-slate-900">{s.points[s.points.length - 1]?.valeur ?? 0}</b></span>
        ))}
      </figcaption>
    </figure>
  );
}

/** Entonnoir du parcours : une barre par étape, remplie à l'arrivée, avec effectif et pourcentage */
export function Entonnoir({ etapes, base }: { etapes: { libelle: string; valeur: number; base?: number; couleur: string; href?: string }[]; base: number }) {
  return (
    <ol className="space-y-3.5">
      {etapes.map((e, i) => {
        const b = e.base ?? base; const pct = b ? Math.round((e.valeur / b) * 100) : 0;
        const ligne = (
          <>
            <span className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className="min-w-0 truncate text-slate-700">{e.libelle}</span>
              <span className="tabular shrink-0 font-bold text-nuit-900">{e.valeur}<span className="font-normal text-slate-500"> / {b} · {pct} %</span></span>
            </span>
            <span aria-hidden className="mt-1.5 block h-2.5 overflow-hidden rounded-full bg-[#EEF0F3]">
              <span className="aurore-jauge block h-full rounded-full" style={{ width: `${Math.max(e.valeur ? 2 : 0, pct)}%`, background: `linear-gradient(90deg, ${e.couleur}, ${e.couleur}cc)`, animationDelay: `${0.15 * i}s` }} />
            </span>
          </>
        );
        return <li key={e.libelle}>{e.href ? <Link href={e.href} className="block rounded-md outline-offset-4 hover:opacity-90">{ligne}</Link> : ligne}</li>;
      })}
    </ol>
  );
}

/** Anneau de progression animé (ex. semaines validées) */
export function AnneauProgression({ valeur, base, libelle, taille = 152 }: { valeur: number; base: number; libelle: ReactNode; taille?: number }) {
  const e = 14; const r = (taille - e) / 2; const p = base ? Math.min(1, valeur / base) : 0;
  return (
    <div className="relative shrink-0" style={{ width: taille, height: taille }}>
      <svg aria-hidden width={taille} height={taille} viewBox={`0 0 ${taille} ${taille}`} className="-rotate-90">
        <defs><linearGradient id="anneau-vivant" x1="0" x2="1"><stop offset="0" stopColor="#1D4F91" /><stop offset="1" stopColor="#13A38F" /></linearGradient></defs>
        <circle cx={taille / 2} cy={taille / 2} r={r} fill="none" stroke="#EEF0F3" strokeWidth={e} />
        {p > 0 && <circle className="vivant-anneau" cx={taille / 2} cy={taille / 2} r={r} fill="none" stroke="url(#anneau-vivant)" strokeWidth={e} strokeLinecap="round" pathLength={1} strokeDasharray={`${p} 1`} />}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-[2.1rem] font-extrabold leading-none text-nuit-900">{valeur}<span className="text-lg text-slate-500">/{base}</span></span>
        <span className="mt-1 max-w-[70%] text-xs font-semibold leading-tight text-slate-600">{libelle}</span>
      </div>
    </div>
  );
}

export interface EtapeParcours { libelle: string; detail: string; fait: boolean }

/** Frise du parcours de l'étudiant : étapes faites (cochées), étape en cours (pulsante), étapes à venir (pointillés) */
export function FriseParcours({ etapes }: { etapes: EtapeParcours[] }) {
  const encours = etapes.findIndex((e) => !e.fait);
  return (
    <ol className="flex flex-col gap-4 sm:flex-row sm:gap-0">
      {etapes.map((e, i) => {
        const etat = e.fait ? "fait" : i === encours ? "encours" : "avenir";
        return (
          <li key={e.libelle} className="flex min-w-0 gap-3 sm:flex-1 sm:flex-col sm:gap-0">
            <span className="flex items-center sm:w-full">
              <span className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                etat === "fait" && "bg-jalon-500 text-white", etat === "encours" && "vivant-pulse bg-indigo-600 text-white", etat === "avenir" && "border-2 border-dashed border-slate-400 bg-white text-slate-600")}>
                {etat === "fait" ? <Check className="h-[18px] w-[18px]" strokeWidth={3} aria-hidden /> : <span className="text-xs font-bold">{i + 1}</span>}
              </span>
              {i < etapes.length - 1 && (
                <span aria-hidden className="mx-2 hidden h-1 flex-1 overflow-hidden rounded bg-[#EEF0F3] sm:block">
                  <span className="aurore-jauge block h-full rounded bg-jalon-500" style={{ width: e.fait ? "100%" : "0%", animationDelay: `${0.2 * i}s` }} />
                </span>
              )}
            </span>
            <span className="min-w-0 sm:mt-2.5 sm:pr-3">
              <span lang="fr" className="block hyphens-auto break-words text-sm font-bold text-nuit-900">{e.libelle}</span>
              <span className={cx("block text-xs", etat === "encours" ? "font-semibold text-indigo-700" : "text-slate-500")}>
                {etat === "fait" ? "Fait · " : etat === "encours" ? "En cours · " : "À venir · "}{e.detail}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
