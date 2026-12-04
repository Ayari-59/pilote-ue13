// Fiche « Mon organisation et mes missions » : préparation de la Partie 1 du rapport pendant les stages.
// Ses sections reprennent celles du plan balisé (1.1 à 1.4, src/lib/rapport.ts).
import type { FicheOrganisation, MissionFiche } from "./types";

export type ChampOrganisation = Exclude<keyof FicheOrganisation, "missions" | "majLe">;

export const SECTIONS_FICHE_ORGANISATION: {
  id: string; bloc: string; titre: string; aide: string;
  champs: { key: ChampOrganisation; libelle: string; aide: string; long?: boolean }[];
}[] = [
  { id: "identite", bloc: "p1-org", titre: "1.1 L'organisation : identité et activité", aide: "Des faits chiffrés et sourcés, pas une plaquette commerciale.",
    champs: [
      { key: "formeJuridique", libelle: "Forme juridique", aide: "SARL, SAS, association, collectivité…" },
      { key: "secteur", libelle: "Secteur et activité principale", aide: "Ce que fait l'organisation, pour qui." },
      { key: "effectif", libelle: "Effectif", aide: "Nombre de salariés (ou agents), à une date donnée." },
      { key: "chiffreAffaires", libelle: "Chiffre d'affaires ou budget", aide: "Dernier exercice connu ; « non communiqué » si l'organisation refuse." },
      { key: "clientele", libelle: "Clientèle ou usagers", aide: "Types de clients, nombre, zone géographique." },
      { key: "sources", libelle: "Sources", aide: "D'où viennent ces informations : entretien avec le tuteur (date), site, rapport annuel, Infogreffe…", long: true },
    ] },
  { id: "structure", bloc: "p1-structure", titre: "1.2 Structure et environnement", aide: "Pensez à demander ou à dessiner l'organigramme sur place.",
    champs: [
      { key: "organigramme", libelle: "Organigramme simplifié", aide: "Niveaux hiérarchiques, services, qui encadre qui. Le dessin ira en figure dans le rapport : notez ici ce qu'il montre.", long: true },
      { key: "environnement", libelle: "Environnement", aide: "Principaux partenaires, concurrents, contraintes réglementaires ou économiques.", long: true },
    ] },
  { id: "service", bloc: "p1-service", titre: "1.3 Le service d'accueil et ma place", aide: "Personnes désignées par leur fonction, jamais par leur nom.",
    champs: [
      { key: "service", libelle: "Rôle du service", aide: "À quoi sert le service, avec quels autres services il travaille.", long: true },
      { key: "interlocuteurs", libelle: "Mes interlocuteurs", aide: "Fonctions des personnes avec qui vous avez travaillé." },
      { key: "outils", libelle: "Outils et logiciels", aide: "Logiciel comptable, tableur, GED, messagerie…" },
      { key: "autonomie", libelle: "Mon degré d'autonomie", aide: "Ce que vous faisiez seul(e), ce qui était contrôlé, comment cela a évolué." },
    ] },
];

export const CHAMPS_ORGANISATION = SECTIONS_FICHE_ORGANISATION.flatMap((s) => s.champs);

export const ficheOrganisationVide = (): FicheOrganisation => ({ missions: [] });

/** Mission complète : intitulé, période, compétence (UE et difficulté conseillées) */
export const missionComplete = (m: MissionFiche) => !!(m.mission.trim() && m.periode.trim() && m.competence.trim() && m.ue);

/** Avancement : champs renseignés (1.1 à 1.3) + au moins 3 missions complètes */
export function avancementFicheOrganisation(f?: FicheOrganisation) {
  const champs = CHAMPS_ORGANISATION.filter((c) => (f?.[c.key] ?? "").trim()).length;
  const missions = (f?.missions ?? []).filter(missionComplete).length;
  const total = CHAMPS_ORGANISATION.length + 1;
  return { champs, missions, remplis: champs + (missions >= 3 ? 1 : 0), total, vide: !champs && !(f?.missions ?? []).length };
}
