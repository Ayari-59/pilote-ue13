"use client";
// Fiche « Mon organisation et mes missions » : préparer la Partie 1 du rapport pendant le stage.
import { useState } from "react";
import { Building2, Plus, Save, Trash2 } from "lucide-react";
import type { Etudiant, FicheOrganisation, MissionFiche, Promo, UE } from "@/lib/types";
import { actions, useAppState } from "@/lib/store";
import { UES, promoLabel, libelleUE, listesValides, parametresDe, stagesDe } from "@/lib/rules";
import {
  sectionsOrganisation, avancementFicheOrganisation, ficheOrganisationVide, missionComplete, CHAMPS_ORGANISATION,
  deuxTempsPartie1, organisationsDesStages, SECTIONS_DCG2, contexteRapport, lieuDeMission, missionsDuRapport, lieuThemeDifferent, libelleLieu, type ChampOrganisation,
} from "@/lib/ficheOrganisation";
import { Badge, Button, Callout, Card, Checkbox, Input, Select, Textarea, cx, toast } from "./ui";

const nouvelId = () => `mi_${Math.random().toString(36).slice(2, 9)}`;
const missionVide = (niveau: Promo): MissionFiche => ({ id: nouvelId(), niveau, mission: "", periode: "", competence: "", difficulte: "" });
const PROMOS: Promo[] = ["DCG1", "DCG2", "DCG3"];
/** Sections avec les titres et aides de l'établissement (Réglages) */
const useSections = () => sectionsOrganisation(listesValides(parametresDe(useAppState()).listes).organisation);

/** Formulaire côté élève (replié par défaut). À partir du DCG 2, la Partie 1 se prépare en deux temps :
 *  l'organisation du 1er stage, puis celle du 2e stage (ou la même organisation, dont seul le 1.3 est repris). */
export function FicheOrganisationForm({ e }: { e: Etudiant }) {
  const s = useAppState();
  const orgs = organisationsDesStages(stagesDe(s, e.id));
  const deux = deuxTempsPartie1(e.promo);
  const [f, setF] = useState<FicheOrganisation>(() => {
    const x = structuredClone(e.ficheOrganisation ?? ficheOrganisationVide());
    if (deux && x.memeOrganisation === undefined && orgs.identiques) x.memeOrganisation = true;
    return x;
  });
  const [ouvert, setOuvert] = useState(false);
  const [vue, setVue] = useState<1 | 2>(1);
  const [plusTard, setPlusTard] = useState(false);
  const { sections, missions } = useSections();
  const av = avancementFicheOrganisation(f, deux);
  const majMission = (id: string, patch: Partial<MissionFiche>) => setF({ ...f, missions: f.missions.map((m) => (m.id === id ? { ...m, ...patch } : m)) });
  const enregistrer = () => { actions.enregistrerFicheOrganisation(e.id, f); toast("Fiche enregistrée"); };
  const valeur = (k: ChampOrganisation) => (vue === 1 ? f[k] : f.organisation2?.[k]) ?? "";
  const maj = (k: ChampOrganisation, v: string) => setF(vue === 1 ? { ...f, [k]: v } : { ...f, organisation2: { ...f.organisation2, [k]: v } });
  // DCG 1 : 1.1 et 1.4 seulement ; 1.2 et 1.3 facultatifs, à compléter en DCG 2 (audit P7)
  const sectionsAffichees = vue === 2 && f.memeOrganisation ? sections.filter((x) => x.id === "service")
    : !deux && !plusTard ? sections.filter((x) => !SECTIONS_DCG2.includes(x.id)) : sections;
  const libelleStage = (n: 1 | 2) => (n === 1 ? orgs.stage1 : n === 2 && f.memeOrganisation ? orgs.stage1 ?? orgs.stage2 : orgs.stage2);

  return (
    <Card id="fiche-organisation" className="scroll-mt-20" title="Mon organisation et mes missions" icon={Building2}
      subtitle={deux ? "La matière de la Partie 1 (1.1 à 1.4) : vos notes sur les deux stages, puis l'organisation que vous présentez dans le rapport" : "À compléter pendant le stage : c'est la matière de la Partie 1 du rapport (1.1 à 1.4)"}
      actions={<Badge tone={av.remplis === av.total ? "emerald" : av.vide ? "slate" : "amber"}>{av.remplis} / {av.total}</Badge>}>
      {!ouvert ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            {av.vide ? "Notez sur place les chiffres, l'organigramme et vos missions : après le stage, ces informations sont difficiles à retrouver."
              : deux ? `1er stage : ${av.champs1} / ${av.total1} informations · 2e stage${f.memeOrganisation ? " (même organisation)" : ""} : ${av.champs2} / ${av.total2} · ${f.missions.length} mission${f.missions.length > 1 ? "s" : ""} notée${f.missions.length > 1 ? "s" : ""}.`
              : `${av.champs} information${av.champs > 1 ? "s" : ""} sur l'organisation et ${f.missions.length} mission${f.missions.length > 1 ? "s" : ""} notée${f.missions.length > 1 ? "s" : ""}.`}
          </p>
          <Button variant="secondary" icon={Building2} onClick={() => setOuvert(true)}>{av.vide ? "Remplir la fiche" : "Compléter la fiche"}</Button>
        </div>
      ) : (
        <div className="space-y-5">
          {deux && (
            <div className="space-y-2">
              <p className="text-xs text-slate-500">Notez ici vos deux stages. Le rapport, lui, ne présente <b>qu&apos;un seul contexte</b> : l&apos;organisation où se situe votre thème ou votre situation de communication ; l&apos;autre lieu de stage peut servir de comparaison à l&apos;oral. Si le 2e stage a lieu dans la même organisation, seul le service d&apos;accueil et votre place (1.3) sont à reprendre.</p>
              <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Organisation décrite">
                {([1, 2] as const).map((n) => (
                  <button key={n} type="button" aria-pressed={vue === n} onClick={() => setVue(n)}
                    className={cx("rounded-lg border px-3 py-2 text-left text-sm transition", vue === n ? "border-indigo-600 bg-indigo-50 text-indigo-900" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50")}>
                    <span className="block font-semibold">{n === 1 ? "1er stage (DCG 1)" : "2e stage (DCG 2)"}</span>
                    <span className="block text-xs text-slate-600">{libelleStage(n) ?? "Organisation à préciser"}{n === 2 && f.memeOrganisation ? " · même organisation" : ""} · {n === 1 ? av.champs1 : av.champs2} / {n === 1 ? av.total1 : av.total2}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {deux && !f.memeOrganisation && (
            <fieldset className="rounded-lg border border-indigo-100 bg-indigo-50/40 p-3" data-testid="choix-contexte">
              <legend className="px-1 text-sm font-semibold text-slate-800">Organisation présentée dans mon rapport (un seul contexte)</legend>
              <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                {([["stage1", `1er stage${orgs.stage1 ? ` · ${orgs.stage1}` : ""}`], ["stage2", `2e stage${orgs.stage2 ? ` · ${orgs.stage2}` : ""}`]] as const).map(([v, l]) => (
                  <label key={v} className="inline-flex items-center gap-2">
                    <input type="radio" name={`contexte-${e.id}`} checked={f.contexte === v} onChange={() => setF({ ...f, contexte: v })} /> {l}
                  </label>
                ))}
              </div>
              <p className="mt-1 text-xs text-slate-500">Choisissez l&apos;organisation où se déroule votre thème (Partie 3) ou votre situation de communication. À l&apos;écrit, le thème et les missions présentées se rattachent à ce seul lieu de stage ; les missions de l&apos;autre stage restent utiles pour l&apos;oral. Vous pouvez changer d&apos;avis tant que le rapport n&apos;est pas déposé.</p>
              {e.ficheProblematique?.lieu && !f.contexte && <p className="mt-1 text-xs text-indigo-800" data-testid="contexte-suggere">Votre fiche « Thème et problématique » situe le thème au {libelleLieu(e.ficheProblematique.lieu, orgs)}.</p>}
              {lieuThemeDifferent(f, e.ficheProblematique?.lieu) && <div className="mt-2" data-testid="lieu-incoherent"><Callout tone="amber">Votre thème se situe au {libelleLieu(e.ficheProblematique!.lieu!, orgs)} : à l&apos;écrit, le thème et les missions se rattachent à un seul lieu de stage. Choisissez le même lieu ici, ou changez le lieu du thème.</Callout></div>}
            </fieldset>
          )}
          {deux && vue === 2 && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <Checkbox checked={!!f.memeOrganisation} onChange={(v) => setF({ ...f, memeOrganisation: v })}
                label={<>Mon 2e stage se déroule dans la même organisation qu&apos;au 1er stage{orgs.identiques ? <span className="text-slate-500"> (c&apos;est ce qu&apos;indiquent vos stages enregistrés)</span> : null}</>} />
              {f.memeOrganisation && <p className="mt-2 text-xs text-slate-600">L&apos;identité et la structure (1.1 et 1.2) sont déjà décrites au 1er stage : complétez-les si elles ont évolué, et décrivez ici votre service et votre place au 2e stage, en disant ce qui a changé (nouvelles tâches, plus d&apos;autonomie, autre service).</p>}
            </div>
          )}
          {!deux && (
            <div data-testid="dcg1-allege" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              <span>En DCG 1, notez l&apos;identité de l&apos;organisation (1.1) et vos missions (1.4). La structure (1.2) et le service (1.3) se complètent en DCG 2.</span>
              <button type="button" className="font-medium text-indigo-700 hover:underline" aria-expanded={plusTard} onClick={() => setPlusTard(!plusTard)}>{plusTard ? "Masquer 1.2 et 1.3" : "Remplir aussi 1.2 et 1.3 (facultatif)"}</button>
            </div>
          )}
          {sectionsAffichees.map((sec) => (
            <section key={`${vue}-${sec.id}`} className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{sec.titre}{deux ? (vue === 1 ? " · 1er stage" : " · 2e stage") : SECTIONS_DCG2.includes(sec.id) ? " · facultatif en DCG 1" : ""}</h3>
              {sec.aide && <p className="text-xs text-slate-500">{sec.aide}</p>}
              <div className="grid gap-3 sm:grid-cols-2">
                {sec.champs.map((c) => (
                  <label key={c.key} className={cx("block rounded-lg border border-slate-200 p-3", c.long && "sm:col-span-2")}>
                    <span className="text-sm font-semibold text-slate-800">{c.libelle}</span>
                    {c.aide ? <span className="mb-2 mt-0.5 block text-xs text-slate-500">{c.aide}</span> : <span className="mb-2 block" />}
                    {c.long
                      ? <Textarea rows={2} value={valeur(c.key)} onChange={(ev) => maj(c.key, ev.target.value)} />
                      : <Input value={valeur(c.key)} onChange={(ev) => maj(c.key, ev.target.value)} />}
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
                    <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">Mission {i + 1}
                      {deux && !f.memeOrganisation && f.contexte && lieuDeMission(m) !== f.contexte && <span data-testid="mission-oral"><Badge tone="slate">Autre lieu de stage : pour l&apos;oral</Badge></span>}</span>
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

/** Lecture seule : rappel dans « Mon rapport » (Partie 1) et dossier étudiant côté équipe.
 *  `noms` : organisations des stages de DCG 1 et de DCG 2, pour titrer les deux temps. */
export function FicheOrganisationView({ fiche, noms }: { fiche?: FicheOrganisation; noms?: { stage1?: string; stage2?: string } }) {
  const { sections, missions } = useSections();
  if (!fiche || avancementFicheOrganisation(fiche).vide) return <p className="text-sm italic text-slate-500">Fiche non remplie.</p>;
  const deuxieme = !!fiche.memeOrganisation || CHAMPS_ORGANISATION.some((c) => (fiche.organisation2?.[c.key] ?? "").trim());
  const repartition = missionsDuRapport(fiche);
  const bloc = (valeurs: Partial<Record<ChampOrganisation, string>>, secs: typeof sections) => secs.map((sec) => (
    <div key={sec.id}>
      <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{sec.titre}</p>
      <dl className="mt-1 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[12rem_1fr]">
        {sec.champs.map((c) => (
          <div key={c.key} className="contents">
            <dt className="text-slate-500">{c.libelle}</dt>
            <dd className={cx("whitespace-pre-line", valeurs[c.key]?.trim() ? "text-slate-800" : "italic text-slate-400")}>{valeurs[c.key]?.trim() || "Non renseigné"}</dd>
          </div>
        ))}
      </dl>
    </div>
  ));
  return (
    <div className="space-y-4">
      {deuxieme && <p className="text-sm text-slate-700" data-testid="contexte-retenu"><span className="font-semibold">Contexte présenté dans le rapport :</span> {(() => { const c = contexteRapport(fiche); return c === "meme" ? "l'organisation des deux stages" : c === "stage1" ? `1er stage${noms?.stage1 ? ` (${noms.stage1})` : ""}` : c === "stage2" ? `2e stage${noms?.stage2 ? ` (${noms.stage2})` : ""}` : "pas encore choisi"; })()}</p>}
      {deuxieme && <p className="text-sm font-semibold text-slate-800">1er stage (DCG 1){noms?.stage1 ? ` · ${noms.stage1}` : ""}</p>}
      {bloc(fiche, sections)}
      {deuxieme && <>
        <p className="border-t border-slate-100 pt-3 text-sm font-semibold text-slate-800">2e stage (DCG 2){fiche.memeOrganisation ? " · même organisation qu'au 1er stage" : noms?.stage2 ? ` · ${noms.stage2}` : ""}</p>
        {bloc(fiche.organisation2 ?? {}, fiche.memeOrganisation ? sections.filter((x) => x.id === "service") : sections)}
      </>}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{missions.titre}</p>
        {repartition.oral.length > 0 && repartition.lieu && <p className="mt-1 text-sm text-slate-700" data-testid="missions-oral">Dans le rapport : {repartition.rapport.length ? `${repartition.rapport.length === 1 ? "la mission" : `les ${repartition.rapport.length} missions`} du ${libelleLieu(repartition.lieu, noms)}` : `aucune mission notée au ${libelleLieu(repartition.lieu, noms)}`}. {repartition.oral.length === 1 ? "L'autre mission (autre lieu de stage) ne va pas" : `Les ${repartition.oral.length} autres (autre lieu de stage) ne vont pas`} dans le rapport : gardez-{repartition.oral.length === 1 ? "la" : "les"} pour une comparaison à l&apos;oral.</p>}
        {fiche.missions.length === 0 ? <p className="mt-1 text-sm italic text-slate-400">Aucune mission notée.</p> : (
          <div className="mt-1 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500">
                <tr><th className="px-2 py-1.5">Mission</th><th className="px-2 py-1.5">Stage · période</th><th className="px-2 py-1.5">UE</th><th className="px-2 py-1.5">Compétence</th><th className="px-2 py-1.5">Difficulté</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...repartition.rapport, ...repartition.oral].map((m) => (
                  <tr key={m.id} className={cx(repartition.oral.includes(m) && "bg-slate-50 text-slate-500")}>
                    <td className="px-2 py-1.5 text-slate-800">{m.mission || "—"}</td>
                    <td className="px-2 py-1.5 text-slate-600">{promoLabel(m.niveau)}{m.periode ? ` · ${m.periode}` : ""}{repartition.oral.includes(m) && <span className="block text-xs italic">pour l&apos;oral</span>}</td>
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
