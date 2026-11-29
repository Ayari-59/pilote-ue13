-- SupStage · copie des données Supabase → Neon, étape 1 (à exécuter dans l'éditeur SQL de SUPABASE).
-- Lecture seule : ne modifie rien. Renvoie UNE cellule « export » : la copier en entier.
select jsonb_build_object(
  'version', 1,
  'exporte_le', now(),
  'etablissements', coalesce((select jsonb_agg(to_jsonb(t)) from ue13_etablissements t), '[]'),
  'superadmins',    coalesce((select jsonb_agg(to_jsonb(t)) from ue13_superadmins t), '[]'),
  'comptes',        coalesce((select jsonb_agg(to_jsonb(t)) from ue13_comptes t), '[]'),
  'objets',         coalesce((select jsonb_agg(to_jsonb(t)) from ue13_objets t), '[]'),
  'signatures',     coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from ue13_signatures t), '[]')
)::text as export;
