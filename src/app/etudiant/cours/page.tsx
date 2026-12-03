"use client";
import { useState } from "react";
import { Library, CalendarDays, Clock, Target, ListChecks, ExternalLink, CheckCircle2, Circle, FileQuestion, ArrowRight, ClipboardList, RotateCcw, Trophy, PenSquare, Send, Lightbulb } from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import { LIVRABLES, avancement, coursDe, prochaineSeance, aRevoir } from "@/lib/cours";
import { formatDate, promoLabel, today } from "@/lib/rules";
import type { Etudiant, Seance, SequenceCours } from "@/lib/types";
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, ProgressBar, Textarea, cx, toast } from "@/components/ui";
import { SelecteursCloud } from "@/components/Depot";
import { lienValide } from "@/lib/documents";
import { useRouter } from "next/navigation";
import { DepotRenduDossier } from "@/components/DossiersDevoirs";

function Devoir({ e, seance }: { e: Etudiant; seance: Seance }) {
  const d = seance.devoir!;
  const r = e.suiviCours?.rendus?.[seance.id];
  const [lien, setLien] = useState(r?.lien ?? "");
  const [texte, setTexte] = useState(r?.texte ?? "");
  const [edition, setEdition] = useState(!r || r.statut === "À revoir");
  const enRetard = !r && !!d.dateLimite && d.dateLimite < today();
  const okLien = lienValide(lien), okTexte = texte.trim().length >= 10;
  const valide = d.format === "lien" ? okLien : d.format === "texte" ? okTexte : okLien || okTexte;
  const dossier = !!d.dossier && d.format !== "texte"; // dépôt direct dans le dossier du devoir
  return (
    <div className="mt-3 rounded-lg bg-sky-50/70 p-3 ring-1 ring-sky-200/70">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-sky-900"><PenSquare className="h-4 w-4" />Devoir{d.dateLimite && <span className={cx("font-normal", enRetard ? "text-rose-700" : "text-sky-800")}> · à rendre le {formatDate(d.dateLimite)}</span>}</p>
        {r ? <Badge tone={r.statut === "Validé" ? "emerald" : r.statut === "À revoir" ? "amber" : "sky"}>{r.statut === "Rendu" ? "Rendu, en attente de correction" : r.statut}</Badge> : enRetard ? <Badge tone="rose">En retard</Badge> : <Badge>À rendre</Badge>}
      </div>
      <p className="mt-1 text-sm text-slate-700">{d.consigne}</p>
      {r?.commentaire && <p className="mt-2 rounded-md bg-white px-2.5 py-1.5 text-sm text-slate-700 ring-1 ring-slate-200"><b>Retour de l&apos;équipe :</b> {r.commentaire}</p>}
      {r && !edition && (
        <div className="mt-2 text-sm text-slate-600">
          {r.lien && <a href={r.lien} target="_blank" rel="noopener noreferrer" className="mr-3 inline-flex items-center gap-1 font-medium text-indigo-700 hover:underline"><ExternalLink className="h-3.5 w-3.5" />{r.fichier ?? "Mon document"}</a>}
          {!r.lien && r.fichier && <span className="mr-3 inline-flex items-center gap-1 font-medium text-slate-800"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />{r.fichier}</span>}
          {r.texte && <span className="italic">« {r.texte.slice(0, 120)}{r.texte.length > 120 ? "…" : ""} »</span>}
          {r.statut === "Rendu" && <button type="button" className="ml-3 text-xs text-sky-800 hover:underline" onClick={() => setEdition(true)}>Modifier mon rendu</button>}
        </div>
      )}
      {edition && (
        <div className="mt-2 space-y-2">
          {dossier && <DepotRenduDossier etudiantId={e.id} seance={seance} onDepose={(x) => {
            actions.rendreDevoir(e.id, seance.id, { lien: x.lien, fichier: x.fichier, texte: okTexte ? texte.trim() : undefined }); setEdition(false); toast("Devoir déposé dans le dossier de votre enseignant");
          }} />}
          {!dossier && d.format !== "texte" && (<>
            <Input aria-label="Lien de mon devoir" placeholder="Lien de partage https://…" value={lien} onChange={(ev) => setLien(ev.target.value)} />
            <SelecteursCloud onChoisi={(f) => setLien(f.url)} />
          </>)}
          {d.format !== "lien" && <Textarea aria-label="Texte de mon devoir" rows={3} placeholder="Votre réponse" value={texte} onChange={(ev) => setTexte(ev.target.value)} />}
          {!(dossier && d.format === "lien") && <Button size="sm" icon={Send} disabled={dossier ? !okTexte : !valide} onClick={() => { actions.rendreDevoir(e.id, seance.id, dossier ? { lien: r?.lien, fichier: r?.fichier, texte: texte.trim() } : { lien: okLien ? lien.trim() : undefined, texte: okTexte ? texte.trim() : undefined }); setEdition(false); toast("Devoir rendu"); }}>{dossier ? "Rendre ma réponse écrite" : "Rendre le devoir"}</Button>}
        </div>
      )}
    </div>
  );
}

function BlocSeance({ e, seance, mise }: { e: Etudiant; seance: Seance; mise?: boolean }) {
  const router = useRouter();
  const vue = !!e.suiviCours?.vues.includes(seance.id);
  const passee = !!seance.date && seance.date < today();
  return (
    <div className={cx("rounded-xl p-4 ring-1", mise ? "bg-indigo-50/60 ring-indigo-200" : "bg-white ring-slate-200")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="flex items-center gap-1 font-medium text-slate-700"><CalendarDays className="h-3.5 w-3.5" />{seance.date ? formatDate(seance.date) : "Date à venir"}</span>
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{seance.dureeMin} min</span>
          </p>
          <p className="mt-1 font-semibold text-slate-900">{seance.titre}</p>
        </div>
        {(passee || vue) && (
          <button type="button" onClick={() => actions.marquerSeanceVue(e.id, seance.id, !vue)}
            className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1", vue ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-white text-slate-600 ring-slate-300 hover:bg-slate-50")}>
            {vue ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}{vue ? "Revue" : "Marquer comme revue"}
          </button>
        )}
      </div>
      {seance.objectifs.length > 0 && (
        <div className="mt-3"><p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-500"><Target className="h-3.5 w-3.5" />Objectifs</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-700">{seance.objectifs.map((o) => <li key={o}>{o}</li>)}</ul></div>
      )}
      {seance.notions.length > 0 && (
        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-600"><ListChecks className="h-3.5 w-3.5 text-slate-500" />{seance.notions.map((n) => <span key={n} className="rounded-md bg-slate-100 px-1.5 py-0.5">{n}</span>)}</p>
      )}
      {seance.supports.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {seance.supports.map((x) => (
            <a key={x.id} href={x.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-sm font-medium text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-50">
              <ExternalLink className="h-3.5 w-3.5" />{x.titre}<span className="text-xs font-normal text-slate-500">{x.type}</span>
            </a>
          ))}
        </div>
      )}
      {seance.devoir && <Devoir e={e} seance={seance} />}
      {(seance.aFaire || seance.livrable) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200/70">
          <ClipboardList className="h-4 w-4 shrink-0" />
          <span className="flex-1">{seance.aFaire ?? "Cette séance prépare un de vos livrables."}</span>
          {seance.livrable && <button type="button" onClick={() => router.push("/etudiant")} className="inline-flex items-center gap-1 font-medium text-amber-900 underline-offset-2 hover:underline">{LIVRABLES[seance.livrable].libelle}<ArrowRight className="h-3.5 w-3.5" /></button>}
        </div>
      )}
    </div>
  );
}

function ARevoir({ seq, ratees, fort }: { seq: SequenceCours; ratees: string[]; fort?: boolean }) {
  const liste = aRevoir(seq, ratees);
  if (!liste.length) return null;
  return (
    <div className={cx("mb-4 rounded-xl px-4 py-3 ring-1", fort ? "bg-amber-50 ring-amber-200" : "bg-slate-50 ring-slate-200")}>
      <p className={cx("flex items-center gap-1.5 text-sm font-semibold", fort ? "text-amber-900" : "text-slate-800")}><Lightbulb className="h-4 w-4" />{fort ? "Moins de la moitié des réponses justes : reprenez ces séances avant de recommencer" : "À revoir"}</p>
      <ul className="mt-2 space-y-1.5">
        {liste.map((x) => (
          <li key={x.id} className="text-sm">
            <span className="font-medium text-slate-800">{x.titre}</span>
            {x.supports.map((sp) => <a key={sp.id} href={sp.url} target="_blank" rel="noopener noreferrer" className="ml-2 inline-flex items-center gap-1 text-indigo-700 hover:underline"><ExternalLink className="h-3 w-3" />{sp.titre}</a>)}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Qcm({ e, seq, onClose }: { e: Etudiant; seq: SequenceCours; onClose: () => void }) {
  const [rep, setRep] = useState<Record<string, number>>({});
  const [corrige, setCorrige] = useState(false);
  const score = seq.qcm.filter((q) => rep[q.id] === q.bonne).length;
  return (
    <Modal open onClose={onClose} size="lg" title={`Auto-évaluation — ${seq.titre}`}
      footer={corrige
        ? <><Button variant="secondary" icon={RotateCcw} onClick={() => { setRep({}); setCorrige(false); }}>Recommencer</Button><Button onClick={onClose}>Fermer</Button></>
        : <><Button variant="secondary" onClick={onClose}>Annuler</Button><Button disabled={Object.keys(rep).length < seq.qcm.length} onClick={() => { setCorrige(true); actions.resultatQcm(e.id, seq.id, score, seq.qcm.length, seq.qcm.filter((q) => rep[q.id] !== q.bonne).map((q) => q.id)); toast(`Score : ${score} / ${seq.qcm.length}`); }}>Valider mes réponses</Button></>}>
      {corrige && <div className="mb-4 flex items-center gap-2 rounded-xl bg-indigo-50 px-4 py-3 text-indigo-900 ring-1 ring-indigo-200"><Trophy className="h-5 w-5" /><b>{score} / {seq.qcm.length}</b> {score === seq.qcm.length ? "Parfait !" : "Relisez les explications ci-dessous."}</div>}
      {corrige && score < seq.qcm.length && <ARevoir seq={seq} ratees={seq.qcm.filter((q) => rep[q.id] !== q.bonne).map((q) => q.id)} fort={score / seq.qcm.length < 0.5} />}
      <ol className="space-y-5">
        {seq.qcm.map((q, i) => (
          <li key={q.id}>
            <p className="font-medium text-slate-900">{i + 1}. {q.enonce}</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {q.choix.map((c, j) => {
                const choisi = rep[q.id] === j;
                const etat = !corrige ? (choisi ? "bg-indigo-50 ring-indigo-400" : "ring-slate-200 hover:bg-slate-50") : j === q.bonne ? "bg-emerald-50 ring-emerald-400" : choisi ? "bg-rose-50 ring-rose-300" : "ring-slate-200 opacity-70";
                return <button key={j} type="button" disabled={corrige} onClick={() => setRep({ ...rep, [q.id]: j })} className={cx("rounded-lg px-3 py-2 text-left text-sm ring-1", etat)}>{c}</button>;
              })}
            </div>
            {corrige && q.explication && <p className="mt-1.5 text-sm text-slate-600">{q.explication}</p>}
          </li>
        ))}
      </ol>
    </Modal>
  );
}

export default function CoursEtudiant() {
  const s = useAppState();
  const [qcm, setQcm] = useState<SequenceCours | null>(null);
  const e = s.etudiants.find((x) => x.id === s.session.etudiantId);
  if (!e) return null;
  const seqs = coursDe(s, e.promo).map((q) => ({ ...q, seances: q.seances.filter((x) => x.publiee) })).filter((q) => q.seances.length);
  const proch = prochaineSeance(s, e.promo, today());
  const av = avancement(s, e);
  return (
    <div>
      <PageHeader eyebrow="Mon espace" icon={Library} title={`Mes cours UE 13 — ${promoLabel(e.promo)}`} subtitle="Vos séances, leurs supports et le travail à faire, avec une auto-évaluation par séquence." />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card title="Prochaine séance" icon={CalendarDays}>
            {proch ? <><p className="mb-2 text-xs text-slate-500">{proch.seq.titre}</p><BlocSeance e={e} seance={proch.seance} mise /></> : <p className="text-sm text-slate-500">Aucune séance programmée pour le moment.</p>}
          </Card>
        </div>
        <Card title="Mon avancement" icon={CheckCircle2}>
          <p className="text-3xl font-semibold text-slate-900">{av.vues}<span className="text-lg font-normal text-slate-500"> / {av.total} séances revues</span></p>
          <div className="mt-3"><ProgressBar value={av.vues} max={Math.max(av.total, 1)} /></div>
          <ul className="mt-4 space-y-1.5 text-sm">
            {seqs.map((q) => { const r = e.suiviCours?.qcm[q.id]; return <li key={q.id} className="flex items-center justify-between gap-2"><span className="truncate text-slate-700">{q.titre}</span>{r ? <Badge tone={r.score === r.total ? "emerald" : "amber"}>QCM {r.score}/{r.total}</Badge> : <Badge>QCM à faire</Badge>}</li>; })}
          </ul>
        </Card>
      </div>
      <div className="mt-6 space-y-5">
        {seqs.length === 0 && <EmptyState icon={Library} title="Aucun cours publié">Votre équipe pédagogique n&apos;a pas encore publié de séance.</EmptyState>}
        {seqs.map((q, n) => (
          <Card key={q.id} title={`Séquence ${n + 1} — ${q.titre}`} subtitle={q.objectif}
            actions={q.qcm.length > 0 && <Button size="sm" variant="secondary" icon={FileQuestion} onClick={() => setQcm(q)}>{e.suiviCours?.qcm[q.id] ? "Refaire le QCM" : "Faire le QCM"}</Button>}>
            {(() => { const r = e.suiviCours?.qcm[q.id]; return r?.ratees?.length ? <ARevoir seq={q} ratees={r.ratees} fort={r.score / r.total < 0.5} /> : null; })()}
            <div className="space-y-3">{q.seances.map((x) => <BlocSeance key={x.id} e={e} seance={x} />)}</div>
          </Card>
        ))}
      </div>
      {qcm && <Qcm e={e} seq={qcm} onClose={() => setQcm(null)} />}
    </div>
  );
}
