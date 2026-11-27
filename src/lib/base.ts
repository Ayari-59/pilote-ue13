"use client";
// Client de données de l'application (navigateur) : même forme d'appel que supabase-js
// (from().select().eq()…, rpc()), mais chaque requête part vers /api/db, où le serveur
// vérifie la session puis l'exécute sous l'identité de l'utilisateur (règles RLS en base).

export interface ErreurBase { message: string; code?: string | null }
export interface Resultat<T = unknown> { data: T | null; error: ErreurBase | null }

async function appeler<T>(corps: object): Promise<Resultat<T>> {
  try {
    const r = await fetch("/api/db", { method: "POST", headers: { "content-type": "application/json" }, credentials: "same-origin", body: JSON.stringify(corps) });
    const j = (await r.json().catch(() => null)) as Resultat<T> | null;
    if (!j) return { data: null, error: { message: `Réponse invalide du serveur (${r.status})` } };
    if (r.status === 401) window.dispatchEvent(new Event("ue13-session-expiree"));
    return j;
  } catch (e) {
    return { data: null, error: { message: e instanceof Error ? `network: ${e.message}` : "network" } };
  }
}

type Op = "select" | "insert" | "upsert" | "update" | "delete";

class Requete<T = unknown> implements PromiseLike<Resultat<T>> {
  private corps: {
    table: string; op: Op; colonnes?: string; filtres: { col: string; val: unknown }[];
    ordre: { col: string; asc: boolean }[]; plage?: [number, number]; unique?: boolean;
    lignes?: object[]; patch?: object; conflit?: string;
  };
  constructor(table: string) { this.corps = { table, op: "select", filtres: [], ordre: [] }; }
  select(colonnes = "*") { this.corps.op = this.corps.op === "select" ? "select" : this.corps.op; this.corps.colonnes = colonnes; return this; }
  insert(l: object | object[]) { this.corps.op = "insert"; this.corps.lignes = Array.isArray(l) ? l : [l]; return this; }
  upsert(l: object | object[], o?: { onConflict?: string }) { this.corps.op = "upsert"; this.corps.lignes = Array.isArray(l) ? l : [l]; this.corps.conflit = o?.onConflict; return this; }
  update(p: object) { this.corps.op = "update"; this.corps.patch = p; return this; }
  delete() { this.corps.op = "delete"; return this; }
  eq(col: string, val: unknown) { this.corps.filtres.push({ col, val }); return this; }
  order(col: string, o?: { ascending?: boolean }) { this.corps.ordre.push({ col, asc: o?.ascending !== false }); return this; }
  range(a: number, b: number) { this.corps.plage = [a, b]; return this; }
  maybeSingle() { this.corps.unique = true; return this as unknown as Requete<T>; }
  then<R1 = Resultat<T>, R2 = never>(ok?: ((v: Resultat<T>) => R1 | PromiseLike<R1>) | null, ko?: ((e: unknown) => R2 | PromiseLike<R2>) | null) {
    return appeler<T>(this.corps).then(ok, ko);
  }
}

export const base = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  from: <T = any>(table: string) => new Requete<T>(table),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rpc: <T = any>(nom: string, args?: Record<string, unknown>) => appeler<T>({ rpc: nom, args: args ?? {} }),
};
export type ClientBase = typeof base;

// -------------------------------------------------------------------------------------
// Session (Better Auth, cookie httpOnly posé par le serveur)
// -------------------------------------------------------------------------------------
async function auth<T>(chemin: string, corps?: object): Promise<{ ok: boolean; status: number; data: T | null; message?: string }> {
  try {
    const r = await fetch(`/api/auth${chemin}`, corps
      ? { method: "POST", headers: { "content-type": "application/json" }, credentials: "same-origin", body: JSON.stringify(corps) }
      : { credentials: "same-origin" });
    const data = (await r.json().catch(() => null)) as (T & { message?: string; code?: string }) | null;
    return { ok: r.ok, status: r.status, data: r.ok ? data : null, message: data?.message ?? data?.code };
  } catch (e) {
    return { ok: false, status: 0, data: null, message: e instanceof Error ? e.message : "network" };
  }
}

export async function emailConnecte(): Promise<string | null> {
  const r = await auth<{ user?: { email?: string } } | null>("/get-session");
  return r.data?.user?.email?.toLowerCase() ?? null;
}
export const demanderCode = (email: string) => auth("/email-otp/send-verification-otp", { email, type: "sign-in" });
export const validerCode = (email: string, otp: string) => auth("/sign-in/email-otp", { email, otp });
export const fermerSession = () => auth("/sign-out", {});
