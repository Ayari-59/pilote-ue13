-- =====================================================================================
-- SupStage — Paramétrage des règles du diplôme (à exécuter APRÈS installation-complete.sql ;
-- le script peut être relancé sans risque).
--   * ue13_referentiel : règles de référence tenues par l'administrateur de la plateforme
--     (semaines, pages, durée de l'oral, gratification…). Une seule ligne « national » ;
--     les valeurs absentes reprennent celles inscrites dans le code de l'application.
--   * ue13_etablissements.derogations : résumé des écarts choisis par un établissement,
--     écrit par son administrateur et lu par la console plateforme.
-- =====================================================================================
create table if not exists ue13_referentiel (
  id text primary key check (id = 'national'),
  regles jsonb not null default '{}'::jsonb check (jsonb_typeof(regles) = 'object'),
  maj_le timestamptz not null default now(),
  maj_par text
);
insert into ue13_referentiel (id) values ('national') on conflict do nothing;

alter table ue13_referentiel enable row level security;
-- tout utilisateur connecté lit le référentiel ; seule la plateforme le modifie
drop policy if exists referentiel_lecture on ue13_referentiel;
create policy referentiel_lecture on ue13_referentiel for select to ue13_app using (true);
drop policy if exists referentiel_plateforme on ue13_referentiel;
create policy referentiel_plateforme on ue13_referentiel for update to ue13_app
  using (ue13_est_superadmin()) with check (ue13_est_superadmin());

create or replace function ue13_horodater_referentiel() returns trigger language plpgsql as $$
begin
  new.maj_le := now();
  new.maj_par := nullif(ue13_email(), '');
  new.id := old.id;
  return new;
end $$;
drop trigger if exists trg_ue13_horodater_referentiel on ue13_referentiel;
create trigger trg_ue13_horodater_referentiel before update on ue13_referentiel
  for each row execute function ue13_horodater_referentiel();

alter table ue13_etablissements add column if not exists derogations jsonb not null default '{}'::jsonb;

grant select, update on ue13_referentiel to ue13_app;
