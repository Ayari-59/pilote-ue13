"use client";
import { LienDocument } from "@/components/Depot";
import { useState } from "react";
import { Briefcase, FileUser, Target, FileSignature, MessagesSquare, Eye, CheckCircle2, AlertTriangle, PhoneCall, Plus } from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import { REGLES, stagesDe, formatDate, stageTermine } from "@/lib/rules";
import type { Etudiant, StatutValidation, StatutCandidature } from "@/lib/types";
import { Badge, Button, Card, FilterChips, PageHeader, SearchInput, StatutBadge, Tabs, Modal, EmptyState, toast, Field, Input, Select, Callout } from "@/components/ui";
import { DossierEtudiantModal, FicheObservationView, ValidationControl, JaugeSemaines } from "@/components/shared";
import { StageFormModal } from "@/components/StageFormModal";
import { BadgeConvention } from "@/components/Convention";
import Link from "next/link";
import { BadgeAlternant } from "@/components/Alternance";

type Onglet = "cv" | "crm" | "stage" | "fiche";

export default function ParcoursDCG1() {
  const s = useAppState();
  const [tab, setTab] = useState<Onglet>("cv");
  const [q, setQ] = useState("");
  const [dossier, setDossier] = useState<string | null>(null);
  const [fiche, setFiche] = useState<string | null>(null);
  const [crm, setCrm] = useState<string | null>(null);
  const [stageForm, setStageForm] = useState<string | null>(null);
  const [filtre, setFiltre] = useState<"tous" | "action" | "ok">("tous");

  const dcg1 = s.etudiants.filter((e) => e.promo === "DCG1").filter((e) => !q || `${e.prenom} ${e.nom}`.toLowerCase().includes(q.toLowerCase()));

  const besoinAction = (e: Etudiant) => {
    if (tab === "cv") return e.cv.statut === "Déposé" || e.lm.statut === "Déposé";
    if (tab === "crm") return s.candidatures.filter((c) => c.etudiantId === e.id).length < REGLES.candidaturesMinDCG1;
    if (tab === "stage") { const st = stagesDe(s, e.id).find((x) => x.niveau === "DCG1"); return !st || st.attestation.statut === "Manquante" || st.convention !== "Validé"; }
    return e.ficheObservation.statut === "Déposé";
  };
  const liste = dcg1.filter((e) => filtre === "tous" || (filtre === "action" ? besoinAction(e) : !besoinAction(e)));

  const valider = (e: Etudiant, type: "cv" | "lm") => (st: StatutValidation, c?: string) => {
    actions.validerDocument(e.id, type, st, c);
    toast(`${type.toUpperCase()} de ${e.prenom} ${e.nom} : ${st}`);
  };

  return (
    <div>
      <PageHeader eyebrow="Étudiants" icon={Briefcase} title="Parcours DCG 1"
        subtitle="Employabilité, immersion et observation : validation des outils de candidature, suivi de la prospection, pièces du stage n°1 et fiche d'observation d'une situation de communication professionnelle (passerelle vers la Partie 2)." />
      <Tabs active={tab} onChange={setTab} tabs={[
        { id: "cv", label: "CV & lettres de motivation", icon: FileUser },
        { id: "crm", label: "Suivi des candidatures", icon: Target },
        { id: "stage", label: "Stage n°1 & attestation", icon: FileSignature },
        { id: "fiche", label: "Fiches d'observation Com. Pro", icon: MessagesSquare },
      ]} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterChips value={filtre} onChange={setFiltre} options={[
          { value: "tous", label: "Tous", count: dcg1.length },
          { value: "action", label: "Action requise", count: dcg1.filter(besoinAction).length },
          { value: "ok", label: "À jour", count: dcg1.filter((e) => !besoinAction(e)).length },
        ]} />
        <SearchInput value={q} onChange={setQ} placeholder="Rechercher un étudiant…" />
      </div>

      {liste.length === 0 && <EmptyState title="Aucun étudiant pour ce filtre" />}

      {tab === "cv" && (
        <div className="grid gap-4 lg:grid-cols-2">
          {liste.map((e) => (
            <Card key={e.id} title={<>{e.prenom} {e.nom}<BadgeAlternant s={s} etudiantId={e.id} /></>} actions={<Button size="sm" variant="ghost" icon={Eye} onClick={() => setDossier(e.id)}>Dossier</Button>}>
              <div className="space-y-4">
                {(["cv", "lm"] as const).map((t) => (
                  <div key={t}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700">{t === "cv" ? "Curriculum vitae" : "Lettre de motivation"}</span>
                      <span className="text-xs text-slate-500">{e[t].fichier ? <><LienDocument doc={e[t]} /> · {formatDate(e[t].dateDepot)}</> : "Aucun fichier"}</span>
                    </div>
                    <ValidationControl statut={e[t].statut} commentaire={e[t].commentaire} onValidate={valider(e, t)} />
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === "crm" && (
        <Card padded={false}>
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr><th className="px-5 py-2.5">Étudiant</th><th className="px-3 py-2.5">Démarches</th><th className="px-3 py-2.5">Relances</th><th className="px-3 py-2.5">Entretiens</th><th className="px-3 py-2.5">Acceptée</th><th className="px-3 py-2.5">Dernière action</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {liste.map((e) => {
                const cs = s.candidatures.filter((c) => c.etudiantId === e.id);
                const rel = cs.reduce((n, c) => n + c.relances, 0);
                const ent = cs.filter((c) => c.statut === "Entretien").length;
                const acc = cs.some((c) => c.statut === "Acceptée");
                const last = cs.map((c) => c.date).sort().pop();
                return (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="px-5 py-2.5 font-medium">{e.prenom} {e.nom}<BadgeAlternant s={s} etudiantId={e.id} /></td>
                    <td className="px-3 py-2.5"><Badge tone={cs.length >= REGLES.candidaturesMinDCG1 ? "emerald" : "rose"}>{cs.length} / {REGLES.candidaturesMinDCG1} min.</Badge></td>
                    <td className="px-3 py-2.5">{rel}</td>
                    <td className="px-3 py-2.5">{ent}</td>
                    <td className="px-3 py-2.5">{acc ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : "—"}</td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">{formatDate(last)}</td>
                    <td className="px-3 py-2.5 text-right"><Button size="sm" variant="secondary" onClick={() => setCrm(e.id)}>Voir les candidatures</Button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {tab === "stage" && (
        <div className="grid gap-4 lg:grid-cols-2">
          {liste.map((e) => {
            const st = stagesDe(s, e.id).find((x) => x.niveau === "DCG1");
            return (
              <Card key={e.id} title={`${e.prenom} ${e.nom}`} actions={<JaugeSemaines s={s} e={e} compact />}>
                {!st ? (
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm text-slate-500">Aucun stage enregistré.</p>
                    <Button size="sm" variant="secondary" icon={Plus} onClick={() => setStageForm(e.id)}>Enregistrer un stage</Button>
                  </div>
                ) : (
                  <div className="space-y-3 text-sm">
                    <p><span className="font-medium">{st.entreprise}</span> · {st.ville} · {formatDate(st.dateDebut)} → {formatDate(st.dateFin)} ({st.semaines} sem.)</p>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-slate-600">Convention tripartite</span>
                      <div className="flex items-center gap-2"><BadgeConvention st={st} /><Link href="/equipe/conventions" className="text-xs font-medium text-indigo-600 hover:underline">Gérer</Link></div>
                    </div>
                    {(["ficheSignaletique"] as const).map((piece) => (
                      <div key={piece} className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-slate-600">Fiche signalétique</span>
                        <div className="flex items-center gap-2">
                          <StatutBadge statut={st[piece]} />
                          {st[piece] === "Validé"
                            ? <Button size="sm" variant="ghost" onClick={() => actions.validerPieceStage(st.id, piece, "Déposé")}>Annuler la validation</Button>
                            : st[piece] === "Non déposé" ? <Button size="sm" variant="secondary" onClick={() => { actions.validerPieceStage(st.id, piece, "Validé"); toast("Pièce validée"); }}>Reçue sur papier : valider</Button>
                            : <>
                                <Button size="sm" variant="primary" onClick={() => { actions.validerPieceStage(st.id, piece, "Validé"); toast("Pièce validée"); }}>Valider</Button>
                                {st[piece] !== "À revoir" && <Button size="sm" variant="secondary" onClick={() => actions.validerPieceStage(st.id, piece, "À revoir")}>Demander une correction</Button>}
                              </>}
                        </div>
                      </div>
                    ))}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-2.5">
                      <span className="font-medium text-slate-700">Attestation de stage n°1</span>
                      <div className="flex items-center gap-2">
                        <StatutBadge statut={st.attestation.statut} />
                        {st.attestation.statut === "Manquante" ? (
                          <Button size="sm" variant="valider" icon={CheckCircle2} onClick={() => { actions.validerAttestationEquipe(st.id, true, "Attestation papier – validée par l'équipe"); toast(`+${st.semaines} semaines créditées à ${e.prenom} ${e.nom}`); }}>Valider (+{st.semaines} sem.)</Button>
                        ) : (
                          <Button size="sm" variant="ghost" onClick={() => actions.validerAttestationEquipe(st.id, false)}>Annuler</Button>
                        )}
                      </div>
                    </div>
                    {stageTermine(st) && st.attestation.statut === "Manquante" && <Callout tone="rose" icon={AlertTriangle}>Stage terminé : attestation employeur à collecter.</Callout>}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {tab === "fiche" && (
        <Card padded={false}>
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr><th className="px-5 py-2.5">Étudiant</th><th className="px-3 py-2.5">Stage</th><th className="px-3 py-2.5">Rubriques renseignées</th><th className="px-3 py-2.5">Déposée le</th><th className="px-3 py-2.5">Statut</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {liste.map((e) => {
                const f = e.ficheObservation;
                const n = [f.cadreActeurs, f.canalSupport, f.natureSituation, f.leviersFreins, f.bilanReflexif].filter((x) => x.trim()).length;
                const st = stagesDe(s, e.id).find((x) => x.niveau === "DCG1");
                return (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="px-5 py-2.5 font-medium">{e.prenom} {e.nom}<BadgeAlternant s={s} etudiantId={e.id} /></td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">{st ? st.entreprise : "—"}</td>
                    <td className="px-3 py-2.5"><Badge tone={n === 5 ? "emerald" : n ? "amber" : "slate"}>{n} / 5</Badge></td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">{formatDate(f.dateDepot)}</td>
                    <td className="px-3 py-2.5"><StatutBadge statut={f.statut} /></td>
                    <td className="px-3 py-2.5 text-right"><Button size="sm" variant="secondary" icon={Eye} disabled={f.statut === "Non déposé"} onClick={() => setFiche(e.id)}>Consulter</Button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      <FicheModal etudiantId={fiche} onClose={() => setFiche(null)} />
      <CrmModal etudiantId={crm} onClose={() => setCrm(null)} />
      <StageFormModal etudiantId={stageForm} niveau="DCG1" onClose={() => setStageForm(null)} />
      <DossierEtudiantModal s={s} etudiantId={dossier} onClose={() => setDossier(null)} />
    </div>
  );
}

function FicheModal({ etudiantId, onClose }: { etudiantId: string | null; onClose: () => void }) {
  const s = useAppState();
  const e = s.etudiants.find((x) => x.id === etudiantId);
  if (!e) return null;
  return (
    <Modal open onClose={onClose} size="lg" title={`Fiche d'observation Com. Pro — ${e.prenom} ${e.nom}`}>
      <Callout title="Passerelle vers la Partie 2">Une fois validée, cette fiche est rappelée à l&apos;étudiant en DCG 2 comme base de la Partie 2 du rapport (≤ 4 pages).</Callout>
      <div className="mt-4"><FicheObservationView fiche={e.ficheObservation} /></div>
      <div className="mt-4 border-t border-slate-100 pt-4">
        <ValidationControl statut={e.ficheObservation.statut} commentaire={e.ficheObservation.commentaire}
          onValidate={(st, c) => { actions.validerFiche(e.id, st, c); toast(`Fiche : ${st}`); if (st === "Validé") onClose(); }} />
      </div>
    </Modal>
  );
}

const STATUTS_CAND: StatutCandidature[] = ["Envoyée", "Relancée", "Entretien", "Refusée", "Acceptée"];

function CrmModal({ etudiantId, onClose }: { etudiantId: string | null; onClose: () => void }) {
  const s = useAppState();
  const e = s.etudiants.find((x) => x.id === etudiantId);
  if (!e) return null;
  const cs = s.candidatures.filter((c) => c.etudiantId === e.id).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <Modal open onClose={onClose} size="lg" title={`Suivi des candidatures — ${e.prenom} ${e.nom}`}>
      <div className="mb-3 flex flex-wrap gap-2">
        {STATUTS_CAND.map((st) => <Badge key={st}>{st} : {cs.filter((c) => c.statut === st).length}</Badge>)}
      </div>
      {cs.length === 0 ? <EmptyState title="Aucune candidature" /> : (
        <table className="min-w-full text-sm">
          <thead className="text-left text-xs uppercase text-slate-500"><tr><th className="py-2">Organisation</th><th>Type</th><th>Canal</th><th>Date</th><th>Relances</th><th>Statut</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {cs.map((c) => (
              <tr key={c.id}>
                <td className="py-2 font-medium">{c.entreprise}<span className="block text-xs font-normal text-slate-500">{c.ville}</span></td>
                <td className="text-xs">{c.typeStructure}</td><td className="text-xs">{c.canal}</td><td className="text-xs">{formatDate(c.date)}</td>
                <td><Button size="sm" variant="ghost" icon={PhoneCall} onClick={() => actions.relancerCandidature(c.id)}>{c.relances}</Button></td>
                <td><StatutBadge statut={c.statut} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Modal>
  );
}
