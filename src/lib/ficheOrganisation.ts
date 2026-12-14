// Fiche « Mon organisation et mes missions » : préparation de la Partie 1 du rapport pendant les stages.
// Ses sections reprennent celles du plan balisé (1.1 à 1.4, src/lib/rapport.ts).
import type { ChampFicheOrganisation, FicheOrganisation, MissionFiche, Promo, Stage } from "./types";

/** Titre et aide d'un élément de fiche (section ou champ), modifiables par l'établissement dans Réglages */
export interface LibelleFiche { key: string; titre: string; aide: string }

export type ChampOrganisation = ChampFicheOrganisation;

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

export const SECTION_MISSIONS_DEFAUT = {
  titre: "1.4 Missions réalisées et compétences mobilisées",
  aide: "Ajoutez chaque mission au fil du stage : ce que vous avez fait, quand, l'UE du DCG mobilisée, la compétence développée et la difficulté rencontrée. Visez au moins 3 missions complètes.",
};

/** Éléments réglables (structure fixe) : titres et aides des sections (clé « s:… ») et des champs */
export const LIBELLES_ORGANISATION_DEFAUT: LibelleFiche[] = [
  ...SECTIONS_FICHE_ORGANISATION.flatMap((s) => [{ key: `s:${s.id}`, titre: s.titre, aide: s.aide }, ...s.champs.map((c) => ({ key: c.key, titre: c.libelle, aide: c.aide }))]),
  { key: "s:missions", ...SECTION_MISSIONS_DEFAUT },
];

/** Sections de la fiche avec les titres et aides de l'établissement */
export function sectionsOrganisation(libelles: LibelleFiche[] = LIBELLES_ORGANISATION_DEFAUT) {
  const l = (key: string) => libelles.find((x) => x.key === key);
  return {
    sections: SECTIONS_FICHE_ORGANISATION.map((s) => ({
      ...s, titre: l(`s:${s.id}`)?.titre || s.titre, aide: l(`s:${s.id}`)?.aide ?? s.aide,
      champs: s.champs.map((c) => ({ ...c, libelle: l(c.key)?.titre || c.libelle, aide: l(c.key)?.aide ?? c.aide })),
    })),
    missions: { titre: l("s:missions")?.titre || SECTION_MISSIONS_DEFAUT.titre, aide: l("s:missions")?.aide ?? SECTION_MISSIONS_DEFAUT.aide },
  };
}

export const ficheOrganisationVide = (): FicheOrganisation => ({ missions: [] });

/** Mission complète : intitulé, période, compétence (UE et difficulté conseillées) */
export const missionComplete = (m: MissionFiche) => !!(m.mission.trim() && m.periode.trim() && m.competence.trim() && m.ue);

/** Champs du 1.3 (service d'accueil et place) : seuls repris au 2e stage quand il se déroule dans la même organisation */
export const CHAMPS_SERVICE = SECTIONS_FICHE_ORGANISATION.find((x) => x.id === "service")!.champs.map((c) => c.key);

/** Partie 1 en deux temps : à partir du DCG 2, la fiche décrit aussi l'organisation du 2e stage */
export const deuxTempsPartie1 = (promo: Promo) => promo !== "DCG1";

/** Champs attendus pour le 2e stage : tous (autre organisation) ou seulement le 1.3 (même organisation) */
export const champsOrganisation2 = (f?: FicheOrganisation): ChampOrganisation[] =>
  f?.memeOrganisation ? CHAMPS_SERVICE : CHAMPS_ORGANISATION.map((c) => c.key);

const normaliser = (t?: string) => (t ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** Organisations des stages de DCG 1 et de DCG 2 (contrats d'alternance compris), et si elles semblent identiques */
export function organisationsDesStages(stages: Pick<Stage, "niveau" | "entreprise">[]) {
  const stage1 = stages.find((st) => st.niveau === "DCG1")?.entreprise;
  const stage2 = stages.find((st) => st.niveau === "DCG2")?.entreprise;
  return { stage1, stage2, identiques: !!stage1 && !!stage2 && normaliser(stage1) === normaliser(stage2) };
}

/** Champs du 1.1 (identité) : seuls attendus en DCG 1 avec les missions (audit P7) ; 1.2 et 1.3 se complètent en DCG 2 */
export const CHAMPS_IDENTITE = SECTIONS_FICHE_ORGANISATION.find((x) => x.id === "identite")!.champs.map((c) => c.key);
/** Champs attendus pour l'organisation du 1er stage : 1.1 seul en DCG 1, 1.1 à 1.3 à partir du DCG 2 */
export const champsOrganisation1 = (deuxStages: boolean): ChampOrganisation[] => (deuxStages ? CHAMPS_ORGANISATION.map((c) => c.key) : CHAMPS_IDENTITE);
/** Sections facultatives en DCG 1 (à compléter en DCG 2) */
export const SECTIONS_DCG2 = ["structure", "service"];

/** Avancement : champs renseignés (1.1 à 1.3, pour chaque organisation si deuxStages) + au moins 3 missions complètes */
export function avancementFicheOrganisation(f?: FicheOrganisation, deuxStages = false) {
  const attendus1 = champsOrganisation1(deuxStages);
  const champs1 = attendus1.filter((k) => (f?.[k] ?? "").trim()).length;
  const attendus2 = deuxStages ? champsOrganisation2(f) : [];
  const champs2 = attendus2.filter((k) => (f?.organisation2?.[k] ?? "").trim()).length;
  const missions = (f?.missions ?? []).filter(missionComplete).length;
  const total = attendus1.length + attendus2.length + 1;
  const champs = champs1 + champs2;
  const rempli2 = CHAMPS_ORGANISATION.some((c) => (f?.organisation2?.[c.key] ?? "").trim());
  return { champs, champs1, champs2, total2: attendus2.length, missions, remplis: champs + (missions >= 3 ? 1 : 0), total,
    total1: attendus1.length,
    vide: !CHAMPS_ORGANISATION.some((c) => (f?.[c.key] ?? "").trim()) && !rempli2 && !(f?.missions ?? []).length };
}

/** Organisation présentée comme contexte du rapport : un seul contexte (webinaire de l'inspection, 09/12/2026).
 *  Même organisation pour les deux stages : c'est elle. Sinon, le choix de l'élève (indéfini tant qu'il n'a pas choisi). */
export const contexteRapport = (f?: FicheOrganisation): "stage1" | "stage2" | "meme" | undefined =>
  f?.memeOrganisation ? "meme" : f?.contexte;

/** Contexte du rapport prêt (DCG 3) : l'organisation retenue est décrite (1.1 à 1.3). Même organisation : le service du
 *  2e stage (1.3) est repris ; 1er stage : déjà décrit en DCG 2 ; 2e stage : décrit dans la fiche. */
export function partie1Completee(f?: FicheOrganisation) {
  const c = contexteRapport(f);
  if (!c) return false;
  const av = avancementFicheOrganisation(f, true);
  if (c === "stage1") return av.champs1 >= av.total1;
  return av.total2 > 0 && av.champs2 >= av.total2;
}

/** Lieu de stage : 1er stage (DCG 1) ou 2e stage (DCG 2 et après) */
export type LieuStage = "stage1" | "stage2";
/** Stage d'une mission : notée au stage de DCG 1 → 1er stage ; sinon 2e stage */
export const lieuDeMission = (m: Pick<MissionFiche, "niveau">): LieuStage => (m.niveau === "DCG1" ? "stage1" : "stage2");

/** Webinaire de l'inspection (diapositive « lieu de stage ») : à l'écrit, le thème et les missions se rattachent à un
 *  unique lieu de stage ; l'autre lieu peut servir à l'oral. Tant que le contexte n'est pas choisi (ou même organisation),
 *  toutes les missions vont au rapport. */
export function missionsDuRapport(f?: FicheOrganisation): { rapport: MissionFiche[]; oral: MissionFiche[]; lieu?: LieuStage } {
  const c = contexteRapport(f);
  const ms = f?.missions ?? [];
  if (c !== "stage1" && c !== "stage2") return { rapport: ms, oral: [] };
  return { rapport: ms.filter((m) => lieuDeMission(m) === c), oral: ms.filter((m) => lieuDeMission(m) !== c), lieu: c };
}

/** Thème situé dans un autre lieu de stage que le contexte retenu pour le rapport (deux organisations) */
export function lieuThemeDifferent(f?: FicheOrganisation, lieuTheme?: LieuStage) {
  const c = contexteRapport(f);
  return !!lieuTheme && (c === "stage1" || c === "stage2") && c !== lieuTheme;
}

export const libelleLieu = (l: LieuStage, noms?: { stage1?: string; stage2?: string }) =>
  `${l === "stage1" ? "1er" : "2e"} stage${noms?.[l] ? ` (${noms[l]})` : ""}`;
