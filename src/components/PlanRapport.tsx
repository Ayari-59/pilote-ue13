"use client";
import { useState } from "react";
import { Target, ListChecks, AlertTriangle, Lightbulb, ChevronDown, ChevronRight, ThumbsDown, ThumbsUp, MessageSquareText, StickyNote, Repeat } from "lucide-react";
import type { Etudiant, PartieTrame } from "@/lib/types";
import { ETATS_PARTIE, consignesAlternance, libellePages, suiviDe } from "@/lib/rapport";
import { actions } from "@/lib/store";
import { pagination, versionsAnnee } from "@/lib/rules";
import { Badge, Checkbox, Hypothese, ProgressBar, Select, StatutBadge, Textarea, cx, toast } from "./ui";

export const etatInfo = (id: string) => ETATS_PARTIE.find((x) => x.id === id) ?? ETATS_PARTIE[0];

/** Pages réellement déposées (dernière version) pour les parties 1 à 3 */
export function pagesDeposees(e: Etudiant, p: PartieTrame): number | undefined {
  if (!p.rapportKey || versionsAnnee(e).length === 0) return undefined;
  const pag = pagination(e);
  return p.rapportKey === "partie1" ? pag.p1 : p.rapportKey === "partie2" ? pag.p2 : pag.p3;
}

/** Statut posé par l'équipe sur la partie (Partie 1 à 3) : il prime sur l'état déclaré par l'élève */
export function statutEquipe(e: Etudiant, p: PartieTrame) {
  return p.rapportKey ? e.rapport[p.rapportKey]?.statut : undefined;
}

export function pagesHorsLimite(p: PartieTrame, n?: number) {
  if (n === undefined) return false;
  return (p.pagesMax !== undefined && n > p.pagesMax) || (p.pagesMin !== undefined && n < p.pagesMin);
}

function Bloc({ b, ouvert, onToggle }: { b: PartieTrame["blocs"][number]; ouvert: boolean; onToggle: () => void }) {
  return (
    <li className="rounded-lg border border-slate-200 bg-white">
      <button type="button" onClick={onToggle} aria-expanded={ouvert}
        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50">
        <span>{b.titre}</span>
        {ouvert ? <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" /> : <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />}
      </button>
      {ouvert && (
        <div className="space-y-2 border-t border-slate-100 px-3 py-3 text-sm">
          <p className="text-slate-700">{b.consigne}</p>
          {b.exemple && (
            <div className="rounded-md bg-emerald-50 px-3 py-2 text-emerald-900">
              <p className="mb-0.5 flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-emerald-700"><ThumbsUp className="h-3.5 w-3.5" />Exemple</p>
              <p>{b.exemple}</p>
            </div>
          )}
          {b.aEviter && (
            <div className="rounded-md bg-rose-50 px-3 py-2 text-rose-900">
              <p className="mb-0.5 flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-rose-700"><ThumbsDown className="h-3.5 w-3.5" />À éviter</p>
              <p>{b.aEviter}</p>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

/**
 * Fiche détaillée d'une partie du plan : objectif, attendus, sous-parties balisées (consigne + exemple),
 * erreurs fréquentes et, pour l'étudiant, auto-vérification, état et notes personnelles.
 */
export function PartieDetail({ partie, etudiant, alternant }: { partie: PartieTrame; etudiant?: Etudiant; alternant?: boolean }) {
  const [ouverts, setOuverts] = useState<Record<string, boolean>>(() => (partie.blocs[0] ? { [partie.blocs[0].id]: true } : {}));
  const suivi = etudiant ? suiviDe(etudiant, partie.id) : undefined;
  const [notes, setNotes] = useState(suivi?.notes ?? "");
  const faits = suivi ? partie.verifications.filter((x) => suivi.verifs[x.id]).length : 0;
  const retourEquipe = etudiant && partie.rapportKey ? etudiant.rapport[partie.rapportKey] : undefined;
  const pages = etudiant ? pagesDeposees(etudiant, partie) : undefined;
  const lib = libellePages(partie);
  const tous = partie.blocs.every((b) => ouverts[b.id]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="indigo">{partie.court}</Badge>
          {lib && <Badge tone={pagesHorsLimite(partie, pages) ? "rose" : "slate"}>{pages !== undefined ? `${pages} p. déposées · ` : ""}{lib}</Badge>}
          {partie.horsTotal && (partie.pagesMax !== undefined || partie.pagesMin !== undefined) && <Badge>hors total</Badge>}
          {partie.hypothese && <Hypothese texte="Recommandation d'usage, à confirmer par l'équipe" />}
        </div>
        <h3 className="mt-2 text-lg font-semibold text-slate-900">{partie.titre}</h3>
        <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-700"><Target className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />{partie.objectif}</p>
      </div>

      {retourEquipe && (retourEquipe.statut !== "Non déposé" || retourEquipe.commentaire) && (
        <div className="flex flex-wrap items-start gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
          <MessageSquareText className="mt-0.5 h-4 w-4 text-slate-500" />
          <span className="font-medium text-slate-700">Retour de l&apos;équipe :</span>
          <StatutBadge statut={retourEquipe.statut} />
          {retourEquipe.commentaire && <span className="text-slate-600">{retourEquipe.commentaire}</span>}
        </div>
      )}

      <section>
        <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800"><ListChecks className="h-4 w-4 text-indigo-600" />Ce que le jury attend</h4>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{partie.attendus.map((a, i) => <li key={i}>{a}</li>)}</ul>
      </section>

      {partie.blocs.length > 0 && (
        <section>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h4 className="flex items-center gap-1.5 text-sm font-semibold text-slate-800"><Lightbulb className="h-4 w-4 text-indigo-600" />Plan balisé : consignes et exemples</h4>
            <button type="button" className="inline-flex min-h-6 items-center text-xs font-medium text-indigo-700 hover:underline"
              onClick={() => setOuverts(tous ? {} : Object.fromEntries(partie.blocs.map((b) => [b.id, true])))}>{tous ? "Tout replier" : "Tout déplier"}</button>
          </div>
          <ol className="space-y-2">
            {partie.blocs.map((b) => <Bloc key={b.id} b={b} ouvert={!!ouverts[b.id]} onToggle={() => setOuverts((o) => ({ ...o, [b.id]: !o[b.id] }))} />)}
          </ol>
        </section>
      )}

      {alternant && consignesAlternance(partie).length > 0 && (
        <section className="rounded-lg border border-violet-200 bg-violet-50 px-3 py-2.5">
          <h4 className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-violet-900"><Repeat className="h-4 w-4" />Si vous êtes en alternance</h4>
          <ul className="list-disc space-y-0.5 pl-5 text-sm text-violet-900">{consignesAlternance(partie).map((x, i) => <li key={i}>{x}</li>)}</ul>
        </section>
      )}

      {partie.erreurs.length > 0 && (
        <section className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
          <h4 className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-amber-900"><AlertTriangle className="h-4 w-4" />Erreurs fréquentes</h4>
          <ul className="list-disc space-y-0.5 pl-5 text-sm text-amber-900">{partie.erreurs.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </section>
      )}

      <section className="rounded-lg border border-slate-200 bg-white p-3">
        <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800"><ListChecks className="h-4 w-4 text-emerald-600" />Auto-vérification avant dépôt</h4>
        {etudiant && suivi ? (
          <>
            <div className="mb-3"><ProgressBar value={faits} max={partie.verifications.length} tone={faits === partie.verifications.length ? "emerald" : "indigo"} label={`${faits} / ${partie.verifications.length} points vérifiés`} size="sm" /></div>
            <ul className="space-y-2">
              {partie.verifications.map((x) => (
                <li key={x.id}>
                  <Checkbox checked={!!suivi.verifs[x.id]} label={x.libelle}
                    onChange={(val) => actions.majSuiviRapport(etudiant.id, partie.id, (sp) => {
                      sp.verifs[x.id] = val;
                      if (val && sp.etat === "a-faire") sp.etat = "en-cours";
                    })} />
                </li>
              ))}
            </ul>
            {faits === partie.verifications.length && partie.verifications.length > 0 && suivi.etat !== "relu" && (
              <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Tous les points sont vérifiés : vous pouvez passer cette partie à « Relue et vérifiée ».</p>
            )}
          </>
        ) : (
          <ul className="space-y-1.5 text-sm text-slate-700">{partie.verifications.map((x) => <li key={x.id} className="flex gap-2"><span className="text-slate-300">☐</span>{x.libelle}</li>)}</ul>
        )}
      </section>

      {etudiant && suivi && (
        <section className="grid gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-[220px_1fr]">
          <div>
            {retourEquipe?.statut === "Validé" ? (
              <>
                <p className="mb-1 text-sm font-semibold text-slate-800">Où j&apos;en suis</p>
                <p data-testid="partie-validee" className="rounded-md bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">Validée par l&apos;équipe</p>
                <p className="mt-1 text-xs text-slate-500">L&apos;équipe a validé cette partie : son statut remplace votre propre suivi.</p>
              </>
            ) : (<>
            <label className="mb-1 block text-sm font-semibold text-slate-800" htmlFor={`etat-${partie.id}`}>Où j&apos;en suis</label>
            {retourEquipe?.statut === "À revoir" && <p className="mb-1 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-800">L&apos;équipe demande de revoir cette partie.</p>}
            <Select id={`etat-${partie.id}`} value={suivi.etat}
              onChange={(ev) => { const etat = ev.target.value as typeof suivi.etat; actions.majSuiviRapport(etudiant.id, partie.id, (sp) => { sp.etat = etat; }); }}>
              {ETATS_PARTIE.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </Select>
            </>)}
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-slate-800" htmlFor={`notes-${partie.id}`}><StickyNote className="h-4 w-4 text-slate-500" />Mes notes et idées pour cette partie</label>
            <Textarea id={`notes-${partie.id}`} rows={3} value={notes} onChange={(ev) => setNotes(ev.target.value)}
              placeholder="Brouillon de plan, sources à citer, questions pour mon tuteur…"
              onBlur={() => { if (notes !== (suivi.notes ?? "")) { actions.majSuiviRapport(etudiant.id, partie.id, (sp) => { sp.notes = notes; }); toast("Notes enregistrées"); } }} />
            <p className="mt-1 text-xs text-slate-500">Visibles par vous et par l&apos;équipe pédagogique. Enregistrées quand vous quittez le champ.</p>
          </div>
        </section>
      )}
    </div>
  );
}

/** Liste verticale des parties du plan (navigation) */
export function SommairePlan({ parties, actif, onChoisir, etudiant, annee }: {
  parties: PartieTrame[]; actif: string; onChoisir: (id: string) => void; etudiant?: Etudiant; annee?: Set<string>;
}) {
  return (
    <ol className="space-y-1">
      {parties.map((p, i) => {
        const sp = etudiant ? suiviDe(etudiant, p.id) : undefined;
        const faits = sp ? p.verifications.filter((x) => sp.verifs[x.id]).length : 0;
        const et = sp ? etatInfo(sp.etat) : undefined;
        const st = etudiant ? statutEquipe(etudiant, p) : undefined;
        const valide = st === "Validé";
        const lib = libellePages(p);
        return (
          <li key={p.id}>
            <button type="button" onClick={() => onChoisir(p.id)} aria-current={actif === p.id ? "step" : undefined}
              className={cx("flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left transition",
                actif === p.id ? "bg-indigo-50 ring-1 ring-indigo-200" : "hover:bg-slate-50")}>
              <span className={cx("mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                valide || sp?.etat === "relu" ? "bg-emerald-500 text-white" : sp?.etat === "redige" ? "bg-sky-500 text-white" : sp?.etat === "en-cours" ? "bg-amber-400 text-white" : "bg-slate-200 text-slate-600")}>{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-slate-800">{p.court}{p.court !== p.titre && <span className="font-normal text-slate-500"> · {p.titre}</span>}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                  {lib && <span>{lib}</span>}
                  {valide ? <span className="font-medium text-emerald-700">· Validée par l&apos;équipe</span> : st === "À revoir" ? <span className="font-medium text-amber-700">· À revoir (équipe)</span> : et && <span>· {et.label}</span>}
                  {sp && p.verifications.length > 0 && <span>· {faits}/{p.verifications.length}</span>}
                  {annee && annee.has(p.id) && <Badge tone="indigo" className="!px-1.5 !py-0 text-xs">cette année</Badge>}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
