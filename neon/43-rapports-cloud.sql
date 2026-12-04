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
