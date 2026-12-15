-- SupStage — Documents de l'établissement dans le Nuage apps.education.fr (mode « nuage »)
-- À exécuter une fois dans l'éditeur SQL de Neon AVANT la mise en ligne. Sans risque : ajoute
-- seulement la valeur « nuage » aux modes de stockage autorisés ; rien n'est modifié ni supprimé.
alter table ue13_etablissements drop constraint if exists ue13_etablissements_stockage_check;
alter table ue13_etablissements add constraint ue13_etablissements_stockage_check
  check (stockage in ('supabase', 'lien', 'google_drive', 'onedrive', 'dropbox', 'nuage'));
