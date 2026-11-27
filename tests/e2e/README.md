# Tests de bout en bout

Scripts Playwright qui rejouent les parcours (admin, élève, tuteur, multi-établissements, documents, calendrier)
contre une base PostgreSQL 16 locale où les scripts `supabase/*.sql` ont été exécutés.
`mock.js` imite l'API Supabase (PostgREST, GoTrue, Storage) en appliquant les vraies règles d'accès (rôle `authenticated` + claims JWT).

Prérequis : PostgreSQL 16 sur le socket `/var/tmp/pgtest` port 5433 (bases `e2e` et `mt`), le site servi sur http://localhost:8080,
`npm i pg playwright`. Lancer : `node e2e.js`, `node cal.js`, `node multi.js`, `node docs.js` (25, 10, 16 et 15 contrôles).
