"use client";
// Reprise en cours d'année : l'équipe marque « Fait et validé » ce qui a été fait avant SupStage (ou sur papier)
// pour les 5 étapes qui, sinon, attendent l'élève ou le tuteur.
import { useState, type ReactNode } from "react";
import { CheckCircle2, RotateCcw, ClipboardCheck } from "lucide-react";
import { actions } from "@/lib/store";
import { REGLES, today, stageTermine, estAlternant, ficheRequise, formatDate, libelleStage, nbCandidatures, partie3Avancee, stagesDe, versionsAnnee } from "@/lib/rules";
import type { AppState, Etudiant, FaitEtValide, VersionRapport } from "@/lib/types";
import { Button, Input, toast } from "./ui";
import { SectionFiche } from "./donnees";

const PAR = "l'équipe pédagogique";

function Ligne({ libelle, detail, fait, onFait, onAnnuler, controle }: { libelle: ReactNode; detail?: ReactNode; fait?: FaitEtValide; onFait?: () => void; onAnnuler?: () => void; controle?: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2.5">
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-medium text-slate-800">{libelle}</p>
        {fait ? <p className="text-xs text-emerald-700">Fait et validé le {formatDate(fait.le)} par {fait.par}, hors SupStage.</p>
          : detail ? <p className="text-xs text-slate-500">{detail}</p> : null}
      </div>
      {fait
        ? onAnnuler && <Button size="sm" variant="ghost" icon={RotateCcw} onClick={onAnnuler}>Annuler</Button>
        : <div className="flex flex-wrap items-center gap-2">{controle}{onFait && <Button size="sm" variant="secondary" icon={CheckCircle2} onClick={onFait}>Fait et validé</Button>}</div>}
    </li>
  );
}

/** Bloc du dossier de l'élève (équipe) : n'affiche que les étapes encore ouvertes ou déjà marquées « Fait et validé » */
export function FaitEtValideSection({ s, e }: { s: AppState; e: Etudiant }) {
  const [nombre, setNombre] = useState(Math.max(1, REGLES.candidaturesMinDCG1 - nbCandidatures(s, e)));
  const lignes: ReactNode[] = [];
  const ok = (m: string) => toast(`${m} : fait et validé`);

  // 1. Fiche d'observation rendue sur papier
  if (ficheRequise(e) && e.promo !== "DCG1" && (e.ficheObservation.faitEtValide || e.ficheObservation.statut !== "Validé"))
    lignes.push(<Ligne key="fiche" libelle="Fiche d'observation Com. Pro" detail="Rendue sur papier ou avant SupStage" fait={e.ficheObservation.faitEtValide}
      onFait={() => { actions.faitEtValide({ type: "fiche", etudiantId: e.id }, PAR); ok("Fiche d'observation"); }}
      onAnnuler={() => actions.faitEtValide({ type: "fiche", etudiantId: e.id }, PAR, false)} />);

  // 2. Candidatures de DCG 1
  if (e.promo === "DCG1" && !estAlternant(s, e.id) && (e.candidaturesFaitEtValide || nbCandidatures(s, e) < REGLES.candidaturesMinDCG1))
    lignes.push(<Ligne key="cand" libelle={e.candidaturesFaitEtValide ? `Candidatures : ${e.candidaturesFaitEtValide.nombre} ajoutée(s) au compteur` : `Candidatures (${nbCandidatures(s, e)} sur ${REGLES.candidaturesMinDCG1})`}
      detail="Envoyées avant SupStage : elles comptent pour l'objectif" fait={e.candidaturesFaitEtValide}
      controle={<label className="flex items-center gap-1.5 text-xs text-slate-600">Nombre <Input type="number" min={1} className="w-20" value={nombre} onChange={(ev) => setNombre(Math.max(1, Math.round(Number(ev.target.value) || 1)))} /></label>}
      onFait={() => { actions.faitEtValide({ type: "candidatures", etudiantId: e.id, nombre }, PAR); ok(`${nombre} candidature(s)`); }}
      onAnnuler={() => actions.faitEtValide({ type: "candidatures", etudiantId: e.id, nombre: 0 }, PAR, false)} />);

  if (e.promo !== "DCG1") {
    const fp = e.ficheProblematique;
    // 3. Plan de la Partie 3
    if (fp?.planFaitEtValide || (fp?.statutPlan !== "Validé" && !partie3Avancee(e)))
      lignes.push(<Ligne key="plan" libelle="Plan de la Partie 3" detail="Validé avant SupStage ou sur papier" fait={fp?.planFaitEtValide}
        onFait={() => { actions.faitEtValide({ type: "plan", etudiantId: e.id }, PAR); ok("Plan de la Partie 3"); }}
        onAnnuler={() => actions.faitEtValide({ type: "plan", etudiantId: e.id }, PAR, false)} />);
    // 4a. Accord du tuteur sur le sujet
    const accordHors = fp?.accordTuteurPar?.includes("hors SupStage");
    if (!fp?.accordTuteur || accordHors)
      lignes.push(<Ligne key="accord" libelle="Accord du tuteur entreprise sur le sujet" detail="Donné par écrit ou oralement, hors SupStage"
        fait={accordHors && fp?.accordTuteurLe ? { le: fp.accordTuteurLe.slice(0, 10), par: PAR } : undefined}
        onFait={() => { actions.faitEtValide({ type: "accord", etudiantId: e.id }, PAR); ok("Accord sur le sujet"); }}
        onAnnuler={() => actions.faitEtValide({ type: "accord", etudiantId: e.id }, PAR, false)} />);
    // 5. Versions du rapport de l'année remises hors SupStage
    const labels: VersionRapport["label"][] = e.promo === "DCG2" ? ["V1", "V2"] : ["V1", "V2", "Définitive"];
    const annee = versionsAnnee(e);
    for (const l of labels) {
      const v = annee.find((x) => x.label === l);
      if (v && !v.faitEtValide) continue;
      const nom = e.promo === "DCG2" ? (l === "V1" ? "V1 · Partie 1" : "V2 · Partie 2") : l === "Définitive" ? "Version définitive" : l;
      lignes.push(<Ligne key={`v-${l}`} libelle={`Rapport : ${nom}`} detail="Remise avant SupStage ou sur papier" fait={v?.faitEtValide}
        onFait={() => { actions.faitEtValide({ type: "version", etudiantId: e.id, label: l }, PAR); ok(`Rapport ${nom}`); }}
        onAnnuler={() => actions.faitEtValide({ type: "version", etudiantId: e.id, label: l }, PAR, false)} />);
    }
  }

  // 4b. Évaluation et visa du tuteur, par stage
  for (const st of stagesDe(s, e.id)) {
    const nom = `${libelleStage(st)} · ${st.entreprise}`;
    // seulement pour un stage commencé : avant, il n'y a rien à reprendre
    if (st.dateDebut > today()) continue;
    if (st.evaluation?.faitEtValide || (!st.evaluation && stageTermine(st)))
      lignes.push(<Ligne key={`ev-${st.id}`} libelle={`Évaluation du tuteur (${nom})`} detail="Remise sur papier ou avant SupStage" fait={st.evaluation?.faitEtValide}
        onFait={() => { actions.faitEtValide({ type: "evaluation", stageId: st.id }, PAR); ok("Évaluation du tuteur"); }}
        onAnnuler={() => actions.faitEtValide({ type: "evaluation", stageId: st.id }, PAR, false)} />);
    if (!st.contrat && (st.visaFaitEtValide || !st.visaConfidentialite))
      lignes.push(<Ligne key={`visa-${st.id}`} libelle={`Visa de confidentialité (${nom})`} detail="Donné par le tuteur hors SupStage" fait={st.visaFaitEtValide}
        onFait={() => { actions.faitEtValide({ type: "visa", stageId: st.id }, PAR); ok("Visa de confidentialité"); }}
        onAnnuler={() => actions.faitEtValide({ type: "visa", stageId: st.id }, PAR, false)} />);
  }

  if (!lignes.length) return null;
  const faits = [e.ficheObservation.faitEtValide, e.candidaturesFaitEtValide, e.ficheProblematique?.planFaitEtValide].filter(Boolean).length;
  return (
    <SectionFiche titre="Reprise en cours d'année" icone={ClipboardCheck}>
      <details className="group" open={faits > 0} data-testid="reprise-annee">
      <summary className="flex min-h-8 cursor-pointer list-none items-center gap-2 text-sm font-medium text-indigo-700 [&::-webkit-details-marker]:hidden">
        <span className="group-open:hidden">Marquer comme « Fait et validé » ce qui a été fait avant SupStage ({lignes.length} étape{lignes.length > 1 ? "s" : ""})</span>
        <span className="hidden group-open:inline">Replier</span>
      </summary>
      <p className="mb-2 mt-1 text-xs text-slate-500">Si l&apos;étape a déjà été faite avant SupStage ou sur papier, cliquez sur « Fait et validé » : elle compte comme faite partout (échéances, alertes, frise de l&apos;élève). Rien n&apos;est envoyé à l&apos;élève ni au tuteur.</p>
      <ul data-testid="fait-et-valide" className="divide-y divide-slate-100 rounded-lg border border-slate-200">{lignes}</ul>
      </details>
    </SectionFiche>
  );
}
