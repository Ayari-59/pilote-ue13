"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard, Users, CalendarCheck, FileSignature, Send, AlertTriangle, AlertCircle, ArrowRight,
  GraduationCap, CheckCircle2,
} from "lucide-react";
import { useAppState } from "@/lib/store";
import {
  calculerAlertes, semainesValidees, REGLES, stagesDe, stageTermine, stageCredite, conformiteSIEC, promoLabel, formatDate,
  type Alerte,
} from "@/lib/rules";
import { Badge, Card, FilterChips, PageHeader, ProgressBar, SearchInput, StatCard, StatutBadge, EmptyState } from "@/components/ui";
import { DossierEtudiantModal, JaugeSemaines, ProchainesEcheances } from "@/components/shared";
import type { Promo } from "@/lib/types";
import { BadgeAlternant } from "@/components/Alternance";

const TYPES: { value: Alerte["type"] | "tous"; label: string }[] = [
  { value: "tous", label: "Toutes" },
  { value: "convention", label: "Convention non signée" },
  { value: "attestation", label: "Attestation manquante" },
  { value: "candidatures", label: "< 5 candidatures" },
  { value: "fiche", label: "Fiche Com. Pro" },
  { value: "pagination", label: "Pagination" },
  { value: "charteIA", label: "Annexe IA" },
  { value: "semaines", label: "Quota 8 sem." },
  { value: "anonymisation", label: "Anonymisation" },
];

export default function VueEnsemble() {
  const s = useAppState();
  const [filtre, setFiltre] = useState<Alerte["type"] | "tous">("tous");
  const [q, setQ] = useState("");
  const [dossier, setDossier] = useState<string | null>(null);
  const [promoF, setPromoF] = useState<Promo | "tous">("tous");

  const alertes = useMemo(() => calculerAlertes(s), [s]);
  const effectifs = (p: Promo) => s.etudiants.filter((e) => e.promo === p).length;

  const dcg3 = s.etudiants.filter((e) => e.promo === "DCG3");
  const conformes8 = dcg3.filter((e) => semainesValidees(s, e) >= REGLES.semainesMinimum).length;
  const stagesTermines = s.stages.filter(stageTermine);
  const attestOk = stagesTermines.filter(stageCredite).length;
  const prets = dcg3.filter((e) => conformiteSIEC(s, e).pret).length;

  const alertesFiltrees = alertes.filter((a) => (filtre === "tous" || a.type === filtre) && (!q || a.message.toLowerCase().includes(q.toLowerCase())));
  const bloquants = alertes.filter((a) => a.gravite === "bloquant").length;

  const etudiantsListe = s.etudiants.filter((e) => promoF === "tous" || e.promo === promoF);

  return (
    <div>
      <PageHeader icon={LayoutDashboard} title="Vue d'ensemble & alertes critiques"
        subtitle={`Pilotage de l'UE 13 — année ${s.anneeUniversitaire}. Clôture des inscriptions DCG 3 : ${formatDate(s.dateClotureInscriptionsDCG3)}.`} />

      <ProchainesEcheances s={s} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Effectifs" icon={Users} value={s.etudiants.length}
          hint={<span className="flex flex-wrap gap-x-2.5">{(["DCG1", "DCG2", "DCG3"] as const).map((p) => <span key={p} className="whitespace-nowrap">{promoLabel(p)} : <b className="text-slate-700">{effectifs(p)}</b></span>)}</span>} />
        <StatCard label="Conformité 8 semaines (DCG 3)" icon={CalendarCheck} tone={conformes8 === dcg3.length ? "emerald" : "amber"}
          value={`${dcg3.length ? Math.round((conformes8 / dcg3.length) * 100) : 0} %`} hint={`${conformes8} / ${dcg3.length} étudiants à ≥ ${REGLES.semainesMinimum} sem.`} />
        <StatCard label="Attestations collectées" icon={FileSignature} tone={attestOk === stagesTermines.length ? "emerald" : "rose"}
          value={`${stagesTermines.length ? Math.round((attestOk / stagesTermines.length) * 100) : 0} %`} hint={`${attestOk} / ${stagesTermines.length} stages terminés`} />
        <StatCard label="Dossiers prêts SIEC / Cyclades" icon={Send} tone="indigo" value={`${prets} / ${dcg3.length}`} hint="Contrôle de conformité complet (10 points)" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2" icon={AlertTriangle} title={<span className="flex items-center gap-2">Alertes bloquantes <Badge tone="rose">{bloquants} bloquantes</Badge><Badge tone="amber">{alertes.length - bloquants} à surveiller</Badge></span>}
          actions={<SearchInput value={q} onChange={setQ} placeholder="Filtrer les alertes…" />}>
          <div className="mb-4">
            <FilterChips options={TYPES.map((t) => ({ ...t, count: t.value === "tous" ? alertes.length : alertes.filter((a) => a.type === t.value).length }))} value={filtre} onChange={setFiltre} />
          </div>
          {alertesFiltrees.length === 0 ? <EmptyState icon={CheckCircle2} title="Aucune alerte pour ce filtre" /> : (
            <ul className="divide-y divide-slate-100">
              {alertesFiltrees.map((a) => {
                const e = s.etudiants.find((x) => x.id === a.etudiantId);
                return (
                  <li key={a.id} className="flex items-start gap-3 py-2.5">
                    {a.gravite === "bloquant" ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />}
                    <p className="flex-1 text-sm text-slate-700">{a.message}</p>
                    {e && <Badge tone="indigo">{promoLabel(e.promo)}</Badge>}
                    <button type="button" className="no-print text-xs font-medium text-indigo-600 hover:underline" onClick={() => setDossier(a.etudiantId)}>Dossier</button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card icon={GraduationCap} title="Avancement par promotion">
          <div className="space-y-5">
            {(["DCG1", "DCG2", "DCG3"] as const).map((p) => {
              const list = s.etudiants.filter((e) => e.promo === p);
              const n = list.length || 1;
              const stats = p === "DCG1"
                ? [
                    { l: "CV & LM validés", v: list.filter((e) => e.cv.statut === "Validé" && e.lm.statut === "Validé").length },
                    { l: `≥ ${REGLES.candidaturesMinDCG1} candidatures`, v: list.filter((e) => s.candidatures.filter((c) => c.etudiantId === e.id).length >= REGLES.candidaturesMinDCG1).length },
                    { l: "Stage trouvé", v: list.filter((e) => stagesDe(s, e.id).length > 0).length },
                  ]
                : p === "DCG2"
                ? [
                    { l: `≥ ${REGLES.semainesParStage.DCG1} semaines validées (stage DCG 1)`, v: list.filter((e) => semainesValidees(s, e) >= REGLES.semainesParStage.DCG1).length },
                    { l: "Partie 1 validée", v: list.filter((e) => e.rapport.partie1.statut === "Validé").length },
                    { l: "Problématique validée", v: list.filter((e) => e.rapport.problematiques.some((x) => x.statut === "Validée" || x.statut === "Retenue")).length },
                  ]
                : [
                    { l: "8 semaines validées", v: conformes8 },
                    { l: "Version déposée", v: list.filter((e) => e.rapport.versions.length > 0).length },
                    { l: "Prêts SIEC", v: prets },
                  ];
              return (
                <div key={p}>
                  <p className="mb-2 text-sm font-semibold text-slate-800">{promoLabel(p)} <span className="font-normal text-slate-400">· {list.length} étudiants</span></p>
                  <div className="space-y-2">{stats.map((x) => <ProgressBar key={x.l} label={`${x.l} (${x.v}/${list.length})`} value={x.v} max={n} />)}</div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <Card className="mt-6" title="Tous les étudiants" icon={Users} padded={false}
        actions={<FilterChips options={[{ value: "tous" as const, label: "Tous" }, { value: "DCG1" as const, label: "DCG 1" }, { value: "DCG2" as const, label: "DCG 2" }, { value: "DCG3" as const, label: "DCG 3" }]} value={promoF} onChange={setPromoF} />}>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr><th className="px-5 py-2.5">Étudiant</th><th className="px-3 py-2.5">Promo</th><th className="px-3 py-2.5">Statut d&apos;inscription</th><th className="px-3 py-2.5">Stage</th><th className="px-3 py-2.5">Fiche Com. Pro</th><th className="px-3 py-2.5">Alertes</th><th className="px-3 py-2.5" /></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {etudiantsListe.map((e) => {
                const n = alertes.filter((a) => a.etudiantId === e.id).length;
                return (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="px-5 py-2.5 font-medium text-slate-800">{e.prenom} {e.nom}<BadgeAlternant s={s} etudiantId={e.id} /></td>
                    <td className="px-3 py-2.5"><Badge tone="indigo">{promoLabel(e.promo)}</Badge></td>
                    <td className="px-3 py-2.5"><StatutBadge statut={e.statutInscription} /></td>
                    <td className="px-3 py-2.5"><JaugeSemaines s={s} e={e} compact /></td>
                    <td className="px-3 py-2.5">{e.statutInscription === "Inscrit cursus complet" ? <StatutBadge statut={e.ficheObservation.statut} /> : <Badge tone="violet">Non requise</Badge>}</td>
                    <td className="px-3 py-2.5">{n ? <Badge tone="rose">{n}</Badge> : <Badge tone="emerald">OK</Badge>}</td>
                    <td className="px-3 py-2.5 text-right"><button type="button" onClick={() => setDossier(e.id)} className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline">Dossier <ArrowRight className="h-3 w-3" /></button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="mt-4 text-xs text-slate-400">Raccourcis : <Link href="/equipe/dcg1" className="text-indigo-600 hover:underline">Parcours DCG 1</Link> · <Link href="/equipe/dcg23" className="text-indigo-600 hover:underline">Parcours DCG 2 & 3</Link> · <Link href="/equipe/tutorats" className="text-indigo-600 hover:underline">Tutorats</Link></p>

      <DossierEtudiantModal s={s} etudiantId={dossier} onClose={() => setDossier(null)} />
    </div>
  );
}
