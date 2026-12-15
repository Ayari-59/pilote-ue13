"use client";
import { useState } from "react";
import { Repeat, Plus, FileCheck2, AlertTriangle, CalendarClock, Users, MessagesSquare, Settings2 } from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import { getStatutCloud } from "@/lib/cloud";
import { ALTERNANCE_DEFAUT, estAlternant, profilAlternance, formatDate, libelleTuteur, parametresDe, promoLabel, prochainEntretien } from "@/lib/rules";
import type { EntretienSuivi } from "@/lib/types";
import { Badge, Button, Callout, Card, EmptyState, Field, FilterChips, Hypothese, Input, Modal, PageHeader, SearchInput, Select, StatCard, toast } from "@/components/ui";
import { BadgeConvention, ValidationManuellePanel } from "@/components/Convention";
import { FicheContrat, FormEntretien, ListeEntretiens, ProchainEntretien, nomEnseignant } from "@/components/Alternance";
import { StageFormModal } from "@/components/StageFormModal";

type Filtre = "tous" | "sans-contrat" | "a-valider" | "retard" | "termines";

export default function Alternance() {
  const s = useAppState();
  const [f, setF] = useState<Filtre>("tous");
  const [q, setQ] = useState("");
  const [voir, setVoir] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [etu, setEtu] = useState("");
  const [form, setForm] = useState<string | null>(null);
  const [reglages, setReglages] = useState(false);

  const contrats = s.stages.filter((st) => st.contrat).sort((a, b) => a.dateFin.localeCompare(b.dateFin) * -1);
  // profil « alternant » fixé sur la fiche élève : ceux qui n'ont pas encore de contrat apparaissent aussi
  const alternants = s.etudiants.filter((e) => estAlternant(s, e.id));
  const sansContrat = alternants.filter((e) => !contrats.some((st) => st.etudiantId === e.id));
  const enRetard = (id: string) => { const st = s.stages.find((x) => x.id === id)!; return !!prochainEntretien(s, st)?.retard && st.dateDebut <= new Date().toISOString().slice(0, 10); };
  const termine = (id: string) => (s.stages.find((x) => x.id === id)?.dateFin ?? "") < new Date().toISOString().slice(0, 10);
  const nAValider = contrats.filter((st) => !st.conventionManuelle).length;
  const nRetard = contrats.filter((st) => enRetard(st.id)).length;
  const nTermines = contrats.filter((st) => termine(st.id)).length;
  const nomEtu = (id: string) => { const e = s.etudiants.find((x) => x.id === id); return e ? `${e.prenom} ${e.nom}` : "—"; };
  const liste = contrats
    .filter((st) => f !== "sans-contrat")
    .filter((st) => f === "tous" || (f === "a-valider" ? !st.conventionManuelle : f === "retard" ? enRetard(st.id) : termine(st.id)))
    .filter((st) => !q || `${nomEtu(st.etudiantId)} ${st.entreprise}`.toLowerCase().includes(q.toLowerCase()));
  const stVoir = s.stages.find((x) => x.id === voir);
  const etuForm = s.etudiants.find((x) => x.id === form);

  return (
    <div>
      <PageHeader eyebrow="Parcours étudiants" icon={Repeat} title="Alternants"
        subtitle="Élèves en contrat d'apprentissage ou de professionnalisation : le contrat signé tient lieu de convention, le maître d'apprentissage remplace le tuteur de stage, et la visite unique laisse place à des entretiens de suivi répartis sur l'année."
        actions={<>
          <Button variant="secondary" icon={Settings2} onClick={() => setReglages(true)}>Fréquence des entretiens</Button>
          <Button icon={Plus} onClick={() => { setEtu(""); setNouveau(true); }}>Enregistrer un contrat</Button>
        </>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Alternants" icon={Users} tone="indigo" value={alternants.length} hint={sansContrat.length ? `dont ${sansContrat.length} sans contrat enregistré` : `${contrats.length} contrat(s)`} />
        <StatCard label="Contrats à valider" icon={FileCheck2} tone={nAValider ? "amber" : "emerald"} value={nAValider} hint="Contrat signé non encore vérifié" />
        <StatCard label="Entretiens en retard" icon={AlertTriangle} tone={nRetard ? "rose" : "emerald"} value={nRetard} hint="Selon la fréquence fixée" />
        <StatCard label="Entretiens réalisés" icon={MessagesSquare} tone="sky" value={contrats.reduce((n, st) => n + (st.entretiens?.length ?? 0), 0)} hint="Toutes années confondues" />
      </div>

      <div className="mb-4 mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterChips value={f} onChange={setF} options={[
          { value: "tous", label: "Tous", count: alternants.length },
          { value: "sans-contrat", label: "Contrat à enregistrer", count: sansContrat.length },
          { value: "a-valider", label: "Contrat à valider", count: nAValider },
          { value: "retard", label: "Entretien en retard", count: nRetard },
          { value: "termines", label: "Contrats terminés", count: nTermines },
        ]} />
        <SearchInput value={q} onChange={setQ} placeholder="Alternant, employeur…" />
      </div>

      {alternants.length === 0 ? (
        <EmptyState icon={Repeat} title="Aucun alternant pour le moment">Choisissez le profil « Alternant » sur la fiche de l&apos;élève (dossier pluriannuel, ajout d&apos;un élève ou import), puis enregistrez son contrat ici.</EmptyState>
      ) : (
        <Card padded={false}>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-5 py-2.5">Alternant</th><th className="px-3 py-2.5">Contrat</th><th className="px-3 py-2.5">Rythme</th><th className="px-3 py-2.5">Maître d&apos;apprentissage / tuteur</th><th className="px-3 py-2.5">Suivi</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {(f === "tous" || f === "sans-contrat") && sansContrat.filter((e) => !q || `${e.prenom} ${e.nom}`.toLowerCase().includes(q.toLowerCase())).map((e) => (
                  <tr key={`sc-${e.id}`} className="bg-amber-50/40">
                    <td className="px-5 py-2.5"><p className="font-medium">{e.prenom} {e.nom}</p><Badge tone="indigo">{promoLabel(e.promo)}</Badge></td>
                    <td className="px-3 py-2.5" colSpan={4}><p>{profilAlternance(s, e.id)}</p><Badge tone="amber">Contrat à enregistrer</Badge></td>
                    <td className="px-3 py-2.5 text-right"><Button size="sm" icon={Plus} className="whitespace-nowrap" onClick={() => setForm(e.id)}>Contrat</Button></td>
                  </tr>
                ))}
                {liste.map((st) => {
                  const tut = s.tuteurs.find((t) => t.id === st.tuteurId);
                  const pe = prochainEntretien(s, st);
                  return (
                    <tr key={st.id} className="hover:bg-slate-50">
                      <td className="px-5 py-2.5"><p className="font-medium">{nomEtu(st.etudiantId)}</p><Badge tone="indigo">{promoLabel(st.niveau)}</Badge></td>
                      <td className="px-3 py-2.5"><p>{st.contrat!.type === "Apprentissage" ? "Apprentissage" : "Contrat de professionnalisation"} · {st.entreprise}</p><p className="text-xs text-slate-500">{formatDate(st.dateDebut)} → {formatDate(st.dateFin)}</p><BadgeConvention st={st} /></td>
                      <td className="px-3 py-2.5 text-xs text-slate-600">{st.contrat!.rythme}</td>
                      <td className="px-3 py-2.5 text-xs">{tut ? `${tut.prenom} ${tut.nom}` : <span className="text-amber-700">à renseigner</span>}</td>
                      <td className="px-3 py-2.5 text-xs">
                        <p>{st.entretiens?.length ?? 0} entretien(s)</p>
                        {pe ? <p className={enRetard(st.id) ? "font-semibold text-rose-600" : "text-slate-500"}>{enRetard(st.id) ? `en retard (${formatDate(pe.date)})` : `prochain avant le ${formatDate(pe.date)}`}</p> : <p className="text-slate-500">contrat terminé</p>}
                      </td>
                      <td className="px-3 py-2.5 text-right"><Button size="sm" variant={st.conventionManuelle ? "secondary" : "success"} onClick={() => setVoir(st.id)}>{st.conventionManuelle ? "Suivi" : "Valider et suivre"}</Button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {stVoir && <FicheSuivi key={stVoir.id} stageId={stVoir.id} onClose={() => setVoir(null)} />}

      <Modal open={nouveau} onClose={() => setNouveau(false)} title="Enregistrer un contrat d'alternance"
        footer={<><Button variant="secondary" onClick={() => setNouveau(false)}>Annuler</Button><Button disabled={!etu} onClick={() => { setNouveau(false); setForm(etu); }}>Continuer</Button></>}>
        <Field label="Élève"><Select value={etu} onChange={(e) => setEtu(e.target.value)}><option value="">—</option>{(["DCG1", "DCG2", "DCG3"] as const).map((p) => <optgroup key={p} label={promoLabel(p)}>{s.etudiants.filter((e) => e.promo === p && estAlternant(s, e.id)).map((e) => <option key={e.id} value={e.id}>{e.prenom} {e.nom}</option>)}</optgroup>)}</Select></Field>
        <p className="mt-2 text-xs text-slate-500">Seuls les élèves dont le profil est « Alternant » sont proposés. Le profil se choisit sur la fiche de l&apos;élève (dossier pluriannuel), à l&apos;ajout ou à l&apos;import.</p>
      </Modal>
      {form && <StageFormModal key={form} etudiantId={form} niveau={etuForm?.promo ?? "DCG1"} onClose={() => setForm(null)} />}
      {reglages && <ReglagesAlternance onClose={() => setReglages(false)} />}
    </div>
  );
}

function FicheSuivi({ stageId, onClose }: { stageId: string; onClose: () => void }) {
  const s = useAppState();
  const st = s.stages.find((x) => x.id === stageId);
  const [edition, setEdition] = useState<EntretienSuivi | "nouveau" | null>(null);
  const [modif, setModif] = useState(false);
  if (!st?.contrat) return null;
  const e = s.etudiants.find((x) => x.id === st.etudiantId);
  const cloud = getStatutCloud();
  const auteur = nomEnseignant(s, e?.tuteurPedagogiqueId) || (cloud.etat === "pret" ? cloud.email ?? "" : "Claire Morel");
  return (
    <Modal open onClose={onClose} size="xl" title={<span className="flex items-center gap-2">Suivi de l&apos;alternant — {e?.prenom} {e?.nom} <Badge tone="indigo">{promoLabel(st.niveau)}</Badge></span>}
      footer={<Button variant="secondary" onClick={onClose}>Fermer</Button>}>
      <div className="space-y-5">
        <section className="rounded-lg border border-slate-200 p-4">
          <div className="mb-3 flex items-center justify-between"><p className="text-sm font-semibold text-slate-800">Contrat</p><Button size="sm" variant="ghost" onClick={() => setModif(!modif)}>{modif ? "Fermer" : "Modifier"}</Button></div>
          {modif ? <ModifContrat stageId={st.id} onFini={() => setModif(false)} /> : <FicheContrat s={s} st={st} />}
        </section>
        <ValidationManuellePanel s={s} st={st} valideurDefaut={{ nom: "Claire Morel" }} />
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-slate-800">Entretiens de suivi</p>
              <ProchainEntretien s={s} st={st} />
            </div>
            {!edition && <Button size="sm" icon={Plus} onClick={() => setEdition("nouveau")}>Nouvel entretien</Button>}
          </div>
          {edition && <FormEntretien key={edition === "nouveau" ? "n" : edition.id} s={s} st={st} initial={edition === "nouveau" ? undefined : edition} auteur={auteur} onFini={() => setEdition(null)} />}
          <ListeEntretiens s={s} st={st} onModifier={(x) => setEdition(x)} />
        </section>
      </div>
    </Modal>
  );
}

function ModifContrat({ stageId, onFini }: { stageId: string; onFini: () => void }) {
  const s = useAppState();
  const st = s.stages.find((x) => x.id === stageId)!;
  const [f, setF] = useState({ type: st.contrat!.type, rythme: st.contrat!.rythme, cfa: st.contrat!.cfa ?? "", tuteurId: st.tuteurId ?? "", dateDebut: st.dateDebut, dateFin: st.dateFin, missions: st.missions, semaines: st.semaines });
  const ok = f.rythme.trim() && f.dateDebut && f.dateFin >= f.dateDebut;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Type de contrat"><Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as typeof f.type })}><option>Apprentissage</option><option>Contrat de professionnalisation</option></Select></Field>
      <Field label={libelleTuteur({ ...st, contrat: { ...st.contrat!, type: f.type } })}><Select value={f.tuteurId} onChange={(e) => setF({ ...f, tuteurId: e.target.value })}><option value="">— À renseigner —</option>{s.tuteurs.map((t) => <option key={t.id} value={t.id}>{t.prenom} {t.nom} ({t.entreprise})</option>)}</Select></Field>
      <Field label="Début du contrat"><Input type="date" value={f.dateDebut} onChange={(e) => setF({ ...f, dateDebut: e.target.value })} /></Field>
      <Field label="Fin du contrat"><Input type="date" value={f.dateFin} onChange={(e) => setF({ ...f, dateFin: e.target.value })} /></Field>
      <Field label="Rythme"><Input value={f.rythme} onChange={(e) => setF({ ...f, rythme: e.target.value })} /></Field>
      <Field label="Semaines en entreprise (estimation)"><Input type="number" min={1} max={52} value={f.semaines} onChange={(e) => setF({ ...f, semaines: Number(e.target.value) || 1 })} /></Field>
      <Field label="CFA / organisme de formation"><Input value={f.cfa} onChange={(e) => setF({ ...f, cfa: e.target.value })} /></Field>
      <Field label="Missions confiées sur l'année"><Input value={f.missions} onChange={(e) => setF({ ...f, missions: e.target.value })} /></Field>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button variant="secondary" onClick={onFini}>Annuler</Button>
        <Button disabled={!ok} onClick={() => {
          actions.modifierContrat(st.id, { tuteurId: f.tuteurId || undefined, dateDebut: f.dateDebut, dateFin: f.dateFin, missions: f.missions, semaines: f.semaines, contrat: { ...st.contrat!, type: f.type, rythme: f.rythme.trim(), cfa: f.cfa.trim() || undefined } });
          toast("Contrat mis à jour"); onFini();
        }}>Enregistrer</Button>
      </div>
    </div>
  );
}

function ReglagesAlternance({ onClose }: { onClose: () => void }) {
  const s = useAppState();
  const p = parametresDe(s).alternance ?? ALTERNANCE_DEFAUT;
  const [f, setF] = useState(p);
  return (
    <Modal open onClose={onClose} title="Fréquence des entretiens de suivi"
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={() => { actions.majParametres((x) => { x.alternance = f; }); toast("Fréquence enregistrée"); onClose(); }}>Enregistrer</Button></>}>
      <div className="space-y-3">
        <Callout icon={CalendarClock}>Ces délais déclenchent l&apos;alerte « entretien en retard » sur la vue d&apos;ensemble. <Hypothese texte="Rythme par défaut proposé par l'application, à adapter par l'établissement" /></Callout>
        <Field label="Entretien de démarrage : au plus tard N jours après le début du contrat"><Input type="number" min={7} max={180} value={f.premierEntretienJours} onChange={(e) => setF({ ...f, premierEntretienJours: Number(e.target.value) || ALTERNANCE_DEFAUT.premierEntretienJours })} /></Field>
        <Field label="Puis un entretien au moins tous les N jours"><Input type="number" min={14} max={365} value={f.intervalleEntretiensJours} onChange={(e) => setF({ ...f, intervalleEntretiensJours: Number(e.target.value) || ALTERNANCE_DEFAUT.intervalleEntretiensJours })} /></Field>
      </div>
    </Modal>
  );
}
