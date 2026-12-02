"use client";
// Blocs de réglages de l'établissement, réunis dans « Réglages de l'établissement » (/admin/reglages)
// et repris dans les pages métier (Calendrier & échéances…). Chaque bloc écrit dans parametres.
import { useEffect, useState } from "react";
import Link from "next/link";
import { GraduationCap, BellRing, Briefcase, Mic, ArrowRightCircle, RotateCcw, Scale, MapPin, Repeat, ListTree, ArrowRight, AlertTriangle, CheckCircle2 } from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import {
  REGLES, REGLES_META, LIBELLE_NATURE, ALTERNANCE_DEFAUT, anneeSuivanteLibelle, dureeCreneau, echeances, formatDate, formatDateHeure, incoherencesRegles,
  parametresDe, reglesEnVigueur, reglesReference, regleDerogeable, type CleRegle, type MetaRegle,
} from "@/lib/rules";
import { useStatutCloud } from "@/lib/cloud";
import { Badge, Button, Callout, Card, Checkbox, Field, Input, toast, cx } from "@/components/ui";

/** Champ texte ou nombre enregistré à la sortie du champ (évite une écriture par frappe) */
export function ChampDiffere({ value, onCommit, type = "text", className, min, max, step, label, disabled, placeholder }: {
  value: string | number; onCommit: (v: string) => void; type?: string; className?: string; min?: number; max?: number; step?: number; label?: string; disabled?: boolean; placeholder?: string;
}) {
  const [v, setV] = useState(String(value));
  useEffect(() => setV(String(value)), [value]);
  return <Input type={type} min={min} max={max} step={step} value={v} className={className} aria-label={label} disabled={disabled} placeholder={placeholder} onChange={(e) => setV(e.target.value)}
    onBlur={() => { if (v !== String(value)) onCommit(v); }} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} />;
}
export const entier = (v: string, min = 0) => Math.max(min, Math.round(Number(v) || 0));

/** Nom de l'utilisateur connecté, pour tracer qui a modifié un réglage */
export function useAuteur() {
  const s = useAppState();
  const cloud = useStatutCloud();
  if (cloud.etat === "pret") {
    const ens = cloud.compte?.type === "enseignant" ? s.enseignants.find((x) => x.id === cloud.compte?.ref_id) : undefined;
    return ens ? `${ens.prenom} ${ens.nom}` : cloud.email ?? "Équipe pédagogique";
  }
  return "Claire Morel";
}

// ------------------------------------------------------------------ Calendrier
export function CarteAnnee() {
  const s = useAppState();
  return (
    <Card title="Année universitaire" icon={GraduationCap}>
      <div className="space-y-3">
        <Field label="Libellé de l'année"><ChampDiffere value={s.anneeUniversitaire} onCommit={(v) => { actions.setAnneeUniversitaire(v.trim() || s.anneeUniversitaire); toast("Année mise à jour"); }} /></Field>
        <Field label="Clôture des inscriptions DCG 3" hint={`Date limite pour justifier les ${REGLES.semainesMinimum} semaines de stage. Liée à l'échéance correspondante du guide DCG 3.`}>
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
  );
}

export function CarteDelais() {
  const s = useAppState();
  const p = parametresDe(s);
  const aVenir = echeances(s).filter((e) => e.date && e.jours >= 0);
  const proches = aVenir.filter((e) => e.jours <= p.delaiRappelEcheance).length;
  return (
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
  );
}

export function CartePeriodes() {
  const p = parametresDe(useAppState());
  return (
    <Card title="Périodes de stage" icon={Briefcase}>
      <div className="space-y-4">
        {(["DCG1", "DCG2"] as const).map((n) => (
          <div key={n}>
            <p className="mb-1 text-sm font-medium text-slate-800">Stage {n === "DCG1" ? "DCG 1" : "DCG 2"} <span className="font-normal text-slate-500">· {REGLES.semainesParStage[n]} semaines</span></p>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Début"><Input type="date" value={p.periodesStage[n].debut} onChange={(e) => actions.majParametres((x) => { x.periodesStage[n].debut = e.target.value; })} /></Field>
              <Field label="Fin" error={p.periodesStage[n].fin < p.periodesStage[n].debut ? "Avant le début" : undefined}><Input type="date" value={p.periodesStage[n].fin} onChange={(e) => actions.majParametres((x) => { x.periodesStage[n].fin = e.target.value; })} /></Field>
            </div>
          </div>
        ))}
        <p className="text-xs text-slate-500">Dates proposées par défaut à la saisie d&apos;un stage (modifiables pour chaque élève).</p>
      </div>
    </Card>
  );
}

export function CarteSoutenances({ className }: { className?: string }) {
  const p = parametresDe(useAppState());
  const trop = p.soutenances.dureeExposeMin + p.soutenances.dureeEntretienMin > REGLES.dureeSoutenanceMax;
  return (
    <Card title="Soutenances blanches" icon={Mic} className={className}>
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
      {trop && <div className="mt-3"><Callout tone="amber" icon={AlertTriangle}>Exposé et entretien durent {p.soutenances.dureeExposeMin + p.soutenances.dureeEntretienMin} min, au-delà de la durée maximale de l&apos;épreuve ({REGLES.dureeSoutenanceMax} min).</Callout></div>}
      <p className="mt-3 text-xs text-slate-500">
        Créneau de <b>{dureeCreneau(p)} min</b>. La planification automatique part du {formatDate(p.soutenances.dateDebut)} à {p.soutenances.heureDebut} et passe au jour ouvré suivant après {p.soutenances.heureFin}.
        Le découpage exposé / entretien est un choix de l&apos;établissement : le texte officiel fixe seulement une durée de {REGLES.dureeSoutenanceMax} min au plus (arrêté du 4 août 2025, art. 10).
      </p>
    </Card>
  );
}

// ------------------------------------------------------------------ Suivi des stages et rapport
export function CarteSuivi() {
  const p = parametresDe(useAppState());
  const alt = p.alternance ?? ALTERNANCE_DEFAUT;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card title="Visites de stage" icon={MapPin}>
        <div className="space-y-3">
          <Field label="Visites confiées au plus à un même professeur" hint="0 = sans limite. Utilisé par la répartition automatique.">
            <ChampDiffere type="number" min={0} className="w-24" label="Nombre maximal de visites par professeur" value={p.visites.maxParEnseignant} onCommit={(v) => actions.majParametres((x) => { x.visites.maxParEnseignant = entier(v); })} />
          </Field>
          <p className="text-xs text-slate-500">{p.visites.consignes.length ? `${p.visites.consignes.length} consigne(s) propres à l'établissement.` : "Consignes par défaut de SupStage."}</p>
          <Link href="/equipe/visites" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-700 hover:underline">Modifier les consignes du professeur visiteur <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
      </Card>
      <Card title="Suivi des alternants" icon={Repeat}>
        <div className="space-y-3">
          <Field label="Entretien de démarrage : au plus tard N jours après le début du contrat">
            <ChampDiffere type="number" min={7} max={180} className="w-24" label="Délai de l'entretien de démarrage (jours)" value={alt.premierEntretienJours} onCommit={(v) => actions.majParametres((x) => { x.alternance = { ...alt, premierEntretienJours: Math.min(180, entier(v, 7)) }; })} />
          </Field>
          <Field label="Puis un entretien au moins tous les N jours">
            <ChampDiffere type="number" min={14} max={365} className="w-24" label="Écart maximal entre deux entretiens (jours)" value={alt.intervalleEntretiensJours} onCommit={(v) => actions.majParametres((x) => { x.alternance = { ...alt, intervalleEntretiensJours: Math.min(365, entier(v, 14)) }; })} />
          </Field>
        </div>
      </Card>
    </div>
  );
}

export function CarteRapport() {
  const s = useAppState();
  const p = parametresDe(s);
  return (
    <Card title="Rapport de stage" icon={ListTree}>
      <div className="space-y-3">
        <Checkbox checked={!!p.ue13EnPartie3} onChange={(v) => { actions.majParametres((x) => { x.ue13EnPartie3 = v || undefined; }); toast(v ? "Les étudiants peuvent rattacher leur problématique à l'UE 13" : "UE 13 retirée des choix de problématique", "info"); }}
          label="Autoriser l'UE 13 comme UE de rattachement de la problématique (Partie 3)" />
        <p className="text-xs text-slate-500">L&apos;annexe 1 demande un sujet « directement en rapport avec au moins une UE du DCG » sans exclure l&apos;UE 13. Désactivé par défaut, en attendant l&apos;avis de l&apos;inspection.</p>
        <p className="text-sm text-slate-700">Plan du rapport : {p.trameRapport ? <>plan de l&apos;établissement{p.trameRapport.majLe ? `, modifié le ${formatDateHeure(p.trameRapport.majLe)}` : ""}</> : "plan par défaut de SupStage"}.</p>
        <Link href="/equipe/rapport" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-700 hover:underline">Modifier le plan, les consignes et les vérifications <ArrowRight className="h-3.5 w-3.5" /></Link>
      </div>
    </Card>
  );
}

// ------------------------------------------------------------------ Règles du diplôme
const fmt = (m: MetaRegle, v: number) => (m.pas ? v.toFixed(2).replace(".", ",") : String(v));
const nombre = (v: string) => Number(v.replace(",", "."));

export function ReglesDiplome({ modifiable = true }: { modifiable?: boolean }) {
  const s = useAppState();
  const auteur = useAuteur();
  const der = parametresDe(s).derogations ?? {};
  const ref = reglesReference();
  const vig = reglesEnVigueur(der);
  const incoherences = incoherencesRegles(vig);
  const nbEcarts = REGLES_META.filter((m) => vig[m.cle] !== ref[m.cle]).length;
  const groupes = [...new Set(REGLES_META.map((m) => m.groupe))];

  const changer = (m: MetaRegle, brut: string) => {
    const v = nombre(brut);
    if (!Number.isFinite(v) || v < m.min || v > m.max) { toast(`Valeur attendue entre ${m.min} et ${m.max}`, "error"); return; }
    const arrondi = m.pas ? Math.round(v * 100) / 100 : Math.round(v);
    if (arrondi === ref[m.cle]) { actions.majDerogation(m.cle, null, "", auteur); toast("Valeur du référentiel rétablie", "info"); return; }
    actions.majDerogation(m.cle, arrondi, der[m.cle]?.motif ?? "", auteur);
    toast(m.nature === "officiel" ? "Écart au texte officiel enregistré : précisez le motif" : "Règle de l'établissement enregistrée", m.nature === "officiel" ? "info" : "success");
  };

  return (
    <div className="space-y-5">
      <Callout icon={Scale} title="Référentiel de la plateforme, adaptations de l'établissement">
        Les valeurs de référence sont tenues à jour par SupStage d&apos;après les textes officiels. Votre établissement peut s&apos;en écarter : l&apos;écart est signalé ici, avec son motif, et visible par l&apos;administrateur de la plateforme. Les montants fixés par la loi ne se modifient pas.
        {nbEcarts > 0 ? <span className="mt-1 block font-medium">{nbEcarts} règle(s) propres à l&apos;établissement.</span> : <span className="mt-1 block font-medium">Toutes les règles suivent le référentiel.</span>}
      </Callout>
      {incoherences.length > 0 && <Callout tone="amber" icon={AlertTriangle} title="Règles incohérentes">{incoherences.map((x) => <span key={x} className="block">{x}</span>)}</Callout>}
      {groupes.map((g) => (
        <Card key={g} title={g} padded={false}>
          <div className="divide-y divide-slate-100">
            {REGLES_META.filter((m) => m.groupe === g).map((m) => {
              const ecart = vig[m.cle] !== ref[m.cle];
              const d = der[m.cle];
              const verrou = !modifiable || !regleDerogeable(m.cle);
              return (
                <div key={m.cle} className={cx("grid gap-3 px-5 py-3.5 md:grid-cols-[minmax(0,1fr)_9rem_12rem]", ecart && "bg-amber-50/40")}>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">{m.libelle}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <Badge tone={m.nature === "officiel" ? "indigo" : m.nature === "legal" ? "slate" : "sky"}>{LIBELLE_NATURE[m.nature]}</Badge>
                      <span>{m.source}</span>
                    </p>
                    {ecart && modifiable && (
                      <div className="mt-2 max-w-md">
                        <ChampDiffere value={d?.motif ?? ""} placeholder="Motif de l'écart (vu par la plateforme)" label={`Motif de l'écart : ${m.libelle}`}
                          onCommit={(v) => actions.majDerogation(m.cle, vig[m.cle], v, auteur)} />
                        {d?.majLe && <p className="mt-1 text-xs text-slate-500">Modifié le {formatDateHeure(d.majLe)} par {d.majPar}.</p>}
                      </div>
                    )}
                  </div>
                  <div className="text-sm">
                    <p className="text-xs text-slate-500">Référentiel</p>
                    <p className="tabular font-medium text-slate-700">{fmt(m, ref[m.cle])} <span className="font-normal text-slate-500">{m.unite}</span></p>
                  </div>
                  <div>
                    <p className="mb-1 text-xs text-slate-500">Établissement</p>
                    <div className="flex items-center gap-2">
                      <ChampDiffere type="number" min={m.min} max={m.max} step={m.pas ?? 1} className="w-24" label={`${m.libelle} (${m.unite})`} disabled={verrou}
                        value={vig[m.cle]} onCommit={(v) => changer(m, v)} />
                      {ecart
                        ? modifiable && <Button size="sm" variant="ghost" icon={RotateCcw} title="Revenir au référentiel" aria-label={`Revenir au référentiel : ${m.libelle}`} onClick={() => { actions.majDerogation(m.cle, null, "", auteur); toast("Valeur du référentiel rétablie", "info"); }} />
                        : <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-label="Conforme au référentiel" />}
                    </div>
                    {ecart && <Badge tone={m.nature === "officiel" ? "amber" : "sky"} className="mt-1.5">{m.nature === "officiel" ? "Écart au texte officiel" : "Choix de l'établissement"}</Badge>}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ))}
    </div>
  );
}

export type { CleRegle };
