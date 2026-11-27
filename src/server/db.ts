import "server-only";
// Connexion à la base Neon (PostgreSQL) depuis les fonctions Vercel.
// Chaque requête d'un utilisateur s'exécute dans une transaction, sous le rôle
// « authenticated » et avec son adresse e-mail vérifiée : les règles RLS de la base
// (deuxième verrou, voir neon/) s'appliquent alors exactement comme avec Supabase.
import { Pool, type PoolClient } from "pg";

const g = globalThis as unknown as { __ue13Pool?: Pool };

export function pool(): Pool {
  if (!g.__ue13Pool) {
    const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
    if (!url) throw new Error("Base de données non configurée (variable DATABASE_URL absente).");
    g.__ue13Pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 });
  }
  return g.__ue13Pool;
}

export interface Identite { email: string; ip?: string | null; userAgent?: string | null }

/** Exécute fn sous l'identité de l'utilisateur (rôle authenticated + RLS). */
export async function sousIdentite<T>(id: Identite, fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool().connect();
  try {
    await c.query("begin");
    await c.query("set local role authenticated");
    await c.query("select set_config('request.jwt.claims', $1, true), set_config('request.headers', $2, true)", [
      JSON.stringify({ email: id.email.toLowerCase(), role: "authenticated" }),
      JSON.stringify({ "x-forwarded-for": id.ip ?? "", "user-agent": id.userAgent ?? "" }),
    ]);
    const r = await fn(c);
    await c.query("commit");
    return r;
  } catch (e) {
    await c.query("rollback").catch(() => undefined);
    throw e;
  } finally {
    c.release();
  }
}

/** Requête avec les droits du propriétaire (usage interne au serveur uniquement). */
export const requeteServeur = (sql: string, params: unknown[] = []) => pool().query(sql, params);
