"use client";
import { useMemo, useState } from "react";
import { PenLine, CheckCircle2, Clock, Lock, Download, FileSignature, ShieldCheck, Circle, AlertTriangle, Stamp, History, Undo2 } from "lucide-react";
import type { AppState, ConventionStage, IdentiteEtablissement, RoleSignataire, Stage } from "@/lib/types";
import { useStatutCloud } from "@/lib/cloud";
import { texteConvention, verifierConvention, nomConcorde, type VerificationConvention } from "@/lib/signature";
import { actions } from "@/lib/store";
import { libelleDocument, ORDRE_SIGNATURE, LIBELLE_SIGNATAIRE, prochainSignataire, etatConvention, formatDate, formatDateHeure, type EtatConvention, identiteDe, adresseEtablissement } from "@/lib/rules";
import { Badge, Button, Callout, Checkbox, Field, Input, cx, toast, type Tone } from "./ui";
import { BoutonDepot, LienDocument } from "./Depot";
import { modeDepot, supprimerFichier, type RefDocument } from "@/lib/documents";

export const TONE_CONVENTION: Record<EtatConvention, Tone> = {
  "Non créée": "slate", "Attente étudiant": "amber", "Attente tuteur": "amber", "Attente établissement": "sky", "Signée": "emerald",
};
export const BadgeConvention = ({ st }: { st: Stage }) => {
  const e = etatConvention(st);
  if (st.contrat) return st.conventionManuelle ? <Badge tone="emerald" icon={Stamp}>Contrat signé</Badge> : <Badge tone={e === "Non créée" ? "amber" : TONE_CONVENTION[e]}>Contrat à valider</Badge>;
  if (st.conventionManuelle) return <Badge tone="emerald" icon={Stamp}>Signée (manuscrite)</Badge>;
  return <Badge tone={TONE_CONVENTION[e]} icon={e === "Signée" ? CheckCircle2 : e === "Non créée" ? undefined : Clock}>{e === "Non créée" ? "Convention non créée" : e}</Badge>;
};

/** Frise du circuit de signature */
export function CircuitSignature({ st }: { st: Stage }) {
  const prochain = prochainSignataire(st);
  return (
    <ol className="grid gap-2 sm:grid-cols-3">
      {ORDRE_SIGNATURE.map((r, i) => {
        const sig = st.conventionDoc?.signatures[r];
        const actif = prochain === r;
        return (
          <li key={r} className={cx("rounded-lg border p-3 text-sm", sig || st.conventionManuelle ? "border-emerald-200 bg-emerald-50/60" : actif ? "border-indigo-300 bg-indigo-50/60" : "border-slate-200")}>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              {sig || st.conventionManuelle ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : actif ? <PenLine className="h-4 w-4 text-indigo-600" /> : <Circle className="h-4 w-4 text-slate-300" />}
              {i + 1}. {LIBELLE_SIGNATAIRE[r]}
            </p>
            {sig ? (
              <div className="mt-1.5">
                <p className="font-medium text-slate-800">{sig.nom}</p>
                <p className="text-xs text-slate-500">{sig.qualite}</p>
                <p className="mt-1 text-xs text-emerald-700">Signé le {formatDateHeure(sig.date)}</p>
              </div>
            ) : st.conventionManuelle ? <p className="mt-1.5 text-xs text-emerald-700">Signé à la main (convention papier)</p>
              : <p className="mt-1.5 text-xs text-slate-500">{actif ? "En attente de signature" : "Signera après l'étape précédente"}</p>}
          </li>
        );
      })}
    </ol>
  );
}

/** Corps de la convention : le texte figé s'il est signé, sinon le texte courant */
function CorpsConvention({ texte, c }: { texte: string; c: ConventionStage }) {
  const lignes = texte.split("\n");
  return (
    <div tabIndex={0} role="region" aria-label="Texte de la convention" className="max-h-96 overflow-y-auto rounded-lg border border-slate-200 bg-white p-5 text-sm leading-relaxed text-slate-700 print:max-h-none">
      {lignes.map((l, i) => i === 0 ? <p key={i} className="text-center text-xs uppercase tracking-wider text-slate-500">{l}</p>
        : i === 1 ? <h3 key={i} className="mt-1 text-center text-base font-semibold text-slate-900">{l}</h3>
        : /^Article \d+/.test(l) ? <p key={i} className="mt-3 font-semibold text-slate-800">{l}</p>
        : <p key={i} className={i === 2 ? "mt-3" : ""}>{l}</p>)}
      <p className="mt-3 font-semibold text-slate-800">Signatures électroniques</p>
      <ul className="list-disc pl-5">
        {ORDRE_SIGNATURE.map((r) => { const sg = c.signatures[r]; return <li key={r}>{LIBELLE_SIGNATAIRE[r]} : {sg ? `${sg.nom} (${sg.qualite}), le ${formatDateHeure(sg.date)}` : "non signé"}</li>; })}
      </ul>
    </div>
  );
}

const esc = (x: string) => x.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);

/** Dossier de preuve : convention + certificat de signature, à imprimer ou enregistrer en PDF. */
function ouvrirDossierPreuve(c: ConventionStage, texte: string, verif: VerificationConvention, id: IdentiteEtablissement) {
  const lignes = texte.split("\n").map((l, i) => i === 0 ? `<p class="ref">${esc(l)}</p>` : i === 1 ? `<h1>${esc(l)}</h1>` : /^Article \d+/.test(l) ? `<h2>${esc(l)}</h2>` : `<p>${esc(l)}</p>`).join("");
  const lignesSig = ORDRE_SIGNATURE.map((r, i) => {
    const sg = c.signatures[r];
    if (!sg) return `<tr><td>${i + 1}. ${esc(LIBELLE_SIGNATAIRE[r])}</td><td colspan="3"><i>Non signé</i></td></tr>`;
    return `<tr><td>${i + 1}. ${esc(LIBELLE_SIGNATAIRE[r])}</td><td><b>${esc(sg.nom)}</b><br>${esc(sg.qualite)}<br>${esc(sg.email ?? "—")}</td><td>${esc(formatDateHeure(sg.date))}<br><small>${sg.horodatageServeur ? "horodatage serveur (UTC : " + esc(sg.date) + ")" : "horodatage : " + esc(sg.date)}</small><br><small>IP : ${esc(sg.ip ?? "—")}</small></td><td class="h">${esc(sg.empreinte)}</td></tr>`;
  }).join("");
  const etat = verif.documentIntegre === null ? "Convention signée avant la mise en place du dossier de preuve : texte non figé."
    : verif.documentIntegre && verif.chaineIntegre !== false ? "Vérification réussie : le texte et les signatures n'ont pas été modifiés depuis leur apposition."
    : "ATTENTION : les empreintes recalculées ne correspondent pas. Le document a pu être modifié après signature.";
  const coord = [adresseEtablissement(id), id.telephone, id.email, id.uai ? `UAI ${id.uai}` : ""].filter(Boolean).join(" · ");
  const entete = id.nom || id.logo ? `<div class="entete">${id.logo && /^data:image\/(png|jpeg|webp);base64,/.test(id.logo) ? `<img src="${id.logo}" alt="">` : ""}<div>${id.nom ? `<b>${esc(id.nom)}</b>` : ""}${coord ? `<p>${esc(coord)}</p>` : ""}</div></div>` : "";
  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${esc(c.reference)} — convention signée</title><style>
body{font-family:Calibri,Arial,sans-serif;font-size:10.5pt;line-height:1.45;margin:1.6cm;color:#1e293b}h1{text-align:center;font-size:14pt;margin:4px 0 14px}h2{font-size:11pt;margin:12px 0 2px}p{margin:3px 0}.ref{text-align:center;font-size:8.5pt;letter-spacing:.08em;text-transform:uppercase;color:#64748b}
.preuve{page-break-before:always}table{width:100%;border-collapse:collapse;font-size:9pt;margin-top:8px}td,th{border:1px solid #cbd5e1;padding:6px;vertical-align:top;text-align:left}th{background:#f1f5f9}.h{font-family:Consolas,monospace;font-size:7.5pt;word-break:break-all}
.ok{padding:8px 10px;border-radius:6px;background:${verif.documentIntegre === false || verif.chaineIntegre === false ? "#fee2e2" : "#ecfdf5"};margin:10px 0}small{color:#64748b}
.entete{display:flex;align-items:center;gap:12px;border-bottom:1px solid #cbd5e1;padding-bottom:8px;margin-bottom:12px}.entete img{max-height:56px;max-width:140px}.entete p{margin:0;font-size:9pt;color:#475569}.entete b{font-size:11pt;color:#0f2240}
</style></head><body>${entete}${lignes}
<section class="preuve"><h1>Certificat de signature électronique</h1>
<p><b>Document :</b> ${esc(c.reference)} — convention de stage tripartite</p>
<p><b>Empreinte SHA-256 du texte signé :</b> <span class="h">${esc(c.empreinteDoc ?? "—")}</span></p>
<div class="ok">${esc(etat)}</div>
<table><thead><tr><th>Partie</th><th>Signataire</th><th>Date et origine</th><th>Empreinte de la signature (chaînée)</th></tr></thead><tbody>${lignesSig}</tbody></table>
<h2>Procédé utilisé</h2>
<p>Signature électronique simple au sens de l'article 25 du règlement (UE) n° 910/2014 (eIDAS) et de l'article 1367 du Code civil. Chaque signataire s'est connecté par un lien personnel envoyé à son adresse e-mail, a lu la convention, a recopié son nom et a confirmé son consentement.</p>
<p>Le texte a été figé à la première signature. Son empreinte SHA-256 permet de vérifier qu'il n'a pas été modifié : toute modification, même d'un caractère, change l'empreinte. Chaque signature est scellée par une empreinte calculée à partir de la précédente (ordre : étudiant, organisme d'accueil, établissement). En mode connecté, la date, l'adresse e-mail authentifiée et l'adresse IP sont relevées par le serveur et conservées dans un journal non modifiable.</p>
<p><small>Document généré le ${esc(formatDateHeure(new Date().toISOString()))}.</small></p>
</section></body></html>`;
  const w = window.open("", "_blank");
  if (!w) { toast("Autorisez les fenêtres pop-up pour ouvrir le dossier de preuve", "error"); return; }
  w.document.open(); w.document.write(html); w.document.close();
  setTimeout(() => w.print(), 400);
}

/** Bloc complet : document + circuit + action de signature pour le rôle connecté */
export function ConventionPanel({ s, st, role, signataire, sansEncartManuelle = false }: { s: AppState; st: Stage; role: RoleSignataire; signataire: { nom: string; qualite: string; email?: string }; sansEncartManuelle?: boolean }) {
  const [lu, setLu] = useState(false);
  const [nomSaisi, setNomSaisi] = useState("");
  const [voir, setVoir] = useState(role !== "etablissement");
  const cloud = useStatutCloud();
  const c = st.conventionDoc;
  const texte = useMemo(() => c?.contenuFige ?? texteConvention(s, st), [c?.contenuFige, s, st]);
  const verif = useMemo(() => verifierConvention(c), [c]);
  if (!c) return st.conventionManuelle ? <EncartManuelle st={st} />
    : st.contrat ? <Callout tone="amber">Le {libelleDocument(st)} n&apos;a pas encore été validé par l&apos;équipe pédagogique.</Callout>
    : <Callout tone="amber">La convention de ce stage n&apos;a pas encore été créée par l&apos;équipe pédagogique.</Callout>;

  // Identité du signataire : celle du compte connecté (mode Supabase), sinon celle de la fiche
  const etu = s.etudiants.find((x) => x.id === st.etudiantId);
  const tut = s.tuteurs.find((x) => x.id === st.tuteurId);
  const moi = cloud.etat === "pret" && cloud.compte?.type === "enseignant" ? s.enseignants.find((x) => x.id === cloud.compte?.ref_id) : undefined;
  const qui = role === "etablissement" && moi ? { nom: `${moi.prenom} ${moi.nom}`, qualite: `${moi.fonction}, pour le chef d'établissement` } : signataire;
  const email = cloud.etat === "pret" ? cloud.email
    : signataire.email ?? (role === "etudiant" ? etu?.email : role === "tuteur" ? tut?.email : s.enseignants.find((x) => `${x.prenom} ${x.nom}` === qui.nom)?.email) ?? "";

  const prochain = prochainSignataire(st);
  const aMoi = prochain === role;
  const dejaSigne = !!c.signatures[role];
  const idx = ORDRE_SIGNATURE.indexOf(role);
  const nomOk = nomConcorde(nomSaisi, qui.nom);
  const altere = verif.documentIntegre === false || verif.chaineIntegre === false;
  return (
    <div className="space-y-4">
      <CircuitSignature st={st} />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" icon={FileSignature} onClick={() => setVoir((v) => !v)}>{voir ? "Masquer la convention" : "Lire la convention"}</Button>
        <Button size="sm" variant="ghost" icon={Download} onClick={() => ouvrirDossierPreuve(c, texte, verif, identiteDe(s))}>{Object.keys(c.signatures).length ? "Dossier de preuve (PDF)" : "Imprimer / PDF"}</Button>
        {altere ? <Badge tone="rose" icon={AlertTriangle}>Document modifié après signature</Badge>
          : verif.documentIntegre ? <Badge tone="emerald" icon={ShieldCheck}>Texte figé et intègre</Badge>
          : Object.keys(c.signatures).length ? <Badge tone="slate">Signée avant la mise en place du dossier de preuve</Badge>
          : <Badge tone="slate" icon={ShieldCheck}>Signature électronique simple (eIDAS)</Badge>}
      </div>
      {voir && <CorpsConvention texte={texte} c={c} />}
      {st.conventionManuelle ? (
        sansEncartManuelle ? null : <EncartManuelle st={st} />
      ) : prochain === null ? (
        <Callout tone="emerald" icon={ShieldCheck} title="Convention entièrement signée">Le texte signé, les empreintes et le certificat de signature sont conservés dans le dossier de l&apos;étudiant. Téléchargez le dossier de preuve pour l&apos;archiver.</Callout>
      ) : dejaSigne ? (
        <Callout icon={Clock}>Vous avez signé. En attente : {LIBELLE_SIGNATAIRE[prochain].toLowerCase()}.</Callout>
      ) : aMoi ? (
        <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
          <p className="text-sm font-medium text-slate-800">Signer en tant que {qui.nom} <span className="font-normal text-slate-500">({qui.qualite}{email ? ` · ${email}` : ""})</span></p>
          <Checkbox checked={lu} onChange={setLu} label={<>J&apos;ai lu l&apos;intégralité de la convention et j&apos;en accepte les termes. Je reconnais que ma signature électronique a la même valeur qu&apos;une signature manuscrite.</>} />
          <label className="block text-sm text-slate-700">
            Recopiez votre nom pour signer : <b>{qui.nom}</b>
            <input value={nomSaisi} onChange={(ev) => setNomSaisi(ev.target.value)} placeholder="Prénom Nom" aria-label="Nom du signataire"
              className="mt-1.5 block w-full max-w-sm rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100" />
            {nomSaisi && !nomOk && <span className="mt-1 block text-xs text-rose-600">Le nom saisi ne correspond pas.</span>}
          </label>
          <Button variant="success" icon={PenLine} disabled={!lu || !nomOk || !email} onClick={() => {
            if (actions.signerConvention(st.id, role, qui.nom, qui.qualite, email, texte)) { toast(prochain === "etablissement" ? "Convention signée par les trois parties" : "Signature enregistrée, horodatée et scellée"); setNomSaisi(""); setLu(false); }
            else toast("Signature impossible : ce n'est pas votre tour, ou le document a été modifié", "error");
          }}>Signer électroniquement</Button>
          {email && (!lu || !nomOk) && <p className="text-xs text-slate-500">Pour activer la signature : {!lu ? "cochez la case de lecture" : ""}{!lu && !nomOk ? " et " : ""}{!nomOk ? "recopiez votre nom" : ""}.</p>}
          {!email && <p className="text-xs text-rose-600">Aucune adresse e-mail n&apos;est enregistrée pour ce signataire : la signature est impossible.</p>}
        </div>
      ) : (
        <Callout icon={Lock}>Votre signature sera possible après celle de : {LIBELLE_SIGNATAIRE[ORDRE_SIGNATURE[idx - 1]].toLowerCase()}.</Callout>
      )}
    </div>
  );
}

/* ---------- Signature manuscrite (convention papier) ---------- */

/** Encart en lecture : convention signée à la main et validée par l'équipe */
export function EncartManuelle({ st }: { st: Stage }) {
  const m = st.conventionManuelle;
  if (!m) return null;
  if (st.contrat) return (
    <Callout tone="emerald" icon={Stamp} title={`${libelleDocument(st)[0].toUpperCase()}${libelleDocument(st).slice(1)} signé`}>
      Contrat signé par l&apos;alternant et l&apos;employeur{m.dateSignature ? ` le ${formatDate(m.dateSignature)}` : ""}, vérifié et validé par {m.validePar} le {formatDateHeure(m.valideLe)}. Il tient lieu de convention de stage.
      <span className="mt-1 block">{m.scan ? <>Copie numérisée : <LienDocument doc={m.scan} /></> : "Copie numérisée non déposée."}</span>
    </Callout>
  );
  return (
    <Callout tone="emerald" icon={Stamp} title="Convention signée à la main">
      Signature manuscrite des parties{m.dateSignature ? ` le ${formatDate(m.dateSignature)}` : ""}, validée par {m.validePar} le {formatDateHeure(m.valideLe)}. Elle vaut validation au même titre qu&apos;une signature électronique.
      <span className="mt-1 block">{m.scan ? <>Copie numérisée : <LienDocument doc={m.scan} /></> : "Copie numérisée non déposée."}</span>
    </Callout>
  );
}

/** Identité de la personne de l'équipe qui valide : le compte connecté, sinon celle fournie (démonstration). */
function useValideur(s: AppState, defaut: { nom: string; email?: string }) {
  const cloud = useStatutCloud();
  if (cloud.etat === "pret") {
    const ens = cloud.compte?.type === "enseignant" ? s.enseignants.find((x) => x.id === cloud.compte?.ref_id) : undefined;
    return { nom: ens ? `${ens.prenom} ${ens.nom}` : cloud.email, email: cloud.email };
  }
  return { nom: defaut.nom, email: defaut.email ?? s.enseignants.find((x) => `${x.prenom} ${x.nom}` === defaut.nom)?.email };
}

/**
 * Espace équipe : case « Convention signée manuellement », date de signature, copie numérisée facultative
 * (stockage choisi par l'établissement : intégré, lien, Google Drive ou OneDrive), trace de la validation.
 */
export function ValidationManuellePanel({ s, st, valideurDefaut }: { s: AppState; st: Stage; valideurDefaut: { nom: string; email?: string } }) {
  const moi = useValideur(s, valideurDefaut);
  const [coche, setCoche] = useState(false);
  const [dateSig, setDateSig] = useState("");
  const [scan, setScan] = useState<RefDocument | null>(null);
  const [retrait, setRetrait] = useState(false);
  const m = st.conventionManuelle;
  const journal = st.journalConvention ?? [];
  const contrat = !!st.contrat;
  const doc = libelleDocument(st);
  const aide = modeDepot() === "lien"
    ? contrat ? "Déposez le contrat scanné dans l'espace de stockage de l'établissement, puis collez ou choisissez son lien de partage." : "Déposez la convention scannée dans l'espace de stockage de l'établissement, puis collez ou choisissez son lien de partage."
    : "PDF de préférence (5 Mo maximum).";

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Stamp className="h-4 w-4 text-slate-500" />{contrat ? `Validation du ${doc}` : "Signature manuscrite (convention papier)"}</p>
      {m ? (
        <>
          <EncartManuelle st={st} />
          <div className="flex flex-wrap items-center gap-2">
            <BoutonDepot eleveId={st.etudiantId} categorie="convention" variante="secondaire"
              libelle={m.scan ? "Remplacer la copie numérisée" : "Ajouter la copie numérisée"}
              onDepose={(r) => {
                const ancien = m.scan?.chemin;
                actions.deposerScanConvention(st.id, r, moi.nom, moi.email);
                if (ancien && ancien !== r.chemin) void supprimerFichier(ancien);
                toast("Copie numérisée enregistrée dans le dossier de l'étudiant");
              }} />
            {!retrait
              ? <Button size="sm" variant="ghost" icon={Undo2} onClick={() => setRetrait(true)}>Retirer la validation</Button>
              : <span className="inline-flex items-center gap-2 text-xs text-slate-600">Confirmer le retrait ?
                  <Button size="sm" variant="danger" onClick={() => { actions.retirerConventionManuelle(st.id, moi.nom, moi.email); setRetrait(false); toast("Validation manuelle retirée (la trace est conservée)", "info"); }}>Oui, retirer</Button>
                  <Button size="sm" variant="secondary" onClick={() => setRetrait(false)}>Non</Button>
                </span>}
          </div>
        </>
      ) : (
        <>
          {contrat
            ? <Checkbox checked={coche} onChange={setCoche} label={<><b>Contrat signé</b> par l&apos;alternant et l&apos;employeur ({doc}). Je l&apos;ai vérifié (dates, rythme, maître d&apos;apprentissage ou tuteur) : il tient lieu de convention de stage.</>} />
            : <Checkbox checked={coche} onChange={setCoche} label={<><b>Convention signée manuellement</b> par l&apos;étudiant, l&apos;organisme d&apos;accueil et l&apos;établissement. Je l&apos;ai vérifiée : elle vaut validation au même titre qu&apos;une signature électronique.</>} />}
          {coche && (
            <div className="space-y-3 pl-6">
              <Field label={contrat ? "Date de signature du contrat (facultatif)" : "Date de la dernière signature (facultatif)"}>
                <Input type="date" value={dateSig} onChange={(ev) => setDateSig(ev.target.value)} className="max-w-[12rem]" />
              </Field>
              <div>
                <p className="mb-1 text-xs font-medium text-slate-700">Copie numérisée (facultatif)</p>
                {scan ? (
                  <p className="flex flex-wrap items-center gap-2 text-sm"><LienDocument doc={scan} /><button type="button" className="text-xs text-slate-500 hover:underline" onClick={() => { void supprimerFichier(scan.chemin); setScan(null); }}>retirer</button></p>
                ) : (
                  <BoutonDepot eleveId={st.etudiantId} categorie="convention" variante="secondaire" libelle={contrat ? "Joindre le contrat scanné" : "Joindre la convention scannée"} onDepose={setScan} />
                )}
                <p className="mt-1 text-xs text-slate-500">{aide} Elle sera rangée dans le dossier de l&apos;étudiant.</p>
              </div>
              <Button variant="success" icon={CheckCircle2} disabled={!moi.nom} onClick={() => {
                actions.validerConventionManuelle(st.id, { validePar: moi.nom, email: moi.email, dateSignature: dateSig || undefined, scan: scan ?? undefined });
                toast(contrat ? "Contrat validé" : "Convention validée (signature manuscrite)");
                setCoche(false); setScan(null); setDateSig("");
              }}>{contrat ? "Valider le contrat" : "Valider la convention"}</Button>
              <p className="text-xs text-slate-500">Validation enregistrée au nom de <b>{moi.nom || "—"}</b>{moi.email ? ` (${moi.email})` : ""}, avec la date et l&apos;heure.</p>
            </div>
          )}
        </>
      )}
      {journal.length > 0 && (
        <details className="text-xs text-slate-600">
          <summary className="flex cursor-pointer items-center gap-1.5 font-medium text-slate-700"><History className="h-3.5 w-3.5" />Historique ({journal.length})</summary>
          <ul className="mt-2 space-y-1 pl-5">
            {[...journal].reverse().map((ev, i) => <li key={i} className="list-disc">{formatDateHeure(ev.date)} · {ev.par}{ev.email && ev.email !== ev.par ? ` (${ev.email})` : ""} · {ev.action}</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}
