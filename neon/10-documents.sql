-- =====================================================================================
-- Pilotage UE 13 — Base Neon : dépôt des documents (fichiers dans Vercel Blob, privé)
-- À exécuter APRÈS supabase/signature.sql. Script idempotent (relançable).
-- -------------------------------------------------------------------------------------
-- Les fichiers sont dans un espace Vercel Blob PRIVÉ ; la base tient le registre
-- ue13_fichiers (chemin, taille…) qui remplace storage.objects de Supabase.
-- Mêmes garde-fous qu'avant :
--   • PDF, JPEG ou PNG, 5 Mo maximum par fichier (vérifié par le serveur ET par la base) ;
--   • quota par établissement (ue13_etablissements.quota_mo) : au-delà, dépôt refusé ;
--   • dépôt possible seulement si l'établissement a choisi le stockage intégré ;
--   • chemin : <etab>/<eleve>/<categorie>/<fichier>.
-- Droits : équipe = tout son établissement ; élève = son dossier ; tuteur = dossier de ses
-- stagiaires (lecture + dépôt). Le serveur n'ouvre ou ne supprime un fichier dans Blob
-- qu'après avoir lu sa ligne ici sous l'identité de l'utilisateur (règles RLS).
-- =====================================================================================

create table if not exists ue13_fichiers (
  chemin text primary key,
  etablissement_id text not null references ue13_etablissements(id) on delete cascade,
  eleve_ref text not null,
  categorie text not null,
  nom text not null,
  type_mime text not null check (type_mime in ('application/pdf', 'image/jpeg', 'image/png')),
  taille bigint not null check (taille > 0 and taille <= 5242880),
  url_blob text not null,
  depose_par text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  depose_le timestamptz not null default now(),
  constraint chemin_coherent check (split_part(chemin, '/', 1) = etablissement_id and split_part(chemin, '/', 2) = eleve_ref)
);
create index if not exists ue13_fichiers_etab on ue13_fichiers (etablissement_id);

-- Volume occupé par un établissement (octets) — visible par ses membres et par la plateforme
create or replace function ue13_usage_stockage(etab text) returns bigint
language sql stable security definer set search_path = public as $$
  select coalesce(sum(f.taille), 0)::bigint
  from ue13_fichiers f
  where f.etablissement_id = etab
    and (exists (select 1 from ue13_moi(etab)) or ue13_est_superadmin())
$$;

create or replace function ue13_peut_lire_doc(etab text, eleve text) returns boolean
language sql stable security definer set search_path = public as $$
  select ue13_est_equipe(etab)
    or eleve = ue13_ref(etab, 'etudiant')
    or eleve in (select ue13_eleves_de(etab, ue13_ref(etab, 'tuteur')))
$$;

-- taille_ajoutee : taille du fichier à déposer (le quota doit rester respecté APRÈS le dépôt)
create or replace function ue13_peut_deposer_doc(etab text, eleve text, taille_ajoutee bigint default 0) returns boolean
language sql stable security definer set search_path = public as $$
  select ue13_peut_lire_doc(etab, eleve)
    and exists (
      select 1 from ue13_etablissements e
      where e.id = etab and e.actif and e.stockage = 'supabase'
        and ue13_usage_stockage(etab) + coalesce(taille_ajoutee, 0) <= e.quota_mo::bigint * 1024 * 1024
    )
$$;
drop function if exists ue13_peut_deposer_doc(text, text);

grant execute on function ue13_usage_stockage(text), ue13_peut_lire_doc(text, text), ue13_peut_deposer_doc(text, text, bigint) to authenticated;

alter table ue13_fichiers enable row level security;

drop policy if exists fichiers_lecture on ue13_fichiers;
create policy fichiers_lecture on ue13_fichiers for select to authenticated
  using (ue13_peut_lire_doc(etablissement_id, eleve_ref));

drop policy if exists fichiers_depot on ue13_fichiers;
create policy fichiers_depot on ue13_fichiers for insert to authenticated
  with check (ue13_peut_deposer_doc(etablissement_id, eleve_ref, taille)
    and depose_par = lower(coalesce(auth.jwt() ->> 'email', '')));

-- Suppression (remplacement d'un CV, d'une version de rapport…) : équipe ou élève propriétaire
drop policy if exists fichiers_suppression on ue13_fichiers;
create policy fichiers_suppression on ue13_fichiers for delete to authenticated
  using (ue13_est_equipe(etablissement_id) or eleve_ref = ue13_ref(etablissement_id, 'etudiant'));

grant select, insert, delete on ue13_fichiers to authenticated;
