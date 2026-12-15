"use client";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { X, Search, CheckCircle2, AlertTriangle, Info, FlaskConical, type LucideIcon } from "lucide-react";
import { TEINTES, teinteIcone, useTeintePage, type Teinte } from "@/lib/couleurs";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

// ---------------------------------------------------------------- Badges
export type Tone = "slate" | "indigo" | "emerald" | "amber" | "rose" | "sky" | "violet";
const toneCls: Record<Tone, string> = {
  slate: "bg-slate-50 text-slate-600 ring-slate-200",
  indigo: "bg-indigo-50/70 text-indigo-700 ring-indigo-200/80",
  emerald: "bg-emerald-50/70 text-emerald-700 ring-emerald-200/80",
  amber: "bg-amber-50/80 text-amber-800 ring-amber-200/90",
  rose: "bg-rose-50/70 text-rose-700 ring-rose-200/80",
  sky: "bg-sky-50/70 text-sky-700 ring-sky-200/80",
  violet: "bg-violet-50/70 text-violet-700 ring-violet-200/80",
};

export function Badge({ tone = "slate", children, icon: Icon, className }: { tone?: Tone; children: ReactNode; icon?: LucideIcon; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium leading-4 ring-1 ring-inset", toneCls[tone], className)}>
      {Icon && <Icon className="h-3 w-3" />}
      {children}
    </span>
  );
}

const statutTone: Record<string, Tone> = {
  "Non déposé": "slate", "Déposé": "sky", "À revoir": "amber", "Validé": "emerald",
  "Manquante": "rose", "Signée tuteur": "amber", "Validée équipe": "emerald",
  "Envoyée": "slate", "Relancée": "sky", "Entretien": "indigo", "Refusée": "rose", "Acceptée": "emerald",
  "Proposée": "sky", "Validée": "emerald", "Recevable": "emerald", "Retenue": "indigo",
  "Inscrit cursus complet": "slate", "Dispensé BTS CG": "violet", "Admis parallèle - Rattrapage P1/P2": "amber",
};
/** Libellés affichés quand le statut stocké ne parle pas de lui-même */
/** Statuts d'inscription : libellés affichés (la valeur enregistrée ne change pas) */
export const LIBELLE_INSCRIPTION: Record<string, string> = {
  "Inscrit cursus complet": "Cursus complet", "Dispensé BTS CG": "Dispensé (BTS CG)", "Admis parallèle - Rattrapage P1/P2": "Admission parallèle (Parties 1 et 2 à rattraper)",
};
const statutLibelle: Record<string, string> = { "Signée tuteur": "Fin confirmée, à vérifier", "Validée équipe": "Vérifiée", "Validée": "Recevable", ...LIBELLE_INSCRIPTION };
export function StatutBadge({ statut }: { statut: string }) {
  return <Badge tone={statutTone[statut] ?? "slate"}>{statutLibelle[statut] ?? statut}</Badge>;
}

export function Hypothese({ texte = "Hypothèse à vérifier dans le texte officiel" }: { texte?: string }) {
  return <Badge tone="amber" icon={FlaskConical} className="no-print">{texte}</Badge>;
}

// ---------------------------------------------------------------- Buttons
type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "success" | "warning" | "valider" | "revoir";
const btnCls: Record<BtnVariant, string> = {
  primary: "bg-indigo-600 text-white shadow-bouton hover:bg-indigo-700 active:bg-indigo-800",
  secondary: "bg-white text-slate-700 ring-1 ring-inset ring-slate-300/80 shadow-[0_1px_2px_rgba(15,34,64,0.05)] hover:bg-slate-50 hover:text-slate-900",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  danger: "bg-rose-600 text-white shadow-bouton hover:bg-rose-700",
  success: "bg-emerald-600 text-white shadow-bouton hover:bg-emerald-700",
  warning: "bg-amber-500 text-white shadow-bouton hover:bg-amber-600",
  // Décisions répétées sur chaque ligne (valider / renvoyer) : contour coloré, pas d'aplat, pour limiter le bruit visuel
  valider: "bg-white text-emerald-700 ring-1 ring-inset ring-emerald-200 shadow-[0_1px_2px_rgba(15,34,64,0.05)] hover:bg-emerald-50 hover:ring-emerald-300",
  revoir: "bg-white text-amber-700 ring-1 ring-inset ring-amber-200 shadow-[0_1px_2px_rgba(15,34,64,0.05)] hover:bg-amber-50 hover:ring-amber-300",
};
export function Button({ variant = "primary", size = "md", icon: Icon, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "sm" | "md"; icon?: LucideIcon }) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        "inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2",
        size === "sm" ? "h-8 px-2.5 text-xs sm:h-7" : "h-10 px-3.5 text-sm sm:h-9",
        btnCls[variant],
        // Indisponible : gris neutre net (et non une couleur délavée qui semble cliquable)
        variant === "ghost" ? "disabled:opacity-40" : "disabled:!bg-slate-100 disabled:!text-slate-500 disabled:!shadow-none disabled:!ring-1 disabled:!ring-inset disabled:!ring-slate-200",
        className,
      )}
    >
      {Icon && <Icon className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />}
      {children}
    </button>
  );
}

// ---------------------------------------------------------------- Layout blocks
export function PageHeader({ title, subtitle, icon: Icon, actions, eyebrow, teinte }: { title: string; subtitle?: string; icon?: LucideIcon; actions?: ReactNode; eyebrow?: string; teinte?: Teinte }) {
  const page = useTeintePage().module;
  const t = TEINTES[teinte ?? page];
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-slate-200/80 pb-5 sm:mb-8 sm:flex-row sm:items-end sm:justify-between sm:pb-6">
      <div className="flex min-w-0 items-start gap-4">
        {Icon && <div className={cx("hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-carte sm:flex", t.plein)}><Icon className="h-5 w-5" strokeWidth={1.9} /></div>}
        <div className="min-w-0">
          {eyebrow && <p className={cx("mb-1 text-surtitre font-semibold uppercase", t.texte)}>{eyebrow}</p>}
          <h1 className="text-titre-page-mobile font-bold text-slate-900 sm:text-titre-page">{title}</h1>
          {subtitle && <p className="mt-1.5 line-clamp-3 max-w-3xl text-sm leading-relaxed text-slate-500 sm:line-clamp-none">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="no-print flex flex-wrap gap-2 sm:shrink-0 sm:flex-nowrap sm:justify-end">{actions}</div>}
    </div>
  );
}

export function Card({ title, icon: Icon, actions, children, className, padded = true, subtitle, id, teinte }: { title?: ReactNode; subtitle?: string; icon?: LucideIcon; actions?: ReactNode; children: ReactNode; className?: string; padded?: boolean; id?: string; teinte?: Teinte }) {
  // Pastille de l'icône : teinte imposée, sinon celle de l'objet (icône), sinon celle du module de la page
  const page = useTeintePage().module;
  const t = TEINTES[teinte ?? teinteIcone(Icon) ?? page];
  return (
    <section id={id} className={cx("rounded-2xl border border-slate-200/70 bg-white shadow-carte print:shadow-none", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-slate-100 px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            {Icon && <span className={cx("flex h-7 w-7 shrink-0 items-center justify-center rounded-md", t.plein)}><Icon className="h-[15px] w-[15px]" strokeWidth={2.1} /></span>}
            <div className="min-w-0">
              <h2 className="text-[0.95rem] font-bold tracking-[-0.005em] text-slate-900">{title}</h2>
              {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={padded ? "p-4 sm:p-5" : ""}>{children}</div>
    </section>
  );
}

/** Indicateur chiffré. `tone` colore la carte (teinte du module ou de l'état) ; `etat` colore le point
 *  devant l'explication quand il diffère (ex. carte « Conventions » vert d'eau, point ambre « en attente »). */
type TonStat = "indigo" | "emerald" | "amber" | "rose" | "slate" | "sky" | "violet" | "jalon" | "orange" | "prune";
const TEINTE_STAT: Record<TonStat, Teinte> = { indigo: "bleu", emerald: "emeraude", amber: "ambre", rose: "rose", slate: "ardoise", sky: "ciel", violet: "violet", jalon: "jalon", orange: "orange", prune: "prune" };
export function StatCard({ label, value, hint, icon: Icon, tone, etat }: { label: string; value: ReactNode; hint?: ReactNode; icon: LucideIcon; tone?: TonStat; etat?: TonStat }) {
  const page = useTeintePage().module;
  const t = TEINTES[tone ? TEINTE_STAT[tone] : teinteIcone(Icon) ?? page];
  const point = TEINTES[etat ? TEINTE_STAT[etat] : tone ? TEINTE_STAT[tone] : teinteIcone(Icon) ?? page].point;
  return (
    <div className={cx("flex flex-col rounded-2xl border p-4 shadow-carte sm:p-5", t.carte)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium leading-snug text-slate-700 sm:text-[13px]">{label}</p>
        <span className={cx("hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-bouton sm:flex", t.plein)}><Icon className="h-[18px] w-[18px]" strokeWidth={2} /></span>
      </div>
      <p className="font-display mt-2 text-[1.75rem] font-bold leading-none tracking-[-0.02em] text-slate-900 sm:mt-3 sm:text-[2rem]">{value}</p>
      {hint && <div className="mt-auto flex items-start gap-1.5 pt-3 text-xs leading-snug text-slate-600"><span className={cx("mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full", point)} /><div className="min-w-0">{hint}</div></div>}
    </div>
  );
}

export function ProgressBar({ value, max, tone, label, size = "md" }: { value: number; max: number; tone?: "indigo" | "emerald" | "amber" | "rose"; label?: string; size?: "sm" | "md" }) {
  const pct = Math.max(0, Math.min(100, max ? (value / max) * 100 : 0));
  // Couleur neutre par défaut ; vert seulement quand l'étape est franchie par tous (pas d'ambre sans légende)
  const t = tone ?? (pct >= 100 ? "emerald" : "indigo");
  const bar = { indigo: "bg-indigo-600", emerald: "bg-emerald-500", amber: "bg-amber-400", rose: "bg-rose-500" }[t];
  return (
    <div>
      {label && <div className="mb-1.5 flex justify-between gap-3 text-xs text-slate-600"><span>{label}</span><span className="tabular shrink-0 whitespace-nowrap font-semibold text-slate-800">{Math.round(pct)} %</span></div>}
      <div className={cx("w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-inset ring-slate-200/60", size === "sm" ? "h-1.5" : "h-2")}>
        <div className={cx("h-full rounded-full transition-all", bar)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon = Info, title, children }: { icon?: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/90 bg-slate-50/50 px-6 py-10 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-500 shadow-carte ring-1 ring-slate-200"><Icon className="h-5 w-5" strokeWidth={1.75} /></span>
      <p className="mt-3 text-sm font-semibold text-slate-800">{title}</p>
      {children && <div className="mt-1 max-w-sm text-sm leading-relaxed text-slate-500">{children}</div>}
    </div>
  );
}

export function Callout({ tone = "indigo", icon: Icon = Info, title, children }: { tone?: "indigo" | "amber" | "rose" | "emerald"; icon?: LucideIcon; title?: string; children: ReactNode }) {
  const c = { indigo: "border-indigo-200/80 border-l-indigo-500 bg-indigo-50/60 text-indigo-950", amber: "border-amber-200/80 border-l-amber-500 bg-amber-50/70 text-amber-950", rose: "border-rose-200/80 border-l-rose-500 bg-rose-50/60 text-rose-950", emerald: "border-emerald-200/80 border-l-emerald-500 bg-emerald-50/60 text-emerald-950" }[tone];
  return (
    <div className={cx("flex gap-3 rounded-lg border border-l-[3px] px-3.5 py-3 text-sm leading-relaxed", c)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{title && <p className="font-semibold">{title}</p>}<div className={title ? "mt-0.5" : ""}>{children}</div></div>
    </div>
  );
}

// ---------------------------------------------------------------- Forms
export function Field({ label, children, hint, error }: { label: string; children: ReactNode; hint?: ReactNode; error?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-slate-700">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-rose-600">{error}</span>}
    </label>
  );
}
const inputBase = "block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 shadow-[0_1px_2px_rgba(15,34,64,0.04)] ring-1 ring-inset ring-slate-300/90 transition placeholder:text-slate-400 hover:ring-slate-400/80 focus:ring-2 focus:ring-inset focus:ring-indigo-500 disabled:bg-slate-50 disabled:text-slate-500";
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(inputBase, p.className)} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(inputBase, "pr-8", p.className)} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={3} {...p} className={cx(inputBase, p.className)} />;

export function SearchInput({ value, onChange, placeholder = "Rechercher…" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cx(inputBase, "pl-8 sm:w-64")} />
    </div>
  );
}

export function Checkbox({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; disabled?: boolean }) {
  return (
    <label className={cx("flex cursor-pointer items-start gap-2 text-sm text-slate-700", disabled && "cursor-not-allowed opacity-60")}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
      <span>{label}</span>
    </label>
  );
}

export function FilterChips<T extends string>({ options, value, onChange }: { options: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={cx("inline-flex h-7 items-center rounded-md px-2.5 text-xs font-medium ring-1 ring-inset transition-colors", value === o.value ? "bg-nuit-900 text-white ring-nuit-900" : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50 hover:text-slate-900")}>
          {o.label}{o.count !== undefined && <span className={cx("tabular ml-1.5 rounded px-1 text-xs font-semibold", value === o.value ? "bg-white/15 text-white" : "bg-slate-100 text-slate-500")}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

// Onglets : une seule rangée, jamais de barre de défilement horizontale.
// Les intitulés longs s'écrivent sur deux lignes. Si la rangée ne tient toujours pas
// (téléphone, fenêtre étroite), elle est remplacée par une liste déroulante.
export function Tabs<T extends string>({ tabs, active, onChange, label = "Section" }: { tabs: { id: T; label: string; icon?: LucideIcon }[]; active: T; onChange: (t: T) => void; label?: string }) {
  const rangee = useRef<HTMLDivElement>(null);
  const [deborde, setDeborde] = useState(false);
  useEffect(() => {
    const el = rangee.current;
    if (!el) return;
    const mesure = () => setDeborde(el.scrollWidth > el.clientWidth + 1);
    mesure();
    const ro = new ResizeObserver(mesure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [tabs.length]);
  return (
    <div className="no-print mb-5">
      <label className={cx("block", !deborde && "sm:hidden")}>
        <span className="sr-only">{label}</span>
        <select value={active} onChange={(e) => onChange(e.target.value as T)}
          className="block h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 shadow-sm focus:border-jalon-500 focus:outline-none focus:ring-2 focus:ring-jalon-500/30">
          {tabs.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </label>
      {/* La rangée reste mesurée même quand elle est masquée (hauteur nulle) pour revenir aux onglets si la fenêtre s'élargit. */}
      <div ref={rangee} role="tablist" aria-hidden={deborde || undefined}
        className={cx("hidden overflow-hidden sm:flex", deborde ? "invisible h-0" : "border-b border-slate-200")}>
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={active === t.id} tabIndex={deborde ? -1 : undefined} onClick={() => onChange(t.id)}
            className={cx("-mb-px flex max-w-44 flex-1 flex-col items-center justify-start gap-1 border-b-2 px-1.5 pb-2 pt-1 text-center text-[13px] font-medium leading-tight transition-colors", active === t.id ? "border-jalon-500 text-slate-900" : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800")}>
            {t.icon && <t.icon className="h-4 w-4 shrink-0" />}<span>{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Modal
export function Modal({ open, onClose, title, children, size = "md", footer }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; size?: "md" | "lg" | "xl"; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, onClose]);
  if (!open) return null;
  const w = { md: "max-w-lg", lg: "max-w-3xl", xl: "max-w-5xl" }[size];
  return (
    <div className="modal-root fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-nuit-950/50 p-3 backdrop-blur-[2px] sm:p-8" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={cx("modal-panel w-full rounded-xl bg-white shadow-flottant ring-1 ring-slate-900/10", w)} role="dialog" aria-modal="true">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-base font-bold tracking-[-0.005em] text-slate-900">{title}</h3>
          <button type="button" onClick={onClose} className="no-print rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-600" aria-label="Fermer"><X className="h-5 w-5" /></button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto px-5 py-4 print:max-h-none">{children}</div>
        {footer && <div className="no-print flex flex-wrap justify-end gap-2 rounded-b-xl border-t border-slate-100 bg-slate-50/80 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Toasts
type ToastT = { id: number; message: string; tone: "success" | "error" | "info" };
let toasts: ToastT[] = [];
const toastListeners = new Set<() => void>();
export function toast(message: string, tone: ToastT["tone"] = "success") {
  const id = Date.now() + Math.random();
  toasts = [...toasts, { id, message, tone }];
  toastListeners.forEach((l) => l());
  setTimeout(() => { toasts = toasts.filter((t) => t.id !== id); toastListeners.forEach((l) => l()); }, 3500);
}
const emptyToasts: ToastT[] = [];
export function Toaster() {
  const list = useSyncExternalStore((l) => { toastListeners.add(l); return () => { toastListeners.delete(l); }; }, () => toasts, () => emptyToasts);
  return (
    <div className="no-print pointer-events-none fixed bottom-36 left-4 right-4 z-[60] flex flex-col items-end gap-2 lg:bottom-20 lg:left-auto">
      {list.map((t) => {
        const Icon = t.tone === "success" ? CheckCircle2 : t.tone === "error" ? AlertTriangle : Info;
        return (
          <div key={t.id} className="pointer-events-auto flex max-w-sm items-start gap-2.5 rounded-lg bg-nuit-900 px-4 py-3 text-sm text-white shadow-flottant ring-1 ring-white/10">
            <Icon className={cx("mt-0.5 h-4 w-4 shrink-0", t.tone === "success" ? "text-jalon-300" : t.tone === "error" ? "text-rose-400" : "text-sky-300")} />{t.message}
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- Misc
export function Stars({ value, onChange, readOnly }: { value: number; onChange?: (v: number) => void; readOnly?: boolean }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" disabled={readOnly} onClick={() => onChange?.(n)} aria-label={`Note ${n} sur 5`} aria-pressed={n === value}
          className={cx("h-10 w-10 rounded-md text-sm font-semibold ring-1 ring-inset transition", n <= value ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-slate-500 ring-slate-300", !readOnly && "hover:ring-indigo-400")}>
          {n}
        </button>
      ))}
    </div>
  );
}

export function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

export function Avatar({ prenom, nom, tone = "indigo" }: { prenom: string; nom: string; tone?: "indigo" | "emerald" | "amber" }) {
  const c = { indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200", emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200", amber: "bg-amber-50 text-amber-800 ring-amber-200" }[tone];
  return <span className={cx("inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ring-1 ring-inset", c)}>{prenom[0]}{nom[0]}</span>;
}
