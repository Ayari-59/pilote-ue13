-- =====================================================================================
-- Pilotage UE 13 — Base Neon : couche de compatibilité (à exécuter EN PREMIER)
-- -------------------------------------------------------------------------------------
-- Les règles d'accès (RLS) écrites pour Supabase lisent l'identité de l'utilisateur avec
-- ue13_auth.jwt() ->> 'email'. Sur Neon, c'est le serveur de l'application (Vercel) qui vérifie
-- la session Better Auth, puis ouvre chaque requête ainsi :
--     begin;
--     set local role ue13_app;                       -- rôle sans privilège, soumis aux règles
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
  if not exists (select 1 from pg_roles where rolname = 'ue13_app') then create role ue13_app nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'ue13_anon') then create role ue13_anon nologin; end if;
end $$;
-- Le propriétaire de la base doit pouvoir « endosser » ces rôles le temps d'une transaction
grant ue13_app to current_user;
grant ue13_anon to current_user;

create schema if not exists ue13_auth;
grant usage on schema ue13_auth to ue13_app, ue13_anon;

-- Identité transmise par le serveur (équivalents des fonctions Supabase)
create or replace function ue13_auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
$$;
create or replace function ue13_auth.email() returns text language sql stable as $$
  select lower(ue13_auth.jwt() ->> 'email')
$$;
create or replace function ue13_auth.uid() returns uuid language sql stable as $$
  select nullif(ue13_auth.jwt() ->> 'sub', '')::uuid
$$;
grant execute on function ue13_auth.jwt(), ue13_auth.email(), ue13_auth.uid() to ue13_app, ue13_anon;

grant usage on schema public to ue13_app;
