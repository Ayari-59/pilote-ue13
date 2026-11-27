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
