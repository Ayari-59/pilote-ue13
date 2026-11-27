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
  ue13_connexion(text), ue13_stats_etablissements() to authenticated;

-- -------------------------------------------------------------------------------------
-- 5. Règles d'accès — établissements et administrateurs de la plateforme
-- -------------------------------------------------------------------------------------
alter table ue13_etablissements enable row level security;
alter table ue13_superadmins enable row level security;

drop policy if exists etab_lecture on ue13_etablissements;
create policy etab_lecture on ue13_etablissements for select to authenticated
  using (ue13_est_superadmin() or exists (select 1 from ue13_moi(id)));
drop policy if exists etab_plateforme on ue13_etablissements;
create policy etab_plateforme on ue13_etablissements for all to authenticated
  using (ue13_est_superadmin()) with check (ue13_est_superadmin());
-- l'administrateur d'un établissement peut en modifier le nom et la ville
drop policy if exists etab_admin_modif on ue13_etablissements;
create policy etab_admin_modif on ue13_etablissements for update to authenticated
  using (ue13_est_admin(id)) with check (ue13_est_admin(id));

drop policy if exists superadmins_lecture on ue13_superadmins;
create policy superadmins_lecture on ue13_superadmins for select to authenticated using (ue13_est_superadmin());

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
create policy comptes_lecture on ue13_comptes for select to authenticated
  using (lower(email) = ue13_email() or ue13_est_equipe(etablissement_id));
create policy comptes_admin on ue13_comptes for all to authenticated
  using (ue13_est_admin(etablissement_id)) with check (ue13_est_admin(etablissement_id));
create policy comptes_equipe_insert on ue13_comptes for insert to authenticated
  with check (ue13_est_equipe(etablissement_id) and type in ('etudiant', 'tuteur') and not admin);
create policy comptes_equipe_update on ue13_comptes for update to authenticated
  using (ue13_est_equipe(etablissement_id) and type in ('etudiant', 'tuteur'))
  with check (ue13_est_equipe(etablissement_id) and type in ('etudiant', 'tuteur') and not admin);
-- plateforme : gestion des comptes enseignants (nomination des administrateurs) uniquement
drop policy if exists comptes_plateforme on ue13_comptes;
create policy comptes_plateforme on ue13_comptes for all to authenticated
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
create policy objets_equipe on ue13_objets for all to authenticated
  using (ue13_est_equipe(etablissement_id)) with check (ue13_est_equipe(etablissement_id));

create policy objets_communs on ue13_objets for select to authenticated
  using (collection in ('config', 'enseignants', 'guides') and exists (select 1 from ue13_moi(etablissement_id)));

create policy objets_eleve_lecture on ue13_objets for select to authenticated
  using (
    (etudiant_ref is not null and etudiant_ref = ue13_ref(etablissement_id, 'etudiant'))
    or (collection = 'tuteurs' and id in (select ue13_tuteurs_de(etablissement_id, ue13_ref(etablissement_id, 'etudiant'))))
  );
create policy objets_eleve_modif on ue13_objets for update to authenticated
  using (collection in ('etudiants', 'stages', 'candidatures') and etudiant_ref = ue13_ref(etablissement_id, 'etudiant'))
  with check (collection in ('etudiants', 'stages', 'candidatures') and etudiant_ref = ue13_ref(etablissement_id, 'etudiant'));
create policy objets_eleve_ajout on ue13_objets for insert to authenticated
  with check (collection = 'candidatures' and etudiant_ref = ue13_ref(etablissement_id, 'etudiant'));
create policy objets_eleve_suppr on ue13_objets for delete to authenticated
  using (collection = 'candidatures' and etudiant_ref = ue13_ref(etablissement_id, 'etudiant'));

create policy objets_tuteur_lecture on ue13_objets for select to authenticated
  using (
    (tuteur_ref is not null and tuteur_ref = ue13_ref(etablissement_id, 'tuteur'))
    or (collection = 'etudiants' and id in (select ue13_eleves_de(etablissement_id, ue13_ref(etablissement_id, 'tuteur'))))
  );
create policy objets_tuteur_modif on ue13_objets for update to authenticated
  using (collection in ('stages', 'tuteurs') and tuteur_ref = ue13_ref(etablissement_id, 'tuteur'))
  with check (collection in ('stages', 'tuteurs') and tuteur_ref = ue13_ref(etablissement_id, 'tuteur'));

-- plateforme : création de la fiche enseignant du premier administrateur (rien d'autre)
drop policy if exists objets_plateforme on ue13_objets;
create policy objets_plateforme on ue13_objets for insert to authenticated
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
