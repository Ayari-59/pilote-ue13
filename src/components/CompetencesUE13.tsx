"use client";
// Compétences UE 13 observées en stage (audit P5) et auto-positionnement de fin d'année (audit P9)
import { useState } from "react";
import { Compass } from "lucide-react";
import type { Etudiant, Promo } from "@/lib/types";
import { actions, useAppState } from "@/lib/store";
import { COMPETENCES_UE13, LIBELLE_AUTO_POSITIONNEMENT, NIVEAUX_UE13, formatDate, libelleNiveauUE13, moduleActif, periodeAutoPositionnement, regardTuteurUE13, ue13Complet } from "@/lib/rules";
import { Badge, Button, Card, Textarea, cx, toast } from "./ui";

/** Tableau compétence par compétence : auto-positionnement de l'élève et regard du tuteur */
export function TableauUE13({ eleve, tuteur, libelleTuteur = "Tuteur" }: { eleve?: Record<string, number>; tuteur?: Record<string, number>; libelleTuteur?: string }) {
  const ecart = (k: string) => eleve?.[k] && tuteur?.[k] ? Math.abs(eleve[k] - tuteur[k]) >= 2 : false;
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Compétences UE 13">
      <table className="w-full text-left text-sm">
        <thead><tr className="text-xs uppercase tracking-wide text-slate-500">
          <th className="py-1.5 pr-3">Compétence</th>{eleve && <th className="px-2 py-1.5">Élève</th>}{tuteur && <th className="px-2 py-1.5">{libelleTuteur}</th>}
        </tr></thead>
        <tbody className="divide-y divide-slate-100">
          {COMPETENCES_UE13.map((c) => (
            <tr key={c.key} className={cx(ecart(c.key) && "bg-amber-50")}>
              <td className="py-1.5 pr-3 text-slate-800">{c.libelle}</td>
              {eleve && <td className="px-2 py-1.5 text-slate-700">{libelleNiveauUE13(eleve[c.key])}</td>}
              {tuteur && <td className="px-2 py-1.5 text-slate-700">{libelleNiveauUE13(tuteur[c.key])}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {eleve && tuteur && COMPETENCES_UE13.some((c) => ecart(c.key)) && <p className="mt-1 text-xs text-amber-800">Surligné : au moins deux niveaux d&apos;écart entre les deux regards, à discuter (conclusion du rapport, entretien).</p>}
    </div>
  );
}

/** Carte élève : se situer en fin d'année et comparer avec le regard du tuteur */
export function AutoPositionnementCard({ e }: { e: Etudiant }) {
  const s = useAppState();
  // L'après-stage DCG 1 se fait en DCG 2, l'après-stage DCG 2 en DCG 3
  const periode = periodeAutoPositionnement(s, e);
  const promo: Promo = periode ?? e.promo;
  const enregistre = e.autoPositionnement?.[promo];
  const [niv, setNiv] = useState<Record<string, number>>(() => ({ ...(enregistre?.niveaux ?? {}) }));
  const [com, setCom] = useState(enregistre?.commentaire ?? "");
  const [ouvert, setOuvert] = useState(false);
  if (!moduleActif(s, "autopositionnement") || !periode) return null;
  const regard = regardTuteurUE13(s, e.id, promo === "DCG3" ? undefined : promo);
  const complet = ue13Complet(niv);
  const precedents = (["DCG1", "DCG2", "DCG3"] as Promo[]).filter((p) => p !== promo && e.autoPositionnement?.[p]);

  return (
    <Card id="auto-positionnement" className="scroll-mt-20" title="Mon auto-positionnement (UE 13)" icon={Compass}
      subtitle={`${LIBELLE_AUTO_POSITIONNEMENT[promo]} : où en êtes-vous en communication professionnelle ? Cela nourrit la conclusion du rapport et l'entretien.`}
      actions={enregistre ? <Badge tone="emerald">Fait le {formatDate(enregistre.date)}</Badge> : <Badge>À faire</Badge>}>
      {!ouvert ? (
        <div className="space-y-3">
          {enregistre ? <TableauUE13 eleve={enregistre.niveaux} tuteur={regard?.evaluation?.ue13} libelleTuteur={regard ? `Tuteur (${regard.entreprise})` : "Tuteur"} />
            : <p className="text-sm text-slate-600">Cinq compétences, quatre niveaux : quelques minutes pour faire le point. Votre tuteur pédagogique le voit dans votre dossier.</p>}
          {enregistre && !regard && promo !== "DCG3" && <p className="text-xs text-slate-500">Le regard de votre tuteur apparaîtra ici quand il aura transmis son évaluation de fin de stage.</p>}
          <div className="flex justify-end"><Button variant="secondary" icon={Compass} onClick={() => setOuvert(true)}>{enregistre ? "Mettre à jour" : "Me positionner"}</Button></div>
        </div>
      ) : (
        <div className="space-y-3">
          {COMPETENCES_UE13.map((c) => (
            <fieldset key={c.key} className="rounded-lg border border-slate-200 p-3">
              <legend className="px-1 text-sm font-medium text-slate-800">{c.libelle}</legend>
              <p className="mb-2 text-xs text-slate-500">{c.observable}</p>
              <div className="flex flex-wrap gap-1.5">
                {NIVEAUX_UE13.map((n) => (
                  <label key={n.valeur} title={n.detail} className={cx("cursor-pointer rounded-md px-2.5 py-1 text-xs ring-1 ring-inset", niv[c.key] === n.valeur ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50")}>
                    <input type="radio" className="sr-only" name={`ap-${e.id}-${c.key}`} checked={niv[c.key] === n.valeur} onChange={() => setNiv({ ...niv, [c.key]: n.valeur })} />{n.valeur === 0 ? "Pas eu l'occasion" : n.libelle}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <label className="block"><span className="text-sm font-semibold text-slate-800">Ce que je retiens de l&apos;année (facultatif)</span>
            <Textarea rows={2} value={com} onChange={(ev) => setCom(ev.target.value)} placeholder="Une réussite, une difficulté, ce que je veux travailler l'an prochain…" /></label>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {!complet && <span className="mr-auto text-xs text-slate-500">Choisissez un niveau pour chaque compétence.</span>}
            <Button variant="secondary" onClick={() => setOuvert(false)}>Annuler</Button>
            <Button disabled={!complet} onClick={() => { actions.enregistrerAutoPositionnement(e.id, promo, { niveaux: niv, commentaire: com.trim() || undefined }); setOuvert(false); toast("Auto-positionnement enregistré"); }}>Enregistrer</Button>
          </div>
        </div>
      )}
      {precedents.length > 0 && !ouvert && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-xs font-medium text-indigo-700">Mes positionnements précédents ({precedents.map((p) => LIBELLE_AUTO_POSITIONNEMENT[p].toLowerCase()).join(", ")})</summary>
          <div className="mt-2 space-y-3">{precedents.map((p) => <div key={p}><p className="mb-1 text-xs font-semibold text-slate-600">{LIBELLE_AUTO_POSITIONNEMENT[p]} · {formatDate(e.autoPositionnement![p]!.date)}</p><TableauUE13 eleve={e.autoPositionnement![p]!.niveaux} /></div>)}</div>
        </details>
      )}
    </Card>
  );
}
