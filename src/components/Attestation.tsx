"use client";
// Attestation de stage (mentions exigées par le SIEC) et recevabilité du lieu de stage (annexe 1 de l'arrêté du 4 août 2025)
import { useState } from "react";
import { CheckCircle2, Download, FileCheck2, MapPin } from "lucide-react";
import type { AppState, Stage, TypeOrganisme } from "@/lib/types";
import { actions } from "@/lib/store";
import { etatLieu, formatDate, MENTIONS_ATTESTATION, MOTIF_LIEU, organismeSansCondition, TYPES_ORGANISME, type EtatLieu } from "@/lib/rules";
import { telechargerAttestation } from "@/lib/trames";
import { Badge, Button, Callout, Checkbox, Field, Input, Modal, Select, StatutBadge, toast, type Tone } from "./ui";

const toneLieu: Record<EtatLieu, Tone> = { "Recevable": "emerald", "À préciser": "amber", "Non recevable": "rose" };

export function BadgeLieu({ st }: { st: Stage }) {
  const e = etatLieu(st);
  return <Badge tone={toneLieu[e]} icon={MapPin}>{e === "Recevable" ? "Lieu recevable" : e === "À préciser" ? "Lieu à préciser" : "Lieu non recevable"}</Badge>;
}

/** Champs du lieu de stage, partagés entre la création d'un stage et la vérification de l'attestation */
export interface LieuForm { typeOrganisme: TypeOrganisme | ""; service: string; serviceComptableFinancier: boolean | undefined; pays: string; fonction: string }
export const lieuVide = (st?: Partial<Stage>): LieuForm => ({
  typeOrganisme: st?.typeOrganisme ?? "", service: st?.service ?? "", serviceComptableFinancier: st?.serviceComptableFinancier,
  pays: st?.pays ?? "France", fonction: st?.fonction ?? "",
});
export const lieuVersStage = (f: LieuForm) => ({
  typeOrganisme: f.typeOrganisme || undefined, service: f.service.trim() || undefined,
  serviceComptableFinancier: f.typeOrganisme && !organismeSansCondition(f.typeOrganisme) && f.typeOrganisme !== "Autre organisme" ? f.serviceComptableFinancier : undefined,
  pays: f.pays.trim() && f.pays.trim().toLowerCase() !== "france" ? f.pays.trim() : undefined,
  fonction: f.fonction.trim() || undefined,
});

export function ChampsLieu({ f, setF }: { f: LieuForm; setF: (f: LieuForm) => void }) {
  const aide = TYPES_ORGANISME.find((t) => t.value === f.typeOrganisme)?.aide;
  const conditionService = !!f.typeOrganisme && !organismeSansCondition(f.typeOrganisme) && f.typeOrganisme !== "Autre organisme";
  const etat = etatLieu(lieuVersStage(f));
  return (
    <>
      <Field label="Type d'organisme" hint={aide}>
        <Select value={f.typeOrganisme} onChange={(ev) => setF({ ...f, typeOrganisme: ev.target.value as TypeOrganisme | "" })}>
          <option value="">— À renseigner —</option>
          {TYPES_ORGANISME.map((t) => <option key={t.value} value={t.value}>{t.value}</option>)}
        </Select>
      </Field>
      <Field label="Service d'accueil"><Input value={f.service} placeholder="Ex. comptabilité fournisseurs" onChange={(ev) => setF({ ...f, service: ev.target.value })} /></Field>
      {conditionService && (
        <Field label="Le service d'accueil est-il un service comptable et financier ?">
          <Select value={f.serviceComptableFinancier === undefined ? "" : f.serviceComptableFinancier ? "oui" : "non"}
            onChange={(ev) => setF({ ...f, serviceComptableFinancier: ev.target.value === "" ? undefined : ev.target.value === "oui" })}>
            <option value="">— À renseigner —</option>
            <option value="oui">Oui : comptabilité, finance, contrôle de gestion, trésorerie…</option>
            <option value="non">Non : autre service (commercial, RH, production…)</option>
          </Select>
        </Field>
      )}
      <Field label="Pays" hint="Un stage à l'étranger est recevable ; joindre à la convention la fiche d'information sur le pays d'accueil."><Input value={f.pays} onChange={(ev) => setF({ ...f, pays: ev.target.value })} /></Field>
      <Field label="Fonction occupée" hint="Reprise sur l'attestation, comme l'exige le SIEC."><Input value={f.fonction} placeholder="Ex. assistant(e) comptable stagiaire" onChange={(ev) => setF({ ...f, fonction: ev.target.value })} /></Field>
      <div className="sm:col-span-2">
        <Callout tone={etat === "Recevable" ? "emerald" : etat === "À préciser" ? "amber" : "rose"} icon={MapPin}>{MOTIF_LIEU[etat]}.</Callout>
      </div>
    </>
  );
}

export function telechargerAttestationStage(s: AppState, st: Stage) {
  const e = s.etudiants.find((x) => x.id === st.etudiantId);
  telechargerAttestation({
    etudiant: e ? `${e.prenom} ${e.nom}` : "", organisme: st.entreprise, ville: st.ville, service: st.service, fonction: st.fonction,
    missions: st.missions, dateDebut: st.dateDebut, dateFin: st.dateFin, semaines: st.semaines,
    alternance: st.contrat ? (st.contrat.type === "Apprentissage" ? "contrat d'apprentissage" : "contrat de professionnalisation") : undefined,
  });
}

/** Vérification par l'équipe de l'attestation officielle : 7 mentions SIEC + lieu recevable, puis crédit des semaines */
export function VerificationAttestation({ s, st, compact = false }: { s: AppState; st: Stage; compact?: boolean }) {
  const [ouvert, setOuvert] = useState(false);
  const verifiee = st.attestation.statut === "Validée équipe";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <StatutBadge statut={st.attestation.statut} />
      {!compact && <BadgeLieu st={st} />}
      {verifiee ? (
        <Button size="sm" variant="ghost" onClick={() => { actions.validerAttestationEquipe(st.id, false); toast("Vérification annulée : semaines retirées du compteur", "info"); }}>Annuler la vérification</Button>
      ) : (
        <Button size="sm" variant="valider" icon={FileCheck2} onClick={() => setOuvert(true)}>Vérifier l&apos;attestation</Button>
      )}
      <Button size="sm" variant="ghost" icon={Download} onClick={() => telechargerAttestationStage(s, st)}>Modèle pré-rempli</Button>
      {ouvert && <ModaleVerification s={s} st={st} onClose={() => setOuvert(false)} />}
    </div>
  );
}

function ModaleVerification({ s, st, onClose }: { s: AppState; st: Stage; onClose: () => void }) {
  const e = s.etudiants.find((x) => x.id === st.etudiantId);
  const [mentions, setMentions] = useState<string[]>(st.attestation.mentions ?? []);
  const [dateEdition, setDateEdition] = useState(st.attestation.dateEdition ?? "");
  const [lieu, setLieu] = useState<LieuForm>(lieuVide(st));
  const etat = etatLieu(lieuVersStage(lieu));
  const toutes = MENTIONS_ATTESTATION.every((m) => mentions.includes(m.id));
  const dateOk = !!dateEdition && dateEdition >= st.dateFin;
  const ok = toutes && dateOk && etat === "Recevable";
  return (
    <Modal open onClose={onClose} size="lg" title={`Vérifier l'attestation — ${e?.prenom ?? ""} ${e?.nom ?? ""}`}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button icon={CheckCircle2} disabled={!ok} onClick={() => {
        actions.majLieuStage(st.id, lieuVersStage(lieu));
        actions.validerAttestationEquipe(st.id, true, "Attestation officielle vérifiée par l'équipe", { mentions, dateEdition });
        toast(`Attestation vérifiée : +${st.semaines} semaines créditées`); onClose();
      }}>Valider (+{st.semaines} sem.)</Button></>}>
      <div className="space-y-4 text-sm">
        <p className="text-slate-600">{st.entreprise} ({st.ville}) · du {formatDate(st.dateDebut)} au {formatDate(st.dateFin)} · {st.semaines} semaines.
          {st.attestation.statut === "Signée tuteur" && <> Fin de stage confirmée en ligne par {st.attestation.signataire} le {formatDate(st.attestation.dateSignature)}.</>}</p>
        <div>
          <p className="mb-2 font-semibold text-slate-800">Mentions exigées par le SIEC sur l&apos;attestation</p>
          <div className="space-y-1.5">
            {MENTIONS_ATTESTATION.map((m) => (
              <Checkbox key={m.id} checked={mentions.includes(m.id)} label={m.libelle}
                onChange={(v) => setMentions(v ? [...mentions, m.id] : mentions.filter((x) => x !== m.id))} />
            ))}
          </div>
        </div>
        <Field label="Date d'édition portée sur l'attestation" error={dateEdition && !dateOk ? `L'attestation doit être éditée après la fin de la période (${formatDate(st.dateFin)}).` : undefined}>
          <Input type="date" value={dateEdition} onChange={(ev) => setDateEdition(ev.target.value)} />
        </Field>
        <div>
          <p className="mb-2 font-semibold text-slate-800">Lieu de stage</p>
          <div className="grid gap-3 sm:grid-cols-2"><ChampsLieu f={lieu} setF={setLieu} /></div>
        </div>
        {!ok && <Callout tone="amber">Les semaines sont créditées quand les 7 mentions sont présentes, la date d&apos;édition postérieure à la période et le lieu recevable.</Callout>}
      </div>
    </Modal>
  );
}

/** Lieu de stage modifiable après coup (fiches antérieures, changement de service) */
export function LieuStagePanel({ st }: { st: Stage }) {
  const [f, setF] = useState<LieuForm>(lieuVide(st));
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <div className="mb-2 flex items-center justify-between gap-2"><p className="text-sm font-semibold text-slate-800">Lieu de stage</p><BadgeLieu st={st} /></div>
      <div className="grid gap-3 sm:grid-cols-2"><ChampsLieu f={f} setF={setF} /></div>
      <div className="mt-3 flex justify-end"><Button size="sm" variant="secondary" onClick={() => { actions.majLieuStage(st.id, lieuVersStage(f)); toast("Lieu de stage enregistré"); }}>Enregistrer le lieu</Button></div>
    </div>
  );
}
