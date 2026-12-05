"use client";
import { useState } from "react";
import { Library, Plus, CalendarDays, Clock, Link2, Target, ListChecks, Pencil, Trash2, Eye, EyeOff, FileQuestion, ExternalLink, Users, Trophy, Layers, PenSquare, AlertTriangle, CheckCircle2, RotateCcw } from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import { LIVRABLES, PROGRAMME_UE13, HEURES_PARTIE, couvertureProgramme, coursDe, statsSequence, prochaineSeance, notionsFragiles, etatDevoir } from "@/lib/cours";
import { formatDate, promoLabel, today, uid } from "@/lib/rules";
import type { DevoirSeance, LivrableLie, Promo, QuestionQcm, Seance, SequenceCours, SupportCours, TypeSupport } from "@/lib/types";
import { Badge, Button, Callout, Card, Checkbox, EmptyState, Field, Input, Modal, PageHeader, ProgressBar, Select, StatCard, Tabs, Textarea, toast } from "@/components/ui";
import { SelecteursCloud } from "@/components/Depot";
import { lienValide } from "@/lib/documents";
import { useStatutCloud } from "@/lib/cloud";
import { dossiersPossibles } from "@/lib/devoirsCloud";
import { BandeauStockageDevoirs, DossierSeance, InfoDossierEditeur, creerDossierSeance } from "@/components/DossiersDevoirs";

const TYPES: TypeSupport[] = ["Diaporama", "Document", "Vidéo", "Exercice", "Lien"];
const lignes = (t: string) => t.split("\n").map((x) => x.trim()).filter(Boolean);

function EditeurSeance({ seq, seance, onClose }: { seq: SequenceCours; seance: Seance; onClose: () => void }) {
  const [f, setF] = useState(seance);
  const [obj, setObj] = useState(seance.objectifs.join("\n"));
  const [not, setNot] = useState(seance.notions.join("\n"));
  const [sup, setSup] = useState<Omit<SupportCours, "id">>({ titre: "", url: "", type: "Diaporama" });
  const ajouterSupport = (x = sup) => { if (!x.titre.trim() || !lienValide(x.url)) return; setF({ ...f, supports: [...f.supports, { ...x, id: uid("sp") }] }); setSup({ titre: "", url: "", type: "Diaporama" }); };
  const ok = f.titre.trim().length > 2 && (!f.devoir || f.devoir.consigne.trim().length > 3);
  return (
    <Modal open onClose={onClose} size="lg" title={seance.titre ? `Séance — ${seance.titre}` : `Nouvelle séance — ${seq.titre}`}
      footer={<>
        {seance.titre && <Button variant="ghost" icon={Trash2} onClick={() => { actions.supprimerSeance(seq.id, seance.id); toast("Séance supprimée", "info"); onClose(); }}>Supprimer</Button>}
        <Button variant="secondary" onClick={onClose}>Annuler</Button>
        <Button disabled={!ok} onClick={() => {
          const x = { ...f, titre: f.titre.trim(), objectifs: lignes(obj), notions: lignes(not) };
          actions.enregistrerSeance(seq.id, x); toast("Séance enregistrée"); onClose();
          // Nouveau devoir : son dossier de dépôt est créé dans le Drive / OneDrive de l'enseignant
          if (x.devoir && !x.devoir.dossier && dossiersPossibles()) void creerDossierSeance(seq, x, true);
        }}>Enregistrer</Button>
      </>}>
      <div className="grid gap-4 sm:grid-cols-[1fr_160px_120px]">
        <Field label="Titre de la séance"><Input value={f.titre} onChange={(e) => setF({ ...f, titre: e.target.value })} placeholder="ex. Le schéma de la communication" /></Field>
        <Field label="Date"><Input type="date" value={f.date ?? ""} onChange={(e) => setF({ ...f, date: e.target.value || undefined })} /></Field>
        <Field label="Durée (min)"><Input type="number" min={15} step={15} value={f.dureeMin} onChange={(e) => setF({ ...f, dureeMin: Number(e.target.value) })} /></Field>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Objectifs (un par ligne)"><Textarea rows={4} value={obj} onChange={(e) => setObj(e.target.value)} /></Field>
        <Field label="Notions du programme (une par ligne)"><Textarea rows={4} value={not} onChange={(e) => setNot(e.target.value)} /></Field>
      </div>
      <div className="mt-4">
        <p className="mb-1.5 text-sm font-medium text-slate-700">Items du programme officiel travaillés</p>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {PROGRAMME_UE13.map((it) => (
            <Checkbox key={it.id} checked={(f.programme ?? []).includes(it.id)} label={`${it.id} ${it.titre}`}
              onChange={(v) => setF({ ...f, programme: v ? [...(f.programme ?? []), it.id] : (f.programme ?? []).filter((x) => x !== it.id) })} />
          ))}
        </div>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Livrable préparé par cette séance" hint="L'élève verra un lien direct vers ce livrable.">
          <Select value={f.livrable ?? ""} onChange={(e) => setF({ ...f, livrable: (e.target.value || undefined) as LivrableLie | undefined })}>
            <option value="">Aucun</option>
            {(Object.keys(LIVRABLES) as LivrableLie[]).map((k) => <option key={k} value={k}>{LIVRABLES[k].libelle}</option>)}
          </Select>
        </Field>
        <Field label="Travail à faire pour l'élève"><Input value={f.aFaire ?? ""} onChange={(e) => setF({ ...f, aFaire: e.target.value || undefined })} placeholder="ex. Déposer la V1 du CV" /></Field>
      </div>
      <div className="mt-5">
        <p className="text-sm font-medium text-slate-700">Supports de la séance <span className="font-normal text-slate-500">(liens vers Drive, OneDrive, Moodle… : aucun fichier n&apos;est stocké dans l&apos;application)</span></p>
        <ul className="mt-2 space-y-1.5">
          {f.supports.map((x) => (
            <li key={x.id} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm ring-1 ring-slate-200/70">
              <Badge tone="indigo">{x.type}</Badge><a href={x.url} target="_blank" rel="noopener noreferrer" className="flex-1 truncate font-medium text-indigo-700 hover:underline">{x.titre}</a>
              <button type="button" aria-label={`Retirer ${x.titre}`} className="text-slate-500 hover:text-rose-600" onClick={() => setF({ ...f, supports: f.supports.filter((y) => y.id !== x.id) })}><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
          {f.supports.length === 0 && <li className="text-sm text-slate-500">Aucun support pour l&apos;instant.</li>}
        </ul>
        <div className="mt-2 grid gap-2 sm:grid-cols-[130px_1fr_1.3fr_auto]">
          <Select aria-label="Type de support" value={sup.type} onChange={(e) => setSup({ ...sup, type: e.target.value as TypeSupport })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</Select>
          <Input aria-label="Titre du support" placeholder="Titre" value={sup.titre} onChange={(e) => setSup({ ...sup, titre: e.target.value })} />
          <Input aria-label="Lien du support" placeholder="Lien https://…" value={sup.url} onChange={(e) => setSup({ ...sup, url: e.target.value })} />
          <Button variant="secondary" icon={Plus} disabled={!sup.titre.trim() || !lienValide(sup.url)} onClick={() => ajouterSupport()}>Ajouter</Button>
        </div>
        <SelecteursCloud className="mt-2" onChoisi={(x) => setSup({ ...sup, titre: sup.titre || x.nom.replace(/\.[a-z0-9]+$/i, ""), url: x.url })} />
      </div>
      <div className="mt-5 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <input type="checkbox" className="h-5 w-5 rounded border-slate-300 text-indigo-600" checked={!!f.devoir}
            onChange={(e) => setF({ ...f, devoir: e.target.checked ? { consigne: "", format: "lien-ou-texte" } : undefined })} />
          Demander un devoir pour cette séance
        </label>
        {f.devoir && (
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_160px_170px]">
            <Field label="Consigne du devoir"><Textarea rows={2} value={f.devoir.consigne} onChange={(e) => setF({ ...f, devoir: { ...f.devoir!, consigne: e.target.value } })} /></Field>
            <Field label="Date limite"><Input type="date" value={f.devoir.dateLimite ?? ""} onChange={(e) => setF({ ...f, devoir: { ...f.devoir!, dateLimite: e.target.value || undefined } })} /></Field>
            <Field label="Forme du rendu">
              <Select value={f.devoir.format} onChange={(e) => setF({ ...f, devoir: { ...f.devoir!, format: e.target.value as DevoirSeance["format"] } })}>
                <option value="lien-ou-texte">Document ou texte</option><option value="lien">Document (fichier ou lien)</option><option value="texte">Texte court</option>
              </Select>
            </Field>
          </div>
        )}
        {f.devoir && f.devoir.format !== "texte" && <InfoDossierEditeur seq={seq} seance={f} />}
      </div>
      <label className="mt-5 flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" className="h-5 w-5 rounded border-slate-300 text-indigo-600" checked={f.publiee} onChange={(e) => setF({ ...f, publiee: e.target.checked })} />
        Visible par les élèves (sinon : brouillon visible par l&apos;équipe seulement)
      </label>
    </Modal>
  );
}

function EditeurQcm({ seq, onClose }: { seq: SequenceCours; onClose: () => void }) {
  const [qs, setQs] = useState<QuestionQcm[]>(seq.qcm);
  const maj = (i: number, p: Partial<QuestionQcm>) => setQs(qs.map((q, j) => (j === i ? { ...q, ...p } : q)));
  const valide = qs.every((q) => q.enonce.trim() && q.choix.filter((c) => c.trim()).length >= 2 && q.choix[q.bonne]?.trim());
  return (
    <Modal open onClose={onClose} size="lg" title={`Auto-évaluation — ${seq.titre}`}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button disabled={!valide} onClick={() => { actions.enregistrerQcm(seq.id, qs.map((q) => ({ ...q, choix: q.choix.filter((c) => c.trim()) }))); toast("QCM enregistré"); onClose(); }}>Enregistrer</Button></>}>
      <p className="text-sm text-slate-600">Questions de révision proposées aux élèves à la fin de la séquence. Le score n&apos;est pas une note : il sert à repérer les notions à reprendre. Rattachez chaque question à une notion : l&apos;élève qui se trompe verra les séances correspondantes à revoir.</p>
      <ol className="mt-4 space-y-4">
        {qs.map((q, i) => (
          <li key={q.id} className="rounded-xl p-4 ring-1 ring-slate-200">
            <div className="flex items-start gap-2">
              <span className="mt-2 text-sm font-semibold text-slate-500">{i + 1}.</span>
              <Input aria-label={`Énoncé de la question ${i + 1}`} value={q.enonce} onChange={(e) => maj(i, { enonce: e.target.value })} placeholder="Énoncé" />
              <Button size="sm" variant="ghost" icon={Trash2} aria-label={`Supprimer la question ${i + 1}`} onClick={() => setQs(qs.filter((_, j) => j !== i))} />
            </div>
            <div className="mt-2 grid gap-2 pl-5 sm:grid-cols-2">
              {[0, 1, 2, 3].map((c) => (
                <label key={c} className="flex items-center gap-2">
                  <input type="radio" name={`bonne-${q.id}`} checked={q.bonne === c} onChange={() => maj(i, { bonne: c })} aria-label={`Bonne réponse : choix ${c + 1}`} />
                  <Input value={q.choix[c] ?? ""} placeholder={`Choix ${c + 1}`} aria-label={`Choix ${c + 1} de la question ${i + 1}`} onChange={(e) => { const ch = [...q.choix]; ch[c] = e.target.value; maj(i, { choix: ch }); }} />
                </label>
              ))}
            </div>
            <div className="mt-2 grid gap-2 pl-5 sm:grid-cols-[220px_1fr]">
              <Select aria-label={`Notion de la question ${i + 1}`} value={q.notion ?? ""} onChange={(e) => maj(i, { notion: e.target.value || undefined })}>
                <option value="">Notion : aucune</option>
                {[...new Set(seq.seances.flatMap((x) => x.notions))].map((n) => <option key={n} value={n}>{n}</option>)}
              </Select>
              <Input value={q.explication ?? ""} placeholder="Explication affichée après la réponse (facultatif)" onChange={(e) => maj(i, { explication: e.target.value || undefined })} />
            </div>
          </li>
        ))}
      </ol>
      <Button className="mt-3" variant="secondary" icon={Plus} onClick={() => setQs([...qs, { id: uid("q"), enonce: "", choix: ["", "", "", ""], bonne: 0 }])}>Ajouter une question</Button>
    </Modal>
  );
}

function RendusDevoir({ promo, seance, onClose }: { promo: Promo; seance: Seance; onClose: () => void }) {
  const s = useAppState();
  const [com, setCom] = useState<Record<string, string>>({});
  const eleves = s.etudiants.filter((e) => e.promo === promo);
  return (
    <Modal open onClose={onClose} size="lg" title={`Devoir — ${seance.titre}`} footer={<Button onClick={onClose}>Fermer</Button>}>
      <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700 ring-1 ring-slate-200/70"><b>Consigne :</b> {seance.devoir?.consigne}{seance.devoir?.dateLimite && <> · à rendre le {formatDate(seance.devoir.dateLimite)}</>}</p>
      {seance.devoir?.dossier?.url && <a href={seance.devoir.dossier.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-sky-800 hover:underline"><ExternalLink className="h-3.5 w-3.5" />Ouvrir le dossier du devoir</a>}
      <ul className="mt-4 divide-y divide-slate-100">
        {eleves.map((e) => {
          const r = e.suiviCours?.rendus?.[seance.id];
          return (
            <li key={e.id} className="py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-slate-900">{e.prenom} {e.nom}</p>
                {!r ? <Badge tone={seance.devoir?.dateLimite && seance.devoir.dateLimite < today() ? "rose" : "slate"}>Non rendu</Badge>
                  : <Badge tone={r.statut === "Validé" ? "emerald" : r.statut === "À revoir" ? "amber" : "sky"}>{r.statut} · {formatDate(r.date.slice(0, 10))}</Badge>}
              </div>
              {r && (
                <div className="mt-2 space-y-2">
                  {r.lien && <a href={r.lien} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-700 hover:underline"><ExternalLink className="h-3.5 w-3.5" />{r.fichier ? `Ouvrir ${r.fichier}` : "Ouvrir le document rendu"}</a>}
                  {!r.lien && r.fichier && <p className="text-sm text-slate-700">Fichier déposé : <b>{r.fichier}</b></p>}
                  {r.texte && <p className="whitespace-pre-line rounded-lg bg-white px-3 py-2 text-sm text-slate-700 ring-1 ring-slate-200">{r.texte}</p>}
                  {r.commentaire && <p className="text-xs text-slate-500">Votre retour : {r.commentaire}</p>}
                  <div className="flex flex-wrap items-center gap-2">
                    <Input className="max-w-md" aria-label={`Commentaire pour ${e.prenom} ${e.nom}`} placeholder="Commentaire (facultatif)" value={com[e.id] ?? ""} onChange={(ev) => setCom({ ...com, [e.id]: ev.target.value })} />
                    <Button size="sm" variant="valider" icon={CheckCircle2} onClick={() => { actions.corrigerDevoir(e.id, seance.id, "Validé", com[e.id]); toast(`Devoir de ${e.prenom} validé`); }}>Valider</Button>
                    <Button size="sm" variant="secondary" icon={RotateCcw} onClick={() => { actions.corrigerDevoir(e.id, seance.id, "À revoir", com[e.id]); toast(`Devoir de ${e.prenom} à revoir`, "info"); }}>À revoir</Button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}

export default function CoursEquipe() {
  const s = useAppState();
  const enLigne = useStatutCloud().etat === "pret";
  const [promo, setPromo] = useState<Promo>("DCG1");
  const [edit, setEdit] = useState<{ seq: SequenceCours; seance: Seance } | null>(null);
  const [qcm, setQcm] = useState<SequenceCours | null>(null);
  const [nouvelle, setNouvelle] = useState<string | null>(null);
  const [rendus, setRendus] = useState<Seance | null>(null);
  const fragiles = notionsFragiles(s, promo);
  const seqs = coursDe(s, promo);
  const seances = seqs.flatMap((q) => q.seances);
  const prochaine = prochaineSeance(s, promo, today());
  const eleves = s.etudiants.filter((e) => e.promo === promo);
  const vuesMoy = (() => { const st = seqs.map((q) => statsSequence(s, q)); return st.length ? Math.round(st.reduce((n, x) => n + x.tauxVues, 0) / st.length) : 0; })();
  const reussites = seqs.map((q) => statsSequence(s, q).reussite).filter((x): x is number => x !== null);

  return (
    <div>
      <PageHeader eyebrow="Ressources pédagogiques" icon={Library} title="Cours UE 13"
        subtitle="Progression par promotion : séquences, séances datées, supports en lien, livrable préparé et auto-évaluation."
        actions={<Button icon={Plus} onClick={() => setNouvelle("")}>Nouvelle séquence</Button>} />
      {!enLigne && <Callout tone="amber" title="Maquette">Contenu d&apos;exemple pour valider le principe. Les séquences et séances sont à remplacer par la progression de votre équipe.</Callout>}
      <BandeauStockageDevoirs />
      <div className="mt-5"><Tabs active={promo} onChange={setPromo} tabs={[{ id: "DCG1", label: "DCG 1" }, { id: "DCG2", label: "DCG 2" }, { id: "DCG3", label: "DCG 3" }]} /></div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Layers} label="Séquences · séances" value={`${seqs.length} · ${seances.length}`} hint={`${seances.filter((x) => !x.publiee).length} séance(s) en brouillon`} />
        <StatCard icon={CalendarDays} tone="sky" label="Prochaine séance" value={prochaine ? formatDate(prochaine.seance.date!) : "—"} hint={prochaine?.seance.titre ?? "Aucune séance à venir"} />
        <StatCard icon={Users} tone="emerald" label="Séances consultées" value={`${vuesMoy} %`} hint={`${eleves.length} élève(s) en ${promoLabel(promo)}`} />
        <StatCard icon={Trophy} tone="amber" label="Réussite aux QCM" value={reussites.length ? `${Math.round(reussites.reduce((a, b) => a + b, 0) / reussites.length)} %` : "—"} hint="Moyenne des auto-évaluations" />
      </div>

      <CouvertureProgramme seqs={s.cours ?? []} />

      {fragiles.length > 0 && (
        <Card className="mt-5" title="Notions les moins maîtrisées" icon={AlertTriangle} subtitle="D'après les erreurs aux QCM : à reprendre en classe ou à renforcer par un support.">
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {fragiles.slice(0, 6).map((n) => (
              <li key={n.notion} className="rounded-lg px-3 py-2 ring-1 ring-slate-200">
                <div className="flex items-center justify-between gap-2"><span className="text-sm font-medium text-slate-800">{n.notion}</span><Badge tone={n.taux >= 50 ? "rose" : n.taux >= 25 ? "amber" : "slate"}>{n.taux} % d&apos;erreurs</Badge></div>
                <p className="mt-0.5 text-xs text-slate-500">{n.echecs} erreur(s) sur {n.essais} réponse(s) · {n.seq}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="mt-6 space-y-5">
        {seqs.length === 0 && <EmptyState icon={Library} title="Aucune séquence pour cette promotion">Créez une première séquence avec « Nouvelle séquence ».</EmptyState>}
        {seqs.map((seq, n) => {
          const st = statsSequence(s, seq);
          return (
            <Card key={seq.id} padded={false}
              title={<span>Séquence {n + 1} — {seq.titre}</span>} subtitle={seq.objectif}
              actions={<div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon={FileQuestion} onClick={() => setQcm(seq)}>QCM ({seq.qcm.length})</Button>
                <Button size="sm" icon={Plus} onClick={() => setEdit({ seq, seance: { id: uid("se"), titre: "", dureeMin: 120, objectifs: [], notions: [], supports: [], publiee: false } })}>Séance</Button>
              </div>}>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-slate-100 px-5 py-3 text-xs text-slate-600">
                <span className="flex min-w-[220px] items-center gap-2">Consultation <span className="w-32"><ProgressBar value={st.tauxVues} max={100} size="sm" /></span> <b>{st.tauxVues} %</b></span>
                <span>QCM : <b>{st.qcmFaits}</b> / {st.eleves} élève(s){st.reussite !== null && <> · réussite moyenne <b>{st.reussite} %</b></>}</span>
              </div>
              <ul className="divide-y divide-slate-100">
                {seq.seances.map((x) => (
                  <li key={x.id} className="flex flex-wrap items-center gap-3 px-5 py-3 hover:bg-slate-50/70">
                    <div className="w-24 shrink-0 text-xs">
                      <p className={x.date && x.date < today() ? "font-medium text-slate-500" : "font-semibold text-slate-800"}>{x.date ? formatDate(x.date) : "Non datée"}</p>
                      <p className="flex items-center gap-1 text-slate-500"><Clock className="h-3 w-3" />{x.dureeMin} min</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-900">{x.titre}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        {x.objectifs.length > 0 && <span className="flex items-center gap-1"><Target className="h-3 w-3" />{x.objectifs.length} objectif(s)</span>}
                        {(x.programme ?? []).map((id) => <Badge key={id} tone="slate">{id}</Badge>)}
                        {x.notions.length > 0 && <span className="flex items-center gap-1"><ListChecks className="h-3 w-3" />{x.notions.slice(0, 3).join(" · ")}{x.notions.length > 3 ? "…" : ""}</span>}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {x.livrable && <Badge tone="indigo">Prépare : {LIVRABLES[x.livrable].libelle}</Badge>}
                      {x.supports.length > 0 && <Badge tone="indigo" icon={Link2}>{x.supports.length} support(s)</Badge>}
                      {x.devoir && (() => { const d = etatDevoir(s, seq.promo, x.id); return (
                        <button type="button" onClick={() => setRendus(x)} className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400">
                          <Badge tone={d.aCorriger ? "amber" : "sky"} icon={PenSquare}>Devoir : {d.rendus}/{d.eleves} rendu(s){d.aCorriger ? ` · ${d.aCorriger} à corriger` : ""}</Badge>
                        </button>); })()}
                      <DossierSeance seq={seq} seance={x} />
                      {x.publiee ? <Badge tone="emerald" icon={Eye}>Publiée</Badge> : <Badge icon={EyeOff}>Brouillon</Badge>}
                    </div>
                    <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEdit({ seq, seance: x })}>Modifier</Button>
                  </li>
                ))}
                {seq.seances.length === 0 && <li className="px-5 py-4 text-sm text-slate-500">Aucune séance : ajoutez-en une avec « Séance ».</li>}
              </ul>
              {seq.seances.some((x) => x.supports.length) && (
                <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                  Supports : {seq.seances.flatMap((x) => x.supports).slice(0, 4).map((x) => <a key={x.id} href={x.url} target="_blank" rel="noopener noreferrer" className="mr-3 inline-flex items-center gap-1 text-indigo-700 hover:underline"><ExternalLink className="h-3 w-3" />{x.titre}</a>)}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {edit && <EditeurSeance seq={edit.seq} seance={edit.seance} onClose={() => setEdit(null)} />}
      {qcm && <EditeurQcm seq={qcm} onClose={() => setQcm(null)} />}
      {rendus && <RendusDevoir promo={promo} seance={rendus} onClose={() => setRendus(null)} />}
      {nouvelle !== null && (
        <Modal open onClose={() => setNouvelle(null)} title={`Nouvelle séquence — ${promoLabel(promo)}`}
          footer={<><Button variant="secondary" onClick={() => setNouvelle(null)}>Annuler</Button><Button disabled={nouvelle.trim().length < 3} onClick={() => { actions.ajouterSequence(promo, nouvelle.trim()); toast("Séquence créée"); setNouvelle(null); }}>Créer</Button></>}>
          <Field label="Titre de la séquence"><Input autoFocus value={nouvelle} onChange={(e) => setNouvelle(e.target.value)} placeholder="ex. Communiquer en situation professionnelle" /></Field>
        </Modal>
      )}
    </div>
  );
}

/** Couverture du programme officiel (60 h) par les séances des trois promotions */
function CouvertureProgramme({ seqs }: { seqs: SequenceCours[] }) {
  const c = couvertureProgramme(seqs);
  const h = (n: number) => `${Math.round(n * 10) / 10} h`;
  return (
    <Card className="mt-5" title="Couverture du programme officiel" icon={ListChecks}
      subtitle="Heures de séances rattachées aux items de l'annexe 1 de l'arrêté du 4 août 2025, toutes promotions confondues. La répartition 20 h / 40 h est indicative.">
      <div className="grid gap-4 lg:grid-cols-2">
        {([1, 2] as const).map((n) => (
          <div key={n} className="rounded-lg p-3 ring-1 ring-slate-200">
            <div className="mb-2 flex items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-slate-800">Partie {n} — {n === 1 ? "recherche et analyse d'information" : "communication professionnelle"}</span>
              <span className="text-slate-600"><b>{h(c.parties[n])}</b> / {HEURES_PARTIE[n]} h</span>
            </div>
            <ProgressBar value={Math.min(c.parties[n], HEURES_PARTIE[n])} max={HEURES_PARTIE[n]} size="sm" />
            <ul className="mt-3 space-y-1 text-xs">
              {PROGRAMME_UE13.filter((x) => x.partie === n).map((x) => (
                <li key={x.id} className="flex items-start justify-between gap-3">
                  <span className="text-slate-700" title={x.competences}><b>{x.id}</b> {x.titre}</span>
                  {c.heures[x.id] > 0 ? <span className="shrink-0 text-slate-600">{h(c.heures[x.id])}</span> : <Badge tone="amber">non couvert</Badge>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {c.nonRattachees > 0 && <p className="mt-3 text-xs text-slate-500">{c.nonRattachees} séance(s) sans item du programme : rattachez-les depuis « Modifier ».</p>}
    </Card>
  );
}
