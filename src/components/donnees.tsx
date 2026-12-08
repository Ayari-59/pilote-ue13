"use client";
// Composants de présentation des données : tableau (recherche, tri, pagination, cartes sur mobile),
// indicateurs cliquables, frise d'avancement, en-tête et sections de fiche, historique, squelettes.
// Ils n'ont aucune logique métier : chaque écran leur passe des lignes déjà calculées.
import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Check, Inbox, Search, type LucideIcon } from "lucide-react";
import { cx, EmptyState, StatCard } from "./ui";
import { BANDEAU_ESPACE, useTeintePage } from "@/lib/couleurs";
import { FondAurore } from "./Aurore";

// ---------------------------------------------------------------- Écran étroit
// Un seul rendu à la fois (tableau OU cartes) : pas de doublons invisibles dans la page.
const MQ = "(max-width: 767px)";
export function useEcranEtroit() {
  return useSyncExternalStore(
    (l) => { const m = window.matchMedia(MQ); m.addEventListener("change", l); return () => m.removeEventListener("change", l); },
    () => window.matchMedia(MQ).matches,
    () => false,
  );
}

// ---------------------------------------------------------------- Tableau de données
export interface Colonne<T> {
  id: string;
  titre: string;
  rendu: (ligne: T) => ReactNode;
  /** Valeur de tri ; absente = colonne non triable */
  tri?: (ligne: T) => string | number;
  /** Classes de la cellule (largeur, alignement…) */
  className?: string;
  /** Sur mobile : « titre » (en tête de carte), « detail » (libellé : valeur) ou « masque » */
  mobile?: "titre" | "detail" | "masque";
}

export function TableDonnees<T>({
  lignes, colonnes, cle, recherche, placeholder = "Rechercher…", filtres, actions, onLigne, parPage = 25,
  vide = "Aucun élément", videTexte, triInitial, libelleLigne = "élément",
}: {
  lignes: T[];
  colonnes: Colonne<T>[];
  cle: (l: T) => string;
  /** Texte dans lequel la recherche instantanée cherche ; absent = pas de champ de recherche */
  recherche?: (l: T) => string;
  placeholder?: string;
  /** Filtres affichés à côté de la recherche (ex. FilterChips) */
  filtres?: ReactNode;
  /** Actions de fin de ligne (boutons discrets) */
  actions?: (l: T) => ReactNode;
  onLigne?: (l: T) => void;
  parPage?: number;
  vide?: string;
  videTexte?: ReactNode;
  triInitial?: { id: string; sens: "asc" | "desc" };
  /** Nom de l'élément au singulier, pour le compteur (« 18 étudiants ») */
  libelleLigne?: string;
}) {
  const [q, setQ] = useState("");
  const [tri, setTri] = useState(triInitial ?? null);
  const [page, setPage] = useState(0);
  const etroit = useEcranEtroit();

  const filtrees = useMemo(() => {
    const t = q.trim().toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
    let r = !t || !recherche ? lignes : lignes.filter((l) => recherche(l).toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").includes(t));
    const col = tri && colonnes.find((c) => c.id === tri.id);
    if (col?.tri) {
      const f = col.tri;
      r = [...r].sort((a, b) => {
        const x = f(a), y = f(b);
        const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "fr", { numeric: true });
        return tri!.sens === "asc" ? c : -c;
      });
    }
    return r;
  }, [lignes, q, tri, colonnes, recherche]);

  const nbPages = Math.max(1, Math.ceil(filtrees.length / parPage));
  const p = Math.min(page, nbPages - 1);
  const visibles = filtrees.slice(p * parPage, (p + 1) * parPage);
  const trier = (id: string) => setTri((t) => (t?.id === id ? (t.sens === "asc" ? { id, sens: "desc" } : null) : { id, sens: "asc" }));
  const pluriel = (n: number) => `${n} ${libelleLigne}${n > 1 && !/[sx]$/.test(libelleLigne) ? "s" : ""}`;
  const titres = colonnes.filter((c) => c.mobile === "titre");
  const details = colonnes.filter((c) => (c.mobile ?? "detail") === "detail");

  return (
    <div>
      {(recherche || filtres) && (
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">{filtres}</div>
          {recherche && (
            <div className="relative lg:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder={placeholder} aria-label={placeholder}
                className="block h-10 w-full rounded-lg border-0 bg-white pl-9 pr-3 text-sm text-slate-900 shadow-[0_1px_2px_rgba(15,34,64,0.04)] ring-1 ring-inset ring-slate-300/90 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-indigo-500 sm:h-9" />
            </div>
          )}
        </div>
      )}

      {filtrees.length === 0 ? (
        <div className="p-4 sm:p-5"><EmptyState icon={Inbox} title={q ? `Aucun résultat pour « ${q} »` : vide}>{q ? "Vérifiez l'orthographe ou retirez un filtre." : videTexte}</EmptyState></div>
      ) : (
        <>
          {/* Bureau : tableau */}
          {!etroit && <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr>
                  {colonnes.map((c) => (
                    <th key={c.id} scope="col" className={cx("whitespace-nowrap px-3 py-2.5 text-left first:pl-5 last:pr-5", c.className)} aria-sort={tri?.id === c.id ? (tri.sens === "asc" ? "ascending" : "descending") : undefined}>
                      {c.tri ? (
                        <button type="button" onClick={() => trier(c.id)} className="group inline-flex min-h-6 items-center gap-1 uppercase hover:text-slate-800">
                          {c.titre}
                          {tri?.id === c.id ? (tri.sens === "asc" ? <ArrowUp className="h-3 w-3 text-slate-700" /> : <ArrowDown className="h-3 w-3 text-slate-700" />)
                            : <ArrowUpDown className="h-3 w-3 opacity-0 transition group-hover:opacity-60" />}
                        </button>
                      ) : c.titre}
                    </th>
                  ))}
                  {actions && <th scope="col" className="px-3 py-2.5 pr-5"><span className="sr-only">Actions</span></th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibles.map((l) => (
                  <tr key={cle(l)} onClick={onLigne ? () => onLigne(l) : undefined} className={cx("group/ligne align-middle", onLigne && "cursor-pointer hover:bg-slate-50/80")}>
                    {colonnes.map((c) => <td key={c.id} className={cx("px-3 py-3 first:pl-5 last:pr-5", c.className)}>{c.rendu(l)}</td>)}
                    {actions && <td className="whitespace-nowrap px-3 py-3 pr-5 text-right" onClick={(e) => e.stopPropagation()}>{actions(l)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>}

          {/* Mobile : cartes */}
          {etroit && <ul className="divide-y divide-slate-100">
            {visibles.map((l) => (
              <li key={cle(l)}>
                {/* Carte entière cliquable via un bouton étiré sur le titre ; les actions restent des boutons distincts (pas d'éléments interactifs imbriqués) */}
                <div className={cx("relative px-4 py-3.5", onLigne && "active:bg-slate-50")}>
                  {titres.length > 0 && (onLigne
                    ? <button type="button" onClick={() => onLigne(l)} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-left font-medium text-slate-900 after:absolute after:inset-0 after:content-['']">{titres.map((c) => <span key={c.id}>{c.rendu(l)}</span>)}</button>
                    : <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium text-slate-900">{titres.map((c) => <span key={c.id}>{c.rendu(l)}</span>)}</div>)}
                  {details.length > 0 && (
                    <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                      {details.map((c) => (
                        <div key={c.id} className="min-w-0">
                          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{c.titre}</dt>
                          <dd className="mt-0.5 text-slate-700">{c.rendu(l)}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {actions && <div className="relative z-10 mt-3 flex flex-wrap gap-2">{actions(l)}</div>}
                </div>
              </li>
            ))}
          </ul>}
        </>
      )}

      {filtrees.length > 0 && (
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-2.5 text-xs text-slate-500 sm:px-5">
          <span className="tabular">{filtrees.length > parPage ? `${p * parPage + 1}–${Math.min((p + 1) * parPage, filtrees.length)} sur ${filtrees.length}` : pluriel(filtrees.length)}</span>
          {nbPages > 1 && (
            <div className="flex items-center gap-1">
              <button type="button" disabled={p === 0} onClick={() => setPage(p - 1)} aria-label="Page précédente" className="flex h-9 w-9 items-center justify-center rounded-md ring-1 ring-inset ring-slate-200 hover:bg-slate-50 disabled:opacity-40 sm:h-8 sm:w-8"><ChevronLeft className="h-4 w-4" /></button>
              <span className="tabular px-2">Page {p + 1} / {nbPages}</span>
              <button type="button" disabled={p >= nbPages - 1} onClick={() => setPage(p + 1)} aria-label="Page suivante" className="flex h-9 w-9 items-center justify-center rounded-md ring-1 ring-inset ring-slate-200 hover:bg-slate-50 disabled:opacity-40 sm:h-8 sm:w-8"><ChevronRight className="h-4 w-4" /></button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Indicateur cliquable
export function Indicateur({ href, ...p }: Parameters<typeof StatCard>[0] & { href?: string }) {
  if (!href) return <StatCard {...p} />;
  return (
    <Link href={href} className="group block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 [&>div]:h-full [&>div]:transition-colors hover:[&>div]:border-slate-300">
      <StatCard {...p} />
    </Link>
  );
}

// ---------------------------------------------------------------- Frise d'avancement
export interface Etape { libelle: string; fait: boolean; actif?: boolean; detail?: string }

/** Frise horizontale compacte (ex. circuit de signature d'une convention) */
export function FriseEtapes({ etapes, compacte = false }: { etapes: Etape[]; compacte?: boolean }) {
  const faites = etapes.filter((e) => e.fait).length;
  if (compacte) {
    return (
      <div className="flex items-center gap-2" title={etapes.map((e, i) => `${i + 1}. ${e.libelle} : ${e.fait ? "fait" : e.actif ? "en cours" : "à venir"}`).join("\n")}>
        <div className="flex items-center">
          {etapes.map((e, i) => (
            <div key={e.libelle} className="flex items-center">
              {i > 0 && <span className={cx("h-px w-3", etapes[i - 1].fait ? "bg-emerald-400" : "bg-slate-200")} />}
              <span className={cx("flex h-4 w-4 items-center justify-center rounded-full", e.fait ? "bg-emerald-500 text-white" : e.actif ? "bg-white ring-2 ring-amber-400" : "bg-white ring-1 ring-slate-300")}>
                {e.fait && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                {!e.fait && e.actif && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />}
              </span>
            </div>
          ))}
        </div>
        <span className="tabular text-xs text-slate-500">{faites}/{etapes.length}</span>
      </div>
    );
  }
  return (
    <ol className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-0">
      {etapes.map((e, i) => (
        <li key={e.libelle} className="relative flex flex-1 gap-3 sm:flex-col sm:items-center sm:gap-2 sm:text-center">
          {i > 0 && <span aria-hidden className={cx("absolute hidden h-0.5 sm:left-[calc(-50%+14px)] sm:right-[calc(50%+14px)] sm:top-[13px] sm:block", etapes[i - 1].fait ? "bg-emerald-400" : "bg-slate-200")} />}
          <span className={cx("relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold", e.fait ? "bg-emerald-500 text-white" : e.actif ? "bg-white text-amber-700 ring-2 ring-amber-400" : "bg-white text-slate-500 ring-1 ring-slate-300")}>
            {e.fait ? <Check className="h-4 w-4" strokeWidth={3} /> : i + 1}
          </span>
          <div className="min-w-0">
            <p className={cx("text-sm font-medium", e.fait ? "text-slate-900" : e.actif ? "text-amber-800" : "text-slate-500")}>{e.libelle}</p>
            {e.detail && <p className="mt-0.5 text-xs text-slate-500">{e.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

// ---------------------------------------------------------------- Fiches
/** En-tête commun des fiches (étudiant, entreprise, convention) */
export function EnTeteFiche({ initiales, icone: Icone, titre, sousTitre, badges, actions }: { initiales?: string; icone?: LucideIcon; titre: ReactNode; sousTitre?: ReactNode; badges?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 items-start gap-3.5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-nuit-900 text-sm font-bold text-white">
          {Icone ? <Icone className="h-5 w-5 text-jalon-300" /> : initiales}
        </span>
        <div className="min-w-0">
          <h2 className="text-xl font-bold tracking-[-0.015em] text-slate-900">{titre}</h2>
          {sousTitre && <div className="mt-0.5 text-sm text-slate-500">{sousTitre}</div>}
          {badges && <div className="mt-2 flex flex-wrap gap-1.5">{badges}</div>}
        </div>
      </div>
      {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Section de fiche : titre discret, contenu, séparateur */
export function SectionFiche({ titre, icone: Icone, action, children, className }: { titre: string; icone?: LucideIcon; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx("break-inside-avoid", className)}>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-surtitre font-semibold uppercase text-slate-500">{Icone && <Icone className="h-3.5 w-3.5" />}{titre}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Ligne « libellé : valeur » des fiches */
export function Info({ libelle, children }: { libelle: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 text-sm">
      <dt className="text-slate-500">{libelle}</dt>
      <dd className="text-right font-medium text-slate-800">{children}</dd>
    </div>
  );
}

export interface EvenementHistorique { date: string; texte: ReactNode; ton?: "neutre" | "succes" | "alerte" }
/** Historique daté (le plus récent en premier) */
export function Historique({ evenements, max = 8 }: { evenements: EvenementHistorique[]; max?: number }) {
  const [tout, setTout] = useState(false);
  const tries = [...evenements].sort((a, b) => b.date.localeCompare(a.date));
  if (!tries.length) return <p className="text-sm text-slate-500">Aucun événement enregistré pour l&apos;instant.</p>;
  const vus = tout ? tries : tries.slice(0, max);
  return (
    <div>
      <ol className="relative space-y-3 border-l border-slate-200 pl-4">
        {vus.map((e, i) => (
          <li key={i} className="relative">
            <span className={cx("absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full ring-2 ring-white", e.ton === "succes" ? "bg-emerald-500" : e.ton === "alerte" ? "bg-amber-500" : "bg-slate-300")} />
            <p className="text-xs text-slate-500 tabular">{new Date(e.date.length === 10 ? e.date + "T12:00:00" : e.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })}</p>
            <p className="text-sm text-slate-700">{e.texte}</p>
          </li>
        ))}
      </ol>
      {tries.length > max && (
        <button type="button" onClick={() => setTout((v) => !v)} className="mt-3 text-xs font-medium text-indigo-600 hover:underline">
          {tout ? "Afficher moins" : `Afficher les ${tries.length - max} événements plus anciens`}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Chargement
export function Squelette({ className }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-md bg-slate-200/70", className)} />;
}

/** Page en cours de chargement : reprend la structure d'un écran type */
export function PageSquelette() {
  return (
    <div aria-busy="true" aria-label="Chargement">
      <div className="mb-8 border-b border-slate-200/80 pb-6">
        <Squelette className="h-7 w-72" />
        <Squelette className="mt-3 h-4 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="rounded-2xl border border-slate-200/70 bg-white p-5"><Squelette className="h-3 w-24" /><Squelette className="mt-4 h-8 w-16" /><Squelette className="mt-4 h-3 w-32" /></div>)}
      </div>
      <div className="mt-6 rounded-2xl border border-slate-200/70 bg-white p-5">
        {[0, 1, 2, 3, 4].map((i) => <Squelette key={i} className="mb-3 h-4 w-full last:mb-0" />)}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Bandeau d'accueil
/** En-tête de page « vitrine » sur fond marine : titre, phrase de situation, actions et chiffres clés.
 *  Le tracé du S du logo sert de filigrane. Réservé aux pages d'accueil des espaces. */
export function Bandeau({ surtitre, titre, children, actions, chiffres, frise }: {
  surtitre?: string; titre: string; children?: ReactNode; actions?: ReactNode;
  chiffres?: { libelle: string; valeur: ReactNode; detail?: string }[];
  /** Frise du parcours (direction « Aurore ») : une étape par jalon, part = avancement de 0 à 1 */
  frise?: { libelle: string; valeur: ReactNode; detail?: string; part: number; href?: string }[];
}) {
  const espace = useTeintePage().espace;
  const b = BANDEAU_ESPACE[espace] ?? BANDEAU_ESPACE.admin;
  return (
    <section className={cx("relative mb-6 overflow-hidden rounded-3xl px-5 py-6 text-white shadow-[0_30px_60px_-34px_rgba(15,34,64,0.85)] sm:mb-8 sm:px-8 sm:py-8", b.fond)}>
      <FondAurore espace={espace} intensite={0.75} interne />
      <svg aria-hidden viewBox="0 0 48 48" className={cx("pointer-events-none absolute -bottom-28 right-6 hidden h-80 w-80 opacity-[0.08]", !frise?.length && "md:block")}>
        <path d="M30.5 15.5c-1.5-2-4-3.2-7-3.2-4.3 0-7.3 2.3-7.3 5.6 0 3.4 2.9 4.7 7 5.7 4.2 1 7.1 2.3 7.1 5.9 0 3.5-3.2 5.9-7.6 5.9-3.4 0-6.2-1.3-7.8-3.5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        <path d="M31.8 36.2l3 3 5.4-6" fill="none" stroke="#3FD1BB" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-2xl">
          {surtitre && <p className={cx("mb-1.5 text-surtitre font-semibold uppercase", b.surtitre)}>{surtitre}</p>}
          <h1 className="font-display text-[1.6rem] font-extrabold leading-tight tracking-[-0.02em] sm:text-[2rem]">{titre}</h1>
          {children && <div className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-[15px]">{children}</div>}
        </div>
        {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
      </div>
      {chiffres && chiffres.length > 0 && (
        <dl className={cx("relative mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-white/10 ring-1 ring-white/10", chiffres.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-4")}>
          {chiffres.map((c) => (
            <div key={c.libelle} className="bg-black/20 px-4 py-3 backdrop-blur">
              <dt className="text-xs text-slate-300">{c.libelle}</dt>
              <dd className="font-display mt-0.5 text-xl font-bold tracking-[-0.01em] text-white">{c.valeur}{c.detail && <span className="ml-1.5 text-xs font-medium text-jalon-200">{c.detail}</span>}</dd>
            </div>
          ))}
        </dl>
      )}
      {frise && frise.length > 0 && <FriseBandeau etapes={frise} />}
    </section>
  );
}

const COULEURS_FRISE = ["#8fb0d8", "#3FD1BB", "#3FD1BB", "#b3a8e6", "#f5b35c", "#8fd9ff"];
/** Frise des jalons de la promotion, sous le titre du bandeau : chaque étape se remplit à l'arrivée */
function FriseBandeau({ etapes }: { etapes: NonNullable<Parameters<typeof Bandeau>[0]["frise"]> }) {
  return (
    <ol aria-label="Avancement de la promotion" className="relative mt-7 hidden gap-x-4 gap-y-5 sm:grid sm:grid-cols-3 lg:flex lg:gap-1.5">
      {etapes.map((e, i) => {
        const c = COULEURS_FRISE[i % COULEURS_FRISE.length];
        const pct = Math.round(Math.max(0, Math.min(1, e.part)) * 100);
        const contenu = (
          <>
            <span aria-hidden className="flex items-center">
              <span className="aurore-pulse h-3.5 w-3.5 shrink-0 rounded-full border-[3px] border-nuit-900" style={{ background: c, animationDelay: `${i * 0.5}s` }} />
              <span className="mx-1.5 h-[3px] flex-1 overflow-hidden rounded bg-white/15"><span className="aurore-jauge block h-full rounded" style={{ width: `${pct}%`, background: c, animationDelay: `${0.3 + i * 0.15}s` }} /></span>
            </span>
            <span className="mt-2.5 block font-display text-2xl font-extrabold leading-none tracking-[-0.01em] text-white">{e.valeur}</span>
            <span className="mt-1.5 block text-[13px] font-semibold text-slate-100">{e.libelle}</span>
            {e.detail && <span className="block text-xs text-slate-300">{e.detail}<span className="sr-only"> ({pct} %)</span></span>}
          </>
        );
        return (
          <li key={e.libelle} className="min-w-0 lg:flex-1">
            {e.href ? <Link href={e.href} className="block rounded-lg outline-offset-4 hover:opacity-90">{contenu}</Link> : contenu}
          </li>
        );
      })}
    </ol>
  );
}
