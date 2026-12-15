"use client";
import { useState } from "react";
import Link from "next/link";
import { Award, Mic, Clock, ClipboardCheck, ArrowRight } from "lucide-react";
import { useAppState } from "@/lib/store";
import { formatDate, noteSoutenance, NOTE_MAX_SOUTENANCE, promoLabel, stageTermine, COMPETENCES_UE13, libelleNiveauUE13 } from "@/lib/rules";
import { Badge, Button, Callout, Card, PageHeader, Tabs } from "@/components/ui";
import { DossierEtudiantModal } from "@/components/shared";
import { Indicateur, TableDonnees, type Colonne } from "@/components/donnees";
import type { Soutenance, Stage } from "@/lib/types";

/** Vue en lecture seule des évaluations déjà saisies : fin de stage (tuteurs) et soutenances blanches (jurys) */
export default function Evaluations() {
  const s = useAppState();
  const [onglet, setOnglet] = useState<"tuteurs" | "soutenances">("tuteurs");
  const [dossier, setDossier] = useState<string | null>(null);
  const nomEtu = (id: string) => { const e = s.etudiants.find((x) => x.id === id); return e ? `${e.prenom} ${e.nom}` : "—"; };
  const promoEtu = (id: string) => s.etudiants.find((x) => x.id === id)?.promo;
  const nomEns = (id: string) => { const t = s.enseignants.find((x) => x.id === id); return t ? `${t.prenom} ${t.nom}` : "—"; };

  const stagesEvalues = s.stages.filter((st) => st.evaluation);
  const enAttente = s.stages.filter((st) => !st.evaluation && !st.contrat && stageTermine(st));
  const notees = s.soutenances.filter((x) => x.grille);
  // Évaluations « faites et validées » hors SupStage : pas de notes, exclues des moyennes
  const evalNotees = stagesEvalues.filter((st) => !st.evaluation!.faitEtValide);
  const moyenneTuteurs = evalNotees.length ? evalNotees.reduce((n, st) => n + st.evaluation!.appreciationGlobale, 0) / evalNotees.length : 0;
  const moyenneSout = notees.length ? notees.reduce((n, x) => n + (noteSoutenance(x) ?? 0), 0) / notees.length : 0;
  const note = (v: number) => v === 0 ? <span className="text-slate-500">Hors SupStage</span> : <span className={v >= 4 ? "font-semibold text-emerald-700" : v <= 2 ? "font-semibold text-rose-700" : "font-semibold text-slate-800"}>{v}/5</span>;

  // Compétences UE 13 observées par le tuteur (0 = non observé, 1 à 4) : un niveau décrit, coloré selon le niveau
  const niveau = (v?: number) => v === undefined ? <span className="text-slate-400">—</span>
    : <span className={v === 0 ? "text-slate-500" : v >= 3 ? "font-semibold text-emerald-700" : v === 2 ? "font-semibold text-amber-800" : "font-semibold text-rose-700"}>{libelleNiveauUE13(v)}</span>;
  const [vue, setVue] = useState<"ue13" | "generale">("ue13");
  const COURT: Record<string, string> = { oral: "Oral", ecrit: "Écrit", information: "Information", equipe: "Coopération", confidentialite: "Confidentialité" };
  const colsUE13: Colonne<Stage>[] = COMPETENCES_UE13.map((c) => ({ id: `ue13-${c.key}`, titre: COURT[c.key] ?? c.libelle, tri: (st: Stage) => st.evaluation!.ue13?.[c.key] ?? -1, rendu: (st: Stage) => st.evaluation!.faitEtValide ? (c.key === COMPETENCES_UE13[0].key ? <span className="text-xs text-emerald-700">Hors SupStage</span> : "") : niveau(st.evaluation!.ue13?.[c.key]) }));
  const colsTuteurs: Colonne<Stage>[] = [
    { id: "etu", titre: "Étudiant", mobile: "titre", tri: (st) => nomEtu(st.etudiantId), rendu: (st) => <span className="font-medium text-slate-900">{nomEtu(st.etudiantId)}</span> },
    { id: "stage", titre: "Stage", tri: (st) => st.entreprise, rendu: (st) => <span><Badge tone="indigo">{promoLabel(st.niveau)}</Badge> <span className="text-slate-700">{st.entreprise}</span></span> },
    ...(vue === "ue13" ? colsUE13 : []),
    ...(vue === "ue13" ? [] : [{ id: "tech", titre: "Technique", tri: (st) => st.evaluation!.competencesTechniques, rendu: (st) => note(st.evaluation!.competencesTechniques) },
    { id: "com", titre: "Posture et communication", tri: (st) => st.evaluation!.postureCommunication, rendu: (st) => note(st.evaluation!.postureCommunication) },
    { id: "auto", titre: "Autonomie", tri: (st) => st.evaluation!.autonomie, rendu: (st) => note(st.evaluation!.autonomie) },
    { id: "glob", titre: "Globale", tri: (st) => st.evaluation!.appreciationGlobale, rendu: (st) => note(st.evaluation!.appreciationGlobale) }] as Colonne<Stage>[]),
    { id: "date", titre: "Reçue le", tri: (st) => st.evaluation!.date, rendu: (st) => <span className="text-xs text-slate-500">{formatDate(st.evaluation!.date)}</span>, mobile: "masque" },
  ];
  const colsSout: Colonne<Soutenance>[] = [
    { id: "etu", titre: "Étudiant", mobile: "titre", tri: (x) => nomEtu(x.etudiantId), rendu: (x) => <span className="font-medium text-slate-900">{nomEtu(x.etudiantId)}</span> },
    { id: "date", titre: "Date", tri: (x) => x.date, rendu: (x) => <span className="text-slate-700">{formatDate(x.date)} · {x.heure}</span> },
    { id: "jury", titre: "Jury", rendu: (x) => <span className="text-xs text-slate-600">{nomEns(x.juryUE13Id)} · {nomEns(x.juryTechniqueId)}</span>, mobile: "masque" },
    { id: "note", titre: "Note", tri: (x) => noteSoutenance(x) ?? -1, rendu: (x) => { const n = noteSoutenance(x); return n === null ? <Badge>Non notée</Badge> : <Badge tone={n >= NOTE_MAX_SOUTENANCE / 2 ? "emerald" : "rose"}>{n} / {NOTE_MAX_SOUTENANCE}</Badge>; } },
  ];

  return (
    <div>
      <PageHeader icon={Award} eyebrow="Évaluation pédagogique" title="Évaluations"
        subtitle="Synthèse en lecture seule des évaluations déjà saisies : appréciations de fin de stage des tuteurs et notes des soutenances blanches. La saisie se fait dans l'espace tuteur et dans la page Soutenances."
        actions={<Link href="/equipe/soutenances"><Button variant="secondary" icon={Mic}>Soutenances blanches</Button></Link>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicateur label="Évaluations tuteurs reçues" icon={ClipboardCheck} tone="emerald" value={stagesEvalues.length} hint={stagesEvalues.length ? `Appréciation globale moyenne : ${moyenneTuteurs.toFixed(1)}/5` : "Aucune pour l'instant"} />
        <Indicateur label="Évaluations en attente" icon={Clock} tone={enAttente.length ? "amber" : "emerald"} value={enAttente.length} hint="Stages terminés sans évaluation du tuteur" href="/equipe/tuteurs" />
        <Indicateur label="Soutenances notées" icon={Mic} tone="indigo" value={`${notees.length} / ${s.soutenances.length}`} hint={notees.length ? `Moyenne : ${moyenneSout.toFixed(1)} / ${NOTE_MAX_SOUTENANCE}` : "Aucune grille saisie"} href="/equipe/soutenances" />
        <Indicateur label="Étudiants DCG 3" icon={Award} tone="slate" value={s.etudiants.filter((e) => e.promo === "DCG3").length} hint={`${s.soutenances.filter((x) => promoEtu(x.etudiantId) === "DCG3").length} soutenance(s) planifiée(s)`} />
      </div>

      <div className="mt-6">
        <Tabs active={onglet} onChange={setOnglet} tabs={[{ id: "tuteurs", label: "Fin de stage (tuteurs)", icon: ClipboardCheck }, { id: "soutenances", label: "Soutenances blanches", icon: Mic }]} />
        {onglet === "tuteurs" ? (
          <Card padded={false} title={vue === "ue13" ? "Compétences UE 13 observées par le tuteur" : "Appréciation générale du tuteur (sur 5)"}
            subtitle={vue === "ue13" ? "Oral : s'exprimer à l'oral · Écrit : rédiger un écrit professionnel · Information : rechercher une information fiable · Coopération : s'intégrer et coopérer · Confidentialité : respecter la confidentialité. « — » : évaluation antérieure aux compétences UE 13" : undefined}
            actions={<Tabs active={vue} onChange={setVue} tabs={[{ id: "ue13", label: "Compétences UE 13" }, { id: "generale", label: "Appréciation générale" }]} />}>
            <TableDonnees lignes={stagesEvalues} colonnes={colsTuteurs} cle={(st) => st.id} libelleLigne="évaluation" onLigne={(st) => setDossier(st.etudiantId)}
              recherche={(st) => `${nomEtu(st.etudiantId)} ${st.entreprise}`} placeholder="Étudiant, organisation…" triInitial={{ id: "date", sens: "desc" }}
              vide="Aucune évaluation de fin de stage" videTexte="Le tuteur la remplit depuis son espace, à la fin du stage."
              actions={(st) => <Button size="sm" variant="ghost" icon={ArrowRight} onClick={() => setDossier(st.etudiantId)}>Dossier</Button>} />
          </Card>
        ) : (
          <Card padded={false}>
            <TableDonnees lignes={s.soutenances} colonnes={colsSout} cle={(x) => x.id} libelleLigne="soutenance" onLigne={(x) => setDossier(x.etudiantId)}
              recherche={(x) => `${nomEtu(x.etudiantId)} ${nomEns(x.juryUE13Id)} ${nomEns(x.juryTechniqueId)}`} placeholder="Étudiant, membre du jury…" triInitial={{ id: "date", sens: "asc" }}
              vide="Aucune soutenance planifiée" videTexte="Planifiez les soutenances blanches dans la page Soutenances."
              actions={(x) => <Button size="sm" variant="ghost" icon={ArrowRight} onClick={() => setDossier(x.etudiantId)}>Dossier</Button>} />
          </Card>
        )}
        <div className="mt-4"><Callout>Les évaluations restent modifiables uniquement à leur source (espace tuteur, grille de soutenance) : cette page ne change aucune donnée.</Callout></div>
      </div>

      <DossierEtudiantModal s={s} etudiantId={dossier} onClose={() => setDossier(null)} />
    </div>
  );
}
