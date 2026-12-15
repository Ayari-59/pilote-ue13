"use client";
// Blocs de réglages de l'établissement, réunis dans « Réglages de l'établissement » (/admin/reglages)
// et repris dans les pages métier (Calendrier & échéances…). Chaque bloc écrit dans parametres.
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { GraduationCap, BellRing, Briefcase, Mic, ArrowRightCircle, RotateCcw, Scale, MapPin, Repeat, ListTree, ArrowRight, AlertTriangle, CheckCircle2, ArrowUp, ArrowDown, Trash2, Plus, Undo2, Save, Building2, FileCheck2, ClipboardList, Award, Landmark, Upload, LayoutGrid, Image as ImageIcon, Mail, Megaphone, BookOpen, FolderOpen, Lightbulb, Compass, ShieldCheck } from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import {
  REGLES, REGLES_META, LIBELLE_NATURE, ALTERNANCE_DEFAUT, anneeSuivanteLibelle, dureeCreneau, dureeOral, BLOC_SUJET, FAMILLES_COMPETENCE, echeances, formatDate, formatDateHeure, incoherencesRegles,
  parametresDe, promoLabel, reglesEnVigueur, reglesReference, regleDerogeable, listesValides, MODULES, TEXTES_DEFAUT, VARIABLES_TEXTES, type CleRegle, type CritereSoutenance, type MetaRegle,
} from "@/lib/rules";
import { clientBase, majEtabCourant, useStatutCloud } from "@/lib/cloud";
import { preparerDossiersRapports } from "@/lib/rapportsCloud";
import { Badge, Button, Callout, Card, Checkbox, Field, Input, Select, Textarea, toast, cx } from "@/components/ui";
import type { IdentiteEtablissement, NomListe, ServiceDevoirs, TextesEtablissement } from "@/lib/types";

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
  const trop = dureeOral(p) > REGLES.dureeSoutenanceMax;
  return (
    <Card title="Soutenances blanches" icon={Mic} className={className}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Du"><Input type="date" value={p.soutenances.dateDebut} onChange={(e) => actions.majParametres((x) => { x.soutenances.dateDebut = e.target.value; })} /></Field>
        <Field label="Au" error={p.soutenances.dateFin < p.soutenances.dateDebut ? "Avant la date de début" : undefined}><Input type="date" value={p.soutenances.dateFin} onChange={(e) => actions.majParametres((x) => { x.soutenances.dateFin = e.target.value; })} /></Field>
        <Field label="Premier créneau"><Input type="time" value={p.soutenances.heureDebut} onChange={(e) => actions.majParametres((x) => { x.soutenances.heureDebut = e.target.value; })} /></Field>
        <Field label="Fin de journée"><Input type="time" value={p.soutenances.heureFin} onChange={(e) => actions.majParametres((x) => { x.soutenances.heureFin = e.target.value; })} /></Field>
        <Field label="Salle par défaut"><ChampDiffere value={p.soutenances.salle} onCommit={(v) => actions.majParametres((x) => { x.soutenances.salle = v.trim(); })} /></Field>
        <Field label="Sujet : présentation (min)"><ChampDiffere type="number" min={1} value={p.soutenances.dureeExposeMin} onCommit={(v) => actions.majParametres((x) => { x.soutenances.dureeExposeMin = entier(v, 1); })} /></Field>
        <Field label="Sujet : questions (min)"><ChampDiffere type="number" min={0} value={p.soutenances.dureeEntretienMin} onCommit={(v) => actions.majParametres((x) => { x.soutenances.dureeEntretienMin = entier(v); })} /></Field>
        <Field label="Situation : présentation (min)"><ChampDiffere type="number" min={0} value={p.soutenances.dureeSituationExposeMin} onCommit={(v) => actions.majParametres((x) => { x.soutenances.dureeSituationExposeMin = entier(v); })} /></Field>
        <Field label="Situation : questions (min)"><ChampDiffere type="number" min={0} value={p.soutenances.dureeSituationQuestionsMin} onCommit={(v) => actions.majParametres((x) => { x.soutenances.dureeSituationQuestionsMin = entier(v); })} /></Field>
        <Field label="Battement entre créneaux (min)"><ChampDiffere type="number" min={0} value={p.soutenances.pauseMin} onCommit={(v) => actions.majParametres((x) => { x.soutenances.pauseMin = entier(v); })} /></Field>
      </div>
      {trop && <div className="mt-3"><Callout tone="amber" icon={AlertTriangle}>Les deux exercices durent {dureeOral(p)} min, au-delà de la durée maximale de l&apos;épreuve ({REGLES.dureeSoutenanceMax} min).</Callout></div>}
      <p className="mt-3 text-xs text-slate-500">
        Créneau de <b>{dureeCreneau(p)} min</b>. La planification automatique part du {formatDate(p.soutenances.dateDebut)} à {p.soutenances.heureDebut} et passe au jour ouvré suivant après {p.soutenances.heureFin}.
        Valeurs par défaut issues du webinaire de l&apos;inspection DCG (décembre 2026) : sujet 15 + 30 min, situation de communication 5 + 10 min, soit {REGLES.dureeSoutenanceMax} min au plus (arrêté du 4 août 2025, art. 10).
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

// ------------------------------------------------------------------ Listes de référence (lot 2)
type Brouillon<T> = T[];
/** Éditeur générique d'une liste : brouillon local, enregistrement explicite, retour à la liste de référence */
function EditeurListe<T>({ titre, icon, description, nom, enVigueur, reference, nouvel, ligne, verifier, avertissement, fixe }: {
  titre: string; icon: typeof Scale; description: ReactNode; nom: NomListe; enVigueur: T[]; reference: T[];
  nouvel?: () => T; ligne: (x: T, maj: (x: T) => void, i: number) => ReactNode; verifier?: (l: T[]) => string | null; avertissement?: ReactNode; fixe?: boolean;
}) {
  const s = useAppState();
  const auteur = useAuteur();
  const meta = parametresDe(s).listes?.[nom];
  const [b, setB] = useState<Brouillon<T>>(() => structuredClone(enVigueur));
  const cleVig = JSON.stringify(enVigueur);
  useEffect(() => setB(JSON.parse(cleVig) as T[]), [cleVig]);
  const modifie = JSON.stringify(b) !== cleVig;
  const propre = JSON.stringify(enVigueur) !== JSON.stringify(reference);
  const erreur = verifier?.(b) ?? (b.length === 0 ? "La liste ne peut pas être vide." : null);
  const maj = (i: number) => (x: T) => setB(b.map((y, j) => (j === i ? x : y)));
  const deplacer = (i: number, d: -1 | 1) => { const l = [...b]; [l[i], l[i + d]] = [l[i + d], l[i]]; setB(l); };
  return (
    <Card title={titre} icon={icon} subtitle={propre ? `Liste de l'établissement${meta?.majLe ? `, modifiée le ${formatDateHeure(meta.majLe)} par ${meta.majPar}` : ""}` : "Liste de référence de SupStage"}
      actions={propre ? <Badge tone="sky">Propre à l&apos;établissement</Badge> : <Badge tone="emerald" icon={CheckCircle2}>Référence</Badge>}>
      <div className="space-y-3">
        <p className="text-sm text-slate-600">{description}</p>
        {avertissement}
        <ol className="space-y-2">
          {b.map((x, i) => (
            <li key={i} className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white p-2.5">
              <span className="tabular mt-2 w-5 shrink-0 text-right text-xs text-slate-400">{i + 1}.</span>
              <div className="min-w-0 flex-1">{ligne(x, maj(i), i)}</div>
              {!fixe && (
                <div className="flex shrink-0 gap-0.5">
                  <Button size="sm" variant="ghost" icon={ArrowUp} disabled={i === 0} aria-label={`Monter l'élément ${i + 1}`} onClick={() => deplacer(i, -1)} />
                  <Button size="sm" variant="ghost" icon={ArrowDown} disabled={i === b.length - 1} aria-label={`Descendre l'élément ${i + 1}`} onClick={() => deplacer(i, 1)} />
                  <Button size="sm" variant="ghost" icon={Trash2} aria-label={`Supprimer l'élément ${i + 1}`} onClick={() => setB(b.filter((_, j) => j !== i))} />
                </div>
              )}
            </li>
          ))}
        </ol>
        {erreur && <p className="text-xs text-rose-600">{erreur}</p>}
        <div className="flex flex-wrap items-center gap-2">
          {nouvel && <Button size="sm" variant="secondary" icon={Plus} onClick={() => setB([...b, nouvel()])}>Ajouter</Button>}
          <span className="flex-1" />
          <Button size="sm" variant="ghost" icon={Undo2} disabled={!modifie} onClick={() => setB(JSON.parse(cleVig) as T[])}>Annuler</Button>
          <Button size="sm" variant="ghost" icon={RotateCcw} disabled={!propre && !modifie} onClick={() => { actions.majListe(nom, null, auteur); toast("Liste de référence rétablie", "info"); }}>Revenir à la référence</Button>
          <Button size="sm" icon={Save} disabled={!modifie || !!erreur} onClick={() => {
            if (JSON.stringify(b) === JSON.stringify(reference)) actions.majListe(nom, null, auteur);
            else actions.majListe(nom, b as never, auteur);
            toast("Liste enregistrée : elle s'applique aussitôt");
          }}>Enregistrer</Button>
        </div>
      </div>
    </Card>
  );
}

const cleNouvelle = (prefixe: string) => `${prefixe}_${Math.random().toString(36).slice(2, 8)}`;
const doublons = (l: string[]) => l.some((x, i) => x && l.indexOf(x) !== i);
const LIB_RECEVABILITE = { recevable: "Recevable", service: "Recevable en service comptable et financier", non: "Non recevable" } as const;

/** Ligne d'édition d'un titre et d'une aide de fiche (section ou champ) */
function LigneLibelleFiche({ x, maj, i, fiche }: { x: { key: string; titre: string; aide: string }; maj: (x: { key: string; titre: string; aide: string }) => void; i: number; fiche: string }) {
  const section = x.key.startsWith("s:");
  return (
    <div className={cx("space-y-2", section && "rounded-md bg-indigo-50/60 p-2")}>
      <p className={cx("text-xs font-semibold uppercase tracking-wide", section ? "text-indigo-700" : "text-slate-500")}>{section ? "Section" : "Champ"}</p>
      <Input aria-label={`Titre de l'élément ${i + 1} (fiche ${fiche})`} value={x.titre} onChange={(e) => maj({ ...x, titre: e.target.value })} />
      <Textarea aria-label={`Aide de l'élément ${i + 1} (fiche ${fiche})`} rows={2} value={x.aide} placeholder="Aide affichée à l'étudiant (facultatif)" onChange={(e) => maj({ ...x, aide: e.target.value })} />
    </div>
  );
}

export function ListesReference() {
  const s = useAppState();
  const l = listesValides(parametresDe(s).listes);
  const ref = listesValides();
  const typesUtilises = new Set(s.stages.map((st) => st.typeOrganisme).filter(Boolean));
  return (
    <div className="space-y-5">
      <Callout icon={Scale} title="Listes de référence">
        Ces listes viennent des textes officiels et de SupStage. Votre établissement peut les adapter : la liste modifiée s&apos;applique aussitôt à toute l&apos;équipe et aux espaces étudiants et tuteurs, et la plateforme voit quelles listes sont propres à l&apos;établissement. Un bouton permet toujours de revenir à la référence.
      </Callout>

      <EditeurListe nom="lieux" titre="Lieux de stage recevables" icon={Building2} enVigueur={l.lieux} reference={ref.lieux}
        description="Types d'organisme proposés à la saisie d'un stage ou d'un contrat, et leur recevabilité pour l'UE 13."
        nouvel={() => ({ value: "", aide: "", recevabilite: "service" as const })}
        verifier={(b) => b.some((x) => !x.value.trim()) ? "Chaque type doit avoir un nom." : doublons(b.map((x) => x.value.trim())) ? "Deux types portent le même nom." : null}
        avertissement={(() => { const manquants = [...typesUtilises].filter((t) => !l.lieux.some((x) => x.value === t)); return manquants.length ? <Callout tone="amber" icon={AlertTriangle}>Type(s) encore utilisé(s) par des stages mais absent(s) de la liste : {manquants.join(", ")}. Leur lieu passe « à préciser ».</Callout> : null; })()}
        ligne={(x, maj) => (
          <div className="grid gap-2 md:grid-cols-[minmax(0,14rem)_minmax(0,16rem)_minmax(0,1fr)]">
            <Input aria-label="Type d'organisme" value={x.value} placeholder="Type d'organisme" onChange={(e) => maj({ ...x, value: e.target.value })} />
            <Select aria-label={`Recevabilité : ${x.value || "nouveau type"}`} value={x.recevabilite} onChange={(e) => maj({ ...x, recevabilite: e.target.value as typeof x.recevabilite })}>
              {(Object.keys(LIB_RECEVABILITE) as (keyof typeof LIB_RECEVABILITE)[]).map((k) => <option key={k} value={k}>{LIB_RECEVABILITE[k]}</option>)}
            </Select>
            <Input aria-label={`Aide : ${x.value || "nouveau type"}`} value={x.aide} placeholder="Aide affichée à la saisie" onChange={(e) => maj({ ...x, aide: e.target.value })} />
          </div>
        )} />

      <EditeurListe nom="mentions" titre="Mentions de l'attestation" icon={FileCheck2} enVigueur={l.mentions} reference={ref.mentions}
        description="Mentions que l'équipe vérifie sur chaque attestation de stage ou d'employeur avant de créditer les semaines. La référence reprend les 7 mentions exigées par le SIEC."
        nouvel={() => ({ id: cleNouvelle("m"), libelle: "" })}
        verifier={(b) => b.some((x) => !x.libelle.trim()) ? "Chaque mention doit avoir un libellé." : null}
        avertissement={<p className="text-xs text-slate-500">Une attestation déjà validée reste validée ; une mention ajoutée sera demandée pour les prochaines vérifications.</p>}
        ligne={(x, maj, i) => <Input aria-label={`Mention ${i + 1}`} value={x.libelle} onChange={(e) => maj({ ...x, libelle: e.target.value })} />} />

      <EditeurListe nom="organisation" titre="Fiche « Mon organisation et mes missions » (Partie 1)" icon={Building2} enVigueur={l.organisation} reference={ref.organisation} fixe
        description="Les sections et les champs restent les mêmes (1.1 à 1.4, les fiches déjà remplies sont conservées) ; vous adaptez leur titre et l'aide vue par l'étudiant. Une aide vide n'est pas affichée."
        verifier={(b) => b.some((x) => !x.titre.trim()) ? "Chaque élément doit avoir un titre." : null}
        ligne={(x, maj, i) => <LigneLibelleFiche x={x} maj={maj} i={i} fiche="organisation" />} />

      <EditeurListe nom="rubriques" titre="Fiche d'observation Com. Pro (Partie 2, DCG 1)" icon={ClipboardList} enVigueur={l.rubriques} reference={ref.rubriques} fixe
        description="Les rubriques restent les mêmes (7 questions QQOQCCP pour décrire, 5 rubriques pour analyser, 1 pour préconiser ; les fiches déjà rédigées sont conservées) ; vous adaptez leur titre et la consigne vue par l'étudiant."
        ligne={(x, maj, i) => (
          <div className="space-y-2">
            <Input aria-label={`Titre de la rubrique ${i + 1}`} value={x.titre} onChange={(e) => maj({ ...x, titre: e.target.value })} />
            <Textarea aria-label={`Consigne de la rubrique ${i + 1}`} rows={2} value={x.aide} onChange={(e) => maj({ ...x, aide: e.target.value })} />
          </div>
        )} />

      <EditeurListe nom="problematique" titre="Fiche « Thème et problématique » (Partie 3)" icon={Lightbulb} enVigueur={l.problematique} reference={ref.problematique} fixe
        description="Les sections et les champs restent les mêmes (A. du thème à la question, B. faisabilité, C. plan ; les fiches déjà remplies sont conservées) ; vous adaptez leur titre et l'aide vue par l'étudiant. Le contrôle de la question et le plan proposé ne changent pas."
        verifier={(b) => b.some((x) => !x.titre.trim()) ? "Chaque élément doit avoir un titre." : null}
        ligne={(x, maj, i) => <LigneLibelleFiche x={x} maj={maj} i={i} fiche="problématique" />} />

      <EditeurListe nom="criteres" titre="Grille d'entraînement de l'établissement (soutenance blanche)" icon={Award} enVigueur={l.criteres} reference={ref.criteres}
        description={<>Critères, exercice (bloc), famille de compétences et points. Total actuel de la grille : <b>{l.criteres.reduce((a, c) => a + c.max, 0)} points</b>. Grille de référence construite sur le webinaire de l&apos;inspection (sujet sur 15, situation de communication sur 5) ; la grille officielle n&apos;est pas encore diffusée.</>}
        nouvel={(): CritereSoutenance => ({ key: cleNouvelle("c"), libelle: "", bloc: BLOC_SUJET, max: 2 })}
        verifier={(b) => b.some((x) => !x.libelle.trim() || !x.bloc.trim()) ? "Chaque critère doit avoir un libellé et un bloc." : b.some((x) => !(x.max >= 1 && x.max <= 100)) ? "Les points vont de 1 à 100." : null}
        avertissement={<p className="text-xs text-slate-500">Les grilles déjà saisies gardent leurs points ; la nouvelle grille s&apos;applique aux prochaines saisies.</p>}
        ligne={(x, maj, i) => (
          <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_11rem_9rem_6rem]">
            <Input aria-label={`Critère ${i + 1}`} value={x.libelle} placeholder="Critère" onChange={(e) => maj({ ...x, libelle: e.target.value })} />
            <Input aria-label={`Bloc du critère ${i + 1}`} value={x.bloc} placeholder="Exercice (bloc)" onChange={(e) => maj({ ...x, bloc: e.target.value })} />
            <Select aria-label={`Famille du critère ${i + 1}`} value={x.famille ?? ""} onChange={(e) => maj({ ...x, famille: (e.target.value || undefined) as typeof x.famille })}>
              <option value="">Famille —</option>{FAMILLES_COMPETENCE.map((f) => <option key={f.id} value={f.id}>{f.id}</option>)}
            </Select>
            <div className="flex items-center gap-1.5"><Input aria-label={`Points du critère ${i + 1}`} type="number" min={1} max={100} value={x.max} onChange={(e) => maj({ ...x, max: Math.round(Number(e.target.value) || 0) })} /><span className="text-xs text-slate-500">pts</span></div>
          </div>
        )} />

      <EditeurListe nom="competencesUE13" titre="Compétences UE 13 observées en stage" icon={Compass} enVigueur={l.competencesUE13} reference={ref.competencesUE13}
        description="Le tuteur situe le stagiaire sur ces compétences (À travailler, En progrès, Acquis, Maîtrisé ou Non observé) dans son évaluation de fin de stage ; l'élève s'y positionne pendant l'après-stage (stage DCG 1 en DCG 2, stage DCG 2 en DCG 3) puis avant la soutenance. Quatre à six compétences observables suffisent."
        nouvel={() => ({ key: cleNouvelle("u"), libelle: "", observable: "" })}
        verifier={(b) => b.some((x) => !x.libelle.trim()) ? "Chaque compétence doit avoir un libellé." : b.length > 8 ? "Huit compétences au plus." : null}
        avertissement={<p className="text-xs text-slate-500">Les évaluations déjà transmises gardent leurs niveaux ; une compétence ajoutée sera « — » pour elles.</p>}
        ligne={(x, maj, i) => (
          <div className="grid gap-2 md:grid-cols-[14rem_minmax(0,1fr)]">
            <Input aria-label={`Compétence ${i + 1}`} value={x.libelle} placeholder="Compétence" onChange={(e) => maj({ ...x, libelle: e.target.value })} />
            <Input aria-label={`Ce qu'on observe pour la compétence ${i + 1}`} value={x.observable} placeholder="Ce que le tuteur peut observer" onChange={(e) => maj({ ...x, observable: e.target.value })} />
          </div>
        )} />

      <EditeurListe nom="objetsEntretien" titre="Objets des entretiens d'alternance" icon={Repeat} enVigueur={l.objetsEntretien} reference={ref.objetsEntretien}
        description="Objets proposés à la saisie d'un entretien de suivi d'un alternant."
        nouvel={() => ""}
        verifier={(b) => b.some((x) => !x.trim()) ? "Chaque objet doit avoir un libellé." : doublons(b.map((x) => x.trim())) ? "Deux objets portent le même libellé." : null}
        ligne={(x, maj, i) => <Input aria-label={`Objet d'entretien ${i + 1}`} value={x} onChange={(e) => maj(e.target.value)} />} />
    </div>
  );
}

// ------------------------------------------------------------------ Établissement : identité et modules (lot 3)
/** Réduit une image à 320 px au plus et la renvoie en PNG (data URL), sans l'envoyer nulle part */
function reduireLogo(f: File): Promise<string> {
  return new Promise((ok, ko) => {
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(f.type)) { ko(new Error("Format attendu : PNG, JPEG, WebP ou SVG")); return; }
    if (f.size > 3 * 1024 * 1024) { ko(new Error("Image trop lourde (3 Mo au plus)")); return; }
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 320 / Math.max(img.naturalWidth || 320, img.naturalHeight || 320));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round((img.naturalWidth || 320) * k)); c.height = Math.max(1, Math.round((img.naturalHeight || 320) * k));
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      const d = c.toDataURL("image/png");
      d.length > 300_000 ? ko(new Error("Logo trop détaillé : essayez une image plus simple")) : ok(d);
    };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error("Image illisible")); };
    img.src = url;
  });
}

export function CarteIdentite() {
  const s = useAppState();
  const cloud = useStatutCloud();
  const i = parametresDe(s).etablissement ?? {};
  const nomBase = cloud.etat === "pret" ? cloud.etab?.nom : undefined;
  const maj = (patch: Partial<IdentiteEtablissement>) => actions.majParametres((x) => {
    const n = { ...(x.etablissement ?? {}), ...patch };
    (Object.keys(n) as (keyof IdentiteEtablissement)[]).forEach((k) => { if (!n[k]) delete n[k]; });
    x.etablissement = Object.keys(n).length ? n : undefined;
  });
  const majNom = async (v: string) => {
    const nom = v.trim();
    maj({ nom });
    // en ligne : le nom de la fiche établissement (console plateforme, choix d'établissement) suit
    if (nom && cloud.etat === "pret" && cloud.etab && cloud.compte?.admin && nom !== cloud.etab.nom) {
      const sb = clientBase();
      const { error } = sb ? await sb.from("ue13_etablissements").update({ nom }).eq("id", cloud.etab.id) : { error: null };
      if (error) toast(`Nom non transmis à la plateforme : ${error.message}`, "error"); else majEtabCourant({ nom });
    }
  };
  const champ = (k: keyof IdentiteEtablissement, label: string, aide?: string, type = "text") => (
    <Field label={label} hint={aide}><ChampDiffere type={type} value={i[k] ?? ""} onCommit={(v) => maj({ [k]: v.trim() })} label={label} /></Field>
  );
  return (
    <Card title="Identité de l'établissement" icon={Landmark}>
      <div className="grid gap-5 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <div>
          <p className="mb-1.5 text-xs font-semibold text-slate-700">Logo</p>
          <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3">
            {i.logo ? <img src={i.logo} alt="Logo de l'établissement" className="max-h-full max-w-full object-contain" /> : <ImageIcon className="h-8 w-8 text-slate-300" />}
          </div>
          <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-indigo-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
            <Upload className="h-4 w-4" />{i.logo ? "Remplacer" : "Choisir une image"}
            <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" aria-label="Logo de l'établissement"
              onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) reduireLogo(f).then((d) => { maj({ logo: d }); toast("Logo enregistré"); }, (er: Error) => toast(er.message, "error")); }} />
          </label>
          {i.logo && <Button size="sm" variant="ghost" icon={Trash2} className="ml-1 mt-2" onClick={() => maj({ logo: "" })}>Retirer</Button>}
          <p className="mt-1 text-xs text-slate-500">Affiché dans le menu et en tête des conventions. Réduit à 320 px.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nom de l'établissement" hint={nomBase && !i.nom ? `Actuellement : ${nomBase}` : "Repris dans le menu et les conventions."}>
            <ChampDiffere value={i.nom ?? nomBase ?? ""} onCommit={(v) => void majNom(v)} label="Nom de l'établissement" />
          </Field>
          {champ("uai", "Code UAI (RNE)", "Identifiant officiel de l'établissement, facultatif.")}
          <div className="sm:col-span-2">{champ("adresse", "Adresse")}</div>
          {champ("codePostal", "Code postal")}
          {champ("ville", "Ville")}
          {champ("telephone", "Téléphone", undefined, "tel")}
          {champ("email", "E-mail de contact", "Adresse du secrétariat ou de la coordination.", "email")}
          {champ("representantNom", "Signataire des conventions", "Chef d'établissement ou délégataire, nommé dans les conventions.")}
          {champ("representantFonction", "Fonction du signataire", "Ex. Proviseur, Directeur des formations.")}
        </div>
      </div>
      <p className="mt-4 text-xs text-slate-500">Les conventions déjà signées gardent le texte figé à leur première signature ; les nouvelles reprennent ces informations.</p>
    </Card>
  );
}

export function CarteModules() {
  const s = useAppState();
  const actifs = parametresDe(s).modules ?? {};
  return (
    <Card title="Modules utilisés" icon={LayoutGrid} subtitle="Un module désactivé disparaît des menus de toute l'équipe et des étudiants ; ses données sont conservées.">
      <ul className="divide-y divide-slate-100">
        {MODULES.map((m) => {
          const on = actifs[m.id] !== false;
          return (
            <li key={m.id} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900">{m.libelle}</p>
                <p className="text-xs text-slate-500">{m.detail}</p>
              </div>
              <button type="button" role="switch" aria-checked={on} aria-label={`Module ${m.libelle}`}
                onClick={() => { actions.majParametres((x) => { const n = { ...(x.modules ?? {}) }; if (on) n[m.id] = false; else delete n[m.id]; x.modules = Object.keys(n).length ? n : undefined; }); toast(on ? `Module « ${m.libelle} » désactivé` : `Module « ${m.libelle} » activé`, "info"); }}
                className={cx("relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500", on ? "bg-jalon-600" : "bg-slate-300")}>
                <span className={cx("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[1.375rem]" : "left-0.5")} />
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

// --------------------------------------------------------------------------------------
// Rapports de stage : qui les reçoit dans son Drive / OneDrive / Nuage
// --------------------------------------------------------------------------------------
export function CarteRapportsDestinataire() {
  const s = useAppState();
  const r = parametresDe(s).rapports;
  const referent = r?.destinataire === "referent" ? s.enseignants.find((x) => x.id === r.referentId) ?? null : null;
  const [occupe, setOccupe] = useState(false);
  const [dossiers, setDossiers] = useState<{ promo: string; url: string }[] | null>(null);
  const choisir = (id: string | null) => {
    actions.majParametres((x) => { x.rapports = id ? { destinataire: "referent", referentId: id } : undefined; });
    setDossiers(null);
    const e = id ? s.enseignants.find((x) => x.id === id) : null;
    toast(e ? `Tous les rapports iront chez ${e.prenom} ${e.nom}` : "Chaque rapport ira chez le tuteur pédagogique de l'élève", "info");
  };
  const preparer = async () => {
    setOccupe(true);
    const res = await preparerDossiersRapports();
    setOccupe(false);
    if (!res.ok) { toast(res.message, "error"); return; }
    setDossiers(res.dossiers);
    toast("Dossiers « Rapports de stage » créés");
  };
  const choix = "flex items-start gap-2.5 rounded-lg p-3 ring-1 cursor-pointer";
  return (
    <Card title="Destinataire des rapports de stage" icon={FolderOpen} subtitle="Les rapports déposés par les élèves (DCG 2 et DCG 3) partent dans le Nuage, Google Drive ou OneDrive relié par cet enseignant, dans « SupStage › promo › Rapports de stage ».">
      <fieldset className="space-y-2">
        <legend className="sr-only">Qui reçoit les rapports</legend>
        <label className={cx(choix, !referent ? "bg-sky-50/60 ring-sky-300" : "ring-slate-200")}>
          <input type="radio" name="dest-rapports" className="mt-1" checked={!referent} onChange={() => choisir(null)} />
          <span><span className="block text-sm font-medium text-slate-900">Le tuteur pédagogique de chaque élève</span>
            <span className="block text-xs text-slate-500">Chaque enseignant reçoit les rapports des élèves qu&apos;il suit (Répartition des tutorats).</span></span>
        </label>
        <label className={cx(choix, referent ? "bg-sky-50/60 ring-sky-300" : "ring-slate-200")}>
          <input type="radio" name="dest-rapports" className="mt-1" checked={!!referent} onChange={() => { const e = s.enseignants.find((x) => x.fonction !== "Enseignant technique") ?? s.enseignants[0]; if (e) choisir(e.id); }} disabled={!s.enseignants.length} />
          <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-slate-900">Un seul enseignant reçoit tous les rapports</span>
            <span className="block text-xs text-slate-500">Par exemple l&apos;enseignant de l&apos;UE 13. Les tuteurs pédagogiques lisent les rapports de leurs élèves dans SupStage (page <b>Rapports reçus</b>) : aucun partage à faire. Pour qu&apos;ils les voient aussi dans le Nuage, partagez le dossier « Rapports de stage » depuis votre Nuage.</span>
            {referent && (
              <Select className="mt-2 max-w-sm" aria-label="Enseignant qui reçoit les rapports" value={referent.id} onChange={(ev) => choisir(ev.target.value)}>
                {s.enseignants.map((x) => <option key={x.id} value={x.id}>{x.prenom} {x.nom} — {x.fonction}</option>)}
              </Select>
            )}</span>
        </label>
      </fieldset>
      {referent && (
        <div className="mt-3 space-y-2">
          <p className="text-xs text-slate-500">{referent.prenom} {referent.nom} doit avoir relié son Nuage (recommandé), Google Drive ou OneDrive dans la page <b>Cours UE 13</b>, avec son adresse {referent.email || "e-mail"}. Les dossiers sont créés dès cette liaison ; sinon, au premier rapport déposé.</p>
          <Button size="sm" variant="secondary" icon={FolderOpen} disabled={occupe} onClick={() => void preparer()}>{occupe ? "Création…" : "Créer les dossiers maintenant"}</Button>
          {dossiers && <ul className="text-sm">{dossiers.map((d) => <li key={d.promo}><a href={d.url} target="_blank" rel="noopener noreferrer" className="font-medium text-sky-800 hover:underline">Ouvrir « {promoLabel(d.promo as "DCG2")} › Rapports de stage »</a></li>)}</ul>}
        </div>
      )}
    </Card>
  );
}

// --------------------------------------------------------------------------------------
// Dossiers des devoirs : services que les enseignants peuvent relier
// --------------------------------------------------------------------------------------
const SERVICES_DEVOIRS: { id: ServiceDevoirs; libelle: string; detail: string }[] = [
  { id: "nuage", libelle: "Nuage apps.education.fr", detail: "Recommandé : service gratuit de l'Éducation nationale, fichiers des élèves gardés par le ministère, sans compte Google ni Microsoft. L'enseignant colle une fois un mot de passe d'application." },
  { id: "google_drive", libelle: "Google Drive", detail: "Comptes Google personnels ou Google Workspace de l'établissement." },
  { id: "onedrive", libelle: "OneDrive", detail: "Comptes Microsoft (OneDrive, Microsoft 365 / Teams)." },
];
export function CarteDevoirsServices() {
  const s = useAppState();
  const r = parametresDe(s).devoirs;
  const services = r?.services ?? SERVICES_DEVOIRS.map((x) => x.id);
  const defaut = r?.defaut && services.includes(r.defaut) ? r.defaut : services[0];
  const ecrire = (liste: ServiceDevoirs[], d?: ServiceDevoirs) => actions.majParametres((x) => {
    const ordre = SERVICES_DEVOIRS.map((y) => y.id).filter((y) => liste.includes(y));
    x.devoirs = { services: ordre, defaut: d && ordre.includes(d) ? d : ordre[0] };
  });
  return (
    <Card title="Dossiers des devoirs" icon={FolderOpen} subtitle="Chaque enseignant relie l'espace de son choix parmi ceux autorisés ici ; SupStage y crée un dossier par devoir et y dépose les fichiers des élèves.">
      <ul className="divide-y divide-slate-100">
        {SERVICES_DEVOIRS.map((x) => {
          const on = services.includes(x.id);
          return (
            <li key={x.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
              <div className="min-w-0 flex-1">
                <Checkbox checked={on} label={<span className="inline-flex flex-wrap items-center gap-1.5 font-medium text-slate-900">{x.libelle}{x.id === "nuage" && <Badge tone="emerald" icon={ShieldCheck}>Recommandé</Badge>}</span>}
                  disabled={on && services.length === 1}
                  onChange={(v) => { ecrire(v ? [...services, x.id] : services.filter((y) => y !== x.id), defaut); toast(`${x.libelle} ${v ? "autorisé" : "retiré"} pour les devoirs`, "info"); }} />
                <p className="ml-7 text-xs text-slate-500">{x.detail}</p>
              </div>
              {on && (defaut === x.id
                ? <Badge tone="sky" icon={CheckCircle2}>Conseillé</Badge>
                : <Button size="sm" variant="ghost" onClick={() => { ecrire(services, x.id); toast(`${x.libelle} conseillé aux enseignants`, "info"); }}>Conseiller</Button>)}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-slate-500">Le service conseillé est mis en avant dans la page Cours. Retirer un service n&apos;efface rien : les dossiers déjà créés restent accessibles, mais les enseignants concernés devront choisir un autre service pour leurs nouveaux devoirs.</p>
    </Card>
  );
}

// --------------------------------------------------------------------------------------
// Textes de l'établissement (lot 4)
// --------------------------------------------------------------------------------------
function TexteModifiable({ cle, titre, aide, lignes = 5, placeholder }: { cle: keyof TextesEtablissement; titre: string; aide: string; lignes?: number; placeholder?: string }) {
  const s = useAppState();
  const actuel = parametresDe(s).textes?.[cle] ?? "";
  const defaut = TEXTES_DEFAUT[cle];
  const [brouillon, setBrouillon] = useState(actuel || defaut);
  useEffect(() => setBrouillon(actuel || defaut), [actuel, defaut]);
  const propre = !!actuel.trim();
  const modifie = brouillon !== (actuel || defaut);
  const enregistrer = (v: string | null) => {
    actions.majParametres((x) => {
      const t = { ...(x.textes ?? {}) };
      const val = v?.trim();
      if (!val || val === defaut.trim()) delete t[cle]; else t[cle] = val;
      x.textes = Object.keys(t).length ? t : undefined;
    });
    toast(v === null ? "Texte par défaut rétabli" : "Texte enregistré");
  };
  return (
    <div className="space-y-2" data-texte={cle}>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-semibold text-slate-800">{titre}</h3>
        {propre ? <Badge tone="indigo">Propre à l'établissement</Badge> : <Badge tone="slate">{defaut ? "Texte par défaut" : "Aucun"}</Badge>}
      </div>
      <p className="text-sm text-slate-500">{aide}</p>
      <Textarea rows={lignes} aria-label={titre} value={brouillon} placeholder={placeholder} onChange={(e) => setBrouillon(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" icon={Save} disabled={!modifie} onClick={() => enregistrer(brouillon)}>Enregistrer</Button>
        {modifie && <Button size="sm" variant="ghost" onClick={() => setBrouillon(actuel || defaut)}>Annuler</Button>}
        {propre && <Button size="sm" variant="ghost" icon={Undo2} onClick={() => enregistrer(null)}>{defaut ? "Revenir au texte par défaut" : "Effacer"}</Button>}
      </div>
    </div>
  );
}

export function TextesEtablissementReglages() {
  return (
    <div className="space-y-5">
      <Card title="E-mail d'invitation" icon={Mail} subtitle="Message préparé quand vous invitez des étudiants, des tuteurs ou des collègues">
        <div className="space-y-5">
          <TexteModifiable cle="invitationObjet" titre="Objet de l'e-mail" aide="Ligne d'objet du message." lignes={1} />
          <TexteModifiable cle="invitationCorps" titre="Corps de l'e-mail" lignes={10}
            aide={`Variables remplacées à l'envoi : ${VARIABLES_TEXTES.map((v) => `${v.cle} (${v.sens})`).join(", ")}. L'e-mail de connexion (lien et code) reste envoyé par SupStage.`} />
        </div>
      </Card>
      <Card title="Convention de stage" icon={FileCheck2} subtitle="Dispositions ajoutées aux conventions que vous préparez">
        <TexteModifiable cle="clausesConvention" titre="Dispositions propres à l'établissement" lignes={6}
          placeholder="Ex. : Le stagiaire respecte le règlement intérieur de l'organisme d'accueil. Toute absence est signalée le jour même au professeur référent."
          aide="Ajoutées en « Article 8 ter » des nouvelles conventions (une ligne par paragraphe). Les conventions déjà signées ne changent pas." />
      </Card>
      <Card title="Messages d'accueil" icon={Megaphone} subtitle="Affichés en tête de l'espace étudiant et de l'espace tuteur (laisser vide pour ne rien afficher)">
        <div className="space-y-5">
          <TexteModifiable cle="accueilEtudiant" titre="Message aux étudiants" aide="Ex. : rappel des dates, contact du secrétariat, consignes de dépôt." placeholder="Aucun message" />
          <TexteModifiable cle="accueilTuteur" titre="Message aux tuteurs" aide="Ex. : remerciements, contact du professeur référent, dates des soutenances." placeholder="Aucun message" />
        </div>
      </Card>
      <Callout icon={BookOpen} title="Autres consignes">
        Les consignes de visite se règlent dans <Link className="underline" href="/equipe/visites">Visites</Link>, les documents remis aux étudiants dans <Link className="underline" href="/equipe/guides">Guides & circulaires</Link>.
      </Callout>
    </div>
  );
}
