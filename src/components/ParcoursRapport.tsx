"use client";
// Parcours du rapport, une page par année : /equipe/dcg2 et /equipe/dcg3 (décision de Hamdi, 04/12/2026).
import { useEffect, useState } from "react";
import { FileText, Lightbulb, ShieldCheck, Eye, CheckCircle2, XCircle, Star, RotateCcw, MessagesSquare, UserCog, ExternalLink } from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import { REGLES, renvoieAUE13, pagination, conformiteSIEC, libelleUE, promoLabel, ficheRequise, formatDate, etapeProblematique, pisteChoisie, ETAPES_PROBLEMATIQUE, versionsAnnee, libelleVersion } from "@/lib/rules";
import { ouvrirDocument } from "@/lib/documents";
import { LienDocument } from "@/components/Depot";
import type { Etudiant, StatutInscription } from "@/lib/types";
import { Badge, Button, Card, PageHeader, SearchInput, StatutBadge, Tabs, Modal, toast, Callout, Select, EmptyState, cx } from "@/components/ui";
import { DossierEtudiantModal, FicheObservationView, ValidationControl, JaugeSemaines } from "@/components/shared";
import { BadgeAlternant } from "@/components/Alternance";
import { FicheObservationModal } from "@/components/FicheObservationModal";
import { ValidationPlanProblematique } from "@/components/FicheProblematique";
import { avancementFicheProblematique } from "@/lib/ficheProblematique";

type Onglet = "redaction" | "pb" | "conformite" | "entrants";
const dcg3Init = (p: string) => p === "DCG3";
/** Ordre d'affichage des élèves dans l'onglet problématiques : ce qui attend l'équipe d'abord */
const PRIORITE_ETAPE: Record<string, number> = { "Plan déposé": 0, "Pistes proposées": 1, "Plan à revoir": 2, "Piste retenue": 3, "Pistes à proposer": 4, "Plan validé": 5 };
const STATUTS: StatutInscription[] = ["Inscrit cursus complet", "Dispensé BTS CG", "Admis parallèle - Rattrapage P1/P2"];

/** Parcours d'une année du rapport : DCG 2 (Parties 1 et 2, problématique) ou DCG 3 (Partie 3, conformité, statuts) */
export function ParcoursRapport({ promo }: { promo: "DCG2" | "DCG3" }) {
  const s = useAppState();
  const [tab, setTab] = useState<Onglet>("redaction");
  const [q, setQ] = useState("");
  const [dossier, setDossier] = useState<string | null>(null);
  const [partie, setPartie] = useState<{ id: string; p: "partie1" | "partie2" | "partie3" } | null>(null);
  const [onlyKo, setOnlyKo] = useState(false);
  const [fiche, setFiche] = useState<string | null>(null);
  // Lien direct vers un onglet (ex. « Plans de la Partie 3 à valider » depuis le tableau de bord)
  useEffect(() => { const o = new URLSearchParams(window.location.search).get("onglet"); if (o === "pb" || o === "redaction" || (dcg3Init(promo) && (o === "conformite" || o === "entrants"))) setTab(o as Onglet); }, [promo]);

  const dcg3 = promo === "DCG3";
  const base = s.etudiants.filter((e) => e.promo === promo)
    .filter((e) => !q || `${e.prenom} ${e.nom}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageHeader eyebrow="Parcours étudiants" icon={FileText} title={`Parcours ${promoLabel(promo)}`}
        subtitle={`${dcg3 ? "Partie 3, assemblage du rapport, contrôle avant inscription SIEC / Cyclades et statuts des entrants directs." : "Parties 1 et 2 du rapport et choix de la problématique de la Partie 3."} Rapport de ${REGLES.pagesMaxTotal} pages maximum hors annexes et bibliographie : Partie 1 ≤ ${REGLES.pagesMaxP1} p., Partie 2 ≤ ${REGLES.pagesMaxP2} p., Partie 3 de ${REGLES.pagesMinP3} à ${REGLES.pagesMaxP3} p.`} />
      <Tabs active={tab} onChange={setTab} tabs={dcg3 ? [
        { id: "redaction", label: "Suivi Parties 1 / 2 / 3", icon: FileText },
        { id: "pb", label: "Problématiques", icon: Lightbulb },
        { id: "conformite", label: "Contrôle pré-SIEC / Cyclades", icon: ShieldCheck },
        { id: "entrants", label: "Statuts d'inscription", icon: UserCog },
      ] : [
        { id: "redaction", label: "Suivi Parties 1 et 2", icon: FileText },
        { id: "pb", label: "Pistes de problématiques", icon: Lightbulb },
      ]} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-600">{base.length} étudiant{base.length > 1 ? "s" : ""} en {promoLabel(promo)}</p>
        <div className="sm:w-72"><SearchInput value={q} onChange={setQ} /></div>
      </div>

      {tab === "redaction" && (
        <Card padded={false}>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr><th className="px-5 py-2.5">Étudiant</th>{!dcg3 && <th className="px-3 py-2.5">Fiche (stage DCG 1)</th>}<th className="px-3 py-2.5">Partie 1 (≤ {REGLES.pagesMaxP1})</th><th className="px-3 py-2.5">Partie 2 (≤ {REGLES.pagesMaxP2})</th>{dcg3 && <th className="px-3 py-2.5">Partie 3 ({REGLES.pagesMinP3}–{REGLES.pagesMaxP3})</th>}<th className="px-3 py-2.5">Total (≤ {REGLES.pagesMaxTotal})</th><th><span className="sr-only">Actions</span></th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {base.map((e) => {
                  const pag = pagination(e);
                  const cell = (p: "partie1" | "partie2" | "partie3", pages: number, ok: boolean) => (
                    <button type="button" onClick={() => setPartie({ id: e.id, p })} className="flex items-center gap-1.5 rounded-md px-1 py-0.5 hover:bg-slate-100">
                      <StatutBadge statut={e.rapport[p].statut} />
                      <span className={cx("text-xs font-semibold", ok ? "text-slate-600" : "text-rose-600")}>{pages} p.</span>
                    </button>
                  );
                  return (
                    <tr key={e.id} className="hover:bg-slate-50">
                      <td className="px-5 py-2.5"><p className="font-medium">{e.prenom} {e.nom}<BadgeAlternant s={s} etudiantId={e.id} /></p></td>
                      {!dcg3 && <td className="px-3 py-2.5">{ficheRequise(e) ? <button type="button" data-testid={`fiche-${e.id}`} aria-label={`Fiche d'observation de ${e.prenom} ${e.nom}`} onClick={() => setFiche(e.id)} className="rounded-md px-1 py-0.5 hover:bg-slate-100"><StatutBadge statut={e.ficheObservation.statut} /></button> : <Badge tone="violet">Non requise</Badge>}</td>}
                      <td className="px-3 py-2.5">{cell("partie1", pag.p1, pag.okP1)}</td>
                      <td className="px-3 py-2.5">{cell("partie2", pag.p2, pag.okP2)}</td>
                      {dcg3 && <td className="px-3 py-2.5">{cell("partie3", pag.p3, pag.p3 === 0 ? pag.okP3 : pag.okP3 && pag.p3Plancher)}</td>}
                      <td className="px-3 py-2.5"><span className={cx("font-semibold", pag.okTotal ? "text-slate-700" : "text-rose-600")}>{pag.total}</span></td>
                      <td className="px-3 py-2.5 text-right"><Button size="sm" variant="ghost" icon={Eye} onClick={() => setDossier(e.id)}>Dossier</Button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "pb" && (
        <>
          <div className="mb-4"><Callout>
            Une seule progression par élève : <b>{ETAPES_PROBLEMATIQUE.slice(1).join(" → ")}</b>. Une piste « Recevable » peut être traitée ; la piste « Retenue » devient le sujet et ouvre la fiche « Thème et problématique ». Dès que le plan est déposé, les pistes sont figées et c&apos;est le plan que vous validez.
          </Callout></div>
          <div className="grid gap-4 lg:grid-cols-2">
          {[...base].sort((a, b) => PRIORITE_ETAPE[etapeProblematique(a)] - PRIORITE_ETAPE[etapeProblematique(b)]).map((e) => {
            const etape = etapeProblematique(e);
            const figees = !!e.ficheProblematique?.statutPlan;
            return (
            <Card key={e.id} id={`pistes-${e.id}`} title={`${e.prenom} ${e.nom}`} subtitle={`${promoLabel(e.promo)} · ${e.rapport.problematiques.length} / 3 pistes`}
              actions={<Badge tone={etape === "Plan validé" ? "emerald" : etape === "Plan déposé" || etape === "Pistes proposées" ? "amber" : etape === "Plan à revoir" ? "rose" : "slate"}>{etape}</Badge>}>
              {e.rapport.problematiques.length === 0 ? <p className="text-sm text-slate-500">Aucune piste déposée.</p> : figees ? (
                <details className="rounded-lg border border-slate-200 p-3">
                  <summary className="cursor-pointer text-sm text-slate-700">Pistes figées depuis le dépôt du plan ({e.rapport.problematiques.length})</summary>
                  <ul className="mt-2 space-y-1 text-sm">{e.rapport.problematiques.map((p) => <li key={p.id} className="flex items-start justify-between gap-2"><span className="text-slate-700">{p.intitule} <span className="text-xs text-slate-500">({p.ue})</span></span><StatutBadge statut={p.statut === "Validée" ? "Recevable" : p.statut} /></li>)}</ul>
                </details>
              ) : (
                <ul className="space-y-3">
                  {e.rapport.problematiques.map((p) => (
                    <li key={p.id} className={cx("rounded-lg border p-3", p.statut === "Retenue" ? "border-indigo-300 bg-indigo-50/50" : "border-slate-200")}>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-slate-800">{p.intitule}</p>
                        <StatutBadge statut={p.statut === "Validée" ? "Recevable" : p.statut} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">Rattachement : <Badge tone="sky">{p.ue} — {libelleUE(p.ue)}</Badge></p>
                      {p.statut !== "À revoir" && renvoieAUE13(p.ue, p.intitule) && <p className="mt-1 text-xs font-medium text-amber-700" data-testid="piste-ue13">Piste rattachée à l&apos;UE 13 : à faire revoir, le thème ne peut pas porter sur l&apos;UE 13 (réponse de l&apos;inspection, décembre 2026).</p>}
                      {p.commentaire && <p className="mt-1 text-xs italic text-amber-700">{p.commentaire}</p>}
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <Button size="sm" variant="primary" icon={Star} disabled={p.statut === "Retenue"} onClick={() => { actions.setStatutProblematique(e.id, p.id, "Retenue"); toast("Piste retenue : l'élève peut compléter sa fiche « Thème et problématique »"); }}>Retenir comme sujet</Button>
                        <Button size="sm" variant="valider" icon={CheckCircle2} disabled={p.statut === "Validée"} onClick={() => actions.setStatutProblematique(e.id, p.id, "Validée")}>Recevable</Button>
                        <Button size="sm" variant="revoir" icon={RotateCcw} onClick={() => { const c = window.prompt("Commentaire de reformulation :", p.commentaire ?? ""); if (c !== null) actions.setStatutProblematique(e.id, p.id, "À revoir", c); }}>À revoir</Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {e.ficheProblematique && !avancementFicheProblematique(e.ficheProblematique).vide && (
                <details className="mt-3 rounded-lg border border-slate-200 p-3" open={e.ficheProblematique.statutPlan === "Déposé"}>
                  <summary className="cursor-pointer text-sm font-semibold text-slate-800">Fiche « Thème et problématique » et plan {e.ficheProblematique.statutPlan ? `(${e.ficheProblematique.statutPlan.toLowerCase()})` : "(brouillon)"}</summary>
                  <div className="mt-3"><ValidationPlanProblematique e={e} /></div>
                </details>
              )}
              {!figees && pisteChoisie(e) && !e.ficheProblematique?.plan?.length && <p className="mt-3 text-xs text-slate-500">En attente : l&apos;élève complète sa fiche « Thème et problématique » et dépose son plan.</p>}
            </Card>
            );
          })}
          </div>
        </>
      )}

      {dcg3 && tab === "conformite" && (
        <>
          <div className="mb-3 flex items-center justify-between">
            <Callout icon={ShieldCheck}>Contrôle avant inscription SIEC / Cyclades : au moins {REGLES.semainesMinimum} semaines justifiées par des attestations vérifiées, lieux de stage recevables, pagination P1/P2/P3/Total, Annexe n° 1 « Usage de l'IA » au début du rapport, anonymisation, problématique validée et version définitive.</Callout>
          </div>
          <label className="mb-3 flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={onlyKo} onChange={(ev) => setOnlyKo(ev.target.checked)} className="rounded border-slate-300 text-indigo-600" /> Afficher uniquement les dossiers non conformes</label>
          <div className="grid gap-4 lg:grid-cols-2">
            {base.filter((e) => e.promo === "DCG3").filter((e) => !onlyKo || !conformiteSIEC(s, e).pret).map((e) => {
              const c = conformiteSIEC(s, e);
              return (
                <Card key={e.id} title={`${e.prenom} ${e.nom}`} subtitle={e.statutInscription}
                  actions={c.pret ? <Badge tone="emerald" icon={CheckCircle2}>Prêt SIEC</Badge> : <Badge tone="rose">{c.points.length - c.score} point(s) bloquant(s)</Badge>}>
                  <ul className="space-y-1.5">
                    {c.points.map((p) => (
                      <li key={p.id} className="flex items-start gap-2 text-sm">
                        {p.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />}
                        <span className={p.ok ? "text-slate-700" : "text-rose-700"}>{p.libelle}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    <Button size="sm" variant={e.rapport.annexeCharteIA ? "secondary" : "success"} onClick={() => actions.setConformite(e.id, { annexeCharteIA: !e.rapport.annexeCharteIA })}>{e.rapport.annexeCharteIA ? "Annuler vérif. annexe IA" : "Annexe IA vérifiée"}</Button>
                    <Button size="sm" variant={e.rapport.anonymisation ? "secondary" : "success"} onClick={() => actions.setConformite(e.id, { anonymisation: !e.rapport.anonymisation })}>{e.rapport.anonymisation ? "Annuler anonymisation" : "Anonymisation vérifiée"}</Button>
                    <Button size="sm" variant="ghost" icon={Eye} onClick={() => setDossier(e.id)}>Dossier</Button>
                  </div>
                </Card>
              );
            })}
          </div>
          {base.length === 0 && <EmptyState title="Aucun étudiant en DCG 3" />}
        </>
      )}

      {dcg3 && tab === "entrants" && (
        <Card title="Gestion des statuts d'inscription — entrants directs en DCG 3" padded={false}>
          <div className="p-5 pb-0"><Callout tone="amber" title="Hypothèses de paramétrage">« Dispensé BTS CG » crédite {REGLES.equivalenceBTSCG} semaines par équivalence et dispense de la fiche d&apos;observation DCG 1 ; « Admis parallèle – Rattrapage P1/P2 » impose un stage de mise à niveau et la production accélérée des Parties 1 et 2. À confirmer dans le texte officiel.</Callout></div>
          <table className="mt-4 min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-5 py-2.5">Étudiant</th><th className="px-3 py-2.5">Statut d&apos;inscription</th><th className="px-3 py-2.5">Semaines</th><th className="px-3 py-2.5">P1 / P2</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {s.etudiants.filter((e) => e.promo === "DCG3").map((e) => (
                <tr key={e.id}>
                  <td className="px-5 py-2.5 font-medium">{e.prenom} {e.nom}<BadgeAlternant s={s} etudiantId={e.id} /></td>
                  <td className="px-3 py-2.5"><Select value={e.statutInscription} onChange={(ev) => { actions.setStatutInscription(e.id, ev.target.value as StatutInscription); toast("Statut mis à jour"); }} className="max-w-xs">{STATUTS.map((x) => <option key={x}>{x}</option>)}</Select></td>
                  <td className="px-3 py-2.5"><JaugeSemaines s={s} e={e} compact /></td>
                  <td className="px-3 py-2.5"><StatutBadge statut={e.rapport.partie1.statut} /> <StatutBadge statut={e.rapport.partie2.statut} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <PartieModal sel={partie} onClose={() => setPartie(null)} />
      <DossierEtudiantModal s={s} etudiantId={dossier} onClose={() => setDossier(null)} />
      <FicheObservationModal etudiantId={fiche} onClose={() => setFiche(null)} />
    </div>
  );
}

function PartieModal({ sel, onClose }: { sel: { id: string; p: "partie1" | "partie2" | "partie3" } | null; onClose: () => void }) {
  const s = useAppState();
  const e: Etudiant | undefined = s.etudiants.find((x) => x.id === sel?.id);
  if (!sel || !e) return null;
  const part = e.rapport[sel.p];
  const titres = { partie1: `Partie 1 — Organisation et missions (≤ ${REGLES.pagesMaxP1} p.)`, partie2: `Partie 2 — Analyse d'une situation de communication (≤ ${REGLES.pagesMaxP2} p.)`, partie3: `Partie 3 — Problématique (${REGLES.pagesMinP3} à ${REGLES.pagesMaxP3} p.)` };
  const max = sel.p === "partie1" ? REGLES.pagesMaxP1 : sel.p === "partie2" ? REGLES.pagesMaxP2 : REGLES.pagesMaxP3;
  const horsNorme = part.pages > max || (sel.p === "partie3" && part.pages > 0 && part.pages < REGLES.pagesMinP3);
  return (
    <Modal open onClose={onClose} size="lg" title={`${e.prenom} ${e.nom} — ${titres[sel.p]}`}>
      <div className="space-y-4">
        <p className="text-sm text-slate-600">Pagination déclarée : <b className={horsNorme ? "text-rose-600" : ""}>{part.pages} pages</b>{e.rapport.versions.length > 0 && <> · dernière version : {e.rapport.versions[e.rapport.versions.length - 1].label} du {formatDate(e.rapport.versions[e.rapport.versions.length - 1].date)}</>}</p>
        {horsNorme && <Callout tone="rose">Pagination hors des limites de l'annexe 1 de l'arrêté.</Callout>}
        <RapportDepose e={e} />
        {sel.p === "partie2" && (
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-700"><MessagesSquare className="h-4 w-4 text-indigo-600" />Rappel : fiche d&apos;observation Com. Pro validée en DCG 1</p>
            {e.ficheObservation.statut === "Validé" ? <FicheObservationView fiche={e.ficheObservation} /> : <Callout tone="amber">{ficheRequise(e) ? `Fiche non validée (statut : ${e.ficheObservation.statut}).` : "Fiche non requise pour ce statut d'inscription (rattrapage / dispense)."}</Callout>}
          </div>
        )}
        <div className="border-t border-slate-100 pt-4">
          <ValidationControl statut={part.statut} commentaire={part.commentaire} onValidate={(st, c) => { actions.setPartie(e.id, sel.p, { statut: st, commentaire: c }); toast(`${titres[sel.p].split(" —")[0]} : ${st}`); }} />
        </div>
      </div>
    </Modal>
  );
}

/** Fichier du rapport déposé par l'étudiant : dernière version à ouvrir + versions précédentes (même mécanisme que « Rapports reçus ») */
function RapportDepose({ e }: { e: Etudiant }) {
  const annee = versionsAnnee(e);
  const versions = [...(annee.length > 0 ? annee : e.rapport.versions)].reverse();
  const derniere = versions[0];
  if (!derniere) return <Callout tone="amber">Aucun fichier de rapport déposé pour l&apos;instant.</Callout>;
  const precedentes = versions.slice(1);
  const nom = (v: typeof derniere) => `${libelleVersion(v.label, v.annee)} du ${formatDate(v.date)}`;
  const consultable = Boolean(derniere.chemin || derniere.lien);
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 text-sm">
          <p className="font-semibold text-slate-800">Rapport déposé</p>
          <p className="truncate text-slate-600">
            {derniere.faitEtValide ? <>{nom(derniere)} · remis hors SupStage</> : <>{nom(derniere)}{derniere.fichier && <> · {derniere.fichier}</>}</>}
          </p>
        </div>
        {!derniere.faitEtValide && (
          <Button icon={derniere.lien ? ExternalLink : FileText} disabled={!consultable}
            title={consultable ? "Ouvrir ou télécharger le fichier dans un nouvel onglet" : "Fichier non disponible"}
            onClick={() => void ouvrirDocument(derniere).then((err) => err && toast(err, "error"))}>
            Ouvrir le rapport
          </Button>
        )}
      </div>
      {precedentes.length > 0 && (
        <div className="mt-3 border-t border-slate-200 pt-2">
          <p className="mb-1 text-xs font-medium uppercase text-slate-500">Versions précédentes</p>
          <ul className="space-y-1 text-xs">
            {precedentes.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-x-2 text-slate-600">
                <span>{nom(v)}</span>
                {v.faitEtValide ? <span>· remise hors SupStage</span> : <LienDocument doc={v} />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
