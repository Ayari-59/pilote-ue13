import "server-only";
// Rapports de stage envoyés dans le Drive / OneDrive / Nuage d'un enseignant (même mécanisme que les
// devoirs : SupStage dépose au nom de l'enseignant, avec son compte relié). Destinataire, au choix de
// l'établissement (réglage parametres.rapports) : le tuteur pédagogique de chaque élève (par défaut) ou
// un enseignant référent unique (par exemple l'enseignant de l'UE 13), qui reçoit tous les rapports.
import { requeteServeur } from "./db";
import { LIBELLE, creerDossier, liaisons, reglageServices, serviceConfigure, type Liaison } from "./cloud";

export const VERSIONS = ["V1", "V2", "Définitive"] as const;
export type Version = (typeof VERSIONS)[number];
export const estVersion = (x: unknown): x is Version => VERSIONS.includes(x as Version);

export interface Cible { liaison: Liaison; tuteur: string; nom: string; prenom: string; promo: string; annee: string }

/** Réglage de l'établissement : référent unique des rapports (null : tuteur pédagogique de chaque élève) */
export async function referentRapports(etab: string): Promise<{ email: string; nom: string } | null> {
  const { rows } = await requeteServeur(
    `select lower(t.data->>'email') as email, coalesce(t.data->>'prenom', '') || ' ' || coalesce(t.data->>'nom', '') as nom
     from ue13_objets c join ue13_objets t on t.etablissement_id = c.etablissement_id and t.collection = 'enseignants'
       and t.id = c.data->'parametres'->'rapports'->>'referentId'
     where c.etablissement_id = $1 and c.collection = 'config' and c.id = 'general'
       and c.data->'parametres'->'rapports'->>'destinataire' = 'referent'`, [etab]);
  return rows[0]?.email ? { email: rows[0].email, nom: String(rows[0].nom).trim() } : null;
}

/** Service actif d'un enseignant, parmi ceux autorisés par l'établissement */
async function liaisonActive(etab: string, email: string): Promise<Liaison | null> {
  const { services } = await reglageServices(etab);
  return (await liaisons(etab, email)).find((x) => x.actif && services.includes(x.service) && serviceConfigure(x.service)) ?? null;
}

/** Où part le rapport de l'élève : Drive / OneDrive / Nuage du référent des rapports ou, à défaut de
 *  référent, de son tuteur pédagogique, s'il en a relié un (sinon null : dépôt dans SupStage) */
export async function cibleRapport(etab: string, eleve: string): Promise<Cible | null> {
  const { rows } = await requeteServeur(
    `select e.data->>'nom' as nom, e.data->>'prenom' as prenom, e.data->>'promo' as promo,
            lower(t.data->>'email') as email_tuteur, coalesce(t.data->>'prenom', '') || ' ' || coalesce(t.data->>'nom', '') as tuteur,
            (select c.data->>'anneeUniversitaire' from ue13_objets c where c.etablissement_id = $1 and c.collection = 'config' and c.id = 'general') as annee
     from ue13_objets e
     left join ue13_objets t on t.etablissement_id = e.etablissement_id and t.collection = 'enseignants' and t.id = e.data->>'tuteurPedagogiqueId'
     where e.etablissement_id = $1 and e.collection = 'etudiants' and e.id = $2`, [etab, eleve]);
  const r = rows[0];
  if (!r) return null;
  const ref = await referentRapports(etab);
  const email = ref?.email ?? r.email_tuteur;
  if (!email) return null;
  const l = await liaisonActive(etab, email);
  if (!l) return null;
  return { liaison: l, tuteur: ref ? ref.nom : String(r.tuteur).trim(), nom: r.nom ?? "", prenom: r.prenom ?? "", promo: r.promo ?? "", annee: r.annee ?? "" };
}

/** Crée à l'avance les dossiers « Rapports de stage » (DCG 2 et DCG 3) chez le référent des rapports */
export async function preparerDossiersRapports(etab: string): Promise<{ promo: string; url: string }[] | null> {
  const ref = await referentRapports(etab);
  if (!ref) return null;
  const l = await liaisonActive(etab, ref.email);
  if (!l) return null;
  const { rows } = await requeteServeur("select data->>'anneeUniversitaire' as annee from ue13_objets where etablissement_id = $1 and collection = 'config' and id = 'general'", [etab]);
  const annee = rows[0]?.annee ?? "";
  const res: { promo: string; url: string }[] = [];
  for (const promo of ["DCG2", "DCG3"]) {
    const d = await creerDossier(l, cheminRapports({ liaison: l, tuteur: ref.nom, nom: "", prenom: "", promo, annee }));
    res.push({ promo, url: d.url });
  }
  return res;
}

export const cheminRapports = (c: Cible) => [`${c.promo.replace("DCG", "DCG ")}${c.annee ? ` — ${c.annee}` : ""}`, "Rapports de stage"];
export const libelleCible = (c: Cible) => ({ service: c.liaison.service, libelle: LIBELLE[c.liaison.service], tuteur: c.tuteur });
