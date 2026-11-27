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
  select lower(coalesce(auth.jwt() ->> 'email', ''))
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
  ue13_tuteurs_de(text), ue13_eleves_de(text), ue13_connexion() to authenticated;

-- -------------------------------------------------------------------------------------
-- 4. Règles d'accès — comptes
-- -------------------------------------------------------------------------------------
alter table ue13_comptes enable row level security;

drop policy if exists comptes_lecture on ue13_comptes;
create policy comptes_lecture on ue13_comptes for select to authenticated
  using (lower(email) = ue13_email() or ue13_est_equipe());

drop policy if exists comptes_admin on ue13_comptes;
create policy comptes_admin on ue13_comptes for all to authenticated
  using (ue13_est_admin()) with check (ue13_est_admin());

-- L'équipe peut créer et modifier les comptes élèves et tuteurs (sans droit admin)
drop policy if exists comptes_equipe_insert on ue13_comptes;
create policy comptes_equipe_insert on ue13_comptes for insert to authenticated
  with check (ue13_est_equipe() and type in ('etudiant', 'tuteur') and not admin);
drop policy if exists comptes_equipe_update on ue13_comptes;
create policy comptes_equipe_update on ue13_comptes for update to authenticated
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
create policy objets_equipe on ue13_objets for all to authenticated
  using (ue13_est_equipe()) with check (ue13_est_equipe());

-- Référentiels lisibles par tout utilisateur connecté et actif
drop policy if exists objets_communs on ue13_objets;
create policy objets_communs on ue13_objets for select to authenticated
  using (collection in ('config', 'enseignants', 'guides') and exists (select 1 from ue13_moi()));

-- Élève : ses données + la fiche de ses tuteurs
drop policy if exists objets_eleve_lecture on ue13_objets;
create policy objets_eleve_lecture on ue13_objets for select to authenticated
  using (
    (etudiant_ref is not null and etudiant_ref = ue13_ref('etudiant'))
    or (collection = 'tuteurs' and id in (select ue13_tuteurs_de(ue13_ref('etudiant'))))
  );
drop policy if exists objets_eleve_modif on ue13_objets;
create policy objets_eleve_modif on ue13_objets for update to authenticated
  using (collection in ('etudiants', 'stages', 'candidatures') and etudiant_ref = ue13_ref('etudiant'))
  with check (collection in ('etudiants', 'stages', 'candidatures') and etudiant_ref = ue13_ref('etudiant'));
drop policy if exists objets_eleve_ajout on ue13_objets;
create policy objets_eleve_ajout on ue13_objets for insert to authenticated
  with check (collection = 'candidatures' and etudiant_ref = ue13_ref('etudiant'));
drop policy if exists objets_eleve_suppr on ue13_objets;
create policy objets_eleve_suppr on ue13_objets for delete to authenticated
  using (collection = 'candidatures' and etudiant_ref = ue13_ref('etudiant'));

-- Tuteur : ses stages, sa fiche, les élèves qu'il encadre
drop policy if exists objets_tuteur_lecture on ue13_objets;
create policy objets_tuteur_lecture on ue13_objets for select to authenticated
  using (
    (tuteur_ref is not null and tuteur_ref = ue13_ref('tuteur'))
    or (collection = 'etudiants' and id in (select ue13_eleves_de(ue13_ref('tuteur'))))
  );
drop policy if exists objets_tuteur_modif on ue13_objets;
create policy objets_tuteur_modif on ue13_objets for update to authenticated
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
