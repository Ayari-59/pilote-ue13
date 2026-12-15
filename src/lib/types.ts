// Types métier — Suivi pluriannuel UE 13 DCG (référentiel session 2027)

export type Promo = "DCG1" | "DCG2" | "DCG3";
export type NiveauStage = "DCG1" | "DCG2" | "DCG3";
export type Role = "plateforme" | "admin" | "equipe" | "etudiant" | "tuteur";

export type StatutInscription =
  | "Inscrit cursus complet"
  | "Dispensé BTS CG"
  | "Admis parallèle - Rattrapage P1/P2";

export type StatutValidation = "Non déposé" | "Déposé" | "À revoir" | "Validé";

export interface DocumentDepose {
  statut: StatutValidation;
  fichier?: string;
  chemin?: string; // fichier dans le stockage intégré
  lien?: string; // ou lien de partage externe
  dateDepot?: string;
  commentaire?: string;
  valideLe?: string;
  faitEtValide?: FaitEtValide; // validé hors SupStage (reprise en cours d'année), sans fichier
}

export type UE =
  | "UE 1" | "UE 2" | "UE 3" | "UE 4" | "UE 5" | "UE 6" | "UE 7"
  | "UE 8" | "UE 9" | "UE 10" | "UE 11" | "UE 12" | "UE 13";

export interface Enseignant {
  id: string;
  prenom: string;
  nom: string;
  email: string;
  fonction: "Coordination UE 13" | "Enseignant UE 13" | "Enseignant technique";
  specialites: UE[];
  heuresUE13: number; // heures d'enseignement face à face UE 13 (annuelles)
  capaciteTutorat: number; // nombre max d'étudiants suivis en rapport
}

export interface TuteurEntreprise {
  id: string;
  prenom: string;
  nom: string;
  fonction: string;
  entreprise: string;
  email: string;
  telephone: string;
  magicToken: string;
  dernierAcces?: string;
}

export type StatutAttestation = "Manquante" | "Signée tuteur" | "Validée équipe";

/** Étape faite et validée sans passer par SupStage (reprise en cours d'année) : enregistrée par l'équipe */
export interface FaitEtValide { le: string; par: string }

export interface EvaluationStage {
  competencesTechniques: number; // 1..5
  postureCommunication: number;
  autonomie: number;
  appreciationGlobale: number;
  commentaire: string;
  date: string;
  ue13?: Record<string, number>; // compétences UE 13 observées (0 = non observé, 1 à 4 = niveaux décrits) — audit P5
  faitEtValide?: FaitEtValide; // évaluation remise hors SupStage : pas de notes saisies
}
/** Auto-positionnement de l'élève sur les compétences UE 13, en fin d'année (audit P9) */
export interface AutoPositionnement { niveaux: Record<string, number>; commentaire?: string; date: string }

export type RoleSignataire = "etudiant" | "tuteur" | "etablissement";

export interface SignatureElectronique {
  nom: string;
  qualite: string;
  date: string; // horodatage ISO
  empreinte: string; // SHA-256 de la signature, chaînée à la précédente (ou au document)
  email?: string; // adresse authentifiée du signataire
  empreinteDoc?: string; // SHA-256 du texte signé
  ip?: string; // relevée par le serveur (mode connecté)
  horodatageServeur?: boolean; // date fixée par la base, et non par le navigateur
}

export interface ConventionStage {
  reference: string;
  dateCreation: string;
  horaires: string;
  gratificationHoraire: number; // 0 = pas de gratification
  avantages: string;
  signatures: Partial<Record<RoleSignataire, SignatureElectronique>>;
  contenuFige?: string; // texte figé à la première signature
  empreinteDoc?: string; // SHA-256 de contenuFige
}

/** Convention signée à la main (papier), validée par l'équipe pédagogique */
export interface ConventionManuelle {
  dateSignature?: string; // date portée sur la convention papier (facultative)
  valideLe: string; // horodatage ISO de la validation dans l'application
  validePar: string; // nom de la personne de l'équipe qui a validé
  email?: string; // adresse du compte connecté qui a validé
  scan?: { fichier: string; chemin?: string; lien?: string; deposeLe: string; deposePar: string };
}

/** Trace des actions manuelles sur la convention (validation, scan, retrait) */
export interface EvenementConvention { date: string; par: string; email?: string; action: string }

/* ---------- Alternance (apprentissage, contrat de professionnalisation) ---------- */
export type TypeContrat = "Apprentissage" | "Contrat de professionnalisation";

/** Contrat d'alternance : il remplace la période de stage (le « stage » couvre alors toute la durée du contrat) */
export interface ContratAlternance {
  type: TypeContrat;
  rythme: string; // ex. « 2 jours à l'école, 3 jours en entreprise »
  joursEntrepriseParSemaine?: number; // 1 à 5, sert à estimer les semaines en entreprise
  cfa?: string; // CFA ou organisme de formation partenaire
  numero?: string; // numéro de dépôt du contrat (OPCO), facultatif
}

/** Objets proposés par défaut : « Entretien de démarrage », « Point d'étape », « Bilan de fin d'année » (liste réglable) */
export type ObjetEntretien = string;

/** Entretien de suivi de l'alternant (enseignant, maître d'apprentissage, alternant) : remplace la visite unique */
export interface EntretienSuivi {
  id: string;
  date: string; // AAAA-MM-JJ
  objet: ObjetEntretien;
  mode: ModeVisite;
  enseignantId?: string;
  participants: string;
  missions: string; // missions confiées depuis le dernier point
  progression: string; // compétences, posture, communication professionnelle
  lienUE13: string; // situations exploitables pour le rapport
  alerte: boolean;
  suite: string;
  redigePar: string;
  redigeLe: string;
}

export interface Stage {
  id: string;
  etudiantId: string;
  niveau: NiveauStage;
  entreprise: string;
  ville: string;
  secteur: string;
  /** lieu recevable pour l'UE 13 (annexe 1 de l'arrêté du 4 août 2025 ; SIEC) — absent sur les fiches antérieures */
  typeOrganisme?: TypeOrganisme;
  /** service d'accueil (ex. « Comptabilité fournisseurs ») */
  service?: string;
  /** stage en entreprise, collectivité ou association : accueil dans un service comptable et financier */
  serviceComptableFinancier?: boolean;
  /** pays du stage (absent : France) */
  pays?: string;
  /** fonction occupée, reprise sur l'attestation (ex. « Assistant(e) comptable stagiaire ») */
  fonction?: string;
  missions: string;
  tuteurId?: string;
  dateDebut: string;
  dateFin: string;
  semaines: number;
  convention: StatutValidation;
  conventionDoc?: ConventionStage;
  conventionManuelle?: ConventionManuelle; // signature manuscrite validée par l'équipe
  journalConvention?: EvenementConvention[];
  ficheSignaletique: StatutValidation;
  attestation: {
    statut: StatutAttestation;
    dateSignature?: string;
    signataire?: string;
    fichier?: string;
    /** date d'édition portée sur l'attestation officielle */
    dateEdition?: string;
    /** mentions SIEC vérifiées par l'équipe (identifiants de MENTIONS_ATTESTATION) */
    mentions?: string[];
  };
  pointMiParcours: { fait: boolean; date?: string; commentaire?: string };
  evaluation?: EvaluationStage;
  visaConfidentialite: boolean;
  visaConfidentialiteDate?: string;
  visaFaitEtValide?: FaitEtValide; // visa donné hors SupStage, enregistré par l'équipe
  horsSupStage?: FaitEtValide; // stage d'une année antérieure, fait et validé avant SupStage (reprise en cours d'année)
  visite?: VisiteStage;
  contrat?: ContratAlternance; // présent : alternant (contrat signé à la place de la convention de stage)
  entretiens?: EntretienSuivi[]; // suivi de l'alternant au fil de l'année
}

export type ModeVisite = "Sur place" | "Visioconférence" | "Téléphone";
export type StatutVisite = "À planifier" | "Planifiée" | "Effectuée" | "Annulée";
export type AppreciationVisite = "Très satisfaisant" | "Satisfaisant" | "À améliorer" | "Insuffisant";

/** Compte rendu rédigé par le professeur après la visite de stage */
export interface CompteRenduVisite {
  date: string;
  personnesRencontrees: string;
  accueil: AppreciationVisite;
  missionsConformes: boolean;
  missionsObservees: string;
  posture: string;
  lienUE13: string;
  pointsVigilance: string;
  alerte: boolean;
  suite: string;
  redigePar: string;
  redigeLe: string;
}

/** Visite de stage par un enseignant de l'établissement */
export interface VisiteStage {
  enseignantId?: string;
  statut: StatutVisite;
  mode: ModeVisite;
  date?: string;
  heure?: string;
  compteRendu?: CompteRenduVisite;
}

/** Types proposés par défaut : cabinet, commissariat aux comptes, entreprise, collectivité, association, autre (liste réglable) */
export type TypeOrganisme = string;
export type TypeStructure = "Cabinet d'expertise comptable" | "Entreprise privée" | "Association" | "Secteur public" | "Banque / Assurance";
export type CanalCandidature = "Candidature spontanée" | "Réponse à une offre" | "Réseau personnel" | "Forum / Salon" | "LinkedIn" | "Plateforme école";
export type StatutCandidature = "Envoyée" | "Relancée" | "Entretien" | "Refusée" | "Acceptée";

export interface Candidature {
  id: string;
  etudiantId: string;
  entreprise: string;
  ville: string;
  typeStructure: TypeStructure;
  canal: CanalCandidature;
  statut: StatutCandidature;
  date: string;
  relances: number;
  notes?: string;
}

/** Fiche « Mon organisation et mes missions » : préparation de la Partie 1 du rapport (sections 1.1 à 1.4) */
export interface MissionFiche {
  id: string;
  niveau: Promo; // stage pendant lequel la mission a été réalisée
  mission: string;
  periode: string;
  ue?: UE;
  competence: string;
  difficulte: string;
}
export interface FicheOrganisation {
  // 1.1 Identité et activité
  formeJuridique?: string;
  secteur?: string;
  effectif?: string;
  chiffreAffaires?: string;
  clientele?: string;
  sources?: string;
  // 1.2 Structure et environnement
  organigramme?: string;
  environnement?: string;
  // 1.3 Service d'accueil et ma place
  service?: string;
  interlocuteurs?: string;
  outils?: string;
  autonomie?: string;
  // 1.4 Missions
  missions: MissionFiche[];
  majLe?: string;
  // Partie 1 en deux temps : organisation du 2e stage (DCG 2). Les champs ci-dessus décrivent celle du 1er stage.
  memeOrganisation?: boolean; // 2e stage dans la même organisation : seul le 1.3 (service et place) est repris
  organisation2?: Partial<Record<ChampFicheOrganisation, string>>;
  /** Contexte unique présenté dans le rapport (webinaire de l'inspection, 09/12/2026) : l'organisation où se situe le thème
   *  ou la situation de communication. Absent : pas encore choisi (ou même organisation pour les deux stages). */
  contexte?: "stage1" | "stage2";
}
export type ChampFicheOrganisation =
  | "formeJuridique" | "secteur" | "effectif" | "chiffreAffaires" | "clientele" | "sources"
  | "organigramme" | "environnement" | "service" | "interlocuteurs" | "outils" | "autonomie";

export interface FicheObservation {
  statut: StatutValidation;
  faitEtValide?: FaitEtValide; // fiche rendue hors SupStage (papier), validée par l'équipe
  dateDepot?: string;
  commentaire?: string;
  valideLe?: string;
  intitule?: string; // intitulé de la situation observée
  // A « Décrire » (QQOQCCP, réponses courtes)
  qui?: string;
  quoi?: string;
  ou?: string;
  quand?: string;
  comment?: string;
  combien?: string;
  pourquoi?: string;
  // B « Analyser »
  acteurs?: string;
  message?: string;
  canal?: string;
  freinsBruits?: string;
  resultats?: string;
  // C « Préconiser »
  preconisations?: string;
  // Versions précédentes (lecture seule)
  cadreActeurs?: string;
  canalSupport?: string;
  natureSituation?: string;
  leviersFreins?: string;
  bilanReflexif?: string;
}

export interface Problematique {
  id: string;
  intitule: string;
  ue: UE;
  statut: "Proposée" | "À revoir" | "Validée" | "Retenue";
  commentaire?: string;
}

export interface VersionRapport {
  id: string;
  label: "V1" | "V2" | "Définitive";
  date: string;
  fichier: string;
  chemin?: string;
  lien?: string;
  pagesPdf?: number; // pages détectées automatiquement dans le PDF
  pagesP1: number;
  pagesP2: number;
  pagesP3: number;
  pagesAnnexes: number;
  checklist: { attestations: boolean; anonymisation: boolean; charteIA: boolean };
  echeance?: string; // date limite de cette version au moment du dépôt (calendrier du guide de la promo)
  annee?: Promo; // année du dépôt (DCG 2 : V1 = Partie 1, V2 = Partie 2 ; DCG 3 : rapport complet). Absent : dépôt antérieur au 05/12/2026
  retour?: RetourVersion; // retour de l'enseignant sur cette version
  faitEtValide?: FaitEtValide; // version remise hors SupStage, enregistrée par l'équipe
}

/** Retour de l'enseignant sur une version du rapport : commentaire et, si besoin, fichier annoté */
export interface RetourVersion {
  date: string;
  auteur: string;
  commentaire: string;
  fichier?: string;
  chemin?: string;
  lien?: string;
}

export interface Rapport {
  partie1: { statut: StatutValidation; pages: number; commentaire?: string };
  partie2: { statut: StatutValidation; pages: number; commentaire?: string };
  partie3: { statut: StatutValidation; pages: number; commentaire?: string };
  problematiques: Problematique[];
  versions: VersionRapport[];
  annexeCharteIA: boolean; // tableau officiel Charte IA vérifié en annexe 1
  anonymisation: boolean; // établissement de formation anonymisé
  /** Ordre choisi pour le rapport (la présentation du référentiel n'est pas obligatoire, webinaire de l'inspection) :
   *  contexte → situation de communication → thème (par défaut) ou contexte → thème → situation de communication */
  ordre?: OrdreRapport;
}
export type OrdreRapport = "situation-theme" | "theme-situation";

export type EtiquetteJournal = "partie1" | "communication" | "problematique";
export interface EntreeJournal {
  id: string;
  date: string;
  texte: string;
  etiquette?: EtiquetteJournal; // audit P8
  envoyeLe?: string; // date d'envoi vers la fiche correspondante
}

/** Sous-partie du plan de la Partie 3 proposé par l'appli puis adapté par l'élève */
export interface SousPartiePlan {
  id: string;
  titre: string;
  contenu: string; // ce que l'élève compte y montrer (idées, données, sources)
  exemple?: string; // titre d'exemple proposé par SupStage : à reformuler avant dépôt (audit P3)
}

/** Fiche « Thème et problématique » : préparation de la Partie 3 (DCG 2 → DCG 3), plan validé par l'équipe */
export interface FicheProblematique {
  // A. Du thème à la question
  theme?: string;
  constat?: string;
  enjeu?: string;
  question?: string;
  uePrincipale?: UE;
  ueSecondaire?: UE;
  perimetre?: string;
  lieu?: "stage1" | "stage2"; // lieu de stage du thème (deux organisations) : un seul lieu à l'écrit (webinaire, 09/12/2026)
  // B. Faisabilité
  donnees?: string;
  methode?: string;
  sources?: string;
  accordTuteur?: boolean; // donné par le tuteur en entreprise dans son espace (audit P4)
  accordTuteurPar?: string;
  accordTuteurLe?: string;
  // C. Plan proposé (3.1 à 3.4) et validation par l'équipe
  plan: SousPartiePlan[];
  statutPlan?: "Déposé" | "Validé" | "À revoir"; // absent = brouillon
  planFaitEtValide?: FaitEtValide; // plan validé hors SupStage (reprise en cours d'année)
  commentairePlan?: string;
  deposeLe?: string;
  valideLe?: string;
  majLe?: string;
}

export interface Etudiant {
  id: string;
  prenom: string;
  nom: string;
  email: string;
  promo: Promo;
  statutInscription: StatutInscription;
  alternance?: TypeContrat; // profil : absent = parcours scolaire (stages) ; sinon alternant (contrat, jamais de stage)
  tuteurPedagogiqueId?: string;
  cv: DocumentDepose;
  lm: DocumentDepose;
  ficheObservation: FicheObservation;
  rapport: Rapport;
  journal: EntreeJournal[];
  autoPositionnement?: Partial<Record<Promo, AutoPositionnement>>;
  checklistGuide: Record<string, boolean>;
  suiviCours?: {
    vues: string[];
    qcm: Record<string, { score: number; total: number; date: string; ratees?: string[] }>; // ratees : id des questions manquées
    rendus?: Record<string, RenduDevoir>; // clé : id de la séance
  };
  ficheOrganisation?: FicheOrganisation; // préparation de la Partie 1, remplie pendant les stages
  ficheProblematique?: FicheProblematique; // préparation de la Partie 3 : thème, problématique, plan validé par l'équipe
  suiviRapport?: Record<string, SuiviPartie>; // clé : id de la partie du plan balisé
  candidaturesFaitEtValide?: FaitEtValide & { nombre: number }; // candidatures faites hors SupStage, ajoutées au compteur
}

/* ---------- Module « Cours UE 13 » ---------- */
export type TypeSupport = "Diaporama" | "Document" | "Vidéo" | "Exercice" | "Lien";
export type LivrableLie = "cv-lm" | "candidatures" | "observation" | "problematiques" | "rapport" | "charte-ia" | "soutenance";
export interface SupportCours { id: string; titre: string; url: string; type: TypeSupport }
export interface QuestionQcm { id: string; enonce: string; choix: string[]; bonne: number; explication?: string; notion?: string }
/** Dossier créé pour le devoir dans le Google Drive ou le OneDrive d'un enseignant (dépôt direct des élèves) */
/** Service où sont créés les dossiers des devoirs (choisi par chaque enseignant parmi ceux autorisés) */
export type ServiceDevoirs = "google_drive" | "onedrive" | "nuage";
export interface DossierDevoir { service: ServiceDevoirs; url?: string; proprietaire?: string; creeLe?: string }
export interface DevoirSeance { consigne: string; dateLimite?: string; format: "lien" | "texte" | "lien-ou-texte"; dossier?: DossierDevoir }
export interface RenduDevoir { lien?: string; texte?: string; fichier?: string; date: string; statut: "Rendu" | "Validé" | "À revoir"; commentaire?: string; corrigeLe?: string }
export interface Seance {
  id: string;
  titre: string;
  date?: string; // AAAA-MM-JJ
  dureeMin: number;
  objectifs: string[];
  notions: string[];
  aFaire?: string;
  livrable?: LivrableLie;
  supports: SupportCours[];
  devoir?: DevoirSeance;
  /** items du programme officiel travaillés (identifiants de PROGRAMME_UE13 : « 1.1 », « 2.2.1 »…) */
  programme?: string[];
  publiee: boolean;
}
export interface SequenceCours {
  id: string;
  promo: Promo;
  titre: string;
  objectif: string;
  seances: Seance[];
  qcm: QuestionQcm[];
}

/* ---------- Plan balisé du rapport de stage ---------- */
export type EtatPartie = "a-faire" | "en-cours" | "redige" | "relu";

/** Une sous-partie balisée du plan, avec sa consigne et un exemple */
export interface BlocTrame {
  id: string;
  titre: string;
  consigne: string;
  exemple?: string; // formulation réussie
  aEviter?: string; // formulation faible, pour comparer
}

export interface PartieTrame {
  id: string;
  court: string; // libellé court (ex. « Partie 1 »)
  titre: string;
  promos: Promo[]; // années où cette partie se travaille
  rapportKey?: "partie1" | "partie2" | "partie3"; // lien avec le statut et le commentaire de l'équipe
  pagesMin?: number;
  pagesMax?: number;
  horsTotal?: boolean; // non comptée dans les 40 pages
  objectif: string;
  attendus: string[];
  blocs: BlocTrame[];
  erreurs: string[];
  verifications: { id: string; libelle: string }[];
  hypothese?: boolean;
  alternance?: string[]; // consignes propres aux alternants (absent : consignes par défaut)
}

export interface TrameRapport {
  parties: PartieTrame[];
  majLe?: string;
  majPar?: string;
}

export interface SuiviPartie {
  etat: EtatPartie;
  verifs: Record<string, boolean>;
  notes?: string;
  majLe?: string;
}

export interface GrilleSoutenance {
  criteres: Record<string, number>;
  commentaire: string;
  date: string;
}

export interface Soutenance {
  id: string;
  etudiantId: string;
  date: string;
  heure: string;
  salle: string;
  juryUE13Id: string;
  juryTechniqueId: string;
  /** membre professionnel invité (soutenance blanche), comme dans la commission officielle : nom et qualité */
  membrePro?: string;
  grille?: GrilleSoutenance;
}

export type GuideId = "DCG1" | "DCG2" | "DCG3" | "TUTEUR";

export interface GuideSection {
  id: string;
  titre: string;
  contenu: string[];
  hypothese?: boolean; // contenu à vérifier dans le texte officiel
}

export interface Guide {
  id: GuideId;
  titre: string;
  sousTitre: string;
  dates: { id: string; libelle: string; date: string }[];
  sections: GuideSection[];
  consignesLocales: string[];
  checklist: { id: string; libelle: string }[];
  trames: string[]; // identifiants de trames téléchargeables
  ressources?: { id: string; titre: string; url: string }[]; // cours et supports (liens externes)
  diffusions: { date: string; cible: string; auteur: string }[];
}

export type TypeCompte = "enseignant" | "etudiant" | "tuteur";

export interface AccesUtilisateur {
  actif: boolean;
  admin?: boolean; // droits d'administration (enseignants uniquement)
  invitationLe?: string;
  derniereConnexion?: string;
}

export interface ImportJournal {
  date: string;
  type: "Élèves" | "Entreprises / tuteurs";
  fichier: string;
  crees: number;
  ignores: number;
  auteur: string;
}

export interface Session {
  role: Role;
  etudiantId: string;
  tuteurId: string;
}

export interface PeriodeStage { debut: string; fin: string }

/** Paramètres de calendrier réglables par l'équipe (page Calendrier & échéances) */
export interface Parametres {
  delaiAlerteConvention: number; // jours avant le début du stage
  delaiRappelEcheance: number; // une échéance est « proche » à moins de N jours
  periodesStage: Record<"DCG1" | "DCG2", PeriodeStage>;
  soutenances: {
    dateDebut: string; dateFin: string; heureDebut: string; heureFin: string; salle: string;
    /** exercice 1 (sujet) : présentation puis questions ; exercice 2 (situation de communication) : présentation puis questions */
    dureeExposeMin: number; dureeEntretienMin: number; dureeSituationExposeMin: number; dureeSituationQuestionsMin: number; pauseMin: number;
  };
  visites: {
    /** nombre maximal de visites confiées à un même enseignant (0 = sans limite) */
    maxParEnseignant: number;
    /** consignes remises au professeur qui effectue la visite, une par ligne */
    consignes: { titre: string; texte: string }[];
  };
  /** suivi des alternants (absent : valeurs par défaut) */
  alternance?: {
    premierEntretienJours: number; // délai du premier entretien après le début du contrat
    intervalleEntretiensJours: number; // écart maximal entre deux entretiens
  };
  /** plan balisé du rapport propre à l'établissement (absent : trame par défaut) */
  trameRapport?: TrameRapport;
  /** autorise une problématique de Partie 3 rattachée à l'UE 13 (absent : non) ; l'annexe 1 exige « au moins une UE du DCG » sans exclure l'UE 13 */
  ue13EnPartie3?: boolean;
  /** écarts de l'établissement au référentiel de la plateforme, par règle (absent : aucun) */
  derogations?: Partial<Record<string, Derogation>>;
  /** listes de référence propres à l'établissement (absente : liste de référence de SupStage) */
  listes?: ListesEtablissement;
  /** modules désactivés par l'établissement (absent ou true : actif) */
  modules?: Partial<Record<ModuleOptionnel, boolean>>;
  /** identité de l'établissement, reprise dans les conventions et l'interface */
  etablissement?: IdentiteEtablissement;
  /** textes propres à l'établissement (absent : texte par défaut) */
  textes?: TextesEtablissement;
  /** dossiers des devoirs : services que les enseignants peuvent relier, et celui conseillé (absent : tous) */
  devoirs?: { services: ServiceDevoirs[]; defaut?: ServiceDevoirs };
  /** destinataire des rapports déposés par les élèves (absent : tuteur pédagogique de chaque élève) */
  rapports?: { destinataire: "referent"; referentId: string };
}

export interface TextesEtablissement {
  invitationObjet?: string; invitationCorps?: string;
  /** dispositions ajoutées aux nouvelles conventions (article « Dispositions propres à l'établissement ») */
  clausesConvention?: string;
  accueilEtudiant?: string; accueilTuteur?: string;
}

export type ModuleOptionnel = "cours" | "alternance" | "visites" | "soutenances" | "statistiques" | "autopositionnement";
export interface IdentiteEtablissement {
  nom?: string; adresse?: string; codePostal?: string; ville?: string; uai?: string;
  telephone?: string; email?: string; siteWeb?: string;
  /** représentant qui signe les conventions (chef d'établissement ou délégataire) */
  representantNom?: string; representantFonction?: string;
  /** logo en data URL (PNG, redimensionné à 320 px au plus) */
  logo?: string;
}

export interface ListeEtablissement<T> { valeurs: T[]; majLe: string; majPar: string }
export interface ListesEtablissement {
  lieux?: ListeEtablissement<{ value: string; aide: string; recevabilite: "recevable" | "service" | "non" }>;
  mentions?: ListeEtablissement<{ id: string; libelle: string }>;
  rubriques?: ListeEtablissement<{ key: string; titre: string; aide: string }>;
  organisation?: ListeEtablissement<{ key: string; titre: string; aide: string }>; // fiche « Mon organisation et mes missions »
  problematique?: ListeEtablissement<{ key: string; titre: string; aide: string }>; // fiche « Thème et problématique »
  criteres?: ListeEtablissement<{ key: string; libelle: string; bloc: string; max: number; famille?: string }>;
  objetsEntretien?: ListeEtablissement<string>;
  competencesUE13?: ListeEtablissement<{ key: string; libelle: string; observable: string }>; // évaluation du tuteur et auto-positionnement
}
export type NomListe = keyof ListesEtablissement;

/** Valeur propre à l'établissement pour une règle du diplôme, avec son motif (vu par la plateforme) */
export interface Derogation { valeur: number; motif?: string; majLe: string; majPar: string }

export interface AppState {
  version: number;
  parametres?: Parametres; // absent des anciennes sauvegardes : valeurs par défaut
  session: Session;
  acces: Record<string, AccesUtilisateur>; // clé : "<type>:<id>"
  imports: ImportJournal[];
  anneeUniversitaire: string;
  dateClotureInscriptionsDCG3: string;
  enseignants: Enseignant[];
  tuteurs: TuteurEntreprise[];
  etudiants: Etudiant[];
  stages: Stage[];
  candidatures: Candidature[];
  soutenances: Soutenance[];
  guides: Guide[];
  cours?: SequenceCours[]; // module « Cours UE 13 » (une fiche par séquence, collection « cours » en ligne)
}
