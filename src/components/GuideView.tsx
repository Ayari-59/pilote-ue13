"use client";
import { SelecteursCloud } from "./Depot";
import { useState } from "react";
import { CalendarDays, Library, ExternalLink, Download, Plus, Trash2, ListChecks, BookMarked, Megaphone, FileDown, CheckCircle2 } from "lucide-react";
import type { Guide, Etudiant } from "@/lib/types";
import { actions } from "@/lib/store";
import { GUIDES_INITIAUX, TRAMES } from "@/lib/guides";
import { telechargerTrame } from "@/lib/trames";
import { formatDate, formatDateHeure } from "@/lib/rules";
import { lienValide } from "@/lib/documents";
import { Badge, Button, Card, Checkbox, Hypothese, Input, ProgressBar, toast } from "./ui";

export function GuideView({ guide: enregistre, edition = false, etudiant }: { guide: Guide; edition?: boolean; etudiant?: Etudiant }) {
  // Le contenu de référence (sections, liste de contrôle, trames) suit toujours la version de l'application ;
  // l'établissement garde ses dates, consignes locales, ressources et diffusions.
  const ref = GUIDES_INITIAUX.find((x) => x.id === enregistre.id);
  const guide: Guide = ref ? { ...enregistre, titre: ref.titre, sousTitre: ref.sousTitre, sections: ref.sections, checklist: ref.checklist, trames: ref.trames } : enregistre;
  const [nouvelle, setNouvelle] = useState("");
  const [res, setRes] = useState({ titre: "", url: "" });
  const ressources = guide.ressources ?? [];
  const faits = etudiant ? guide.checklist.filter((c) => etudiant.checklistGuide[c.id]).length : 0;
  const derniereDiffusion = guide.diffusions[0];

  return (
    <article className="space-y-5">
      <header className="rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">Guide & circulaire · UE 13 · Session 2027</p>
        <h2 className="mt-1 text-xl font-semibold text-slate-900">{guide.titre}</h2>
        <p className="mt-1 text-sm text-slate-600">{guide.sousTitre}</p>
        {derniereDiffusion && <p className="mt-2 text-xs text-slate-500"><Megaphone className="mr-1 inline h-3.5 w-3.5" />Diffusé le {formatDateHeure(derniereDiffusion.date)} à : {derniereDiffusion.cible}</p>}
      </header>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card title="Calendrier & dates limites" icon={CalendarDays}>
            <ul className="divide-y divide-slate-100">
              {guide.dates.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <span className="text-slate-700">{d.libelle}</span>
                  {edition ? (
                    <Input type="date" value={d.date} onChange={(e) => actions.majDateGuide(guide.id, d.id, e.target.value)} className="w-44" />
                  ) : <Badge tone="indigo">{formatDate(d.date)}</Badge>}
                </li>
              ))}
            </ul>
          </Card>

          {(edition || ressources.length > 0) && (
            <Card title="Cours & ressources" icon={Library} subtitle="Supports hébergés par l'établissement (Drive, OneDrive, Teams, Dropbox, Moodle…) : aucun fichier lourd n'est stocké dans l'application.">
              {ressources.length === 0 ? <p className="text-sm text-slate-500">Aucune ressource pour l&apos;instant.</p> : (
                <ul className="divide-y divide-slate-100">
                  {ressources.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                      <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-indigo-700 hover:underline"><ExternalLink className="h-3.5 w-3.5" />{r.titre}</a>
                      {edition && <Button size="sm" variant="ghost" icon={Trash2} aria-label="Retirer la ressource" onClick={() => actions.supprimerRessource(guide.id, r.id)} />}
                    </li>
                  ))}
                </ul>
              )}
              {edition && (
                <form className="mt-3 grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]" onSubmit={(e) => { e.preventDefault(); if (!res.titre.trim() || !lienValide(res.url)) return; actions.ajouterRessource(guide.id, res.titre.trim(), res.url.trim()); setRes({ titre: "", url: "" }); toast("Ressource ajoutée"); }}>
                  <Input placeholder="Titre (ex. Cours 3 : le rapport de stage)" value={res.titre} onChange={(e) => setRes({ ...res, titre: e.target.value })} />
                  <Input placeholder="Lien https://…" value={res.url} onChange={(e) => setRes({ ...res, url: e.target.value })} />
                  <Button type="submit" icon={Plus} disabled={!res.titre.trim() || !lienValide(res.url)}>Ajouter</Button>
                </form>
              )}
              {edition && (
                <SelecteursCloud className="mt-2" onChoisi={(f) => setRes({ titre: res.titre || f.nom.replace(/\.[a-z0-9]+$/i, ""), url: f.url })} />
              )}
            </Card>
          )}

          {guide.sections.map((sec) => (
            <Card key={sec.id} title={<span className="flex flex-wrap items-center gap-2">{sec.titre}{sec.hypothese && <Hypothese />}</span>} icon={BookMarked}>
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                {sec.contenu.map((c, i) => <li key={i}>{c}</li>)}
              </ul>
            </Card>
          ))}

          {(guide.consignesLocales.length > 0 || edition) && (
            <Card title="Consignes locales de l'établissement" icon={Plus}>
              {guide.consignesLocales.length === 0 && <p className="text-sm text-slate-400">Aucune consigne locale.</p>}
              <ul className="space-y-1.5">
                {guide.consignesLocales.map((c, i) => (
                  <li key={i} className="flex items-start justify-between gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    <span>{c}</span>
                    {edition && <button type="button" className="no-print text-amber-700 hover:text-rose-600" onClick={() => actions.supprimerConsigneLocale(guide.id, i)} aria-label="Supprimer"><Trash2 className="h-4 w-4" /></button>}
                  </li>
                ))}
              </ul>
              {edition && (
                <form className="no-print mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (nouvelle.trim()) { actions.ajouterConsigneLocale(guide.id, nouvelle.trim()); setNouvelle(""); toast("Consigne ajoutée"); } }}>
                  <Input value={nouvelle} onChange={(e) => setNouvelle(e.target.value)} placeholder="Ex. : dépôt papier en double exemplaire au secrétariat…" />
                  <Button type="submit" icon={Plus}>Ajouter</Button>
                </form>
              )}
            </Card>
          )}
        </div>

        <div className="space-y-5">
          <Card title="Checklist de la période" icon={ListChecks}>
            {etudiant && <div className="mb-3"><ProgressBar value={faits} max={guide.checklist.length} label={`${faits} / ${guide.checklist.length} étapes`} /></div>}
            <ul className="space-y-2">
              {guide.checklist.map((c) => (
                <li key={c.id}>
                  {etudiant ? (
                    <Checkbox checked={!!etudiant.checklistGuide[c.id]} onChange={() => actions.toggleChecklist(etudiant.id, c.id)} label={c.libelle} />
                  ) : (
                    <span className="flex items-start gap-2 text-sm text-slate-700"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />{c.libelle}</span>
                  )}
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Trames modèles" icon={FileDown}>
            <ul className="space-y-2">
              {guide.trames.map((id) => (
                <li key={id} className="flex items-start justify-between gap-2">
                  <div><p className="text-sm font-medium text-slate-700">{TRAMES[id]?.titre}</p><p className="text-xs text-slate-500">{TRAMES[id]?.description}</p></div>
                  <Button size="sm" variant="secondary" icon={Download} onClick={() => { telechargerTrame(id); toast("Trame téléchargée (.doc)"); }} aria-label="Télécharger" />
                </li>
              ))}
            </ul>
          </Card>

          {edition && guide.diffusions.length > 0 && (
            <Card title="Historique des diffusions" icon={Megaphone}>
              <ul className="space-y-1.5 text-xs text-slate-600">
                {guide.diffusions.map((d, i) => <li key={i}><span className="font-medium">{formatDateHeure(d.date)}</span> — {d.cible} <span className="text-slate-400">({d.auteur})</span></li>)}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </article>
  );
}
