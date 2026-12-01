"use client";
import { useEffect, useState } from "react";
import { CalendarDays, CalendarClock, Plus, Trash2, Mic, Briefcase, BellRing, CalendarRange, ArrowRightCircle, GraduationCap } from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import { echeances, formatDate, parametresDe, dureeCreneau, anneeSuivanteLibelle, type EcheanceCalendrier } from "@/lib/rules";
import type { GuideId } from "@/lib/types";
import { Badge, Button, Callout, Card, Field, FilterChips, Input, PageHeader, toast, cx } from "@/components/ui";

const PUBLICS: { id: GuideId; label: string; tone: "indigo" | "sky" | "violet" | "emerald" }[] = [
  { id: "DCG1", label: "DCG 1", tone: "indigo" },
  { id: "DCG2", label: "DCG 2", tone: "sky" },
  { id: "DCG3", label: "DCG 3", tone: "violet" },
  { id: "TUTEUR", label: "Tuteurs", tone: "emerald" },
];
const tonPublic = (g: GuideId) => PUBLICS.find((p) => p.id === g)!.tone;
const libPublic = (g: GuideId) => PUBLICS.find((p) => p.id === g)!.label;

/** Champ texte ou nombre enregistré à la sortie du champ (évite une écriture par frappe) */
function ChampDiffere({ value, onCommit, type = "text", className, min, label }: { value: string | number; onCommit: (v: string) => void; type?: string; className?: string; min?: number; label?: string }) {
  const [v, setV] = useState(String(value));
  useEffect(() => setV(String(value)), [value]);
  return <Input type={type} min={min} value={v} className={className} aria-label={label} onChange={(e) => setV(e.target.value)}
    onBlur={() => { if (v !== String(value)) onCommit(v); }} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} />;
}
const entier = (v: string, min = 0) => Math.max(min, Math.round(Number(v) || 0));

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
      <PageHeader eyebrow="Pilotage" icon={CalendarDays} title="Calendrier & échéances"
        subtitle={`Année ${s.anneeUniversitaire} : toutes les dates de l'UE 13 au même endroit. Chaque modification est reprise dans les guides, les alertes et les espaces étudiants et tuteurs.`} />

      {sansGuides && <Callout tone="amber" title="Calendrier vide">Les guides et leurs échéances s&apos;installent à la première connexion d&apos;un membre de l&apos;équipe.</Callout>}

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Année et clôture */}
        <Card title="Année universitaire" icon={GraduationCap}>
          <div className="space-y-3">
            <Field label="Libellé de l'année"><ChampDiffere value={s.anneeUniversitaire} onCommit={(v) => { actions.setAnneeUniversitaire(v.trim() || s.anneeUniversitaire); toast("Année mise à jour"); }} /></Field>
            <Field label="Clôture des inscriptions DCG 3" hint="Date limite pour justifier les 8 semaines de stage. Liée à l'échéance correspondante du guide DCG 3.">
              <Input type="date" value={s.dateClotureInscriptionsDCG3} onChange={(e) => e.target.value && actions.setClotureDCG3(e.target.value)} />
            </Field>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-600">Préparer <b>{anneeSuivanteLibelle(s.anneeUniversitaire)}</b> : toutes les dates (échéances, périodes de stage, soutenances, clôture) sont avancées d&apos;un an. Vous ajustez ensuite au jour près.</p>
              <Button size="sm" variant="secondary" className="mt-2" icon={ArrowRightCircle} onClick={() => {
                if (!window.confirm(`Passer à l'année ${anneeSuivanteLibelle(s.anneeUniversitaire)} ? Toutes les dates du calendrier et de la progression des cours seront décalées d'un an.`)) return;
                actions.passerAnneeSuivante(); toast("Calendrier décalé d'un an : vérifiez les dates");
              }}>Passer à l&apos;année suivante</Button>
            </div>
          </div>
        </Card>

        {/* Délais d'alerte */}
        <Card title="Délais d'alerte" icon={BellRing}>
          <div className="space-y-3">
            <Field label="Alerte convention non signée" hint="Nombre de jours avant le début du stage à partir duquel une convention incomplète est signalée.">
              <div className="flex items-center gap-2"><span className="text-sm text-slate-500">J-</span>
                <ChampDiffere type="number" min={1} className="w-24" label="Alerte convention non signée (jours avant le début du stage)" value={p.delaiAlerteConvention} onCommit={(v) => actions.majParametres((x) => { x.delaiAlerteConvention = entier(v, 1); })} /><span className="text-sm text-slate-500">jours</span></div>
            </Field>
            <Field label="Échéance « proche »" hint="Une échéance est mise en avant (tableau de bord, portails) quand elle tombe dans ce délai.">
              <div className="flex items-center gap-2"><ChampDiffere type="number" min={1} className="w-24" label="Échéance proche (jours)" value={p.delaiRappelEcheance} onCommit={(v) => actions.majParametres((x) => { x.delaiRappelEcheance = entier(v, 1); })} /><span className="text-sm text-slate-500">jours</span></div>
            </Field>
            <p className="text-xs text-slate-500">{aVenir.length} échéance(s) à venir, dont <b>{proches}</b> dans les {p.delaiRappelEcheance} prochains jours.</p>
          </div>
        </Card>

        {/* Périodes de stage */}
        <Card title="Périodes de stage" icon={Briefcase}>
          <div className="space-y-4">
            {(["DCG1", "DCG2"] as const).map((n) => (
              <div key={n}>
                <p className="mb-1 text-sm font-medium text-slate-800">Stage {n === "DCG1" ? "DCG 1" : "DCG 2"}</p>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Début"><Input type="date" value={p.periodesStage[n].debut} onChange={(e) => actions.majParametres((x) => { x.periodesStage[n].debut = e.target.value; })} /></Field>
                  <Field label="Fin" error={p.periodesStage[n].fin < p.periodesStage[n].debut ? "Avant le début" : undefined}><Input type="date" value={p.periodesStage[n].fin} onChange={(e) => actions.majParametres((x) => { x.periodesStage[n].fin = e.target.value; })} /></Field>
                </div>
              </div>
            ))}
            <p className="text-xs text-slate-500">Dates proposées par défaut à la saisie d&apos;un stage (modifiables pour chaque élève).</p>
          </div>
        </Card>

        {/* Soutenances */}
        <Card title="Soutenances blanches" icon={Mic} className="lg:col-span-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Du"><Input type="date" value={p.soutenances.dateDebut} onChange={(e) => actions.majParametres((x) => { x.soutenances.dateDebut = e.target.value; })} /></Field>
            <Field label="Au" error={p.soutenances.dateFin < p.soutenances.dateDebut ? "Avant la date de début" : undefined}><Input type="date" value={p.soutenances.dateFin} onChange={(e) => actions.majParametres((x) => { x.soutenances.dateFin = e.target.value; })} /></Field>
            <Field label="Premier créneau"><Input type="time" value={p.soutenances.heureDebut} onChange={(e) => actions.majParametres((x) => { x.soutenances.heureDebut = e.target.value; })} /></Field>
            <Field label="Fin de journée"><Input type="time" value={p.soutenances.heureFin} onChange={(e) => actions.majParametres((x) => { x.soutenances.heureFin = e.target.value; })} /></Field>
            <Field label="Salle par défaut"><ChampDiffere value={p.soutenances.salle} onCommit={(v) => actions.majParametres((x) => { x.soutenances.salle = v.trim(); })} /></Field>
            <Field label="Exposé (min)"><ChampDiffere type="number" min={1} value={p.soutenances.dureeExposeMin} onCommit={(v) => actions.majParametres((x) => { x.soutenances.dureeExposeMin = entier(v, 1); })} /></Field>
            <Field label="Entretien (min)"><ChampDiffere type="number" min={0} value={p.soutenances.dureeEntretienMin} onCommit={(v) => actions.majParametres((x) => { x.soutenances.dureeEntretienMin = entier(v); })} /></Field>
            <Field label="Battement entre créneaux (min)"><ChampDiffere type="number" min={0} value={p.soutenances.pauseMin} onCommit={(v) => actions.majParametres((x) => { x.soutenances.pauseMin = entier(v); })} /></Field>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Créneau de <b>{dureeCreneau(p)} min</b>. La planification automatique part du {formatDate(p.soutenances.dateDebut)} à {p.soutenances.heureDebut} et passe au jour ouvré suivant après {p.soutenances.heureFin}.
            Durées par défaut, choisies par l&apos;établissement : 15 min d&apos;exposé + 45 min d&apos;entretien. Le texte officiel fixe seulement une durée d&apos;une heure au plus (arrêté du 4 août 2025, art. 10).
          </p>
        </Card>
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
