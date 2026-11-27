-- =====================================================================================
-- Pilotage UE 13 — Signature électronique simple des conventions de stage
-- À exécuter une fois dans Supabase > SQL Editor, APRÈS multi-etablissements.sql
-- et documents.sql. Script ré-exécutable.
--
-- Ce que fait la base, indépendamment du navigateur :
--   1. fige le texte de la convention à la première signature et calcule son
--      empreinte SHA-256 ; ensuite ni le texte ni les signatures ne peuvent changer ;
--   2. vérifie que chaque signature est apposée par la bonne personne
--      (élève du stage, tuteur du stage, enseignant de l'établissement) et dans l'ordre ;
--   3. impose l'horodatage serveur, l'e-mail authentifié et l'adresse IP ;
--   4. inscrit chaque signature dans un journal que personne ne peut modifier ni effacer
--      (il survit même à l'annulation de la convention).
-- =====================================================================================

-- 1. Journal des signatures (preuve) -------------------------------------------------
create table if not exists ue13_signatures (
  id bigint generated always as identity primary key,
  etablissement_id text not null references ue13_etablissements (id),
  stage_id text not null,
  reference text not null,
  role text not null check (role in ('etudiant', 'tuteur', 'etablissement')),
  nom text not null,
  qualite text,
  email text not null,
  ip text,
  user_agent text,
  signe_le timestamptz not null default now(),
  empreinte_document text not null,
  empreinte_signature text not null,
  contenu_signe text not null
);
create index if not exists ue13_signatures_stage on ue13_signatures (etablissement_id, stage_id);
alter table ue13_signatures enable row level security;
drop policy if exists signatures_lecture on ue13_signatures;
create policy signatures_lecture on ue13_signatures for select to authenticated
  using (ue13_est_equipe(etablissement_id));
-- Aucune politique d'écriture : seul le déclencheur (security definer) y ajoute des lignes.
revoke insert, update, delete, truncate on ue13_signatures from anon, authenticated;

create or replace function ue13_sha256(t text) returns text language sql immutable as $$
  select encode(sha256(convert_to(t, 'UTF8')), 'hex')
$$;

-- 2. Contrôle des signatures d'une fiche « stages » ----------------------------------
create or replace function ue13_signatures_convention(etab text, stage_id text, etu_ref text, tut_ref text, ancien jsonb, nouveau jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  a jsonb := ancien -> 'conventionDoc';
  n jsonb := nouveau -> 'conventionDoc';
  sa jsonb := coalesce(a -> 'signatures', '{}'::jsonb);
  sn jsonb;
  ordre text[] := array['etudiant', 'tuteur', 'etablissement'];
  r text; i int; sig jsonb; prec text; doc text; contenu text;
  hdr json; ip text; ua text; horodatage text; courriel text; emp text;
begin
  if a is not null and jsonb_typeof(a) <> 'object' then a := null; sa := '{}'::jsonb; end if;
  if n is null or jsonb_typeof(n) <> 'object' then
    -- suppression / annulation : réservée à l'équipe dès qu'une signature existe
    if a is not null and sa <> '{}'::jsonb and not ue13_est_equipe(etab) then
      raise exception 'Convention signée : seule l''équipe pédagogique peut l''annuler';
    end if;
    return nouveau;
  end if;
  sn := coalesce(n -> 'signatures', '{}'::jsonb);
  if jsonb_typeof(sn) <> 'object' then sn := '{}'::jsonb; end if;

  if sa <> '{}'::jsonb then
    -- déjà signée : texte et métadonnées figés, signatures existantes conservées à l'identique
    n := a || jsonb_build_object('signatures', (sn - array(select jsonb_object_keys(sa))) || sa);
    if a ->> 'empreinteDoc' is null and nouveau -> 'conventionDoc' ->> 'contenuFige' is not null then
      -- convention signée avant la mise en place : on accepte de figer le texte maintenant
      n := n || jsonb_build_object('contenuFige', nouveau -> 'conventionDoc' -> 'contenuFige');
    end if;
  end if;
  sn := n -> 'signatures';

  for i in 1 .. 3 loop
    r := ordre[i];
    continue when not (sn ? r) or (sa ? r);
    -- nouvelle signature pour le rôle r
    if i > 1 and not (sa ? ordre[i - 1]) then
      raise exception 'Ordre de signature non respecté (% avant %)', ordre[i - 1], r;
    end if;
    if (r = 'etudiant' and (etu_ref is null or ue13_ref(etab, 'etudiant') is distinct from etu_ref))
       or (r = 'tuteur' and (tut_ref is null or ue13_ref(etab, 'tuteur') is distinct from tut_ref))
       or (r = 'etablissement' and not ue13_est_equipe(etab)) then
      raise exception 'Signature « % » réservée au signataire concerné', r;
    end if;
    sig := sn -> r;
    if coalesce(trim(sig ->> 'nom'), '') = '' then raise exception 'Nom du signataire manquant'; end if;
    courriel := ue13_email();
    if courriel = '' then raise exception 'Signataire non authentifié'; end if;

    if sa = '{}'::jsonb or a ->> 'empreinteDoc' is null then
      contenu := n ->> 'contenuFige';
      if coalesce(contenu, '') = '' then raise exception 'Texte de la convention absent : signature impossible'; end if;
      doc := ue13_sha256(contenu);
      n := n || jsonb_build_object('empreinteDoc', doc);
    else
      contenu := a ->> 'contenuFige';
      doc := a ->> 'empreinteDoc';
    end if;
    if sig ->> 'empreinteDoc' is distinct from doc then
      raise exception 'Le texte de la convention a changé depuis son affichage : rechargez la page avant de signer';
    end if;

    prec := case when i = 1 then doc else coalesce(sn -> ordre[i - 1] ->> 'empreinte', doc) end;
    begin hdr := nullif(current_setting('request.headers', true), '')::json; exception when others then hdr := null; end;
    ip := nullif(trim(split_part(coalesce(hdr ->> 'cf-connecting-ip', hdr ->> 'x-forwarded-for', hdr ->> 'x-real-ip', ''), ',', 1)), '');
    ua := left(hdr ->> 'user-agent', 300);
    horodatage := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
    emp := ue13_sha256(concat_ws('|', prec, r, sig ->> 'nom', courriel, horodatage));
    sig := sig || jsonb_build_object('date', horodatage, 'email', courriel, 'ip', ip, 'empreinteDoc', doc, 'empreinte', emp, 'horodatageServeur', true);
    n := jsonb_set(n, array['signatures', r], sig);
    sn := n -> 'signatures';
    insert into ue13_signatures (etablissement_id, stage_id, reference, role, nom, qualite, email, ip, user_agent, empreinte_document, empreinte_signature, contenu_signe)
    values (etab, stage_id, coalesce(n ->> 'reference', ''), r, sig ->> 'nom', sig ->> 'qualite', courriel, ip, ua, doc, emp, contenu);
    sa := sa || jsonb_build_object(r, sig);  -- une seule nouvelle signature par rôle et par écriture
  end loop;

  -- toute autre « signature » (rôle inconnu) est ignorée
  n := jsonb_set(n, '{signatures}', (select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) from jsonb_each(n -> 'signatures') e(k, v) where k = any(ordre)));
  return jsonb_set(nouveau, '{conventionDoc}', n);
end $$;

-- 3. Déclencheur d'écriture (version multi-établissements + signatures) --------------
create or replace function ue13_avant_ecriture() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.maj_le := now();
  new.maj_par := ue13_email();
  if tg_op = 'UPDATE' then
    new.etablissement_id := old.etablissement_id;   -- une fiche ne change jamais d'établissement
    if not ue13_est_equipe(old.etablissement_id) then
      new.etudiant_ref := old.etudiant_ref;
      new.tuteur_ref := old.tuteur_ref;
      if ue13_ref(old.etablissement_id, 'etudiant') is not null then
        if new.collection = 'etudiants' then
          new.data := ue13_proteger(old.data, new.data,
            array['id', 'nom', 'prenom', 'email', 'promo', 'statutInscription', 'tuteurPedagogiqueId']);
        elsif new.collection = 'stages' then
          new.data := ue13_autoriser(old.data, new.data, array['conventionDoc']);
        end if;
      elsif ue13_ref(old.etablissement_id, 'tuteur') is not null then
        if new.collection = 'stages' then
          new.data := ue13_autoriser(old.data, new.data,
            array['conventionDoc', 'attestation', 'evaluation', 'visaConfidentialite', 'visaConfidentialiteDate', 'pointMiParcours']);
        elsif new.collection = 'tuteurs' then
          new.data := ue13_autoriser(old.data, new.data, array['dernierAcces']);
        end if;
      end if;
    end if;
  end if;
  if new.collection = 'stages' and tg_op = 'INSERT' then
    -- INSERT … ON CONFLICT : si la fiche existe, le contrôle se fera dans le déclencheur UPDATE qui suit
    if not exists (select 1 from ue13_objets o where o.etablissement_id = new.etablissement_id and o.collection = 'stages' and o.id = new.id)
       and jsonb_typeof(new.data -> 'conventionDoc') = 'object' then
      -- fiche nouvelle : aucune signature ne peut être créée d'avance
      new.data := jsonb_set(new.data, '{conventionDoc}', (new.data -> 'conventionDoc') - 'empreinteDoc' || '{"signatures": {}}'::jsonb);
    end if;
  elsif new.collection = 'stages' then
    new.data := ue13_signatures_convention(new.etablissement_id, new.id,
      old.etudiant_ref, old.tuteur_ref, old.data, new.data);
  end if;
  return new;
end $$;
