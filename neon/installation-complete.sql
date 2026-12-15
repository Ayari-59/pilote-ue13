-- Pilotage UE 13 — installation complète de la base Neon (fichier généré par neon/assembler.mjs).
-- À exécuter UNE fois, sur la base Neon vide (SQL Editor de Neon, ou psql).

-- ▼▼▼ neon/00-compatibilite.sql ▼▼▼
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

-- ▼▼▼ neon/05-connexion-better-auth.sql ▼▼▼
-- =====================================================================================
-- Pilotage UE 13 — Base Neon : tables de connexion (Better Auth)
-- Comptes de connexion, sessions, codes à usage unique (stockés hachés) et limites
-- anti-abus. Réservées au serveur : le rôle « ue13_app » n'y a pas accès.
-- Script idempotent (relançable).
-- =====================================================================================
create table if not exists "user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" boolean not null, "image" text, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);
create table if not exists "session" ("id" text not null primary key, "expiresAt" timestamptz not null, "token" text not null unique, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz not null, "ipAddress" text, "userAgent" text, "userId" text not null references "user" ("id") on delete cascade);
create table if not exists "account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" timestamptz, "refreshTokenExpiresAt" timestamptz, "scope" text, "password" text, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz not null);
create table if not exists "verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" timestamptz not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);
create table if not exists "rateLimit" ("id" text not null primary key, "key" text not null unique, "count" integer not null, "lastRequest" bigint not null);
create index if not exists "session_userId_idx" on "session" ("userId");
create index if not exists "account_userId_idx" on "account" ("userId");
create index if not exists "verification_identifier_idx" on "verification" ("identifier");
revoke all on "user", "session", "account", "verification", "rateLimit" from public;

-- ▼▼▼ supabase/connexion-app.sql ▼▼▼
-- =====================================================================================
-- Suivi UE 13 DCG — Connexion de l'application à Supabase (à exécuter APRÈS schema.sql)
-- -------------------------------------------------------------------------------------
-- L'application enregistre chaque fiche (élève, stage, candidature, soutenance, guide…)
-- dans la table ue13_objets, au format JSON. Les règles d'accès (RLS) garantissent que :
--   • l'équipe pédagogique voit et modifie tout ;
--   • un élève ne voit que ses propres données (et le nom de ses tuteurs) ;
--   • un tuteur ne voit que les stages qu'il encadre et les élèves concernés ;
--   • seuls les administrateurs gèrent les comptes enseignants et les droits admin.
-- La connexion se fait par lien e-mail (Supabase Auth) : l'adresse de connexion doit
-- correspondre à un compte de la table ue13_comptes, créé par l'admin ou par un import.
-- Le script peut être relancé sans risque (idempotent).
-- =====================================================================================

-- -------------------------------------------------------------------------------------
-- 1. Comptes d'accès
-- -------------------------------------------------------------------------------------
create table if not exists ue13_comptes (
  type text not null check (type in ('enseignant', 'etudiant', 'tuteur')),
  ref_id text not null,
  email text not null,
  actif boolean not null default true,
  admin boolean not null default false,
  invitation_le timestamptz,
  derniere_connexion timestamptz,
  primary key (type, ref_id),
  constraint admin_enseignant check (not admin or type = 'enseignant')
);
create unique index if not exists ue13_comptes_email on ue13_comptes (lower(email));

-- -------------------------------------------------------------------------------------
-- 2. Données de l'application
-- -------------------------------------------------------------------------------------
create table if not exists ue13_objets (
  collection text not null check (collection in
    ('config', 'enseignants', 'tuteurs', 'etudiants', 'stages', 'candidatures', 'soutenances', 'guides', 'imports')),
  id text not null,
  etudiant_ref text,          -- élève propriétaire (étudiants, stages, candidatures, soutenances)
  tuteur_ref text,            -- tuteur concerné (stages, fiche tuteur)
  data jsonb not null,
  maj_le timestamptz not null default now(),
  maj_par text,
  primary key (collection, id)
);
create index if not exists ue13_objets_etudiant on ue13_objets (etudiant_ref);
create index if not exists ue13_objets_tuteur on ue13_objets (tuteur_ref);

-- -------------------------------------------------------------------------------------
-- 3. Fonctions d'identité (security definer : évitent la récursion des règles RLS)
-- -------------------------------------------------------------------------------------
create or replace function ue13_email() returns text language sql stable as $$
  select lower(coalesce(ue13_auth.jwt() ->> 'email', ''))
$$;

create or replace function ue13_moi() returns setof ue13_comptes
language sql stable security definer set search_path = public as $$
  select * from ue13_comptes where lower(email) = ue13_email() and actif limit 1
$$;

create or replace function ue13_est_equipe() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from ue13_comptes where lower(email) = ue13_email() and actif and type = 'enseignant')
$$;

create or replace function ue13_est_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from ue13_comptes where lower(email) = ue13_email() and actif and admin)
$$;

create or replace function ue13_ref(t text) returns text
language sql stable security definer set search_path = public as $$
  select ref_id from ue13_comptes where lower(email) = ue13_email() and actif and type = t limit 1
$$;

create or replace function ue13_tuteurs_de(etu text) returns setof text
language sql stable security definer set search_path = public as $$
  select tuteur_ref from ue13_objets where collection = 'stages' and etudiant_ref = etu and tuteur_ref is not null
$$;

create or replace function ue13_eleves_de(tut text) returns setof text
language sql stable security definer set search_path = public as $$
  select etudiant_ref from ue13_objets where collection = 'stages' and tuteur_ref = tut and etudiant_ref is not null
$$;

-- Enregistre la date de dernière connexion de l'utilisateur courant
create or replace function ue13_connexion() returns void
language sql security definer set search_path = public as $$
  update ue13_comptes set derniere_connexion = now() where lower(email) = ue13_email() and actif
$$;

grant execute on function ue13_moi(), ue13_est_equipe(), ue13_est_admin(), ue13_ref(text),
  ue13_tuteurs_de(text), ue13_eleves_de(text), ue13_connexion() to ue13_app;

-- -------------------------------------------------------------------------------------
-- 4. Règles d'accès — comptes
-- -------------------------------------------------------------------------------------
alter table ue13_comptes enable row level security;

drop policy if exists comptes_lecture on ue13_comptes;
create policy comptes_lecture on ue13_comptes for select to ue13_app
  using (lower(email) = ue13_email() or ue13_est_equipe());

drop policy if exists comptes_admin on ue13_comptes;
create policy comptes_admin on ue13_comptes for all to ue13_app
  using (ue13_est_admin()) with check (ue13_est_admin());

-- L'équipe peut créer et modifier les comptes élèves et tuteurs (sans droit admin)
drop policy if exists comptes_equipe_insert on ue13_comptes;
create policy comptes_equipe_insert on ue13_comptes for insert to ue13_app
  with check (ue13_est_equipe() and type in ('etudiant', 'tuteur') and not admin);
drop policy if exists comptes_equipe_update on ue13_comptes;
create policy comptes_equipe_update on ue13_comptes for update to ue13_app
  using (ue13_est_equipe() and type in ('etudiant', 'tuteur'))
  with check (ue13_est_equipe() and type in ('etudiant', 'tuteur') and not admin);

-- Garde-fou : il reste toujours au moins un administrateur actif
create or replace function ue13_garde_admin() returns trigger language plpgsql as $$
begin
  if (tg_op = 'DELETE' and old.admin and old.actif)
     or (tg_op = 'UPDATE' and old.admin and old.actif and not (new.admin and new.actif)) then
    if not exists (select 1 from ue13_comptes
                   where admin and actif and not (type = old.type and ref_id = old.ref_id)) then
      raise exception 'Impossible : il doit rester au moins un administrateur actif.';
    end if;
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists trg_ue13_garde_admin on ue13_comptes;
create trigger trg_ue13_garde_admin before update or delete on ue13_comptes
  for each row execute function ue13_garde_admin();

-- -------------------------------------------------------------------------------------
-- 5. Règles d'accès — données
-- -------------------------------------------------------------------------------------
alter table ue13_objets enable row level security;

drop policy if exists objets_equipe on ue13_objets;
create policy objets_equipe on ue13_objets for all to ue13_app
  using (ue13_est_equipe()) with check (ue13_est_equipe());

-- Référentiels lisibles par tout utilisateur connecté et actif
drop policy if exists objets_communs on ue13_objets;
create policy objets_communs on ue13_objets for select to ue13_app
  using (collection in ('config', 'enseignants', 'guides') and exists (select 1 from ue13_moi()));

-- Élève : ses données + la fiche de ses tuteurs
drop policy if exists objets_eleve_lecture on ue13_objets;
create policy objets_eleve_lecture on ue13_objets for select to ue13_app
  using (
    (etudiant_ref is not null and etudiant_ref = ue13_ref('etudiant'))
    or (collection = 'tuteurs' and id in (select ue13_tuteurs_de(ue13_ref('etudiant'))))
  );
drop policy if exists objets_eleve_modif on ue13_objets;
create policy objets_eleve_modif on ue13_objets for update to ue13_app
  using (collection in ('etudiants', 'stages', 'candidatures') and etudiant_ref = ue13_ref('etudiant'))
  with check (collection in ('etudiants', 'stages', 'candidatures') and etudiant_ref = ue13_ref('etudiant'));
drop policy if exists objets_eleve_ajout on ue13_objets;
create policy objets_eleve_ajout on ue13_objets for insert to ue13_app
  with check (collection = 'candidatures' and etudiant_ref = ue13_ref('etudiant'));
drop policy if exists objets_eleve_suppr on ue13_objets;
create policy objets_eleve_suppr on ue13_objets for delete to ue13_app
  using (collection = 'candidatures' and etudiant_ref = ue13_ref('etudiant'));

-- Tuteur : ses stages, sa fiche, les élèves qu'il encadre
drop policy if exists objets_tuteur_lecture on ue13_objets;
create policy objets_tuteur_lecture on ue13_objets for select to ue13_app
  using (
    (tuteur_ref is not null and tuteur_ref = ue13_ref('tuteur'))
    or (collection = 'etudiants' and id in (select ue13_eleves_de(ue13_ref('tuteur'))))
  );
drop policy if exists objets_tuteur_modif on ue13_objets;
create policy objets_tuteur_modif on ue13_objets for update to ue13_app
  using (collection in ('stages', 'tuteurs') and tuteur_ref = ue13_ref('tuteur'))
  with check (collection in ('stages', 'tuteurs') and tuteur_ref = ue13_ref('tuteur'));

-- -------------------------------------------------------------------------------------
-- 6. Protection des champs : un élève ou un tuteur ne modifie que ce qui le concerne
-- -------------------------------------------------------------------------------------
-- Garde de old les clés listées (les autres viennent de new)
create or replace function ue13_proteger(ancien jsonb, nouveau jsonb, cles text[]) returns jsonb
language sql immutable as $$
  select (nouveau - cles) || coalesce((select jsonb_object_agg(key, value) from jsonb_each(ancien) where key = any(cles)), '{}'::jsonb)
$$;
-- Ne prend de new que les clés listées (les autres restent celles de old)
create or replace function ue13_autoriser(ancien jsonb, nouveau jsonb, cles text[]) returns jsonb
language sql immutable as $$
  select (ancien - cles) || coalesce((select jsonb_object_agg(key, value) from jsonb_each(nouveau) where key = any(cles)), '{}'::jsonb)
$$;

create or replace function ue13_avant_ecriture() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.maj_le := now();
  new.maj_par := ue13_email();
  if tg_op = 'UPDATE' and not ue13_est_equipe() then
    -- les rattachements ne changent jamais côté élève / tuteur
    new.etudiant_ref := old.etudiant_ref;
    new.tuteur_ref := old.tuteur_ref;
    if ue13_ref('etudiant') is not null then
      if new.collection = 'etudiants' then
        new.data := ue13_proteger(old.data, new.data,
          array['id', 'nom', 'prenom', 'email', 'promo', 'statutInscription', 'tuteurPedagogiqueId']);
      elsif new.collection = 'stages' then
        new.data := ue13_autoriser(old.data, new.data, array['conventionDoc']);
      end if;
    elsif ue13_ref('tuteur') is not null then
      if new.collection = 'stages' then
        new.data := ue13_autoriser(old.data, new.data,
          array['conventionDoc', 'attestation', 'evaluation', 'visaConfidentialite', 'visaConfidentialiteDate', 'pointMiParcours']);
      elsif new.collection = 'tuteurs' then
        new.data := ue13_autoriser(old.data, new.data, array['dernierAcces']);
      end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists trg_ue13_avant_ecriture on ue13_objets;
create trigger trg_ue13_avant_ecriture before insert or update on ue13_objets
  for each row execute function ue13_avant_ecriture();

-- -------------------------------------------------------------------------------------
-- 7. Premier administrateur (remplacer l'adresse si besoin, puis exécuter)
-- -------------------------------------------------------------------------------------
insert into ue13_comptes (type, ref_id, email, admin)
values ('enseignant', 'admin1', 'ayamdi@gmail.com', true)
on conflict (type, ref_id) do update set email = excluded.email, admin = true, actif = true;

insert into ue13_objets (collection, id, data)
values ('enseignants', 'admin1', jsonb_build_object(
  'id', 'admin1', 'prenom', 'Administrateur', 'nom', 'UE 13', 'email', 'ayamdi@gmail.com',
  'fonction', 'Coordination UE 13', 'specialites', '[]'::jsonb, 'heuresUE13', 0, 'capaciteTutorat', 0))
on conflict (collection, id) do nothing;

-- ▼▼▼ supabase/multi-etablissements.sql ▼▼▼
-- =====================================================================================
-- Suivi UE 13 DCG — Passage en plateforme multi-établissements (SaaS)
-- À exécuter APRÈS schema.sql et connexion-app.sql. Script idempotent (relançable).
-- -------------------------------------------------------------------------------------
--  • Chaque compte et chaque fiche appartient à un établissement (etablissement_id).
--  • Les règles d'accès (RLS) sont évaluées établissement par établissement : un compte
--    d'un établissement ne voit jamais les données d'un autre.
--  • Administrateurs de la plateforme (ue13_superadmins) : créent les établissements et
--    nomment leurs administrateurs ; ils ne lisent PAS les données des élèves (RGPD).
--  • Les données existantes sont rattachées à l'établissement « principal ».
-- =====================================================================================

-- -------------------------------------------------------------------------------------
-- 1. Établissements et administrateurs de la plateforme
-- -------------------------------------------------------------------------------------
create table if not exists ue13_etablissements (
  id text primary key,
  nom text not null,
  ville text,
  actif boolean not null default true,
  cree_le timestamptz not null default now()
);
create table if not exists ue13_superadmins (email text primary key);
-- Stockage des documents : quota (Mo) fixé par la plateforme, service choisi par l'établissement
alter table ue13_etablissements add column if not exists quota_mo integer not null default 200 check (quota_mo >= 0);
alter table ue13_etablissements add column if not exists stockage text not null default 'supabase'
  check (stockage in ('supabase', 'lien', 'google_drive', 'onedrive', 'dropbox'));

insert into ue13_superadmins (email) values ('ayamdi@gmail.com') on conflict do nothing;
insert into ue13_etablissements (id, nom) values ('principal', 'Mon établissement') on conflict do nothing;

-- -------------------------------------------------------------------------------------
-- 2. Rattachement des comptes et des fiches à un établissement
-- -------------------------------------------------------------------------------------
alter table ue13_comptes add column if not exists etablissement_id text not null default 'principal' references ue13_etablissements (id);
alter table ue13_objets  add column if not exists etablissement_id text not null default 'principal' references ue13_etablissements (id);
alter table ue13_comptes alter column etablissement_id drop default;
alter table ue13_objets  alter column etablissement_id drop default;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'ue13_comptes_pk_etab') then
    alter table ue13_comptes drop constraint if exists ue13_comptes_pkey;
    alter table ue13_comptes add constraint ue13_comptes_pk_etab primary key (etablissement_id, type, ref_id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'ue13_objets_pk_etab') then
    alter table ue13_objets drop constraint if exists ue13_objets_pkey;
    alter table ue13_objets add constraint ue13_objets_pk_etab primary key (etablissement_id, collection, id);
  end if;
end $$;

-- une adresse e-mail est unique dans un établissement (mais peut exister dans plusieurs)
drop index if exists ue13_comptes_email;
create unique index if not exists ue13_comptes_email_etab on ue13_comptes (etablissement_id, lower(email));
create index if not exists ue13_comptes_email_tous on ue13_comptes (lower(email));
create index if not exists ue13_objets_etab_etudiant on ue13_objets (etablissement_id, etudiant_ref);
create index if not exists ue13_objets_etab_tuteur on ue13_objets (etablissement_id, tuteur_ref);

-- -------------------------------------------------------------------------------------
-- 3. Suppression des anciennes règles (mono-établissement)
-- -------------------------------------------------------------------------------------
drop policy if exists comptes_lecture on ue13_comptes;
drop policy if exists comptes_admin on ue13_comptes;
drop policy if exists comptes_equipe_insert on ue13_comptes;
drop policy if exists comptes_equipe_update on ue13_comptes;
drop policy if exists objets_equipe on ue13_objets;
drop policy if exists objets_communs on ue13_objets;
drop policy if exists objets_eleve_lecture on ue13_objets;
drop policy if exists objets_eleve_modif on ue13_objets;
drop policy if exists objets_eleve_ajout on ue13_objets;
drop policy if exists objets_eleve_suppr on ue13_objets;
drop policy if exists objets_tuteur_lecture on ue13_objets;
drop policy if exists objets_tuteur_modif on ue13_objets;
drop function if exists ue13_moi();
drop function if exists ue13_est_equipe();
drop function if exists ue13_est_admin();
drop function if exists ue13_ref(text);
drop function if exists ue13_tuteurs_de(text);
drop function if exists ue13_eleves_de(text);
drop function if exists ue13_connexion();

-- -------------------------------------------------------------------------------------
-- 4. Fonctions d'identité par établissement (security definer : pas de récursion RLS)
-- -------------------------------------------------------------------------------------
create or replace function ue13_est_superadmin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from ue13_superadmins where lower(email) = ue13_email())
$$;

-- comptes actifs de l'utilisateur connecté, dans des établissements actifs
create or replace function ue13_mes_comptes()
returns table (etablissement_id text, etablissement_nom text, type text, ref_id text, admin boolean)
language sql stable security definer set search_path = public as $$
  select c.etablissement_id, e.nom, c.type, c.ref_id, c.admin
  from ue13_comptes c join ue13_etablissements e on e.id = c.etablissement_id
  where lower(c.email) = ue13_email() and c.actif and e.actif
  order by e.nom
$$;

create or replace function ue13_moi(etab text) returns setof ue13_comptes
language sql stable security definer set search_path = public as $$
  select c.* from ue13_comptes c join ue13_etablissements e on e.id = c.etablissement_id
  where c.etablissement_id = etab and lower(c.email) = ue13_email() and c.actif and e.actif limit 1
$$;

create or replace function ue13_est_equipe(etab text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from ue13_moi(etab) m where m.type = 'enseignant')
$$;

create or replace function ue13_est_admin(etab text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from ue13_moi(etab) m where m.admin)
$$;

create or replace function ue13_ref(etab text, t text) returns text
language sql stable security definer set search_path = public as $$
  select m.ref_id from ue13_moi(etab) m where m.type = t
$$;

create or replace function ue13_tuteurs_de(etab text, etu text) returns setof text
language sql stable security definer set search_path = public as $$
  select tuteur_ref from ue13_objets
  where etablissement_id = etab and collection = 'stages' and etudiant_ref = etu and tuteur_ref is not null
$$;

create or replace function ue13_eleves_de(etab text, tut text) returns setof text
language sql stable security definer set search_path = public as $$
  select etudiant_ref from ue13_objets
  where etablissement_id = etab and collection = 'stages' and tuteur_ref = tut and etudiant_ref is not null
$$;

create or replace function ue13_connexion(etab text) returns void
language sql security definer set search_path = public as $$
  update ue13_comptes set derniere_connexion = now()
  where etablissement_id = etab and lower(email) = ue13_email() and actif
$$;

-- Statistiques agrégées par établissement, pour la console plateforme (aucune donnée nominative)
create or replace function ue13_stats_etablissements()
returns table (etablissement_id text, enseignants bigint, etudiants bigint, tuteurs bigint, admins bigint, derniere_activite timestamptz)
language sql stable security definer set search_path = public as $$
  select e.id,
    count(*) filter (where c.type = 'enseignant'), count(*) filter (where c.type = 'etudiant'),
    count(*) filter (where c.type = 'tuteur'), count(*) filter (where c.admin and c.actif),
    max(c.derniere_connexion)
  from ue13_etablissements e left join ue13_comptes c on c.etablissement_id = e.id
  where ue13_est_superadmin()
  group by e.id
$$;

grant execute on function ue13_est_superadmin(), ue13_mes_comptes(), ue13_moi(text), ue13_est_equipe(text),
  ue13_est_admin(text), ue13_ref(text, text), ue13_tuteurs_de(text, text), ue13_eleves_de(text, text),
  ue13_connexion(text), ue13_stats_etablissements() to ue13_app;

-- -------------------------------------------------------------------------------------
-- 5. Règles d'accès — établissements et administrateurs de la plateforme
-- -------------------------------------------------------------------------------------
alter table ue13_etablissements enable row level security;
alter table ue13_superadmins enable row level security;

drop policy if exists etab_lecture on ue13_etablissements;
create policy etab_lecture on ue13_etablissements for select to ue13_app
  using (ue13_est_superadmin() or exists (select 1 from ue13_moi(id)));
drop policy if exists etab_plateforme on ue13_etablissements;
create policy etab_plateforme on ue13_etablissements for all to ue13_app
  using (ue13_est_superadmin()) with check (ue13_est_superadmin());
-- l'administrateur d'un établissement peut en modifier le nom et la ville
drop policy if exists etab_admin_modif on ue13_etablissements;
create policy etab_admin_modif on ue13_etablissements for update to ue13_app
  using (ue13_est_admin(id)) with check (ue13_est_admin(id));

drop policy if exists superadmins_lecture on ue13_superadmins;
create policy superadmins_lecture on ue13_superadmins for select to ue13_app using (ue13_est_superadmin());

-- un administrateur d'établissement ne peut pas activer/désactiver son établissement
create or replace function ue13_garde_etablissement() returns trigger language plpgsql as $$
begin
  -- (éditeur SQL / clé serveur : pas d'utilisateur connecté, modification libre)
  if ue13_email() <> '' and not ue13_est_superadmin() then
    new.actif := old.actif;       -- seule la plateforme active / désactive
    new.quota_mo := old.quota_mo; -- et fixe le quota de stockage
  end if;
  new.id := old.id;
  return new;
end $$;
drop trigger if exists trg_ue13_garde_etablissement on ue13_etablissements;
create trigger trg_ue13_garde_etablissement before update on ue13_etablissements
  for each row execute function ue13_garde_etablissement();

-- -------------------------------------------------------------------------------------
-- 6. Règles d'accès — comptes
-- -------------------------------------------------------------------------------------
create policy comptes_lecture on ue13_comptes for select to ue13_app
  using (lower(email) = ue13_email() or ue13_est_equipe(etablissement_id));
create policy comptes_admin on ue13_comptes for all to ue13_app
  using (ue13_est_admin(etablissement_id)) with check (ue13_est_admin(etablissement_id));
create policy comptes_equipe_insert on ue13_comptes for insert to ue13_app
  with check (ue13_est_equipe(etablissement_id) and type in ('etudiant', 'tuteur') and not admin);
create policy comptes_equipe_update on ue13_comptes for update to ue13_app
  using (ue13_est_equipe(etablissement_id) and type in ('etudiant', 'tuteur'))
  with check (ue13_est_equipe(etablissement_id) and type in ('etudiant', 'tuteur') and not admin);
-- plateforme : gestion des comptes enseignants (nomination des administrateurs) uniquement
drop policy if exists comptes_plateforme on ue13_comptes;
create policy comptes_plateforme on ue13_comptes for all to ue13_app
  using (ue13_est_superadmin() and type = 'enseignant') with check (ue13_est_superadmin() and type = 'enseignant');

-- Garde-fou : au moins un administrateur actif PAR établissement
create or replace function ue13_garde_admin() returns trigger language plpgsql as $$
begin
  if (tg_op = 'DELETE' and old.admin and old.actif)
     or (tg_op = 'UPDATE' and old.admin and old.actif and not (new.admin and new.actif)) then
    if not exists (select 1 from ue13_comptes
                   where etablissement_id = old.etablissement_id and admin and actif
                     and not (type = old.type and ref_id = old.ref_id)) then
      raise exception 'Impossible : il doit rester au moins un administrateur actif dans l''établissement.';
    end if;
  end if;
  return coalesce(new, old);
end $$;

-- -------------------------------------------------------------------------------------
-- 7. Règles d'accès — données (toujours dans l'établissement de la ligne)
-- -------------------------------------------------------------------------------------
create policy objets_equipe on ue13_objets for all to ue13_app
  using (ue13_est_equipe(etablissement_id)) with check (ue13_est_equipe(etablissement_id));

create policy objets_communs on ue13_objets for select to ue13_app
  using (collection in ('config', 'enseignants', 'guides') and exists (select 1 from ue13_moi(etablissement_id)));

create policy objets_eleve_lecture on ue13_objets for select to ue13_app
  using (
    (etudiant_ref is not null and etudiant_ref = ue13_ref(etablissement_id, 'etudiant'))
    or (collection = 'tuteurs' and id in (select ue13_tuteurs_de(etablissement_id, ue13_ref(etablissement_id, 'etudiant'))))
  );
create policy objets_eleve_modif on ue13_objets for update to ue13_app
  using (collection in ('etudiants', 'stages', 'candidatures') and etudiant_ref = ue13_ref(etablissement_id, 'etudiant'))
  with check (collection in ('etudiants', 'stages', 'candidatures') and etudiant_ref = ue13_ref(etablissement_id, 'etudiant'));
create policy objets_eleve_ajout on ue13_objets for insert to ue13_app
  with check (collection = 'candidatures' and etudiant_ref = ue13_ref(etablissement_id, 'etudiant'));
create policy objets_eleve_suppr on ue13_objets for delete to ue13_app
  using (collection = 'candidatures' and etudiant_ref = ue13_ref(etablissement_id, 'etudiant'));

create policy objets_tuteur_lecture on ue13_objets for select to ue13_app
  using (
    (tuteur_ref is not null and tuteur_ref = ue13_ref(etablissement_id, 'tuteur'))
    or (collection = 'etudiants' and id in (select ue13_eleves_de(etablissement_id, ue13_ref(etablissement_id, 'tuteur'))))
  );
create policy objets_tuteur_modif on ue13_objets for update to ue13_app
  using (collection in ('stages', 'tuteurs') and tuteur_ref = ue13_ref(etablissement_id, 'tuteur'))
  with check (collection in ('stages', 'tuteurs') and tuteur_ref = ue13_ref(etablissement_id, 'tuteur'));

-- plateforme : création de la fiche enseignant du premier administrateur (rien d'autre)
drop policy if exists objets_plateforme on ue13_objets;
create policy objets_plateforme on ue13_objets for insert to ue13_app
  with check (ue13_est_superadmin() and collection = 'enseignants');

-- Protection des champs (version multi-établissements)
create or replace function ue13_avant_ecriture() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.maj_le := now();
  new.maj_par := ue13_email();
  if tg_op = 'UPDATE' then
    new.etablissement_id := old.etablissement_id;   -- une fiche ne change jamais d'établissement
    if not ue13_est_equipe(old.etablissement_id) then
      new.etudiant_ref := old.etudiant_ref;
      new.tuteur_ref := old.tuteur_ref;
      if ue13_ref(old.etablissement_id, 'etudiant') is not null then
        if new.collection = 'etudiants' then
          new.data := ue13_proteger(old.data, new.data,
            array['id', 'nom', 'prenom', 'email', 'promo', 'statutInscription', 'tuteurPedagogiqueId']);
        elsif new.collection = 'stages' then
          new.data := ue13_autoriser(old.data, new.data, array['conventionDoc']);
        end if;
      elsif ue13_ref(old.etablissement_id, 'tuteur') is not null then
        if new.collection = 'stages' then
          new.data := ue13_autoriser(old.data, new.data,
            array['conventionDoc', 'attestation', 'evaluation', 'visaConfidentialite', 'visaConfidentialiteDate', 'pointMiParcours']);
        elsif new.collection = 'tuteurs' then
          new.data := ue13_autoriser(old.data, new.data, array['dernierAcces']);
        end if;
      end if;
    end if;
  end if;
  return new;
end $$;

-- ▼▼▼ supabase/signature.sql ▼▼▼
-- =====================================================================================
-- Pilotage UE 13 — Signature électronique simple des conventions de stage
-- À exécuter une fois dans Supabase > SQL Editor, APRÈS multi-etablissements.sql
-- et documents.sql. Script ré-exécutable.
--
-- Ce que fait la base, indépendamment du navigateur :
--   1. fige le texte de la convention à la première signature et calcule son
--      empreinte SHA-256 ; ensuite ni le texte ni les signatures ne peuvent changer ;
--   2. vérifie que chaque signature est apposée par la bonne personne
--      (élève du stage, tuteur du stage, enseignant de l'établissement) et dans l'ordre ;
--   3. impose l'horodatage serveur, l'e-mail authentifié et l'adresse IP ;
--   4. inscrit chaque signature dans un journal que personne ne peut modifier ni effacer
--      (il survit même à l'annulation de la convention).
-- =====================================================================================

-- 1. Journal des signatures (preuve) -------------------------------------------------
create table if not exists ue13_signatures (
  id bigint generated always as identity primary key,
  etablissement_id text not null references ue13_etablissements (id),
  stage_id text not null,
  reference text not null,
  role text not null check (role in ('etudiant', 'tuteur', 'etablissement')),
  nom text not null,
  qualite text,
  email text not null,
  ip text,
  user_agent text,
  signe_le timestamptz not null default now(),
  empreinte_document text not null,
  empreinte_signature text not null,
  contenu_signe text not null
);
create index if not exists ue13_signatures_stage on ue13_signatures (etablissement_id, stage_id);
alter table ue13_signatures enable row level security;
drop policy if exists signatures_lecture on ue13_signatures;
create policy signatures_lecture on ue13_signatures for select to ue13_app
  using (ue13_est_equipe(etablissement_id));
-- Aucune politique d'écriture : seul le déclencheur (security definer) y ajoute des lignes.
revoke insert, update, delete, truncate on ue13_signatures from ue13_anon, ue13_app;

create or replace function ue13_sha256(t text) returns text language sql immutable as $$
  select encode(sha256(convert_to(t, 'UTF8')), 'hex')
$$;

-- 2. Contrôle des signatures d'une fiche « stages » ----------------------------------
create or replace function ue13_signatures_convention(etab text, stage_id text, etu_ref text, tut_ref text, ancien jsonb, nouveau jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  a jsonb := ancien -> 'conventionDoc';
  n jsonb := nouveau -> 'conventionDoc';
  sa jsonb := coalesce(a -> 'signatures', '{}'::jsonb);
  sn jsonb;
  ordre text[] := array['etudiant', 'tuteur', 'etablissement'];
  r text; i int; sig jsonb; prec text; doc text; contenu text;
  hdr json; ip text; ua text; horodatage text; courriel text; emp text;
begin
  if a is not null and jsonb_typeof(a) <> 'object' then a := null; sa := '{}'::jsonb; end if;
  if n is null or jsonb_typeof(n) <> 'object' then
    -- suppression / annulation : réservée à l'équipe dès qu'une signature existe
    if a is not null and sa <> '{}'::jsonb and not ue13_est_equipe(etab) then
      raise exception 'Convention signée : seule l''équipe pédagogique peut l''annuler';
    end if;
    return nouveau;
  end if;
  sn := coalesce(n -> 'signatures', '{}'::jsonb);
  if jsonb_typeof(sn) <> 'object' then sn := '{}'::jsonb; end if;

  if sa <> '{}'::jsonb then
    -- déjà signée : texte et métadonnées figés, signatures existantes conservées à l'identique
    n := a || jsonb_build_object('signatures', (sn - array(select jsonb_object_keys(sa))) || sa);
    if a ->> 'empreinteDoc' is null and nouveau -> 'conventionDoc' ->> 'contenuFige' is not null then
      -- convention signée avant la mise en place : on accepte de figer le texte maintenant
      n := n || jsonb_build_object('contenuFige', nouveau -> 'conventionDoc' -> 'contenuFige');
    end if;
  end if;
  sn := n -> 'signatures';

  for i in 1 .. 3 loop
    r := ordre[i];
    continue when not (sn ? r) or (sa ? r);
    -- nouvelle signature pour le rôle r
    if i > 1 and not (sa ? ordre[i - 1]) then
      raise exception 'Ordre de signature non respecté (% avant %)', ordre[i - 1], r;
    end if;
    if (r = 'etudiant' and (etu_ref is null or ue13_ref(etab, 'etudiant') is distinct from etu_ref))
       or (r = 'tuteur' and (tut_ref is null or ue13_ref(etab, 'tuteur') is distinct from tut_ref))
       or (r = 'etablissement' and not ue13_est_equipe(etab)) then
      raise exception 'Signature « % » réservée au signataire concerné', r;
    end if;
    sig := sn -> r;
    if coalesce(trim(sig ->> 'nom'), '') = '' then raise exception 'Nom du signataire manquant'; end if;
    courriel := ue13_email();
    if courriel = '' then raise exception 'Signataire non authentifié'; end if;

    if sa = '{}'::jsonb or a ->> 'empreinteDoc' is null then
      contenu := n ->> 'contenuFige';
      if coalesce(contenu, '') = '' then raise exception 'Texte de la convention absent : signature impossible'; end if;
      doc := ue13_sha256(contenu);
      n := n || jsonb_build_object('empreinteDoc', doc);
    else
      contenu := a ->> 'contenuFige';
      doc := a ->> 'empreinteDoc';
    end if;
    if sig ->> 'empreinteDoc' is distinct from doc then
      raise exception 'Le texte de la convention a changé depuis son affichage : rechargez la page avant de signer';
    end if;

    prec := case when i = 1 then doc else coalesce(sn -> ordre[i - 1] ->> 'empreinte', doc) end;
    begin hdr := nullif(current_setting('request.headers', true), '')::json; exception when others then hdr := null; end;
    ip := nullif(trim(split_part(coalesce(hdr ->> 'cf-connecting-ip', hdr ->> 'x-forwarded-for', hdr ->> 'x-real-ip', ''), ',', 1)), '');
    ua := left(hdr ->> 'user-agent', 300);
    horodatage := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
    emp := ue13_sha256(concat_ws('|', prec, r, sig ->> 'nom', courriel, horodatage));
    sig := sig || jsonb_build_object('date', horodatage, 'email', courriel, 'ip', ip, 'empreinteDoc', doc, 'empreinte', emp, 'horodatageServeur', true);
    n := jsonb_set(n, array['signatures', r], sig);
    sn := n -> 'signatures';
    insert into ue13_signatures (etablissement_id, stage_id, reference, role, nom, qualite, email, ip, user_agent, empreinte_document, empreinte_signature, contenu_signe)
    values (etab, stage_id, coalesce(n ->> 'reference', ''), r, sig ->> 'nom', sig ->> 'qualite', courriel, ip, ua, doc, emp, contenu);
    sa := sa || jsonb_build_object(r, sig);  -- une seule nouvelle signature par rôle et par écriture
  end loop;

  -- toute autre « signature » (rôle inconnu) est ignorée
  n := jsonb_set(n, '{signatures}', (select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) from jsonb_each(n -> 'signatures') e(k, v) where k = any(ordre)));
  return jsonb_set(nouveau, '{conventionDoc}', n);
end $$;

-- 3. Déclencheur d'écriture (version multi-établissements + signatures) --------------
create or replace function ue13_avant_ecriture() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.maj_le := now();
  new.maj_par := ue13_email();
  if tg_op = 'UPDATE' then
    new.etablissement_id := old.etablissement_id;   -- une fiche ne change jamais d'établissement
    if not ue13_est_equipe(old.etablissement_id) then
      new.etudiant_ref := old.etudiant_ref;
      new.tuteur_ref := old.tuteur_ref;
      if ue13_ref(old.etablissement_id, 'etudiant') is not null then
        if new.collection = 'etudiants' then
          new.data := ue13_proteger(old.data, new.data,
            array['id', 'nom', 'prenom', 'email', 'promo', 'statutInscription', 'tuteurPedagogiqueId']);
        elsif new.collection = 'stages' then
          new.data := ue13_autoriser(old.data, new.data, array['conventionDoc']);
        end if;
      elsif ue13_ref(old.etablissement_id, 'tuteur') is not null then
        if new.collection = 'stages' then
          new.data := ue13_autoriser(old.data, new.data,
            array['conventionDoc', 'attestation', 'evaluation', 'visaConfidentialite', 'visaConfidentialiteDate', 'pointMiParcours']);
        elsif new.collection = 'tuteurs' then
          new.data := ue13_autoriser(old.data, new.data, array['dernierAcces']);
        end if;
      end if;
    end if;
  end if;
  if new.collection = 'stages' and tg_op = 'INSERT' then
    -- INSERT … ON CONFLICT : si la fiche existe, le contrôle se fera dans le déclencheur UPDATE qui suit
    if not exists (select 1 from ue13_objets o where o.etablissement_id = new.etablissement_id and o.collection = 'stages' and o.id = new.id)
       and jsonb_typeof(new.data -> 'conventionDoc') = 'object' then
      -- fiche nouvelle : aucune signature ne peut être créée d'avance
      new.data := jsonb_set(new.data, '{conventionDoc}', (new.data -> 'conventionDoc') - 'empreinteDoc' || '{"signatures": {}}'::jsonb);
    end if;
  elsif new.collection = 'stages' then
    new.data := ue13_signatures_convention(new.etablissement_id, new.id,
      old.etudiant_ref, old.tuteur_ref, old.data, new.data);
  end if;
  return new;
end $$;

-- ▼▼▼ neon/10-documents.sql ▼▼▼
-- =====================================================================================
-- Pilotage UE 13 — Base Neon : dépôt des documents (fichiers dans Vercel Blob, privé)
-- À exécuter APRÈS supabase/signature.sql. Script idempotent (relançable).
-- -------------------------------------------------------------------------------------
-- Les fichiers sont dans un espace Vercel Blob PRIVÉ ; la base tient le registre
-- ue13_fichiers (chemin, taille…) qui remplace storage.objects de Supabase.
-- Mêmes garde-fous qu'avant :
--   • PDF, JPEG ou PNG, 5 Mo maximum par fichier (vérifié par le serveur ET par la base) ;
--   • quota par établissement (ue13_etablissements.quota_mo) : au-delà, dépôt refusé ;
--   • dépôt possible seulement si l'établissement a choisi le stockage intégré ;
--   • chemin : <etab>/<eleve>/<categorie>/<fichier>.
-- Droits : équipe = tout son établissement ; élève = son dossier ; tuteur = dossier de ses
-- stagiaires (lecture + dépôt). Le serveur n'ouvre ou ne supprime un fichier dans Blob
-- qu'après avoir lu sa ligne ici sous l'identité de l'utilisateur (règles RLS).
-- =====================================================================================

create table if not exists ue13_fichiers (
  chemin text primary key,
  etablissement_id text not null references ue13_etablissements(id) on delete cascade,
  eleve_ref text not null,
  categorie text not null,
  nom text not null,
  type_mime text not null check (type_mime in ('application/pdf', 'image/jpeg', 'image/png')),
  taille bigint not null check (taille > 0 and taille <= 5242880),
  url_blob text not null,
  depose_par text not null default lower(coalesce(ue13_auth.jwt() ->> 'email', '')),
  depose_le timestamptz not null default now(),
  constraint chemin_coherent check (split_part(chemin, '/', 1) = etablissement_id and split_part(chemin, '/', 2) = eleve_ref)
);
create index if not exists ue13_fichiers_etab on ue13_fichiers (etablissement_id);

-- Volume occupé par un établissement (octets) — visible par ses membres et par la plateforme
create or replace function ue13_usage_stockage(etab text) returns bigint
language sql stable security definer set search_path = public as $$
  select coalesce(sum(f.taille), 0)::bigint
  from ue13_fichiers f
  where f.etablissement_id = etab
    and (exists (select 1 from ue13_moi(etab)) or ue13_est_superadmin())
$$;

create or replace function ue13_peut_lire_doc(etab text, eleve text) returns boolean
language sql stable security definer set search_path = public as $$
  select ue13_est_equipe(etab)
    or eleve = ue13_ref(etab, 'etudiant')
    or eleve in (select ue13_eleves_de(etab, ue13_ref(etab, 'tuteur')))
$$;

-- taille_ajoutee : taille du fichier à déposer (le quota doit rester respecté APRÈS le dépôt)
create or replace function ue13_peut_deposer_doc(etab text, eleve text, taille_ajoutee bigint default 0) returns boolean
language sql stable security definer set search_path = public as $$
  select ue13_peut_lire_doc(etab, eleve)
    and exists (
      select 1 from ue13_etablissements e
      where e.id = etab and e.actif and e.stockage = 'supabase'
        and ue13_usage_stockage(etab) + coalesce(taille_ajoutee, 0) <= e.quota_mo::bigint * 1024 * 1024
    )
$$;
drop function if exists ue13_peut_deposer_doc(text, text);

grant execute on function ue13_usage_stockage(text), ue13_peut_lire_doc(text, text), ue13_peut_deposer_doc(text, text, bigint) to ue13_app;

alter table ue13_fichiers enable row level security;

drop policy if exists fichiers_lecture on ue13_fichiers;
create policy fichiers_lecture on ue13_fichiers for select to ue13_app
  using (ue13_peut_lire_doc(etablissement_id, eleve_ref));

drop policy if exists fichiers_depot on ue13_fichiers;
create policy fichiers_depot on ue13_fichiers for insert to ue13_app
  with check (ue13_peut_deposer_doc(etablissement_id, eleve_ref, taille)
    and depose_par = lower(coalesce(ue13_auth.jwt() ->> 'email', '')));

-- Suppression (remplacement d'un CV, d'une version de rapport…) : équipe ou élève propriétaire
drop policy if exists fichiers_suppression on ue13_fichiers;
create policy fichiers_suppression on ue13_fichiers for delete to ue13_app
  using (ue13_est_equipe(etablissement_id) or eleve_ref = ue13_ref(etablissement_id, 'etudiant'));

grant select, insert, delete on ue13_fichiers to ue13_app;

-- ▼▼▼ neon/20-droits.sql ▼▼▼
-- =====================================================================================
-- Pilotage UE 13 — Base Neon : droits du rôle « ue13_app » (à exécuter EN DERNIER)
-- Sur Supabase ces droits existent d'office ; sur Neon il faut les donner explicitement.
-- Les règles RLS de chaque table décident ensuite, ligne par ligne, de ce qui est permis.
-- Les tables de Better Auth (user, session, account, verification, rateLimit) ne sont
-- volontairement PAS accessibles à ce rôle : seul le serveur de l'application les lit.
-- =====================================================================================
grant select, insert, update, delete on ue13_objets, ue13_comptes, ue13_etablissements to ue13_app;
grant select on ue13_superadmins, ue13_signatures to ue13_app;
grant select, insert, delete on ue13_fichiers to ue13_app;
-- Sécurité : aucune table sans RLS ne doit être lisible par le rôle applicatif
revoke all on all tables in schema public from ue13_anon;

-- ▼▼▼ neon/30-parametrage.sql ▼▼▼
-- =====================================================================================
-- SupStage — Paramétrage des règles du diplôme (à exécuter APRÈS installation-complete.sql ;
-- le script peut être relancé sans risque).
--   * ue13_referentiel : règles de référence tenues par l'administrateur de la plateforme
--     (semaines, pages, durée de l'oral, gratification…). Une seule ligne « national » ;
--     les valeurs absentes reprennent celles inscrites dans le code de l'application.
--   * ue13_etablissements.derogations : résumé des écarts choisis par un établissement,
--     écrit par son administrateur et lu par la console plateforme.
-- =====================================================================================
create table if not exists ue13_referentiel (
  id text primary key check (id = 'national'),
  regles jsonb not null default '{}'::jsonb check (jsonb_typeof(regles) = 'object'),
  maj_le timestamptz not null default now(),
  maj_par text
);
insert into ue13_referentiel (id) values ('national') on conflict do nothing;

alter table ue13_referentiel enable row level security;
-- tout utilisateur connecté lit le référentiel ; seule la plateforme le modifie
drop policy if exists referentiel_lecture on ue13_referentiel;
create policy referentiel_lecture on ue13_referentiel for select to ue13_app using (true);
drop policy if exists referentiel_plateforme on ue13_referentiel;
create policy referentiel_plateforme on ue13_referentiel for update to ue13_app
  using (ue13_est_superadmin()) with check (ue13_est_superadmin());

create or replace function ue13_horodater_referentiel() returns trigger language plpgsql as $$
begin
  new.maj_le := now();
  new.maj_par := nullif(ue13_email(), '');
  new.id := old.id;
  return new;
end $$;
drop trigger if exists trg_ue13_horodater_referentiel on ue13_referentiel;
create trigger trg_ue13_horodater_referentiel before update on ue13_referentiel
  for each row execute function ue13_horodater_referentiel();

alter table ue13_etablissements add column if not exists derogations jsonb not null default '{}'::jsonb;

grant select, update on ue13_referentiel to ue13_app;

-- ▼▼▼ neon/40-devoirs-cloud.sql ▼▼▼
-- =====================================================================================
-- SupStage — Base Neon : cours enregistrés + dossier Google Drive / OneDrive par devoir
-- À exécuter APRÈS neon/30-parametrage.sql. Script idempotent (relançable).
-- -------------------------------------------------------------------------------------
-- 1. Les séquences du module « Cours UE 13 » deviennent des fiches de ue13_objets
--    (collection « cours ») : jusqu'ici elles n'étaient pas enregistrées en ligne.
--    L'équipe les modifie ; tout membre de l'établissement (élèves compris) les lit.
-- 2. Liaison Drive / OneDrive d'un enseignant (jeton de renouvellement CHIFFRÉ par le
--    serveur), dossier créé pour chaque devoir et fichiers déposés par les élèves.
--    Ces trois tables ne sont lisibles QUE par le serveur (aucun droit pour ue13_app) :
--    le serveur vérifie lui-même l'identité (équipe ou élève) avant chaque opération.
-- =====================================================================================

-- 1. Collection « cours »
alter table ue13_objets drop constraint if exists ue13_objets_collection_check;
alter table ue13_objets add constraint ue13_objets_collection_check check (collection in
  ('config', 'enseignants', 'tuteurs', 'etudiants', 'stages', 'candidatures', 'soutenances', 'guides', 'imports', 'cours'));

drop policy if exists objets_communs on ue13_objets;
create policy objets_communs on ue13_objets for select to ue13_app
  using (collection in ('config', 'enseignants', 'guides', 'cours') and exists (select 1 from ue13_moi(etablissement_id)));

-- 2. Liaison du compte Google / Microsoft d'un enseignant (un par service et par établissement)
create table if not exists ue13_liaisons_cloud (
  etablissement_id text not null references ue13_etablissements(id) on delete cascade,
  email text not null,                       -- adresse SupStage de l'enseignant
  service text not null check (service in ('google_drive', 'onedrive')),
  compte text,                               -- adresse du compte Google / Microsoft relié
  jeton text not null,                       -- jeton de renouvellement chiffré (AES-256-GCM)
  racine_id text,                            -- dossier « SupStage » dans son Drive / OneDrive
  lie_le timestamptz not null default now(),
  primary key (etablissement_id, email, service)
);

-- Dossier créé pour un devoir (clé : id de la séance)
create table if not exists ue13_dossiers_devoirs (
  etablissement_id text not null references ue13_etablissements(id) on delete cascade,
  seance_id text not null,
  service text not null check (service in ('google_drive', 'onedrive')),
  proprietaire text not null,                -- adresse SupStage de l'enseignant propriétaire
  dossier_id text not null,
  dossier_url text,
  cree_le timestamptz not null default now(),
  primary key (etablissement_id, seance_id)
);

-- Fichier déposé par un élève (le dernier dépôt remplace le précédent)
create table if not exists ue13_rendus_cloud (
  etablissement_id text not null,
  seance_id text not null,
  eleve_ref text not null,
  nom text not null,
  taille bigint not null check (taille > 0 and taille <= 20971520),
  type_mime text,
  session_url text,                          -- envoi en cours (adresse de reprise du service)
  fichier_id text,                           -- renseigné une fois l'envoi terminé
  depose_le timestamptz not null default now(),
  primary key (etablissement_id, seance_id, eleve_ref),
  foreign key (etablissement_id, seance_id) references ue13_dossiers_devoirs (etablissement_id, seance_id) on delete cascade
);

alter table ue13_liaisons_cloud enable row level security;
alter table ue13_dossiers_devoirs enable row level security;
alter table ue13_rendus_cloud enable row level security;
revoke all on ue13_liaisons_cloud, ue13_dossiers_devoirs, ue13_rendus_cloud from ue13_app, ue13_anon;

-- ▼▼▼ neon/41-services-enseignant.sql ▼▼▼
-- Dossiers de devoirs : choix du service PAR ENSEIGNANT et ajout du Nuage apps.education.fr.
-- À exécuter une fois après 40-devoirs-cloud.sql (idempotent : peut être relancé sans risque).
--   • l'établissement choisit les services autorisés (réglage « devoirs » des paramètres) ;
--   • chaque enseignant relie celui qu'il préfère : sa liaison « active » reçoit ses nouveaux
--     dossiers ; ses autres liaisons restent pour ouvrir les rendus des anciens devoirs ;
--   • Nuage (Nextcloud) : adresse du serveur + identifiant ; le mot de passe d'application est
--     chiffré dans la colonne jeton, comme les jetons Google / Microsoft.

alter table ue13_liaisons_cloud add column if not exists actif boolean not null default true;
alter table ue13_liaisons_cloud add column if not exists serveur text;      -- Nuage : https://nuageXX.apps.education.fr
alter table ue13_liaisons_cloud add column if not exists utilisateur text;  -- Nuage : identifiant WebDAV

alter table ue13_liaisons_cloud drop constraint if exists ue13_liaisons_cloud_service_check;
alter table ue13_liaisons_cloud add constraint ue13_liaisons_cloud_service_check check (service in ('google_drive', 'onedrive', 'nuage'));
alter table ue13_dossiers_devoirs drop constraint if exists ue13_dossiers_devoirs_service_check;
alter table ue13_dossiers_devoirs add constraint ue13_dossiers_devoirs_service_check check (service in ('google_drive', 'onedrive', 'nuage'));

-- Une seule liaison active par enseignant (les liaisons existantes : la plus récente)
update ue13_liaisons_cloud l set actif = false
 where actif and exists (select 1 from ue13_liaisons_cloud m where m.etablissement_id = l.etablissement_id and m.email = l.email
   and m.service <> l.service and m.actif and (m.lie_le > l.lie_le or (m.lie_le = l.lie_le and m.service > l.service)));
create unique index if not exists ue13_liaisons_cloud_active on ue13_liaisons_cloud (etablissement_id, email) where actif;

-- ▼▼▼ neon/42-rapport-word.sql ▼▼▼
-- Rapport de stage : dépôt en Word ou OpenDocument en plus du PDF.
-- À exécuter une fois après 41-services-enseignant.sql (idempotent : peut être relancé sans risque).
--   • les formats Word (.docx, .doc) et OpenDocument (.odt) sont acceptés pour la catégorie
--     « rapport » seulement ; CV, lettres, attestations… restent en PDF, JPEG ou PNG ;
--   • la limite de 5 Mo par fichier ne change pas (au-delà : lien de partage).

alter table ue13_fichiers drop constraint if exists ue13_fichiers_type_mime_check;
alter table ue13_fichiers add constraint ue13_fichiers_type_mime_check check (
  type_mime in ('application/pdf', 'image/jpeg', 'image/png')
  or (categorie = 'rapport' and type_mime in (
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'application/vnd.oasis.opendocument.text'))
);

-- ▼▼▼ neon/43-rapports-cloud.sql ▼▼▼
-- Rapports de stage déposés dans le Google Drive, le OneDrive ou le Nuage du tuteur pédagogique.
-- À exécuter une fois après 42-rapport-word.sql (idempotent : peut être relancé sans risque).
--   • quand l'étudiant dépose une version (V1, V2, définitive), SupStage l'envoie, au nom de son
--     tuteur pédagogique, dans « SupStage › <promo — année> › Rapports de stage » de son service
--     actif (celui relié pour les devoirs), fichier « NOM Prénom — V1.docx » ;
--   • une nouvelle version du même libellé remplace l'ancienne (mise à la corbeille du service) ;
--   • si le tuteur n'a rien relié, le dépôt se fait comme avant (stockage SupStage ou lien).
-- Table lisible seulement par le serveur, comme ue13_rendus_cloud.

create table if not exists ue13_rapports_cloud (
  etablissement_id text not null references ue13_etablissements(id) on delete cascade,
  eleve_ref text not null,
  version text not null check (version in ('V1', 'V2', 'Définitive')),
  service text not null check (service in ('google_drive', 'onedrive', 'nuage')),
  proprietaire text not null,                -- adresse SupStage du tuteur pédagogique
  dossier_id text not null,
  dossier_url text,
  nom text not null,
  taille bigint not null check (taille > 0 and taille <= 20971520),
  type_mime text,
  session_url text,                          -- envoi en cours
  fichier_id text,                           -- renseigné une fois l'envoi terminé
  ancien_fichier_id text,                    -- version précédente, mise à la corbeille après le nouvel envoi
  depose_le timestamptz not null default now(),
  primary key (etablissement_id, eleve_ref, version)
);
alter table ue13_rapports_cloud enable row level security;
revoke all on ue13_rapports_cloud from ue13_app, ue13_anon;

-- ▼▼▼ neon/44-documents-nuage.sql ▼▼▼
-- SupStage — Documents de l'établissement dans le Nuage apps.education.fr (mode « nuage »)
-- À exécuter une fois dans l'éditeur SQL de Neon AVANT la mise en ligne. Sans risque : ajoute
-- seulement la valeur « nuage » aux modes de stockage autorisés ; rien n'est modifié ni supprimé.
alter table ue13_etablissements drop constraint if exists ue13_etablissements_stockage_check;
alter table ue13_etablissements add constraint ue13_etablissements_stockage_check
  check (stockage in ('supabase', 'lien', 'google_drive', 'onedrive', 'dropbox', 'nuage'));
