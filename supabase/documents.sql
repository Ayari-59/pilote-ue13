-- =====================================================================================
-- Suivi UE 13 DCG — Dépôt des documents (stockage intégré Supabase)
-- À exécuter APRÈS multi-etablissements.sql. Script idempotent (relançable).
-- -------------------------------------------------------------------------------------
-- Garde-fous de stockage :
--   • espace privé « ue13-documents » : PDF, JPEG ou PNG uniquement, 5 Mo maximum par fichier ;
--   • quota par établissement (ue13_etablissements.quota_mo, fixé par la plateforme) :
--     au-delà, tout nouveau dépôt est refusé ;
--   • dépôt possible seulement si l'établissement a choisi le stockage intégré ;
--   • les fichiers sont rangés par établissement / élève : <etab>/<eleve>/<categorie>/<fichier>.
-- Droits : équipe = tout son établissement ; élève = son dossier ; tuteur = dossier de ses
-- stagiaires (lecture + dépôt). Les cours et gros fichiers restent hors Supabase (liens).
-- =====================================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ue13-documents', 'ue13-documents', false, 5242880, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Volume occupé par un établissement (octets) — visible par ses membres et par la plateforme
create or replace function ue13_usage_stockage(etab text) returns bigint
language sql stable security definer set search_path = public, storage as $$
  select coalesce(sum((o.metadata ->> 'size')::bigint), 0)
  from storage.objects o
  where o.bucket_id = 'ue13-documents' and split_part(o.name, '/', 1) = etab
    and (exists (select 1 from ue13_moi(etab)) or ue13_est_superadmin())
$$;

create or replace function ue13_peut_lire_doc(etab text, eleve text) returns boolean
language sql stable security definer set search_path = public as $$
  select ue13_est_equipe(etab)
    or eleve = ue13_ref(etab, 'etudiant')
    or eleve in (select ue13_eleves_de(etab, ue13_ref(etab, 'tuteur')))
$$;

create or replace function ue13_peut_deposer_doc(etab text, eleve text) returns boolean
language sql stable security definer set search_path = public as $$
  select ue13_peut_lire_doc(etab, eleve)
    and exists (
      select 1 from ue13_etablissements e
      where e.id = etab and e.actif and e.stockage = 'supabase'
        and ue13_usage_stockage(etab) < e.quota_mo::bigint * 1024 * 1024
    )
$$;

grant execute on function ue13_usage_stockage(text), ue13_peut_lire_doc(text, text), ue13_peut_deposer_doc(text, text) to authenticated;

drop policy if exists ue13_docs_lecture on storage.objects;
create policy ue13_docs_lecture on storage.objects for select to authenticated
  using (bucket_id = 'ue13-documents' and ue13_peut_lire_doc(split_part(name, '/', 1), split_part(name, '/', 2)));

drop policy if exists ue13_docs_depot on storage.objects;
create policy ue13_docs_depot on storage.objects for insert to authenticated
  with check (bucket_id = 'ue13-documents' and ue13_peut_deposer_doc(split_part(name, '/', 1), split_part(name, '/', 2)));

-- Suppression (remplacement d'un CV, d'une version de rapport…) : équipe ou élève propriétaire
drop policy if exists ue13_docs_suppression on storage.objects;
create policy ue13_docs_suppression on storage.objects for delete to authenticated
  using (bucket_id = 'ue13-documents' and (
    ue13_est_equipe(split_part(name, '/', 1))
    or split_part(name, '/', 2) = ue13_ref(split_part(name, '/', 1), 'etudiant')
  ));
