-- =====================================================================================
-- Pilotage UE 13 — Base Neon : couche de compatibilité (à exécuter EN PREMIER)
-- -------------------------------------------------------------------------------------
-- Les règles d'accès (RLS) écrites pour Supabase lisent l'identité de l'utilisateur avec
-- auth.jwt() ->> 'email'. Sur Neon, c'est le serveur de l'application (Vercel) qui vérifie
-- la session Better Auth, puis ouvre chaque requête ainsi :
--     begin;
--     set local role authenticated;                       -- rôle sans privilège, soumis aux règles
--     select set_config('request.jwt.claims', '{"email":"..."}', true);
--     select set_config('request.headers', '{"x-forwarded-for":"..."}', true);
--     ... requête ...
--     commit;
-- Les règles RLS restent donc le deuxième verrou, exactement comme avec Supabase.
-- Script idempotent (relançable).
-- =====================================================================================

create extension if not exists pgcrypto;

-- Rôles applicatifs (sans connexion directe)
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
end $$;
-- Le propriétaire de la base doit pouvoir « endosser » ces rôles le temps d'une transaction
grant authenticated to current_user;
grant anon to current_user;

create schema if not exists auth;
grant usage on schema auth to authenticated, anon;

-- Identité transmise par le serveur (équivalents des fonctions Supabase)
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
$$;
create or replace function auth.email() returns text language sql stable as $$
  select lower(auth.jwt() ->> 'email')
$$;
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(auth.jwt() ->> 'sub', '')::uuid
$$;
grant execute on function auth.jwt(), auth.email(), auth.uid() to authenticated, anon;

grant usage on schema public to authenticated;
