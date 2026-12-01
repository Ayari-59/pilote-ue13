"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Users, CalendarCheck, FileSignature, Send, AlertTriangle, AlertCircle, ArrowRight,
  GraduationCap, CheckCircle2, Briefcase, Clock, FileText, Mic, Plus, MapPin, Upload, ChevronRight, type LucideIcon,
} from "lucide-react";
import { useAppState } from "@/lib/store";
import {
  calculerAlertes, semainesValidees, REGLES, stagesDe, stageTermine, stageCredite, conformiteSIEC, promoLabel, formatDate, etatConvention, today,
  type Alerte,
} from "@/lib/rules";
import { Badge, Button, Card, FilterChips, ProgressBar, SearchInput, EmptyState, cx } from "@/components/ui";
import { DossierEtudiantModal, ProchainesEcheances } from "@/components/shared";
import { Bandeau, Indicateur } from "@/components/donnees";
import { Anneau, BarresH, COULEURS } from "@/components/graphiques";
import { calculerStatistiques } from "@/lib/statistiques";
import type { Promo } from "@/lib/types";

const TYPES: { value: Alerte["type"] | "tous"; label: string }[] = [
  { value: "tous", label: "Toutes" },
  { value: "convention", label: "Convention non signée" },
  { value: "attestation", label: "Attestation" },
  { value: "lieu", label: "Lieu de stage" },
  { value: "gratification", label: "Gratification" },
  { value: "entretien", label: "Entretien alternant" },
  { value: "candidatures", label: "< 5 candidatures" },
  { value: "fiche", label: "Fiche Com. Pro" },
  { value: "pagination", label: "Pagination" },
  { value: "charteIA", label: "Annexe IA" },
  { value: "semaines", label: "Quota 8 sem." },
  { value: "anonymisation", label: "Anonymisation" },
];

/** Où traiter chaque type d'alerte */
const ACTION_ALERTE: Record<Alerte["type"], { titre: string; href: string; bouton: string }> = {
  convention: { titre: "Conventions à faire signer", href: "/equipe/conventions", bouton: "Conventions" },
  attestation: { titre: "Attestations à récupérer ou à vérifier", href: "/equipe/etudiants", bouton: "Dossiers étudiants" },
  lieu: { titre: "Lieux de stage à préciser ou non recevables", href: "/equipe/conventions", bouton: "Stages" },
  gratification: { titre: "Gratifications sous le minimum légal", href: "/equipe/conventions", bouton: "Conventions" },
  entretien: { titre: "Entretiens d'alternants à planifier", href: "/equipe/alternance", bouton: "Alternants" },
  candidatures: { titre: "Étudiants sous les 5 candidatures", href: "/equipe/dcg1", bouton: "Candidatures" },
  fiche: { titre: "Fiches Com. Pro à obtenir", href: "/equipe/dcg1", bouton: "Fiches" },
  pagination: { titre: "Rapports hors des limites de pages", href: "/equipe/dcg23", bouton: "Rapports" },
  charteIA: { titre: "Annexes n° 1 « Usage de l'IA » manquantes", href: "/equipe/dcg23", bouton: "Rapports" },
  semaines: { titre: "Quota de 8 semaines non atteint", href: "/equipe/etudiants", bouton: "Étudiants" },
  anonymisation: { titre: "Rapports à anonymiser", href: "/equipe/dcg23", bouton: "Rapports" },
};

const RACCOURCIS: { label: string; href: string; icon: LucideIcon }[] = [
  { label: "Enregistrer un stage", href: "/equipe/conventions", icon: Plus },
  { label: "Signer les conventions", href: "/equipe/conventions", icon: FileSignature },
  { label: "Planifier les visites", href: "/equipe/visites", icon: MapPin },
  { label: "Organiser les soutenances", href: "/equipe/soutenances", icon: Mic },
  { label: "Relire les rapports", href: "/equipe/dcg23", icon: FileText },
  { label: "Importer des étudiants", href: "/admin/import", icon: Upload },
];

export default function VueEnsemble() {
  const s = useAppState();
  const [filtre, setFiltre] = useState<Alerte["type"] | "tous">("tous");
  const [q, setQ] = useState("");
  const [dossier, setDossier] = useState<string | null>(null);

  const alertes = useMemo(() => calculerAlertes(s), [s]);
  const bloquants = alertes.filter((a) => a.gravite === "bloquant").length;
  const t = today();

  // Indicateurs : uniquement des comptages sur les données existantes
  const stagesEnCours = s.stages.filter((st) => st.dateDebut <= t && !stageTermine(st));
  const conventionsSignees = s.stages.filter((st) => etatConvention(st) === "Signée").length;
  const conventionsAttente = s.stages.filter((st) => etatConvention(st) !== "Signée" && !stageTermine(st)).length;
  const aSigner = s.stages.filter((st) => etatConvention(st) === "Attente établissement").length;
  const rapportsACorriger = s.etudiants.filter((e) => [e.rapport.partie1, e.rapport.partie2, e.rapport.partie3].some((p) => p.statut === "Déposé")).length;
  const dcg3 = s.etudiants.filter((e) => e.promo === "DCG3");
  const soutenancesAOrganiser = dcg3.filter((e) => !s.soutenances.some((x) => x.etudiantId === e.id)).length;
  const conformes8 = dcg3.filter((e) => semainesValidees(s, e) >= REGLES.semainesMinimum).length;
  const prets = dcg3.filter((e) => conformiteSIEC(s, e).pret).length;
  const stats = useMemo(() => calculerStatistiques(s, s.etudiants), [s]);
  const secteurs = stats.blocs.find((b) => b.id === "secteurs")?.lignes ?? [];
  const enSignature = s.stages.filter((st) => ["Attente étudiant", "Attente tuteur", "Attente établissement"].includes(etatConvention(st))).length;
  const nonCreees = s.stages.filter((st) => etatConvention(st) === "Non créée").length;
  const stagesTermines = s.stages.filter(stageTermine);
  const attestOk = stagesTermines.filter(stageCredite).length;

  // Actions prioritaires : alertes regroupées par nature, les bloquantes d'abord
  const groupes = (Object.keys(ACTION_ALERTE) as Alerte["type"][])
    .map((type) => { const l = alertes.filter((a) => a.type === type); return { type, n: l.length, bloquant: l.some((a) => a.gravite === "bloquant") }; })
    .filter((g) => g.n > 0)
    .sort((a, b) => Number(b.bloquant) - Number(a.bloquant) || b.n - a.n);

  // Étudiants nécessitant une intervention
  const aAccompagner = s.etudiants
    .map((e) => { const l = alertes.filter((a) => a.etudiantId === e.id); return { e, l, b: l.filter((a) => a.gravite === "bloquant").length }; })
    .filter((x) => x.l.length > 0)
    .sort((a, b) => b.b - a.b || b.l.length - a.l.length)
    .slice(0, 6);

  const alertesFiltrees = alertes.filter((a) => (filtre === "tous" || a.type === filtre) && (!q || a.message.toLowerCase().includes(q.toLowerCase())));

  return (
    <div>
      <Bandeau surtitre={`Année ${s.anneeUniversitaire}`} titre="Tableau de bord"
        actions={<>
          <Link href="/equipe/etudiants"><Button variant="secondary" icon={Users}>Étudiants</Button></Link>
          <Link href="/equipe/conventions"><Button icon={FileSignature} className="bg-jalon-500 hover:bg-jalon-600">Conventions{aSigner ? ` (${aSigner} à signer)` : ""}</Button></Link>
        </>}>
        {alertes.length
          ? <>Situation de l&apos;UE 13 à ce jour : <b className="text-white">{bloquants} action{bloquants > 1 ? "s" : ""} bloquante{bloquants > 1 ? "s" : ""}</b> et {alertes.length - bloquants} point{alertes.length - bloquants > 1 ? "s" : ""} à surveiller. </>
          : <>Tous les dossiers sont à jour. </>}
        Clôture des inscriptions DCG 3 : <b className="text-white">{formatDate(s.dateClotureInscriptionsDCG3)}</b>.
      </Bandeau>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Indicateur label="Étudiants suivis" icon={GraduationCap} value={s.etudiants.length} href="/equipe/etudiants"
          hint={<span className="flex flex-wrap gap-x-2">{(["DCG1", "DCG2", "DCG3"] as Promo[]).map((p) => <span key={p} className="whitespace-nowrap">{promoLabel(p)} : <b className="text-slate-700">{s.etudiants.filter((e) => e.promo === p).length}</b></span>)}</span>} />
        <Indicateur label="Stages en cours" icon={Briefcase} tone="sky" value={stagesEnCours.length} hint={`${s.stages.filter((st) => st.dateDebut > t).length} à venir`} href="/equipe/visites" />
        <Indicateur label="Conventions en attente" icon={Clock} tone={conventionsAttente ? "amber" : "emerald"} value={conventionsAttente} hint={aSigner ? `${aSigner} à signer par l'établissement` : "Rien à signer de votre côté"} href="/equipe/conventions" />
        <Indicateur label="Conventions signées" icon={CheckCircle2} tone="emerald" value={conventionsSignees} hint={`sur ${s.stages.length} stages et contrats`} href="/equipe/conventions" />
        <Indicateur label="Rapports à corriger" icon={FileText} tone={rapportsACorriger ? "amber" : "emerald"} value={rapportsACorriger} hint="Partie déposée, en attente de relecture" href="/equipe/dcg23" />
        <Indicateur label="Soutenances à organiser" icon={Mic} tone={soutenancesAOrganiser ? "amber" : "emerald"} value={soutenancesAOrganiser} hint={`Étudiants de DCG 3 sans créneau`} href="/equipe/soutenances" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card icon={FileSignature} title="Conventions de l'année" subtitle={`${s.stages.length} stages et contrats`}>
          <Anneau taille={132} epaisseur={16} centre={`${s.stages.length ? Math.round((conventionsSignees / s.stages.length) * 100) : 0} %`} sousCentre="signées"
            segments={[
              { libelle: "Signées", valeur: conventionsSignees, couleur: COULEURS.jalon },
              { libelle: "En signature", valeur: enSignature, couleur: COULEURS.ambre },
              { libelle: "Non créées", valeur: nonCreees, couleur: COULEURS.corail },
            ]} />
        </Card>
        <Card icon={FileText} title="Rapport de stage · DCG 3" subtitle={`${dcg3.length} étudiants, étape par étape`}>
          <BarresH base={dcg3.length} max={dcg3.length || 1} degrade donnees={[
            { libelle: "Problématique retenue", valeur: dcg3.filter((e) => e.rapport.problematiques.some((x) => x.statut === "Validée" || x.statut === "Retenue")).length },
            { libelle: "Partie 3 validée", valeur: dcg3.filter((e) => e.rapport.partie3.statut === "Validé").length },
            { libelle: "Version déposée", valeur: dcg3.filter((e) => e.rapport.versions.length > 0).length },
            { libelle: "Dossier prêt SIEC", valeur: prets, couleur: COULEURS.jalon },
          ]} />
        </Card>
        <Card icon={Briefcase} title="Stages par secteur" subtitle="Les secteurs les plus représentés">
          {secteurs.length ? <BarresH donnees={secteurs.slice(0, 5).map((l, i) => ({ libelle: l.libelle, valeur: l.valeur, couleur: [COULEURS.bleu, COULEURS.ciel, COULEURS.violet, COULEURS.jalon, COULEURS.ambre][i] }))} /> : <EmptyState icon={Briefcase} title="Aucun secteur renseigné" />}
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3" icon={AlertTriangle} title="Actions prioritaires" subtitle={alertes.length ? `${bloquants} bloquante${bloquants > 1 ? "s" : ""} · ${alertes.length - bloquants} à surveiller` : undefined} padded={false}>
          {groupes.length === 0 ? <div className="p-5"><EmptyState icon={CheckCircle2} title="Aucune action en attente">Tous les dossiers sont à jour.</EmptyState></div> : (
            <ul className="divide-y divide-slate-100">
              {groupes.map((g) => (
                <li key={g.type}>
                  <Link href={ACTION_ALERTE[g.type].href} className="group flex items-center gap-3 px-4 py-3 hover:bg-slate-50/80 sm:px-5">
                    <span className={cx("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset", g.bloquant ? "bg-rose-50 text-rose-600 ring-rose-100" : "bg-amber-50 text-amber-600 ring-amber-100")}>
                      {g.bloquant ? <AlertCircle className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-slate-900">{ACTION_ALERTE[g.type].titre}</span>
                      <span className="block text-xs text-slate-500">{g.bloquant ? "Bloquant" : "À surveiller"} · {g.n} dossier{g.n > 1 ? "s" : ""}</span>
                    </span>
                    <span className="tabular hidden rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 sm:inline">{g.n}</span>
                    <span className="hidden items-center gap-1 text-xs font-medium text-indigo-600 group-hover:underline sm:inline-flex">{ACTION_ALERTE[g.type].bouton}<ChevronRight className="h-3.5 w-3.5" /></span>
                    <ChevronRight className="h-4 w-4 text-slate-300 sm:hidden" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="xl:col-span-2" icon={Users} title="Étudiants à accompagner" subtitle="Les plus d'alertes en premier" padded={false}
          actions={<Link href="/equipe/etudiants" className="text-xs font-medium text-indigo-600 hover:underline">Tous les étudiants</Link>}>
          {aAccompagner.length === 0 ? <div className="p-5"><EmptyState icon={CheckCircle2} title="Aucun étudiant en difficulté" /></div> : (
            <ul className="divide-y divide-slate-100">
              {aAccompagner.map(({ e, l, b }) => (
                <li key={e.id}>
                  <button type="button" onClick={() => setDossier(e.id)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50/80 sm:px-5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-600">{e.prenom[0]}{e.nom[0]}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-900">{e.prenom} {e.nom} <span className="font-normal text-slate-400">· {promoLabel(e.promo)}</span></span>
                      <span className="block truncate text-xs text-slate-500">{l[0].message.split(" : ").slice(1).join(" : ")}</span>
                    </span>
                    <Badge tone={b ? "rose" : "amber"}>{l.length}</Badge>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6"><ProchainesEcheances s={s} /></div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3" icon={GraduationCap} title="Avancement par promotion">
          <div className="grid gap-6 md:grid-cols-3">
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
                    { l: `≥ ${REGLES.semainesParStage.DCG1} sem. validées`, v: list.filter((e) => semainesValidees(s, e) >= REGLES.semainesParStage.DCG1).length },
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
                  <p className="mb-3 text-sm font-semibold text-slate-800">{promoLabel(p)} <span className="font-normal text-slate-400">· {list.length} étudiants</span></p>
                  <div className="space-y-3">{stats.map((x) => <ProgressBar key={x.l} label={`${x.l} (${x.v}/${list.length})`} value={x.v} max={n} />)}</div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="xl:col-span-2" icon={Send} title="Raccourcis">
          <div className="grid grid-cols-2 gap-2">
            {RACCOURCIS.map((r) => (
              <Link key={r.label} href={r.href} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 ring-1 ring-inset ring-slate-200 transition-colors hover:bg-slate-50 hover:text-slate-900">
                <r.icon className="h-4 w-4 shrink-0 text-indigo-600" />{r.label}
              </Link>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <p><CalendarCheck className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />Quota 8 sem. (DCG 3) : <b className="text-slate-800">{conformes8}/{dcg3.length}</b></p>
            <p><FileSignature className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />Attestations : <b className="text-slate-800">{attestOk}/{stagesTermines.length}</b></p>
            <p className="col-span-2"><Send className="mr-1 inline h-3.5 w-3.5 text-indigo-600" />Dossiers prêts SIEC / Cyclades : <b className="text-slate-800">{prets}/{dcg3.length}</b></p>
          </div>
        </Card>
      </div>

      <Card className="mt-6" icon={AlertTriangle} title="Toutes les alertes" subtitle="Détail par étudiant, filtrable par type"
        actions={<SearchInput value={q} onChange={setQ} placeholder="Filtrer les alertes…" />}>
        <div className="mb-4">
          <FilterChips options={TYPES.filter((t) => t.value === "tous" || alertes.some((a) => a.type === t.value)).map((t) => ({ ...t, count: t.value === "tous" ? alertes.length : alertes.filter((a) => a.type === t.value).length }))} value={filtre} onChange={setFiltre} />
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
                  <button type="button" className="no-print inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline" onClick={() => setDossier(a.etudiantId)}>Dossier <ArrowRight className="h-3 w-3" /></button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <DossierEtudiantModal s={s} etudiantId={dossier} onClose={() => setDossier(null)} />
    </div>
  );
}
