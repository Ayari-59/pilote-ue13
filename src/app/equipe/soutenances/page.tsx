"use client";
import { useState } from "react";
import { Mic, Wand2, Plus, ClipboardCheck, Printer, Pencil, Trash2, AlertTriangle, Clock, Users, FileText } from "lucide-react";
import { ouvrirDocument } from "@/lib/documents";
import { actions, useAppState } from "@/lib/store";
import { criteresDeGrille, sousTotauxGrille, parametresDe, dureeCreneau, CRITERES_SOUTENANCE, NOTE_MAX_SOUTENANCE, controleJury, estEnseignantUE13, formatDate, noteSoutenance, problematiqueRetenue, libelleUE, promoLabel, versionPourSoutenance } from "@/lib/rules";
import type { Soutenance } from "@/lib/types";
import { Badge, Button, Callout, Card, EmptyState, Field, Input, Modal, PageHeader, Select, StatCard, Textarea, toast, cx } from "@/components/ui";
import { imprimerModale } from "@/components/shared";

export default function Soutenances() {
  const s = useAppState();
  const [edit, setEdit] = useState<Partial<Soutenance> | null>(null);
  const [grille, setGrille] = useState<string | null>(null);
  const [synthese, setSynthese] = useState<string | null>(null);
  const [auto, setAuto] = useState(false);

  const nom = (id: string) => { const t = s.enseignants.find((x) => x.id === id); return t ? `${t.prenom} ${t.nom}` : "—"; };
  const list = [...s.soutenances].sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure));
  const sansSoutenance = s.etudiants.filter((e) => e.promo === "DCG3" && !s.soutenances.some((x) => x.etudiantId === e.id));

  return (
    <div>
      <PageHeader eyebrow="Évaluation pédagogique" icon={Mic} title="Planning des soutenances blanches"
        subtitle={`Entraînement à l'épreuve en deux exercices : le sujet (${parametresDe(s).soutenances.dureeExposeMin} min de présentation + ${parametresDe(s).soutenances.dureeEntretienMin} min de questions), puis la situation de communication (${parametresDe(s).soutenances.dureeSituationExposeMin} min + ${parametresDe(s).soutenances.dureeSituationQuestionsMin} min). Jury interne : 1 enseignant UE 13 + 1 enseignant d'UE technique, et si possible un professionnel invité, le tuteur pédagogique ne pouvant pas évaluer son propre tutoré.`}
        actions={<>
          <Button variant="secondary" icon={Wand2} disabled={!sansSoutenance.length} onClick={() => setAuto(true)}>Planifier automatiquement ({sansSoutenance.length})</Button>
          <Button icon={Plus} onClick={() => setEdit({ date: parametresDe(s).soutenances.dateDebut, heure: parametresDe(s).soutenances.heureDebut, salle: parametresDe(s).soutenances.salle })}>Ajouter un créneau</Button>
        </>} />

      <div className="mb-4">
        <Callout title="Ce que dit l'inspection (webinaire DCG, décembre 2026)">
          L&apos;oral dure <b>une heure au plus</b> devant une commission d&apos;<b>un enseignant et un professionnel</b> (arrêté du 4 août 2025, art. 9 et 10). Il comprend <b>deux exercices</b> : la présentation d&apos;un sujet lié à au moins une UE du DCG et aux observations du stage (45 min au plus : 15 min + 30 min de questions, <b>15 points</b>), puis la présentation d&apos;une situation de communication professionnelle (15 min au plus : 5 min + 10 min de questions, <b>5 points</b>).
          Les questions partent du rapport et de la situation présentée : <b>pas de questions décontextualisées ni de questions types</b>. La démarche et les outils mobilisés, dont l&apos;usage de l&apos;IA déclaré dans l&apos;annexe n° 1, sont interrogés à chaque fois. Invitez un professionnel aux soutenances blanches pour vous rapprocher de l&apos;épreuve.
        </Callout>
      </div>
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <StatCard label="Créneaux planifiés" icon={Clock} value={list.length} />
        <StatCard label="Grilles complétées" icon={ClipboardCheck} tone="emerald" value={list.filter((x) => x.grille).length} />
        <StatCard label="DCG 3 sans créneau" icon={Users} tone={sansSoutenance.length ? "amber" : "emerald"} value={sansSoutenance.length} />
      </div>

      {list.some((so) => !so.membrePro) && (
        <div className="mb-4"><Callout tone="amber" title={`${list.filter((so) => !so.membrePro).length} soutenance(s) sans professionnel invité`}>À l&apos;examen, la commission réunit un enseignant et un professionnel. Inviter un professionnel (un tuteur d&apos;entreprise, par exemple) rend l&apos;entraînement plus proche de l&apos;épreuve. Ajoutez-le en modifiant la soutenance.</Callout></div>
      )}
      <Card padded={false}>
        {list.length === 0 ? <div className="p-5"><EmptyState title="Aucune soutenance planifiée" /></div> : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-5 py-2.5">Date</th><th className="px-3 py-2.5">Étudiant</th><th className="px-3 py-2.5">Jury UE 13</th><th className="px-3 py-2.5">Jury UE technique</th><th className="px-3 py-2.5">Professionnel invité</th><th className="px-3 py-2.5">Contrôle</th><th className="px-3 py-2.5">Note</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((so) => {
                  const e = s.etudiants.find((x) => x.id === so.etudiantId);
                  const err = controleJury(s, so);
                  const note = noteSoutenance(so);
                  return (
                    <tr key={so.id} className="hover:bg-slate-50">
                      <td className="px-5 py-2.5"><p className="font-medium">{formatDate(so.date)}</p><p className="text-xs text-slate-500"><Clock className="mr-0.5 inline h-3 w-3" />{so.heure} · salle {so.salle}</p></td>
                      <td className="px-3 py-2.5">{e ? `${e.prenom} ${e.nom}` : "—"}<p className="text-xs text-slate-500">Tuteur péda. : {e?.tuteurPedagogiqueId ? nom(e.tuteurPedagogiqueId) : "—"}</p></td>
                      <td className="px-3 py-2.5">{nom(so.juryUE13Id)}</td>
                      <td className="px-3 py-2.5">{nom(so.juryTechniqueId)}</td>
                      <td className="px-3 py-2.5">{so.membrePro ? so.membrePro : <Badge tone="amber">À inviter</Badge>}</td>
                      <td className="px-3 py-2.5">{err.length ? <Badge tone="rose" icon={AlertTriangle}>{err.length} anomalie(s)</Badge> : <Badge tone="emerald">Conforme</Badge>}</td>
                      <td className="px-3 py-2.5">{note !== null ? <Badge tone="indigo">{note} / {NOTE_MAX_SOUTENANCE}</Badge> : <span className="text-xs text-slate-500">—</span>}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right">
                        {(() => { const v = e ? versionPourSoutenance(e, so.date) : undefined; return (
                          <Button size="sm" variant="ghost" icon={FileText} disabled={!v}
                            title={v ? `Version ${v.label} du ${formatDate(v.date)} : ${v.fichier}` : "Aucune version du rapport déposée"}
                            onClick={() => { if (!v) return; if (!v.chemin && !v.lien) { toast(`Version ${v.label} : ${v.fichier} (fichier consultable en mode connecté)`, "info"); return; } void ouvrirDocument(v).then((m) => m && toast(m, "error")); }}>
                            {v ? `Rapport ${v.label}` : "Rapport"}
                          </Button>
                        ); })()}{" "}
                        <Button size="sm" variant="secondary" icon={ClipboardCheck} onClick={() => setGrille(so.id)}>Grille</Button>{" "}
                        <Button size="sm" variant="ghost" icon={Printer} disabled={!so.grille} onClick={() => setSynthese(so.id)}>Synthèse</Button>
                        <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEdit(so)} aria-label="Modifier" />
                        <Button size="sm" variant="ghost" icon={Trash2} onClick={() => { if (window.confirm("Supprimer ce créneau ?")) actions.supprimerSoutenance(so.id); }} aria-label="Supprimer" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {edit && <EditModal init={edit} onClose={() => setEdit(null)} />}
      {auto && <AutoModal onClose={() => setAuto(false)} />}
      {grille && <GrilleModal id={grille} onClose={() => setGrille(null)} />}
      {synthese && <SyntheseModal id={synthese} onClose={() => setSynthese(null)} />}
    </div>
  );
}

function EditModal({ init, onClose }: { init: Partial<Soutenance>; onClose: () => void }) {
  const s = useAppState();
  const [f, setF] = useState<Partial<Soutenance>>(init);
  const candidats = s.etudiants.filter((e) => e.promo === "DCG3");
  const err = f.etudiantId && f.juryUE13Id && f.juryTechniqueId ? controleJury(s, f as Soutenance) : [];
  const complet = f.etudiantId && f.juryUE13Id && f.juryTechniqueId && f.date && f.heure;
  return (
    <Modal open onClose={onClose} title={init.id ? "Modifier le créneau" : "Nouveau créneau de soutenance blanche"}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button disabled={!complet || err.length > 0} onClick={() => { actions.enregistrerSoutenance(f as Soutenance); toast("Créneau enregistré"); onClose(); }}>Enregistrer</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Étudiant (DCG 3)"><Select value={f.etudiantId ?? ""} onChange={(e) => setF({ ...f, etudiantId: e.target.value })}><option value="">—</option>{candidats.map((e) => <option key={e.id} value={e.id}>{e.prenom} {e.nom}</option>)}</Select></Field>
        <Field label="Salle"><Input value={f.salle ?? ""} onChange={(e) => setF({ ...f, salle: e.target.value })} /></Field>
        <Field label="Date"><Input type="date" value={f.date ?? ""} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="Heure" hint={`Créneau de ${dureeCreneau(parametresDe(s))} min`}><Input type="time" value={f.heure ?? ""} onChange={(e) => setF({ ...f, heure: e.target.value })} /></Field>
        <Field label="Membre 1 — enseignant UE 13"><Select value={f.juryUE13Id ?? ""} onChange={(e) => setF({ ...f, juryUE13Id: e.target.value })}><option value="">—</option>{s.enseignants.filter(estEnseignantUE13).map((t) => <option key={t.id} value={t.id}>{t.prenom} {t.nom}</option>)}</Select></Field>
        <Field label="Membre 2 — enseignant UE technique"><Select value={f.juryTechniqueId ?? ""} onChange={(e) => setF({ ...f, juryTechniqueId: e.target.value })}><option value="">—</option>{s.enseignants.filter((t) => t.fonction === "Enseignant technique").map((t) => <option key={t.id} value={t.id}>{t.prenom} {t.nom} ({t.specialites.join(", ")})</option>)}</Select></Field>
        <div className="sm:col-span-2"><Field label="Membre professionnel invité (facultatif)" hint="Nom et qualité, par exemple « M. Martin, expert-comptable ». La commission officielle associe un enseignant et un professionnel.">
          <Input value={f.membrePro ?? ""} onChange={(e) => setF({ ...f, membrePro: e.target.value || undefined })} />
        </Field></div>
      </div>
      {err.length > 0 && <div className="mt-3 space-y-1">{err.map((x) => <Callout key={x} tone="rose" icon={AlertTriangle}>{x}</Callout>)}</div>}
    </Modal>
  );
}

function AutoModal({ onClose }: { onClose: () => void }) {
  const s = useAppState();
  const par = parametresDe(s).soutenances;
  const [f, setF] = useState({ date: par.dateDebut, heure: par.heureDebut, salle: par.salle });
  return (
    <Modal open onClose={onClose} title="Planification automatique des soutenances blanches"
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button icon={Wand2} onClick={() => { const n = actions.planifierAutomatiquement(f.date, f.heure, f.salle); toast(`${n} créneau(x) généré(s)`); onClose(); }}>Générer</Button></>}>
      <p className="mb-3 text-sm text-slate-600">Génère un créneau de {dureeCreneau(parametresDe(s))} min (les deux exercices{par.pauseMin ? " et le battement" : ""}) par étudiant de DCG 3 non planifié, jusqu&apos;à {par.heureFin} puis le jour ouvré suivant (réglages dans Calendrier &amp; échéances). Le jury est composé automatiquement : enseignant UE 13 le moins sollicité + enseignant technique spécialiste de l&apos;UE de la problématique, en excluant le tuteur pédagogique.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Date"><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="Premier créneau"><Input type="time" value={f.heure} onChange={(e) => setF({ ...f, heure: e.target.value })} /></Field>
        <Field label="Salle"><Input value={f.salle} onChange={(e) => setF({ ...f, salle: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}

function GrilleModal({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useAppState();
  const so = s.soutenances.find((x) => x.id === id);
  const criteres = criteresDeGrille(so?.grille);
  const max = criteres.reduce((n, c) => n + c.max, 0);
  const [crit, setCrit] = useState<Record<string, number>>(so?.grille?.criteres ?? Object.fromEntries(criteres.map((c) => [c.key, 0])));
  const [com, setCom] = useState(so?.grille?.commentaire ?? "");
  if (!so) return null;
  const e = s.etudiants.find((x) => x.id === so.etudiantId);
  const total = Object.values(crit).reduce((a, b) => a + b, 0);
  const blocs = Array.from(new Set(criteres.map((c) => c.bloc)));
  return (
    <Modal open onClose={onClose} size="lg" title={`Grille d'entraînement de l'établissement (soutenance blanche) — ${e?.prenom} ${e?.nom}`}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={() => { actions.enregistrerGrille(so.id, { criteres: crit, commentaire: com }); toast(`Grille enregistrée : ${total}/${max}`); onClose(); }}>Enregistrer ({total}/{max})</Button></>}>
      <Callout tone="amber" title="Grille d'entraînement, en attendant la grille officielle">Barème de l&apos;établissement construit sur les consignes de l&apos;inspection (webinaire DCG, décembre 2026) : deux parties, une par exercice (sujet sur 15 points, situation de communication sur 5 points), évaluées par des compétences de forme, d&apos;argumentation et de structuration, d&apos;explicitation. La grille officielle n&apos;est pas encore diffusée. Rappel au jury : pas de questions types ; interrogez systématiquement la démarche et l&apos;usage de l&apos;IA.</Callout>
      {criteres !== CRITERES_SOUTENANCE && <div className="mt-3"><Callout title="Soutenance notée avec l'ancienne grille">Cette grille a été saisie avant le passage aux deux exercices : elle garde ses critères d&apos;origine.</Callout></div>}
      {blocs.map((b) => (
        <div key={b} className="mt-4">
          <p className="mb-2 flex justify-between text-xs font-semibold uppercase text-indigo-700"><span>{b}</span><span>{criteres.filter((c) => c.bloc === b).reduce((n, c) => n + (crit[c.key] ?? 0), 0)} / {criteres.filter((c) => c.bloc === b).reduce((n, c) => n + c.max, 0)}</span></p>
          {criteres.filter((c) => c.bloc === b).map((c) => (
            <div key={c.key} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-2">
              <span className="text-sm text-slate-700">{c.famille && <Badge>{c.famille}</Badge>} {c.libelle} <span className="text-xs text-slate-500">/ {c.max}</span></span>
              <div className="flex gap-1">
                {Array.from({ length: c.max * 2 + 1 }, (_, i) => i / 2).map((v) => (
                  <button key={v} type="button" onClick={() => setCrit({ ...crit, [c.key]: v })}
                    className={cx("h-7 min-w-[2rem] rounded px-1 text-xs font-medium ring-1 ring-inset", crit[c.key] === v ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-slate-600 ring-slate-300 hover:ring-indigo-400")}>{v}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}
      <div className="mt-4"><Field label="Appréciation du jury"><Textarea rows={3} value={com} onChange={(ev) => setCom(ev.target.value)} /></Field></div>
    </Modal>
  );
}

function SyntheseModal({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useAppState();
  const so = s.soutenances.find((x) => x.id === id);
  if (!so || !so.grille) return null;
  const e = s.etudiants.find((x) => x.id === so.etudiantId);
  const nom = (tid: string) => { const t = s.enseignants.find((x) => x.id === tid); return t ? `${t.prenom} ${t.nom}` : "—"; };
  const pb = e ? problematiqueRetenue(e) : undefined;
  const note = noteSoutenance(so) ?? 0;
  const criteres = criteresDeGrille(so.grille);
  const max = criteres.reduce((n, c) => n + c.max, 0) || 20;
  return (
    <Modal open onClose={onClose} size="lg" title="Fiche synthèse — soutenance blanche (grille d'entraînement de l'établissement)"
      footer={<><Button variant="secondary" onClick={onClose}>Fermer</Button><Button icon={Printer} onClick={imprimerModale}>Imprimer / PDF</Button></>}>
      <div className="space-y-4 text-sm">
        <div className="flex items-start justify-between border-b border-slate-200 pb-3">
          <div>
            <p className="text-lg font-semibold">{e?.prenom} {e?.nom}</p>
            <p className="text-slate-500">{e && promoLabel(e.promo)} · UE 13 Communication professionnelle · Session 2027</p>
          </div>
          <div className="text-right"><p className="text-3xl font-bold text-indigo-700">{note}<span className="text-base text-slate-500"> / {max}</span></p>{max !== 20 && <p className="text-xs text-slate-500">soit {(note / max * 20).toFixed(1)} / 20</p>}
            <p className="text-xs text-slate-500">{sousTotauxGrille(so.grille).map((x) => `${x.bloc} : ${x.note} / ${x.max}`).join(" · ")}</p></div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <p><span className="text-slate-500">Date :</span> {formatDate(so.date)} à {so.heure} — salle {so.salle}</p>
          <p className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /><span className="text-slate-500">Jury :</span> {nom(so.juryUE13Id)} (UE 13) · {nom(so.juryTechniqueId)} (UE technique){so.membrePro ? ` · ${so.membrePro} (professionnel)` : ""}</p>
          {pb && <p className="col-span-2"><span className="text-slate-500">Problématique :</span> {pb.intitule} ({pb.ue} — {libelleUE(pb.ue)})</p>}
        </div>
        <table className="min-w-full border border-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-3 py-2">Exercice</th><th className="px-3 py-2">Compétence</th><th className="px-3 py-2 text-right">Note</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {criteres.map((c) => <tr key={c.key}><td className="px-3 py-1.5 text-xs text-slate-500">{c.bloc}</td><td className="px-3 py-1.5">{c.famille ? <span className="text-xs text-slate-500">{c.famille} · </span> : null}{c.libelle}</td><td className="px-3 py-1.5 text-right font-medium">{so.grille?.criteres[c.key] ?? 0} / {c.max}</td></tr>)}
          </tbody>
        </table>
        <div><p className="mb-1 text-xs font-semibold uppercase text-slate-500">Appréciation du jury</p><p className="rounded-lg border border-slate-200 p-3">{so.grille.commentaire || "—"}</p></div>
        <div className="grid grid-cols-2 gap-6 pt-6 text-xs text-slate-500"><p>Signature membre UE 13 :<br /><br />__________________</p><p>Signature membre UE technique :<br /><br />__________________</p></div>
      </div>
    </Modal>
  );
}
