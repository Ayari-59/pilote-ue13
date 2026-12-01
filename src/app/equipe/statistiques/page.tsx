"use client";
import { useMemo, useState } from "react";
import { BarChart3, Download, FileSignature, FileCheck2, Mic, Users } from "lucide-react";
import { useAppState } from "@/lib/store";
import { NOTE_MAX_SOUTENANCE, promoLabel } from "@/lib/rules";
import { calculerStatistiques, comparerProfils, filtrerEtudiants, part, statistiquesCsv, type FiltreProfil, type FiltrePromo, type LigneStat } from "@/lib/statistiques";
import { Button, Callout, Card, cx, FilterChips, PageHeader } from "@/components/ui";
import { Indicateur } from "@/components/donnees";

/** Statistiques de l'établissement : lecture seule, calculées à la volée sur les données de l'année en cours */
export default function Statistiques() {
  const s = useAppState();
  const [promo, setPromo] = useState<FiltrePromo>("toutes");
  const [profil, setProfil] = useState<FiltreProfil>("tous");

  const etudiants = useMemo(() => filtrerEtudiants(s, promo, profil), [s, promo, profil]);
  const stats = useMemo(() => calculerStatistiques(s, etudiants), [s, etudiants]);
  const comparaison = useMemo(() => (profil === "tous" ? comparerProfils(s, promo) : undefined), [s, promo, profil]);
  const aDesAlternants = !!comparaison && comparaison[0].alternants.valeur > 0;
  const pct = (v: number, b: number) => { const p = part(v, b); return p === null ? "—" : `${p} %`; };
  const nb = (p: FiltrePromo) => filtrerEtudiants(s, p, profil).length;

  const exporter = () => {
    const titre = `Statistiques UE 13 · ${s.anneeUniversitaire} · ${promo === "toutes" ? "toutes promotions" : promoLabel(promo)} · ${profil === "tous" ? "tous profils" : profil}`;
    const url = URL.createObjectURL(new Blob(["﻿" + statistiquesCsv(titre, stats, aDesAlternants ? comparaison : undefined)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = `statistiques_ue13_${s.anneeUniversitaire.replace(/\W+/g, "-")}${promo === "toutes" ? "" : "_" + promo}${profil === "tous" ? "" : "_" + profil}.csv`;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader icon={BarChart3} eyebrow="Pilotage" title="Statistiques"
        subtitle={`Indicateurs de l'année ${s.anneeUniversitaire}, calculés à partir des données saisies dans SupStage. Filtrez par promotion et par profil ; l'export reprend la sélection affichée.`}
        actions={<Button variant="secondary" icon={Download} onClick={exporter}>Exporter (.csv)</Button>} />

      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
        <FilterChips value={promo} onChange={setPromo} options={[
          { value: "toutes", label: "Toutes promos", count: nb("toutes") },
          ...(["DCG1", "DCG2", "DCG3"] as const).map((p) => ({ value: p, label: promoLabel(p), count: nb(p) })),
        ]} />
        <FilterChips value={profil} onChange={setProfil} options={[
          { value: "tous", label: "Tous" }, { value: "scolaires", label: "Scolaires" }, { value: "alternants", label: "Alternants" },
        ]} />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicateur label="Effectif" icon={Users} tone="slate" value={stats.effectif} hint={promo === "toutes" ? "Élèves de toutes les promotions" : `Élèves de ${promoLabel(promo)}`} href="/equipe/etudiants" />
        <Indicateur label="Conventions ou contrats signés" icon={FileSignature} tone={stats.cles.documents && stats.cles.signes === stats.cles.documents ? "emerald" : "amber"}
          value={pct(stats.cles.signes, stats.cles.documents)} hint={`${stats.cles.signes} sur ${stats.cles.documents} stage(s) ou contrat(s)`} href="/equipe/conventions" />
        <Indicateur label="Rapports définitifs déposés" icon={FileCheck2} tone="indigo"
          value={pct(stats.cles.definitifs, stats.cles.dcg3)} hint={stats.cles.dcg3 ? `${stats.cles.definitifs} sur ${stats.cles.dcg3} élève(s) de DCG 3` : "Aucun élève de DCG 3 dans la sélection"} href="/equipe/rapport" />
        <Indicateur label="Moyenne des soutenances blanches" icon={Mic} tone="indigo"
          value={stats.cles.moyenne === null ? "—" : stats.cles.moyenne.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}
          hint={stats.cles.notees ? `Sur ${NOTE_MAX_SOUTENANCE}, ${stats.cles.notees} soutenance(s) notée(s)` : "Aucune grille saisie"} href="/equipe/evaluations" />
      </div>

      {stats.effectif === 0 ? (
        <div className="mt-6"><Callout>Aucun élève ne correspond à cette sélection.</Callout></div>
      ) : (
        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          {stats.blocs.map((b) => (
            <Card key={b.id} title={b.titre} subtitle={b.note} padded={false}>
              <TableStat lignes={b.lignes} colonneValeur={b.colonneValeur} vide={b.id === "soutenances" ? "Aucune soutenance planifiée" : "Aucun stage enregistré"} />
            </Card>
          ))}
          {comparaison && aDesAlternants && (
            <Card title="Scolaires et alternants" subtitle="Mêmes indicateurs, côte à côte. Pour les alternants, le contrat validé tient lieu de convention." padded={false}>
              <table className="w-full text-sm">
                <thead><tr className="border-b border-slate-200 text-left text-xs font-medium text-slate-500">
                  <th className="px-4 py-2.5 font-medium">Indicateur</th><th className="w-28 px-3 py-2.5 text-right font-medium">Scolaires</th><th className="w-28 px-4 py-2.5 text-right font-medium">Alternants</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {comparaison.map((c) => (
                    <tr key={c.libelle}>
                      <td className="px-4 py-2.5 text-slate-700">{c.libelle}</td>
                      <td className="px-3 py-2.5 text-right"><ValeurCourte l={c.scolaires} /></td>
                      <td className="px-4 py-2.5 text-right"><ValeurCourte l={c.alternants} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </div>
      )}

      <div className="mt-6"><Callout>Ces chiffres ne concernent que l&apos;année en cours : SupStage ne conserve pas encore l&apos;historique des années précédentes. Cette page ne modifie aucune donnée.</Callout></div>
    </div>
  );
}

function ValeurCourte({ l }: { l: LigneStat }) {
  if (l.texte) return <span className="tabular font-semibold text-slate-800">{l.texte}</span>;
  const p = part(l.valeur, l.base);
  if (l.base === undefined) return <span className="tabular font-semibold text-slate-800">{l.valeur}</span>;
  return <span className="tabular"><span className="font-semibold text-slate-800">{p === null ? "—" : `${p} %`}</span> <span className="text-xs text-slate-500">({l.valeur}/{l.base})</span></span>;
}

/** Tableau sobre d'indicateurs : libellé, valeur, part avec barre de proportion intégrée */
function TableStat({ lignes, colonneValeur = "Nombre", vide }: { lignes: LigneStat[]; colonneValeur?: string; vide: string }) {
  if (!lignes.length) return <p className="px-4 py-6 text-center text-sm text-slate-500">{vide}</p>;
  return (
    <table className="w-full text-sm">
      <thead><tr className="border-b border-slate-200 text-left text-xs font-medium text-slate-500">
        <th className="px-4 py-2.5 font-medium">Indicateur</th>
        <th className="w-16 px-2 py-2.5 text-right font-medium sm:w-20 sm:px-3">{colonneValeur}</th>
        <th className="w-14 px-3 py-2.5 text-right font-medium sm:w-40 sm:px-4 sm:text-left">Part</th>
      </tr></thead>
      <tbody className="divide-y divide-slate-100">
        {lignes.map((l, i) => {
          const p = part(l.valeur, l.base);
          const ton = p === null ? "bg-slate-300" : l.sens === "bon" ? (p >= 80 ? "bg-emerald-500" : p >= 50 ? "bg-indigo-600" : "bg-amber-400") : l.sens === "vigilance" ? (p > 0 ? "bg-amber-400" : "bg-emerald-500") : "bg-indigo-600";
          return (
            <tr key={i} className={l.detail ? "bg-slate-50/60" : undefined}>
              <td className={cx("px-3 py-2 sm:px-4", l.detail ? "pl-6 text-xs sm:pl-8 text-slate-600" : "text-slate-700")}>{l.libelle}</td>
              <td className="tabular px-2 py-2 text-right sm:px-3 font-semibold text-slate-800 whitespace-nowrap">{l.texte ?? l.valeur}{l.base !== undefined && !l.texte && <span className="font-normal text-slate-400"> / {l.base}</span>}</td>
              <td className="px-3 py-2 sm:px-4">
                {p !== null && (
                  <div className="flex items-center gap-2">
                    <div className="hidden h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 sm:block" aria-hidden><div className={cx("h-full rounded-full", ton)} style={{ width: `${p}%` }} /></div>
                    <span className="tabular w-10 shrink-0 text-right text-xs font-medium text-slate-600">{p} %</span>
                  </div>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
