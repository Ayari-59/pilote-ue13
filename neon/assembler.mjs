// Assemble tous les scripts dans l'ordre en un seul fichier à coller dans l'éditeur SQL de Neon :
//   node neon/assembler.mjs  →  neon/installation-complete.sql
import { readFileSync, writeFileSync } from "node:fs";
const ORDRE = [
  "neon/00-compatibilite.sql",
  "neon/05-connexion-better-auth.sql",
  "supabase/connexion-app.sql",
  "supabase/multi-etablissements.sql",
  "supabase/signature.sql",
  "neon/10-documents.sql",
  "neon/20-droits.sql",
];
const morceaux = ORDRE.map((f) => `-- ▼▼▼ ${f} ▼▼▼\n${readFileSync(f, "utf8").trim()}\n`);
writeFileSync("neon/installation-complete.sql",
  `-- Pilotage UE 13 — installation complète de la base Neon (fichier généré par neon/assembler.mjs).\n` +
  `-- À exécuter UNE fois, sur la base Neon vide (SQL Editor de Neon, ou psql).\n\n` + morceaux.join("\n"));
console.log("neon/installation-complete.sql prêt");
