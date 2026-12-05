"use client";
// Fiche « Mon organisation et mes missions » : préparer la Partie 1 du rapport pendant le stage.
import { useState } from "react";
import { Building2, Plus, Save, Trash2 } from "lucide-react";
import type { Etudiant, FicheOrganisation, MissionFiche, Promo, UE } from "@/lib/types";
import { actions, useAppState } from "@/lib/store";
import { UES, promoLabel, libelleUE, listesValides, parametresDe } from "@/lib/rules";
import {
  sectionsOrganisation, avancementFicheOrganisation, ficheOrganisationVide, missionComplete,
} from "@/lib/ficheOrganisation";
import { Badge, Button, Callout, Card, Input, Select, Textarea, cx, toast } from "./ui";

const nouvelId = () => `mi_${Math.random().toString(36).slice(2, 9)}`;
const missionVide = (niveau: Promo): MissionFiche => ({ id: nouvelId(), niveau, mission: "", periode: "", competence: "", difficulte: "" });
const PROMOS: Promo[] = ["DCG1", "DCG2", "DCG3"];
/** Sections avec les titres et aides de l'établissement (Réglages) */
const useSections = () => sectionsOrganisation(listesValides(parametresDe(useAppState()).listes).organisation);

/** Formulaire côté élève (replié par défaut) */
export function FicheOrganisationForm({ e }: { e: Etudiant }) {
  const [f, setF] = useState<FicheOrganisation>(() => structuredClone(e.ficheOrganisation ?? ficheOrganisationVide()));
  const [ouvert, setOuvert] = useState(false);
  const { sections, missions } = useSections();
  const av = avancementFicheOrganisation(f);
  const majMission = (id: string, patch: Partial<MissionFiche>) => setF({ ...f, missions: f.missions.map((m) => (m.id === id ? { ...m, ...patch } : m)) });
  const enregistrer = () => { actions.enregistrerFicheOrganisation(e.id, f); toast("Fiche enregistrée"); };

  return (
    <Card id="fiche-organisation" className="scroll-mt-20" title="Mon organisation et mes missions" icon={Building2}
      subtitle="À compléter pendant le stage : c'est la matière de la Partie 1 du rapport (1.1 à 1.4)"
      actions={<Badge tone={av.remplis === av.total ? "emerald" : av.vide ? "slate" : "amber"}>{av.remplis} / {av.total}</Badge>}>
      {!ouvert ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            {av.vide ? "Notez sur place les chiffres, l'organigramme et vos missions : après le stage, ces informations sont difficiles à retrouver."
              : `${av.champs} information${av.champs > 1 ? "s" : ""} sur l'organisation et ${f.missions.length} mission${f.missions.length > 1 ? "s" : ""} notée${f.missions.length > 1 ? "s" : ""}.`}
          </p>
          <Button variant="secondary" icon={Building2} onClick={() => setOuvert(true)}>{av.vide ? "Remplir la fiche" : "Compléter la fiche"}</Button>
        </div>
      ) : (
        <div className="space-y-5">
          {sections.map((s) => (
            <section key={s.id} className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{s.titre}</h3>
              {s.aide && <p className="text-xs text-slate-500">{s.aide}</p>}
              <div className="grid gap-3 sm:grid-cols-2">
                {s.champs.map((c) => (
                  <label key={c.key} className={cx("block rounded-lg border border-slate-200 p-3", c.long && "sm:col-span-2")}>
                    <span className="text-sm font-semibold text-slate-800">{c.libelle}</span>
                    {c.aide ? <span className="mb-2 mt-0.5 block text-xs text-slate-500">{c.aide}</span> : <span className="mb-2 block" />}
                    {c.long
                      ? <Textarea rows={2} value={f[c.key] ?? ""} onChange={(ev) => setF({ ...f, [c.key]: ev.target.value })} />
                      : <Input value={f[c.key] ?? ""} onChange={(ev) => setF({ ...f, [c.key]: ev.target.value })} />}
                  </label>
                ))}
              </div>
            </section>
          ))}

          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{missions.titre}</h3>
            {missions.aide && <p className="text-xs text-slate-500">{missions.aide}</p>}
            {f.missions.length === 0 && <Callout>Aucune mission notée pour l&apos;instant.</Callout>}
            <div className="space-y-3">
              {f.missions.map((m, i) => (
                <div key={m.id} className={cx("rounded-lg border p-3", missionComplete(m) ? "border-slate-200" : "border-amber-200 bg-amber-50/30")}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-800">Mission {i + 1}</span>
                    <button type="button" onClick={() => setF({ ...f, missions: f.missions.filter((x) => x.id !== m.id) })} className="text-slate-400 hover:text-rose-600" aria-label={`Supprimer la mission ${i + 1}`}><Trash2 className="h-4 w-4" /></button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-6">
                    <label className="block sm:col-span-4"><span className="text-xs font-medium text-slate-600">Mission</span>
                      <Input value={m.mission} onChange={(ev) => majMission(m.id, { mission: ev.target.value })} placeholder="Ex. : lettrage des comptes clients" /></label>
                    <label className="block sm:col-span-2"><span className="text-xs font-medium text-slate-600">Stage</span>
                      <Select value={m.niveau} onChange={(ev) => majMission(m.id, { niveau: ev.target.value as Promo })}>{PROMOS.map((p) => <option key={p} value={p}>{promoLabel(p)}</option>)}</Select></label>
                    <label className="block sm:col-span-2"><span className="text-xs font-medium text-slate-600">Période</span>
                      <Input value={m.periode} onChange={(ev) => majMission(m.id, { periode: ev.target.value })} placeholder="Ex. : semaines 1 à 3" /></label>
                    <label className="block sm:col-span-4"><span className="text-xs font-medium text-slate-600">UE du DCG mobilisée</span>
                      <Select value={m.ue ?? ""} onChange={(ev) => majMission(m.id, { ue: (ev.target.value || undefined) as UE | undefined })}>
                        <option value="">Choisir…</option>{UES.map((u) => <option key={u.code} value={u.code}>{u.code} · {u.libelle}</option>)}
                      </Select></label>
                    <label className="block sm:col-span-3"><span className="text-xs font-medium text-slate-600">Compétence développée</span>
                      <Input value={m.competence} onChange={(ev) => majMission(m.id, { competence: ev.target.value })} placeholder="Ex. : rigueur, maîtrise du logiciel" /></label>
                    <label className="block sm:col-span-3"><span className="text-xs font-medium text-slate-600">Difficulté rencontrée</span>
                      <Input value={m.difficulte} onChange={(ev) => majMission(m.id, { difficulte: ev.target.value })} placeholder="Et comment vous l'avez surmontée" /></label>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="secondary" size="sm" icon={Plus} onClick={() => setF({ ...f, missions: [...f.missions, missionVide(e.promo)] })}>Ajouter une mission</Button>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <span className="text-xs text-slate-500">{av.champs} / {av.total - 1} informations · {av.missions} mission{av.missions > 1 ? "s" : ""} complète{av.missions > 1 ? "s" : ""} (3 conseillées)</span>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setOuvert(false)}>Replier</Button>
              <Button icon={Save} onClick={enregistrer}>Enregistrer</Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}

/** Lecture seule : rappel dans « Mon rapport » (Partie 1) et dossier étudiant côté équipe */
export function FicheOrganisationView({ fiche }: { fiche?: FicheOrganisation }) {
  const { sections, missions } = useSections();
  if (!fiche || avancementFicheOrganisation(fiche).vide) return <p className="text-sm italic text-slate-500">Fiche non remplie.</p>;
  return (
    <div className="space-y-4">
      {sections.map((s) => (
        <div key={s.id}>
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{s.titre}</p>
          <dl className="mt-1 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[12rem_1fr]">
            {s.champs.map((c) => (
              <div key={c.key} className="contents">
                <dt className="text-slate-500">{c.libelle}</dt>
                <dd className={cx("whitespace-pre-line", fiche[c.key]?.trim() ? "text-slate-800" : "italic text-slate-400")}>{fiche[c.key]?.trim() || "Non renseigné"}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{missions.titre}</p>
        {fiche.missions.length === 0 ? <p className="mt-1 text-sm italic text-slate-400">Aucune mission notée.</p> : (
          <div className="mt-1 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500">
                <tr><th className="px-2 py-1.5">Mission</th><th className="px-2 py-1.5">Stage · période</th><th className="px-2 py-1.5">UE</th><th className="px-2 py-1.5">Compétence</th><th className="px-2 py-1.5">Difficulté</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fiche.missions.map((m) => (
                  <tr key={m.id}>
                    <td className="px-2 py-1.5 text-slate-800">{m.mission || "—"}</td>
                    <td className="px-2 py-1.5 text-slate-600">{promoLabel(m.niveau)}{m.periode ? ` · ${m.periode}` : ""}</td>
                    <td className="whitespace-nowrap px-2 py-1.5 text-slate-600" title={m.ue ? libelleUE(m.ue) : undefined}>{m.ue ?? "—"}</td>
                    <td className="px-2 py-1.5 text-slate-600">{m.competence || "—"}</td>
                    <td className="px-2 py-1.5 text-slate-600">{m.difficulte || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
