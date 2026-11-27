"use client";
import { useEffect, useState, useSyncExternalStore, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { X, Search, CheckCircle2, AlertTriangle, Info, FlaskConical, type LucideIcon } from "lucide-react";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

// ---------------------------------------------------------------- Badges
export type Tone = "slate" | "indigo" | "emerald" | "amber" | "rose" | "sky" | "violet";
const toneCls: Record<Tone, string> = {
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  rose: "bg-rose-50 text-rose-700 ring-rose-200",
  sky: "bg-sky-50 text-sky-700 ring-sky-200",
  violet: "bg-violet-50 text-violet-700 ring-violet-200",
};

export function Badge({ tone = "slate", children, icon: Icon, className }: { tone?: Tone; children: ReactNode; icon?: LucideIcon; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", toneCls[tone], className)}>
      {Icon && <Icon className="h-3 w-3" />}
      {children}
    </span>
  );
}

const statutTone: Record<string, Tone> = {
  "Non déposé": "slate", "Déposé": "sky", "À revoir": "amber", "Validé": "emerald",
  "Manquante": "rose", "Signée tuteur": "emerald", "Validée équipe": "emerald",
  "Envoyée": "slate", "Relancée": "sky", "Entretien": "indigo", "Refusée": "rose", "Acceptée": "emerald",
  "Proposée": "sky", "Validée": "emerald", "Retenue": "indigo",
  "Inscrit cursus complet": "slate", "Dispensé BTS CG": "violet", "Admis parallèle - Rattrapage P1/P2": "amber",
};
export function StatutBadge({ statut }: { statut: string }) {
  return <Badge tone={statutTone[statut] ?? "slate"}>{statut}</Badge>;
}

export function Hypothese({ texte = "Hypothèse à vérifier dans le texte officiel" }: { texte?: string }) {
  return <Badge tone="amber" icon={FlaskConical} className="no-print">{texte}</Badge>;
}

// ---------------------------------------------------------------- Buttons
type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "success" | "warning";
const btnCls: Record<BtnVariant, string> = {
  primary: "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm shadow-indigo-600/20",
  secondary: "bg-white text-slate-700 ring-1 ring-inset ring-slate-200 shadow-sm hover:bg-slate-50 hover:ring-slate-300",
  ghost: "text-slate-600 hover:bg-slate-100",
  danger: "bg-rose-600 text-white hover:bg-rose-700",
  success: "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm",
  warning: "bg-amber-500 text-white hover:bg-amber-600",
};
export function Button({ variant = "primary", size = "md", icon: Icon, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "sm" | "md"; icon?: LucideIcon }) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        "inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
        size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-2 text-sm",
        btnCls[variant], className,
      )}
    >
      {Icon && <Icon className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />}
      {children}
    </button>
  );
}

// ---------------------------------------------------------------- Layout blocks
export function PageHeader({ title, subtitle, icon: Icon, actions }: { title: string; subtitle?: string; icon?: LucideIcon; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-4">
        {Icon && <div className="hidden rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 p-3 text-white shadow-lg shadow-indigo-600/25 sm:block"><Icon className="h-6 w-6" /></div>}
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.01em] text-slate-900 sm:text-[1.7rem]">{title}</h1>
          {subtitle && <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, icon: Icon, actions, children, className, padded = true, subtitle }: { title?: ReactNode; subtitle?: string; icon?: LucideIcon; actions?: ReactNode; children: ReactNode; className?: string; padded?: boolean }) {
  return (
    <section className={cx("rounded-2xl border border-slate-200/80 bg-white shadow-carte print:shadow-none", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            {Icon && <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600"><Icon className="h-4 w-4" /></span>}
            <div>
              <h2 className="text-[0.95rem] font-semibold text-slate-900">{title}</h2>
              {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={padded ? "p-5" : ""}>{children}</div>
    </section>
  );
}

export function StatCard({ label, value, hint, icon: Icon, tone = "indigo" }: { label: string; value: ReactNode; hint?: ReactNode; icon: LucideIcon; tone?: "indigo" | "emerald" | "amber" | "rose" | "slate" | "sky" }) {
  const c = { indigo: "bg-indigo-50 text-indigo-600", emerald: "bg-emerald-50 text-emerald-600", amber: "bg-amber-50 text-amber-600", rose: "bg-rose-50 text-rose-600", slate: "bg-slate-100 text-slate-500", sky: "bg-sky-50 text-sky-600" }[tone];
  const barre = { indigo: "from-indigo-500", emerald: "from-emerald-500", amber: "from-amber-400", rose: "from-rose-500", slate: "from-slate-300", sky: "from-sky-500" }[tone];
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-carte sm:p-5">
      <div className={cx("absolute inset-x-0 top-0 h-1 bg-gradient-to-r to-transparent", barre)} />
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-medium leading-snug text-slate-500">{label}</p>
        <div className={cx("shrink-0 rounded-xl p-2", c)}><Icon className="h-4 w-4" /></div>
      </div>
      <p className="font-display mt-1 text-3xl font-bold tracking-[-0.01em] text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs leading-snug text-slate-500">{hint}</p>}
    </div>
  );
}

export function ProgressBar({ value, max, tone, label, size = "md" }: { value: number; max: number; tone?: "indigo" | "emerald" | "amber" | "rose"; label?: string; size?: "sm" | "md" }) {
  const pct = Math.max(0, Math.min(100, max ? (value / max) * 100 : 0));
  const t = tone ?? (pct >= 100 ? "emerald" : pct >= 50 ? "indigo" : "amber");
  const bar = { indigo: "bg-indigo-500", emerald: "bg-emerald-500", amber: "bg-amber-500", rose: "bg-rose-500" }[t];
  return (
    <div>
      {label && <div className="mb-1 flex justify-between text-xs text-slate-600"><span>{label}</span><span className="font-medium">{Math.round(pct)} %</span></div>}
      <div className={cx("w-full overflow-hidden rounded-full bg-slate-100", size === "sm" ? "h-1.5" : "h-2.5")}>
        <div className={cx("h-full rounded-full transition-all", bar)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon = Info, title, children }: { icon?: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 px-6 py-10 text-center">
      <Icon className="h-8 w-8 text-slate-400" />
      <p className="mt-2 text-sm font-medium text-slate-700">{title}</p>
      {children && <div className="mt-1 text-sm text-slate-500">{children}</div>}
    </div>
  );
}

export function Callout({ tone = "indigo", icon: Icon = Info, title, children }: { tone?: "indigo" | "amber" | "rose" | "emerald"; icon?: LucideIcon; title?: string; children: ReactNode }) {
  const c = { indigo: "border-indigo-200 bg-indigo-50 text-indigo-900", amber: "border-amber-200 bg-amber-50 text-amber-900", rose: "border-rose-200 bg-rose-50 text-rose-900", emerald: "border-emerald-200 bg-emerald-50 text-emerald-900" }[tone];
  return (
    <div className={cx("flex gap-3 rounded-lg border p-3 text-sm", c)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{title && <p className="font-semibold">{title}</p>}<div className={title ? "mt-0.5" : ""}>{children}</div></div>
    </div>
  );
}

// ---------------------------------------------------------------- Forms
export function Field({ label, children, hint, error }: { label: string; children: ReactNode; hint?: ReactNode; error?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-700">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-rose-600">{error}</span>}
    </label>
  );
}
const inputBase = "block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-indigo-500";
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(inputBase, p.className)} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(inputBase, "pr-8", p.className)} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={3} {...p} className={cx(inputBase, p.className)} />;

export function SearchInput({ value, onChange, placeholder = "Rechercher…" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cx(inputBase, "pl-8 sm:w-64")} />
    </div>
  );
}

export function Checkbox({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; disabled?: boolean }) {
  return (
    <label className={cx("flex cursor-pointer items-start gap-2 text-sm text-slate-700", disabled && "cursor-not-allowed opacity-60")}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
      <span>{label}</span>
    </label>
  );
}

export function FilterChips<T extends string>({ options, value, onChange }: { options: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={cx("rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition", value === o.value ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-slate-600 ring-slate-300 hover:bg-slate-50")}>
          {o.label}{o.count !== undefined && <span className={cx("ml-1", value === o.value ? "text-indigo-100" : "text-slate-400")}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, active, onChange }: { tabs: { id: T; label: string; icon?: LucideIcon }[]; active: T; onChange: (t: T) => void }) {
  return (
    <div className="no-print mb-5 flex gap-1 overflow-x-auto border-b border-slate-200">
      {tabs.map((t) => (
        <button key={t.id} type="button" onClick={() => onChange(t.id)}
          className={cx("-mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition", active === t.id ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-800")}>
          {t.icon && <t.icon className="h-4 w-4" />}{t.label}
        </button>
      ))}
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
    <div className="modal-root fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm sm:p-8" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={cx("modal-panel w-full rounded-2xl bg-white shadow-2xl ring-1 ring-slate-900/5", w)} role="dialog" aria-modal="true">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <button type="button" onClick={onClose} className="no-print rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Fermer"><X className="h-5 w-5" /></button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto px-5 py-4 print:max-h-none">{children}</div>
        {footer && <div className="no-print flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3 rounded-b-xl">{footer}</div>}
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
    <div className="no-print pointer-events-none fixed bottom-20 right-4 z-[60] flex flex-col gap-2">
      {list.map((t) => {
        const Icon = t.tone === "success" ? CheckCircle2 : t.tone === "error" ? AlertTriangle : Info;
        return (
          <div key={t.id} className={cx("pointer-events-auto flex max-w-sm items-start gap-2 rounded-lg px-4 py-3 text-sm text-white shadow-lg", t.tone === "success" ? "bg-emerald-600" : t.tone === "error" ? "bg-rose-600" : "bg-slate-800")}>
            <Icon className="mt-0.5 h-4 w-4 shrink-0" />{t.message}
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
        <button key={n} type="button" disabled={readOnly} onClick={() => onChange?.(n)}
          className={cx("h-8 w-8 rounded-md text-sm font-semibold ring-1 ring-inset transition", n <= value ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-slate-500 ring-slate-300", !readOnly && "hover:ring-indigo-400")}>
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
  const c = { indigo: "bg-indigo-100 text-indigo-700", emerald: "bg-emerald-100 text-emerald-700", amber: "bg-amber-100 text-amber-800" }[tone];
  return <span className={cx("inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold", c)}>{prenom[0]}{nom[0]}</span>;
}
