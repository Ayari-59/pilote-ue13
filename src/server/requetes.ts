import "server-only";
// Traduction des requêtes de l'application (format proche de supabase-js) en SQL paramétré.
// Liste blanche stricte : tables, opérations, colonnes et fonctions autorisées.
// Les règles RLS de la base décident ensuite ligne par ligne (requêtes exécutées sous l'identité
// de l'utilisateur, voir db.ts).
import type { PoolClient } from "pg";
import { requeteServeur } from "./db";

type Op = "select" | "insert" | "upsert" | "update" | "delete";
const TABLES: Record<string, Op[]> = {
  ue13_objets: ["select", "insert", "upsert", "update", "delete"],
  ue13_comptes: ["select", "insert", "upsert", "update", "delete"],
  ue13_etablissements: ["select", "insert", "update"],
  ue13_superadmins: ["select"],
  ue13_signatures: ["select"],
  ue13_referentiel: ["select", "update"],
};
/** Fonctions appelables ; scalaire = renvoie une seule valeur (pas une liste de lignes) */
const FONCTIONS: Record<string, { args: string[]; scalaire: boolean }> = {
  ue13_mes_comptes: { args: [], scalaire: false },
  ue13_est_superadmin: { args: [], scalaire: true },
  ue13_moi: { args: ["etab"], scalaire: false },
  ue13_connexion: { args: ["etab"], scalaire: true },
  ue13_stats_etablissements: { args: [], scalaire: false },
  ue13_usage_stockage: { args: ["etab"], scalaire: true },
};

export interface Filtre { col: string; val: unknown }
export interface Requete {
  table?: string; op?: Op; colonnes?: string; filtres?: Filtre[];
  ordre?: { col: string; asc: boolean }[]; plage?: [number, number]; unique?: boolean;
  lignes?: Record<string, unknown>[]; patch?: Record<string, unknown>; conflit?: string;
  rpc?: string; args?: Record<string, unknown>;
}
export class ErreurRequete extends Error { constructor(m: string, public statut = 400) { super(m); } }

// Colonnes réelles des tables (lues une fois dans la base)
let colonnes: Promise<Map<string, Map<string, string>>> | null = null;
function lireColonnes() {
  colonnes ??= requeteServeur(
    "select table_name, column_name, data_type from information_schema.columns where table_schema = 'public' and table_name = any($1)",
    [Object.keys(TABLES)],
  ).then(({ rows }) => {
    const m = new Map<string, Map<string, string>>();
    for (const r of rows) { if (!m.has(r.table_name)) m.set(r.table_name, new Map()); m.get(r.table_name)!.set(r.column_name, r.data_type); }
    return m;
  }).catch((e) => { colonnes = null; throw e; });
  return colonnes;
}

const q = (id: string) => `"${id}"`;

export async function executer(c: PoolClient, r: Requete): Promise<unknown> {
  if (r.rpc) {
    const f = FONCTIONS[r.rpc];
    if (!f) throw new ErreurRequete(`Fonction non autorisée : ${r.rpc}`, 403);
    const args = r.args ?? {};
    const noms = f.args.filter((a) => a in args);
    const sql = `select * from ${r.rpc}(${noms.map((a, i) => `${a} => $${i + 1}`).join(", ")})`;
    const { rows } = await c.query(sql, noms.map((a) => args[a]));
    if (!f.scalaire) return rows;
    const v = rows[0] ? Object.values(rows[0])[0] : null;
    return v ?? null;
  }
  const table = r.table ?? "";
  const ops = TABLES[table];
  if (!ops || !r.op || !ops.includes(r.op)) throw new ErreurRequete(`Opération non autorisée : ${r.op ?? "?"} sur ${table || "?"}`, 403);
  const cols = (await lireColonnes()).get(table);
  if (!cols) throw new ErreurRequete(`Table introuvable : ${table}`, 500);
  const verifier = (col: string) => { if (!cols.has(col)) throw new ErreurRequete(`Colonne inconnue : ${col}`); return q(col); };
  const params: unknown[] = [];
  const val = (col: string, v: unknown) => {
    const t = cols.get(col);
    if (t === "jsonb" || t === "json") { params.push(v === undefined ? null : JSON.stringify(v)); return `$${params.length}::jsonb`; }
    params.push(v === undefined ? null : v); return `$${params.length}`;
  };
  const where = () => {
    const f = r.filtres ?? [];
    if (!f.length) return "";
    return " where " + f.map((x) => { const col = verifier(x.col); params.push(x.val); return `${col} = $${params.length}`; }).join(" and ");
  };

  switch (r.op) {
    case "select": {
      const liste = !r.colonnes || r.colonnes.trim() === "*" ? "*" : r.colonnes.split(",").map((x) => verifier(x.trim())).join(", ");
      let sql = `select ${liste} from ${table}${where()}`;
      if (r.ordre?.length) sql += " order by " + r.ordre.map((o) => `${verifier(o.col)} ${o.asc ? "asc" : "desc"}`).join(", ");
      if (r.plage) {
        const [a, b] = r.plage.map((n) => Math.max(0, Math.floor(Number(n) || 0)));
        sql += ` limit ${Math.max(0, Math.min(b - a + 1, 1000))} offset ${a}`;
      } else sql += " limit 5000";
      const { rows } = await c.query(sql, params);
      return r.unique ? rows[0] ?? null : rows;
    }
    case "insert": case "upsert": {
      const lignes = r.lignes ?? [];
      if (!lignes.length) return null;
      if (lignes.length > 500) throw new ErreurRequete("Trop de lignes dans une seule requête (500 au plus).");
      const noms = [...new Set(lignes.flatMap((l) => Object.keys(l)))];
      noms.forEach(verifier);
      const valeurs = lignes.map((l) => `(${noms.map((n) => (n in l ? val(n, l[n]) : "default")).join(", ")})`).join(", ");
      let sql = `insert into ${table} (${noms.map(q).join(", ")}) values ${valeurs}`;
      if (r.op === "upsert") {
        const conflit = (r.conflit ?? "").split(",").map((x) => x.trim()).filter(Boolean);
        if (!conflit.length) throw new ErreurRequete("Upsert sans clé de conflit.");
        conflit.forEach(verifier);
        const maj = noms.filter((n) => !conflit.includes(n));
        sql += ` on conflict (${conflit.map(q).join(", ")}) ` + (maj.length ? `do update set ${maj.map((n) => `${q(n)} = excluded.${q(n)}`).join(", ")}` : "do nothing");
      }
      await c.query(sql, params);
      return null;
    }
    case "update": {
      const patch = r.patch ?? {};
      const noms = Object.keys(patch);
      if (!noms.length) return null;
      const set = noms.map((n) => `${verifier(n)} = ${val(n, patch[n])}`).join(", ");
      if (!r.filtres?.length) throw new ErreurRequete("Mise à jour sans filtre refusée.");
      await c.query(`update ${table} set ${set}${where()}`, params);
      return null;
    }
    case "delete": {
      if (!r.filtres?.length) throw new ErreurRequete("Suppression sans filtre refusée.");
      await c.query(`delete from ${table}${where()}`, params);
      return null;
    }
  }
  return null;
}
