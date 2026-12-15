"use client";
// Alternance : fiche du contrat et entretiens de suivi (équipe, élève, maître d'apprentissage)
import { useState } from "react";
import { AlertTriangle, CalendarClock, CheckCircle2, MessagesSquare, Pencil, Plus, Trash2 } from "lucide-react";
import type { AppState, EntretienSuivi, ModeVisite, ObjetEntretien, Stage, TypeContrat } from "@/lib/types";
import { actions } from "@/lib/store";
import { LIBELLES_PROFIL, OBJETS_ENTRETIEN, conflitsProfil, libelleProfil, profilAlternance, formatDate, libelleDocument, libelleTuteur, prochainEntretien, today } from "@/lib/rules";
import { Badge, Button, Callout, Checkbox, Field, Input, Select, Textarea, toast } from "./ui";
import { BadgeConvention } from "./Convention";

const MODES: ModeVisite[] = ["Sur place", "Visioconférence", "Téléphone"];
export const nomEnseignant = (s: AppState, id?: string) => { const t = s.enseignants.find((x) => x.id === id); return t ? `${t.prenom} ${t.nom}` : ""; };

/** Résumé du contrat : type, dates, rythme, employeur, maître d'apprentissage, état du contrat */
export function FicheContrat({ s, st }: { s: AppState; st: Stage }) {
  if (!st.contrat) return null;
  const tut = s.tuteurs.find((t) => t.id === st.tuteurId);
  return (
    <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
      <div><dt className="text-xs text-slate-500">Contrat</dt><dd className="flex flex-wrap items-center gap-2 font-medium">{st.contrat.type} <BadgeConvention st={st} /></dd></div>
      <div><dt className="text-xs text-slate-500">Durée</dt><dd>Du {formatDate(st.dateDebut)} au {formatDate(st.dateFin)} · environ {st.semaines} semaines en entreprise</dd></div>
      <div><dt className="text-xs text-slate-500">Employeur</dt><dd>{st.entreprise}{st.ville ? `, ${st.ville}` : ""}</dd></div>
      <div><dt className="text-xs text-slate-500">Rythme</dt><dd>{st.contrat.rythme}</dd></div>
      <div><dt className="text-xs text-slate-500">{libelleTuteur(st)}</dt><dd>{tut ? `${tut.prenom} ${tut.nom}, ${tut.fonction}` : "à renseigner"}</dd></div>
      {st.contrat.cfa && <div><dt className="text-xs text-slate-500">CFA / organisme de formation</dt><dd>{st.contrat.cfa}</dd></div>}
      {st.missions && <div className="sm:col-span-2"><dt className="text-xs text-slate-500">Missions confiées sur l&apos;année</dt><dd>{st.missions}</dd></div>}
    </dl>
  );
}

/** Bandeau « prochain entretien attendu » */
export function ProchainEntretien({ s, st }: { s: AppState; st: Stage }) {
  const p = prochainEntretien(s, st);
  if (!p) return null;
  return (
    <p className={`flex items-center gap-1.5 text-sm ${p.retard ? "font-medium text-rose-700" : "text-slate-600"}`}>
      {p.retard ? <AlertTriangle className="h-4 w-4" /> : <CalendarClock className="h-4 w-4 text-slate-500" />}
      {(st.entretiens ?? []).length ? "Prochain entretien de suivi" : "Entretien de démarrage"} attendu {p.retard ? `depuis le ${formatDate(p.date)}` : `avant le ${formatDate(p.date)}`}
    </p>
  );
}

/** Entretiens de suivi en lecture (élève, maître d'apprentissage), avec actions pour l'équipe */
export function ListeEntretiens({ s, st, onModifier }: { s: AppState; st: Stage; onModifier?: (e: EntretienSuivi) => void }) {
  const liste = [...(st.entretiens ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  if (!liste.length) return <p className="text-sm text-slate-500">Aucun entretien de suivi enregistré pour le moment.</p>;
  return (
    <ol className="space-y-3">
      {liste.map((x) => (
        <li key={x.id} className="rounded-lg border border-slate-200 p-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="indigo">{x.objet}</Badge>
            <span className="font-medium">{formatDate(x.date)}</span>
            <span className="text-slate-500">· {x.mode}{x.enseignantId ? ` · ${nomEnseignant(s, x.enseignantId)}` : ""}</span>
            {x.alerte && <Badge tone="rose" icon={AlertTriangle}>Alerte</Badge>}
            {onModifier && <span className="ml-auto flex gap-1">
              <Button size="sm" variant="ghost" icon={Pencil} onClick={() => onModifier(x)}>Modifier</Button>
              <Button size="sm" variant="ghost" icon={Trash2} onClick={() => { actions.supprimerEntretien(st.id, x.id); toast("Entretien supprimé", "info"); }}>Supprimer</Button>
            </span>}
          </div>
          {x.participants && <p className="mt-1 text-xs text-slate-500">Participants : {x.participants}</p>}
          <dl className="mt-2 grid gap-2 md:grid-cols-3">
            <div><dt className="text-xs text-slate-500">Missions depuis le dernier point</dt><dd className="whitespace-pre-line">{x.missions || "—"}</dd></div>
            <div><dt className="text-xs text-slate-500">Progression, posture et communication</dt><dd className="whitespace-pre-line">{x.progression || "—"}</dd></div>
            <div><dt className="text-xs text-slate-500">Matière pour le rapport UE 13</dt><dd className="whitespace-pre-line">{x.lienUE13 || "—"}</dd></div>
          </dl>
          {x.suite && <p className="mt-2 text-slate-700"><span className="text-xs text-slate-500">Suite à donner : </span>{x.suite}</p>}
          <p className="mt-1 text-xs text-slate-500">Rédigé par {x.redigePar}</p>
        </li>
      ))}
    </ol>
  );
}

/** Formulaire d'entretien de suivi (équipe pédagogique) */
export function FormEntretien({ s, st, initial, auteur, onFini }: { s: AppState; st: Stage; initial?: EntretienSuivi; auteur: string; onFini: () => void }) {
  const e = s.etudiants.find((x) => x.id === st.etudiantId);
  const tut = s.tuteurs.find((t) => t.id === st.tuteurId);
  const premier = !(st.entretiens ?? []).length;
  const [f, setF] = useState<Omit<EntretienSuivi, "redigeLe">>(initial ?? {
    id: "", date: today(), objet: premier ? "Entretien de démarrage" : "Point d'étape", mode: "Visioconférence",
    enseignantId: e?.tuteurPedagogiqueId, participants: [tut ? `${tut.prenom} ${tut.nom} (${libelleTuteur(st).toLowerCase()})` : "", e ? `${e.prenom} ${e.nom}` : ""].filter(Boolean).join(", "),
    missions: "", progression: "", lienUE13: "", alerte: false, suite: "", redigePar: auteur,
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF({ ...f, [k]: v });
  const ok = f.date && f.missions.trim();
  return (
    <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-800"><MessagesSquare className="h-4 w-4 text-indigo-600" />{initial ? "Modifier l'entretien" : "Nouvel entretien de suivi"}</p>
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Date *"><Input type="date" value={f.date} onChange={(ev) => set("date", ev.target.value)} /></Field>
        <Field label="Objet"><Select value={f.objet} onChange={(ev) => set("objet", ev.target.value as ObjetEntretien)}>{OBJETS_ENTRETIEN.map((o) => <option key={o}>{o}</option>)}</Select></Field>
        <Field label="Mode"><Select value={f.mode} onChange={(ev) => set("mode", ev.target.value as ModeVisite)}>{MODES.map((m) => <option key={m}>{m}</option>)}</Select></Field>
        <Field label="Enseignant"><Select value={f.enseignantId ?? ""} onChange={(ev) => set("enseignantId", ev.target.value || undefined)}><option value="">—</option>{s.enseignants.map((t) => <option key={t.id} value={t.id}>{t.prenom} {t.nom}</option>)}</Select></Field>
        <div className="md:col-span-2"><Field label="Participants"><Input value={f.participants} onChange={(ev) => set("participants", ev.target.value)} /></Field></div>
        <div className="md:col-span-3"><Field label="Missions confiées depuis le dernier point *"><Textarea value={f.missions} onChange={(ev) => set("missions", ev.target.value)} placeholder="Tâches réalisées en entreprise, outils, degré d'autonomie, évolution par rapport au contrat" /></Field></div>
        <div className="md:col-span-3"><Field label="Progression, posture et communication professionnelle"><Textarea value={f.progression} onChange={(ev) => set("progression", ev.target.value)} placeholder="Avis du maître d'apprentissage, assiduité, relations avec l'équipe et les clients, écrits professionnels" /></Field></div>
        <div className="md:col-span-3"><Field label="Matière pour le rapport UE 13" hint="Situation de communication à analyser (Partie 2), piste ou données pour la problématique (Partie 3)."><Textarea value={f.lienUE13} onChange={(ev) => set("lienUE13", ev.target.value)} /></Field></div>
        <div className="md:col-span-3"><Checkbox checked={f.alerte} onChange={(b) => set("alerte", b)} label="Alerte : difficulté à traiter par la coordination (missions sans lien avec la formation, absence d'encadrement, risque de rupture du contrat)" /></div>
        <div className="md:col-span-3"><Field label="Suite à donner"><Textarea value={f.suite} onChange={(ev) => set("suite", ev.target.value)} /></Field></div>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onFini}>Annuler</Button>
        <Button icon={initial ? CheckCircle2 : Plus} disabled={!ok} onClick={() => {
          actions.enregistrerEntretien(st.id, { ...f, id: f.id || undefined, redigePar: f.redigePar || auteur });
          toast(initial ? "Entretien modifié" : "Entretien enregistré dans le dossier de l'alternant");
          onFini();
        }}>{initial ? "Enregistrer les modifications" : "Enregistrer l'entretien"}</Button>
      </div>
    </div>
  );
}

/** Encart « alternant » pour l'élève et le maître d'apprentissage */
export function EncartAlternance({ s, st, pour }: { s: AppState; st: Stage; pour: "etudiant" | "tuteur" }) {
  return (
    <div className="space-y-4">
      <FicheContrat s={s} st={st} />
      {!st.conventionManuelle && <Callout tone="amber">{pour === "etudiant" ? `Remettez votre ${libelleDocument(st)} signé à l'équipe pédagogique : il tient lieu de convention de stage.` : `Le ${libelleDocument(st)} n'a pas encore été validé par l'établissement.`}</Callout>}
      <ProchainEntretien s={s} st={st} />
      <div>
        <p className="mb-2 text-sm font-semibold text-slate-800">Entretiens de suivi</p>
        <ListeEntretiens s={s} st={st} />
      </div>
    </div>
  );
}

/** Badge « Alternant » affiché à côté du nom de l'élève */
export function BadgeAlternant({ s, etudiantId }: { s: AppState; etudiantId: string }) {
  const p = profilAlternance(s, etudiantId);
  if (!p) return null;
  return <Badge tone="violet" className="ml-1.5 align-middle">{p === "Apprentissage" ? "Apprenti" : "Contrat de professionnalisation"}</Badge>;
}

/**
 * Profil de l'élève sur sa fiche : parcours scolaire (stages) ou alternant (contrat).
 * Exclusif : le changement est refusé tant que l'élève a des périodes en entreprise de l'autre profil.
 */
export function ProfilEleve({ s, etudiantId }: { s: AppState; etudiantId: string }) {
  const actuel = profilAlternance(s, etudiantId);
  const [bloque, setBloque] = useState<Stage[]>([]);
  const [cibleBloquee, setCibleBloquee] = useState<TypeContrat | undefined>();
  const changer = (v: string) => {
    const cible = (v || undefined) as TypeContrat | undefined;
    if (cible === actuel) return;
    const conflits = conflitsProfil(s, etudiantId, cible);
    if (conflits.length) { setBloque(conflits); setCibleBloquee(cible); return; }
    setBloque([]);
    actions.setProfilAlternance(etudiantId, cible);
    toast(`Profil enregistré : ${libelleProfil(cible).toLowerCase()}`);
  };
  return (
    <div>
      <Field label="Profil de l'élève">
        <Select aria-label="Profil de l'élève" value={actuel ?? ""} onChange={(ev) => changer(ev.target.value)}>
          {LIBELLES_PROFIL.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </Select>
      </Field>
      {bloque.length > 0 && (
        <Callout tone="amber" icon={AlertTriangle} title="Un élève est soit en parcours scolaire, soit alternant">
          {actuel ? "Son contrat d'alternance est" : bloque.length > 1 ? "Ses stages sont" : "Son stage est"} encore enregistré{bloque.length > 1 ? "s" : ""} : {bloque.map((st) => `${st.entreprise} (${formatDate(st.dateDebut)})`).join(" ; ")}.
          Pour passer en « {libelleProfil(cibleBloquee).toLowerCase()} », {bloque.length > 1 ? "ces périodes doivent être supprimées" : "cette période doit être supprimée"}, avec {actuel ? "le contrat validé et les entretiens de suivi" : "les conventions, attestations et visites"} qui s&apos;y rattachent.
          <span className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" variant="danger" icon={Trash2} onClick={() => { actions.changerProfilEnSupprimant(etudiantId, cibleBloquee); setBloque([]); toast(`Profil enregistré : ${libelleProfil(cibleBloquee).toLowerCase()}`); }}>Supprimer et changer le profil</Button>
            <Button size="sm" variant="secondary" onClick={() => setBloque([])}>Garder le profil actuel</Button>
          </span>
        </Callout>
      )}
    </div>
  );
}
