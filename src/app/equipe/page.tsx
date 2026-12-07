"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Users, FileSignature, AlertTriangle, AlertCircle, ArrowRight,
  GraduationCap, CheckCircle2, Clock, FileText, Mic, ChevronRight, BarChart3, Send, FileStack, MapPin, TrendingUp,
} from "lucide-react";
import { useAppState } from "@/lib/store";
import {
  calculerAlertes, semainesValidees, REGLES, stagesDe, stageTermine, conformiteSIEC, promoLabel, formatDate, etatConvention, today,
  type Alerte, pisteChoisie, versionsAnnee,
} from "@/lib/rules";
import { Badge, Button, Card, FilterChips, SearchInput, EmptyState, Tabs, cx } from "@/components/ui";
import { DossierEtudiantModal, ProchainesEcheances } from "@/components/shared";
import { Bandeau, Indicateur } from "@/components/donnees";
import { Anneau, COULEURS } from "@/components/graphiques";
import { CarteTendance, CourbeCumul, Entonnoir } from "@/components/Vivant";
import { activitePromotion, cumulDepuis, parSemaine, rentree } from "@/lib/activite";
import type { Promo } from "@/lib/types";

const TYPES: { value: Alerte["type"] | "tous"; label: string }[] = [
  { value: "tous", label: "Toutes" },
  { value: "convention", label: "Convention non signée" },
  { value: "attestation", label: "Attestation" },
  { value: "lieu", label: "Lieu de stage" },
  { value: "gratification", label: "Gratification" },
  { value: "entretien", label: "Entretien alternant" },
  { value: "candidatures", get label() { return `< ${REGLES.candidaturesMinDCG1} candidatures`; } },
  { value: "fiche", label: "Fiche Com. Pro" },
  { value: "pagination", label: "Pagination" },
  { value: "charteIA", label: "Annexe IA" },
  { value: "semaines", get label() { return `Quota ${REGLES.semainesMinimum} sem.`; } },
  { value: "anonymisation", label: "Anonymisation" },
  { value: "problematique", label: "Plan Partie 3" },
];

/** Où traiter chaque type d'alerte */
const ACTION_ALERTE: Record<Alerte["type"], { titre: string; href: string; bouton: string }> = {
  convention: { titre: "Conventions à faire signer", href: "/equipe/conventions", bouton: "Conventions" },
  attestation: { titre: "Attestations à récupérer ou à vérifier", href: "/equipe/etudiants", bouton: "Dossiers étudiants" },
  lieu: { titre: "Lieux de stage à préciser ou non recevables", href: "/equipe/conventions", bouton: "Stages" },
  gratification: { titre: "Gratifications sous le minimum légal", href: "/equipe/conventions", bouton: "Conventions" },
  entretien: { titre: "Entretiens d'alternants à planifier", href: "/equipe/alternance", bouton: "Alternants" },
  candidatures: { get titre() { return `Étudiants sous les ${REGLES.candidaturesMinDCG1} candidatures`; }, href: "/equipe/dcg1", bouton: "Candidatures" },
  fiche: { titre: "Fiches Com. Pro à obtenir", href: "/equipe/dcg1", bouton: "Fiches" },
  pagination: { titre: "Rapports hors des limites de pages", href: "/equipe/dcg3", bouton: "Rapports" },
  charteIA: { titre: "Annexes n° 1 « Usage de l'IA » manquantes", href: "/equipe/dcg3", bouton: "Rapports" },
  semaines: { get titre() { return `Quota de ${REGLES.semainesMinimum} semaines non atteint`; }, href: "/equipe/etudiants", bouton: "Étudiants" },
  anonymisation: { titre: "Rapports à anonymiser", href: "/equipe/dcg3", bouton: "Rapports" },
  problematique: { titre: "Plans de la Partie 3 à valider", href: "/equipe/dcg2?onglet=pb", bouton: "Plans" },
};


export default function VueEnsemble() {
  const s = useAppState();
  const [filtre, setFiltre] = useState<Alerte["type"] | "tous">("tous");
  const [q, setQ] = useState("");
  const [dossier, setDossier] = useState<string | null>(null);
  const [vue, setVue] = useState<"action" | "etudiant" | "liste">("action");

  const alertes = useMemo(() => calculerAlertes(s), [s]);
  const bloquants = alertes.filter((a) => a.gravite === "bloquant").length;
  const t = today();

  // Indicateurs : uniquement des comptages sur les données existantes
  const conventionsSignees = s.stages.filter((st) => etatConvention(st) === "Signée").length;
  const conventionsAttente = s.stages.filter((st) => etatConvention(st) !== "Signée" && !stageTermine(st)).length;
  const aSigner = s.stages.filter((st) => etatConvention(st) === "Attente établissement").length;
  const aCorriger = s.etudiants.filter((e) => [e.rapport.partie1, e.rapport.partie2, e.rapport.partie3].some((p) => p.statut === "Déposé"));
  const rapportsACorriger = aCorriger.length;
  const pageACorriger = aCorriger.length > 0 && aCorriger.every((e) => e.promo === "DCG2") ? "/equipe/dcg2" : "/equipe/dcg3";
  const dcg3 = s.etudiants.filter((e) => e.promo === "DCG3");
  const soutenancesAOrganiser = dcg3.filter((e) => !s.soutenances.some((x) => x.etudiantId === e.id)).length;
  const conformes8 = dcg3.filter((e) => semainesValidees(s, e) >= REGLES.semainesMinimum).length;
  const prets = dcg3.filter((e) => conformiteSIEC(s, e).pret).length;
  const enSignature = s.stages.filter((st) => ["Attente étudiant", "Attente tuteur", "Attente établissement"].includes(etatConvention(st))).length;
  const nonCreees = s.stages.filter((st) => etatConvention(st) === "Non créée").length;
  // Frise du bandeau : les jalons de la promotion, du premier envoi au dossier prêt
  const dcg1 = s.etudiants.filter((e) => e.promo === "DCG1");
  const candOk = dcg1.filter((e) => s.candidatures.filter((c) => c.etudiantId === e.id).length >= REGLES.candidaturesMinDCG1).length;
  const avecRapport = s.etudiants.filter((e) => e.promo !== "DCG1");
  const rapportsDeposes = avecRapport.filter((e) => e.rapport.partie1.statut !== "Non déposé").length;
  const part = (n: number, d: number) => (d ? n / d : 0);
  const act = activitePromotion(s);
  const debut = rentree(s.anneeUniversitaire);
  const frise = [
    { libelle: "Candidatures DCG 1", valeur: `${candOk}/${dcg1.length}`, detail: `objectif de ${REGLES.candidaturesMinDCG1} atteint`, part: part(candOk, dcg1.length), href: "/equipe/dcg1" },
    { libelle: "Conventions signées", valeur: `${conventionsSignees}/${s.stages.length}`, detail: conventionsAttente ? `${conventionsAttente} en attente` : "toutes signées", part: part(conventionsSignees, s.stages.length), href: "/equipe/conventions" },
    { libelle: `${REGLES.semainesMinimum} semaines justifiées`, valeur: `${conformes8}/${dcg3.length}`, detail: "étudiants de DCG 3", part: part(conformes8, dcg3.length), href: "/equipe/dcg3" },
    { libelle: "Rapports déposés", valeur: `${rapportsDeposes}/${avecRapport.length}`, detail: "partie 1, DCG 2 et 3", part: part(rapportsDeposes, avecRapport.length), href: "/equipe/dcg2" },
    { libelle: "Soutenances planifiées", valeur: `${dcg3.length - soutenancesAOrganiser}/${dcg3.length}`, detail: soutenancesAOrganiser ? `${soutenancesAOrganiser} sans créneau` : "toutes planifiées", part: part(dcg3.length - soutenancesAOrganiser, dcg3.length), href: "/equipe/soutenances" },
  ];

  // Actions prioritaires : alertes regroupées par nature, les bloquantes d'abord
  // Rapports : page DCG 2 si tous les élèves concernés sont en DCG 2, sinon page DCG 3
  const promoDe = (id: string) => s.etudiants.find((e) => e.id === id)?.promo;
  const hrefAlerte = (type: Alerte["type"], l: Alerte[]) =>
    type === "problematique" ? (l.length > 0 && l.every((a) => promoDe(a.etudiantId) === "DCG3") ? "/equipe/dcg3?onglet=pb" : "/equipe/dcg2?onglet=pb")
    : ACTION_ALERTE[type].href === "/equipe/dcg3" && l.length > 0 && l.every((a) => promoDe(a.etudiantId) === "DCG2") ? "/equipe/dcg2" : ACTION_ALERTE[type].href;
  const groupes = (Object.keys(ACTION_ALERTE) as Alerte["type"][])
    .map((type) => { const l = alertes.filter((a) => a.type === type); return { type, n: l.length, bloquant: l.some((a) => a.gravite === "bloquant"), href: hrefAlerte(type, l) }; })
    .filter((g) => g.n > 0)
    .sort((a, b) => Number(b.bloquant) - Number(a.bloquant) || b.n - a.n);

  // Étudiants nécessitant une intervention
  const aAccompagner = s.etudiants
    .map((e) => { const l = alertes.filter((a) => a.etudiantId === e.id); return { e, l, b: l.filter((a) => a.gravite === "bloquant").length }; })
    .filter((x) => x.l.length > 0)
    .sort((a, b) => b.b - a.b || b.l.length - a.l.length);

  const alertesFiltrees = alertes.filter((a) => (filtre === "tous" || a.type === filtre) && (!q || a.message.toLowerCase().includes(q.toLowerCase())));

  return (
    <div>
      <Bandeau surtitre={`Année ${s.anneeUniversitaire}`} titre="Tableau de bord" frise={frise}
        actions={<>
          <Link href="/equipe/etudiants"><Button variant="secondary" icon={Users}>Étudiants</Button></Link>
          <Link href="/equipe/conventions"><Button icon={FileSignature} className="bg-jalon-500 hover:bg-jalon-600">Conventions{aSigner ? ` (${aSigner} à signer)` : ""}</Button></Link>
        </>}>
        {alertes.length
          ? <>Situation de l&apos;UE 13 à ce jour : <b className="text-white">{bloquants} action{bloquants > 1 ? "s" : ""} bloquante{bloquants > 1 ? "s" : ""}</b> et {alertes.length - bloquants} point{alertes.length - bloquants > 1 ? "s" : ""} à surveiller. </>
          : <>Tous les dossiers sont à jour. </>}
        Clôture des inscriptions DCG 3 : <b className="text-white">{formatDate(s.dateClotureInscriptionsDCG3)}</b>.
      </Bandeau>

      {/* 1. Quatre chiffres qui appellent une action */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicateur label="Étudiants suivis" icon={GraduationCap} value={s.etudiants.length} href="/equipe/etudiants"
          hint={<span className="flex flex-wrap gap-x-2">{(["DCG1", "DCG2", "DCG3"] as Promo[]).map((p) => <span key={p} className="whitespace-nowrap">{promoLabel(p)} : <b className="text-slate-700">{s.etudiants.filter((e) => e.promo === p).length}</b></span>)}</span>} />
        <Indicateur label="Conventions en attente" icon={FileSignature} tone="jalon" etat={conventionsAttente ? "amber" : "emerald"} value={conventionsAttente} hint={aSigner ? `dont ${aSigner} à signer par l'établissement` : "Rien à signer de votre côté"} href="/equipe/conventions" />
        <Indicateur label="Rapports à corriger" icon={FileText} tone="orange" etat={rapportsACorriger ? "amber" : "emerald"} value={rapportsACorriger} hint="Partie déposée, à relire" href={pageACorriger} />
        <Indicateur label="Soutenances à organiser" icon={Mic} tone="prune" etat={soutenancesAOrganiser ? "amber" : "emerald"} value={soutenancesAOrganiser} hint="Étudiants de DCG 3 sans créneau" href="/equipe/soutenances" />
      </div>

      {/* 2. Une seule liste « À traiter », trois façons de la lire */}
      <Card className="mt-6" icon={AlertTriangle} title="À traiter" padded={false}
        subtitle={alertes.length ? `${bloquants} bloquant${bloquants > 1 ? "s" : ""} · ${alertes.length - bloquants} à surveiller` : "Tout est à jour"}>
        {alertes.length === 0 ? <div className="p-5"><EmptyState icon={CheckCircle2} title="Aucune action en attente">Tous les dossiers sont à jour.</EmptyState></div> : (
          <div className="px-4 pt-2 sm:px-5">
            <Tabs active={vue} onChange={setVue} tabs={[
              { id: "action", label: "Par action" },
              { id: "etudiant", label: `Par étudiant (${aAccompagner.length})` },
              { id: "liste", label: `Liste complète (${alertes.length})` },
            ]} />
            {vue === "action" && (
              <ul className="-mx-4 -mt-5 divide-y divide-slate-100 sm:-mx-5">
                {groupes.map((g) => (
                  <li key={g.type}>
                    <Link href={g.href} className="group flex items-center gap-3 px-4 py-3 hover:bg-slate-50/80 sm:px-5">
                      <span className={cx("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset", g.bloquant ? "bg-rose-50 text-rose-600 ring-rose-100" : "bg-amber-50 text-amber-700 ring-amber-100")}>
                        {g.bloquant ? <AlertCircle className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-slate-900">{ACTION_ALERTE[g.type].titre}</span>
                        <span className="block text-xs text-slate-500">{g.bloquant ? "Bloquant" : "À surveiller"} · {g.n} dossier{g.n > 1 ? "s" : ""}</span>
                      </span>
                      <span className="hidden items-center gap-1 text-xs font-medium text-indigo-600 group-hover:underline sm:inline-flex">Ouvrir {ACTION_ALERTE[g.type].bouton.toLowerCase()}<ChevronRight className="h-3.5 w-3.5" /></span>
                      <ChevronRight className="h-4 w-4 text-slate-400 sm:hidden" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {vue === "etudiant" && (
              <ul className="-mx-4 -mt-5 divide-y divide-slate-100 sm:-mx-5">
                {aAccompagner.map(({ e, l, b }) => (
                  <li key={e.id}>
                    <button type="button" onClick={() => setDossier(e.id)} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50/80 sm:px-5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-600">{e.prenom[0]}{e.nom[0]}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-slate-900">{e.prenom} {e.nom} <span className="font-normal text-slate-500">· {promoLabel(e.promo)}</span></span>
                        <span className="mt-0.5 block space-y-0.5">
                          {l.map((a) => <span key={a.id} className="flex items-start gap-1.5 text-xs text-slate-600">{a.gravite === "bloquant" ? <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0 text-rose-500" /> : <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0 text-amber-600" />}{a.message.split(" : ").slice(1).join(" : ") || a.message}</span>)}
                        </span>
                      </span>
                      <span className="hidden shrink-0 items-center gap-1 text-xs font-medium text-indigo-600 sm:inline-flex">Dossier <ArrowRight className="h-3 w-3" /></span>
                      {b > 0 && <span className="sr-only">{b} bloquant(s)</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {vue === "liste" && (
              <div className="pb-4">
                <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <FilterChips options={TYPES.filter((t) => t.value === "tous" || alertes.some((a) => a.type === t.value)).map((t) => ({ ...t, count: t.value === "tous" ? alertes.length : alertes.filter((a) => a.type === t.value).length }))} value={filtre} onChange={setFiltre} />
                  <SearchInput value={q} onChange={setQ} placeholder="Filtrer les alertes…" />
                </div>
                {alertesFiltrees.length === 0 ? <EmptyState icon={CheckCircle2} title="Aucune alerte pour ce filtre" /> : (
                  <ul className="divide-y divide-slate-100">
                    {alertesFiltrees.map((a) => {
                      const e = s.etudiants.find((x) => x.id === a.etudiantId);
                      return (
                        <li key={a.id} className="flex items-start gap-3 py-2.5">
                          {a.gravite === "bloquant" ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />}
                          <p className="flex-1 text-sm text-slate-700">{a.message}</p>
                          {e && <Badge tone="indigo">{promoLabel(e.promo)}</Badge>}
                          <button type="button" className="no-print -my-1.5 inline-flex min-h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-indigo-600 hover:bg-indigo-50" onClick={() => setDossier(a.etudiantId)}>Dossier <ArrowRight className="h-3 w-3" /></button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* 3. Calendrier */}
      <div className="mt-6"><ProchainesEcheances s={s} /></div>

      {/* 4. Activité de la promotion (direction « Tableau vivant ») : l'analyse vient après l'action */}
      <div className="mb-3 mt-2 flex items-end justify-between gap-3">
        <h2 className="text-base font-bold text-slate-900">Activité de la promotion</h2>
        <Link href="/equipe/statistiques" className="-my-1.5 inline-flex min-h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-indigo-600 hover:bg-indigo-50">Toutes les statistiques <ArrowRight className="h-3 w-3" /></Link>
      </div>
      <div className="hidden gap-3 sm:grid sm:grid-cols-2 xl:grid-cols-4">
        <CarteTendance id="cand" titre="Candidatures envoyées" icone={Send} couleur={COULEURS.bleu} total={act.candidatures.length} semaine={parSemaine(act.candidatures, 1)[0]} valeurs={parSemaine(act.candidatures)} href="/equipe/dcg1" />
        <CarteTendance id="conv" titre="Conventions signées" icone={FileSignature} couleur={COULEURS.jalon} total={act.conventions.length} semaine={parSemaine(act.conventions, 1)[0]} valeurs={parSemaine(act.conventions)} href="/equipe/conventions" delai={0.08} />
        <CarteTendance id="vers" titre="Versions de rapport déposées" icone={FileStack} couleur={COULEURS.violet} total={act.depots.length} semaine={parSemaine(act.depots, 1)[0]} valeurs={parSemaine(act.depots)} href="/equipe/rapport" delai={0.16} />
        <CarteTendance id="vis" titre="Visites effectuées" icone={MapPin} couleur={COULEURS.ciel} total={act.visites.length} semaine={parSemaine(act.visites, 1)[0]} valeurs={parSemaine(act.visites)} href="/equipe/visites" delai={0.24} />
      </div>
      <div className="mt-4 hidden gap-4 md:grid lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <Card icon={TrendingUp} title="Avancement depuis la rentrée" subtitle="Cumul semaine par semaine, à partir des dates saisies">
          <CourbeCumul series={[
            { libelle: "Candidatures envoyées", couleur: COULEURS.bleu, points: cumulDepuis(act.candidatures, debut) },
            { libelle: "Conventions signées", couleur: COULEURS.jalon, points: cumulDepuis(act.conventions, debut) },
            { libelle: "Versions de rapport", couleur: COULEURS.violet, points: cumulDepuis(act.depots, debut) },
          ]} />
        </Card>
        <Card icon={FileSignature} title="Conventions et contrats" subtitle={`${s.stages.length} stages et contrats`}>
          <Anneau taille={132} epaisseur={16} centre={`${s.stages.length ? Math.round((conventionsSignees / s.stages.length) * 100) : 0} %`} sousCentre="signées"
            segments={[
              { libelle: "Signées", valeur: conventionsSignees, couleur: COULEURS.jalon },
              { libelle: "En signature", valeur: enSignature, couleur: COULEURS.ambre },
              { libelle: "Non créées", valeur: nonCreees, couleur: COULEURS.corail },
            ]} />
        </Card>
      </div>
      <Card className="mt-4 hidden md:block" icon={GraduationCap} title="Avancement par promotion" subtitle="Part des étudiants ayant franchi chaque étape">
        <div className="grid gap-6 md:grid-cols-3">
          {(["DCG1", "DCG2", "DCG3"] as const).map((p) => {
            const list = s.etudiants.filter((e) => e.promo === p);
            const etapes = p === "DCG1"
              ? [
                  { libelle: "CV & LM validés", valeur: list.filter((e) => e.cv.statut === "Validé" && e.lm.statut === "Validé").length },
                  { libelle: `≥ ${REGLES.candidaturesMinDCG1} candidatures`, valeur: list.filter((e) => s.candidatures.filter((c) => c.etudiantId === e.id).length >= REGLES.candidaturesMinDCG1).length },
                  { libelle: "Stage trouvé", valeur: list.filter((e) => stagesDe(s, e.id).length > 0).length },
                ]
              : p === "DCG2"
              ? [
                  { libelle: `≥ ${REGLES.semainesParStage.DCG1} sem. validées`, valeur: list.filter((e) => semainesValidees(s, e) >= REGLES.semainesParStage.DCG1).length },
                  { libelle: "Partie 1 validée", valeur: list.filter((e) => e.rapport.partie1.statut === "Validé").length },
                  { libelle: "Piste de problématique retenue", valeur: list.filter((e) => pisteChoisie(e)).length },
                ]
              : [
                  { libelle: `${REGLES.semainesMinimum} semaines validées`, valeur: conformes8 },
                  { libelle: "Version déposée", valeur: list.filter((e) => versionsAnnee(e).length > 0).length },
                  { libelle: "Prêts SIEC / Cyclades", valeur: prets },
                ];
            const teinte = p === "DCG1" ? COULEURS.bleu : p === "DCG2" ? COULEURS.jalon : COULEURS.violet;
            return (
              <div key={p}>
                <p className="mb-3 text-sm font-semibold text-slate-800">{promoLabel(p)} <span className="font-normal text-slate-500">· {list.length} étudiants</span></p>
                <Entonnoir base={list.length} etapes={etapes.map((x) => ({ ...x, couleur: teinte }))} />
              </div>
            );
          })}
        </div>
      </Card>
      <Link href="/equipe/statistiques" className="mt-3 flex items-center justify-between rounded-2xl border border-slate-200/70 bg-white px-4 py-3.5 text-sm font-medium text-slate-800 shadow-carte md:hidden">
        <span className="flex items-center gap-2.5"><BarChart3 className="h-4 w-4 text-indigo-600" />Courbes, conventions, avancement</span><ChevronRight className="h-4 w-4 text-slate-400" />
      </Link>

      <DossierEtudiantModal s={s} etudiantId={dossier} onClose={() => setDossier(null)} />
    </div>
  );
}
