-- SupStage · copie des données Supabase → Neon, étape 2 (à exécuter dans l'éditeur SQL de NEON).
-- Remplace TOUTES les données de l'application dans Neon par celles de l'export Supabase
-- (établissements, comptes, fiches, signatures). Les tables de connexion (Better Auth) ne
-- sont pas touchées. Tout se fait dans une transaction : en cas d'erreur, rien n'est modifié.
-- Coller la cellule « export » de l'étape 1 à la place de COLLER_ICI (entre les deux $export$).
begin;
create temp table ue13_import (d jsonb) on commit drop;
insert into ue13_import values ($export$COLLER_ICI$export$::jsonb);

do $$ begin
  if (select d->>'version' from ue13_import) is distinct from '1' then
    raise exception 'Export illisible : recollez la cellule « export » complète.';
  end if;
end $$;

-- Les déclencheurs de contrôle (auteur, gardes d'administration) sont suspendus pendant la copie
alter table ue13_etablissements disable trigger user;
alter table ue13_comptes disable trigger user;
alter table ue13_objets disable trigger user;
alter table ue13_signatures disable trigger user;

truncate ue13_etablissements, ue13_superadmins, ue13_comptes, ue13_objets, ue13_signatures, ue13_fichiers restart identity cascade;

insert into ue13_etablissements select * from jsonb_populate_recordset(null::ue13_etablissements, (select d->'etablissements' from ue13_import));
insert into ue13_superadmins    select * from jsonb_populate_recordset(null::ue13_superadmins,    (select d->'superadmins' from ue13_import));
insert into ue13_comptes        select * from jsonb_populate_recordset(null::ue13_comptes,        (select d->'comptes' from ue13_import));
insert into ue13_objets         select * from jsonb_populate_recordset(null::ue13_objets,         (select d->'objets' from ue13_import));
insert into ue13_signatures overriding system value
                                select * from jsonb_populate_recordset(null::ue13_signatures,     (select d->'signatures' from ue13_import));
select setval(pg_get_serial_sequence('ue13_signatures', 'id'), coalesce((select max(id) from ue13_signatures), 0) + 1, false);

alter table ue13_etablissements enable trigger user;
alter table ue13_comptes enable trigger user;
alter table ue13_objets enable trigger user;
alter table ue13_signatures enable trigger user;

-- L'administrateur de la plateforme reste toujours présent
insert into ue13_superadmins (email) values ('ayamdi@gmail.com') on conflict do nothing;
commit;

-- Contrôle : nombre de lignes copiées
select 'établissements' as table, count(*) from ue13_etablissements
union all select 'comptes', count(*) from ue13_comptes
union all select 'fiches', count(*) from ue13_objets
union all select 'signatures', count(*) from ue13_signatures;
