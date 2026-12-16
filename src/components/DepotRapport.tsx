"use client";
// Dépôt du rapport de stage par l'étudiant (DCG 2 et DCG 3), dans « Mon rapport de stage ».
//   • V1 et V2 : PDF, Word (.docx, .doc) ou OpenDocument (.odt), pour que l'enseignant puisse annoter ;
//   • version définitive : PDF uniquement (version figée), checklist et pagination conformes ;
//   • chaque version a sa date limite, lue dans le calendrier du guide de la promotion ;
//     un dépôt après la date est accepté mais marqué « en retard » ;
//   • le retour de l'enseignant (commentaire + fichier annoté éventuel) s'affiche sous la version.
import { useRef, useState } from "react";
import { AlertTriangle, CalendarClock, CheckCircle2, FileStack, FileUp, FolderOpen, Loader2, Lock, MessageSquareText, Send } from "lucide-react";
import { TAILLE_MAX_RAPPORT_DRIVE, deposerRapportCloud, useCibleRapport } from "@/lib/rapportsCloud";
import { actions, useAppState } from "@/lib/store";
import { REGLES, compterPagesPdf, controlePagination, echeanceVersion, formatDate, joursAvant, stagesDe, versionEnRetard, versionsAnnee, libelleVersion, promoLabel } from "@/lib/rules";
import { ACCEPT_RAPPORT, lienValide, modeDepot, supprimerFichier, televerser, verifierFichier, type RefDocument } from "@/lib/documents";
import type { Etudiant, VersionRapport } from "@/lib/types";
import { Badge, Button, Callout, Card, Checkbox, Field, Input, Select, toast } from "./ui";
import { LienDocument, SelecteursCloud } from "./Depot";

const LABELS: VersionRapport["label"][] = ["V1", "V2", "Définitive"];
const estPdf = (nom: string) => /\.pdf$/i.test(nom);

/** Badge « à temps » / « en retard » d'une version déposée */
export function BadgeDelai({ v, e }: { v: VersionRapport; e?: Etudiant }) {
  const s = useAppState();
  // versions déposées avant l'enregistrement des échéances : date limite actuelle du calendrier
  const ech = v.echeance ?? (e ? echeanceVersion(s, e, v.label)?.date : undefined);
  if (!ech) return null;
  return versionEnRetard({ ...v, echeance: ech })
    ? <Badge tone="rose" icon={AlertTriangle}>En retard (limite {formatDate(ech)})</Badge>
    : <Badge tone="emerald">À temps</Badge>;
}

/** Retour de l'enseignant sous une version */
export function RetourEnseignant({ v }: { v: VersionRapport }) {
  if (!v.retour) return null;
  return (
    <div className="rounded-md bg-sky-50 px-3 py-2 text-sm text-sky-950">
      <p className="mb-0.5 flex items-center gap-1 text-xs font-semibold text-sky-800"><MessageSquareText className="h-3.5 w-3.5" />Retour de {v.retour.auteur} · {formatDate(v.retour.date)}</p>
      {v.retour.commentaire && <p className="whitespace-pre-wrap">{v.retour.commentaire}</p>}
      {(v.retour.fichier || v.retour.lien) && <p className="mt-1 text-xs">Rapport annoté : <LienDocument doc={v.retour} /></p>}
    </div>
  );
}

export function DepotRapport({ e }: { e: Etudiant }) {
  const s = useAppState();
  const fileRef = useRef<HTMLInputElement>(null);
  // DCG 2 : V1 = Partie 1, V2 = Partie 2 (pas de version définitive) ; DCG 3 : rapport complet V1, V2, définitive
  const dcg2 = e.promo === "DCG2";
  const labels = dcg2 ? LABELS.filter((l) => l !== "Définitive") : LABELS;
  const deCetteAnnee = versionsAnnee(e);
  const prochaine: VersionRapport["label"] = deCetteAnnee.some((v) => v.label === "V2") ? (dcg2 ? "V2" : "Définitive") : deCetteAnnee.some((v) => v.label === "V1") ? "V2" : "V1";
  const plusieursAnnees = e.rapport.versions.some((v) => (v.annee ?? e.promo) !== e.promo);
  const [label, setLabel] = useState<VersionRapport["label"]>(prochaine);
  const [fichier, setFichier] = useState<string>("");
  const [fichierObj, setFichierObj] = useState<File | null>(null);
  const [lienRapport, setLienRapport] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [progres, setProgres] = useState<number | null>(null);
  const mode = modeDepot();
  // Le tuteur pédagogique a relié son Drive / OneDrive / Nuage : le rapport y est déposé à son nom
  const { cible } = useCibleRapport(e.id);
  const [pagesPdf, setPagesPdf] = useState<number | undefined>();
  const [p, setP] = useState({ p1: e.rapport.partie1.pages, p2: e.rapport.partie2.pages, p3: e.rapport.partie3.pages, annexes: e.rapport.versions[e.rapport.versions.length - 1]?.pagesAnnexes ?? 10 });
  // Attestations déjà vérifiées par l'équipe : la case est cochée d'office (l'élève peut la décocher)
  const attestationsVerifiees = stagesDe(s, e.id).length > 0 && stagesDe(s, e.id).every((st) => st.attestation.statut !== "Manquante" || st.dateFin > new Date().toISOString().slice(0, 10));
  const [chk, setChk] = useState({ attestations: attestationsVerifiees, anonymisation: e.rapport.anonymisation, charteIA: e.rapport.annexeCharteIA });

  const echeance = echeanceVersion(s, e, label);
  const jours = echeance ? joursAvant(echeance.date) : undefined;
  const dejaDeposee = versionsAnnee(e).filter((v) => v.label === label).slice(-1)[0];
  const erreurs = controlePagination(p.p1, p.p2, dcg2 ? 0 : p.p3, dcg2);
  const stagesOk = stagesDe(s, e.id).every((st) => st.attestation.statut !== "Manquante" || st.dateFin > new Date().toISOString().slice(0, 10));
  const checklistOk = chk.attestations && chk.anonymisation && chk.charteIA;
  const ecartPdf = pagesPdf !== undefined && pagesPdf < p.p1 + p.p2 + (dcg2 ? 0 : p.p3);
  const definitiveNonPdf = label === "Définitive" && !!fichier && !estPdf(fichier);
  // Établissement « liens de partage » sans Drive du tuteur relié : SupStage ne garde pas le fichier, le lien est obligatoire
  const lienObligatoire = mode === "lien" && !cible;
  const bloque = envoi || !(fichier || lienValide(lienRapport)) || (lienObligatoire && !lienValide(lienRapport)) || definitiveNonPdf || (label === "Définitive" && (erreurs.length > 0 || !checklistOk));

  const onFile = async (f?: File) => {
    if (!f) return;
    if (cible && f.size > TAILLE_MAX_RAPPORT_DRIVE) { toast(`Fichier trop lourd (${(f.size / 1024 / 1024).toFixed(1)} Mo) : 20 Mo maximum.`, "error"); return; }
    const err = verifierFichier(f, "rapport");
    if (err && mode === "fichier" && !(cible && /\.(pdf|docx?|odt)$/i.test(f.name))) { toast(err, "error"); return; }
    if (err && !/\.(pdf|docx?|odt)$/i.test(f.name)) { toast(err, "error"); return; }
    setFichier(f.name); setFichierObj(f); setLienRapport("");
    const n = await compterPagesPdf(f);
    setPagesPdf(n);
    toast(n !== undefined ? `${f.name} : ${n} page(s) détectée(s)` : `${f.name} chargé`, "info");
  };

  return (
    <Card id="depot-rapport" className="scroll-mt-20" title="Déposer mon rapport" icon={FileStack}
      subtitle={dcg2 ? `DCG 2 : Partie 1 (V1) puis Partie 2 (V2), en PDF, Word ou OpenDocument · Partie 1 ≤ ${REGLES.pagesMaxP1} p. · Partie 2 ≤ ${REGLES.pagesMaxP2} p. · la Partie 3 et le rapport complet se déposent en DCG 3` : `V1 et V2 en PDF, Word ou OpenDocument · version définitive en PDF · Partie 1 ≤ ${REGLES.pagesMaxP1} p. · Partie 2 ≤ ${REGLES.pagesMaxP2} p. · Partie 3 ${REGLES.pagesMinP3}–${REGLES.pagesMaxP3} p. · Total ≤ ${REGLES.pagesMaxTotal} p. hors annexes et bibliographie`}>
      {e.rapport.versions.length > 0 && (
        <div className="mb-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Versions déposées">
          <table className="min-w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500"><tr><th className="py-1.5">Version</th><th>Déposée le</th><th>Délai</th><th>Fichier</th><th>P1</th><th>P2</th><th>P3</th><th>Total</th><th>Annexes</th><th>Checklist</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {e.rapport.versions.map((v) => { const an = v.annee ?? e.promo; const err = controlePagination(v.pagesP1, v.pagesP2, v.pagesP3, an === "DCG2"); return [
                <tr key={v.id} className={an !== e.promo ? "text-slate-500" : undefined}>
                  <td className="py-1.5"><Badge tone={v.label === "Définitive" ? "emerald" : an !== e.promo ? "slate" : "indigo"}>{plusieursAnnees ? `${promoLabel(an)} · ` : ""}{libelleVersion(v.label, an)}</Badge></td>
                  <td className="text-xs">{formatDate(v.date)}</td>
                  <td className="text-xs"><BadgeDelai v={v} e={e} /></td>
                  <td className="text-xs text-slate-500"><LienDocument doc={v} />{v.pagesPdf ? ` (${v.pagesPdf} p.)` : ""}</td>
                  <td>{v.pagesP1}</td><td>{v.pagesP2}</td><td>{v.pagesP3}</td><td className={err.length ? "font-semibold text-rose-600" : "font-semibold"}>{v.pagesP1 + v.pagesP2 + v.pagesP3}</td><td className="text-xs">{v.pagesAnnexes}</td>
                  <td>{v.checklist.attestations && v.checklist.anonymisation && v.checklist.charteIA ? <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-label="Checklist complète" /> : <AlertTriangle className="h-4 w-4 text-amber-500" aria-label="Checklist incomplète" />}</td>
                </tr>,
                v.retour ? <tr key={`${v.id}-retour`}><td colSpan={10} className="pb-2"><RetourEnseignant v={v} /></td></tr> : null,
              ]; })}
            </tbody>
          </table>
        </div>
      )}

      {cible && (
        <div className="mb-4 flex items-start gap-3 rounded-lg bg-emerald-50/70 px-3.5 py-3 text-sm text-emerald-950 ring-1 ring-emerald-200">
          <FolderOpen className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <p>Votre rapport est envoyé directement dans le <b>{cible.libelle}</b> de {cible.tuteur} (dossier « Rapports de stage »), à son nom : vous n&apos;avez aucun compte ni partage à régler. Fichier jusqu&apos;à 20 Mo.</p>
        </div>
      )}

      {echeance && dejaDeposee && (
        <div className="mb-4"><Callout tone="emerald" icon={CheckCircle2} title={`Version ${libelleVersion(label, e.promo)} déposée le ${formatDate(dejaDeposee.date)}`}>
          Rien d&apos;autre à faire pour cette version. Un nouveau dépôt la remplacerait (date limite : {formatDate(echeance.date)}).
        </Callout></div>
      )}
      {echeance && !dejaDeposee && (
        <div className="mb-4"><Callout tone={jours !== undefined && jours < 0 ? "amber" : "indigo"} icon={CalendarClock} title={`Version ${libelleVersion(label, e.promo)} : à déposer au plus tard le ${formatDate(echeance.date)}`}>
          {jours !== undefined && jours < 0 ? "La date limite est passée : le dépôt reste possible, mais il sera marqué « en retard » pour votre enseignant." : jours === 0 ? "C'est aujourd'hui." : `Il reste ${jours} jour(s). Repère du calendrier : « ${echeance.libelle} ».`}
        </Callout></div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Version"><Select value={label} onChange={(ev) => setLabel(ev.target.value as VersionRapport["label"])}>{labels.map((l) => <option key={l} value={l}>{libelleVersion(l, e.promo)}</option>)}</Select></Field>
            <Field label="Fichier du rapport">
              <button type="button" onClick={() => fileRef.current?.click()} className="flex w-full items-center gap-1.5 truncate rounded-lg bg-white px-3 py-2 text-left text-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50"><FileUp className="h-4 w-4 shrink-0 text-indigo-600" />{fichier || (label === "Définitive" ? "Choisir un PDF…" : "Choisir un fichier…")}</button>
              <input ref={fileRef} type="file" accept={label === "Définitive" ? ".pdf" : ACCEPT_RAPPORT} className="hidden" aria-label="Fichier du rapport" onChange={(ev) => { void onFile(ev.target.files?.[0]); ev.target.value = ""; }} />
            </Field>
          </div>
          {definitiveNonPdf && <Callout tone="rose" icon={Lock}>La version définitive se dépose en PDF : dans Word, « Fichier › Enregistrer sous › PDF ».</Callout>}
          {mode !== "demo" && !cible && (
            <Field label={mode === "lien" ? "Lien de partage du rapport (obligatoire)" : "… ou lien de partage (fichier de plus de 5 Mo)"} hint="Google Drive, OneDrive, Dropbox… accessible à l'équipe pédagogique.">
              <Input placeholder="https://" value={lienRapport} onChange={(ev) => { setLienRapport(ev.target.value); if (ev.target.value) { setFichier(""); setFichierObj(null); } }} />
              <SelecteursCloud className="mt-2" onChoisi={(f) => { setLienRapport(f.url); setFichier(""); setFichierObj(null); }} />
            </Field>
          )}
          {lienObligatoire && fichier && !lienValide(lienRapport) && <Callout tone="amber">Le fichier sert seulement à compter les pages : votre établissement reçoit les rapports par <b>lien de partage</b>. Collez ce lien ci-dessus pour pouvoir déposer.</Callout>}
          {pagesPdf !== undefined && <p className="text-xs text-slate-600">Contrôle automatique : <b>{pagesPdf} pages</b> détectées dans le fichier (annexes et bibliographie incluses{estPdf(fichier) ? "" : ", d'après le dernier enregistrement du document"}).</p>}
          <div className={dcg2 ? "grid grid-cols-3 gap-2" : "grid grid-cols-4 gap-2"}>
            <Field label="Partie 1"><Input type="number" min={0} value={p.p1} onChange={(ev) => setP({ ...p, p1: Number(ev.target.value) })} /></Field>
            <Field label="Partie 2"><Input type="number" min={0} value={p.p2} onChange={(ev) => setP({ ...p, p2: Number(ev.target.value) })} /></Field>
            {!dcg2 && <Field label="Partie 3"><Input type="number" min={0} value={p.p3} onChange={(ev) => setP({ ...p, p3: Number(ev.target.value) })} /></Field>}
            <Field label="Annexes"><Input type="number" min={0} value={p.annexes} onChange={(ev) => setP({ ...p, annexes: Number(ev.target.value) })} /></Field>
          </div>
          {(() => { const t = p.p1 + p.p2 + (dcg2 ? 0 : p.p3); return <p className="text-sm">Total comptabilisé : <b className={t > REGLES.pagesMaxTotal ? "text-rose-600" : "text-slate-900"}>{t} / {REGLES.pagesMaxTotal} pages</b>{dcg2 ? " (Parties 1 et 2)" : ""}</p>; })()}
          {erreurs.length > 0 ? (
            <Callout tone={label === "Définitive" ? "rose" : "amber"} icon={AlertTriangle} title={label === "Définitive" ? "Dépôt définitif bloqué" : "Points de non-conformité (dépôt intermédiaire autorisé)"}>
              <ul className="list-disc pl-4">{erreurs.map((x) => <li key={x}>{x}</li>)}</ul>
            </Callout>
          ) : <Callout tone="emerald" icon={CheckCircle2}>Pagination conforme au référentiel.</Callout>}
          {ecartPdf && <Callout tone="amber">Le fichier contient moins de pages que la pagination déclarée : vérifiez votre saisie.</Callout>}
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-slate-700">Auto-checklist pré-dépôt</p>
          <div className="space-y-2.5 rounded-lg border border-slate-200 p-4">
            <Checkbox checked={chk.attestations} onChange={(v) => setChk({ ...chk, attestations: v })} label={<>Mes attestations de stage sont collectées {stagesOk ? <Badge tone="emerald">vérifié au dossier</Badge> : <Badge tone="rose">attestation manquante au dossier</Badge>}</>} />
            <Checkbox checked={chk.anonymisation} onChange={(v) => setChk({ ...chk, anonymisation: v })} label="L'établissement de formation est anonymisé (page de garde, en-têtes, remerciements)" />
            <Checkbox checked={chk.charteIA} onChange={(v) => setChk({ ...chk, charteIA: v })} label="L'Annexe n° 1 « Usage de l'IA » (modèle du SIEC) est complétée, signée et placée au début du rapport" />
          </div>
          {label === "Définitive" && !checklistOk && <Callout tone="rose" icon={Lock}>La version définitive exige les trois points de la checklist.</Callout>}
          <Button icon={envoi ? Loader2 : Send} disabled={bloque} className="w-full" onClick={async () => {
            let ref: RefDocument;
            if (lienValide(lienRapport)) ref = { fichier: fichier || `Rapport ${label} (lien)`, lien: lienRapport.trim() };
            else if (fichierObj && cible) {
              setEnvoi(true); setProgres(0);
              const r = await deposerRapportCloud(fichierObj, label, e.id, setProgres);
              setEnvoi(false); setProgres(null);
              if (!r.ok) { toast(r.message, "error"); return; }
              ref = { fichier: r.nom, lien: r.lien };
            }
            else if (fichierObj && mode === "fichier") {
              setEnvoi(true); const r = await televerser(fichierObj, e.id, "rapport"); setEnvoi(false);
              if (typeof r === "string") { toast(r, "error"); return; }
              ref = r;
            } else if (mode === "demo") ref = { fichier };
            else { toast("Collez le lien de partage de votre rapport : le fichier seul ne peut pas être envoyé.", "error"); return; }
            const ancienne = deCetteAnnee.find((v) => v.label === label);
            actions.deposerVersion(e.id, { label, fichier: ref.fichier, chemin: ref.chemin, lien: ref.lien, pagesPdf, pagesP1: p.p1, pagesP2: p.p2, pagesP3: dcg2 ? 0 : p.p3, pagesAnnexes: p.annexes, checklist: chk, echeance: echeance?.date });
            if (ancienne?.chemin && ancienne.chemin !== ref.chemin) void supprimerFichier(ancienne.chemin); // seule la dernière V1 / V2 / définitive est conservée
            toast(ancienne ? `Version ${label} remplacée` : cible ? `Version ${label} déposée dans le ${cible.libelle} de ${cible.tuteur}` : `Version ${label} déposée : votre enseignant la retrouve dans « Rapports reçus »`); setFichier(""); setFichierObj(null); setLienRapport(""); setPagesPdf(undefined);
          }}>{envoi ? `Envoi du fichier…${progres !== null ? ` ${Math.round(progres * 100)} %` : ""}` : `Déposer la version ${libelleVersion(label, e.promo)}`}</Button>
          {deCetteAnnee.some((v) => v.label === label) && <p className="text-center text-xs text-slate-500">Une version {label} existe déjà : elle sera remplacée (et le retour de l&apos;enseignant sur l&apos;ancienne avec elle).</p>}
        </div>
      </div>
    </Card>
  );
}
