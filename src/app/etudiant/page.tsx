"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Repeat,
  ClipboardList, Upload, Target, MessagesSquare, NotebookPen, FileStack, Lightbulb, Briefcase, Plus, PhoneCall, Trash2,
  Save, Send, Lock, FileSignature, AlertTriangle, CheckCircle2, BookOpen, FileUp, GraduationCap,
  Loader2,
} from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import {
  REGLES, RUBRIQUES_FICHE, stagesDe, promoLabel, formatDate, controlePagination, compterPagesPdf, libelleUE, ficheRequise,
  pagination, profilAlternance, semainesValidees, type RubriqueKey, uesProblematique } from "@/lib/rules";
import type { Etudiant, TypeStructure, CanalCandidature, StatutCandidature, UE, VersionRapport } from "@/lib/types";
import { MessageAccueil } from "@/components/MessageAccueil";
import { Badge, Button, Callout, Card, Checkbox, EmptyState, Field, Input, PageHeader, Select, StatutBadge, Textarea, toast, cx } from "@/components/ui";
import { BoutonDepot, LienDocument, SelecteursCloud } from "@/components/Depot";
import { lienValide, modeDepot, supprimerFichier, televerser, verifierFichier, type RefDocument } from "@/lib/documents";
import { FicheObservationView, JaugeSemaines, StageResume, ProchainesEcheances, VisitePrevue } from "@/components/shared";
import { BadgeConvention, ConventionPanel } from "@/components/Convention";
import { EncartAlternance } from "@/components/Alternance";
import { Bandeau } from "@/components/donnees";

export default function PortailEtudiant() {
  const s = useAppState();
  const e = s.etudiants.find((x) => x.id === s.session.etudiantId) ?? s.etudiants[0];
  const tp = s.enseignants.find((t) => t.id === e.tuteurPedagogiqueId);
  const stages = stagesDe(s, e.id);
  const nbCand = s.candidatures.filter((c) => c.etudiantId === e.id).length;
  const pag = pagination(e);

  const livrables = e.promo === "DCG1"
    ? [
        { l: "CV", st: e.cv.statut, a: "cv-lm" }, { l: "Lettre de motivation", st: e.lm.statut, a: "cv-lm" },
        { l: `Candidatures (${nbCand}, objectif ${REGLES.candidaturesMinDCG1})`, st: nbCand >= REGLES.candidaturesMinDCG1 ? "Validé" : "À revoir", a: "candidatures" },
        { l: "Fiche Com. Pro", st: e.ficheObservation.statut, a: "fiche" },
      ]
    : [
        ...(ficheRequise(e) ? [{ l: "Fiche Com. Pro DCG 1", st: e.ficheObservation.statut }] : []),
        { l: `Partie 1 (${pag.p1} p.)`, st: e.rapport.partie1.statut },
        { l: `Partie 2 (${pag.p2} p.)`, st: e.rapport.partie2.statut },
        ...(e.promo === "DCG3" ? [{ l: `Partie 3 (${pag.p3} p.)`, st: e.rapport.partie3.statut }] : []),
      ];

  return (
    <div>
      <Bandeau surtitre={`Portail étudiant · ${promoLabel(e.promo)}`} titre={`Bonjour ${e.prenom}`}
        actions={<Link href="/etudiant/guides"><Button variant="secondary" icon={BookOpen}>Guides de ma promotion</Button></Link>}
        chiffres={[
          { libelle: "Semaines de stage validées", valeur: `${semainesValidees(s, e)} / ${REGLES.semainesMinimum}` },
          { libelle: "Stages et contrats", valeur: stages.length },
          ...(e.promo === "DCG1"
            ? [{ libelle: nbCand >= REGLES.candidaturesMinDCG1 ? `Candidatures · objectif de ${REGLES.candidaturesMinDCG1} atteint` : `Candidatures · objectif ${REGLES.candidaturesMinDCG1}`, valeur: nbCand }]
            : [{ libelle: "Parties du rapport validées", valeur: `${[e.rapport.partie1, e.rapport.partie2, ...(e.promo === "DCG3" ? [e.rapport.partie3] : [])].filter((x) => x.statut === "Validé").length} / ${e.promo === "DCG3" ? 3 : 2}` }]),
          { libelle: "Tuteur pédagogique", valeur: tp ? `${tp.prenom} ${tp.nom}` : "Non attribué" },
        ]}>
        {e.statutInscription}{profilAlternance(s, e.id) ? ` · Alternant (${profilAlternance(s, e.id)!.toLowerCase()})` : ""}
      </Bandeau>
      <MessageAccueil public="etudiant" />

      <ProchainesEcheances s={s} guides={[e.promo]} />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Progression réglementaire" icon={GraduationCap}>
          <JaugeSemaines s={s} e={e} />
          <p className="mt-2 text-xs text-slate-500">{REGLES.semainesMinimum} semaines de stage minimum cumulées sur le cursus, à justifier par attestation employeur avant la clôture des inscriptions en DCG 3 ({formatDate(s.dateClotureInscriptionsDCG3)}).</p>
        </Card>
        <Card title="Mes livrables" icon={FileStack}>
          <ul className="-mx-2 space-y-0.5">{livrables.map((l) => <li key={l.l}>{"a" in l && l.a
            ? <a href={`#${l.a}`} onClick={(ev) => { ev.preventDefault(); document.getElementById(l.a as string)?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className="flex min-h-9 items-center justify-between gap-2 rounded-md px-2 text-sm text-slate-800 hover:bg-slate-50"><span>{l.l}</span><StatutBadge statut={l.st} /></a>
            : <div className="flex min-h-9 items-center justify-between gap-2 px-2 text-sm"><span>{l.l}</span><StatutBadge statut={l.st} /></div>}</li>)}</ul>
        </Card>
      </div>

      {profilAlternance(s, e.id) && !stages.some((st) => st.contrat) && (
        <div className="mt-5"><Card title="Mon contrat d'alternance" icon={Repeat}><Callout tone="amber">Vous êtes inscrit(e) en alternance : remettez votre contrat signé à l&apos;équipe pédagogique, qui l&apos;enregistrera ici. Il tient lieu de convention de stage.</Callout></Card></div>
      )}

      {!profilAlternance(s, e.id) && <div className="mt-5">
        <Card title={`Mes stages (${stages.length})`} icon={Briefcase}>
          {stages.length ? <div className="space-y-2">{stages.map((st) => <div key={st.id} className="space-y-1"><StageResume s={s} st={st} /><div className="px-1"><VisitePrevue s={s} st={st} /></div></div>)}</div> : <EmptyState title="Aucun stage enregistré">Utilisez « Mes candidatures » pour suivre vos candidatures.</EmptyState>}
        </Card>
      </div>}

      {stages.filter((st) => st.contrat).map((st) => (
        <div key={`alt-${st.id}`} className="mt-5">
          <Card title="Mon contrat d'alternance" icon={Repeat} subtitle="Le contrat signé tient lieu de convention de stage ; votre suivi se fait par des entretiens répartis sur l'année" actions={<BadgeConvention st={st} />}>
            <EncartAlternance s={s} st={st} pour="etudiant" />
          </Card>
        </div>
      ))}

      {stages.some((st) => !st.contrat && (st.conventionDoc || st.conventionManuelle)) && (
        <div className="mt-5">
          <Card title="Mes conventions de stage" icon={FileSignature} subtitle="Signature électronique dans l'ordre : vous, puis le tuteur entreprise, puis l'établissement">
            <div className="space-y-6">
              {stages.filter((st) => !st.contrat && (st.conventionDoc || st.conventionManuelle)).map((st) => (
                <div key={st.id}>
                  <p className="mb-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">Stage {promoLabel(st.niveau)} — {st.entreprise} <BadgeConvention st={st} /></p>
                  <ConventionPanel key={`${e.id}-${st.id}`} s={s} st={st} role="etudiant" signataire={{ nom: `${e.prenom} ${e.nom}`, qualite: `Étudiant(e) ${promoLabel(e.promo)}` }} />
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {e.promo === "DCG1" ? (
        <div className="mt-5 space-y-5">
          <DocumentsCandidature key={`doc-${e.id}`} e={e} />
          <MesCandidatures key={`cand-${e.id}`} e={e} />
          <FicheForm key={`fiche-${e.id}-${e.ficheObservation.statut}`} e={e} />
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          {ficheRequise(e) && (
            <Card title="Ma fiche d'observation Com. Pro (DCG 1)" subtitle="Base de travail pour la Partie 2 du rapport" icon={MessagesSquare} actions={<StatutBadge statut={e.ficheObservation.statut} />}>
              {e.ficheObservation.statut === "Non déposé" ? <Callout tone="amber">Fiche non déposée en DCG 1 : rapprochez-vous de votre tuteur pédagogique.</Callout> : <FicheObservationView fiche={e.ficheObservation} />}
            </Card>
          )}
          {!ficheRequise(e) && <Callout tone="amber" title={e.statutInscription}>{e.statutInscription === "Dispensé BTS CG" ? "Vous êtes dispensé(e) de la fiche d'observation DCG 1. Votre Partie 2 s'appuie sur une situation observée lors de vos stages." : "Rattrapage P1/P2 : la Partie 2 s'appuie sur une situation observée pendant votre stage de mise à niveau."}</Callout>}
          <div className="grid gap-5 lg:grid-cols-2">
            <Journal key={`j-${e.id}`} e={e} />
            <Problematiques key={`pb-${e.id}`} e={e} />
          </div>
          <DepotVersion key={`dv-${e.id}-${e.rapport.versions.length}`} e={e} />
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------- DCG 1

function DocumentsCandidature({ e }: { e: Etudiant }) {
  return (
    <Card id="cv-lm" className="scroll-mt-20" title="CV & lettre de motivation" icon={Upload}>
      <div className="grid gap-4 sm:grid-cols-2">
        {(["cv", "lm"] as const).map((t) => (
          <div key={t} className="rounded-lg border border-slate-200 p-4">
            <div className="flex items-center justify-between"><p className="font-medium text-slate-800">{t === "cv" ? "Curriculum vitae" : "Lettre de motivation"}</p><StatutBadge statut={e[t].statut} /></div>
            <p className="mt-1 text-xs text-slate-500">{e[t].fichier ? <><LienDocument doc={e[t]} /> — déposé le {formatDate(e[t].dateDepot)}</> : "Aucun fichier déposé"}</p>
            {e[t].commentaire && <p className="mt-2 rounded-md bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900"><b>Retour de l&apos;équipe :</b> {e[t].commentaire}</p>}
            <BoutonDepot className="mt-3" eleveId={e.id} categorie={t} libelle={e[t].fichier ? "Mettre à jour" : "Déposer"} onDepose={(r) => {
              const ancien = e[t].chemin;
              actions.deposerDocument(e.id, t, r.fichier, { chemin: r.chemin, lien: r.lien });
              if (ancien && ancien !== r.chemin) void supprimerFichier(ancien); // on ne garde que la dernière version
              toast(`${t.toUpperCase()} déposé : ${r.fichier}`);
            }} />
          </div>
        ))}
      </div>
    </Card>
  );
}

const TYPES: TypeStructure[] = ["Cabinet d'expertise comptable", "Entreprise privée", "Association", "Secteur public", "Banque / Assurance"];
const CANAUX: CanalCandidature[] = ["Candidature spontanée", "Réponse à une offre", "Réseau personnel", "Forum / Salon", "LinkedIn", "Plateforme école"];
const STATUTS: StatutCandidature[] = ["Envoyée", "Relancée", "Entretien", "Refusée", "Acceptée"];

function MesCandidatures({ e }: { e: Etudiant }) {
  const s = useAppState();
  const vide = { entreprise: "", ville: "", typeStructure: TYPES[0], canal: CANAUX[0], statut: "Envoyée" as StatutCandidature, date: new Date().toISOString().slice(0, 10), notes: "" };
  const [f, setF] = useState(vide);
  const cs = s.candidatures.filter((c) => c.etudiantId === e.id).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <Card id="candidatures" className="scroll-mt-20" title="Mes candidatures" icon={Target} subtitle={`${cs.length} démarche(s) · objectif minimum : ${REGLES.candidaturesMinDCG1}`}
      actions={<Badge tone={cs.length >= REGLES.candidaturesMinDCG1 ? "emerald" : "amber"}>{cs.length >= REGLES.candidaturesMinDCG1 ? "Objectif atteint" : `${REGLES.candidaturesMinDCG1 - cs.length} à envoyer`}</Badge>}>
      <form className="grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3" onSubmit={(ev) => {
        ev.preventDefault();
        if (!f.entreprise.trim()) return;
        actions.ajouterCandidature({ ...f, etudiantId: e.id, relances: 0 });
        setF(vide); toast("Candidature ajoutée à « Mes candidatures »");
      }}>
        <Field label="Entreprise / organisation"><Input required value={f.entreprise} onChange={(ev) => setF({ ...f, entreprise: ev.target.value })} /></Field>
        <Field label="Ville"><Input value={f.ville} onChange={(ev) => setF({ ...f, ville: ev.target.value })} /></Field>
        <Field label="Type de structure"><Select value={f.typeStructure} onChange={(ev) => setF({ ...f, typeStructure: ev.target.value as TypeStructure })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</Select></Field>
        <Field label="Canal"><Select value={f.canal} onChange={(ev) => setF({ ...f, canal: ev.target.value as CanalCandidature })}>{CANAUX.map((t) => <option key={t}>{t}</option>)}</Select></Field>
        <Field label="Statut"><Select value={f.statut} onChange={(ev) => setF({ ...f, statut: ev.target.value as StatutCandidature })}>{STATUTS.map((t) => <option key={t}>{t}</option>)}</Select></Field>
        <div className="flex items-end"><Button type="submit" icon={Plus} className="w-full">Ajouter</Button></div>
      </form>
      {cs.length === 0 ? <div className="mt-4"><EmptyState title="Aucune candidature enregistrée" /></div> : (
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500"><tr><th className="py-2">Organisation</th><th>Type</th><th>Canal</th><th>Date</th><th>Relances</th><th>Statut</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {cs.map((c) => (
                <tr key={c.id}>
                  <td className="py-2 font-medium">{c.entreprise}<span className="block text-xs font-normal text-slate-500">{c.ville}</span></td>
                  <td className="text-xs">{c.typeStructure}</td><td className="text-xs">{c.canal}</td><td className="text-xs">{formatDate(c.date)}</td>
                  <td><Button size="sm" variant="ghost" icon={PhoneCall} title="Enregistrer une relance" onClick={() => { actions.relancerCandidature(c.id); toast("Relance enregistrée"); }}>{c.relances}</Button></td>
                  <td><Select aria-label={`Statut de la candidature ${c.entreprise}`} value={c.statut} onChange={(ev) => actions.majCandidature(c.id, { statut: ev.target.value as StatutCandidature })} className="py-1 text-xs">{STATUTS.map((t) => <option key={t}>{t}</option>)}</Select></td>
                  <td className="text-right"><Button size="sm" variant="ghost" icon={Trash2} aria-label="Supprimer" onClick={() => actions.supprimerCandidature(c.id)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function FicheForm({ e }: { e: Etudiant }) {
  const fo = e.ficheObservation;
  const [f, setF] = useState<Record<RubriqueKey, string>>({ cadreActeurs: fo.cadreActeurs, canalSupport: fo.canalSupport, natureSituation: fo.natureSituation, leviersFreins: fo.leviersFreins, bilanReflexif: fo.bilanReflexif });
  const verrou = fo.statut === "Validé" || fo.statut === "Déposé";
  const remplies = Object.values(f).filter((v) => v.trim().length >= 20).length;
  // Fiche repliée par défaut : elle n'allonge plus la page tant qu'on ne la remplit pas
  const [ouvert, setOuvert] = useState(fo.statut === "À revoir");
  return (
    <Card id="fiche" className="scroll-mt-20" title="Fiche d'observation d'une situation de communication professionnelle" icon={MessagesSquare}
      subtitle="5 rubriques guidées — passerelle directe vers la Partie 2 du rapport en DCG 2" actions={<StatutBadge statut={fo.statut} />}>
      {!ouvert ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">{verrou ? (fo.statut === "Validé" ? "Fiche validée par l'équipe." : "Fiche déposée, en attente de validation.") : `${remplies} rubrique${remplies > 1 ? "s" : ""} complétée${remplies > 1 ? "s" : ""} sur 5.`} À rédiger après une situation observée pendant le stage.</p>
          <Button variant="secondary" icon={MessagesSquare} onClick={() => setOuvert(true)}>{verrou ? "Voir la fiche" : remplies ? "Reprendre la fiche" : "Remplir la fiche"}</Button>
        </div>
      ) : <>
      {fo.commentaire && <div className="mb-3"><Callout tone={fo.statut === "Validé" ? "emerald" : "amber"} title="Retour de l'équipe">{fo.commentaire}</Callout></div>}
      {verrou && <div className="mb-3"><Callout icon={Lock}>{fo.statut === "Validé" ? "Fiche validée : elle sera rappelée en DCG 2 pour la Partie 2." : "Fiche déposée, en attente de validation par l'équipe."}</Callout></div>}
      <div className="space-y-4">
        {RUBRIQUES_FICHE.map((r) => (
          <Field key={r.key} label={r.titre} hint={r.aide}>
            <Textarea rows={3} disabled={verrou} value={f[r.key]} onChange={(ev) => setF({ ...f, [r.key]: ev.target.value })} className={verrou ? "bg-slate-50" : ""} />
          </Field>
        ))}
      </div>
      {!verrou && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <span className="text-xs text-slate-500">{remplies} / 5 rubriques complétées (20 caractères minimum chacune)</span>
          <div className="flex gap-2">
            <Button variant="secondary" icon={Save} onClick={() => { actions.enregistrerFiche(e.id, f, false); toast("Brouillon enregistré"); }}>Enregistrer le brouillon</Button>
            <Button icon={Send} disabled={remplies < 5} onClick={() => { actions.enregistrerFiche(e.id, f, true); toast("Fiche déposée pour validation"); }}>Déposer la fiche</Button>
          </div>
        </div>
      )}
      </>}
    </Card>
  );
}

// ------------------------------------------------------------------------------- DCG 2 / 3

function Journal({ e }: { e: Etudiant }) {
  const [t, setT] = useState("");
  return (
    <Card title="Journal de bord de stage" icon={NotebookPen}>
      <form className="flex gap-2" onSubmit={(ev) => { ev.preventDefault(); if (t.trim()) { actions.ajouterJournal(e.id, t.trim()); setT(""); toast("Entrée ajoutée"); } }}>
        <Input value={t} onChange={(ev) => setT(ev.target.value)} placeholder="Mission du jour, situation de communication observée…" />
        <Button type="submit" icon={Plus}>Ajouter</Button>
      </form>
      <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto">
        {e.journal.length === 0 && <li className="text-sm text-slate-500">Aucune entrée.</li>}
        {e.journal.map((j) => (
          <li key={j.id} className="group flex items-start justify-between gap-2 rounded-lg border border-slate-200 p-2.5 text-sm">
            <div><p className="text-xs text-slate-500">{formatDate(j.date)}</p><p className="text-slate-700">{j.texte}</p></div>
            <button type="button" onClick={() => actions.supprimerJournal(e.id, j.id)} className="text-slate-300 opacity-0 transition group-hover:opacity-100 hover:text-rose-500" aria-label="Supprimer"><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Problematiques({ e }: { e: Etudiant }) {
  const ues = uesProblematique(useAppState());
  const [f, setF] = useState<{ intitule: string; ue: UE }>({ intitule: "", ue: "UE 11" });
  const pbs = e.rapport.problematiques;
  return (
    <Card title="Mes pistes de problématique" icon={Lightbulb} subtitle="3 pistes reliées à au moins une UE du DCG" actions={<Badge tone={pbs.length >= 3 ? "emerald" : "amber"}>{pbs.length} / 3</Badge>}>
      <ul className="space-y-2">
        {pbs.map((p) => (
          <li key={p.id} className={cx("rounded-lg border p-2.5 text-sm", p.statut === "Retenue" ? "border-indigo-300 bg-indigo-50/60" : "border-slate-200")}>
            <div className="flex items-start justify-between gap-2"><span className="font-medium text-slate-800">{p.intitule}</span><StatutBadge statut={p.statut} /></div>
            <p className="mt-1 text-xs text-slate-500">{p.ue} — {libelleUE(p.ue)}</p>
            {p.commentaire && <p className="mt-1 text-xs italic text-amber-700">{p.commentaire}</p>}
            {p.statut === "Proposée" && <button type="button" className="mt-1 text-xs text-rose-600 hover:underline" onClick={() => actions.supprimerProblematique(e.id, p.id)}>Retirer</button>}
          </li>
        ))}
      </ul>
      {pbs.length < 3 && (
        <form className="mt-3 space-y-2 rounded-lg bg-slate-50 p-3" onSubmit={(ev) => { ev.preventDefault(); if (f.intitule.trim()) { actions.ajouterProblematique(e.id, { intitule: f.intitule.trim(), ue: f.ue }); setF({ ...f, intitule: "" }); toast("Piste proposée"); } }}>
          <Field label="Intitulé de la problématique"><Input value={f.intitule} onChange={(ev) => setF({ ...f, intitule: ev.target.value })} placeholder="Comment… ? En quoi… ?" /></Field>
          <div className="flex gap-2">
            <Select aria-label="UE de la problématique" value={f.ue} onChange={(ev) => setF({ ...f, ue: ev.target.value as UE })}>{ues.map((u) => <option key={u.code} value={u.code}>{u.code} — {u.libelle}</option>)}</Select>
            <Button type="submit" icon={Plus}>Proposer</Button>
          </div>
        </form>
      )}
    </Card>
  );
}

function DepotVersion({ e }: { e: Etudiant }) {
  const s = useAppState();
  const fileRef = useRef<HTMLInputElement>(null);
  const prochaine: VersionRapport["label"] = e.rapport.versions.some((v) => v.label === "V2") ? "Définitive" : e.rapport.versions.some((v) => v.label === "V1") ? "V2" : "V1";
  const [label, setLabel] = useState<VersionRapport["label"]>(prochaine);
  const [fichier, setFichier] = useState<string>("");
  const [fichierObj, setFichierObj] = useState<File | null>(null);
  const [lienRapport, setLienRapport] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const mode = modeDepot();
  const [pagesPdf, setPagesPdf] = useState<number | undefined>();
  const [p, setP] = useState({ p1: e.rapport.partie1.pages, p2: e.rapport.partie2.pages, p3: e.rapport.partie3.pages, annexes: 10 });
  const [chk, setChk] = useState({ attestations: false, anonymisation: e.rapport.anonymisation, charteIA: e.rapport.annexeCharteIA });

  const erreurs = controlePagination(p.p1, p.p2, p.p3);
  const stagesOk = stagesDe(s, e.id).every((st) => st.attestation.statut !== "Manquante" || st.dateFin > new Date().toISOString().slice(0, 10));
  const checklistOk = chk.attestations && chk.anonymisation && chk.charteIA;
  const ecartPdf = pagesPdf !== undefined && pagesPdf < p.p1 + p.p2 + p.p3;
  const bloque = envoi || !(fichier || lienValide(lienRapport)) || (label === "Définitive" && (erreurs.length > 0 || !checklistOk));

  const onFile = async (f?: File) => {
    if (!f) return;
    const err = mode === "fichier" ? verifierFichier(f) : null;
    if (err) { toast(err, "error"); return; }
    setFichier(f.name); setFichierObj(f); setLienRapport("");
    const n = await compterPagesPdf(f);
    setPagesPdf(n);
    toast(n !== undefined ? `${f.name} : ${n} page(s) détectée(s)` : `${f.name} chargé (comptage automatique disponible pour les PDF)`, "info");
  };

  return (
    <Card title="Dépôt versionné du rapport" icon={FileStack} subtitle={`Partie 1 ≤ ${REGLES.pagesMaxP1} p. · Partie 2 ≤ ${REGLES.pagesMaxP2} p. · Partie 3 ${REGLES.pagesMinP3}–${REGLES.pagesMaxP3} p. · Total ≤ ${REGLES.pagesMaxTotal} p. hors annexes et bibliographie`}>
      {e.rapport.versions.length > 0 && (
        <div className="mb-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500"><tr><th className="py-1.5">Version</th><th>Date</th><th>Fichier</th><th>P1</th><th>P2</th><th>P3</th><th>Total</th><th>Annexes</th><th>Checklist</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {e.rapport.versions.map((v) => { const err = controlePagination(v.pagesP1, v.pagesP2, v.pagesP3); return (
                <tr key={v.id}>
                  <td className="py-1.5"><Badge tone={v.label === "Définitive" ? "emerald" : "indigo"}>{v.label}</Badge></td>
                  <td className="text-xs">{formatDate(v.date)}</td><td className="text-xs text-slate-500"><LienDocument doc={v} />{v.pagesPdf ? ` (${v.pagesPdf} p. PDF)` : ""}</td>
                  <td>{v.pagesP1}</td><td>{v.pagesP2}</td><td>{v.pagesP3}</td><td className={err.length ? "font-semibold text-rose-600" : "font-semibold"}>{v.pagesP1 + v.pagesP2 + v.pagesP3}</td><td className="text-xs">{v.pagesAnnexes}</td>
                  <td>{v.checklist.attestations && v.checklist.anonymisation && v.checklist.charteIA ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <AlertTriangle className="h-4 w-4 text-amber-500" />}</td>
                </tr>
              ); })}
            </tbody>
          </table>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Version"><Select value={label} onChange={(ev) => setLabel(ev.target.value as VersionRapport["label"])}>{(["V1", "V2", "Définitive"] as const).map((l) => <option key={l}>{l}</option>)}</Select></Field>
            <Field label="Fichier du rapport">
              <button type="button" onClick={() => fileRef.current?.click()} className="flex w-full items-center gap-1.5 truncate rounded-lg bg-white px-3 py-2 text-left text-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50"><FileUp className="h-4 w-4 shrink-0 text-indigo-600" />{fichier || "Choisir un PDF…"}</button>
              <input ref={fileRef} type="file" accept=".pdf" className="hidden" onChange={(ev) => { void onFile(ev.target.files?.[0]); ev.target.value = ""; }} />
            </Field>
          </div>
          {mode !== "demo" && (
            <Field label={mode === "lien" ? "Lien de partage du rapport (obligatoire)" : "… ou lien de partage (fichier de plus de 5 Mo)"} hint="Google Drive, OneDrive, Dropbox… accessible à l'équipe pédagogique.">
              <Input placeholder="https://" value={lienRapport} onChange={(ev) => { setLienRapport(ev.target.value); if (ev.target.value) { setFichier(""); setFichierObj(null); } }} />
              <SelecteursCloud className="mt-2" onChoisi={(f) => { setLienRapport(f.url); setFichier(""); setFichierObj(null); }} />
            </Field>
          )}
          {pagesPdf !== undefined && <p className="text-xs text-slate-600">Contrôle automatique : <b>{pagesPdf} pages</b> détectées dans le PDF (annexes et bibliographie incluses).</p>}
          <div className="grid grid-cols-4 gap-2">
            <Field label="Partie 1"><Input type="number" min={0} value={p.p1} onChange={(ev) => setP({ ...p, p1: Number(ev.target.value) })} /></Field>
            <Field label="Partie 2"><Input type="number" min={0} value={p.p2} onChange={(ev) => setP({ ...p, p2: Number(ev.target.value) })} /></Field>
            <Field label="Partie 3"><Input type="number" min={0} value={p.p3} onChange={(ev) => setP({ ...p, p3: Number(ev.target.value) })} /></Field>
            <Field label="Annexes"><Input type="number" min={0} value={p.annexes} onChange={(ev) => setP({ ...p, annexes: Number(ev.target.value) })} /></Field>
          </div>
          <p className="text-sm">Total comptabilisé : <b className={p.p1 + p.p2 + p.p3 > REGLES.pagesMaxTotal ? "text-rose-600" : "text-slate-900"}>{p.p1 + p.p2 + p.p3} / {REGLES.pagesMaxTotal} pages</b></p>
          {erreurs.length > 0 ? (
            <Callout tone={label === "Définitive" ? "rose" : "amber"} icon={AlertTriangle} title={label === "Définitive" ? "Dépôt définitif bloqué" : "Points de non-conformité (dépôt intermédiaire autorisé)"}>
              <ul className="list-disc pl-4">{erreurs.map((x) => <li key={x}>{x}</li>)}</ul>
            </Callout>
          ) : <Callout tone="emerald" icon={CheckCircle2}>Pagination conforme au référentiel.</Callout>}
          {ecartPdf && <Callout tone="amber">Le PDF contient moins de pages que la pagination déclarée : vérifiez votre saisie.</Callout>}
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
            else if (fichierObj && mode === "fichier") {
              setEnvoi(true); const r = await televerser(fichierObj, e.id, "rapport"); setEnvoi(false);
              if (typeof r === "string") { toast(r, "error"); return; }
              ref = r;
            } else ref = { fichier };
            const ancienne = e.rapport.versions.find((v) => v.label === label);
            actions.deposerVersion(e.id, { label, fichier: ref.fichier, chemin: ref.chemin, lien: ref.lien, pagesPdf, pagesP1: p.p1, pagesP2: p.p2, pagesP3: p.p3, pagesAnnexes: p.annexes, checklist: chk });
            if (ancienne?.chemin && ancienne.chemin !== ref.chemin) void supprimerFichier(ancienne.chemin); // seule la dernière V1 / V2 / définitive est conservée
            toast(ancienne ? `Version ${label} remplacée` : `Version ${label} déposée`); setFichier(""); setFichierObj(null); setLienRapport(""); setPagesPdf(undefined);
          }}>{envoi ? "Envoi du fichier…" : `Déposer la version ${label}`}</Button>
          {e.rapport.versions.some((v) => v.label === label) && <p className="text-center text-xs text-slate-500">Une version {label} existe déjà : elle sera remplacée.</p>}
        </div>
      </div>
    </Card>
  );
}
