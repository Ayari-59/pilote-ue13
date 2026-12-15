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
  "neon/30-parametrage.sql",
  "neon/40-devoirs-cloud.sql",
  "neon/41-services-enseignant.sql",
  "neon/42-rapport-word.sql",
  "neon/43-rapports-cloud.sql",
  "neon/44-documents-nuage.sql",
];
// Les scripts écrits pour Supabase sont adaptés à la volée : sur Neon, le rôle applicatif
// s'appelle ue13_app (et non authenticated) et l'identité se lit avec ue13_auth.jwt(), pour ne
// jamais entrer en conflit avec les rôles ou le schéma « auth » que Neon peut créer lui-même.
const adapter = (f, t) => !f.startsWith("supabase/") ? t : t
  .replace(/\bauthenticated\b/g, "ue13_app").replace(/\banon\b/g, "ue13_anon").replace(/\bauth\.jwt\(\)/g, "ue13_auth.jwt()");
const morceaux = ORDRE.map((f) => `-- ▼▼▼ ${f} ▼▼▼\n${adapter(f, readFileSync(f, "utf8")).trim()}\n`);
writeFileSync("neon/installation-complete.sql",
  `-- Pilotage UE 13 — installation complète de la base Neon (fichier généré par neon/assembler.mjs).\n` +
  `-- À exécuter UNE fois, sur la base Neon vide (SQL Editor de Neon, ou psql).\n\n` + morceaux.join("\n"));
console.log("neon/installation-complete.sql prêt");
