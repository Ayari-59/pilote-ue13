"use client";
import { useState } from "react";
import Link from "next/link";
import { Repeat, FileSignature, UserRound, Award, PenLine, ShieldCheck, BookOpen, CalendarDays, Mail, CheckCircle2, Building2, Target, Lock, FileCheck2, Download } from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import { libelleStage, formatDate, formatDateHeure, promoLabel, problematiqueRetenue, libelleUE, stagesDe, today, ouvertureFinStage, COMPETENCES_UE13, NIVEAUX_UE13, ue13Complet, joursAvant, type EcheanceCalendrier } from "@/lib/rules";
import type { Stage } from "@/lib/types";
import { MessageAccueil } from "@/components/MessageAccueil";
import { Badge, Button, Callout, Card, Checkbox, EmptyState, Field, PageHeader, StatutBadge, Textarea, toast, cx } from "@/components/ui";
import { EvaluationEtoiles, ProchainesEcheances, VisitePrevue } from "@/components/shared";
import { BadgeConvention, ConventionPanel } from "@/components/Convention";
import { EncartAlternance } from "@/components/Alternance";
import { Bandeau } from "@/components/donnees";
import { telechargerAttestationStage } from "@/components/Attestation";

export default function EspaceTuteur() {
  const s = useAppState();
  const t = s.tuteurs.find((x) => x.id === s.session.tuteurId);
  const stages = s.stages.filter((x) => x.tuteurId === t?.id).sort((a, b) => b.dateDebut.localeCompare(a.dateDebut));
  const [sel, setSel] = useState<string | null>(null);
  if (!t) return <EmptyState title="Tuteur introuvable" />;
  const stage = stages.find((x) => x.id === sel) ?? stages[0];

  return (
    <div>
      <Bandeau surtitre={`Espace tuteur · ${t.entreprise}`} titre={`Bonjour ${t.prenom} ${t.nom}`}
        actions={<Link href="/tuteur/livret"><Button variant="secondary" icon={BookOpen}>Livret d&apos;accueil tuteur</Button></Link>}
        chiffres={[
          { libelle: "Stagiaires suivis", valeur: new Set(stages.map((x) => x.etudiantId)).size },
          { libelle: "Stages et contrats", valeur: stages.length },
          { libelle: "Conventions à signer", valeur: stages.filter((x) => x.conventionDoc && !x.conventionDoc.signatures.tuteur && !x.conventionManuelle).length },
          { libelle: "Évaluations rendues", valeur: `${stages.filter((x) => x.evaluation).length} / ${stages.length}` },
        ]}>
        {t.fonction} · accès externe sécurisé, sans mot de passe.
      </Bandeau>
      <MessageAccueil public="tuteur" />

      {stages.length > 0 && <AFaire stages={stages} choisir={(id, ancre) => { setSel(id); setTimeout(() => document.getElementById(ancre)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); }} />}

      <ProchainesEcheances s={s} guides={["TUTEUR"]} exclure={["dt-2"]} extras={echeancesDesStages(s, stages)} />

      {stages.length === 0 ? <EmptyState title="Aucun stagiaire rattaché à votre compte" /> : (
        <>
          {stages.length > 1 && (
            <div className="mb-5 flex flex-wrap gap-2">
              {stages.map((st) => { const e = s.etudiants.find((x) => x.id === st.etudiantId); return (
                <button key={st.id} type="button" onClick={() => setSel(st.id)}
                  className={cx("rounded-lg px-3 py-2 text-left text-sm ring-1 ring-inset transition", st.id === stage.id ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50")}>
                  <span className="font-medium">{e?.prenom} {e?.nom}</span><span className={cx("block text-xs", st.id === stage.id ? "text-indigo-100" : "text-slate-500")}>{libelleStage(st)} · {formatDate(st.dateDebut)}</span>
                </button>
              ); })}
            </div>
          )}
          <StagiaireDetail key={stage.id} stage={stage} signataire={`${t.prenom} ${t.nom}, ${t.fonction}`} />
        </>
      )}
    </div>
  );
}

/** Échéances propres à chaque stage du tuteur (au lieu d'une date commune à toutes les promotions) */
function echeancesDesStages(s: ReturnType<typeof useAppState>, stages: Stage[]): EcheanceCalendrier[] {
  return stages.filter((st) => !st.contrat).flatMap((st) => {
    const e = s.etudiants.find((x) => x.id === st.etudiantId);
    const prenom = e?.prenom ?? "le stagiaire";
    const ouv = ouvertureFinStage(st);
    const l: EcheanceCalendrier[] = [];
    if (!st.evaluation) l.push({ guideId: "TUTEUR", id: `tut-eval-${st.id}`, libelle: `Évaluation de ${prenom} (${libelleStage(st)}) : ouverte jusqu'au ${formatDate(st.dateFin)}`, date: ouv.evaluation, jours: joursAvant(ouv.evaluation) });
    if (st.attestation.statut === "Manquante") l.push({ guideId: "TUTEUR", id: `tut-fin-${st.id}`, libelle: `Fin du stage de ${prenom} : confirmation en ligne et attestation signée`, date: ouv.confirmation, jours: joursAvant(ouv.confirmation) });
    return l;
  });
}

/** Question, UE, périmètre et données du sujet : ce sur quoi portent l'accord et le visa du tuteur (audit P4, U8) */
function SujetDetaille({ fp, compact }: { fp: NonNullable<import("@/lib/types").Etudiant["ficheProblematique"]>; compact?: boolean }) {
  const ligne = (t: string, v?: string) => <div className="contents"><dt className="text-slate-500">{t}</dt><dd className="text-slate-800">{v?.trim() ? v : <span className="italic text-slate-400">Non renseigné</span>}</dd></div>;
  return (
    <dl data-testid={compact ? "visa-sujet" : "sujet-tuteur"} className="grid gap-x-3 gap-y-1.5 text-sm sm:grid-cols-[130px_1fr]">
      {ligne("Question", fp.question)}
      {ligne("UE mobilisée", fp.uePrincipale ? `${fp.uePrincipale} · ${libelleUE(fp.uePrincipale)}` : undefined)}
      {ligne("Périmètre", fp.perimetre)}
      {ligne("Données utilisées", fp.donnees)}
    </dl>
  );
}

type Tache = { id: string; stageId: string; ancre: string; titre: string; detail: string; urgent: boolean; bouton: string; icone: typeof PenLine };

/** Ce que le tuteur doit faire maintenant, tous stagiaires confondus : affiché en tête de l'espace. */
function AFaire({ stages, choisir }: { stages: Stage[]; choisir: (stageId: string, ancre: string) => void }) {
  const s = useAppState();
  const t = today();
  const taches: Tache[] = stages.flatMap((st) => {
    const e = s.etudiants.find((x) => x.id === st.etudiantId);
    const nom = e ? `${e.prenom} ${e.nom}` : "le stagiaire";
    const l: Tache[] = [];
    if (!st.contrat && st.conventionDoc && !st.conventionDoc.signatures.tuteur && !st.conventionManuelle && st.conventionDoc.signatures.etudiant)
      l.push({ id: st.id + "-conv", stageId: st.id, ancre: "tache-convention", titre: `Signer la convention de ${nom}`, detail: `${libelleStage(st)} · début le ${formatDate(st.dateDebut)}`, urgent: true, bouton: "Signer", icone: FileSignature });
    if (ouvertureFinStage(st).evaluation <= t && !st.evaluation)
      l.push({ id: st.id + "-eval", stageId: st.id, ancre: "tache-evaluation", titre: `Évaluer ${nom}`, detail: `Compétences UE 13 et 4 critères · fin le ${formatDate(st.dateFin)}`, urgent: st.dateFin <= t, bouton: "Évaluer", icone: Award });
    if (st.dateFin <= t && st.attestation.statut === "Manquante")
      l.push({ id: st.id + "-att", stageId: st.id, ancre: "tache-attestation", titre: `Signer l'attestation de ${nom}`, detail: `Indispensable pour créditer ${st.semaines} semaines`, urgent: true, bouton: "Signer", icone: PenLine });
    if (e?.ficheProblematique?.question?.trim() && !e.ficheProblematique.accordTuteur && stagesDe(s, e.id).slice(-1)[0]?.id === st.id)
      l.push({ id: st.id + "-sujet", stageId: st.id, ancre: "tache-sujet", titre: `Donner votre accord sur le sujet de ${nom}`, detail: "Question, périmètre et données à lire", urgent: false, bouton: "Lire le sujet", icone: Target });
    if (!st.visaConfidentialite && e && problematiqueRetenue(e))
      l.push({ id: st.id + "-visa", stageId: st.id, ancre: "tache-visa", titre: `Viser la confidentialité du rapport de ${nom}`, detail: "Une case à cocher", urgent: false, bouton: "Viser", icone: ShieldCheck });
    return l;
  }).sort((a, b) => Number(b.urgent) - Number(a.urgent));

  return (
    <Card className="mb-6" icon={CheckCircle2} title="Ce que vous avez à faire" subtitle={taches.length ? `${taches.length} action${taches.length > 1 ? "s" : ""} en attente de votre part` : undefined} padded={taches.length === 0}>
      {taches.length === 0 ? <p className="text-sm text-slate-600">Rien à faire pour l&apos;instant. Vous recevrez un e-mail lorsqu&apos;une signature ou une évaluation vous sera demandée.</p> : (
        <ul className="divide-y divide-slate-100">
          {taches.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap sm:px-5">
              <span className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset", x.urgent ? "bg-amber-50 text-amber-700 ring-amber-100" : "bg-slate-50 text-slate-600 ring-slate-200")}><x.icone className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-900">{x.titre}</span>
                <span className="block text-xs text-slate-500">{x.detail}</span>
              </span>
              <Button className="w-full sm:w-auto" variant={x.urgent ? "primary" : "secondary"} onClick={() => choisir(x.stageId, x.ancre)}>{x.bouton}</Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function StagiaireDetail({ stage, signataire }: { stage: Stage; signataire: string }) {
  const s = useAppState();
  const e = s.etudiants.find((x) => x.id === stage.etudiantId);
  const tp = s.enseignants.find((x) => x.id === e?.tuteurPedagogiqueId);
  const [ev, setEv] = useState({
    competencesTechniques: stage.evaluation?.competencesTechniques ?? 0,
    postureCommunication: stage.evaluation?.postureCommunication ?? 0,
    autonomie: stage.evaluation?.autonomie ?? 0,
    appreciationGlobale: stage.evaluation?.appreciationGlobale ?? 0,
    commentaire: stage.evaluation?.commentaire ?? "",
    ue13: stage.evaluation?.ue13 ?? {},
  });
  const [certif, setCertif] = useState(false);
  if (!e) return null;
  const pb = problematiqueRetenue(e);
  // Le sujet se discute avec l'organisation du dernier stage de l'élève
  const dernierStage = stagesDe(s, e.id).slice(-1)[0];
  const fp = dernierStage?.id === stage.id ? e.ficheProblematique : undefined;
  const evalComplete = !!(ev.competencesTechniques && ev.postureCommunication && ev.autonomie && ev.appreciationGlobale) && ue13Complet(ev.ue13);
  const signee = stage.attestation.statut !== "Manquante";
  const ouv = ouvertureFinStage(stage);
  const evalOuverte = !!stage.evaluation || today() >= ouv.evaluation;
  const finOuverte = today() >= ouv.confirmation;

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:sticky lg:top-20 lg:col-span-1 lg:self-start">
        <Card title={stage.contrat ? "Fiche de l'alternant" : "Fiche du stagiaire"} icon={UserRound}>
          <p className="text-lg font-semibold text-slate-900">{e.prenom} {e.nom}</p>
          <div className="mt-1 flex flex-wrap gap-1.5"><Badge tone="indigo">{promoLabel(e.promo)}</Badge><Badge>{libelleStage(stage)}</Badge></div>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex gap-2"><Building2 className="h-4 w-4 shrink-0 text-slate-500" /><dd>{stage.entreprise}, {stage.ville}</dd></div>
            <div className="flex gap-2"><CalendarDays className="h-4 w-4 shrink-0 text-slate-500" /><dd>{formatDate(stage.dateDebut)} → {formatDate(stage.dateFin)} · {stage.semaines} semaines{stage.contrat ? ` en entreprise (${stage.contrat.rythme})` : ""}</dd></div>
            <div className="flex gap-2"><Mail className="h-4 w-4 shrink-0 text-slate-500" /><dd>{e.email}</dd></div>
          </dl>
          {stage.visite?.enseignantId && stage.visite.statut !== "Annulée" && <div className="mt-3 rounded-lg bg-sky-50 p-3"><VisitePrevue s={s} st={stage} /></div>}
          <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm">
            <p className="text-xs font-semibold uppercase text-slate-500">Missions confiées</p>
            <p className="mt-1 text-slate-700">{stage.missions}</p>
          </div>
          <div className="mt-3 text-xs text-slate-500">
            <p>Contact établissement : {tp ? `${tp.prenom} ${tp.nom} (tuteur pédagogique) — ${tp.email}` : "Coordination UE 13"}</p>
            {!stage.contrat && <p className="mt-1">Point mi-parcours : {stage.pointMiParcours.fait ? `réalisé le ${formatDate(stage.pointMiParcours.date)}` : "à planifier avec l'équipe"}</p>}
          </div>
        </Card>
      </div>

      <div className="order-first space-y-5 lg:order-none lg:col-span-2">
        {stage.contrat ? (
          <Card title="Contrat d'alternance et entretiens de suivi" icon={Repeat} subtitle="Les entretiens réunissent l'enseignant référent, vous et l'alternant, à plusieurs moments de l'année" actions={<BadgeConvention st={stage} />}>
            <EncartAlternance s={s} st={stage} pour="tuteur" />
          </Card>
        ) : (
          <Card className="scroll-mt-20" id="tache-convention" title="Convention de stage" icon={FileSignature} actions={<BadgeConvention st={stage} />}>
            <ConventionPanel s={s} st={stage} role="tuteur" signataire={{ nom: signataire.split(",")[0], qualite: `${signataire.split(", ").slice(1).join(", ")}, ${stage.entreprise}` }} />
          </Card>
        )}

        <Card className="scroll-mt-20" id="tache-evaluation" title={stage.contrat ? "Évaluation professionnelle de l'alternant" : "Évaluation professionnelle de fin de stage"} icon={Award} subtitle="Votre évaluation est transmise à l'équipe pédagogique dès l'envoi."
          actions={stage.evaluation ? <Badge tone="emerald" icon={CheckCircle2}>Transmise le {formatDate(stage.evaluation.date)}</Badge> : evalOuverte ? <Badge>À compléter</Badge> : <Badge icon={Lock}>À venir</Badge>}>
          {!evalOuverte ? (
            <p data-testid="evaluation-verrouillee" className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-slate-600"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />Disponible à partir du {formatDate(ouv.evaluation)} (dernière semaine du stage) : l&apos;évaluation porte sur le stage effectué.</p>
          ) : (<>
          {stage.evaluation?.faitEtValide && <div className="mb-4"><Callout tone="emerald" icon={CheckCircle2} title="Évaluation déjà remise">Fait et validé hors SupStage : l&apos;équipe a enregistré votre évaluation le {formatDate(stage.evaluation.faitEtValide.le)}. Vous pouvez la détailler ci-dessous si vous le souhaitez.</Callout></div>}
          <section data-testid="eval-ue13" className="mb-4 space-y-3">
            <div>
              <h4 className="text-sm font-semibold text-slate-800">Communication professionnelle (UE 13)</h4>
              <p className="text-xs text-slate-500">Situez le stagiaire sur ce que vous avez observé. Choisissez « Non observé » si la situation ne s&apos;est pas présentée.</p>
            </div>
            {COMPETENCES_UE13.map((c) => (
              <fieldset key={c.key} className="rounded-lg border border-slate-200 p-3">
                <legend className="px-1 text-sm font-medium text-slate-800">{c.libelle}</legend>
                <p className="mb-2 text-xs text-slate-500">{c.observable}</p>
                <div className="flex flex-wrap gap-1.5">
                  {NIVEAUX_UE13.map((n) => (
                    <label key={n.valeur} title={n.detail} className={cx("cursor-pointer rounded-md px-2.5 py-1 text-xs ring-1 ring-inset", ev.ue13[c.key] === n.valeur ? (n.valeur === 0 ? "bg-slate-600 text-white ring-slate-600" : "bg-indigo-600 text-white ring-indigo-600") : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50")}>
                      <input type="radio" className="sr-only" name={`ue13-${stage.id}-${c.key}`} checked={ev.ue13[c.key] === n.valeur} onChange={() => setEv({ ...ev, ue13: { ...ev.ue13, [c.key]: n.valeur } })} />{n.libelle}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <p className="text-xs text-slate-500">{NIVEAUX_UE13.filter((n) => n.valeur).map((n) => `${n.libelle} : ${n.detail.toLowerCase()}`).join(" · ")}</p>
          </section>
          <h4 className="text-sm font-semibold text-slate-800">Appréciation générale</h4>
          <p className="mb-2 text-xs text-slate-500">1 = insuffisant · 3 = conforme aux attentes · 5 = excellent</p>
          <EvaluationEtoiles label="Compétences techniques (comptabilité, gestion, outils)" value={ev.competencesTechniques} onChange={(n) => setEv({ ...ev, competencesTechniques: n })} />
          <EvaluationEtoiles label="Posture professionnelle et communication" value={ev.postureCommunication} onChange={(n) => setEv({ ...ev, postureCommunication: n })} />
          <EvaluationEtoiles label="Autonomie et prise d'initiative" value={ev.autonomie} onChange={(n) => setEv({ ...ev, autonomie: n })} />
          <EvaluationEtoiles label="Appréciation globale" value={ev.appreciationGlobale} onChange={(n) => setEv({ ...ev, appreciationGlobale: n })} />
          <div className="mt-3"><Field label="Commentaire libre"><Textarea rows={3} value={ev.commentaire} onChange={(x) => setEv({ ...ev, commentaire: x.target.value })} placeholder="Points forts, axes de progrès…" /></Field></div>
          <div className="mt-3 flex flex-wrap items-center justify-end gap-3">
            {!evalComplete && <span className="text-xs text-slate-500">Situez chaque compétence UE 13 et notez les 4 critères pour transmettre l&apos;évaluation.</span>}
            <Button icon={Award} disabled={!evalComplete} onClick={() => { actions.enregistrerEvaluation(stage.id, ev); toast("Évaluation transmise au dossier de l'étudiant"); }}>{stage.evaluation ? "Mettre à jour l'évaluation" : "Transmettre l'évaluation"}</Button>
          </div>
          </>)}
        </Card>

        <Card className="scroll-mt-20" id="tache-attestation" title={stage.contrat ? "Fin de contrat et attestation de l'employeur" : "Fin de stage et attestation"} icon={PenLine} actions={<StatutBadge statut={stage.attestation.statut} />}>
          <div className="space-y-3">
            {signee ? (
              <Callout tone="emerald" icon={CheckCircle2} title="Fin de stage confirmée">
                Confirmée par {stage.attestation.signataire} le {formatDateHeure(stage.attestation.dateSignature)}.{" "}
                {stage.attestation.statut === "Validée équipe"
                  ? <>Attestation vérifiée par l&apos;équipe : {stage.semaines} semaines créditées.</>
                  : <>Les {stage.semaines} semaines seront créditées quand l&apos;équipe aura reçu et vérifié l&apos;attestation officielle signée.</>}
              </Callout>
            ) : !finOuverte ? (
              <p data-testid="fin-verrouillee" className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-slate-600"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />Disponible à partir du {formatDate(ouv.confirmation)}, dernier jour {stage.contrat ? "du contrat" : "du stage"} : la fin ne peut être confirmée qu&apos;une fois effectuée.</p>
            ) : (
              <>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                  Je soussigné(e) <b>{signataire}</b>, représentant l&apos;organisation <b>{stage.entreprise}</b>, confirme que <b>{e.prenom} {e.nom}</b>, étudiant en {promoLabel(e.promo)}, {stage.contrat
                    ? <>a été employé(e) en {stage.contrat.type === "Apprentissage" ? "contrat d'apprentissage" : "contrat de professionnalisation"} du <b>{formatDate(stage.dateDebut)}</b> au <b>{formatDate(stage.dateFin)}</b>, soit environ <b>{stage.semaines} semaines</b> de présence en entreprise.</>
                    : <>a effectué un stage du <b>{formatDate(stage.dateDebut)}</b> au <b>{formatDate(stage.dateFin)}</b>, soit une durée effective de <b>{stage.semaines} semaines</b>.</>}
                </div>
                <Checkbox checked={certif} onChange={setCertif} label="Je certifie l'exactitude des informations ci-dessus." />
                {!certif && <p className="text-xs text-slate-500">Cochez la case de certification pour activer la confirmation.</p>}
                <Button variant="success" icon={PenLine} disabled={!certif} onClick={() => { actions.signerAttestationTuteur(stage.id, signataire); toast("Fin de stage confirmée : l'équipe vérifiera l'attestation officielle"); }}>Confirmer la fin du stage</Button>
              </>
            )}
            <Callout icon={FileCheck2} title="Attestation officielle à remettre">
              Le service des examens (SIEC) exige une attestation sur papier à en-tête, avec le logo ou le cachet de l&apos;organisation, la fonction occupée, les missions effectuées, datée après la fin du stage et signée par l&apos;employeur ou le dirigeant. Téléchargez le modèle pré-rempli, complétez-le, signez-le et remettez-le à l&apos;étudiant ou à l&apos;équipe pédagogique.
            </Callout>
            <Button variant="secondary" icon={Download} onClick={() => telechargerAttestationStage(s, stage)}>Télécharger l&apos;attestation préremplie</Button>
          </div>
        </Card>

        {fp?.question?.trim() ? (
          // Un seul bloc : le sujet est affiché une fois, puis l'accord sur le sujet et le visa de confidentialité (audit 07/12)
          <Card className="scroll-mt-20" id="tache-visa" title="Sujet du rapport et confidentialité" icon={Target}
            subtitle="Proposé par l'étudiant : votre accord porte sur la question, le périmètre et l'accès aux données ; votre visa, sur la confidentialité"
            actions={<div className="flex flex-wrap gap-1">{fp.accordTuteur ? <Badge tone="emerald" icon={CheckCircle2}>Accord donné</Badge> : <Badge tone="amber">Accord à donner</Badge>}{stage.visaConfidentialite ? <Badge tone="emerald" icon={Lock}>Visa donné</Badge> : <Badge tone="amber">Visa en attente</Badge>}</div>}>
            <div id="tache-sujet" className="scroll-mt-20">
              <SujetDetaille fp={fp} />
              <h3 className="mt-4 text-sm font-semibold text-slate-800">1. Accord sur le sujet</h3>
              {fp.accordTuteur ? (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                  <span>Accord donné{fp.accordTuteurPar ? ` par ${fp.accordTuteurPar}` : ""}{fp.accordTuteurLe ? ` le ${formatDateHeure(fp.accordTuteurLe)}` : ""}. Si l&apos;étudiant modifie la question, le périmètre, les données ou l&apos;UE, il vous sera redemandé.</span>
                  <Button size="sm" variant="secondary" onClick={() => { actions.accordSujetTuteur(e.id, false, signataire); toast("Accord retiré", "info"); }}>Retirer mon accord</Button>
                </div>
              ) : (
                <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
                  <p className="mr-auto text-xs text-slate-500">En cas de désaccord, échangez avec l&apos;étudiant ou avec son tuteur pédagogique{tp ? ` (${tp.prenom} ${tp.nom})` : ""}.</p>
                  <Button icon={CheckCircle2} onClick={() => { actions.accordSujetTuteur(e.id, true, signataire); toast("Accord sur le sujet enregistré"); }}>Je donne mon accord sur ce sujet</Button>
                </div>
              )}
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-800">2. Visa de confidentialité</h3>
            <div className="mt-2"><VisaConfidentialite stage={stage} /></div>
          </Card>
        ) : (
          <Card className="scroll-mt-20" id="tache-visa" title="Visa de confidentialité" icon={ShieldCheck} actions={stage.visaConfidentialite ? <Badge tone="emerald" icon={Lock}>Visa donné</Badge> : <Badge tone="amber">En attente</Badge>}>
            {pb ? <p className="mb-3 text-sm text-slate-700"><Target className="mr-1 inline h-4 w-4 text-indigo-600" />Sujet du rapport : <b>{pb.intitule}</b> <span className="text-xs text-slate-500">({pb.ue} — {libelleUE(pb.ue)})</span></p>
              : <p className="mb-3 text-sm text-slate-500">Le sujet du rapport n&apos;est pas encore arrêté ; le visa porte sur l&apos;utilisation des informations observées pendant le stage.</p>}
            <VisaConfidentialite stage={stage} />
          </Card>
        )}
      </div>
    </div>
  );
}

function VisaConfidentialite({ stage }: { stage: Stage }) {
  return (<>
    <Checkbox checked={stage.visaConfidentialite} onChange={(v) => { actions.setVisaConfidentialite(stage.id, v); toast(v ? "Visa de confidentialité enregistré" : "Visa retiré", v ? "success" : "info"); }}
      label="Je confirme que le sujet du rapport et les informations utilisées respectent le secret professionnel et les intérêts de l'organisation." />
    {stage.visaConfidentialiteDate && <p className="mt-2 text-xs text-slate-500">Horodatage : {formatDateHeure(stage.visaConfidentialiteDate)}</p>}
  </>);
}
