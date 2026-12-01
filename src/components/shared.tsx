"use client";
import { LienDocument } from "./Depot";
import { useState } from "react";
import {
  CheckCircle2, RotateCcw, Award, Building2, CalendarDays, FileCheck2, PenLine, ShieldCheck, Printer,
  MessageSquareText, Target, Mail, AlertTriangle,
} from "lucide-react";
import type { AppState, Etudiant, FicheObservation, StatutValidation, Stage } from "@/lib/types";
import {
  REGLES, RUBRIQUES_FICHE, semainesValidees, stagesDe, formatDate, promoLabel, pagination, conformiteSIEC,
  problematiqueRetenue, libelleUE, calculerAlertes, echeances, parametresDe,
} from "@/lib/rules";
import type { GuideId } from "@/lib/types";
import { BadgeConvention } from "./Convention";
import { Badge, Button, Callout, Modal, ProgressBar, StatutBadge, Textarea, cx, Stars } from "./ui";
import { BadgeAlternant, ProfilEleve } from "./Alternance";

export function imprimerModale() {
  document.body.classList.add("printing-modal");
  const done = () => { document.body.classList.remove("printing-modal"); window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  window.print();
}

/** Jauge réglementaire X / 8 semaines */
export function JaugeSemaines({ s, e, compact }: { s: AppState; e: Etudiant; compact?: boolean }) {
  const sem = semainesValidees(s, e);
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
        <p className="text-3xl font-semibold text-slate-900">{sem}<span className="text-lg font-normal text-slate-400"> / {REGLES.semainesMinimum} semaines validées</span></p>
        {ok ? <Badge tone="emerald" icon={CheckCircle2}>Quota atteint</Badge> : <Badge tone="amber">{REGLES.semainesMinimum - sem} sem. restantes</Badge>}
      </div>
      <div className="mt-3"><ProgressBar value={sem} max={REGLES.semainesMinimum} /></div>
      {e.statutInscription === "Dispensé BTS CG" && <p className="mt-2 text-xs text-violet-700">Dont {REGLES.equivalenceBTSCG} semaines par équivalence BTS CG (hypothèse de paramétrage).</p>}
    </div>
  );
}

/** Contrôle de validation en un clic avec commentaire */
export function ValidationControl({ statut, commentaire, onValidate, disabled }: { statut: StatutValidation; commentaire?: string; onValidate: (s: StatutValidation, c?: string) => void; disabled?: boolean }) {
  const [com, setCom] = useState(commentaire ?? "");
  const [edit, setEdit] = useState(false);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <StatutBadge statut={statut} />
        <Button size="sm" variant="success" icon={CheckCircle2} disabled={disabled || statut === "Non déposé"} onClick={() => onValidate("Validé", com || undefined)}>Valider</Button>
        <Button size="sm" variant="warning" icon={RotateCcw} disabled={disabled || statut === "Non déposé"} onClick={() => { if (!edit) setEdit(true); else onValidate("À revoir", com || undefined); }}>À revoir</Button>
        <Button size="sm" variant="ghost" icon={MessageSquareText} onClick={() => setEdit((v) => !v)}>Commentaire</Button>
      </div>
      {edit && (
        <div className="space-y-1.5">
          <Textarea value={com} onChange={(e) => setCom(e.target.value)} placeholder="Commentaire pour l'étudiant…" rows={2} />
          <div className="flex gap-2">
            <Button size="sm" variant="warning" onClick={() => { onValidate("À revoir", com || undefined); setEdit(false); }}>Renvoyer « À revoir »</Button>
            <Button size="sm" variant="secondary" onClick={() => { onValidate(statut, com || undefined); setEdit(false); }}>Enregistrer le commentaire</Button>
          </div>
        </div>
      )}
      {!edit && commentaire && <p className="rounded-md bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600"><span className="font-medium">Commentaire :</span> {commentaire}</p>}
    </div>
  );
}

/** Affichage de la fiche d'observation (5 rubriques) */
export function FicheObservationView({ fiche }: { fiche: FicheObservation }) {
  return (
    <div className="space-y-3">
      {RUBRIQUES_FICHE.map((r) => (
        <div key={r.key} className="rounded-lg border border-slate-200 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{r.titre}</p>
          <p className={cx("mt-1 whitespace-pre-line text-sm", fiche[r.key] ? "text-slate-700" : "italic text-slate-400")}>{fiche[r.key] || "Rubrique non renseignée"}</p>
        </div>
      ))}
    </div>
  );
}

export function StageResume({ s, st }: { s: AppState; st: Stage }) {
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
        <span>Attestation : <StatutBadge statut={st.attestation.statut} /></span>
        <span>Mi-parcours : {st.pointMiParcours.fait ? <Badge tone="emerald">Fait</Badge> : <Badge>À planifier</Badge>}</span>
        {st.visite?.enseignantId && st.visite.statut !== "Annulée" && <span>Visite : {st.visite.statut === "Effectuée" ? <Badge tone="emerald">Effectuée</Badge> : st.visite.date ? <Badge tone="sky">{formatDate(st.visite.date)}</Badge> : <Badge>À fixer</Badge>}</span>}
        <span>Visa confidentialité : {st.visaConfidentialite ? <Badge tone="emerald" icon={ShieldCheck}>Donné</Badge> : <Badge>Non</Badge>}</span>
      </div>
      {tuteur && <p className="mt-2 text-xs text-slate-500"><Building2 className="mr-1 inline h-3.5 w-3.5" />Tuteur : {tuteur.prenom} {tuteur.nom}, {tuteur.fonction}</p>}
      {st.attestation.statut !== "Manquante" && <p className="mt-1 text-xs text-emerald-700"><PenLine className="mr-1 inline h-3.5 w-3.5" />Attestation : {st.attestation.signataire} — {formatDate(st.attestation.dateSignature)}</p>}
      {st.evaluation && (
        <div className="mt-2 rounded-md bg-indigo-50/60 p-2 text-xs text-slate-700">
          <p className="font-semibold text-indigo-800"><Award className="mr-1 inline h-3.5 w-3.5" />Évaluation tuteur ({formatDate(st.evaluation.date)})</p>
          <p className="mt-1">Technique {st.evaluation.competencesTechniques}/5 · Posture/com. {st.evaluation.postureCommunication}/5 · Autonomie {st.evaluation.autonomie}/5 · Globale {st.evaluation.appreciationGlobale}/5</p>
          {st.evaluation.commentaire && <p className="mt-1 italic">« {st.evaluation.commentaire} »</p>}
        </div>
      )}
    </div>
  );
}

/** Dossier pluriannuel complet d'un étudiant */
export function DossierEtudiantModal({ s, etudiantId, onClose }: { s: AppState; etudiantId: string | null; onClose: () => void }) {
  const e = s.etudiants.find((x) => x.id === etudiantId);
  if (!e) return null;
  const stages = stagesDe(s, e.id);
  const pag = pagination(e);
  const conf = conformiteSIEC(s, e);
  const tp = s.enseignants.find((t) => t.id === e.tuteurPedagogiqueId);
  const pb = problematiqueRetenue(e);
  const alertes = calculerAlertes(s).filter((a) => a.etudiantId === e.id);
  const nbCand = s.candidatures.filter((c) => c.etudiantId === e.id).length;
  return (
    <Modal open onClose={onClose} size="xl" title={<span className="flex items-center gap-2">Dossier pluriannuel — {e.prenom} {e.nom} <Badge tone="indigo">{promoLabel(e.promo)}</Badge></span>}
      footer={<><Button variant="secondary" icon={Printer} onClick={imprimerModale}>Imprimer</Button><Button onClick={onClose}>Fermer</Button></>}>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-3 md:col-span-1">
          <div className="rounded-lg border border-slate-200 p-3 text-sm">
            <p className="flex items-center gap-1.5 text-slate-600"><Mail className="h-3.5 w-3.5" />{e.email}</p>
            <p className="mt-2"><StatutBadge statut={e.statutInscription} /><BadgeAlternant s={s} etudiantId={e.id} /></p>
            <div className="mt-3"><ProfilEleve key={e.id} s={s} etudiantId={e.id} /></div>
            <p className="mt-2 text-xs text-slate-500">Tuteur pédagogique : <span className="font-medium text-slate-700">{tp ? `${tp.prenom} ${tp.nom}` : "non attribué"}</span></p>
            <p className="mt-1 text-xs text-slate-500">Candidatures : <span className="font-medium text-slate-700">{nbCand}</span></p>
          </div>
          <div className="rounded-lg border border-slate-200 p-3"><JaugeSemaines s={s} e={e} /></div>
          <div className="rounded-lg border border-slate-200 p-3 text-sm">
            <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Livrables DCG 1</p>
            <div className="space-y-1.5">
              <div className="flex justify-between"><span>CV</span><StatutBadge statut={e.cv.statut} /></div>
              <div className="flex justify-between"><span>Lettre de motivation</span><StatutBadge statut={e.lm.statut} /></div>
              <div className="flex justify-between"><span>Fiche Com. Pro</span>{e.statutInscription === "Inscrit cursus complet" ? <StatutBadge statut={e.ficheObservation.statut} /> : <Badge tone="violet">Non requise</Badge>}</div>
            </div>
          </div>
          {alertes.length > 0 && (
            <div className="space-y-1.5">
              {alertes.map((a) => <Callout key={a.id} tone={a.gravite === "bloquant" ? "rose" : "amber"} icon={AlertTriangle}>{a.message.split(" : ").slice(1).join(" : ")}</Callout>)}
            </div>
          )}
        </div>
        <div className="space-y-4 md:col-span-2">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Stages ({stages.length})</p>
            <div className="space-y-2">{stages.length ? stages.map((st) => <StageResume key={st.id} s={s} st={st} />) : <p className="text-sm text-slate-400">Aucun stage enregistré.</p>}</div>
          </div>
          {(e.promo !== "DCG1") && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Rapport</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { l: "Partie 1", v: pag.p1, max: `≤ ${REGLES.pagesMaxP1}`, ok: pag.okP1, st: e.rapport.partie1.statut },
                  { l: "Partie 2", v: pag.p2, max: `≤ ${REGLES.pagesMaxP2}`, ok: pag.okP2, st: e.rapport.partie2.statut },
                  { l: "Partie 3", v: pag.p3, max: `${REGLES.pagesMinP3}–${REGLES.pagesMaxP3}`, ok: pag.okP3 && (pag.p3 === 0 || pag.p3Plancher), st: e.rapport.partie3.statut },
                  { l: "Total", v: pag.total, max: `≤ ${REGLES.pagesMaxTotal}`, ok: pag.okTotal, st: "" },
                ].map((x) => (
                  <div key={x.l} className={cx("rounded-lg border p-2.5", x.ok ? "border-slate-200" : "border-rose-300 bg-rose-50")}>
                    <p className="text-xs text-slate-500">{x.l} <span className="text-slate-400">({x.max} p.)</span></p>
                    <p className={cx("text-lg font-semibold", x.ok ? "text-slate-900" : "text-rose-700")}>{x.v} p.</p>
                    {x.st && <StatutBadge statut={x.st} />}
                  </div>
                ))}
              </div>
              {pb && <p className="mt-2 text-sm text-slate-700"><Target className="mr-1 inline h-4 w-4 text-indigo-600" /><span className="font-medium">Problématique :</span> {pb.intitule} <Badge tone="indigo">{pb.ue} · {libelleUE(pb.ue)}</Badge></p>}
              {e.rapport.versions.length > 0 && (
                <p className="mt-2 text-xs text-slate-500"><FileCheck2 className="mr-1 inline h-3.5 w-3.5" />Versions : {e.rapport.versions.map((v, i) => <span key={v.id}>{i > 0 && " · "}{v.chemin || v.lien ? <LienDocument doc={{ ...v, fichier: `${v.label} (${formatDate(v.date)})` }} /> : `${v.label} (${formatDate(v.date)})`}</span>)}</p>
              )}
            </div>
          )}
          {e.promo === "DCG3" && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Conformité pré-SIEC / Cyclades — {conf.score}/{conf.points.length}</p>
              <ul className="grid gap-1 sm:grid-cols-2">
                {conf.points.map((p) => <li key={p.id} className="flex items-start gap-1.5 text-xs">{p.ok ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> : <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />}<span className={p.ok ? "text-slate-700" : "text-rose-700"}>{p.libelle}</span></li>)}
              </ul>
            </div>
          )}
          {e.journal.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Journal de bord (derniers éléments)</p>
              <ul className="space-y-1 text-sm">{e.journal.slice(0, 3).map((j) => <li key={j.id} className="text-slate-600"><span className="text-xs text-slate-400">{formatDate(j.date)} —</span> {j.texte}</li>)}</ul>
            </div>
          )}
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
export function ProchainesEcheances({ s, guides, max = 4 }: { s: AppState; guides?: GuideId[]; max?: number }) {
  const rappel = parametresDe(s).delaiRappelEcheance;
  const prochaines = echeances(s, guides).filter((e) => e.date && e.jours >= 0).slice(0, max);
  if (!prochaines.length) return null;
  const lib: Record<GuideId, string> = { DCG1: "DCG 1", DCG2: "DCG 2", DCG3: "DCG 3", TUTEUR: "Tuteurs" };
  const dt = (d?: string) => new Date(d && d.length === 10 ? d + "T12:00:00" : d ?? "");
  const jour = (d?: string) => dt(d).toLocaleDateString("fr-FR", { day: "2-digit" });
  const mois = (d?: string) => dt(d).toLocaleDateString("fr-FR", { month: "short" }).replace(".", "");
  return (
    <section className="mb-6 rounded-xl border border-slate-200/90 bg-white shadow-carte">
      <header className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
        <p className="flex items-center gap-2.5 text-[0.95rem] font-bold tracking-[-0.005em] text-slate-900">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100"><CalendarDays className="h-[15px] w-[15px]" /></span>
          Prochaines échéances
        </p>
        <span className="text-xs text-slate-400">Rappel {rappel} j avant</span>
      </header>
      <ul className="grid divide-y divide-slate-100 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        {prochaines.map((e) => {
          const proche = e.jours <= rappel;
          return (
            <li key={`${e.guideId}-${e.id}`} className="flex gap-3 px-4 py-3.5 sm:px-5">
              <div className={cx("flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-lg ring-1 ring-inset", proche ? "bg-amber-50 text-amber-800 ring-amber-200" : "bg-slate-50 text-slate-700 ring-slate-200")}>
                <span className="font-display text-base font-bold leading-none">{jour(e.date)}</span>
                <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide opacity-80">{mois(e.date)}</span>
              </div>
              <div className="min-w-0 text-xs">
                <p className={cx("font-semibold", proche ? "text-amber-700" : "text-slate-500")}>
                  {e.jours === 0 ? "Aujourd'hui" : `Dans ${e.jours} jour${e.jours > 1 ? "s" : ""}`}
                  {!guides || guides.length > 1 ? <span className="font-medium text-slate-400"> · {lib[e.guideId]}</span> : null}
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
