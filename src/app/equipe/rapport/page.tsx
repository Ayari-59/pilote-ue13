"use client";
import { useMemo, useState } from "react";
import { FileText, Users, Pencil, Eye, Save, RotateCcw, Plus, Trash2, ArrowUp, ArrowDown, Download, Undo2, StickyNote, Inbox, MessageSquareText, CheckCircle2 } from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import { useStatutCloud } from "@/lib/cloud";
import { trameRapportDefaut, avancement, consignesAlternance, libellePages, partiesDeLAnnee, suiviDe, trameDe, trameWord } from "@/lib/rapport";
import { REGLES, echeanceVersion, formatDate, formatDateHeure, promoLabel, today, uid, versionsAnnee, libelleVersion } from "@/lib/rules";
import { telechargerDoc } from "@/lib/trames";
import type { BlocTrame, Etudiant, PartieTrame, Promo, TrameRapport, VersionRapport } from "@/lib/types";
import { BoutonDepot, LienDocument } from "@/components/Depot";
import { BadgeDelai, RetourEnseignant } from "@/components/DepotRapport";
import { BandeauStockageDevoirs } from "@/components/DossiersDevoirs";
import { ACCEPT_RAPPORT, supprimerFichier, type RefDocument } from "@/lib/documents";
import { Badge, Button, Callout, Card, Checkbox, EmptyState, Field, FilterChips, Input, Modal, PageHeader, ProgressBar, SearchInput, Tabs, Textarea, cx, toast } from "@/components/ui";
import { PartieDetail, SommairePlan, etatInfo, pagesDeposees, pagesHorsLimite, statutEquipe } from "@/components/PlanRapport";

type Onglet = "recus" | "suivi" | "plan" | "apercu";
const lignes = (t: string) => t.split("\n").map((x) => x.trim()).filter(Boolean);
const PROMOS: Promo[] = ["DCG1", "DCG2", "DCG3"];
const TON_ETAT = { slate: "bg-slate-100 text-slate-600", amber: "bg-amber-100 text-amber-800", sky: "bg-sky-100 text-sky-800", emerald: "bg-emerald-100 text-emerald-800" } as const;

/** Enseignant connecté (mode connecté), pour filtrer « mes étudiants » */
function useEnseignantId(): string | undefined {
  const cloud = useStatutCloud();
  return cloud.etat === "pret" && cloud.compte?.type === "enseignant" ? cloud.compte.ref_id : undefined;
}

function useAuteur() {
  const s = useAppState();
  const cloud = useStatutCloud();
  if (cloud.etat === "pret") {
    const ens = cloud.compte?.type === "enseignant" ? s.enseignants.find((x) => x.id === cloud.compte?.ref_id) : undefined;
    return ens ? `${ens.prenom} ${ens.nom}` : cloud.email ?? "Équipe pédagogique";
  }
  return "Claire Morel";
}

/* ------------------------------------------------------------------ Suivi */
function Suivi({ onNotes }: { onNotes: (e: Etudiant) => void }) {
  const s = useAppState();
  const trame = trameDe(s);
  const [promo, setPromo] = useState<Promo>("DCG2");
  const [q, setQ] = useState("");
  const parties = partiesDeLAnnee(trame, promo);
  const eleves = s.etudiants.filter((e) => e.promo === promo).filter((e) => !q || `${e.prenom} ${e.nom}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Card title="Avancement de la rédaction" icon={Users} subtitle="État déclaré par l'étudiant et points d'auto-vérification cochés, partie par partie (parties travaillées pendant l'année choisie).">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterChips value={promo} onChange={setPromo} options={PROMOS.map((p) => ({ value: p, label: promoLabel(p), count: s.etudiants.filter((e) => e.promo === p).length }))} />
        <div className="sm:w-64"><SearchInput value={q} onChange={setQ} placeholder="Rechercher un étudiant…" /></div>
      </div>
      {parties.length === 0 ? (
        <EmptyState title="Aucune partie du plan n'est rattachée à cette année">En DCG 1, les étudiants préparent la Partie 2 avec la fiche d&apos;observation (page « Parcours DCG 1 »). Vous pouvez rattacher des parties à une année dans l&apos;onglet « Modifier le plan ».</EmptyState>
      ) : eleves.length === 0 ? <EmptyState title="Aucun étudiant" /> : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead><tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="py-2 pr-3">Étudiant</th>
              {parties.map((p) => <th key={p.id} className="px-2 py-2">{p.court}</th>)}
              <th className="px-2 py-2">Global</th><th className="py-2 pl-2"><span className="sr-only">Actions</span></th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {eleves.map((e) => {
                const av = avancement(e, parties);
                const aNotes = parties.some((p) => suiviDe(e, p.id).notes);
                return (
                  <tr key={e.id}>
                    <td className="py-2 pr-3 font-medium text-slate-800">{e.prenom} {e.nom}</td>
                    {parties.map((p) => {
                      const sp = suiviDe(e, p.id); const et = etatInfo(sp.etat);
                      const faits = p.verifications.filter((x) => sp.verifs[x.id]).length;
                      const pg = pagesDeposees(e, p);
                      return (
                        <td key={p.id} className="px-2 py-2">
                          {statutEquipe(e, p) === "Validé"
                            ? <span className="inline-block rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800" title={`Validée par l'équipe (élève : ${et.label})`}>Validée (équipe)</span>
                            : <span className={cx("inline-block rounded-md px-2 py-0.5 text-xs font-medium", TON_ETAT[et.tone])} title={et.label}>{et.label}</span>}
                          <span className="ml-1 text-xs text-slate-500">{faits}/{p.verifications.length}</span>
                          {pg !== undefined && <span className={cx("ml-1 text-xs", pagesHorsLimite(p, pg) ? "font-semibold text-rose-600" : "text-slate-500")}>· {pg} p.</span>}
                        </td>
                      );
                    })}
                    <td className="w-40 px-2 py-2"><ProgressBar value={av.faits} max={av.total} size="sm" tone={av.pct === 100 ? "emerald" : "indigo"} label={`${av.faits}/${av.total}`} /></td>
                    <td className="py-2 pl-2 text-right">{aNotes && <Button size="sm" variant="ghost" icon={StickyNote} onClick={() => onNotes(e)}>Notes</Button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ Éditeur */
function EditeurPartie({ p, onChange, onSupprimer, onMonter, onDescendre }: {
  p: PartieTrame; onChange: (p: PartieTrame) => void; onSupprimer: () => void; onMonter?: () => void; onDescendre?: () => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const set = (patch: Partial<PartieTrame>) => onChange({ ...p, ...patch });
  const setBloc = (i: number, patch: Partial<BlocTrame>) => set({ blocs: p.blocs.map((b, j) => (j === i ? { ...b, ...patch } : b)) });
  const num = (v: string) => (v === "" ? undefined : Math.max(0, Number(v)));
  return (
    <li className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOuvert((o) => !o)} aria-expanded={ouvert}>
          <span className="font-semibold text-slate-800">{p.court}</span>
          <span className="text-slate-500"> · {p.titre}</span>
          <span className="ml-2 text-xs text-slate-500">{libellePages(p)} · {p.promos.map(promoLabel).join(", ") || "aucune année"}</span>
        </button>
        <Button size="sm" variant="ghost" icon={ArrowUp} aria-label="Monter" disabled={!onMonter} onClick={onMonter} />
        <Button size="sm" variant="ghost" icon={ArrowDown} aria-label="Descendre" disabled={!onDescendre} onClick={onDescendre} />
        <Button size="sm" variant="secondary" icon={Pencil} onClick={() => setOuvert((o) => !o)}>{ouvert ? "Replier" : "Modifier"}</Button>
      </div>
      {ouvert && (
        <div className="space-y-4 border-t border-slate-100 px-4 py-4">
          <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
            <Field label="Libellé court"><Input value={p.court} onChange={(e) => set({ court: e.target.value })} /></Field>
            <Field label="Titre de la partie"><Input value={p.titre} onChange={(e) => set({ titre: e.target.value })} /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Pages minimum"><Input type="number" min={0} value={p.pagesMin ?? ""} onChange={(e) => set({ pagesMin: num(e.target.value) })} /></Field>
            <Field label="Pages maximum"><Input type="number" min={0} value={p.pagesMax ?? ""} onChange={(e) => set({ pagesMax: num(e.target.value) })} /></Field>
            <div className="space-y-2 pt-6">
              <Checkbox checked={!!p.horsTotal} onChange={(v) => set({ horsTotal: v || undefined })} label={`Hors total des ${REGLES.pagesMaxTotal} pages`} />
              <Checkbox checked={!!p.hypothese} onChange={(v) => set({ hypothese: v || undefined })} label="Recommandation (non réglementaire)" />
            </div>
          </div>
          <Field label="Années où la partie se travaille" hint="Détermine la mise en avant côté étudiant et la colonne dans le suivi.">
            <div className="flex flex-wrap gap-4">{PROMOS.map((pr) => <Checkbox key={pr} checked={p.promos.includes(pr)} label={promoLabel(pr)}
              onChange={(v) => set({ promos: v ? PROMOS.filter((x) => x === pr || p.promos.includes(x)) : p.promos.filter((x) => x !== pr) })} />)}</div>
          </Field>
          <Field label="Objectif"><Textarea rows={2} value={p.objectif} onChange={(e) => set({ objectif: e.target.value })} /></Field>
          <Field label="Ce que le jury attend" hint="Un attendu par ligne."><Textarea rows={4} defaultValue={p.attendus.join("\n")} onBlur={(e) => set({ attendus: lignes(e.target.value) })} /></Field>

          <div>
            <p className="mb-2 text-sm font-semibold text-slate-800">Sous-parties balisées</p>
            <ol className="space-y-3">
              {p.blocs.map((b, i) => (
                <li key={b.id} className="space-y-2 rounded-lg bg-slate-50 p-3">
                  <div className="flex gap-2">
                    <Input value={b.titre} onChange={(e) => setBloc(i, { titre: e.target.value })} placeholder="Titre (ex. 1.1 L'organisation)" aria-label="Titre de la sous-partie" />
                    <Button size="sm" variant="ghost" icon={Trash2} aria-label="Supprimer la sous-partie" onClick={() => set({ blocs: p.blocs.filter((_, j) => j !== i) })} />
                  </div>
                  <Textarea rows={2} value={b.consigne} onChange={(e) => setBloc(i, { consigne: e.target.value })} placeholder="Consigne de rédaction" aria-label="Consigne" />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Textarea rows={2} value={b.exemple ?? ""} onChange={(e) => setBloc(i, { exemple: e.target.value || undefined })} placeholder="Exemple réussi (facultatif)" aria-label="Exemple" />
                    <Textarea rows={2} value={b.aEviter ?? ""} onChange={(e) => setBloc(i, { aEviter: e.target.value || undefined })} placeholder="Formulation à éviter (facultatif)" aria-label="À éviter" />
                  </div>
                </li>
              ))}
            </ol>
            <Button className="mt-2" size="sm" variant="secondary" icon={Plus} onClick={() => set({ blocs: [...p.blocs, { id: uid("bl"), titre: "", consigne: "" }] })}>Ajouter une sous-partie</Button>
          </div>

          <Field label="Consignes pour les alternants" hint="Une consigne par ligne. Affichées uniquement aux élèves en contrat d'apprentissage ou de professionnalisation."><Textarea rows={3} defaultValue={consignesAlternance(p).join("\n")} onBlur={(e) => set({ alternance: lignes(e.target.value) })} /></Field>
          <Field label="Erreurs fréquentes" hint="Une erreur par ligne."><Textarea rows={3} defaultValue={p.erreurs.join("\n")} onBlur={(e) => set({ erreurs: lignes(e.target.value) })} /></Field>
          <Field label="Points d'auto-vérification" hint="Un point par ligne. Modifier le texte d'une ligne conserve les cases déjà cochées par les étudiants.">
            <Textarea rows={4} defaultValue={p.verifications.map((x) => x.libelle).join("\n")}
              onBlur={(e) => set({ verifications: lignes(e.target.value).map((l, i) => ({ id: p.verifications[i]?.id ?? uid("vf"), libelle: l })) })} />
          </Field>
          <div className="flex justify-end"><Button size="sm" variant="danger" icon={Trash2} onClick={onSupprimer}>Supprimer cette partie</Button></div>
        </div>
      )}
    </li>
  );
}

function EditeurPlan() {
  const s = useAppState();
  const auteur = useAuteur();
  const enregistree = trameDe(s);
  const personnalisee = !!s.parametres?.trameRapport;
  const [brouillon, setBrouillon] = useState<TrameRapport>(() => structuredClone(enregistree));
  const [version, setVersion] = useState(0); // remonte les éditeurs (champs « une ligne par élément ») après annulation
  const [reset, setReset] = useState(false);
  const modifie = useMemo(() => JSON.stringify(brouillon.parties) !== JSON.stringify(enregistree.parties), [brouillon, enregistree]);
  const majPartie = (i: number, p: PartieTrame) => setBrouillon((b) => ({ ...b, parties: b.parties.map((x, j) => (j === i ? p : x)) }));
  const deplacer = (i: number, d: -1 | 1) => setBrouillon((b) => { const ps = [...b.parties]; [ps[i], ps[i + d]] = [ps[i + d], ps[i]]; return { ...b, parties: ps }; });

  return (
    <div className="space-y-4">
      <Callout title="Un plan propre à votre établissement">
        Le plan proposé reprend la structure de l&apos;annexe 1 de l&apos;arrêté (Partie 1 ≤ {REGLES.pagesMaxP1} p., Partie 2 ≤ {REGLES.pagesMaxP2} p., Partie 3 de {REGLES.pagesMinP3} à {REGLES.pagesMaxP3} p., {REGLES.pagesMaxTotal} p. maximum hors annexes et bibliographie, introduction et conclusion comprises par choix de l&apos;établissement, le texte ne les mentionnant pas ; Annexe n° 1 « Usage de l&apos;IA » au début du rapport) et des recommandations d&apos;usage marquées comme telles. Adaptez consignes, exemples et points de vérification : les étudiants voient la version enregistrée.
        <div className="mt-2"><Checkbox checked={!!s.parametres?.ue13EnPartie3} onChange={(v) => { actions.majParametres((p) => { p.ue13EnPartie3 = v || undefined; }); toast(v ? "Les étudiants peuvent rattacher leur problématique à l'UE 13" : "UE 13 retirée des choix de problématique", "info"); }}
          label="Autoriser l'UE 13 comme UE de rattachement de la problématique (Partie 3)" />
          <span className="mt-0.5 block text-xs text-slate-500">L&apos;annexe de l&apos;arrêté du 4 août 2025 demande un sujet « directement en rapport avec au moins une UE du DCG » sans exclure l&apos;UE 13. Désactivé par défaut, en attendant l&apos;avis de l&apos;inspection.</span></div>
        {personnalisee && enregistree.majLe && <span className="mt-1 block text-xs text-slate-500">Dernière modification le {formatDateHeure(enregistree.majLe)}{enregistree.majPar ? ` par ${enregistree.majPar}` : ""}.</span>}
      </Callout>
      <div className="no-print sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur">
        <span className="mr-auto text-sm text-slate-600">{modifie ? "Modifications non enregistrées" : personnalisee ? "Plan de l'établissement enregistré" : "Plan par défaut SupStage"}</span>
        <Button variant="ghost" icon={Undo2} disabled={!modifie} onClick={() => { setBrouillon(structuredClone(enregistree)); setVersion((v) => v + 1); }}>Annuler</Button>
        <Button variant="secondary" icon={RotateCcw} onClick={() => setReset(true)}>Revenir au plan par défaut</Button>
        <Button icon={Save} onClick={() => { actions.majTrameRapport(brouillon, auteur); toast("Plan du rapport enregistré : les étudiants voient la nouvelle version"); }}>Enregistrer</Button>
      </div>
      <ol className="space-y-2" key={version}>
        {brouillon.parties.map((p, i) => (
          <EditeurPartie key={p.id} p={p} onChange={(np) => majPartie(i, np)}
            onSupprimer={() => setBrouillon((b) => ({ ...b, parties: b.parties.filter((_, j) => j !== i) }))}
            onMonter={i > 0 ? () => deplacer(i, -1) : undefined} onDescendre={i < brouillon.parties.length - 1 ? () => deplacer(i, 1) : undefined} />
        ))}
      </ol>
      <Button variant="secondary" icon={Plus} onClick={() => setBrouillon((b) => ({ ...b, parties: [...b.parties, {
        id: uid("pt"), court: "Nouvelle partie", titre: "Titre à préciser", promos: ["DCG3"], objectif: "", attendus: [], blocs: [], erreurs: [], verifications: [],
      }] }))}>Ajouter une partie</Button>
      <Modal open={reset} onClose={() => setReset(false)} title="Revenir au plan par défaut ?"
        footer={<><Button variant="secondary" onClick={() => setReset(false)}>Annuler</Button>
          <Button variant="danger" icon={RotateCcw} onClick={() => { actions.majTrameRapport(null, auteur); setBrouillon(trameRapportDefaut()); setVersion((v) => v + 1); setReset(false); toast("Plan par défaut rétabli", "info"); }}>Rétablir</Button></>}>
        <p className="text-sm text-slate-700">Les consignes, exemples et points de vérification propres à votre établissement seront remplacés par le plan par défaut. Les cases déjà cochées par les étudiants sont conservées pour les points qui existent dans les deux versions.</p>
      </Modal>
    </div>
  );
}

/* ------------------------------------------------------------------ Rapports reçus */
const LABELS: VersionRapport["label"][] = ["V1", "V2", "Définitive"];

function CelluleVersion({ e, v, onRetour }: { e: Etudiant; v?: VersionRapport; onRetour: () => void }) {
  if (!v) return <span className="text-xs text-slate-500">Non déposée</span>;
  if (v.faitEtValide) return <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" />Fait et validé hors SupStage le {formatDate(v.faitEtValide.le)}</span>;
  return (
    <div className="space-y-1">
      <div className="text-xs"><LienDocument doc={v} /></div>
      <div className="flex flex-wrap items-center gap-1 text-xs text-slate-500">le {formatDate(v.date)} <BadgeDelai v={v} e={e} /></div>
      <button type="button" onClick={onRetour} className={cx("inline-flex items-center gap-1 text-xs font-medium hover:underline", v.retour ? "text-emerald-700" : "text-indigo-700")}>
        {v.retour ? <><CheckCircle2 className="h-3.5 w-3.5" />Retour envoyé</> : <><MessageSquareText className="h-3.5 w-3.5" />Donner un retour</>}
      </button>
    </div>
  );
}

function RapportsRecus() {
  const s = useAppState();
  const moi = useEnseignantId();
  const auteur = useAuteur();
  const [promo, setPromo] = useState<Promo>("DCG3");
  const [mesEleves, setMesEleves] = useState(!!moi);
  const [q, setQ] = useState("");
  const [cible, setCible] = useState<{ e: Etudiant; v: VersionRapport } | null>(null);
  const [comm, setComm] = useState("");
  const [annote, setAnnote] = useState<RefDocument | null>(null);
  const eleves = s.etudiants.filter((e) => e.promo === promo)
    .filter((e) => !mesEleves || !moi || e.tuteurPedagogiqueId === moi)
    .filter((e) => !q || `${e.prenom} ${e.nom}`.toLowerCase().includes(q.toLowerCase()));
  const nomEns = (id?: string) => { const t = s.enseignants.find((x) => x.id === id); return t ? `${t.prenom} ${t.nom}` : "—"; };
  const ouvrir = (e: Etudiant, v: VersionRapport) => { setCible({ e, v }); setComm(v.retour?.commentaire ?? ""); setAnnote(v.retour?.fichier || v.retour?.lien ? { fichier: v.retour.fichier ?? "", chemin: v.retour.chemin, lien: v.retour.lien } : null); };
  const ref = s.etudiants.find((e) => e.promo === promo);
  const deposees = (l: VersionRapport["label"]) => eleves.filter((e) => versionsAnnee(e).some((v) => v.label === l)).length;
  // DCG 2 : V1 = Partie 1, V2 = Partie 2 ; DCG 3 : rapport complet
  const colonnes = promo === "DCG2" ? LABELS.filter((l) => l !== "Définitive") : LABELS;

  return (
    <Card title="Rapports reçus" icon={Inbox} subtitle="Versions déposées par les étudiants, avec leur date limite. Ouvrez une version puis renvoyez un commentaire et, si besoin, le fichier annoté : l'étudiant le voit sous sa version.">
      <div className="-mt-5 mb-4"><BandeauStockageDevoirs pour="rapports" /></div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <FilterChips value={promo} onChange={setPromo} options={(["DCG2", "DCG3"] as Promo[]).map((p) => ({ value: p, label: promoLabel(p), count: s.etudiants.filter((e) => e.promo === p).length }))} />
          {moi && <Checkbox checked={mesEleves} onChange={setMesEleves} label="Mes étudiants seulement (tuteur pédagogique)" />}
        </div>
        <div className="sm:w-64"><SearchInput value={q} onChange={setQ} placeholder="Rechercher un étudiant…" /></div>
      </div>
      {eleves.length === 0 ? <EmptyState title="Aucun étudiant" /> : (
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Rapports reçus par étudiant">
          <table className="min-w-full text-sm">
            <thead><tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="py-2 pr-3">Étudiant</th>
              {colonnes.map((l) => { const ech = ref ? echeanceVersion(s, ref, l) : undefined; return (
                <th key={l} className="px-2 py-2">{libelleVersion(l, promo)} <span className="font-normal normal-case text-slate-500">({deposees(l)}/{eleves.length}{ech ? ` · limite ${formatDate(ech.date)}` : ""})</span></th>
              ); })}
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {eleves.map((e) => (
                <tr key={e.id} className="align-top">
                  <td className="py-2 pr-3"><p className="font-medium text-slate-800">{e.prenom} {e.nom}</p><p className="text-xs text-slate-500">Tuteur péda. : {nomEns(e.tuteurPedagogiqueId)}</p></td>
                  {colonnes.map((l) => { const v = versionsAnnee(e).find((x) => x.label === l); return (
                    <td key={l} className="px-2 py-2"><CelluleVersion e={e} v={v} onRetour={() => v && ouvrir(e, v)} /></td>
                  ); })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={!!cible} onClose={() => setCible(null)} size="lg" title={cible ? `Retour sur la version ${cible.v.label} — ${cible.e.prenom} ${cible.e.nom}` : ""}
        footer={cible && <>
          {cible.v.retour && <Button variant="ghost" className="mr-auto" onClick={() => { if (cible.v.retour?.chemin) void supprimerFichier(cible.v.retour.chemin); actions.retourVersion(cible.e.id, cible.v.id, null); setCible(null); toast("Retour retiré", "info"); }}>Retirer le retour</Button>}
          <Button variant="secondary" onClick={() => setCible(null)}>Annuler</Button>
          <Button disabled={!comm.trim() && !annote} onClick={() => {
            const ancien = cible.v.retour?.chemin;
            if (ancien && ancien !== annote?.chemin) void supprimerFichier(ancien);
            actions.retourVersion(cible.e.id, cible.v.id, { date: today(), auteur, commentaire: comm.trim(), ...(annote ? { fichier: annote.fichier, chemin: annote.chemin, lien: annote.lien } : {}) });
            setCible(null); toast(`Retour envoyé à ${cible.e.prenom} ${cible.e.nom}`);
          }}>Envoyer le retour</Button>
        </>}>
        {cible && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">Version déposée le {formatDate(cible.v.date)} : <LienDocument doc={cible.v} /> <BadgeDelai v={cible.v} e={cible.e} /></p>
            <Field label="Commentaire pour l'étudiant"><Textarea rows={6} value={comm} onChange={(ev) => setComm(ev.target.value)} placeholder="Points forts, points à reprendre, pages concernées…" /></Field>
            <div>
              <p className="mb-1.5 text-sm font-medium text-slate-700">Rapport annoté (facultatif)</p>
              {annote ? (
                <p className="flex flex-wrap items-center gap-2 text-sm"><LienDocument doc={annote} /><button type="button" className="text-xs text-rose-700 hover:underline" onClick={() => setAnnote(null)}>Retirer</button></p>
              ) : <BoutonDepot eleveId={cible.e.id} categorie="rapport" accept={ACCEPT_RAPPORT} variante="secondaire" libelle="Joindre le fichier annoté (PDF ou Word)" onDepose={setAnnote} />}
            </div>
            {cible.v.retour && <div><p className="mb-1 text-xs font-semibold uppercase text-slate-500">Retour actuel</p><RetourEnseignant v={cible.v} /></div>}
          </div>
        )}
      </Modal>
    </Card>
  );
}

/* ------------------------------------------------------------------ Aperçu */
function Apercu() {
  const s = useAppState();
  const trame = trameDe(s);
  const [actif, setActif] = useState(trame.parties[0]?.id ?? "");
  const partie = trame.parties.find((p) => p.id === actif) ?? trame.parties[0];
  return (
    <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
      <Card title="Plan du rapport" icon={FileText} padded={false} className="self-start"><div className="p-2"><SommairePlan parties={trame.parties} actif={partie?.id ?? ""} onChoisir={setActif} /></div></Card>
      <div className="min-w-0">{partie && <PartieDetail key={partie.id} partie={partie} alternant />}</div>
    </div>
  );
}

export default function PlanRapportEquipe() {
  const s = useAppState();
  const [tab, setTab] = useState<Onglet>("recus");
  const [notes, setNotes] = useState<Etudiant | null>(null);
  const trame = trameDe(s);
  return (
    <div>
      <PageHeader eyebrow="Évaluation pédagogique" icon={FileText} title="Rapports reçus, plan du rapport et guidage"
        subtitle="Les versions déposées par les étudiants (V1, V2, définitive) et vos retours, le plan balisé qu'ils voient (consignes, exemples, auto-vérification), modifiable par l'équipe, et l'avancement de chacun."
        actions={<Button variant="secondary" icon={Download} onClick={() => { telechargerDoc("trame-rapport-balisee.doc", "Rapport de stage UE 13 — trame balisée", trameWord(trame)); toast("Trame balisée téléchargée (.doc)"); }}>Trame balisée (.doc)</Button>} />
      <Tabs active={tab} onChange={setTab} tabs={[
        { id: "recus", label: "Rapports reçus", icon: Inbox },
        { id: "suivi", label: "Suivi de la rédaction", icon: Users },
        { id: "plan", label: "Modifier le plan", icon: Pencil },
        { id: "apercu", label: "Aperçu étudiant", icon: Eye },
      ]} />
      {tab === "recus" && <RapportsRecus />}
      {tab === "suivi" && <Suivi onNotes={setNotes} />}
      {tab === "plan" && <EditeurPlan />}
      {tab === "apercu" && <Apercu />}
      <Modal open={!!notes} onClose={() => setNotes(null)} title={notes ? `Notes de ${notes.prenom} ${notes.nom}` : ""} size="lg">
        {notes && (
          <ul className="space-y-3">
            {trame.parties.map((p) => { const sp = suiviDe(notes, p.id); return sp.notes ? (
              <li key={p.id}><p className="text-sm font-semibold text-slate-800">{p.court} <Badge className="ml-1">{etatInfo(sp.etat).label}</Badge></p>
                <p className="mt-1 whitespace-pre-wrap rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">{sp.notes}</p></li>
            ) : null; })}
          </ul>
        )}
      </Modal>
    </div>
  );
}
