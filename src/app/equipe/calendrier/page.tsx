"use client";
import { useEffect, useState } from "react";
import { CalendarDays, CalendarClock, Plus, Trash2, Mic, Briefcase, BellRing, CalendarRange, ArrowRightCircle, GraduationCap } from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import { echeances, formatDate, parametresDe, dureeCreneau, anneeSuivanteLibelle, type EcheanceCalendrier } from "@/lib/rules";
import type { GuideId } from "@/lib/types";
import { Badge, Button, Callout, Card, Field, FilterChips, Input, PageHeader, toast, cx } from "@/components/ui";
import { CarteAnnee, CarteDelais, CartePeriodes, CarteSoutenances, ChampDiffere } from "@/components/Reglages";

const PUBLICS: { id: GuideId; label: string; tone: "indigo" | "sky" | "violet" | "emerald" }[] = [
  { id: "DCG1", label: "DCG 1", tone: "indigo" },
  { id: "DCG2", label: "DCG 2", tone: "sky" },
  { id: "DCG3", label: "DCG 3", tone: "violet" },
  { id: "TUTEUR", label: "Tuteurs", tone: "emerald" },
];
const tonPublic = (g: GuideId) => PUBLICS.find((p) => p.id === g)!.tone;
const libPublic = (g: GuideId) => PUBLICS.find((p) => p.id === g)!.label;

function EtatEcheance({ e, rappel }: { e: EcheanceCalendrier; rappel: number }) {
  if (!e.date) return <Badge tone="amber">Date à fixer</Badge>;
  if (e.jours < 0) return <Badge tone="slate">Passée</Badge>;
  if (e.jours === 0) return <Badge tone="rose">Aujourd&apos;hui</Badge>;
  if (e.jours <= rappel) return <Badge tone="amber">Dans {e.jours} j</Badge>;
  return <Badge tone="emerald">Dans {e.jours} j</Badge>;
}

export default function Calendrier() {
  const s = useAppState();
  const p = parametresDe(s);
  const [filtre, setFiltre] = useState<"tous" | GuideId>("tous");
  const [nouv, setNouv] = useState<{ guide: GuideId; libelle: string; date: string }>({ guide: "DCG1", libelle: "", date: "" });
  const liste = echeances(s, filtre === "tous" ? undefined : [filtre]);
  const aVenir = echeances(s).filter((e) => e.date && e.jours >= 0);
  const proches = aVenir.filter((e) => e.jours <= p.delaiRappelEcheance).length;
  const sansGuides = s.guides.length === 0;

  // Regroupement par mois pour la vue annuelle
  const parMois = new Map<string, EcheanceCalendrier[]>();
  echeances(s).filter((e) => e.date).forEach((e) => { const k = e.date.slice(0, 7); parMois.set(k, [...(parMois.get(k) ?? []), e]); });
  const nomMois = (k: string) => new Date(k + "-15T12:00:00").toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

  return (
    <div>
      <PageHeader eyebrow="Pilotage" icon={CalendarDays} title="Calendrier et échéances"
        subtitle={`Année ${s.anneeUniversitaire} : toutes les dates de l'UE 13 au même endroit. Chaque modification est reprise dans les guides, les alertes et les espaces étudiants et tuteurs.`} />

      {sansGuides && <Callout tone="amber" title="Calendrier vide">Les guides et leurs échéances s&apos;installent à la première connexion d&apos;un membre de l&apos;équipe.</Callout>}

      <div className="grid gap-5 lg:grid-cols-3">
        <CarteAnnee />
        <CarteDelais />
        <CartePeriodes />
        <CarteSoutenances className="lg:col-span-3" />
      </div>

      {/* Échéances */}
      <Card title="Échéances par promotion" icon={CalendarClock} className="mt-5"
        actions={<FilterChips value={filtre} onChange={(v) => setFiltre(v as "tous" | GuideId)} options={[{ value: "tous", label: "Toutes" }, ...PUBLICS.map((x) => ({ value: x.id, label: x.label }))]} />}>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
              <tr><th className="py-2 pr-3">Public</th><th className="py-2 pr-3">Échéance</th><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">État</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {liste.map((e) => (
                <tr key={`${e.guideId}-${e.id}`} className={cx(e.jours < 0 && "bg-slate-50/70")}>
                  <td className="py-2 pr-3"><Badge tone={tonPublic(e.guideId)}>{libPublic(e.guideId)}</Badge></td>
                  <td className="py-2 pr-3"><ChampDiffere className="min-w-[16rem]" label={`Libellé de l'échéance (${libPublic(e.guideId)})`} value={e.libelle} onCommit={(v) => v.trim() && actions.majEcheance(e.guideId, e.id, { libelle: v.trim() })} /></td>
                  <td className="py-2 pr-3"><Input type="date" className="w-40" aria-label={`Date : ${e.libelle}`} value={e.date} onChange={(ev) => actions.majEcheance(e.guideId, e.id, { date: ev.target.value })} /></td>
                  <td className="py-2 pr-3"><EtatEcheance e={e} rappel={p.delaiRappelEcheance} /></td>
                  <td className="py-2 text-right">
                    <Button size="sm" variant="ghost" icon={Trash2} aria-label="Supprimer l'échéance" disabled={e.guideId === "DCG3" && e.id === "d3-1"}
                      title={e.guideId === "DCG3" && e.id === "d3-1" ? "Liée à la clôture des inscriptions DCG 3" : "Supprimer"}
                      onClick={() => { if (window.confirm(`Supprimer « ${e.libelle} » ?`)) { actions.supprimerEcheance(e.guideId, e.id); toast("Échéance supprimée", "info"); } }} />
                  </td>
                </tr>
              ))}
              {liste.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-sm text-slate-500">Aucune échéance.</td></tr>}
            </tbody>
          </table>
        </div>
        <form className="mt-4 grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-[8rem_1fr_11rem_auto]" onSubmit={(ev) => {
          ev.preventDefault();
          if (!nouv.libelle.trim() || !nouv.date) return;
          actions.ajouterEcheance(nouv.guide, nouv.libelle.trim(), nouv.date);
          toast(`Échéance ajoutée (${libPublic(nouv.guide)})`); setNouv({ ...nouv, libelle: "", date: "" });
        }}>
          <select aria-label="Public" value={nouv.guide} onChange={(e) => setNouv({ ...nouv, guide: e.target.value as GuideId })} className="rounded-lg border border-slate-300 px-2 py-2 text-sm">
            {PUBLICS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
          <Input aria-label="Libellé de la nouvelle échéance" placeholder="Nouvelle échéance (ex. Dépôt de la fiche signalétique)" value={nouv.libelle} onChange={(e) => setNouv({ ...nouv, libelle: e.target.value })} />
          <Input type="date" aria-label="Date" value={nouv.date} onChange={(e) => setNouv({ ...nouv, date: e.target.value })} />
          <Button type="submit" icon={Plus} disabled={!nouv.libelle.trim() || !nouv.date}>Ajouter</Button>
        </form>
      </Card>

      {/* Vue annuelle */}
      <Card title="Vue annuelle" icon={CalendarRange} className="mt-5">
        {parMois.size === 0 ? <p className="text-sm text-slate-500">Aucune date fixée.</p> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...parMois.entries()].map(([k, l]) => (
              <div key={k} className="rounded-lg border border-slate-200 p-3">
                <p className="mb-2 text-sm font-semibold capitalize text-slate-800">{nomMois(k)}</p>
                <ul className="space-y-1.5">
                  {l.map((e) => (
                    <li key={`${e.guideId}-${e.id}`} className={cx("flex items-start gap-2 text-xs", e.jours < 0 && "[&_*]:!text-slate-500")}>
                      <span className="w-6 shrink-0 font-semibold tabular-nums text-slate-700">{e.date.slice(8, 10)}</span>
                      <Badge tone={tonPublic(e.guideId)}>{libPublic(e.guideId)}</Badge>
                      <span className="text-slate-700">{e.libelle}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
