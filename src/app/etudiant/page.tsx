"use client";
import { useState } from "react";
import Link from "next/link";
import { Repeat,
  ClipboardList, Upload, Target, MessagesSquare, NotebookPen, FileStack, Lightbulb, Briefcase, Plus, PhoneCall, Trash2,
  Save, Send, Lock, FileSignature, BookOpen, FileUp, GraduationCap, ChevronDown, History,
} from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import {
  REGLES, RUBRIQUES_FICHE, BLOCS_FICHE, MIN_INTITULE_FICHE, contenuFiche, preremplirFiche, avancementFiche, anciennesRubriques, stagesDe, promoLabel, formatDate, libelleUE, ficheRequise,
  pagination, profilAlternance, semainesValidees, type RubriqueKey, uesProblematique, CONSIGNE_THEME_UE13, renvoieAUE13,
  etatConvention, stageTermine, conformiteSIEC, semainesEnAttente, versionsAnnee, etapeProblematique, pisteChoisie, partie1DeuxiemeTemps, problematiqueRetenue, dateClotureDe, partie3Avancee, nbCandidatures } from "@/lib/rules";
import type { AppState, Stage, Etudiant, EtiquetteJournal, TypeStructure, CanalCandidature, StatutCandidature, UE } from "@/lib/types";
import { MessageAccueil } from "@/components/MessageAccueil";
import { Badge, Button, Callout, Card, EmptyState, Field, Input, PageHeader, Select, StatutBadge, Textarea, toast, cx } from "@/components/ui";
import { BoutonDepot, LienDocument } from "@/components/Depot";
import { supprimerFichier } from "@/lib/documents";
import { FicheOrganisationForm } from "@/components/FicheOrganisation";
import { FicheProblematiqueForm } from "@/components/FicheProblematique";
import { AutoPositionnementCard } from "@/components/CompetencesUE13";
import { FicheObservationView, LettreRubrique, BlocFiche, StageResume, ProchainesEcheances, VisitePrevue } from "@/components/shared";
import { BadgeConvention, ConventionPanel } from "@/components/Convention";
import { EncartAlternance } from "@/components/Alternance";
import { Bandeau } from "@/components/donnees";
import { AnneauProgression, FriseParcours, type EtapeParcours } from "@/components/Vivant";

/** Sans fichier déposé dans SupStage, l'état des parties suivi par l'équipe (dépôt papier, saisie de l'équipe) */
function suiviParties(e: Etudiant): string {
  const parties = [["Partie 1", e.rapport.partie1], ["Partie 2", e.rapport.partie2], ...(e.promo === "DCG3" ? [["Partie 3", e.rapport.partie3]] : [])] as [string, { statut: string }][];
  const suivies = parties.filter(([, p]) => p?.statut && p.statut !== "Non déposé");
  return suivies.length ? `Aucun fichier déposé dans SupStage ; état suivi par l'équipe : ${suivies.map(([n, p]) => `${n} ${p.statut.toLowerCase()}`).join(", ")}.` : "";
}

export default function PortailEtudiant() {
  const s = useAppState();
  const e = s.etudiants.find((x) => x.id === s.session.etudiantId) ?? s.etudiants[0];
  const tp = s.enseignants.find((t) => t.id === e.tuteurPedagogiqueId);
  const stages = stagesDe(s, e.id);
  const nbCand = nbCandidatures(s, e);
  const pag = pagination(e);
  const alt = profilAlternance(s, e.id);
  const contrat = stages.find((st) => st.contrat);
  const etapes = etapesParcours(s, e, stages, nbCand);

  const livrables = e.promo === "DCG1"
    ? [
        { l: "CV", st: e.cv.statut, a: "cv-lm" }, { l: "Lettre de motivation", st: e.lm.statut, a: "cv-lm" },
        ...(alt ? [] : [{ l: `Candidatures (${nbCand}, objectif ${REGLES.candidaturesMinDCG1})`, st: nbCand >= REGLES.candidaturesMinDCG1 ? "Validé" : "À revoir", a: "candidatures" }]),
        { l: "Fiche Com. Pro", st: e.ficheObservation.statut, a: "fiche" },
      ]
    : [
        ...(ficheRequise(e) ? [{ l: "Fiche Com. Pro (stage DCG 1)", st: e.ficheObservation.statut, ...(e.promo === "DCG2" ? { a: "fiche" } : {}) }] : []),
        { l: `Partie 1 (${pag.p1} p.)`, st: e.rapport.partie1.statut },
        { l: `Partie 2 (${pag.p2} p.)`, st: e.rapport.partie2.statut },
        ...(e.promo === "DCG3" ? [{ l: `Partie 3 (${pag.p3} p.)`, st: e.rapport.partie3.statut }] : []),
        // Plan de la Partie 3 (fiche « Thème et problématique ») : brouillon tant qu'il n'est pas déposé
        { l: "Plan de la Partie 3", st: partie3Avancee(e) ? "Validé" : e.ficheProblematique?.statutPlan ?? "Non déposé", a: "fiche-problematique" },
      ];

  return (
    <div>
      <Bandeau surtitre={`Portail étudiant · ${promoLabel(e.promo)}`} titre={`Bonjour ${e.prenom}`}
        actions={<Link href="/etudiant/guides"><Button variant="secondary" icon={BookOpen}>Guides de ma promotion</Button></Link>}
        chiffres={[
          { libelle: "Stages et contrats", valeur: stages.length },
          ...(e.promo === "DCG1" && alt
            ? [{ libelle: "Contrat d'alternance", valeur: contrat ? "Enregistré" : "À remettre" }]
            : e.promo === "DCG1"
            ? [{ libelle: nbCand >= REGLES.candidaturesMinDCG1 ? `Candidatures · objectif de ${REGLES.candidaturesMinDCG1} atteint` : `Candidatures · objectif ${REGLES.candidaturesMinDCG1}`, valeur: nbCand }]
            : [{ libelle: "Parties du rapport validées", valeur: `${[e.rapport.partie1, e.rapport.partie2, ...(e.promo === "DCG3" ? [e.rapport.partie3] : [])].filter((x) => x.statut === "Validé").length} / ${e.promo === "DCG3" ? 3 : 2}` }]),
          { libelle: "Tuteur pédagogique", valeur: tp ? `${tp.prenom} ${tp.nom}` : "Non attribué" },
        ]}>
        {e.statutInscription}{profilAlternance(s, e.id) ? ` · Alternant (${profilAlternance(s, e.id)!.toLowerCase()})` : ""}
      </Bandeau>
      <MessageAccueil public="etudiant" />

      <ProchainesEcheances s={s} guides={[e.promo]} etudiant={e} />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Mon parcours" icon={GraduationCap} subtitle={`${etapes.filter((x) => x.fait).length} étape${etapes.filter((x) => x.fait).length > 1 ? "s" : ""} sur ${etapes.length} franchie${etapes.filter((x) => x.fait).length > 1 ? "s" : ""} en ${promoLabel(e.promo)}`}>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <AnneauProgression valeur={semainesValidees(s, e)} base={REGLES.semainesMinimum} libelle="semaines justifiées" />
            <div className="min-w-0 flex-1 space-y-2 text-sm text-slate-600">
              <p>{semainesValidees(s, e) >= REGLES.semainesMinimum
                ? <b className="text-jalon-700">Quota de {REGLES.semainesMinimum} semaines atteint.</b>
                : <><b className="text-nuit-900">Encore {REGLES.semainesMinimum - semainesValidees(s, e)} semaine{REGLES.semainesMinimum - semainesValidees(s, e) > 1 ? "s" : ""} à justifier</b> avant la clôture des inscriptions en DCG 3 ({formatDate(dateClotureDe(s, e))}).</>}</p>
              {e.promo !== "DCG3" && semainesValidees(s, e) < REGLES.semainesMinimum && !profilAlternance(s, e.id) && (
                <p className="text-sm text-slate-600">Cette année : stage de <b className="text-nuit-900">{REGLES.semainesParStage[e.promo] ?? 0} semaines</b> à partir du premier lundi de juin.</p>)}
              {semainesEnAttente(s, e) > 0 && <p className="text-xs text-amber-800">+ {semainesEnAttente(s, e)} sem. effectuées, en attente de l&apos;attestation vérifiée par l&apos;équipe.</p>}
              {e.statutInscription === "Dispensé BTS CG" && <p className="text-xs text-violet-700">Dont {REGLES.equivalenceBTSCG} semaines par équivalence BTS CG.</p>}
              <p className="text-xs text-slate-500">{REGLES.semainesMinimum} semaines minimum cumulées sur le cursus, justifiées par attestation employeur.</p>
            </div>
          </div>
          <div className="mt-6 border-t border-slate-100 pt-5"><FriseParcours etapes={etapes} /></div>
        </Card>
        <Card title="Mes livrables" icon={FileStack}>
          <ul className="-mx-2 space-y-0.5">{livrables.map((l) => <li key={l.l}>{"a" in l && l.a
            ? <a href={`#${l.a}`} onClick={(ev) => { ev.preventDefault(); document.getElementById(l.a as string)?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className="flex min-h-9 items-center justify-between gap-2 rounded-md px-2 text-sm text-slate-800 hover:bg-slate-50"><span>{l.l}</span><StatutBadge statut={l.st} /></a>
            : <div className="flex min-h-9 items-center justify-between gap-2 px-2 text-sm"><span>{l.l}</span><StatutBadge statut={l.st} /></div>}</li>)}</ul>
        </Card>
      </div>

      {profilAlternance(s, e.id) && !stages.some((st) => st.contrat) && (
        <div className="mt-5"><Card title="Mon contrat d'alternance" icon={Repeat}><Callout tone="amber">Vous êtes inscrit(e) en alternance : remettez votre contrat signé à l&apos;équipe pédagogique, qui l&apos;enregistrera ici. Il tient lieu de convention de stage.</Callout></Card></div>
      )}

      {!profilAlternance(s, e.id) && <div className="mt-5">
        <Card title={`Mes stages (${stages.length})`} icon={Briefcase}>
          {stages.length ? <div className="space-y-2">{stages.map((st) => <div key={st.id} className="space-y-1"><StageResume s={s} st={st} /><div className="px-1"><VisitePrevue s={s} st={st} /></div></div>)}</div> : <EmptyState title="Aucun stage enregistré">Utilisez « Mes candidatures » pour suivre vos candidatures.</EmptyState>}
        </Card>
      </div>}

      {stages.filter((st) => st.contrat).map((st) => (
        <div key={`alt-${st.id}`} className="mt-5">
          <Card title="Mon contrat d'alternance" icon={Repeat} subtitle="Le contrat signé tient lieu de convention de stage ; votre suivi se fait par des entretiens répartis sur l'année" actions={<BadgeConvention st={st} />}>
            <EncartAlternance s={s} st={st} pour="etudiant" />
          </Card>
        </div>
      ))}

      {stages.some((st) => !st.contrat && (st.conventionDoc || st.conventionManuelle)) && (
        <div className="mt-5">
          <Card title="Mes conventions de stage" icon={FileSignature} subtitle="Signature électronique dans l'ordre : vous, puis le tuteur entreprise, puis l'établissement">
            <div className="space-y-6">
              {stages.filter((st) => !st.contrat && (st.conventionDoc || st.conventionManuelle)).map((st) => {
                const titre = <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">Stage {promoLabel(st.niveau)} — {st.entreprise} <BadgeConvention st={st} /></span>;
                const panneau = <ConventionPanel key={`${e.id}-${st.id}`} s={s} st={st} role="etudiant" signataire={{ nom: `${e.prenom} ${e.nom}`, qualite: `Étudiant(e) ${promoLabel(e.promo)}` }} />;
                // Dépliée seulement quand c'est à l'élève de signer ; sinon repliée (signée, ou en attente d'un autre signataire)
                return etatConvention(st) !== "Attente étudiant"
                  ? <Repliable key={st.id} titre={titre} ouvrir="Relire la convention">{panneau}</Repliable>
                  : <div key={st.id}><p className="mb-2">{titre}</p>{panneau}</div>;
              })}
            </div>
          </Card>
        </div>
      )}

      {e.promo === "DCG1" ? (
        <div className="mt-5 space-y-5">
          <DocumentsCandidature key={`doc-${e.id}`} e={e} />
          {!alt && <MesCandidatures key={`cand-${e.id}`} e={e} />}
          <FicheOrganisationForm key={`orga-${e.id}`} e={e} />
          <FicheForm key={`fiche-${e.id}-${e.ficheObservation.statut}`} e={e} />
          <AutoPositionnementCard key={`ap-${e.id}`} e={e} />
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          <FicheOrganisationForm key={`orga-${e.id}-${envoyes(e, "partie1")}`} e={e} />
          {ficheRequise(e) && e.promo === "DCG2" && <FicheForm key={`fiche-${e.id}-${e.ficheObservation.statut}`} e={e} />}
          {ficheRequise(e) && e.promo !== "DCG2" && e.ficheObservation.statut === "Non déposé" && (
            <Card title="Ma fiche d'observation Com. Pro (DCG 1)" subtitle="Base de travail pour la Partie 2 du rapport" icon={MessagesSquare} actions={<StatutBadge statut={e.ficheObservation.statut} />}>
              <Callout tone="amber">Fiche non déposée en DCG 2 : rapprochez-vous de votre tuteur pédagogique.</Callout>
            </Card>
          )}
          {!ficheRequise(e) && <Callout tone="amber" title={e.statutInscription}>{e.statutInscription === "Dispensé BTS CG" ? "Vous êtes dispensé(e) de la fiche d'observation DCG 1. Votre Partie 2 s'appuie sur une situation observée lors de vos stages." : "Rattrapage P1/P2 : la Partie 2 s'appuie sur une situation observée pendant votre stage de mise à niveau."}</Callout>}
          {e.promo === "DCG2" && (
            <div className="grid gap-5 lg:grid-cols-2">
              <Journal key={`j-${e.id}`} e={e} />
              <Problematiques key={`pb-${e.id}`} e={e} />
            </div>
          )}
          <AutoPositionnementCard key={`ap-${e.id}`} e={e} />
          <FicheProblematiqueForm key={`fpb-${e.id}-${e.ficheProblematique?.statutPlan ?? ""}-${envoyes(e, "problematique")}`} e={e} />
          {e.promo === "DCG3" && (
            <Card title="Mes années précédentes" icon={History} subtitle="Fiche d'observation de DCG 1, journal de bord et pistes de DCG 2 : à relire si besoin">
              <div className="space-y-3">
                {ficheRequise(e) && e.ficheObservation.statut !== "Non déposé" && (
                  <Repliable titre={<span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">Fiche d&apos;observation Com. Pro (stage DCG 1) <StatutBadge statut={e.ficheObservation.statut} /></span>} ouvrir="Relire la fiche">
                    <FicheObservationView fiche={e.ficheObservation} />
                  </Repliable>
                )}
                <Repliable titre={<span className="text-sm font-semibold text-slate-800">Journal de bord et pistes de problématique (DCG 2)</span>} ouvrir="Ouvrir">
                  <div className="grid gap-5 lg:grid-cols-2">
                    <Journal key={`j-${e.id}`} e={e} />
                    <Problematiques key={`pb-${e.id}`} e={e} />
                  </div>
                </Repliable>
              </div>
            </Card>
          )}
          <Card title="Dépôt du rapport" icon={FileStack} subtitle="V1, V2 et version définitive">
            <p className="text-sm text-slate-700">{e.rapport.versions.length ? <>Dernière version déposée : <b>{e.rapport.versions[e.rapport.versions.length - 1].label}</b> le {formatDate(e.rapport.versions[e.rapport.versions.length - 1].date)}.</> : suiviParties(e) || "Aucune version déposée pour l'instant."}</p>
            <Link href="/etudiant/rapport#depot-rapport" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-indigo-700 hover:underline"><FileUp className="h-4 w-4" />Déposer mon rapport (page « Mon rapport de stage »)</Link>
          </Card>
        </div>
      )}
    </div>
  );
}

/** Bloc replié par défaut : une ligne (titre + bouton) tant que l'élève n'a pas besoin du détail */
function Repliable({ titre, ouvrir, children }: { titre: React.ReactNode; ouvrir: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-lg border border-slate-200">
      <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-3 py-2 [&::-webkit-details-marker]:hidden">
        {titre}
        <span className="inline-flex items-center gap-1 text-sm font-medium text-indigo-700"><ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" /><span className="group-open:hidden">{ouvrir}</span><span className="hidden group-open:inline">Replier</span></span>
      </summary>
      <div className="border-t border-slate-100 p-3">{children}</div>
    </details>
  );
}

// ------------------------------------------------------------------------------- Frise du parcours
/** Étapes de l'année selon la promotion, calculées sur les données saisies */
function etapesParcours(s: AppState, e: Etudiant, stages: Stage[], nbCand: number): EtapeParcours[] {
  const conv = stages.some((st) => etatConvention(st) === "Signée");
  const fini = stages.some((st) => st.niveau === e.promo && stageTermine(st));
  // Alternant : le contrat remplace convention et stage, les entretiens de suivi remplacent la visite
  const contrat = stages.find((st) => st.contrat);
  const nbEntretiens = contrat?.entretiens?.length ?? 0;
  const etapesContrat: EtapeParcours[] = [
    { libelle: "Contrat", detail: "enregistré par l'équipe", fait: !!contrat },
    { libelle: "Entretiens de suivi", detail: nbEntretiens ? `${nbEntretiens} réalisé${nbEntretiens > 1 ? "s" : ""}` : "le premier après le début du contrat", fait: nbEntretiens > 0 },
  ];
  const alt = !!profilAlternance(s, e.id);
  if (e.promo === "DCG1" && alt) return [
    { libelle: "CV et lettre", detail: e.cv.statut === "Validé" && e.lm.statut === "Validé" ? "validés par l'équipe" : "à faire valider par l'équipe", fait: e.cv.statut === "Validé" && e.lm.statut === "Validé" },
    ...etapesContrat,
    { libelle: "Fiche Com. Pro", detail: "situation observée en entreprise, déposée en DCG 2", fait: e.ficheObservation.statut !== "Non déposé" || avancementFiche(e.ficheObservation, true).remplies > 0 },
  ];
  if (e.promo === "DCG1") return [
    { libelle: "CV et lettre", detail: e.cv.statut === "Validé" && e.lm.statut === "Validé" ? "validés par l'équipe" : "à faire valider par l'équipe", fait: e.cv.statut === "Validé" && e.lm.statut === "Validé" },
    { libelle: "Candidatures", detail: `${nbCand} sur ${REGLES.candidaturesMinDCG1} minimum`, fait: nbCand >= REGLES.candidaturesMinDCG1 },
    { libelle: "Convention", detail: "signée par tous", fait: conv },
    { libelle: "Stage", detail: `${REGLES.semainesParStage.DCG1} semaines en juin`, fait: fini },
    { libelle: "Fiche Com. Pro", detail: "commencée pendant le stage, déposée en DCG 2", fait: e.ficheObservation.statut !== "Non déposé" || avancementFiche(e.ficheObservation, true).remplies > 0 },
  ];
  if (e.promo === "DCG2") return [
    ...(ficheRequise(e) ? [{ libelle: "Fiche Com. Pro", detail: "du stage de DCG 1, déposée début octobre", fait: e.ficheObservation.statut === "Validé" || e.ficheObservation.statut === "Déposé" }] : []),
    ...(alt ? [etapesContrat[0]] : [{ libelle: "Convention", detail: "signée par tous", fait: conv }]),
    { libelle: "Partie 1", detail: "validée sur l'organisation du 1er stage", fait: e.rapport.partie1.statut === "Validé" },
    { libelle: "Problématique", detail: "piste retenue par l'équipe", fait: pisteChoisie(e) },
    alt ? etapesContrat[1] : { libelle: "Stage", detail: `${REGLES.semainesParStage.DCG2} semaines`, fait: fini },
    { libelle: "Partie 2", detail: "du rapport validée", fait: e.rapport.partie2.statut === "Validé" },
  ];
  // Contexte unique (webinaire de l'inspection, 09/12/2026) : l'élève choisit l'organisation présentée dans le rapport
  return [
    { libelle: "Contexte", detail: e.ficheOrganisation?.memeOrganisation ? "organisation du rapport à jour (service du 2e stage)" : "organisation présentée dans le rapport choisie et décrite", fait: partie1DeuxiemeTemps(e) },
    { libelle: "Plan", detail: "de la Partie 3 validé par l'équipe", fait: e.ficheProblematique?.statutPlan === "Validé" || e.rapport.partie3?.statut === "Validé" },
    { libelle: `${REGLES.semainesMinimum} semaines`, detail: "justifiées par attestation", fait: semainesValidees(s, e) >= REGLES.semainesMinimum },
    { libelle: "Version déposée", detail: "V1 ou suivante", fait: versionsAnnee(e).length > 0 },
    { libelle: "Version définitive", detail: "déposée", fait: versionsAnnee(e).some((v) => v.label === "Définitive") },
    { libelle: "Soutenance", detail: "créneau planifié", fait: s.soutenances.some((x) => x.etudiantId === e.id) },
    { libelle: "Dossier prêt", detail: "pour l'inscription à l'examen", fait: conformiteSIEC(s, e).pret },
  ];
}

// ------------------------------------------------------------------------------- DCG 1

function DocumentsCandidature({ e }: { e: Etudiant }) {
  return (
    <Card id="cv-lm" className="scroll-mt-20" title="CV & lettre de motivation" icon={Upload}>
      <div className="grid gap-4 sm:grid-cols-2">
        {(["cv", "lm"] as const).map((t) => (
          <div key={t} className="rounded-lg border border-slate-200 p-4">
            <div className="flex items-center justify-between"><p className="font-medium text-slate-800">{t === "cv" ? "Curriculum vitae" : "Lettre de motivation"}</p><StatutBadge statut={e[t].statut} /></div>
            <p className="mt-1 text-xs text-slate-500">{e[t].fichier ? <><LienDocument doc={e[t]} /> — déposé le {formatDate(e[t].dateDepot)}</> : e[t].faitEtValide ? "Validé par l'équipe avant SupStage (aucun fichier à déposer)" : "Aucun fichier déposé"}</p>
            {e[t].commentaire && <p className="mt-2 rounded-md bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900"><b>Retour de l&apos;équipe :</b> {e[t].commentaire}</p>}
            <BoutonDepot className="mt-3" eleveId={e.id} categorie={t} libelle={e[t].fichier ? "Mettre à jour" : "Déposer"} onDepose={(r) => {
              const ancien = e[t].chemin;
              actions.deposerDocument(e.id, t, r.fichier, { chemin: r.chemin, lien: r.lien });
              if (ancien && ancien !== r.chemin) void supprimerFichier(ancien); // on ne garde que la dernière version
              toast(`${t.toUpperCase()} déposé : ${r.fichier}`);
            }} />
          </div>
        ))}
      </div>
    </Card>
  );
}

const TYPES: TypeStructure[] = ["Cabinet d'expertise comptable", "Entreprise privée", "Association", "Secteur public", "Banque / Assurance"];
const CANAUX: CanalCandidature[] = ["Candidature spontanée", "Réponse à une offre", "Réseau personnel", "Forum / Salon", "LinkedIn", "Plateforme école"];
const STATUTS: StatutCandidature[] = ["Envoyée", "Relancée", "Entretien", "Refusée", "Acceptée"];

function MesCandidatures({ e }: { e: Etudiant }) {
  const s = useAppState();
  const vide = { entreprise: "", ville: "", typeStructure: TYPES[0], canal: CANAUX[0], statut: "Envoyée" as StatutCandidature, date: new Date().toISOString().slice(0, 10), notes: "" };
  const [f, setF] = useState(vide);
  const cs = s.candidatures.filter((c) => c.etudiantId === e.id).sort((a, b) => b.date.localeCompare(a.date));
  const hors = e.candidaturesFaitEtValide?.nombre ?? 0;
  const total = cs.length + hors;
  return (
    <Card id="candidatures" className="scroll-mt-20" title="Mes candidatures" icon={Target} subtitle={`${total} démarche(s)${hors ? `, dont ${hors} faite(s) et validée(s) hors SupStage` : ""} · objectif minimum : ${REGLES.candidaturesMinDCG1}`}
      actions={<Badge tone={total >= REGLES.candidaturesMinDCG1 ? "emerald" : "amber"}>{total >= REGLES.candidaturesMinDCG1 ? "Objectif atteint" : `${REGLES.candidaturesMinDCG1 - total} à envoyer`}</Badge>}>
      <form className="grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3" onSubmit={(ev) => {
        ev.preventDefault();
        if (!f.entreprise.trim()) return;
        actions.ajouterCandidature({ ...f, etudiantId: e.id, relances: 0 });
        setF(vide); toast("Candidature ajoutée à « Mes candidatures »");
      }}>
        <Field label="Entreprise / organisation"><Input required value={f.entreprise} onChange={(ev) => setF({ ...f, entreprise: ev.target.value })} /></Field>
        <Field label="Ville"><Input value={f.ville} onChange={(ev) => setF({ ...f, ville: ev.target.value })} /></Field>
        <Field label="Type de structure"><Select value={f.typeStructure} onChange={(ev) => setF({ ...f, typeStructure: ev.target.value as TypeStructure })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</Select></Field>
        <Field label="Canal"><Select value={f.canal} onChange={(ev) => setF({ ...f, canal: ev.target.value as CanalCandidature })}>{CANAUX.map((t) => <option key={t}>{t}</option>)}</Select></Field>
        <Field label="Statut"><Select value={f.statut} onChange={(ev) => setF({ ...f, statut: ev.target.value as StatutCandidature })}>{STATUTS.map((t) => <option key={t}>{t}</option>)}</Select></Field>
        <div className="flex items-end"><Button type="submit" icon={Plus} className="w-full">Ajouter</Button></div>
      </form>
      {cs.length === 0 ? <div className="mt-4"><EmptyState title="Aucune candidature enregistrée" /></div> : (
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500"><tr><th className="py-2">Organisation</th><th>Type</th><th>Canal</th><th>Date</th><th>Relances</th><th>Statut</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {cs.map((c) => (
                <tr key={c.id}>
                  <td className="py-2 font-medium">{c.entreprise}<span className="block text-xs font-normal text-slate-500">{c.ville}</span></td>
                  <td className="text-xs">{c.typeStructure}</td><td className="text-xs">{c.canal}</td><td className="text-xs">{formatDate(c.date)}</td>
                  <td><Button size="sm" variant="ghost" icon={PhoneCall} title="Enregistrer une relance" onClick={() => { actions.relancerCandidature(c.id); toast("Relance enregistrée"); }}>{c.relances}</Button></td>
                  <td><Select aria-label={`Statut de la candidature ${c.entreprise}`} value={c.statut} onChange={(ev) => actions.majCandidature(c.id, { statut: ev.target.value as StatutCandidature })} className="py-1 text-xs">{STATUTS.map((t) => <option key={t}>{t}</option>)}</Select></td>
                  <td className="text-right"><Button size="sm" variant="ghost" icon={Trash2} aria-label="Supprimer" onClick={() => actions.supprimerCandidature(c.id)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function FicheForm({ e }: { e: Etudiant }) {
  const fo = e.ficheObservation;
  const enDCG1 = e.promo === "DCG1";
  const verrouInitial = fo.statut === "Validé" || fo.statut === "Déposé";
  // Ancienne fiche à reprendre : son contenu est recopié dans les rubriques actuelles correspondantes
  const [reprise] = useState(() => (verrouInitial ? { contenu: contenuFiche(fo), repris: [] as RubriqueKey[] } : preremplirFiche(fo)));
  const [f, setF] = useState<Record<RubriqueKey, string>>(reprise.contenu);
  const [intitule, setIntitule] = useState(fo.intitule ?? "");
  const intituleOk = intitule.trim().length >= MIN_INTITULE_FICHE;
  const verrou = fo.statut === "Validé" || fo.statut === "Déposé";
  const total = RUBRIQUES_FICHE.length;
  const remplies = avancementFiche(f, true).remplies;
  const av = avancementFiche(fo, true);
  const anciennes = anciennesRubriques(fo);
  // Fiche repliée par défaut : elle n'allonge plus la page tant qu'on ne la remplit pas
  const [ouvert, setOuvert] = useState(fo.statut === "À revoir");
  const champ = (r: (typeof RUBRIQUES_FICHE)[number]) => (
    <label key={r.key} className={cx("block rounded-lg border border-slate-200 p-3", r.bloc === "decrire" && r.key !== "pourquoi" ? "" : "sm:col-span-2")}>
      <span className="flex items-center gap-2 text-sm font-semibold text-slate-800"><LettreRubrique lettre={r.lettre} />{r.titre}</span>
      <span className="mb-2 mt-1 block text-xs text-slate-500">{r.aide}</span>
      {reprise.repris.includes(r.key) && <span className="mb-1.5 inline-block rounded bg-amber-50 px-1.5 py-0.5 text-xs font-medium text-amber-800">Repris de votre ancienne fiche : à vérifier</span>}
      {r.bloc === "decrire" && f[r.key].length > 90
        ? <Textarea rows={3} value={f[r.key]} onChange={(ev) => setF({ ...f, [r.key]: ev.target.value })} />
        : r.bloc === "decrire"
        ? <Input value={f[r.key]} maxLength={300} onChange={(ev) => setF({ ...f, [r.key]: ev.target.value })} placeholder="Réponse courte et factuelle" />
        : <Textarea rows={r.bloc === "preconiser" ? 5 : 3} value={f[r.key]} onChange={(ev) => setF({ ...f, [r.key]: ev.target.value })} />}
    </label>
  );
  return (
    <Card id="fiche" className="scroll-mt-20" title="Fiche d'observation d'une situation de communication professionnelle" icon={MessagesSquare}
      subtitle={enDCG1 ? "Commencée pendant le stage (décrire avec le QQOQCCP), finie et déposée à la rentrée de DCG 2 : la trame de la Partie 2" : "Situation observée pendant le stage de DCG 1 : analyser, préconiser, puis déposer début octobre. C'est la trame de la Partie 2"} actions={<StatutBadge statut={fo.statut} />}>
      {!ouvert ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">{verrou ? (fo.faitEtValide ? "Fiche rendue hors SupStage : faite et validée par l'équipe." : fo.statut === "Validé" ? "Fiche validée par l'équipe." : "Fiche déposée, en attente de validation.") : `${av.remplies} rubrique${av.remplies > 1 ? "s" : ""} complétée${av.remplies > 1 ? "s" : ""} sur ${av.total}.`} {verrou ? null : enDCG1 ? "Pendant le stage, notez la situation et décrivez-la (QQOQCCP) ; l'analyse et les préconisations se finissent à la rentrée de DCG 2." : "Finissez l'analyse et les préconisations, puis déposez la fiche : l'équipe la valide avant la rédaction de la Partie 2."}</p>
          <Button variant="secondary" icon={MessagesSquare} onClick={() => setOuvert(true)}>{verrou ? "Voir la fiche" : av.remplies ? "Reprendre la fiche" : "Remplir la fiche"}</Button>
        </div>
      ) : <>
      {!verrou && <div className="mb-3" data-testid="recevabilite-situation"><Callout title="Ma situation est-elle recevable ?">Une interaction entre <b>au moins deux personnes</b> en contexte professionnel (le stage est recommandé, pas obligatoire) : entretien de recrutement, accueil d&apos;un stagiaire, écrit professionnel, échange sur LinkedIn, réunion, présentation d&apos;un logiciel par un expert… <b>Non admis</b> : un échange avec un agent conversationnel (IA), ou le rapport ou le thème comme support de la situation. Anonymisez le client et les tiers.</Callout></div>}
      {fo.commentaire && <div className="mb-3"><Callout tone={fo.statut === "Validé" ? "emerald" : "amber"} title="Retour de l'équipe">{fo.commentaire}</Callout></div>}
      {verrou ? <>
        <div className="mb-3"><Callout icon={Lock}>{fo.statut === "Validé" ? "Fiche validée : elle sert de base à la Partie 2 du rapport." : "Fiche déposée, en attente de validation par l'équipe."}</Callout></div>
        <FicheObservationView fiche={fo} />
      </> : <>
        {anciennes.length > 0 && (
          <div className="mb-3"><Callout title="Votre fiche a changé de forme">
            <p>La fiche se remplit désormais en 3 temps : décrire, analyser, préconiser. {reprise.repris.length > 0 ? "Ce que vous aviez écrit a été recopié dans les nouvelles rubriques (repère « Repris de votre ancienne fiche ») : raccourcissez les réponses du QQOQCCP, puis complétez les rubriques encore vides." : "Reprenez ce que vous aviez écrit dans les rubriques ci-dessous."}</p>
            <details className="mt-2"><summary className="cursor-pointer text-xs font-semibold">Voir mon ancienne fiche</summary>
              <ul className="mt-2 space-y-1">{anciennes.map((r) => <li key={r.key}><span className="font-semibold">{r.titre} :</span> {r.texte}</li>)}</ul>
            </details>
          </Callout></div>
        )}
        <div className="space-y-3">
          <label className="block rounded-lg border border-indigo-100 bg-indigo-50/40 p-3">
            <span className="text-sm font-semibold text-slate-800">Intitulé de la situation observée</span>
            <span className="mb-2 mt-1 block text-xs text-slate-500">Une phrase courte qui résume la situation, sans nom de personne. Exemple : « Répartition des dossiers de clôture lors de la réunion hebdomadaire du service ».</span>
            <Input value={intitule} maxLength={160} onChange={(ev) => setIntitule(ev.target.value)} placeholder="Ex. : Réclamation d'un client au téléphone sur une facture" />
          </label>
          {BLOCS_FICHE.map((b) => (
            <div key={b.key} className="space-y-2">
              <BlocFiche lettre={b.lettre} titre={b.titre} />
              {b.key === "decrire" && <p className="text-xs text-slate-500">Des réponses courtes et factuelles suffisent : on constate, on n&apos;explique pas encore.</p>}
              {b.key === "analyser" && <p className="text-xs text-slate-500">Expliquez ce qui s&apos;est passé avec les notions du cours (schéma de la communication).</p>}
              <div className="grid gap-3 sm:grid-cols-2">{RUBRIQUES_FICHE.filter((r) => r.bloc === b.key).map(champ)}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <span className="text-xs text-slate-500">{intituleOk ? "Intitulé renseigné · " : "Intitulé à renseigner · "}{remplies} / {total} rubriques complétées (analyse et préconisations : 20 caractères minimum)</span>
          <div className="flex gap-2">
            <Button variant="secondary" icon={Save} onClick={() => { actions.enregistrerFiche(e.id, { ...f, intitule: intitule.trim() }, false); toast("Brouillon enregistré"); }}>Enregistrer le brouillon</Button>
            <Button icon={Send} disabled={remplies < total || !intituleOk} onClick={() => { actions.enregistrerFiche(e.id, { ...f, intitule: intitule.trim() }, true); toast("Fiche déposée pour validation"); }}>Déposer la fiche</Button>
          </div>
        </div>
      </>}
      </>}
    </Card>
  );
}

// ------------------------------------------------------------------------------- DCG 2 / 3

/** Entrées du journal déjà envoyées vers une fiche : sert à recharger le formulaire de la fiche après un envoi */
const envoyes = (e: Etudiant, et: EtiquetteJournal) => e.journal.filter((j) => j.etiquette === et && j.envoyeLe).length;

const ETIQUETTES_JOURNAL: { id: EtiquetteJournal; libelle: string; vers: string; ancre: string }[] = [
  { id: "partie1", libelle: "Partie 1 · mission", vers: "Ajouter aux missions (fiche organisation)", ancre: "#fiche-organisation" },
  { id: "communication", libelle: "Situation de communication", vers: "Ajouter aux notes de la Partie 2", ancre: "/etudiant/rapport" },
  { id: "problematique", libelle: "Piste de problématique", vers: "Ajouter au constat (fiche problématique)", ancre: "#fiche-problematique" },
];

/** Journal de bord étiqueté et relié aux fiches (audit P8) */
function Journal({ e }: { e: Etudiant }) {
  const [t, setT] = useState("");
  const [et, setEt] = useState<EtiquetteJournal | "">("");
  const [filtre, setFiltre] = useState<EtiquetteJournal | "">("");
  const liste = e.journal.filter((j) => !filtre || j.etiquette === filtre);
  return (
    <Card id="journal" title="Journal de bord de stage" icon={NotebookPen} subtitle="Étiquetez une entrée pour l'envoyer vers la fiche qui la reprendra dans le rapport">
      <form className="space-y-2" onSubmit={(ev) => { ev.preventDefault(); if (t.trim()) { actions.ajouterJournal(e.id, t.trim(), et || undefined); setT(""); toast("Entrée ajoutée"); } }}>
        <div className="flex gap-2">
          <Input aria-label="Nouvelle entrée du journal" value={t} onChange={(ev) => setT(ev.target.value)} placeholder="Mission du jour, situation de communication observée…" />
          <Button type="submit" icon={Plus}>Ajouter</Button>
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Étiquette de la nouvelle entrée">
          <span className="text-xs text-slate-500">Étiquette :</span>
          {ETIQUETTES_JOURNAL.map((x) => (
            <button key={x.id} type="button" aria-pressed={et === x.id} onClick={() => setEt(et === x.id ? "" : x.id)}
              className={cx("rounded-full px-2.5 py-0.5 text-xs ring-1 ring-inset", et === x.id ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-slate-600 ring-slate-300 hover:bg-slate-50")}>{x.libelle}</button>
          ))}
        </div>
      </form>
      {e.journal.some((j) => j.etiquette) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
          <label htmlFor={`filtre-journal-${e.id}`} className="text-slate-500">Afficher :</label>
          <Select id={`filtre-journal-${e.id}`} className="!h-8 !w-auto !py-0 text-xs" value={filtre} onChange={(ev) => setFiltre(ev.target.value as EtiquetteJournal | "")}>
            <option value="">Toutes les entrées</option>{ETIQUETTES_JOURNAL.map((x) => <option key={x.id} value={x.id}>{x.libelle}</option>)}
          </Select>
        </div>
      )}
      <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto">
        {liste.length === 0 && <li className="text-sm text-slate-500">Aucune entrée.</li>}
        {liste.map((j) => { const x = ETIQUETTES_JOURNAL.find((y) => y.id === j.etiquette); return (
          <li key={j.id} data-testid="entree-journal" className="group rounded-lg border border-slate-200 p-2.5 text-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0"><p className="text-xs text-slate-500">{formatDate(j.date)}{x && <Badge tone="indigo" className="ml-1.5 !py-0 text-xs">{x.libelle}</Badge>}</p><p className="text-slate-700">{j.texte}</p></div>
              <button type="button" onClick={() => actions.supprimerJournal(e.id, j.id)} className="text-slate-300 opacity-0 transition group-hover:opacity-100 focus:opacity-100 hover:text-rose-500" aria-label="Supprimer"><Trash2 className="h-4 w-4" /></button>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
              {!x ? (
                <Select aria-label="Étiqueter cette entrée" className="!h-7 !w-auto !py-0 text-xs" value="" onChange={(ev) => actions.etiqueterJournal(e.id, j.id, ev.target.value as EtiquetteJournal)}>
                  <option value="">Étiqueter…</option>{ETIQUETTES_JOURNAL.map((y) => <option key={y.id} value={y.id}>{y.libelle}</option>)}
                </Select>
              ) : j.envoyeLe ? (
                <span className="text-emerald-700">Envoyée le {formatDate(j.envoyeLe)} · <a className="underline" href={x.ancre}>voir</a></span>
              ) : (
                <button type="button" className="font-medium text-indigo-700 hover:underline" onClick={() => { actions.envoyerJournal(e.id, j.id); toast(`${x.vers.replace("Ajouter", "Ajoutée")}`); }}>{x.vers}</button>
              )}
            </div>
          </li>
        ); })}
      </ul>
    </Card>
  );
}

function Problematiques({ e }: { e: Etudiant }) {
  const ues = uesProblematique(useAppState());
  const [f, setF] = useState<{ intitule: string; ue: UE }>({ intitule: "", ue: "UE 11" });
  const pbs = e.rapport.problematiques;
  const etape = etapeProblematique(e);
  const figees = !!e.ficheProblematique?.statutPlan || partie3Avancee(e);
  const choisie = pisteChoisie(e);
  const sujet = problematiqueRetenue(e);
  const versFiche = (ev: React.MouseEvent) => { ev.preventDefault(); document.getElementById("fiche-problematique")?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  return (
    <Card title="Mes pistes de problématique" icon={Lightbulb} subtitle="Étape 1 : 3 pistes reliées à au moins une UE du DCG ; l'équipe en retient une"
      actions={<Badge tone={etape === "Plan validé" ? "emerald" : choisie ? "indigo" : pbs.length >= 3 ? "emerald" : "amber"}>{choisie ? etape : `${pbs.length} / 3`}</Badge>}>
      {figees ? (
        <div className="space-y-2 text-sm">
          <p className="text-slate-700"><span className="font-medium">Sujet :</span> {sujet?.intitule} <span className="text-xs text-slate-500">({sujet?.ue})</span></p>
          <p className="text-xs text-slate-500">{e.ficheProblematique?.statutPlan ? "Vos pistes sont figées depuis le dépôt de votre plan : la suite se passe dans la fiche « Thème et problématique »." : "Votre Partie 3 est rédigée : les pistes sont figées."}</p>
          <a href="#fiche-problematique" onClick={versFiche} className="inline-block text-sm font-medium text-indigo-700 hover:underline">Voir ma fiche et mon plan</a>
        </div>
      ) : <>
      {choisie && <div className="mb-3"><Callout tone="emerald" title="Piste retenue">L&apos;équipe a retenu votre sujet. Étape 2 : complétez la fiche « Thème et problématique » et déposez votre plan. <a href="#fiche-problematique" onClick={versFiche} className="font-medium underline">Aller à la fiche</a></Callout></div>}
      <ul className="space-y-2">
        {pbs.map((p) => (
          <li key={p.id} className={cx("rounded-lg border p-2.5 text-sm", p.statut === "Retenue" ? "border-indigo-300 bg-indigo-50/60" : "border-slate-200")}>
            <div className="flex items-start justify-between gap-2"><span className="font-medium text-slate-800">{p.intitule}</span><StatutBadge statut={p.statut} /></div>
            <p className="mt-1 text-xs text-slate-500">{p.ue} — {libelleUE(p.ue)}</p>
            {p.statut !== "À revoir" && renvoieAUE13(p.ue, p.intitule) && <p className="mt-1 text-xs font-medium text-amber-700">Cette piste renvoie à l&apos;UE 13 : le thème ne peut pas porter sur l&apos;UE 13 (réponse de l&apos;inspection).</p>}
            {p.commentaire && <p className="mt-1 text-xs italic text-amber-700">{p.commentaire}</p>}
            {p.statut === "Proposée" && !choisie && <button type="button" className="mt-1 text-xs text-rose-600 hover:underline" onClick={() => actions.supprimerProblematique(e.id, p.id)}>Retirer</button>}
          </li>
        ))}
      </ul>
      {pbs.length < 3 && !choisie && (
        <form className="mt-3 space-y-2 rounded-lg bg-slate-50 p-3" onSubmit={(ev) => { ev.preventDefault(); if (f.intitule.trim()) { actions.ajouterProblematique(e.id, { intitule: f.intitule.trim(), ue: f.ue }); setF({ ...f, intitule: "" }); toast("Piste proposée"); } }}>
          <Field label="Intitulé de la problématique"><Input value={f.intitule} onChange={(ev) => setF({ ...f, intitule: ev.target.value })} placeholder="Comment… ? En quoi… ?" /></Field>
          <p className={cx("text-xs", renvoieAUE13(undefined, f.intitule) ? "font-medium text-amber-700" : "text-slate-500")} data-testid="consigne-ue13-pistes">{CONSIGNE_THEME_UE13}</p>
          <div className="flex gap-2">
            <Select aria-label="UE de la problématique" value={f.ue} onChange={(ev) => setF({ ...f, ue: ev.target.value as UE })}>{ues.map((u) => <option key={u.code} value={u.code}>{u.code} — {u.libelle}</option>)}</Select>
            <Button type="submit" icon={Plus}>Proposer</Button>
          </div>
        </form>
      )}
      </>}
    </Card>
  );
}

