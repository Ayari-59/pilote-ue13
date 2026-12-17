"use client";
// Fiche « Thème et problématique » : préparer la Partie 3 (DCG 2 → DCG 3), du constat de terrain au plan validé par l'équipe.
import { useState } from "react";
import { CheckCircle2, Circle, Lightbulb, ListTree, Plus, RotateCcw, Save, Send, Sparkles, Trash2 } from "lucide-react";
import type { Etudiant, FicheProblematique, SousPartiePlan, UE } from "@/lib/types";
import { actions, useAppState } from "@/lib/store";
import { CONSIGNE_THEME_UE13, libelleUE, renvoieAUE13, uesProblematique, formatDate, listesValides, parametresDe, partie3Avancee, stagesDe } from "@/lib/rules";
import { organisationsDesStages, lieuThemeDifferent, libelleLieu, type LieuStage } from "@/lib/ficheOrganisation";
import {
  sectionsProblematique, avancementFicheProblematique, accordTuteurAModifier, controleQuestion, ficheProblematiqueVide, planDeposable, proposerPlan, STRUCTURES_PLAN, titresNonReformules, type StructurePlan,
} from "@/lib/ficheProblematique";
import { Badge, Button, Callout, Card, Checkbox, Input, Select, StatutBadge, Textarea, cx, toast } from "./ui";

/** Sections avec les titres et aides de l'établissement (Réglages) */
const useSections = () => sectionsProblematique(listesValides(parametresDe(useAppState()).listes).problematique);
const nouvelId = () => `sp_${Math.random().toString(36).slice(2, 9)}`;

function BadgeStatutPlan({ f, e }: { f?: FicheProblematique; e?: Etudiant }) {
  if (!f?.statutPlan && e && partie3Avancee(e)) return <Badge tone="emerald">Partie 3 rédigée</Badge>;
  return f?.statutPlan ? <StatutBadge statut={f.statutPlan} /> : <Badge tone="slate">Plan en brouillon</Badge>;
}

/** Formulaire côté élève (replié par défaut) */
export function FicheProblematiqueForm({ e }: { e: Etudiant }) {
  const etat = useAppState();
  const ues = uesProblematique(etat);
  const orgs = organisationsDesStages(stagesDe(etat, e.id));
  // Deux organisations différentes : le thème se rattache à un seul lieu de stage (webinaire de l'inspection, 09/12/2026)
  const choixLieu = e.promo !== "DCG1" && !e.ficheOrganisation?.memeOrganisation && !orgs.identiques;
  const { sections, plan: sectionPlan } = useSections();
  const [f, setF] = useState<FicheProblematique>(() => structuredClone(e.ficheProblematique ?? ficheProblematiqueVide(e)));
  const [ouvert, setOuvert] = useState(false);
  const [structure, setStructure] = useState<StructurePlan>("diagnostic");
  const aReformuler = titresNonReformules(f);
  const enregistree = e.ficheProblematique;
  const av = avancementFicheProblematique(f);
  const ctrl = controleQuestion(f.question);
  const ue13 = renvoieAUE13(f.uePrincipale, f.theme, f.constat, f.question) || f.ueSecondaire === "UE 13";
  const modifie = JSON.stringify(f) !== JSON.stringify(enregistree ?? ficheProblematiqueVide(e));
  const planModifie = !!enregistree?.statutPlan && JSON.stringify(f.plan) !== JSON.stringify(enregistree.plan);
  const majPlan = (id: string, patch: Partial<SousPartiePlan>) => setF({ ...f, plan: f.plan.map((p) => (p.id === id ? { ...p, ...patch } : p)) });

  const enregistrer = () => { actions.enregistrerFicheProblematique(e.id, f); toast(planModifie ? "Fiche enregistrée : plan à redéposer" : "Fiche enregistrée"); };
  const deposer = () => { actions.enregistrerFicheProblematique(e.id, f); actions.deposerPlanProblematique(e.id); toast("Plan déposé : votre tuteur pédagogique va le relire"); };
  const proposer = () => {
    if (f.plan.length && !window.confirm("Remplacer le plan actuel par une nouvelle proposition ?")) return;
    setF({ ...f, plan: proposerPlan(f, libelleUE, structure) });
  };

  return (
    <Card id="fiche-problematique" className="scroll-mt-20" title="Thème et problématique" icon={Lightbulb}
      subtitle="Étape 2 : de la piste retenue au plan de la Partie 3 validé par l'équipe"
      actions={<div className="flex items-center gap-1.5"><BadgeStatutPlan f={enregistree} e={e} />{!(partie3Avancee(e) && !enregistree?.statutPlan) && <Badge tone={av.remplis === av.total ? "emerald" : av.vide ? "slate" : "amber"}>{av.remplis} / {av.total}</Badge>}</div>}>
      {enregistree?.statutPlan === "À revoir" && (
        <Callout tone="amber" title="Plan à revoir">{enregistree.commentairePlan || "Votre tuteur pédagogique demande de retravailler le plan."}</Callout>
      )}
      {enregistree?.statutPlan === "Validé" && (
        <Callout tone="emerald" title={`Plan validé${enregistree.valideLe ? ` le ${formatDate(enregistree.valideLe)}` : ""}`}>{enregistree.commentairePlan || "Vous pouvez rédiger la Partie 3 en suivant ce plan."}</Callout>
      )}
      {!ouvert ? (
        <div className={cx("flex flex-wrap items-center justify-between gap-3", enregistree?.statutPlan && enregistree.statutPlan !== "Déposé" && "mt-3")}>
          <p className="text-sm text-slate-600">
            {partie3Avancee(e) && !enregistree?.statutPlan ? "Votre Partie 3 est rédigée : cette fiche reste disponible si vous voulez y noter votre démarche." : av.vide ? "Partez d'un constat observé en stage (pas d'une expérience personnelle), formulez une vraie question, vérifiez que vous aurez les données, puis faites valider votre plan."
              : f.question?.trim() ? `« ${f.question.trim()} »` : `${av.champs} information${av.champs > 1 ? "s" : ""} renseignée${av.champs > 1 ? "s" : ""}.`}
          </p>
          <Button variant="secondary" icon={Lightbulb} onClick={() => setOuvert(true)}>{partie3Avancee(e) && !enregistree?.statutPlan ? "Voir la fiche" : av.vide ? "Remplir la fiche" : "Compléter la fiche"}</Button>
        </div>
      ) : (
        <div className="mt-1 space-y-5">
          <div data-testid="consigne-ue13"><Callout tone={ue13 ? "amber" : "indigo"} title={ue13 ? "Votre thème renvoie à l'UE 13" : "Thème hors UE 13"}>{CONSIGNE_THEME_UE13}{ue13 && " Choisissez un thème tiré de votre stage et rattaché à une autre UE du DCG."}</Callout></div>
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
                      ? <Textarea rows={2} value={f[c.key] ?? ""} placeholder={c.exemple ? `Ex. : ${c.exemple}` : undefined} onChange={(ev) => setF({ ...f, [c.key]: ev.target.value })} />
                      : <Input value={f[c.key] ?? ""} placeholder={c.exemple ? `Ex. : ${c.exemple}` : undefined} onChange={(ev) => setF({ ...f, [c.key]: ev.target.value })} />}
                    {c.key === "question" && (f.question ?? "").trim() && (
                      <ul className="mt-2 space-y-0.5" aria-label="Contrôle de la question">
                        {ctrl.points.map((p) => (
                          <li key={p.id} className={cx("flex items-center gap-1.5 text-xs", p.ok ? "text-emerald-700" : "text-amber-700")}>
                            {p.ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}{p.libelle}
                          </li>
                        ))}
                        {ctrl.fermee && <li className="text-xs text-amber-700">Une question fermée appelle « oui » ou « non » : reformulez-la en « Comment… ? » ou « Dans quelle mesure… ? ».</li>}
                      </ul>
                    )}
                  </label>
                ))}
                {s.id === "A" && (
                  <div className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:col-span-2 sm:grid-cols-2">
                    <label className="block"><span className="text-sm font-semibold text-slate-800">UE principale</span>
                      <span className="mb-2 mt-0.5 block text-xs text-slate-500">L&apos;UE du DCG au cœur de la problématique.</span>
                      <Select value={f.uePrincipale ?? ""} onChange={(ev) => setF({ ...f, uePrincipale: (ev.target.value || undefined) as UE | undefined })}>
                        <option value="">Choisir…</option>{ues.map((u) => <option key={u.code} value={u.code}>{u.code} · {u.libelle}</option>)}
                      </Select></label>
                    <label className="block"><span className="text-sm font-semibold text-slate-800">UE secondaire (facultatif)</span>
                      <span className="mb-2 mt-0.5 block text-xs text-slate-500">Une autre UE qui éclaire le sujet.</span>
                      <Select value={f.ueSecondaire ?? ""} onChange={(ev) => setF({ ...f, ueSecondaire: (ev.target.value || undefined) as UE | undefined })}>
                        <option value="">Aucune</option>{ues.filter((u) => u.code !== f.uePrincipale).map((u) => <option key={u.code} value={u.code}>{u.code} · {u.libelle}</option>)}
                      </Select></label>
                  </div>
                )}
                {s.id === "A" && choixLieu && (
                  <fieldset className="rounded-lg border border-slate-200 p-3 sm:col-span-2" data-testid="lieu-theme">
                    <legend className="px-1 text-sm font-semibold text-slate-800">Lieu de stage du thème</legend>
                    <span className="mb-2 block text-xs text-slate-500">À l&apos;écrit, le thème et les missions présentées se rattachent à un seul lieu de stage : c&apos;est le contexte de votre rapport. L&apos;autre stage peut servir de comparaison à l&apos;oral.</span>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                      {(["stage1", "stage2"] as LieuStage[]).map((l) => (
                        <label key={l} className="inline-flex items-center gap-2">
                          <input type="radio" name={`lieu-theme-${e.id}`} checked={f.lieu === l} onChange={() => setF({ ...f, lieu: l })} /> {libelleLieu(l, orgs)}
                        </label>
                      ))}
                    </div>
                    {lieuThemeDifferent(e.ficheOrganisation, f.lieu) && <div className="mt-2" data-testid="lieu-incoherent"><Callout tone="amber">Votre fiche « Mon organisation et mes missions » retient le {libelleLieu(e.ficheOrganisation!.contexte!, orgs)} comme contexte du rapport. Le thème doit se situer dans le même lieu : changez l&apos;un ou l&apos;autre.</Callout></div>}
                  </fieldset>
                )}
                {s.id === "B" && (
                  <div className="rounded-lg border border-slate-200 p-3 sm:col-span-2">
                    <p className="text-sm font-semibold text-slate-800">Accord du tuteur en entreprise</p>
                    {e.ficheProblematique?.accordTuteur && !accordTuteurAModifier(e.ficheProblematique, f)
                      ? <p data-testid="accord-tuteur" className="mt-1 text-sm text-emerald-700">Donné par {e.ficheProblematique.accordTuteurPar ?? "votre tuteur"}{e.ficheProblematique.accordTuteurLe ? ` le ${formatDate(e.ficheProblematique.accordTuteurLe.slice(0, 10))}` : ""} sur la question, le périmètre et les données.</p>
                      : e.ficheProblematique?.accordTuteur
                        ? <p data-testid="accord-tuteur" className="mt-1 text-sm text-amber-700">Vous avez modifié la question, le périmètre, les données ou l&apos;UE : à l&apos;enregistrement, votre tuteur devra redonner son accord.</p>
                        : <p data-testid="accord-tuteur" className="mt-1 text-sm text-amber-700">En attente. Votre tuteur donne son accord lui-même dans son espace SupStage, après avoir lu la question, le périmètre et les données. Enregistrez la fiche pour qu&apos;il la voie.</p>}

                  </div>
                )}
              </div>
            </section>
          ))}

          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{sectionPlan.titre}</h3>
            {sectionPlan.aide && <p className="text-xs text-slate-500">{sectionPlan.aide}</p>}
            {planModifie && <Callout tone="amber">Vous avez modifié un plan déjà {enregistree?.statutPlan === "Validé" ? "validé" : "déposé"} : après enregistrement, il faudra le déposer à nouveau.</Callout>}
            {f.plan.length === 0 ? (
              <Callout icon={ListTree}>Aucun plan pour l&apos;instant. Remplissez les parties A et B, choisissez une structure, puis cliquez sur « Proposer un plan ». Vous pouvez aussi écrire votre plan vous-même avec « Ajouter une sous-partie ».</Callout>
            ) : (<>
              {aReformuler.length > 0 && <Callout tone="amber" title="Des titres d'exemple restent à reformuler">Les titres proposés par SupStage sont des exemples. Reformulez-les avec vos mots et votre terrain avant de déposer le plan ({aReformuler.length} restant{aReformuler.length > 1 ? "s" : ""}).</Callout>}
              <ol className="space-y-3">
                {f.plan.map((p, i) => (
                  <li key={p.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-800">Sous-partie {i + 1}</span>
                      <button type="button" onClick={() => setF({ ...f, plan: f.plan.filter((x) => x.id !== p.id) })} className="text-slate-400 hover:text-rose-600" aria-label={`Supprimer la sous-partie ${i + 1}`}><Trash2 className="h-4 w-4" /></button>
                    </div>
                    <label className="block"><span className="text-xs font-medium text-slate-600">Titre</span>
                      <Input value={p.titre} onChange={(ev) => majPlan(p.id, { titre: ev.target.value })} /></label>
                    {p.exemple && (p.titre.trim() === p.exemple.trim()
                      ? <p data-testid="titre-exemple" className="mt-1 text-xs font-medium text-amber-700">Exemple à reformuler : réécrivez ce titre avec vos mots.</p>
                      : <p className="mt-1 text-xs text-emerald-700">Titre reformulé.</p>)}
                    <label className="mt-2 block"><span className="text-xs font-medium text-slate-600">Ce que je compte y montrer</span>
                      <Textarea rows={2} value={p.contenu} onChange={(ev) => majPlan(p.id, { contenu: ev.target.value })} /></label>
                  </li>
                ))}
              </ol>
            </>)}
            <fieldset className="rounded-lg border border-slate-200 p-3">
              <legend className="px-1 text-xs font-semibold text-slate-700">Structure du plan proposé</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {STRUCTURES_PLAN.map((st) => (
                  <label key={st.id} className={cx("flex cursor-pointer gap-2 rounded-md border p-2 text-sm", structure === st.id ? "border-indigo-300 bg-indigo-50" : "border-slate-200 hover:bg-slate-50")}>
                    <input type="radio" name="structure-plan" value={st.id} checked={structure === st.id} onChange={() => setStructure(st.id)} className="mt-0.5" />
                    <span><span className="block font-medium text-slate-800">{st.libelle}</span><span className="block text-xs text-slate-500">{st.aide}</span></span>
                  </label>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">SupStage propose des titres d&apos;exemple construits à partir de vos réponses : ils servent d&apos;échafaudage et doivent être reformulés. Ce n&apos;est pas un usage d&apos;IA générative, mais le plan déposé doit être le vôtre.</p>
            </fieldset>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" icon={Sparkles} onClick={proposer}>{f.plan.length ? "Proposer à nouveau" : "Proposer un plan"}</Button>
              <Button variant="secondary" size="sm" icon={Plus} onClick={() => setF({ ...f, plan: [...f.plan, { id: nouvelId(), titre: "", contenu: "" }] })}>Ajouter une sous-partie</Button>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <span className="text-xs text-slate-500">
              {planDeposable(f) ? "Fiche prête : vous pouvez déposer le plan." : "Pour déposer le plan : question ouverte et précise, UE principale, 4 sous-parties titrées et reformulées."}
            </span>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => setOuvert(false)}>Replier</Button>
              <Button variant="secondary" icon={Save} onClick={enregistrer}>Enregistrer</Button>
              <Button icon={Send} disabled={!planDeposable(f) || (enregistree?.statutPlan === "Déposé" && !modifie) || (enregistree?.statutPlan === "Validé" && !planModifie)} onClick={deposer}>Déposer le plan</Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}

/** Lecture seule : rappel dans « Mon rapport » (Partie 3), dossier étudiant et validation côté équipe */
export function FicheProblematiqueView({ fiche, statut = true }: { fiche?: FicheProblematique; statut?: boolean }) {
  const { sections, plan: sectionPlan } = useSections();
  if (!fiche || avancementFicheProblematique(fiche).vide) return <p className="text-sm italic text-slate-500">Fiche non remplie.</p>;
  return (
    <div className="space-y-4">
      {sections.map((s) => (
        <div key={s.id}>
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{s.titre}</p>
          <dl className="mt-1 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[12rem_1fr]">
            {s.champs.map((c) => (
              <div key={c.key} className="contents">
                <dt className="text-slate-500">{c.libelle}</dt>
                <dd className={cx("whitespace-pre-line", fiche[c.key]?.trim() ? "text-slate-800" : "italic text-slate-400", c.key === "question" && fiche.question?.trim() && "font-medium")}>{fiche[c.key]?.trim() || "Non renseigné"}</dd>
              </div>
            ))}
            {s.id === "A" && (
              <div className="contents">
                <dt className="text-slate-500">UE mobilisées</dt>
                <dd className="text-slate-800">{fiche.uePrincipale ? `${fiche.uePrincipale} · ${libelleUE(fiche.uePrincipale)}` : <span className="italic text-slate-400">Non renseigné</span>}{fiche.ueSecondaire && ` ; ${fiche.ueSecondaire} · ${libelleUE(fiche.ueSecondaire)}`}</dd>
                {fiche.lieu && <><dt className="text-slate-500">Lieu de stage du thème</dt><dd className="text-slate-800" data-testid="lieu-theme-vue">{libelleLieu(fiche.lieu)}</dd></>}
              </div>
            )}
            {s.id === "B" && (
              <div className="contents">
                <dt className="text-slate-500">Accord du tuteur</dt>
                <dd className={fiche.accordTuteur ? "text-emerald-700" : "text-amber-700"}>{fiche.accordTuteur ? `Oui${fiche.accordTuteurPar ? `, ${fiche.accordTuteurPar}` : ""}${fiche.accordTuteurLe ? ` le ${formatDate(fiche.accordTuteurLe.slice(0, 10))}` : ""}` : "Pas encore (donné par le tuteur dans son espace)"}</dd>
              </div>
            )}
          </dl>
        </div>
      ))}
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{sectionPlan.titre}</p>
          {statut && <BadgeStatutPlan f={fiche} />}
          {statut && fiche.deposeLe && <span className="text-xs text-slate-500">déposé le {formatDate(fiche.deposeLe)}</span>}
        </div>
        {fiche.plan.length === 0 ? <p className="mt-1 text-sm italic text-slate-400">Aucun plan.</p> : (
          <ol className="mt-1 space-y-1.5 text-sm">
            {fiche.plan.map((p) => (
              <li key={p.id}>
                <p className="font-medium text-slate-800">{p.titre || "Sans titre"}</p>
                {p.contenu.trim() && <p className="text-slate-600">{p.contenu}</p>}
              </li>
            ))}
          </ol>
        )}
        {statut && fiche.commentairePlan && <p className="mt-2 text-sm italic text-amber-700">Commentaire de l&apos;équipe : {fiche.commentairePlan}</p>}
      </div>
    </div>
  );
}

/** Côté équipe : relire la fiche, valider le plan ou le renvoyer à revoir avec un commentaire */
export function ValidationPlanProblematique({ e }: { e: Etudiant }) {
  const f = e.ficheProblematique;
  if (!f || avancementFicheProblematique(f).vide) return <p className="text-sm text-slate-500">Fiche « Thème et problématique » non remplie.</p>;
  return (
    <div className="space-y-3">
      {(renvoieAUE13(f.uePrincipale, f.theme, f.constat, f.question) || f.ueSecondaire === "UE 13") && (
        <div data-testid="alerte-ue13"><Callout tone="amber" title="Thème rattaché à l'UE 13 : à faire revoir">{CONSIGNE_THEME_UE13}</Callout></div>
      )}
      <FicheProblematiqueView fiche={f} />
      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" variant="valider" icon={CheckCircle2} disabled={!f.plan.length || f.statutPlan === "Validé"} onClick={() => { actions.statuerPlanProblematique(e.id, "Validé"); toast("Plan validé"); }}>Valider le plan</Button>
        <Button size="sm" variant="revoir" icon={RotateCcw} disabled={!f.plan.length} onClick={() => { const c = window.prompt("Commentaire pour l'élève :", f.commentairePlan ?? ""); if (c !== null) { actions.statuerPlanProblematique(e.id, "À revoir", c); toast("Plan renvoyé à revoir"); } }}>Plan à revoir</Button>
      </div>
    </div>
  );
}

