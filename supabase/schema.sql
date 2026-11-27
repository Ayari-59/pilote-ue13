-- =====================================================================================
-- Suivi pluriannuel UE 13 DCG — Schéma PostgreSQL pour Supabase
-- Référentiel session 2027 (arrêté du 4 août 2025)
-- À exécuter dans l'éditeur SQL de Supabase (projet vierge).
-- =====================================================================================

create extension if not exists "pgcrypto";

-- -------------------------------------------------------------------------------------
-- Types énumérés
-- -------------------------------------------------------------------------------------
create type promo as enum ('DCG1', 'DCG2', 'DCG3');
create type role_app as enum ('coordination', 'enseignant', 'etudiant', 'tuteur');
create type statut_inscription as enum ('Inscrit cursus complet', 'Dispensé BTS CG', 'Admis parallèle - Rattrapage P1/P2');
create type statut_validation as enum ('Non déposé', 'Déposé', 'À revoir', 'Validé');
create type statut_attestation as enum ('Manquante', 'Signée tuteur', 'Validée équipe');
create type statut_candidature as enum ('Envoyée', 'Relancée', 'Entretien', 'Refusée', 'Acceptée');
create type statut_problematique as enum ('Proposée', 'À revoir', 'Validée', 'Retenue');
create type label_version as enum ('V1', 'V2', 'Définitive');
create type fonction_enseignant as enum ('Coordination UE 13', 'Enseignant UE 13', 'Enseignant technique');
create type guide_id as enum ('DCG1', 'DCG2', 'DCG3', 'TUTEUR');

-- -------------------------------------------------------------------------------------
-- Profils (liés à auth.users)
-- -------------------------------------------------------------------------------------
create table profils (
  id uuid primary key references auth.users(id) on delete cascade,
  role role_app not null,
  prenom text not null,
  nom text not null,
  email text not null unique,
  created_at timestamptz not null default now()
);

create table enseignants (
  id uuid primary key references profils(id) on delete cascade,
  fonction fonction_enseignant not null,
  specialites text[] not null default '{}',          -- ex. {'UE 13','UE 7'}
  heures_ue13 integer not null default 0 check (heures_ue13 >= 0),
  capacite_tutorat integer not null default 5 check (capacite_tutorat >= 0)
);

create table tuteurs_entreprise (
  id uuid primary key references profils(id) on delete cascade,
  fonction text,
  entreprise text not null,
  telephone text,
  dernier_acces timestamptz
);

create table etudiants (
  id uuid primary key references profils(id) on delete cascade,
  promo promo not null,
  statut_inscription statut_inscription not null default 'Inscrit cursus complet',
  tuteur_pedagogique_id uuid references enseignants(id) on delete set null,
  annee_universitaire text not null default '2026-2027',
  -- CV / LM
  cv_statut statut_validation not null default 'Non déposé',
  cv_fichier text, cv_commentaire text, cv_depot date,
  lm_statut statut_validation not null default 'Non déposé',
  lm_fichier text, lm_commentaire text, lm_depot date,
  checklist_guide jsonb not null default '{}'::jsonb
);

-- -------------------------------------------------------------------------------------
-- Stages (quota réglementaire : 8 semaines cumulées)
-- -------------------------------------------------------------------------------------
create table stages (
  id uuid primary key default gen_random_uuid(),
  etudiant_id uuid not null references etudiants(id) on delete cascade,
  tuteur_id uuid references tuteurs_entreprise(id) on delete set null,
  niveau promo not null,
  entreprise text not null,
  ville text,
  secteur text,
  missions text,
  date_debut date not null,
  date_fin date not null check (date_fin >= date_debut),
  semaines integer not null default 4 check (semaines between 1 and 52),
  convention statut_validation not null default 'Non déposé',
  fiche_signaletique statut_validation not null default 'Non déposé',
  attestation_statut statut_attestation not null default 'Manquante',
  attestation_date timestamptz,
  attestation_signataire text,
  attestation_fichier text,
  mi_parcours_fait boolean not null default false,
  mi_parcours_date date,
  mi_parcours_commentaire text,
  visa_confidentialite boolean not null default false,
  visa_confidentialite_date timestamptz,
  created_at timestamptz not null default now()
);
create index on stages (etudiant_id);
create index on stages (tuteur_id);

create table evaluations_stage (
  stage_id uuid primary key references stages(id) on delete cascade,
  competences_techniques smallint not null check (competences_techniques between 1 and 5),
  posture_communication smallint not null check (posture_communication between 1 and 5),
  autonomie smallint not null check (autonomie between 1 and 5),
  appreciation_globale smallint not null check (appreciation_globale between 1 and 5),
  commentaire text,
  date date not null default current_date
);

-- Vue : semaines validées (attestation signée ou validée) + équivalence BTS CG (hypothèse : 8 sem.)
create view v_semaines_validees as
select e.id as etudiant_id,
       least(52, coalesce(sum(s.semaines) filter (where s.attestation_statut <> 'Manquante'), 0)
         + case when e.statut_inscription = 'Dispensé BTS CG' then 8 else 0 end) as semaines_validees
from etudiants e
left join stages s on s.etudiant_id = e.id
group by e.id, e.statut_inscription;

-- -------------------------------------------------------------------------------------
-- CRM de prospection (DCG 1)
-- -------------------------------------------------------------------------------------
create table candidatures (
  id uuid primary key default gen_random_uuid(),
  etudiant_id uuid not null references etudiants(id) on delete cascade,
  entreprise text not null,
  ville text,
  type_structure text not null,
  canal text not null,
  statut statut_candidature not null default 'Envoyée',
  date date not null default current_date,
  relances integer not null default 0 check (relances >= 0),
  notes text
);
create index on candidatures (etudiant_id);

-- -------------------------------------------------------------------------------------
-- Fiche d'observation Com. Pro DCG 1 (5 rubriques) — passerelle vers la Partie 2
-- -------------------------------------------------------------------------------------
create table fiches_observation (
  etudiant_id uuid primary key references etudiants(id) on delete cascade,
  statut statut_validation not null default 'Non déposé',
  cadre_acteurs text not null default '',
  canal_support text not null default '',
  nature_situation text not null default '',
  leviers_freins text not null default '',
  bilan_reflexif text not null default '',
  date_depot date,
  commentaire text,
  valide_le date
);

-- -------------------------------------------------------------------------------------
-- Rapport (40 p. max hors annexes : P1 ≤ 6, P2 ≤ 4, P3 20 à 30)
-- -------------------------------------------------------------------------------------
create table rapports (
  etudiant_id uuid primary key references etudiants(id) on delete cascade,
  p1_statut statut_validation not null default 'Non déposé', p1_pages integer not null default 0 check (p1_pages >= 0), p1_commentaire text,
  p2_statut statut_validation not null default 'Non déposé', p2_pages integer not null default 0 check (p2_pages >= 0), p2_commentaire text,
  p3_statut statut_validation not null default 'Non déposé', p3_pages integer not null default 0 check (p3_pages >= 0), p3_commentaire text,
  annexe_charte_ia boolean not null default false,
  anonymisation boolean not null default false
);

create table problematiques (
  id uuid primary key default gen_random_uuid(),
  etudiant_id uuid not null references etudiants(id) on delete cascade,
  intitule text not null,
  ue text not null check (ue ~ '^UE ([1-9]|1[0-3])$'),
  statut statut_problematique not null default 'Proposée',
  commentaire text
);
-- Une seule problématique retenue par étudiant
create unique index une_problematique_retenue on problematiques (etudiant_id) where statut = 'Retenue';

create table versions_rapport (
  id uuid primary key default gen_random_uuid(),
  etudiant_id uuid not null references etudiants(id) on delete cascade,
  label label_version not null,
  date date not null default current_date,
  fichier text not null,                -- chemin dans le bucket Storage "rapports"
  pages_pdf integer,
  pages_p1 integer not null check (pages_p1 between 0 and 6),
  pages_p2 integer not null check (pages_p2 between 0 and 4),
  pages_p3 integer not null check (pages_p3 between 0 and 30),
  pages_annexes integer not null default 0,
  check_attestations boolean not null default false,
  check_anonymisation boolean not null default false,
  check_charte_ia boolean not null default false,
  constraint total_40_pages check (pages_p1 + pages_p2 + pages_p3 <= 40),
  constraint definitive_conforme check (label <> 'Définitive' or (pages_p3 >= 20 and check_charte_ia and check_anonymisation))
);

create table journal_bord (
  id uuid primary key default gen_random_uuid(),
  etudiant_id uuid not null references etudiants(id) on delete cascade,
  date date not null default current_date,
  texte text not null
);

-- -------------------------------------------------------------------------------------
-- Soutenances blanches (15 min exposé + 45 min entretien) — jury binôme
-- -------------------------------------------------------------------------------------
create table soutenances (
  id uuid primary key default gen_random_uuid(),
  etudiant_id uuid not null references etudiants(id) on delete cascade,
  date date not null,
  heure time not null,
  salle text,
  jury_ue13_id uuid not null references enseignants(id),
  jury_technique_id uuid not null references enseignants(id),
  grille jsonb,                          -- {criteres:{...}, commentaire, date}
  check (jury_ue13_id <> jury_technique_id)
);

-- Interdiction de l'auto-évaluation : le tuteur pédagogique ne siège pas dans le jury
create or replace function check_jury_soutenance() returns trigger language plpgsql as $$
declare tp uuid;
begin
  select tuteur_pedagogique_id into tp from etudiants where id = new.etudiant_id;
  if tp is not null and (tp = new.jury_ue13_id or tp = new.jury_technique_id) then
    raise exception 'Le tuteur pédagogique ne peut pas siéger dans le jury de son tutoré';
  end if;
  if not exists (select 1 from enseignants where id = new.jury_ue13_id and 'UE 13' = any(specialites)) then
    raise exception 'Le premier membre du jury doit enseigner l''UE 13';
  end if;
  return new;
end $$;
create trigger trg_check_jury before insert or update on soutenances
for each row execute function check_jury_soutenance();

-- -------------------------------------------------------------------------------------
-- Guides & circulaires
-- -------------------------------------------------------------------------------------
create table guides (
  id guide_id primary key,
  titre text not null,
  sous_titre text,
  dates jsonb not null default '[]'::jsonb,
  sections jsonb not null default '[]'::jsonb,
  consignes_locales text[] not null default '{}',
  checklist jsonb not null default '[]'::jsonb,
  trames text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table diffusions_guide (
  id uuid primary key default gen_random_uuid(),
  guide_id guide_id not null references guides(id) on delete cascade,
  cible text not null,
  auteur_id uuid references profils(id),
  date timestamptz not null default now()
);

-- -------------------------------------------------------------------------------------
-- Magic Links tuteurs (jetons d'accès externes)
-- -------------------------------------------------------------------------------------
create table magic_links (
  token text primary key default encode(gen_random_bytes(16), 'hex'),
  tuteur_id uuid not null references tuteurs_entreprise(id) on delete cascade,
  expire_le timestamptz not null default now() + interval '90 days',
  revoque boolean not null default false
);
-- En production, utiliser supabase.auth.signInWithOtp({ email }) : cette table sert
-- à tracer et révoquer les liens envoyés par l'équipe.

-- =====================================================================================
-- Fonctions utilitaires RLS
-- =====================================================================================
create or replace function mon_role() returns role_app language sql stable security definer set search_path = public as $$
  select role from profils where id = auth.uid()
$$;

create or replace function est_equipe() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('coordination', 'enseignant') from profils where id = auth.uid()), false)
$$;

create or replace function est_coordination() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'coordination' from profils where id = auth.uid()), false)
$$;

-- Le tuteur connecté encadre-t-il cet étudiant ?
create or replace function tuteur_de(etu uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from stages where etudiant_id = etu and tuteur_id = auth.uid())
$$;

-- =====================================================================================
-- Row Level Security
-- =====================================================================================
alter table profils enable row level security;
alter table enseignants enable row level security;
alter table tuteurs_entreprise enable row level security;
alter table etudiants enable row level security;
alter table stages enable row level security;
alter table evaluations_stage enable row level security;
alter table candidatures enable row level security;
alter table fiches_observation enable row level security;
alter table rapports enable row level security;
alter table problematiques enable row level security;
alter table versions_rapport enable row level security;
alter table journal_bord enable row level security;
alter table soutenances enable row level security;
alter table guides enable row level security;
alter table diffusions_guide enable row level security;
alter table magic_links enable row level security;

-- Profils : chacun voit le sien ; l'équipe voit tout ; un tuteur voit ses stagiaires
create policy profils_select on profils for select using (
  id = auth.uid() or est_equipe() or (mon_role() = 'tuteur' and tuteur_de(id))
);
create policy profils_update_self on profils for update using (id = auth.uid());
create policy profils_admin on profils for all using (est_coordination()) with check (est_coordination());

-- Enseignants & tuteurs : lecture équipe ; écriture coordination
create policy ens_select on enseignants for select using (est_equipe() or id = auth.uid());
create policy ens_admin on enseignants for all using (est_coordination()) with check (est_coordination());
create policy tut_select on tuteurs_entreprise for select using (est_equipe() or id = auth.uid());
create policy tut_admin on tuteurs_entreprise for all using (est_equipe()) with check (est_equipe());

-- Étudiants : l'étudiant lit sa fiche, l'équipe gère, le tuteur lit son stagiaire
create policy etu_select on etudiants for select using (id = auth.uid() or est_equipe() or tuteur_de(id));
create policy etu_update_self on etudiants for update using (id = auth.uid())
  with check (id = auth.uid());  -- colonnes sensibles protégées par le trigger ci-dessous
create policy etu_equipe on etudiants for all using (est_equipe()) with check (est_equipe());

-- Un étudiant ne peut ni valider ses propres documents ni changer de promo/tuteur
create or replace function protege_colonnes_etudiant() returns trigger language plpgsql as $$
begin
  if not est_equipe() then
    if new.promo <> old.promo or new.statut_inscription <> old.statut_inscription
       or new.tuteur_pedagogique_id is distinct from old.tuteur_pedagogique_id
       or (new.cv_statut in ('Validé', 'À revoir') and new.cv_statut <> old.cv_statut)
       or (new.lm_statut in ('Validé', 'À revoir') and new.lm_statut <> old.lm_statut) then
      raise exception 'Modification réservée à l''équipe pédagogique';
    end if;
  end if;
  return new;
end $$;
create trigger trg_protege_etudiant before update on etudiants for each row execute function protege_colonnes_etudiant();

-- Stages : l'étudiant lit les siens ; le tuteur lit et met à jour les stages qu'il encadre
create policy stages_select on stages for select using (etudiant_id = auth.uid() or tuteur_id = auth.uid() or est_equipe());
create policy stages_equipe on stages for all using (est_equipe()) with check (est_equipe());
create policy stages_tuteur_update on stages for update using (tuteur_id = auth.uid()) with check (tuteur_id = auth.uid());

-- Le tuteur ne peut modifier que la signature d'attestation, le visa et le point mi-parcours
create or replace function protege_colonnes_stage() returns trigger language plpgsql as $$
begin
  if not est_equipe() then
    if new.etudiant_id <> old.etudiant_id or new.semaines <> old.semaines or new.date_debut <> old.date_debut
       or new.date_fin <> old.date_fin or new.convention <> old.convention
       or (new.attestation_statut <> old.attestation_statut and new.attestation_statut <> 'Signée tuteur') then
      raise exception 'Modification non autorisée pour un tuteur entreprise';
    end if;
  end if;
  return new;
end $$;
create trigger trg_protege_stage before update on stages for each row execute function protege_colonnes_stage();

create policy eval_select on evaluations_stage for select using (
  est_equipe() or exists (select 1 from stages s where s.id = stage_id and (s.etudiant_id = auth.uid() or s.tuteur_id = auth.uid()))
);
create policy eval_tuteur on evaluations_stage for all using (
  exists (select 1 from stages s where s.id = stage_id and s.tuteur_id = auth.uid())
) with check (
  exists (select 1 from stages s where s.id = stage_id and s.tuteur_id = auth.uid())
);
create policy eval_equipe on evaluations_stage for all using (est_equipe()) with check (est_equipe());

-- Données propres à l'étudiant (CRM, journal) : CRUD par l'étudiant, lecture/écriture équipe
create policy cand_owner on candidatures for all using (etudiant_id = auth.uid()) with check (etudiant_id = auth.uid());
create policy cand_equipe on candidatures for all using (est_equipe()) with check (est_equipe());
create policy journal_owner on journal_bord for all using (etudiant_id = auth.uid()) with check (etudiant_id = auth.uid());
create policy journal_equipe on journal_bord for select using (est_equipe());

-- Fiche, rapport, problématiques, versions : l'étudiant dépose, l'équipe valide
create policy fiche_owner on fiches_observation for all using (etudiant_id = auth.uid())
  with check (etudiant_id = auth.uid() and statut in ('Non déposé', 'Déposé'));
create policy fiche_equipe on fiches_observation for all using (est_equipe()) with check (est_equipe());

create policy rapport_owner_select on rapports for select using (etudiant_id = auth.uid());
create policy rapport_owner_update on rapports for update using (etudiant_id = auth.uid())
  with check (etudiant_id = auth.uid() and p1_statut in ('Non déposé', 'Déposé') and p2_statut in ('Non déposé', 'Déposé') and p3_statut in ('Non déposé', 'Déposé'));
create policy rapport_equipe on rapports for all using (est_equipe()) with check (est_equipe());

create policy pb_owner on problematiques for all using (etudiant_id = auth.uid())
  with check (etudiant_id = auth.uid() and statut = 'Proposée');
create policy pb_equipe on problematiques for all using (est_equipe()) with check (est_equipe());
create policy pb_tuteur on problematiques for select using (tuteur_de(etudiant_id));

create policy versions_owner on versions_rapport for all using (etudiant_id = auth.uid()) with check (etudiant_id = auth.uid());
create policy versions_equipe on versions_rapport for select using (est_equipe());

-- Soutenances : équipe ; l'étudiant voit sa convocation (sans la grille via la vue ci-dessous)
create policy sout_equipe on soutenances for all using (est_equipe()) with check (est_equipe());
create policy sout_owner on soutenances for select using (etudiant_id = auth.uid());

-- Guides : lecture pour tous les utilisateurs authentifiés, écriture équipe
create policy guides_select on guides for select using (auth.role() = 'authenticated');
create policy guides_equipe on guides for all using (est_equipe()) with check (est_equipe());
create policy diff_select on diffusions_guide for select using (auth.role() = 'authenticated');
create policy diff_equipe on diffusions_guide for insert with check (est_equipe());

-- Magic links : équipe uniquement
create policy ml_equipe on magic_links for all using (est_equipe()) with check (est_equipe());


-- -------------------------------------------------------------------------------------
-- Conventions de stage tripartites & signature électronique
-- Circuit imposé : étudiant → tuteur entreprise → établissement
-- En production, la signature est déléguée à un prestataire eIDAS (Yousign, DocuSign…) :
-- provider_envelope_id + preuve (fichier de preuve / audit trail) sont stockés ici.
-- -------------------------------------------------------------------------------------
create type role_signataire as enum ('etudiant', 'tuteur', 'etablissement');

create table conventions (
  stage_id uuid primary key references stages(id) on delete cascade,
  reference text not null unique,
  date_creation timestamptz not null default now(),
  horaires text not null,
  gratification_horaire numeric(6,2) not null default 0 check (gratification_horaire >= 0),
  avantages text,
  fichier_pdf text,                       -- PDF généré puis signé (bucket "documents")
  provider text,                          -- ex. 'yousign'
  provider_envelope_id text,
  created_by uuid references profils(id)
);

create table signatures_convention (
  stage_id uuid not null references conventions(stage_id) on delete cascade,
  role role_signataire not null,
  signataire_id uuid references profils(id),
  nom text not null,
  qualite text not null,
  signe_le timestamptz not null default now(),
  empreinte text not null,                -- hash du document au moment de la signature
  preuve text,                            -- chemin du fichier de preuve du prestataire
  primary key (stage_id, role)
);

-- Ordre du circuit : on ne peut signer qu'une fois l'étape précédente signée
create or replace function check_ordre_signature() returns trigger language plpgsql as $$
begin
  if new.role = 'tuteur' and not exists (select 1 from signatures_convention where stage_id = new.stage_id and role = 'etudiant') then
    raise exception 'Le tuteur signe après l''étudiant';
  end if;
  if new.role = 'etablissement' and not exists (select 1 from signatures_convention where stage_id = new.stage_id and role = 'tuteur') then
    raise exception 'L''établissement signe après le tuteur';
  end if;
  return new;
end $$;
create trigger trg_ordre_signature before insert on signatures_convention for each row execute function check_ordre_signature();

-- Convention entièrement signée → statut du stage « Validé »
create or replace function maj_statut_convention() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from signatures_convention where stage_id = new.stage_id) = 3 then
    update stages set convention = 'Validé' where id = new.stage_id;
  end if;
  return new;
end $$;
create trigger trg_statut_convention after insert on signatures_convention for each row execute function maj_statut_convention();

create view v_etat_conventions as
select s.id as stage_id, s.etudiant_id, s.date_debut,
       case when c.stage_id is null then 'Non créée'
            when not exists (select 1 from signatures_convention x where x.stage_id = s.id and x.role = 'etudiant') then 'Attente étudiant'
            when not exists (select 1 from signatures_convention x where x.stage_id = s.id and x.role = 'tuteur') then 'Attente tuteur'
            when not exists (select 1 from signatures_convention x where x.stage_id = s.id and x.role = 'etablissement') then 'Attente établissement'
            else 'Signée' end as etat
from stages s left join conventions c on c.stage_id = s.id;

alter table conventions enable row level security;
alter table signatures_convention enable row level security;

create policy conv_equipe on conventions for all using (est_equipe()) with check (est_equipe());
create policy conv_lecture on conventions for select using (
  exists (select 1 from stages s where s.id = stage_id and (s.etudiant_id = auth.uid() or s.tuteur_id = auth.uid()))
);
create policy sig_lecture on signatures_convention for select using (
  est_equipe() or exists (select 1 from stages s where s.id = stage_id and (s.etudiant_id = auth.uid() or s.tuteur_id = auth.uid()))
);
-- Chacun ne signe que pour son propre rôle
create policy sig_etudiant on signatures_convention for insert with check (
  role = 'etudiant' and signataire_id = auth.uid() and exists (select 1 from stages s where s.id = stage_id and s.etudiant_id = auth.uid())
);
create policy sig_tuteur on signatures_convention for insert with check (
  role = 'tuteur' and signataire_id = auth.uid() and exists (select 1 from stages s where s.id = stage_id and s.tuteur_id = auth.uid())
);
create policy sig_etablissement on signatures_convention for insert with check (role = 'etablissement' and est_equipe());
-- Aucune politique update/delete : une signature est définitive (annulation = suppression de la convention par l'équipe)


-- -------------------------------------------------------------------------------------
-- Administration des accès & imports École Directe
-- -------------------------------------------------------------------------------------
alter table profils add column if not exists actif boolean not null default true;
alter table profils add column if not exists est_admin boolean not null default false;
alter table profils add column if not exists invitation_le timestamptz;
alter table profils add column if not exists derniere_connexion timestamptz;

create or replace function est_admin() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select est_admin and actif from profils where id = auth.uid()), false)
$$;

-- Un compte désactivé ne voit plus rien : à combiner avec la désactivation côté Auth
-- (supabase.auth.admin.updateUserById(id, { ban_duration: 'none' | '876000h' }) dans une Edge Function).
create policy profils_admin_all on profils for all using (est_admin()) with check (est_admin());

-- Il doit toujours rester au moins un administrateur actif
create or replace function garde_dernier_admin() returns trigger language plpgsql as $$
begin
  if (old.est_admin and old.actif) and not (new.est_admin and new.actif)
     and (select count(*) from profils where est_admin and actif and id <> old.id) = 0 then
    raise exception 'Impossible : il doit rester au moins un administrateur actif';
  end if;
  return new;
end $$;
create trigger trg_garde_dernier_admin before update on profils for each row execute function garde_dernier_admin();

create table imports_journal (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('Élèves', 'Entreprises / tuteurs')),
  fichier text not null,
  crees integer not null default 0,
  ignores integer not null default 0,
  auteur_id uuid references profils(id),
  date timestamptz not null default now()
);
alter table imports_journal enable row level security;
create policy imports_admin on imports_journal for all using (est_admin()) with check (est_admin());
-- La création des comptes importés (auth.users + profils) se fait dans une Edge Function
-- appelée par l'administrateur, avec la clé service_role (jamais exposée au navigateur),
-- puis supabase.auth.admin.inviteUserByEmail() envoie le lien de connexion.

-- =====================================================================================
-- Storage (à créer dans Supabase > Storage) :
--   bucket privé "documents" : CV, LM, conventions, attestations   (chemin : <etudiant_id>/...)
--   bucket privé "rapports"  : versions du rapport                  (chemin : <etudiant_id>/...)
-- Politique type :
--   create policy "docs_owner" on storage.objects for all
--     using (bucket_id in ('documents','rapports') and (storage.foldername(name))[1] = auth.uid()::text)
--     with check (bucket_id in ('documents','rapports') and (storage.foldername(name))[1] = auth.uid()::text);
--   create policy "docs_equipe" on storage.objects for select using (bucket_id in ('documents','rapports') and public.est_equipe());
-- =====================================================================================
