"use client";
import { useMemo, useState } from "react";
import { MapPin, Wand2, ClipboardList, Printer, UserCheck, CalendarCheck, AlertTriangle, CheckCircle2, Pencil, Plus, Trash2, RotateCcw, BookOpen } from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import { getStatutCloud } from "@/lib/cloud";
import { CONSIGNES_VISITE_DEFAUT, chargeVisites, etatConvention, consignesVisite, formatDate, parametresDe, promoLabel, repartitionVisites, stagesAVisiter, today } from "@/lib/rules";
import type { AppState, AppreciationVisite, CompteRenduVisite, ModeVisite, Stage, StatutVisite } from "@/lib/types";
import { imprimerModale } from "@/components/shared";
import { Avatar, Badge, Button, Callout, Card, Checkbox, Field, FilterChips, Hypothese, Input, Modal, PageHeader, ProgressBar, SearchInput, Select, StatCard, Textarea, toast, cx } from "@/components/ui";

const MODES: ModeVisite[] = ["Sur place", "Visioconférence", "Téléphone"];
const APPRECIATIONS: AppreciationVisite[] = ["Très satisfaisant", "Satisfaisant", "À améliorer", "Insuffisant"];
const toneStatut: Record<StatutVisite, "slate" | "sky" | "emerald" | "rose"> = { "À planifier": "slate", Planifiée: "sky", Effectuée: "emerald", Annulée: "rose" };
type Filtre = "tous" | "sans" | "planifiees" | "effectuees" | "alertes" | "miennes";

const statutDe = (st: Stage): StatutVisite => st.visite?.statut ?? "À planifier";
const nomEns = (s: AppState, id?: string) => { const t = s.enseignants.find((x) => x.id === id); return t ? `${t.prenom} ${t.nom}` : ""; };

export default function VisitesStage() {
  const s = useAppState();
  const p = parametresDe(s);
  const [q, setQ] = useState("");
  const [f, setF] = useState<Filtre>("tous");
  const [apercu, setApercu] = useState(false);
  const [fiche, setFiche] = useState<string | null>(null);
  const [consignesOuvertes, setConsignesOuvertes] = useState(false);

  const cloud = getStatutCloud();
  const moi = cloud.etat === "pret" && cloud.compte?.type === "enseignant" ? cloud.compte.ref_id : undefined;
  const stages = stagesAVisiter(s);
  const propositions = useMemo(() => repartitionVisites(s), [s]);
  const sansProf = stages.filter((st) => !st.visite?.enseignantId && statutDe(st) !== "Annulée");
  const effectuees = stages.filter((st) => statutDe(st) === "Effectuée");
  const alertes = stages.filter((st) => st.visite?.compteRendu?.alerte);
  const etu = (st: Stage) => s.etudiants.find((e) => e.id === st.etudiantId);

  const liste = stages
    .filter((st) => f === "tous" || (f === "sans" ? !st.visite?.enseignantId && statutDe(st) !== "Annulée" : f === "planifiees" ? statutDe(st) === "Planifiée" : f === "effectuees" ? statutDe(st) === "Effectuée" : f === "alertes" ? !!st.visite?.compteRendu?.alerte : st.visite?.enseignantId === moi))
    .filter((st) => { const e = etu(st); return !q || `${e?.prenom} ${e?.nom} ${st.entreprise} ${st.ville} ${nomEns(s, st.visite?.enseignantId)}`.toLowerCase().includes(q.toLowerCase()); })
    .sort((a, b) => (a.visite?.date ?? a.dateDebut).localeCompare(b.visite?.date ?? b.dateDebut));

  const choisirProf = (st: Stage, id: string) => { actions.majVisite(st.id, { enseignantId: id || undefined, ...(id ? {} : { statut: "À planifier" as const }) }); toast(id ? `Visite confiée à ${nomEns(s, id)}` : "Professeur retiré"); };

  return (
    <div>
      <PageHeader eyebrow="Suivi des stages" icon={MapPin} title="Visites de stage"
        subtitle="Répartition des visites entre les professeurs, planification, consignes et compte rendu de visite. Les visites concernent les stages de DCG 1 et de DCG 2."
        actions={<>
          <Button variant="secondary" icon={BookOpen} onClick={() => setConsignesOuvertes(true)}>Consignes du visiteur</Button>
          <Button icon={Wand2} disabled={!propositions.length} onClick={() => setApercu(true)}>Répartir automatiquement ({propositions.length})</Button>
        </>} />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={MapPin} label="Stages à visiter" value={stages.filter((st) => statutDe(st) !== "Annulée").length} hint="DCG 1 et DCG 2" />
        <StatCard icon={UserCheck} tone={sansProf.length ? "amber" : "emerald"} label="Sans professeur" value={sansProf.length} hint="à répartir" />
        <StatCard icon={CheckCircle2} tone="emerald" label="Visites effectuées" value={effectuees.length} hint="avec compte rendu" />
        <StatCard icon={AlertTriangle} tone={alertes.length ? "rose" : "slate"} label="Alertes" value={alertes.length} hint="signalées par le visiteur" />
      </div>

      <Card title="Répartition par professeur" icon={UserCheck} padded={false}
        actions={<div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">Maximum par professeur
          <label className="inline-flex min-h-6 items-center gap-1.5"><input type="checkbox" className="h-4 w-4" checked={p.visites.maxParEnseignant === 0} onChange={(e) => actions.majParametres((x) => { x.visites.maxParEnseignant = e.target.checked ? 0 : 6; })} />Sans limite</label>
          {p.visites.maxParEnseignant > 0 && <Input type="number" min={1} className="w-20" value={p.visites.maxParEnseignant} aria-label="Nombre maximal de visites par professeur" onChange={(e) => actions.majParametres((x) => { x.visites.maxParEnseignant = Math.max(1, Math.round(Number(e.target.value) || 1)); })} />}</div>}>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-5 py-2.5">Professeur</th><th className="w-64 px-3 py-2.5">Visites confiées</th><th className="px-3 py-2.5">Effectuées</th><th className="px-3 py-2.5">Villes</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {s.enseignants.map((t) => {
                const n = chargeVisites(s, t.id);
                const siennes = stages.filter((st) => st.visite?.enseignantId === t.id && statutDe(st) !== "Annulée");
                const max = p.visites.maxParEnseignant;
                return (
                  <tr key={t.id}>
                    <td className="px-5 py-3"><div className="flex items-center gap-2"><Avatar prenom={t.prenom} nom={t.nom} /><div><p className="font-medium">{t.prenom} {t.nom}{t.id === moi && <Badge tone="indigo" className="ml-1">Vous</Badge>}</p><p className="text-xs text-slate-500">{t.fonction}</p></div></div></td>
                    <td className="px-3 py-3"><div className="mb-1 flex justify-between text-xs"><span className="font-semibold">{n}{max ? ` / ${max}` : ""} visite(s)</span>{max > 0 && n >= max && <Badge tone="rose">Complet</Badge>}</div>{max > 0 && <ProgressBar value={n} max={max} size="sm" tone={n >= max ? "rose" : n / max > 0.7 ? "amber" : "emerald"} />}</td>
                    <td className="px-3 py-3 text-xs">{siennes.filter((st) => statutDe(st) === "Effectuée").length}</td>
                    <td className="px-3 py-3 text-xs text-slate-600">{[...new Set(siennes.map((st) => st.ville).filter(Boolean))].join(", ") || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="mt-6" title="Visites" icon={CalendarCheck} padded={false} subtitle="Le tuteur pédagogique de l'élève (★) est proposé comme visiteur par défaut : un seul enseignant référent par élève, modifiable"
        actions={<><FilterChips value={f} onChange={setF} options={[
          { value: "tous", label: "Toutes", count: stages.length },
          { value: "sans", label: "Sans professeur", count: sansProf.length },
          { value: "planifiees", label: "Planifiées", count: stages.filter((st) => statutDe(st) === "Planifiée").length },
          { value: "effectuees", label: "Effectuées", count: effectuees.length },
          ...(alertes.length ? [{ value: "alertes" as const, label: "Alertes", count: alertes.length }] : []),
          ...(moi ? [{ value: "miennes" as const, label: "Mes visites", count: stages.filter((st) => st.visite?.enseignantId === moi).length }] : []),
        ]} /><SearchInput value={q} onChange={setQ} placeholder="Élève, entreprise, ville…" /></>}>
        {liste.length === 0 ? <p className="px-5 py-8 text-center text-sm text-slate-500">Aucune visite dans ce filtre. Les visites apparaissent dès qu&apos;un stage de DCG 1 ou DCG 2 est enregistré.</p> : (
          <div className="sm:overflow-x-auto" tabIndex={0} role="region" aria-label="Liste des visites">
            <table className="min-w-full text-sm max-sm:block">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 max-sm:hidden"><tr><th className="px-5 py-2.5">Élève</th><th className="px-3 py-2.5">Entreprise et période</th><th className="px-3 py-2.5">Professeur visiteur</th><th className="px-3 py-2.5">Date, heure et mode</th><th className="px-3 py-2.5">Statut</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody className="divide-y divide-slate-100 max-sm:block">
                {liste.map((st) => {
                  const e = etu(st); const v = st.visite; const statut = statutDe(st);
                  const horsPeriode = v?.date && (v.date < st.dateDebut || v.date > st.dateFin);
                  return (
                    <tr key={st.id} className={cx("max-sm:block max-sm:space-y-1 max-sm:py-3 [&>td]:max-sm:block [&>td]:max-sm:px-4 [&>td]:max-sm:py-1", statut === "Annulée" && "text-slate-500")}>
                      <td className="px-5 py-2.5"><p className="font-medium">{e ? `${e.prenom} ${e.nom}` : "—"}</p><Badge tone="indigo">{promoLabel(st.niveau)}</Badge></td>
                      <td className="px-3 py-2.5"><p>{st.entreprise}</p><p className="text-xs text-slate-500">{st.ville}</p><p className="text-xs text-slate-500">{formatDate(st.dateDebut)} → {formatDate(st.dateFin)}</p></td>
                      <td className="px-3 py-2.5">
                        <Select aria-label="Professeur visiteur" className="min-w-[12rem]" value={v?.enseignantId ?? ""} disabled={statut === "Effectuée"} onChange={(ev) => choisirProf(st, ev.target.value)}>
                          <option value="">— Non attribué —</option>
                          {s.enseignants.map((t) => { const n = chargeVisites(s, t.id); const plein = p.visites.maxParEnseignant > 0 && n >= p.visites.maxParEnseignant && v?.enseignantId !== t.id; return <option key={t.id} value={t.id} disabled={plein}>{t.prenom} {t.nom} ({n}){e?.tuteurPedagogiqueId === t.id ? " ★" : ""}</option>; })}
                        </Select>
                        {!v?.enseignantId && e?.tuteurPedagogiqueId && statut !== "Annulée" && s.enseignants.some((t) => t.id === e.tuteurPedagogiqueId) && (
                          <button type="button" className="mt-1 block min-h-6 text-left text-xs font-medium text-indigo-700 hover:underline" onClick={() => choisirProf(st, e.tuteurPedagogiqueId!)}>Confier à {nomEns(s, e.tuteurPedagogiqueId)} (tuteur pédagogique)</button>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap gap-1 sm:min-w-[15rem]">
                          <Input type="date" aria-label="Date de visite" className="w-36" value={v?.date ?? ""} disabled={statut === "Effectuée"} onChange={(ev) => actions.majVisite(st.id, { date: ev.target.value || undefined })} />
                          <Input type="time" aria-label="Heure de visite" className="w-24" value={v?.heure ?? ""} disabled={statut === "Effectuée"} onChange={(ev) => actions.majVisite(st.id, { heure: ev.target.value || undefined })} />
                          <Select aria-label="Mode de visite" className="w-full sm:w-[15rem]" value={v?.mode ?? "Sur place"} disabled={statut === "Effectuée"} onChange={(ev) => actions.majVisite(st.id, { mode: ev.target.value as ModeVisite })}>{MODES.map((m) => <option key={m} value={m}>{m}</option>)}</Select>
                        </div>
                        {horsPeriode && <p className="mt-1 text-xs text-amber-700">En dehors de la période du stage</p>}
                      </td>
                      <td className="px-3 py-2.5"><Badge tone={toneStatut[statut]}>{statut}</Badge>{v?.compteRendu?.alerte && <Badge tone="rose" icon={AlertTriangle} className="ml-1">Alerte</Badge>}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right max-sm:text-left">
                        <Button size="sm" variant={statut === "Effectuée" ? "ghost" : "secondary"} icon={ClipboardList} onClick={() => setFiche(st.id)}>{statut === "Effectuée" ? "Compte rendu" : "Fiche de visite"}</Button>
                        {statut !== "Effectuée" && <Button size="sm" variant="ghost" onClick={() => { actions.majVisite(st.id, { statut: statut === "Annulée" ? (v?.date && v.enseignantId ? "Planifiée" : "À planifier") : "Annulée" }); toast(statut === "Annulée" ? "Visite rétablie" : "Visite annulée", "info"); }}>{statut === "Annulée" ? "Rétablir" : "Annuler"}</Button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ConsignesCard s={s} />

      <Modal open={apercu} onClose={() => setApercu(false)} size="lg" title="Aperçu de la répartition automatique"
        footer={<><Button variant="secondary" onClick={() => setApercu(false)}>Annuler</Button><Button icon={Wand2} disabled={!propositions.length} onClick={() => { const r = actions.repartirVisites(); toast(`${r.length} visite(s) réparties`); setApercu(false); }}>Appliquer {propositions.length} attribution(s)</Button></>}>
        <Callout>Pour chaque stage sans professeur, par date de début : le tuteur pédagogique de l&apos;élève s&apos;il en a un ; sinon un professeur qui visite déjà une entreprise de la même ville, pour regrouper les déplacements, tant que sa charge reste proche de la moyenne ; sinon le professeur qui a le moins de visites.{p.visites.maxParEnseignant > 0 && ` Aucun professeur ne dépasse ${p.visites.maxParEnseignant} visites.`}</Callout>
        <table className="mt-4 min-w-full text-sm">
          <thead className="text-left text-xs uppercase text-slate-500"><tr><th className="py-2">Élève</th><th>Entreprise</th><th>Professeur proposé</th><th>Motif</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {propositions.map((r) => { const st = s.stages.find((x) => x.id === r.stageId)!; const e = etu(st); return <tr key={r.stageId}><td className="py-2 font-medium">{e?.prenom} {e?.nom}</td><td className="text-xs">{st.entreprise}<span className="block text-slate-500">{st.ville}</span></td><td>{nomEns(s, r.enseignantId)}</td><td className="text-xs text-slate-500">{r.raison}</td></tr>; })}
          </tbody>
        </table>
        {propositions.length < sansProf.length && <div className="mt-3"><Callout tone="amber">{sansProf.length - propositions.length} visite(s) ne peuvent pas être réparties : tous les professeurs ont atteint le maximum.</Callout></div>}
      </Modal>

      {fiche && <FicheVisite s={s} stageId={fiche} onClose={() => setFiche(null)} />}
      {consignesOuvertes && (
        <Modal open onClose={() => setConsignesOuvertes(false)} size="lg" title="Consignes du professeur visiteur"
          footer={<><Button variant="secondary" icon={Printer} onClick={imprimerModale}>Imprimer</Button><Button onClick={() => setConsignesOuvertes(false)}>Fermer</Button></>}>
          <ListeConsignes s={s} />
        </Modal>
      )}
    </div>
  );
}

function ListeConsignes({ s }: { s: AppState }) {
  return (
    <ol className="space-y-3">
      {consignesVisite(s).map((c, i) => (
        <li key={i} className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700">{i + 1}</span>
          <div><p className="text-sm font-semibold text-slate-800">{c.titre}</p><p className="text-sm text-slate-600">{c.texte}</p></div></li>
      ))}
    </ol>
  );
}

function ConsignesCard({ s }: { s: AppState }) {
  const [edition, setEdition] = useState(false);
  const [brouillon, setBrouillon] = useState(consignesVisite(s));
  const commencer = () => { setBrouillon(structuredClone(consignesVisite(s))); setEdition(true); };
  const enregistrer = () => {
    const propres = brouillon.map((c) => ({ titre: c.titre.trim(), texte: c.texte.trim() })).filter((c) => c.titre || c.texte);
    actions.majParametres((x) => { x.visites.consignes = propres; });
    setEdition(false); toast("Consignes enregistrées");
  };
  return (
    <Card className="mt-6" title="Consignes pour le professeur qui effectue la visite" icon={BookOpen}
      subtitle="Remises avec chaque fiche de visite. Adaptez-les aux pratiques de l'établissement."
      actions={edition ? <><Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => setBrouillon(structuredClone(CONSIGNES_VISITE_DEFAUT))}>Consignes par défaut</Button><Button size="sm" variant="secondary" onClick={() => setEdition(false)}>Annuler</Button><Button size="sm" onClick={enregistrer}>Enregistrer</Button></> : <Button size="sm" variant="secondary" icon={Pencil} onClick={commencer}>Modifier</Button>}>
      {!edition ? <><ListeConsignes s={s} /><div className="mt-4"><Hypothese texte="Trame proposée par l'application : à valider par l'équipe pédagogique" /></div></> : (
        <div className="space-y-3">
          {brouillon.map((c, i) => (
            <div key={i} className="flex gap-2 rounded-lg border border-slate-200 p-3">
              <span className="mt-2 text-xs font-semibold text-slate-500">{i + 1}</span>
              <div className="flex-1 space-y-2">
                <Input aria-label={`Titre de la consigne ${i + 1}`} value={c.titre} onChange={(e) => setBrouillon(brouillon.map((x, k) => k === i ? { ...x, titre: e.target.value } : x))} />
                <Textarea aria-label={`Texte de la consigne ${i + 1}`} value={c.texte} onChange={(e) => setBrouillon(brouillon.map((x, k) => k === i ? { ...x, texte: e.target.value } : x))} />
              </div>
              <Button size="sm" variant="ghost" icon={Trash2} aria-label={`Supprimer la consigne ${i + 1}`} onClick={() => setBrouillon(brouillon.filter((_, k) => k !== i))} />
            </div>
          ))}
          <Button size="sm" variant="secondary" icon={Plus} onClick={() => setBrouillon([...brouillon, { titre: "", texte: "" }])}>Ajouter une consigne</Button>
        </div>
      )}
    </Card>
  );
}

function FicheVisite({ s, stageId, onClose }: { s: AppState; stageId: string; onClose: () => void }) {
  const st = s.stages.find((x) => x.id === stageId)!;
  const e = s.etudiants.find((x) => x.id === st.etudiantId);
  const tut = s.tuteurs.find((t) => t.id === st.tuteurId);
  const v = st.visite;
  const cloud = getStatutCloud();
  const auteur = nomEns(s, v?.enseignantId) || (cloud.etat === "pret" ? cloud.email : "Équipe pédagogique");
  const vide: CompteRenduVisite = { date: v?.date ?? today(), personnesRencontrees: tut ? `${tut.prenom} ${tut.nom} (${tut.fonction}), ${e?.prenom ?? ""}` : "", accueil: "Satisfaisant", missionsConformes: true, missionsObservees: "", posture: "", lienUE13: "", pointsVigilance: "", alerte: false, suite: "", redigePar: auteur, redigeLe: "" };
  const [cr, setCr] = useState<CompteRenduVisite>(v?.compteRendu ?? vide);
  const [edition, setEdition] = useState(!v?.compteRendu);
  const set = <K extends keyof CompteRenduVisite>(k: K, val: CompteRenduVisite[K]) => setCr({ ...cr, [k]: val });
  const ok = cr.date && cr.personnesRencontrees.trim() && cr.missionsObservees.trim();
  const enregistrer = () => { actions.enregistrerCompteRendu(st.id, { ...cr, redigeLe: new Date().toISOString() }); setEdition(false); toast("Compte rendu enregistré : visite effectuée"); };
  const lien = st.niveau === "DCG1" ? "Situation de communication repérée pour la fiche d'observation (DCG 1)" : "Lien avec la problématique du rapport et accès aux informations (DCG 2)";

  return (
    <Modal open onClose={onClose} size="xl" title={<span className="flex items-center gap-2">Visite de stage — {e?.prenom} {e?.nom} <Badge tone="indigo">{promoLabel(st.niveau)}</Badge></span>}
      footer={<><Button variant="secondary" icon={Printer} onClick={imprimerModale}>Imprimer</Button>{edition ? <Button icon={CheckCircle2} disabled={!ok} onClick={enregistrer}>Enregistrer le compte rendu</Button> : <Button variant="secondary" icon={Pencil} onClick={() => setEdition(true)}>Modifier le compte rendu</Button>}<Button variant="ghost" onClick={onClose}>Fermer</Button></>}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-slate-200 p-4 text-sm">
          <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Stage</p>
          <p className="font-medium">{st.entreprise}, {st.ville}</p>
          <p className="text-slate-600">Du {formatDate(st.dateDebut)} au {formatDate(st.dateFin)} ({st.semaines} semaines)</p>
          <p className="mt-2 text-slate-600"><b>Missions prévues :</b> {st.missions || "—"}</p>
          <p className="mt-2 text-slate-600"><b>Convention :</b> {etatConvention(st)}</p>
        </div>
        <div className="rounded-lg border border-slate-200 p-4 text-sm">
          <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Visite</p>
          <p><b>Professeur :</b> {nomEns(s, v?.enseignantId) || "non attribué"}</p>
          <p><b>Date :</b> {v?.date ? `${formatDate(v.date)}${v.heure ? ` à ${v.heure}` : ""}` : "à fixer"} · {v?.mode ?? "Sur place"}</p>
          <p className="mt-2"><b>Tuteur entreprise :</b> {tut ? `${tut.prenom} ${tut.nom}, ${tut.fonction}` : "non renseigné"}</p>
          {tut && <p className="text-slate-600">{tut.telephone}{tut.telephone && tut.email ? " · " : ""}{tut.email}</p>}
          <p className="mt-2"><b>Élève :</b> {e?.prenom} {e?.nom}{e?.email && !e.email.endsWith("@a-completer.fr") ? ` · ${e.email}` : ""}</p>
        </div>
      </div>

      <details className="mt-4 rounded-lg border border-slate-200 p-4" open={!v?.compteRendu}>
        <summary className="cursor-pointer text-sm font-semibold text-slate-800">Consignes du professeur visiteur</summary>
        <div className="mt-3"><ListeConsignes s={s} /></div>
      </details>

      <div className="mt-4 rounded-lg border border-slate-200 p-4">
        <p className="mb-3 text-sm font-semibold text-slate-800">Compte rendu de visite</p>
        {!edition && v?.compteRendu ? (
          <dl className="grid gap-3 text-sm md:grid-cols-2">
            <div><dt className="text-xs text-slate-500">Date de la visite</dt><dd>{formatDate(cr.date)} · {v.mode}</dd></div>
            <div><dt className="text-xs text-slate-500">Personnes rencontrées</dt><dd>{cr.personnesRencontrees}</dd></div>
            <div><dt className="text-xs text-slate-500">Accueil et encadrement</dt><dd>{cr.accueil}</dd></div>
            <div><dt className="text-xs text-slate-500">Missions conformes à la convention</dt><dd>{cr.missionsConformes ? "Oui" : <span className="text-rose-600">Non</span>}</dd></div>
            <div className="md:col-span-2"><dt className="text-xs text-slate-500">Missions observées</dt><dd className="whitespace-pre-line">{cr.missionsObservees}</dd></div>
            <div className="md:col-span-2"><dt className="text-xs text-slate-500">Posture et communication professionnelle</dt><dd className="whitespace-pre-line">{cr.posture || "—"}</dd></div>
            <div className="md:col-span-2"><dt className="text-xs text-slate-500">{lien}</dt><dd className="whitespace-pre-line">{cr.lienUE13 || "—"}</dd></div>
            <div className="md:col-span-2"><dt className="text-xs text-slate-500">Points de vigilance</dt><dd className="whitespace-pre-line">{cr.pointsVigilance || "—"}{cr.alerte && <Badge tone="rose" icon={AlertTriangle} className="ml-2">Alerte transmise à la coordination</Badge>}</dd></div>
            <div className="md:col-span-2"><dt className="text-xs text-slate-500">Suite à donner</dt><dd className="whitespace-pre-line">{cr.suite || "—"}</dd></div>
            <p className="text-xs text-slate-500 md:col-span-2">Rédigé par {cr.redigePar}{cr.redigeLe ? ` le ${formatDate(cr.redigeLe.slice(0, 10))}` : ""}</p>
          </dl>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Date de la visite *"><Input type="date" value={cr.date} onChange={(ev) => set("date", ev.target.value)} /></Field>
            <Field label="Personnes rencontrées *"><Input value={cr.personnesRencontrees} onChange={(ev) => set("personnesRencontrees", ev.target.value)} /></Field>
            <Field label="Accueil et encadrement"><Select value={cr.accueil} onChange={(ev) => set("accueil", ev.target.value as AppreciationVisite)}>{APPRECIATIONS.map((a) => <option key={a}>{a}</option>)}</Select></Field>
            <div className="flex items-end pb-2"><Checkbox checked={cr.missionsConformes} onChange={(b) => set("missionsConformes", b)} label="Missions conformes à la convention" /></div>
            <div className="md:col-span-2"><Field label="Missions observées *"><Textarea value={cr.missionsObservees} onChange={(ev) => set("missionsObservees", ev.target.value)} placeholder="Tâches réellement confiées, outils utilisés, degré d'autonomie" /></Field></div>
            <div className="md:col-span-2"><Field label="Posture et communication professionnelle"><Textarea value={cr.posture} onChange={(ev) => set("posture", ev.target.value)} placeholder="Assiduité, relations avec l'équipe et les clients, écrits professionnels" /></Field></div>
            <div className="md:col-span-2"><Field label={lien}><Textarea value={cr.lienUE13} onChange={(ev) => set("lienUE13", ev.target.value)} /></Field></div>
            <div className="md:col-span-2"><Field label="Points de vigilance"><Textarea value={cr.pointsVigilance} onChange={(ev) => set("pointsVigilance", ev.target.value)} /></Field></div>
            <div className="md:col-span-2"><Checkbox checked={cr.alerte} onChange={(b) => set("alerte", b)} label="Alerte : situation à traiter par la coordination UE 13 (missions non conformes, absence d'encadrement, difficulté grave)" /></div>
            <div className="md:col-span-2"><Field label="Suite à donner"><Textarea value={cr.suite} onChange={(ev) => set("suite", ev.target.value)} placeholder="Points à travailler avec l'élève, contact à reprendre avec le tuteur…" /></Field></div>
          </div>
        )}
      </div>
    </Modal>
  );
}
