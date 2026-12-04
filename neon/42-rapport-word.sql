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
