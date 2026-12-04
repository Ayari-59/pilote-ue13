import "server-only";
// Rapports de stage envoyés dans le Drive / OneDrive / Nuage du tuteur pédagogique de l'étudiant
// (même mécanisme que les devoirs : SupStage dépose au nom de l'enseignant, avec son compte relié).
import { requeteServeur } from "./db";
import { LIBELLE, liaisons, reglageServices, serviceConfigure, type Liaison } from "./cloud";

export const VERSIONS = ["V1", "V2", "Définitive"] as const;
export type Version = (typeof VERSIONS)[number];
export const estVersion = (x: unknown): x is Version => VERSIONS.includes(x as Version);

export interface Cible { liaison: Liaison; tuteur: string; nom: string; prenom: string; promo: string; annee: string }

/** Service actif du tuteur pédagogique de l'élève, s'il en a relié un (sinon null) */
export async function cibleRapport(etab: string, eleve: string): Promise<Cible | null> {
  const { rows } = await requeteServeur(
    `select e.data->>'nom' as nom, e.data->>'prenom' as prenom, e.data->>'promo' as promo,
            lower(t.data->>'email') as email_tuteur, coalesce(t.data->>'prenom', '') || ' ' || coalesce(t.data->>'nom', '') as tuteur,
            (select c.data->>'anneeUniversitaire' from ue13_objets c where c.etablissement_id = $1 and c.collection = 'config' and c.id = 'general') as annee
     from ue13_objets e
     left join ue13_objets t on t.etablissement_id = e.etablissement_id and t.collection = 'enseignants' and t.id = e.data->>'tuteurPedagogiqueId'
     where e.etablissement_id = $1 and e.collection = 'etudiants' and e.id = $2`, [etab, eleve]);
  const r = rows[0];
  if (!r?.email_tuteur) return null;
  const { services } = await reglageServices(etab);
  const l = (await liaisons(etab, r.email_tuteur)).find((x) => x.actif && services.includes(x.service) && serviceConfigure(x.service));
  if (!l) return null;
  return { liaison: l, tuteur: String(r.tuteur).trim(), nom: r.nom ?? "", prenom: r.prenom ?? "", promo: r.promo ?? "", annee: r.annee ?? "" };
}

export const cheminRapports = (c: Cible) => [`${c.promo.replace("DCG", "DCG ")}${c.annee ? ` — ${c.annee}` : ""}`, "Rapports de stage"];
export const libelleCible = (c: Cible) => ({ service: c.liaison.service, libelle: LIBELLE[c.liaison.service], tuteur: c.tuteur });
