"use client";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { CircleHelp, X, Search, Lightbulb, ListOrdered, AppWindow, MessageCircleQuestion, Target, ArrowLeft } from "lucide-react";
import { AIDES, AIDE_GENERALE, type Aide } from "@/lib/aide";
import { cx } from "./ui";

const CLE_VUES = "ue13-aide-vue";
const lireVues = (): string[] => { try { return JSON.parse(localStorage.getItem(CLE_VUES) ?? "[]"); } catch { return []; } };
const noter = (chemin: string) => { try { const v = lireVues(); if (!v.includes(chemin)) localStorage.setItem(CLE_VUES, JSON.stringify([...v, chemin])); } catch { /* stockage indisponible */ } };
const norm = (x: string) => x.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const texteAide = (a: Aide) => norm([a.titre, a.pour, a.objectif, ...a.etapes, ...(a.fenetres ?? []).flatMap((f) => [f.nom, f.texte]), ...(a.astuces ?? []), ...(a.faq ?? []).flatMap((f) => [f.q, f.r])].join(" "));

function Section({ icon: Icon, titre, children }: { icon: typeof Target; titre: string; children: React.ReactNode }) {
  return (
    <section className="mt-5">
      <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500"><Icon className="h-3.5 w-3.5" />{titre}</h3>
      {children}
    </section>
  );
}
const Question = ({ q, r }: { q: string; r: string }) => (
  <details className="group rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-slate-200/70">
    <summary className="cursor-pointer list-none text-sm font-medium text-slate-800 marker:hidden">
      <span className="mr-1 inline-block text-indigo-500 transition group-open:rotate-90">›</span>{q}
    </summary>
    <p className="mt-1.5 pl-3 text-sm leading-relaxed text-slate-600">{r}</p>
  </details>
);

function ContenuAide({ a }: { a: Aide }) {
  return (
    <>
      <Section icon={Target} titre="À quoi sert cet écran"><p className="text-sm leading-relaxed text-slate-700">{a.objectif}</p></Section>
      <Section icon={ListOrdered} titre="Pas à pas">
        <ol className="space-y-2">
          {a.etapes.map((e, i) => (
            <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-slate-700">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-bold text-indigo-700">{i + 1}</span>
              <span>{e.replace(/^\d+\.\s*/, "")}</span>
            </li>
          ))}
        </ol>
      </Section>
      {a.fenetres?.length ? (
        <Section icon={AppWindow} titre="Les fenêtres de cet écran">
          <div className="space-y-2">{a.fenetres.map((f) => <Question key={f.nom} q={f.nom} r={f.texte} />)}</div>
        </Section>
      ) : null}
      {a.astuces?.length ? (
        <Section icon={Lightbulb} titre="Astuces">
          <ul className="space-y-1.5">{a.astuces.map((t, i) => <li key={i} className="rounded-lg bg-amber-50 px-3 py-2 text-sm leading-relaxed text-amber-900 ring-1 ring-amber-200/70">{t}</li>)}</ul>
        </Section>
      ) : null}
      {a.faq?.length ? (
        <Section icon={MessageCircleQuestion} titre="Questions fréquentes">
          <div className="space-y-2">{a.faq.map((f) => <Question key={f.q} {...f} />)}</div>
        </Section>
      ) : null}
    </>
  );
}

/** Bouton « Aide » permanent + panneau latéral adapté à l'écran affiché (raccourci : touche ? ou F1). */
export function AideContextuelle({ chemin }: { chemin: string }) {
  const [ouvert, setOuvert] = useState(false);
  const [recherche, setRecherche] = useState("");
  const [autre, setAutre] = useState<string | null>(null); // aide d'un autre écran consultée depuis la recherche
  const [nouveau, setNouveau] = useState(false);
  const aideEcran = AIDES[chemin];

  useEffect(() => { setNouveau(!!aideEcran && !lireVues().includes(chemin)); setAutre(null); }, [chemin, aideEcran]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const saisie = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if (e.key === "F1" || (e.key === "?" && !saisie)) { e.preventDefault(); setOuvert((o) => !o); }
      else if (e.key === "Escape" && ouvert) { e.stopPropagation(); setOuvert(false); }
    };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  }, [ouvert]);
  useEffect(() => { if (ouvert && aideEcran) { noter(chemin); setNouveau(false); } }, [ouvert, chemin, aideEcran]);

  const resultats = useMemo(() => {
    const q = norm(recherche.trim());
    if (q.length < 2) return null;
    const mots = q.split(/\s+/);
    const ecrans = Object.entries(AIDES).filter(([, a]) => { const t = texteAide(a); return mots.every((m) => t.includes(m)); });
    const generales = AIDE_GENERALE.filter((f) => mots.every((m) => norm(f.q + " " + f.r).includes(m)));
    return { ecrans, generales };
  }, [recherche]);

  const affichee = autre ? AIDES[autre] : aideEcran;

  return (
    <>
      {/* Bouton intégré à la barre du haut (il ne recouvre plus le contenu des pages) */}
      <button type="button" onClick={() => setOuvert(true)} aria-label="Aide sur cet écran" title="Aide sur cet écran (touche ?)" aria-haspopup="dialog"
        className="no-print relative inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-slate-600 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-50 hover:text-slate-900 sm:px-2.5">
        <CircleHelp className="h-[18px] w-[18px] text-jalon-600" /><span className="hidden sm:inline">Aide</span>
        {nouveau && <span className="absolute -right-1 -top-1 flex h-2.5 w-2.5" title="Nouvelle aide pour cet écran"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75 motion-reduce:animate-none" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white" /></span>}
      </button>

      {ouvert && typeof document !== "undefined" && createPortal(
        <div className="no-print fixed inset-0 z-[70] flex justify-end bg-slate-900/30 backdrop-blur-[1px]" onMouseDown={(e) => e.target === e.currentTarget && setOuvert(false)}>
          <aside role="dialog" aria-modal="true" aria-label="Aide" className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <header className="border-b border-slate-100 bg-gradient-to-br from-indigo-50 to-white px-5 pb-4 pt-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-indigo-600"><CircleHelp className="h-3.5 w-3.5" /> Aide</p>
                  <h2 className="mt-1 text-lg font-bold text-slate-900">{affichee ? affichee.titre : "Aide générale"}</h2>
                  {affichee && <p className="text-xs text-slate-500">Pour : {affichee.pour}</p>}
                </div>
                <button type="button" onClick={() => setOuvert(false)} aria-label="Fermer l'aide" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
              </div>
              <label className="relative mt-3 block">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Rechercher dans l'aide (ex. convention, import…)" aria-label="Rechercher dans l'aide"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-100" />
              </label>
            </header>

            <div className="flex-1 overflow-y-auto px-5 pb-8">
              {resultats ? (
                <div className="pt-4">
                  <p className="text-xs text-slate-500">{resultats.ecrans.length + resultats.generales.length} résultat(s)</p>
                  <ul className="mt-2 space-y-2">
                    {resultats.ecrans.map(([c, a]) => (
                      <li key={c}>
                        <button type="button" onClick={() => { setAutre(c === chemin ? null : c); setRecherche(""); }}
                          className="w-full rounded-xl px-3 py-2.5 text-left ring-1 ring-slate-200 hover:bg-indigo-50 hover:ring-indigo-200">
                          <span className="block text-sm font-semibold text-slate-900">{a.titre}{c === chemin && <span className="ml-1.5 text-xs font-normal text-indigo-600">(cet écran)</span>}</span>
                          <span className="block text-xs text-slate-500">{a.pour} · {a.objectif.slice(0, 90)}…</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {resultats.generales.length > 0 && <div className="mt-3 space-y-2">{resultats.generales.map((f) => <Question key={f.q} {...f} />)}</div>}
                </div>
              ) : (
                <>
                  {autre && <button type="button" onClick={() => setAutre(null)} className="mt-4 flex items-center gap-1 text-sm text-indigo-600 hover:underline"><ArrowLeft className="h-4 w-4" /> Revenir à l&apos;aide de cet écran</button>}
                  {affichee ? <ContenuAide a={affichee} /> : <p className="mt-5 text-sm text-slate-600">Utilisez le menu à gauche pour choisir un espace. Les réponses ci-dessous s&apos;appliquent partout.</p>}
                  <Section icon={MessageCircleQuestion} titre="Questions générales">
                    <div className="space-y-2">{AIDE_GENERALE.map((f) => <Question key={f.q} {...f} />)}</div>
                  </Section>
                  <p className={cx("mt-6 text-xs text-slate-500")}>Raccourci : touche « ? » ou F1 pour ouvrir ou fermer l&apos;aide. Échap pour la fermer.</p>
                </>
              )}
            </div>
          </aside>
        </div>,
        document.body,
      )}
    </>
  );
}
