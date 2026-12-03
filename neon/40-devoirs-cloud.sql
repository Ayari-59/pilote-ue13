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
