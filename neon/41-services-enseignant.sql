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
