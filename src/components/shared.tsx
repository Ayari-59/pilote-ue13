"use client";
import { LienDocument } from "./Depot";
import { FicheOrganisationView } from "./FicheOrganisation";
import { FicheProblematiqueView } from "./FicheProblematique";
import { TableauUE13 } from "./CompetencesUE13";
import { avancementFicheProblematique } from "@/lib/ficheProblematique";
import { avancementFicheOrganisation, organisationsDesStages } from "@/lib/ficheOrganisation";
import { useState, type ReactNode } from "react";
import {
  CheckCircle2, RotateCcw, Award, Building2, Lightbulb, MessagesSquare, CalendarDays, FileCheck2, PenLine, ShieldCheck, Printer,
  MessageSquareText, Target, Mail, AlertTriangle, UserRound, FolderOpen, Briefcase, History, Compass,
} from "lucide-react";
import type { AppState, Etudiant, FicheObservation, StatutValidation, Stage } from "@/lib/types";
import {
  REGLES, RUBRIQUES_FICHE, BLOCS_FICHE, contenuFiche, ficheAncienFormat, anciennesRubriques, semainesValidees, semainesEnAttente, stagesDe, formatDate, promoLabel, pagination, conformiteSIEC,
  problematiqueRetenue, libelleVersion, libelleUE, COMPETENCES_UE13, libelleNiveauUE13, regardTuteurUE13, LIBELLE_AUTO_POSITIONNEMENT, calculerAlertes, echeances, parametresDe, ficheRequise, libelleStage, stageTermine, ORDRE_SIGNATURE, LIBELLE_SIGNATAIRE, etatEcheancePour, echeancesAlternant, type EcheanceCalendrier, nbCandidatures,
} from "@/lib/rules";
import { EnTeteFiche, Historique, Info, SectionFiche, type EvenementHistorique } from "./donnees";
import type { GuideId } from "@/lib/types";
import { BadgeConvention } from "./Convention";
import { BadgeLieu, VerificationAttestation } from "./Attestation";
import { Badge, Button, Callout, Modal, ProgressBar, StatutBadge, Textarea, cx, Stars } from "./ui";
import { BadgeAlternant, ProfilEleve } from "./Alternance";
import { FaitEtValideSection } from "./FaitEtValide";

export function imprimerModale() {
  document.body.classList.add("printing-modal");
  const done = () => { document.body.classList.remove("printing-modal"); window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  window.print();
}

/** Jauge réglementaire X / 8 semaines */
export function JaugeSemaines({ s, e, compact }: { s: AppState; e: Etudiant; compact?: boolean }) {
  const sem = semainesValidees(s, e);
  const attente = semainesEnAttente(s, e);
  const ok = sem >= REGLES.semainesMinimum;
  if (compact) {
    return (
      <div className="min-w-[110px]">
        <div className="mb-0.5 flex justify-between text-xs"><span className={cx("font-semibold", ok ? "text-emerald-700" : "text-slate-700")}>{sem} / {REGLES.semainesMinimum} sem.</span></div>
        <ProgressBar value={sem} max={REGLES.semainesMinimum} size="sm" />
      </div>
    );
  }
  return (
    <div>
      <div className="flex items-end justify-between">
        <p className="text-3xl font-semibold text-slate-900">{sem}<span className="text-lg font-normal text-slate-500"> / {REGLES.semainesMinimum} semaines justifiées</span></p>
        {ok ? <Badge tone="emerald" icon={CheckCircle2}>Quota atteint</Badge> : <Badge tone="amber">{REGLES.semainesMinimum - sem} sem. restantes</Badge>}
      </div>
      <div className="mt-3"><ProgressBar value={sem} max={REGLES.semainesMinimum} /></div>
      {attente > 0 && <p className="mt-2 text-xs text-amber-800">+ {attente} sem. effectuées, en attente de l&apos;attestation vérifiée par l&apos;équipe.</p>}
      {e.statutInscription === "Dispensé BTS CG" && <p className="mt-2 text-xs text-violet-700">Dont {REGLES.equivalenceBTSCG} semaines par équivalence BTS CG (hypothèse de paramétrage).</p>}
    </div>
  );
}

/** Contrôle de validation en un clic avec commentaire */
export function ValidationControl({ statut, commentaire, onValidate, disabled, onFaitEtValide, faitEtValide }: { statut: StatutValidation; commentaire?: string; onValidate: (s: StatutValidation, c?: string) => void; disabled?: boolean;
  /** reprise en cours d'année : valider sans dépôt ce qui a été fait avant SupStage */ onFaitEtValide?: () => void; faitEtValide?: { le: string; par: string } }) {
  const [com, setCom] = useState(commentaire ?? "");
  const [edit, setEdit] = useState(false);
  return (
    <div className="space-y-2">
      {/* L'état (badge) est séparé des actions : seules les actions utiles dans cet état sont proposées */}
      <div className="flex flex-wrap items-center gap-2">
        <StatutBadge statut={statut} />
        <span className="mx-0.5 hidden h-4 w-px bg-slate-200 sm:block" aria-hidden />
        {statut === "Non déposé" ? <><span className="text-xs text-slate-500">En attente du dépôt de l&apos;étudiant</span>
            {onFaitEtValide && <Button size="sm" variant="secondary" icon={CheckCircle2} disabled={disabled} onClick={onFaitEtValide} title="Déjà fait et validé avant SupStage ou sur papier">Fait et validé</Button>}</>
          : statut === "Validé" ? <Button size="sm" variant="ghost" icon={RotateCcw} disabled={disabled} onClick={() => onValidate("Déposé", com || undefined)}>Annuler la validation</Button>
          : <>
              <Button size="sm" variant={statut === "À revoir" ? "secondary" : "primary"} icon={CheckCircle2} disabled={disabled} onClick={() => onValidate("Validé", com || undefined)}>{statut === "À revoir" ? "Valider quand même" : "Valider"}</Button>
              {statut === "Déposé" && <Button size="sm" variant="secondary" icon={RotateCcw} disabled={disabled} onClick={() => setEdit(true)}>Demander une correction</Button>}
            </>}
        <Button size="sm" variant="ghost" icon={MessageSquareText} onClick={() => setEdit((v) => !v)}>Commentaire</Button>
      </div>
      {edit && (
        <div className="space-y-1.5">
          <Textarea value={com} onChange={(e) => setCom(e.target.value)} placeholder="Commentaire pour l'étudiant…" rows={2} />
          <div className="flex gap-2">
            {statut !== "Non déposé" && statut !== "À revoir" && <Button size="sm" variant="warning" onClick={() => { onValidate("À revoir", com || undefined); setEdit(false); }}>Envoyer la demande de correction</Button>}
            <Button size="sm" variant="secondary" onClick={() => { onValidate(statut, com || undefined); setEdit(false); }}>Enregistrer le commentaire</Button>
          </div>
        </div>
      )}
      {faitEtValide && statut === "Validé" && <p className="text-xs text-emerald-700">Fait et validé le {formatDate(faitEtValide.le)} par {faitEtValide.par}, hors SupStage.</p>}
      {!edit && commentaire && <p className="rounded-md bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600"><span className="font-medium">Commentaire :</span> {commentaire}</p>}
    </div>
  );
}

/** Lettre QQOQCCP ou numéro d'une rubrique de la fiche d'observation */
export function LettreRubrique({ lettre }: { lettre: string }) {
  return <span aria-hidden className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-teal-50 px-1 text-xs font-bold text-teal-800">{lettre}</span>;
}

/** Titre d'un bloc de la fiche d'observation (A Décrire, B Analyser) */
export function BlocFiche({ lettre, titre }: { lettre: string; titre: string }) {
  return (
    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-indigo-700">
      <span className="rounded-md bg-indigo-700 px-1.5 py-0.5 text-xs text-white">{lettre}</span>{titre}
    </p>
  );
}

/** Affichage de la fiche d'observation en 3 temps (Décrire, Analyser, Préconiser) ; une fiche d'une version précédente est rendue telle quelle */
export function FicheObservationView({ fiche }: { fiche: FicheObservation }) {
  const c = contenuFiche(fiche);
  const ancienFormat = ficheAncienFormat(fiche);
  const anciennes = anciennesRubriques(fiche);
  const qqoqccp = RUBRIQUES_FICHE.some((r) => r.bloc === "decrire" && c[r.key].trim());
  const rubrique = (r: (typeof RUBRIQUES_FICHE)[number]) => (
    <div key={r.key} className={cx("rounded-lg border border-slate-200 p-3", r.bloc === "decrire" && r.key !== "pourquoi" ? "" : "sm:col-span-2")}>
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-800"><LettreRubrique lettre={r.lettre} />{r.titre}</p>
      <p className={cx("mt-1 whitespace-pre-line text-sm", c[r.key] ? "text-slate-700" : "italic text-slate-500")}>{c[r.key] || "Non renseigné"}</p>
    </div>
  );
  const blocs = BLOCS_FICHE.filter((b) => !ancienFormat || (b.key === "decrire" && qqoqccp));
  return (
    <div className="space-y-3">
      {fiche.intitule?.trim() && (
        <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 px-3 py-2.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Intitulé de la situation</p>
          <p className="mt-0.5 text-base font-semibold text-slate-900">{fiche.intitule}</p>
        </div>
      )}
      {blocs.map((b) => (
        <div key={b.key} className="space-y-2">
          <BlocFiche lettre={b.lettre} titre={b.titre} />
          <div className="grid gap-2 sm:grid-cols-2">{RUBRIQUES_FICHE.filter((r) => r.bloc === b.key).map(rubrique)}</div>
        </div>
      ))}
      {ancienFormat && (
        <div className="space-y-2">
          <BlocFiche lettre={qqoqccp ? "B" : "A"} titre="Fiche rédigée dans une version précédente" />
          {anciennes.map((r) => (
            <div key={r.key} className="rounded-lg border border-slate-200 p-3">
              <p className="text-sm font-semibold text-slate-800">{r.titre}</p>
              <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{r.texte}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function StageResume({ s, st, equipe = false }: { s: AppState; st: Stage; equipe?: boolean }) {
  const tuteur = s.tuteurs.find((t) => t.id === st.tuteurId);
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge tone="indigo">{st.contrat ? `${st.contrat.type} · ${promoLabel(st.niveau)}` : `Stage ${promoLabel(st.niveau)}`}</Badge>
          <span className="text-sm font-semibold text-slate-800">{st.entreprise}</span>
          <span className="text-xs text-slate-500">{st.ville}</span>
        </div>
        <span className="text-xs text-slate-500"><CalendarDays className="mr-1 inline h-3.5 w-3.5" />{formatDate(st.dateDebut)} → {formatDate(st.dateFin)} · {st.semaines} sem.{st.contrat ? " en entreprise" : ""}</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        <span>{st.contrat ? "Contrat" : "Convention"} : <BadgeConvention st={st} /></span>
        <span>Fiche signalétique : <StatutBadge statut={st.ficheSignaletique} /></span>
        {!equipe && <span>Attestation : <StatutBadge statut={st.attestation.statut} /></span>}
        <span><BadgeLieu st={st} /></span>
        <span>Mi-parcours : {st.pointMiParcours.fait ? <Badge tone="emerald">Fait</Badge> : <Badge>À planifier</Badge>}</span>
        {st.visite?.enseignantId && st.visite.statut !== "Annulée" && <span>Visite : {st.visite.statut === "Effectuée" ? <Badge tone="emerald">Effectuée</Badge> : st.visite.date ? <Badge tone="sky">{formatDate(st.visite.date)}</Badge> : <Badge>À fixer</Badge>}</span>}
        <span>Visa confidentialité : {st.visaConfidentialite ? <Badge tone="emerald" icon={ShieldCheck}>Donné</Badge> : <Badge>Non</Badge>}</span>
      </div>
      {equipe && <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600"><span>Attestation :</span><VerificationAttestation s={s} st={st} compact /></div>}
      {tuteur && <p className="mt-2 text-xs text-slate-500"><Building2 className="mr-1 inline h-3.5 w-3.5" />Tuteur : {tuteur.prenom} {tuteur.nom}, {tuteur.fonction}</p>}
      {st.attestation.statut !== "Manquante" && <p className="mt-1 text-xs text-emerald-700"><PenLine className="mr-1 inline h-3.5 w-3.5" />Attestation : {st.attestation.signataire} — {formatDate(st.attestation.dateSignature)}</p>}
      {st.evaluation && (
        <div className="mt-2 rounded-md bg-indigo-50/60 p-2 text-xs text-slate-700">
          <p className="font-semibold text-indigo-800"><Award className="mr-1 inline h-3.5 w-3.5" />Évaluation tuteur ({formatDate(st.evaluation.date)})</p>
          {st.evaluation.faitEtValide ? <p className="mt-1">Fait et validé hors SupStage (évaluation remise par le tuteur), enregistré par {st.evaluation.faitEtValide.par} le {formatDate(st.evaluation.faitEtValide.le)}.</p> : <p className="mt-1">Technique {st.evaluation.competencesTechniques}/5 · Posture/com. {st.evaluation.postureCommunication}/5 · Autonomie {st.evaluation.autonomie}/5 · Globale {st.evaluation.appreciationGlobale}/5</p>}
          {st.evaluation.ue13 && <p className="mt-1">UE 13 : {COMPETENCES_UE13.map((c) => `${c.libelle} ${libelleNiveauUE13(st.evaluation!.ue13![c.key]).toLowerCase()}`).join(" · ")}</p>}
          {st.evaluation.commentaire && <p className="mt-1 italic">« {st.evaluation.commentaire} »</p>}
        </div>
      )}
    </div>
  );
}

/** Dossier pluriannuel complet d'un étudiant : en-tête, informations, documents, stages, rapport, historique */
export function DossierEtudiantModal({ s, etudiantId, onClose }: { s: AppState; etudiantId: string | null; onClose: () => void }) {
  const e = s.etudiants.find((x) => x.id === etudiantId);
  if (!e) return null;
  const stages = stagesDe(s, e.id);
  const pag = pagination(e);
  const conf = conformiteSIEC(s, e);
  const tp = s.enseignants.find((t) => t.id === e.tuteurPedagogiqueId);
  const pb = problematiqueRetenue(e);
  const alertes = calculerAlertes(s).filter((a) => a.etudiantId === e.id);
  const nbCand = nbCandidatures(s, e);

  // Documents rattachés à l'étudiant (dépôts réels uniquement)
  const documents: { libelle: string; statut?: string; date?: string; doc?: { fichier?: string; chemin?: string; lien?: string } }[] = [
    { libelle: "Curriculum vitae", statut: e.cv.statut, date: e.cv.dateDepot, doc: e.cv },
    { libelle: "Lettre de motivation", statut: e.lm.statut, date: e.lm.dateDepot, doc: e.lm },
    ...(ficheRequise(e) ? [{ libelle: "Fiche d'observation Com. Pro", statut: e.ficheObservation.statut, date: e.ficheObservation.dateDepot }] : []),
    ...e.rapport.versions.map((v) => ({ libelle: `Rapport — version ${libelleVersion(v.label, v.annee)}${v.annee ? ` (${promoLabel(v.annee)})` : ""}`, statut: "Déposé", date: v.date, doc: v })),
    ...stages.filter((st) => st.attestation.fichier).map((st) => ({ libelle: `Attestation — ${st.entreprise}`, statut: st.attestation.statut, date: st.attestation.dateSignature, doc: { fichier: st.attestation.fichier } })),
  ];

  // Historique : uniquement des dates déjà enregistrées dans le dossier
  const evts: EvenementHistorique[] = [];
  const ajoute = (date: string | undefined, texte: ReactNode, ton?: EvenementHistorique["ton"]) => { if (date) evts.push({ date, texte, ton }); };
  ajoute(e.cv.dateDepot, "CV déposé"); ajoute(e.cv.valideLe, "CV validé par l'équipe", "succes");
  ajoute(e.lm.dateDepot, "Lettre de motivation déposée"); ajoute(e.lm.valideLe, "Lettre de motivation validée", "succes");
  ajoute(e.ficheObservation.dateDepot, "Fiche d'observation déposée"); ajoute(e.ficheObservation.valideLe, "Fiche d'observation validée", "succes");
  for (const v of e.rapport.versions) ajoute(v.date, `Rapport : version ${libelleVersion(v.label, v.annee)} déposée`);
  for (const st of stages) {
    ajoute(st.dateDebut, `Début : ${libelleStage(st).toLowerCase()} chez ${st.entreprise}`);
    if (stageTermine(st)) ajoute(st.dateFin, `Fin du stage chez ${st.entreprise}`);
    for (const r of ORDRE_SIGNATURE) { const sg = st.conventionDoc?.signatures[r]; if (sg) ajoute(sg.date, `Convention ${st.conventionDoc!.reference} signée : ${LIBELLE_SIGNATAIRE[r].toLowerCase()}`, "succes"); }
    for (const j of st.journalConvention ?? []) ajoute(j.date, `${j.action} (${j.par})`);
    ajoute(st.attestation.dateSignature, `Attestation signée (${st.entreprise})`, "succes");
    if (st.pointMiParcours.fait) ajoute(st.pointMiParcours.date, `Point mi-parcours (${st.entreprise})`);
    if (st.visite?.statut === "Effectuée") ajoute(st.visite.compteRendu?.date ?? st.visite.date, `Visite de stage effectuée (${st.entreprise})`, st.visite.compteRendu?.alerte ? "alerte" : "succes");
    ajoute(st.evaluation?.date, `Évaluation du tuteur reçue (${st.entreprise})`);
  }
  for (const j of e.journal) ajoute(j.date, <>Journal de bord : {j.texte}</>);

  return (
    <Modal open onClose={onClose} size="xl" title="Dossier étudiant"
      footer={<><Button variant="secondary" icon={Printer} onClick={imprimerModale}>Imprimer</Button><Button onClick={onClose}>Fermer</Button></>}>
      <div className="space-y-6">
        <EnTeteFiche initiales={`${e.prenom[0]}${e.nom[0]}`} titre={`${e.prenom} ${e.nom}`}
          sousTitre={<a href={`mailto:${e.email}`} className="inline-flex items-center gap-1.5 hover:text-indigo-700"><Mail className="h-3.5 w-3.5" />{e.email}</a>}
          badges={<><Badge tone="indigo">{promoLabel(e.promo)}</Badge><StatutBadge statut={e.statutInscription} /><BadgeAlternant s={s} etudiantId={e.id} />
            {alertes.length ? <Badge tone={alertes.some((a) => a.gravite === "bloquant") ? "rose" : "amber"} icon={AlertTriangle}>{alertes.length} alerte{alertes.length > 1 ? "s" : ""}</Badge> : <Badge tone="emerald" icon={CheckCircle2}>Dossier à jour</Badge>}</>}
          actions={<a href={`mailto:${e.email}`}><Button size="sm" variant="secondary" icon={Mail}>Écrire</Button></a>} />

        {alertes.length > 0 && (
          <SectionFiche titre="Points à traiter" icone={AlertTriangle}>
            <div className="space-y-1.5">
              {alertes.map((a) => <Callout key={a.id} tone={a.gravite === "bloquant" ? "rose" : "amber"} icon={AlertTriangle}>{a.message.split(" : ").slice(1).join(" : ")}</Callout>)}
            </div>
          </SectionFiche>
        )}

        <FaitEtValideSection s={s} e={e} />

        <div className="grid gap-6 md:grid-cols-3">
          <div className="space-y-6 md:col-span-1">
            <SectionFiche titre="Informations principales" icone={UserRound}>
              <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 px-3">
                <Info libelle="Tuteur pédagogique">{tp ? `${tp.prenom} ${tp.nom}` : <span className="font-normal text-slate-500">Non attribué</span>}</Info>
                <Info libelle="Candidatures">{nbCand}</Info>
                <Info libelle="Stages et contrats">{stages.length}</Info>
              </dl>
              <div className="mt-3"><ProfilEleve key={e.id} s={s} etudiantId={e.id} /></div>
            </SectionFiche>
            <SectionFiche titre="Progression réglementaire" icone={CalendarDays}>
              <div className="rounded-lg border border-slate-200 p-3"><JaugeSemaines s={s} e={e} /></div>
            </SectionFiche>
            <SectionFiche titre="Documents" icone={FolderOpen}>
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {documents.map((d) => (
                  <li key={d.libelle} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate text-slate-800">{d.doc && (d.doc.chemin || d.doc.lien) ? <LienDocument doc={{ ...d.doc, fichier: d.libelle }} /> : d.libelle}</span>
                      {d.date && <span className="block text-xs text-slate-500">{formatDate(d.date)}</span>}
                    </span>
                    {d.statut && <StatutBadge statut={d.statut} />}
                  </li>
                ))}
              </ul>
            </SectionFiche>
          </div>

          <div className="space-y-6 md:col-span-2">
            <SectionFiche titre={`Stages et contrats (${stages.length})`} icone={Briefcase}>
              <div className="space-y-2">{stages.length ? stages.map((st) => <StageResume key={st.id} s={s} st={st} equipe />) : <p className="text-sm text-slate-500">Aucun stage enregistré.</p>}</div>
            </SectionFiche>
            {e.promo !== "DCG1" && (
              <SectionFiche titre="Rapport de stage" icone={FileCheck2}>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { l: "Partie 1", v: pag.p1, max: `≤ ${REGLES.pagesMaxP1}`, ok: pag.okP1, st: e.rapport.partie1.statut },
                    { l: "Partie 2", v: pag.p2, max: `≤ ${REGLES.pagesMaxP2}`, ok: pag.okP2, st: e.rapport.partie2.statut },
                    { l: "Partie 3", v: pag.p3, max: `${REGLES.pagesMinP3}–${REGLES.pagesMaxP3}`, ok: pag.okP3 && (pag.p3 === 0 || pag.p3Plancher), st: e.rapport.partie3.statut },
                    { l: "Total", v: pag.total, max: `≤ ${REGLES.pagesMaxTotal}`, ok: pag.okTotal, st: "" },
                  ].map((x) => (
                    <div key={x.l} className={cx("rounded-lg border p-2.5", x.ok ? "border-slate-200" : "border-rose-300 bg-rose-50")}>
                      <p className="text-xs text-slate-500">{x.l} <span className="text-slate-500">({x.max} p.)</span></p>
                      <p className={cx("font-display text-lg font-bold", x.ok ? "text-slate-900" : "text-rose-700")}>{x.v} p.</p>
                      {x.st && <StatutBadge statut={x.st} />}
                    </div>
                  ))}
                </div>
                {pb && <p className="mt-3 text-sm text-slate-700"><Target className="mr-1 inline h-4 w-4 text-indigo-600" /><span className="font-medium">Problématique :</span> {pb.intitule} <Badge tone="indigo">{pb.ue} · {libelleUE(pb.ue)}</Badge></p>}
              </SectionFiche>
            )}
            {(e.autoPositionnement && Object.keys(e.autoPositionnement).length > 0) && (
              <SectionFiche titre="Compétences UE 13 : auto-positionnement et regard du tuteur" icone={Compass}>
                {(["DCG1", "DCG2", "DCG3"] as const).filter((p) => e.autoPositionnement?.[p]).map((p) => (
                  <div key={p} className="mb-3">
                    <p className="mb-1 text-xs font-semibold text-slate-600">{LIBELLE_AUTO_POSITIONNEMENT[p]} · {formatDate(e.autoPositionnement![p]!.date)}{e.autoPositionnement![p]!.commentaire ? ` · « ${e.autoPositionnement![p]!.commentaire} »` : ""}</p>
                    <TableauUE13 eleve={e.autoPositionnement![p]!.niveaux} tuteur={regardTuteurUE13(s, e.id, p === "DCG3" ? undefined : p)?.evaluation?.ue13} />
                  </div>
                ))}
              </SectionFiche>
            )}
            {e.ficheOrganisation && !avancementFicheOrganisation(e.ficheOrganisation).vide && (
              <SectionFiche titre="Mon organisation et mes missions (préparation de la Partie 1)" icone={Building2}>
                <FicheOrganisationView fiche={e.ficheOrganisation} noms={organisationsDesStages(stages)} />
              </SectionFiche>
            )}
            {ficheRequise(e) && e.ficheObservation.statut !== "Non déposé" && (
              <SectionFiche titre="Fiche d'observation Com. Pro (préparation de la Partie 2)" icone={MessagesSquare} action={<StatutBadge statut={e.ficheObservation.statut} />}>
                <FicheObservationView fiche={e.ficheObservation} />
              </SectionFiche>
            )}
            {e.ficheProblematique && !avancementFicheProblematique(e.ficheProblematique).vide && (
              <SectionFiche titre="Thème, problématique et plan (préparation de la Partie 3)" icone={Lightbulb}>
                <FicheProblematiqueView fiche={e.ficheProblematique} />
              </SectionFiche>
            )}
            {e.promo === "DCG3" && (
              <SectionFiche titre={`Conformité pré-SIEC / Cyclades — ${conf.score}/${conf.points.length}`} icone={ShieldCheck}>
                <ul className="grid gap-1 sm:grid-cols-2">
                  {conf.points.map((p) => <li key={p.id} className="flex items-start gap-1.5 text-xs">{p.ok ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> : <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />}<span className={p.ok ? "text-slate-700" : "text-rose-700"}>{p.libelle}</span></li>)}
                </ul>
              </SectionFiche>
            )}
            <SectionFiche titre="Historique" icone={History}><Historique evenements={evts} max={6} /></SectionFiche>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function EvaluationEtoiles({ label, value, onChange, readOnly }: { label: string; value: number; onChange?: (n: number) => void; readOnly?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-2.5 last:border-0">
      <span className="text-sm text-slate-700">{label}</span>
      <Stars value={value} onChange={onChange} readOnly={readOnly} />
    </div>
  );
}

/** Bandeau des prochaines échéances (tableau de bord, portails étudiant et tuteur) */
export function ProchainesEcheances({ s, guides, max = 4, etudiant, extras = [], exclure = [] }: { s: AppState; guides?: GuideId[]; max?: number; etudiant?: Etudiant; extras?: EcheanceCalendrier[]; exclure?: string[] }) {
  const rappel = parametresDe(s).delaiRappelEcheance;
  const avenir = [...echeances(s, guides).filter((e) => !exclure.includes(e.id)), ...(etudiant ? echeancesAlternant(s, etudiant) : []), ...extras]
    .filter((e) => e.date && e.jours >= 0).sort((a, b) => a.date.localeCompare(b.date));
  // Portail étudiant : une échéance déjà remplie (ou qui ne le concerne pas) ne s'affiche plus comme « à venir »
  const etat = (id: string) => (etudiant && !id.startsWith("alt-") && !extras.some((x) => x.id === id) ? etatEcheancePour(s, etudiant, id) : "à faire");
  const prochaines = avenir.filter((e) => etat(e.id) === "à faire").slice(0, max);
  const faites = avenir.filter((e) => etat(e.id) === "fait").length;
  if (!prochaines.length && !faites) return null;
  const lib: Record<GuideId, string> = { DCG1: "DCG 1", DCG2: "DCG 2", DCG3: "DCG 3", TUTEUR: "Tuteurs" };
  const dt = (d?: string) => new Date(d && d.length === 10 ? d + "T12:00:00" : d ?? "");
  const jour = (d?: string) => dt(d).toLocaleDateString("fr-FR", { day: "2-digit" });
  const mois = (d?: string) => dt(d).toLocaleDateString("fr-FR", { month: "short" }).replace(".", "");
  return (
    <section className="mb-6 rounded-2xl border border-slate-200/70 bg-white shadow-carte">
      <header className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
        <p className="flex items-center gap-2.5 text-[0.95rem] font-bold tracking-[-0.005em] text-slate-900">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-sky-600 text-white"><CalendarDays className="h-[15px] w-[15px]" /></span>
          Prochaines échéances
        </p>
        <span className="text-xs text-slate-500">{faites ? <span className="mr-2 font-medium text-emerald-700">{faites} déjà faite{faites > 1 ? "s" : ""} ·</span> : null}Rappel {rappel} j avant</span>
      </header>
      {!prochaines.length && <p className="px-4 py-3.5 text-sm text-slate-600 sm:px-5">Tout ce qui était prévu est fait : aucune échéance en attente de votre part.</p>}
      <ul className="grid divide-y divide-slate-100 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        {prochaines.map((e) => {
          const proche = e.jours <= rappel;
          return (
            <li key={`${e.guideId}-${e.id}`} className="flex gap-3 px-4 py-3.5 sm:px-5">
              <div className={cx("flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-lg ring-1 ring-inset", proche ? "bg-amber-50 text-amber-800 ring-amber-200" : "bg-slate-50 text-slate-700 ring-slate-200")}>
                <span className="font-display text-base font-bold leading-none">{jour(e.date)}</span>
                <span className="mt-0.5 text-xs font-semibold uppercase tracking-wide">{mois(e.date)}</span>
              </div>
              <div className="min-w-0 text-xs">
                <p className={cx("font-semibold", proche ? "text-amber-700" : "text-slate-500")}>
                  {e.id === "alt-contrat" ? "Dès que possible" : e.jours === 0 ? "Aujourd'hui" : `Dans ${e.jours} jour${e.jours > 1 ? "s" : ""}`}
                  {!guides || guides.length > 1 ? <span className="font-medium text-slate-500"> · {lib[e.guideId]}</span> : null}
                </p>
                <p className="mt-0.5 leading-snug text-slate-800">{e.libelle}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}


/** Visite de l'établissement annoncée à l'élève et au tuteur entreprise (sans le compte rendu, réservé à l'équipe) */
export function VisitePrevue({ s, st }: { s: AppState; st: Stage }) {
  const v = st.visite;
  if (!v?.enseignantId || v.statut === "Annulée") return null;
  const t = s.enseignants.find((x) => x.id === v.enseignantId);
  return (
    <p className="text-sm text-slate-700">
      <b>Visite de l&apos;établissement :</b> {v.statut === "Effectuée" ? "effectuée" : v.date ? `le ${formatDate(v.date)}${v.heure ? ` à ${v.heure}` : ""}` : "date à fixer"} · {v.mode}{t ? ` · ${t.prenom} ${t.nom}` : ""}
    </p>
  );
}
