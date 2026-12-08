"use client";
import { useMemo, useState } from "react";
import { BarChart3, Download, FileSignature, FileCheck2, Mic, Users } from "lucide-react";
import { useAppState } from "@/lib/store";
import { NOTE_MAX_SOUTENANCE, promoLabel } from "@/lib/rules";
import { calculerStatistiques, comparerProfils, filtrerEtudiants, part, statistiquesCsv, type FiltreProfil, type FiltrePromo, type LigneStat } from "@/lib/statistiques";
import { Button, Callout, Card, cx, FilterChips, PageHeader } from "@/components/ui";
import { Indicateur } from "@/components/donnees";
import { Anneau, BarresH, Colonnes, COULEURS } from "@/components/graphiques";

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
        <Indicateur label="Effectif" icon={Users} tone="violet" value={stats.effectif} hint={promo === "toutes" ? "Élèves de toutes les promotions" : `Élèves de ${promoLabel(promo)}`} href="/equipe/etudiants" />
        <Indicateur label="Conventions et contrats signés" icon={FileSignature} tone="jalon" etat={stats.cles.documents && stats.cles.signes === stats.cles.documents ? "emerald" : "amber"}
          value={pct(stats.cles.signes, stats.cles.documents)} hint={`${stats.cles.signes} sur ${stats.cles.documents} stage(s) ou contrat(s)`} href="/equipe/conventions" />
        <Indicateur label="Rapports définitifs déposés" icon={FileCheck2} tone="orange"
          value={pct(stats.cles.definitifs, stats.cles.dcg3)} hint={stats.cles.dcg3 ? `${stats.cles.definitifs} sur ${stats.cles.dcg3} élève(s) de DCG 3` : "Aucun élève de DCG 3 dans la sélection"} href="/equipe/rapport" />
        <Indicateur label="Moyenne des soutenances blanches" icon={Mic} tone="prune"
          // En dessous de 5 notes, une moyenne n'a pas de sens : on l'annonce au lieu de l'afficher
          value={stats.cles.moyenne === null ? "—" : stats.cles.notees < 5 ? `${stats.cles.notees} note${stats.cles.notees > 1 ? "s" : ""}` : stats.cles.moyenne.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}
          hint={!stats.cles.notees ? "Aucune grille saisie" : stats.cles.notees < 5 ? "Pas encore de moyenne significative (5 notes minimum)" : `Sur ${NOTE_MAX_SOUTENANCE}, ${stats.cles.notees} soutenance(s) notée(s)`} href="/equipe/evaluations" />
      </div>

      {stats.effectif === 0 ? (
        <div className="mt-6"><Callout>Aucun élève ne correspond à cette sélection.</Callout></div>
      ) : (
        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          {stats.blocs.map((b) => (
            <Card key={b.id} title={b.titre} subtitle={b.note} padded={false}>
              <GraphiqueBloc id={b.id} lignes={b.lignes} />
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
              <td className="tabular px-2 py-2 text-right sm:px-3 font-semibold text-slate-800 whitespace-nowrap">{l.texte ?? l.valeur}{l.base !== undefined && !l.texte && <span className="font-normal text-slate-500"> / {l.base}</span>}</td>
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

/** Graphique d'en-tête de chaque bloc : mêmes chiffres que le tableau, rendus lisibles d'un coup d'œil */
function GraphiqueBloc({ id, lignes }: { id: string; lignes: LigneStat[] }) {
  const v = (debut: string) => lignes.find((l) => l.libelle.startsWith(debut))?.valeur ?? 0;
  let contenu: React.ReactNode = null;
  if (id === "documents") {
    const total = lignes.find((l) => l.libelle === "Stages enregistrés")?.valeur ?? 0;
    if (!total) return null;
    const signees = v("Conventions signées");
    contenu = <Anneau taille={128} epaisseur={16} centre={`${Math.round((signees / total) * 100)} %`} sousCentre="conventions de stage" segments={[
      { libelle: "Signées", valeur: signees, couleur: COULEURS.jalon },
      { libelle: "En cours de signature", valeur: v("En cours de signature"), couleur: COULEURS.ambre },
      { libelle: "Non créées", valeur: v("Convention non créée"), couleur: COULEURS.corail },
    ]} />;
  } else if (id === "secteurs" || id === "entreprises") {
    const l = (id === "entreprises" ? lignes.filter((x) => x.detail) : lignes).slice(0, 5);
    if (!l.length) return null;
    contenu = <BarresH donnees={l.map((x) => ({ libelle: x.libelle, valeur: x.valeur, couleur: COULEURS.bleu }))} unite={id === "entreprises" ? "élève(s)" : undefined} />;
  } else if (id === "rapport") {
    const l = lignes.filter((x) => x.base);
    if (!l.length) return null;
    contenu = <BarresH max={100} donnees={l.map((x) => ({ libelle: x.libelle.replace(/ \(DCG.*\)$/, ""), valeur: part(x.valeur, x.base) ?? 0, couleur: (part(x.valeur, x.base) ?? 0) >= 80 ? COULEURS.jalon : (part(x.valeur, x.base) ?? 0) >= 50 ? COULEURS.bleu : COULEURS.ambre }))} unite="%" />;
  } else if (id === "soutenances") {
    const tranches = lignes.filter((x) => x.detail);
    if (!tranches.length || !tranches.some((x) => x.valeur)) return null;
    contenu = <Colonnes hauteur={140} donnees={tranches.map((x, i) => ({ libelle: x.libelle.replace("à moins de", "–").replace("Moins de", "< ").replace(" et plus", " +"), valeur: x.valeur, couleur: i < 2 ? COULEURS.corail : i < 3 ? COULEURS.ambre : COULEURS.jalon }))} />;
  }
  if (!contenu) return null;
  return <div className="border-b border-slate-100 px-4 py-5 sm:px-6">{contenu}</div>;
}
