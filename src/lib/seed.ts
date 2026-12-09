// Jeu de données de démonstration réaliste — année universitaire 2026-2027
import type {
  ConventionStage, RoleSignataire,
  AppState, Etudiant, Stage, Candidature, FicheObservation, Rapport, DocumentDepose,
  Problematique, VersionRapport, Promo, StatutInscription, Enseignant, TuteurEntreprise, Soutenance,
} from "./types";
import { MENTIONS_ATTESTATION, PARAMETRES_DEFAUT } from "./rules";
import { GUIDES_INITIAUX } from "./guides";
import { scellerDemo } from "./signature";
import { COURS_DEMO, progressionDemo } from "./cours";

const doc = (statut: DocumentDepose["statut"], fichier?: string, commentaire?: string, dateDepot = "2026-10-05"): DocumentDepose =>
  statut === "Non déposé" ? { statut } : { statut, fichier, commentaire, dateDepot, valideLe: statut === "Validé" ? "2026-10-12" : undefined };

const ficheVide = (): FicheObservation => ({
  statut: "Non déposé", intitule: "", qui: "", quoi: "", ou: "", quand: "", comment: "", combien: "", pourquoi: "",
});

const ficheRemplie = (statut: FicheObservation["statut"], contexte: string, commentaire?: string): FicheObservation => ({
  statut,
  dateDepot: "2026-06-20",
  valideLe: statut === "Validé" ? "2026-07-01" : undefined,
  commentaire,
  intitule: "Répartition des dossiers de clôture lors de la réunion hebdomadaire du service",
  qui: "Le chef de mission, deux collaborateurs comptables, moi (stagiaire).",
  quoi: "Répartir les dossiers de clôture mensuelle et fixer les priorités.",
  ou: `${contexte} ; salle de réunion du service.`,
  quand: "Un lundi matin de juin, début de la clôture mensuelle.",
  comment: "Réunion orale en présentiel, tableau de suivi projeté, compte rendu par mail.",
  combien: "4 personnes, 45 min (30 prévues), une quarantaine de dossiers.",
  pourquoi: "Tenir les délais de clôture en répartissant la charge de travail.",
  acteurs: "Le chef de mission (émetteur, position hiérarchique) cherche à tenir les délais ; les collaborateurs (récepteurs) défendent une charge équitable. Un collaborateur senior se place en rapport de force ; le stagiaire reste observateur.",
  message: "Message informatif (planning) puis prescriptif (attribution des dossiers). Clair sur le fond, mais l'argumentation sur les critères de répartition est absente, ce qui alimente le sentiment d'injustice.",
  canal: "Le présentiel est adapté pour arbitrer et voir les réactions ; le tableau partagé donne un support commun. Le non-verbal (soupirs, bras croisés) révèle la tension avant qu'elle ne soit exprimée.",
  freinsBruits: "Bruit sémantique (jargon technique non partagé avec le stagiaire), bruit psychologique (sentiment d'injustice), bruit technique (interruptions téléphoniques). Leviers : ordre du jour diffusé la veille, reformulation par le chef de mission.",
  resultats: "Répartition validée après 15 minutes de discussion ; le collaborateur obtient le report d'un dossier. La réunion déborde et le climat reste tendu jusqu'à la fin de semaine.",
  preconisations: "1. Diffuser la veille les critères de répartition (charge, compétences) pour objectiver la décision. 2. Couper les téléphones pendant la réunion. 3. Prévoir un point individuel en cas de désaccord plutôt qu'un débat en groupe (gestion du conflit, notions du cours).",
});

const rapportVide = (): Rapport => ({
  partie1: { statut: "Non déposé", pages: 0 },
  partie2: { statut: "Non déposé", pages: 0 },
  partie3: { statut: "Non déposé", pages: 0 },
  problematiques: [],
  versions: [],
  annexeCharteIA: false,
  anonymisation: false,
});

const pb = (id: string, intitule: string, ue: Problematique["ue"], statut: Problematique["statut"] = "Proposée", commentaire?: string): Problematique => ({ id, intitule, ue, statut, commentaire });

const version = (id: string, label: VersionRapport["label"], date: string, p1: number, p2: number, p3: number, ia: boolean, ano: boolean, annexes = 12): VersionRapport => ({
  id, label, date, fichier: `rapport_${label.toLowerCase()}.pdf`, pagesPdf: p1 + p2 + p3 + annexes + 3,
  pagesP1: p1, pagesP2: p2, pagesP3: p3, pagesAnnexes: annexes,
  checklist: { attestations: true, anonymisation: ano, charteIA: ia },
});

function etu(id: string, prenom: string, nom: string, promo: Promo, extra: Partial<Etudiant> = {}, statutInscription: StatutInscription = "Inscrit cursus complet"): Etudiant {
  return {
    id, prenom, nom, promo, statutInscription,
    email: `${prenom}.${nom}`.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") + "@etu.exemple.fr",
    cv: doc("Non déposé"), lm: doc("Non déposé"),
    ficheObservation: ficheVide(), rapport: rapportVide(), journal: [], checklistGuide: {},
    ...extra,
  };
}

const enseignants: Enseignant[] = [
  { id: "t1", prenom: "Claire", nom: "Morel", email: "c.morel@etab.exemple.fr", fonction: "Coordination UE 13", specialites: ["UE 13", "UE 7"], heuresUE13: 120, capaciteTutorat: 8 },
  { id: "t2", prenom: "Julien", nom: "Bernard", email: "j.bernard@etab.exemple.fr", fonction: "Enseignant UE 13", specialites: ["UE 13", "UE 12"], heuresUE13: 90, capaciteTutorat: 6 },
  { id: "t3", prenom: "Nadia", nom: "Haddad", email: "n.haddad@etab.exemple.fr", fonction: "Enseignant technique", specialites: ["UE 9", "UE 10"], heuresUE13: 0, capaciteTutorat: 5 },
  { id: "t4", prenom: "Marc", nom: "Lefebvre", email: "m.lefebvre@etab.exemple.fr", fonction: "Enseignant technique", specialites: ["UE 6", "UE 11"], heuresUE13: 0, capaciteTutorat: 5 },
  { id: "t5", prenom: "Sophie", nom: "Garnier", email: "s.garnier@etab.exemple.fr", fonction: "Enseignant technique", specialites: ["UE 1", "UE 2", "UE 3"], heuresUE13: 0, capaciteTutorat: 4 },
  { id: "t6", prenom: "Karim", nom: "Benali", email: "k.benali@etab.exemple.fr", fonction: "Enseignant technique", specialites: ["UE 4", "UE 5"], heuresUE13: 0, capaciteTutorat: 4 },
  { id: "t7", prenom: "Élodie", nom: "Fontaine", email: "e.fontaine@etab.exemple.fr", fonction: "Enseignant technique", specialites: ["UE 8", "UE 7"], heuresUE13: 0, capaciteTutorat: 3 },
];

const tuteurs: TuteurEntreprise[] = [
  { id: "ty1", prenom: "Philippe", nom: "Durand", fonction: "Expert-comptable associé", entreprise: "Cabinet Durand & Associés", email: "p.durand@cabinet-durand.exemple.fr", telephone: "04 72 00 11 22", magicToken: "mlk-7f3a9c21" },
  { id: "ty2", prenom: "Isabelle", nom: "Perrin", fonction: "Responsable comptable", entreprise: "Groupe Alimentaire Rhône SA", email: "i.perrin@gar.exemple.fr", telephone: "04 78 33 44 55", magicToken: "mlk-b82e10d4" },
  { id: "ty3", prenom: "Thomas", nom: "Royer", fonction: "Contrôleur de gestion", entreprise: "Industries Mécaniques du Centre", email: "t.royer@imc.exemple.fr", telephone: "04 73 12 98 76", magicToken: "mlk-c45d77e0" },
  { id: "ty4", prenom: "Amandine", nom: "Colin", fonction: "Cheffe de mission audit", entreprise: "Audit Conseil Lyon", email: "a.colin@acl.exemple.fr", telephone: "04 72 45 67 89", magicToken: "mlk-d19f02aa" },
  { id: "ty5", prenom: "Rachid", nom: "Mansouri", fonction: "Directeur administratif et financier", entreprise: "Association Solidarité Habitat", email: "r.mansouri@ash.exemple.fr", telephone: "04 77 21 43 65", magicToken: "mlk-e6a3b5f1" },
  { id: "ty6", prenom: "Céline", nom: "Vidal", fonction: "Gestionnaire paie", entreprise: "Mairie de Villeurbanne – Service RH", email: "c.vidal@mairie.exemple.fr", telephone: "04 78 03 67 00", magicToken: "mlk-f0c8e9b2" },
  { id: "ty7", prenom: "Olivier", nom: "Marchand", fonction: "Expert-comptable", entreprise: "Fiduciaire Marchand", email: "o.marchand@fidmarchand.exemple.fr", telephone: "04 74 55 66 77", magicToken: "mlk-a2b4c6d8" },
];

const decaler = (iso: string, jours: number) => { const d = new Date(iso + "T10:00:00"); d.setDate(d.getDate() + jours); return d.toISOString(); };

/** Convention pré-remplie avec les signatures déjà apposées (dans l'ordre du circuit). */
function conv(stageId: string, etudiantId: string, tuteurId: string | undefined, dateDebut: string, roles: RoleSignataire[]): ConventionStage {
  const e = etudiants.find((x) => x.id === etudiantId);
  const t = tuteurs.find((x) => x.id === tuteurId);
  // Les signatures de démonstration sont toujours datées dans le passé
  const joursAvant = Math.round((new Date(dateDebut + "T10:00:00").getTime() - Date.now()) / 86400000);
  const base = Math.min(-28, -joursAvant - 10);
  const sig: ConventionStage["signatures"] = {};
  roles.forEach((r, i) => {
    sig[r] = {
      nom: r === "etudiant" ? `${e?.prenom} ${e?.nom}` : r === "tuteur" ? `${t?.prenom} ${t?.nom}` : "Claire Morel",
      qualite: r === "etudiant" ? "Stagiaire" : r === "tuteur" ? `${t?.fonction ?? "Tuteur"}, ${t?.entreprise ?? ""}` : "Coordinatrice UE 13, pour le chef d'établissement",
      date: decaler(dateDebut, base + i * 3),
      empreinte: `sha256:${(stageId + r).split("").reduce((h, c) => ((h << 5) - h + c.charCodeAt(0)) | 0, 7).toString(16).replace("-", "")}a9c3`,
    };
  });
  return { reference: `CONV-${dateDebut.slice(0, 4)}-${stageId.toUpperCase()}`, dateCreation: decaler(dateDebut, base - 2), horaires: "35 h hebdomadaires, du lundi au vendredi", gratificationHoraire: 0, avantages: "Accès au restaurant d'entreprise", signatures: sig };
}

/** Lieu de stage de démonstration, déduit du secteur (annexe 1 de l'arrêté du 4 août 2025) */
function lieuDemo(secteur: string): Partial<Stage> {
  if (secteur === "Expertise comptable") return { typeOrganisme: "Cabinet d'expertise comptable", service: "Pôle comptabilité", fonction: "Assistant(e) comptable stagiaire" };
  if (secteur === "Audit") return { typeOrganisme: "Commissariat aux comptes", service: "Audit légal", fonction: "Assistant(e) auditeur stagiaire" };
  if (secteur === "Secteur public") return { typeOrganisme: "Collectivité publique", service: "Ressources humaines (paie)", serviceComptableFinancier: false, fonction: "Assistant(e) paie stagiaire" };
  return { typeOrganisme: "Entreprise", service: "Direction administrative et financière", serviceComptableFinancier: true, fonction: "Assistant(e) comptable stagiaire" };
}

const st = (id: string, etudiantId: string, niveau: Stage["niveau"], entreprise: string, ville: string, secteur: string, tuteurId: string | undefined, dateDebut: string, dateFin: string, attestation: Stage["attestation"]["statut"], extra: Partial<Stage> = {}): Stage => ({
  id, etudiantId, niveau, entreprise, ville, secteur, tuteurId, dateDebut, dateFin,
  semaines: extra.semaines ?? (niveau === "DCG1" ? 3 : niveau === "DCG2" ? 5 : 4),
  missions: extra.missions ?? "Saisie et révision des comptes, rapprochements bancaires, préparation des déclarations de TVA, participation aux réunions de service.",
  convention: "Validé", ficheSignaletique: "Validé",
  ...lieuDemo(secteur),
  attestation: attestation === "Manquante" ? { statut: "Manquante" }
    : attestation === "Validée équipe" ? { statut: attestation, dateSignature: dateFin, dateEdition: dateFin, mentions: MENTIONS_ATTESTATION.map((m) => m.id), signataire: "Attestation officielle vérifiée par l'équipe" }
    : { statut: attestation, dateSignature: dateFin, signataire: "Tuteur entreprise (signature électronique)" },
  pointMiParcours: { fait: dateFin < "2026-11-26", date: dateFin < "2026-11-26" ? dateDebut : undefined, commentaire: dateFin < "2026-11-26" ? "Stagiaire impliqué, bonne intégration dans l'équipe." : undefined },
  visaConfidentialite: attestation !== "Manquante",
  ...extra,
  conventionDoc: "conventionDoc" in extra ? extra.conventionDoc : (extra.convention ?? "Validé") === "Validé" ? conv(id, etudiantId, tuteurId, dateDebut, ["etudiant", "tuteur", "etablissement"]) : undefined,
});

const etudiants: Etudiant[] = [
  // ---------------- DCG 1 ----------------
  etu("e1", "Léa", "Martin", "DCG1", { cv: doc("Validé", "CV_Lea_Martin.pdf", "Mise en page claire."), lm: doc("À revoir", "LM_Lea_Martin.pdf", "Personnaliser l'accroche selon le cabinet ciblé.") }),
  etu("e2", "Hugo", "Petit", "DCG1", { cv: doc("Déposé", "CV_Hugo_Petit.pdf"), lm: doc("Déposé", "LM_Hugo_Petit.docx") }),
  etu("e3", "Inès", "Dubois", "DCG1", { cv: doc("Validé", "CV_Ines_Dubois.pdf"), lm: doc("Validé", "LM_Ines_Dubois.pdf"), ficheObservation: { ...ficheRemplie("Déposé", "Audit Conseil Lyon, pôle audit légal"), dateDepot: "2026-11-24" } }),
  etu("e4", "Yanis", "Moreau", "DCG1", { cv: doc("Validé", "CV_Yanis_Moreau.pdf"), lm: doc("Validé", "LM_Yanis_Moreau.pdf") }),
  etu("e5", "Chloé", "Lambert", "DCG1"),
  etu("e6", "Adam", "Rousseau", "DCG1", { alternance: "Contrat de professionnalisation", cv: doc("À revoir", "CV_Adam_Rousseau.pdf", "Ajouter les compétences logicielles (tableur, logiciel comptable)."), lm: doc("Non déposé") }),

  // ---------------- DCG 2 ----------------
  etu("e7", "Manon", "Girard", "DCG2", {
    tuteurPedagogiqueId: "t3",
    cv: doc("Validé", "CV_Manon_Girard.pdf"), lm: doc("Validé", "LM_Manon_Girard.pdf"),
    ficheObservation: ficheRemplie("Validé", "Cabinet Durand & Associés, mission de révision"),
    ficheOrganisation: {
      formeJuridique: "SARL d'expertise comptable", secteur: "Expertise comptable, conseil social et juridique aux TPE-PME", effectif: "18 salariés (juin 2026)",
      chiffreAffaires: "1,6 M€ (exercice 2025)", clientele: "560 clients, surtout des TPE du commerce et de l'artisanat de la métropole",
      sources: "Entretien avec l'expert-comptable associé (5 juin 2026) ; site du cabinet ; Infogreffe.",
      organigramme: "Deux associés ; trois chefs de mission encadrent chacun un pôle (comptable, social, juridique) ; deux assistantes administratives rattachées aux associés.",
      environnement: "Concurrence des plateformes comptables en ligne ; obligations de l'Ordre des experts-comptables ; facturation électronique à préparer pour 2026-2027.",
      service: "Le pôle comptable tient la comptabilité et établit les comptes annuels des clients ; il transmet les éléments de paie au pôle social.",
      interlocuteurs: "Chef de mission du pôle comptable (tuteur), deux collaborateurs comptables, l'associé en charge de la révision.",
      outils: "Logiciel de production comptable, tableur, outil de GED, messagerie interne.", autonomie: "Saisie et lettrage seul(e) dès la 2e semaine ; révision toujours contrôlée par le chef de mission.",
      missions: [
        { id: "mi7a", niveau: "DCG1", mission: "Saisie des pièces d'achats et de ventes", periode: "semaines 1 et 2", ue: "UE 9", competence: "Rigueur, maîtrise du logiciel", difficulte: "Pièces incomplètes : liste des manquants envoyée au client" },
        { id: "mi7b", niveau: "DCG1", mission: "Lettrage des comptes clients", periode: "semaine 2", ue: "UE 9", competence: "Analyse des écarts", difficulte: "Règlements non justifiés, résolus avec le chef de mission" },
        { id: "mi7c", niveau: "DCG1", mission: "Aide à la préparation d'un dossier de révision (cycle fournisseurs)", periode: "semaine 3", ue: "UE 10", competence: "Contrôle par cycles, feuilles de travail sous la conduite du chef de mission", difficulte: "" },
      ],
      majLe: "2026-07-03",
    },
    ficheProblematique: {
      theme: "La clôture mensuelle des comptes dans une PME industrielle",
      constat: "Chez Industries Mécaniques du Centre, la clôture mensuelle prend 12 jours ouvrés ; la direction financière souhaite disposer des comptes en 5 jours.",
      enjeu: "Piloter plus tôt les marges et la trésorerie, et réduire les écritures correctives de fin d'année.",
      question: "Comment fiabiliser et accélérer la clôture mensuelle d'une PME industrielle sans alourdir la charge du service comptable ?",
      uePrincipale: "UE 10", ueSecondaire: "UE 11",
      perimetre: "Service comptable, clôtures de janvier à juin 2027 ; hors consolidation du groupe.",
      donnees: "Calendrier de clôture, liste des écritures d'inventaire, délais de réception des factures fournisseurs, tableau des écritures correctives.",
      methode: "Entretiens avec le responsable comptable et deux comptables ; observation de deux clôtures ; analyse des délais sur six mois.",
      sources: "Manuel de comptabilité approfondie (UE 10) ; guide de l'Ordre sur la clôture rapide ; article sur le « fast close » (2023).",
      accordTuteur: true, accordTuteurPar: "Thomas Royer", accordTuteurLe: "2026-11-28T10:15:00.000Z",
      plan: [
        { id: "sp7a", titre: "3.1 Clôture mensuelle et fiabilité de l'information comptable : notions et enjeux", contenu: "Principes comptables (indépendance des exercices, prudence), écritures d'inventaire, notion de « clôture rapide »." },
        { id: "sp7b", titre: "3.2 Diagnostic : une clôture de 12 jours freinée par les factures tardives et les corrections manuelles", contenu: "Chronologie des six dernières clôtures, causes des retards, part des écritures correctives ; entretiens avec l'équipe." },
        { id: "sp7c", titre: "3.3 Propositions : calendrier partagé, cut-off fournisseurs et automatisation des provisions", contenu: "Trois mesures hiérarchisées, avec gain de délai attendu, coût et limites ; regard du contrôle de gestion (UE 11)." },
        { id: "sp7d", titre: "3.4 Conclusion : vers une clôture en 5 jours ?", contenu: "Réponse à la question, limites (période courte, une seule entité), ouverture sur la facturation électronique." },
      ],
      statutPlan: "Déposé", deposeLe: "2026-12-01", majLe: "2026-12-01",
    },
    rapport: { ...rapportVide(), partie1: { statut: "Validé", pages: 5 }, partie2: { statut: "Déposé", pages: 3 }, versions: [{ ...version("v7a", "V1", "2026-11-13", 5, 0, 0, true, true, 4), annee: "DCG2" }, { ...version("v7b", "V2", "2026-12-04", 5, 3, 0, true, true, 6), annee: "DCG2" }], problematiques: [
      pb("pb7a", "Comment fiabiliser le processus de clôture mensuelle d'une PME industrielle ?", "UE 10", "Validée"),
      pb("pb7b", "Le tableau de bord comme outil de dialogue de gestion", "UE 11"),
      pb("pb7c", "Optimiser le BFR par la relance client", "UE 6", "À revoir", "Trop large : cibler un segment client."),
    ] },
    journal: [
      { id: "j7b", date: "2026-06-16", texte: "Appel d'un client mécontent d'une relance : la collaboratrice a reformulé sa demande avant de répondre.", etiquette: "communication" },
      { id: "j7a", date: "2026-06-05", texte: "Première semaine : découverte du logiciel de production et des dossiers clients.", etiquette: "partie1" },
    ],
    autoPositionnement: { DCG1: { niveaux: { oral: 2, ecrit: 2, information: 3, equipe: 3, confidentialite: 4 }, commentaire: "J'ose davantage poser des questions ; mes courriels restent trop longs.", date: "2026-10-09" } },
  }),
  etu("e8", "Lucas", "Faure", "DCG2", {
    tuteurPedagogiqueId: "t4",
    cv: doc("Validé", "CV_Lucas_Faure.pdf"), lm: doc("Validé", "LM_Lucas_Faure.pdf"),
    ficheObservation: ficheRemplie("Validé", "Groupe Alimentaire Rhône SA, service comptabilité fournisseurs"),
    rapport: { ...rapportVide(), partie1: { statut: "À revoir", pages: 7, commentaire: "Dépasse le maximum de 6 pages : condenser la présentation de l'organisation." }, partie2: { statut: "Non déposé", pages: 0 }, problematiques: [
      pb("pb8a", "Les coûts cachés de la non-qualité dans une industrie mécanique", "UE 11", "Validée"),
      pb("pb8b", "Choix de financement d'un investissement de capacité", "UE 6"),
      pb("pb8c", "Mise en place d'un rapprochement bancaire automatisé", "UE 8"),
    ] },
    journal: [
      { id: "j8a", date: "2026-06-02", texte: "Prise de poste au service comptabilité fournisseurs : présentation des procédures de saisie." },
      { id: "j8b", date: "2026-06-11", texte: "Participation à la réunion mensuelle du service comptable (observation)." },
    ],
  }),
  etu("e9", "Sarah", "Benoit", "DCG2", {
    cv: doc("Validé", "CV_Sarah_Benoit.pdf"), lm: doc("Validé", "LM_Sarah_Benoit.pdf"),
    ficheObservation: { ...ficheRemplie("Déposé", "Association Solidarité Habitat, service financier"), dateDepot: "2026-09-15" },
    rapport: { ...rapportVide(), partie1: { statut: "Déposé", pages: 6 }, problematiques: [
      pb("pb9a", "Le contrôle de gestion dans une association : quels indicateurs pour les financeurs ?", "UE 11"),
      pb("pb9b", "Les spécificités comptables des associations", "UE 10"),
      pb("pb9c", "La rescrit fiscal mécénat", "UE 4"),
    ] },
  }),
  etu("e10", "Théo", "Mercier", "DCG2", {
    tuteurPedagogiqueId: "t1",
    cv: doc("Validé", "CV_Theo_Mercier.pdf"), lm: doc("Validé", "LM_Theo_Mercier.pdf"),
    ficheObservation: ficheRemplie("Validé", "Fiduciaire Marchand, pôle social"),
    rapport: { ...rapportVide(), partie1: { statut: "Validé", pages: 6 }, partie2: { statut: "Validé", pages: 4 }, problematiques: [
      pb("pb10a", "Dématérialisation des bulletins de paie : enjeux pour un cabinet", "UE 3", "Validée"),
      pb("pb10b", "La facturation électronique obligatoire et les TPE clientes", "UE 4", "Validée"),
      pb("pb10c", "Externaliser la paie : analyse coûts-bénéfices", "UE 11"),
    ] },
  }),
  etu("e11", "Camille", "Roux", "DCG2", {
    cv: doc("Validé", "CV_Camille_Roux.pdf"), lm: doc("Validé", "LM_Camille_Roux.pdf"),
    ficheObservation: ficheRemplie("Validé", "Mairie de Villeurbanne, service RH"),
    rapport: { ...rapportVide(), partie1: { statut: "Déposé", pages: 5 }, problematiques: [
      pb("pb11a", "Le pilotage de la masse salariale dans une collectivité", "UE 11"),
      pb("pb11b", "Le régime indemnitaire RIFSEEP : lisibilité et communication aux agents", "UE 3"),
      pb("pb11c", "Comptabilité publique et M57", "UE 9"),
    ] },
  }),
  etu("e12", "Nathan", "Blanc", "DCG2", {
    alternance: "Apprentissage",
    cv: doc("Validé", "CV_Nathan_Blanc.pdf"), lm: doc("Validé", "LM_Nathan_Blanc.pdf"),
    ficheObservation: ficheRemplie("Validé", "Cabinet Durand & Associés, pôle juridique"),
    rapport: { ...rapportVide(), problematiques: [pb("pb12a", "Le choix de la forme sociale lors d'une création d'entreprise", "UE 2")] },
  }),

  // ---------------- DCG 3 ----------------
  etu("e13", "Emma", "Chevalier", "DCG3", {
    tuteurPedagogiqueId: "t3",
    cv: doc("Validé", "CV_Emma_Chevalier.pdf"), lm: doc("Validé", "LM_Emma_Chevalier.pdf"),
    ficheObservation: ficheRemplie("Validé", "Industries Mécaniques du Centre, direction financière"),
    rapport: {
      partie1: { statut: "Validé", pages: 6 }, partie2: { statut: "Validé", pages: 4 }, partie3: { statut: "Validé", pages: 26 },
      problematiques: [
        pb("pb13a", "Comment le passage aux normes de consolidation modifie-t-il la communication financière d'un groupe industriel ?", "UE 10", "Retenue"),
        pb("pb13b", "Les écarts sur coûts standards comme outil de dialogue", "UE 11", "Validée"),
        pb("pb13c", "Le crédit d'impôt recherche dans une ETI", "UE 4"),
      ],
      versions: [version("v13a", "V1", "2026-10-10", 6, 4, 18, false, true), version("v13b", "V2", "2026-11-05", 6, 4, 24, true, true), version("v13c", "Définitive", "2026-11-20", 6, 4, 26, true, true)],
      annexeCharteIA: true, anonymisation: true,
    },
    journal: [{ id: "j13a", date: "2026-11-20", texte: "Dépôt de la version définitive après relecture du tuteur pédagogique." }],
  }),
  etu("e14", "Louis", "Garcia", "DCG3", {
    tuteurPedagogiqueId: "t4",
    cv: doc("Validé", "CV_Louis_Garcia.pdf"), lm: doc("Validé", "LM_Louis_Garcia.pdf"),
    ficheObservation: ficheRemplie("Validé", "Audit Conseil Lyon, mission d'audit légal"),
    rapport: {
      partie1: { statut: "Validé", pages: 6 }, partie2: { statut: "Validé", pages: 4 }, partie3: { statut: "À revoir", pages: 18, commentaire: "Sous le minimum de 20 pages fixé pour la partie 3 par l'annexe 1 de l'arrêté : développer la partie analyse." },
      problematiques: [pb("pb14a", "L'évaluation du contrôle interne dans les PME auditées", "UE 11", "Retenue"), pb("pb14b", "La communication des anomalies significatives à la direction", "UE 10", "Validée"), pb("pb14c", "Audit et cybersécurité", "UE 8")],
      versions: [version("v14a", "V1", "2026-10-15", 6, 4, 14, false, false), version("v14b", "V2", "2026-11-18", 6, 4, 18, false, true)],
      annexeCharteIA: false, anonymisation: true,
    },
  }),
  etu("e15", "Jade", "Fournier", "DCG3", {
    tuteurPedagogiqueId: "t5",
    cv: doc("Validé", "CV_Jade_Fournier.pdf"), lm: doc("Validé", "LM_Jade_Fournier.pdf"),
    ficheObservation: ficheRemplie("Validé", "Fiduciaire Marchand, service juridique"),
    rapport: {
      partie1: { statut: "Validé", pages: 5 }, partie2: { statut: "Déposé", pages: 5 }, partie3: { statut: "Déposé", pages: 22 },
      problematiques: [pb("pb15a", "La rupture conventionnelle : sécuriser l'accompagnement des TPE", "UE 3", "Retenue"), pb("pb15b", "Le pacte d'associés dans les SAS", "UE 2", "Validée"), pb("pb15c", "La transmission d'entreprise familiale", "UE 4")],
      versions: [version("v15a", "V1", "2026-11-12", 5, 5, 22, true, true)],
      annexeCharteIA: true, anonymisation: true,
    },
  }),
  etu("e16", "Raphaël", "Morin", "DCG3", {
    tuteurPedagogiqueId: "t2",
    rapport: {
      partie1: { statut: "Validé", pages: 6 }, partie2: { statut: "Validé", pages: 4 }, partie3: { statut: "Déposé", pages: 21 },
      problematiques: [pb("pb16a", "Le prévisionnel de trésorerie comme outil de négociation bancaire", "UE 6", "Retenue")],
      versions: [version("v16a", "V1", "2026-11-14", 6, 4, 21, true, true)],
      annexeCharteIA: true, anonymisation: true,
    },
  }, "Dispensé BTS CG"),
  etu("e17", "Zoé", "Laurent", "DCG3", {
    tuteurPedagogiqueId: "t1",
    rapport: {
      partie1: { statut: "Déposé", pages: 6, commentaire: "Rattrapage P1 en cours." }, partie2: { statut: "Non déposé", pages: 0, commentaire: "Rattrapage P2 : fiche d'observation à produire à partir du stage DCG 3." }, partie3: { statut: "Non déposé", pages: 0 },
      problematiques: [pb("pb17a", "La relation client dans un cabinet en croissance", "UE 7", "Proposée"), pb("pb17b", "Le tableau de bord RSE", "UE 11"), pb("pb17c", "Fiscalité de l'économie sociale et solidaire", "UE 4")],
      versions: [], annexeCharteIA: false, anonymisation: false,
    },
  }, "Admis parallèle - Rattrapage P1/P2"),
  etu("e18", "Gabriel", "Lefèvre", "DCG3", {
    cv: doc("Validé", "CV_Gabriel_Lefevre.pdf"), lm: doc("Validé", "LM_Gabriel_Lefevre.pdf"),
    ficheObservation: ficheRemplie("Validé", "Groupe Alimentaire Rhône SA, trésorerie"),
    rapport: {
      partie1: { statut: "Validé", pages: 6 }, partie2: { statut: "Validé", pages: 4 }, partie3: { statut: "Déposé", pages: 20 },
      problematiques: [pb("pb18a", "La gestion du risque de change dans une PME exportatrice", "UE 6", "Retenue"), pb("pb18b", "Le cash pooling dans un groupe", "UE 6", "Validée")],
      versions: [version("v18a", "V1", "2026-11-10", 6, 4, 20, true, true)],
      annexeCharteIA: true, anonymisation: true,
    },
  }),
];

const stages: Stage[] = [
  // DCG 1 (année en cours)
  st("s3", "e3", "DCG1", "Audit Conseil Lyon", "Lyon", "Audit / Expertise comptable", "ty4", "2027-06-07", "2027-06-25", "Manquante", { pointMiParcours: { fait: false }, missions: "Découverte de la mission d'audit légal : circularisations, tests de procédures, préparation des dossiers de travail." }),
  st("s4", "e4", "DCG1", "Fiduciaire Marchand", "Villefranche-sur-Saône", "Expertise comptable", "ty7", "2027-06-07", "2027-06-25", "Manquante", { visaConfidentialite: false }),
  // DCG 2 : stages DCG 1 de l'an passé + stage DCG 2
  st("s7a", "e7", "DCG1", "Cabinet Durand & Associés", "Lyon", "Expertise comptable", "ty1", "2026-06-01", "2026-06-19", "Validée équipe", { evaluation: { competencesTechniques: 4, postureCommunication: 4, autonomie: 3, appreciationGlobale: 4, commentaire: "Stagiaire sérieuse et impliquée.", date: "2026-06-19", ue13: { oral: 3, ecrit: 2, information: 3, equipe: 3, confidentialite: 4 } } }),
  st("s7b", "e7", "DCG2", "Industries Mécaniques du Centre", "Clermont-Ferrand", "Industrie", "ty3", "2027-06-07", "2027-07-09", "Manquante", { pointMiParcours: { fait: false }, convention: "Déposé", ficheSignaletique: "Non déposé", conventionDoc: conv("s7b", "e7", "ty3", "2027-01-11", ["etudiant"]) }),
  st("s11b", "e11", "DCG2", "Mairie de Villeurbanne – Service RH", "Villeurbanne", "Secteur public", "ty6", "2027-06-07", "2027-07-09", "Manquante", { pointMiParcours: { fait: false }, convention: "Déposé", ficheSignaletique: "Validé", conventionDoc: conv("s11b", "e11", "ty6", "2026-12-07", ["etudiant", "tuteur"]), missions: "Préparation de la paie de décembre, contrôle des éléments variables, appui à la clôture budgétaire." }),
  st("s1", "e1", "DCG1", "Cabinet Durand & Associés", "Lyon", "Expertise comptable", "ty1", "2027-06-07", "2027-06-25", "Manquante", { pointMiParcours: { fait: false }, convention: "Non déposé", ficheSignaletique: "Non déposé", conventionDoc: undefined }),
  st("s8a", "e8", "DCG1", "Groupe Alimentaire Rhône SA", "Lyon", "Agroalimentaire", "ty2", "2026-06-01", "2026-06-19", "Signée tuteur", { evaluation: { competencesTechniques: 3, postureCommunication: 4, autonomie: 4, appreciationGlobale: 4, commentaire: "Très bonne intégration.", date: "2026-06-19" } }),
  st("s8b", "e8", "DCG2", "Industries Mécaniques du Centre", "Clermont-Ferrand", "Industrie", "ty3", "2027-06-07", "2027-07-09", "Manquante", { pointMiParcours: { fait: false }, missions: "Mise à jour du reporting mensuel, analyse des écarts budgétaires, préparation du comité de direction." }),
  st("s9a", "e9", "DCG1", "Association Solidarité Habitat", "Saint-Étienne", "Économie sociale et solidaire", "ty5", "2026-06-01", "2026-06-19", "Manquante", { visaConfidentialite: false }),
  st("s10a", "e10", "DCG1", "Fiduciaire Marchand", "Villefranche-sur-Saône", "Expertise comptable", "ty7", "2026-06-01", "2026-06-19", "Validée équipe"),
  st("s11a", "e11", "DCG1", "Mairie de Villeurbanne – Service RH", "Villeurbanne", "Secteur public", "ty6", "2026-06-01", "2026-06-19", "Signée tuteur"),
  // Alternant (démonstration) : contrat d'apprentissage sur DCG 2 et DCG 3, validé par l'équipe, un entretien de démarrage
  st("s12c", "e12", "DCG2", "Cabinet Durand & Associés", "Lyon", "Expertise comptable", "ty1", "2026-09-01", "2028-08-31", "Manquante", {
    semaines: 52, convention: "Validé", ficheSignaletique: "Validé", conventionDoc: undefined, pointMiParcours: { fait: false }, visaConfidentialite: false,
    missions: "Tenue et révision de dossiers clients (TPE), déclarations de TVA, préparation des bilans, accueil téléphonique des clients du cabinet.",
    contrat: { type: "Apprentissage", rythme: "2 jours à l'école, 3 jours au cabinet", joursEntrepriseParSemaine: 3, cfa: "CFA partenaire de l'établissement" },
    conventionManuelle: { dateSignature: "2026-08-25", valideLe: "2026-09-02T09:15:00.000Z", validePar: "Claire Morel", email: "c.morel@etab.exemple.fr" },
    journalConvention: [{ date: "2026-09-02T09:15:00.000Z", par: "Claire Morel", email: "c.morel@etab.exemple.fr", action: "Contrat validé : signé à la main le 25/08/2026 (sans copie numérisée)" }],
    entretiens: [{
      id: "ent12a", date: "2026-10-08", objet: "Entretien de démarrage", mode: "Sur place", enseignantId: "t1",
      participants: "Philippe Durand (maître d'apprentissage), Nathan Blanc, Claire Morel",
      missions: "Prise en main du logiciel de production, saisie de trois dossiers de TPE, préparation des déclarations de TVA mensuelles.",
      progression: "Intégration rapide dans l'équipe. Doit gagner en aisance au téléphone avec les clients.",
      lienUE13: "Échanges téléphoniques avec les clients pour obtenir les pièces manquantes : situation intéressante pour la Partie 2.",
      alerte: false, suite: "Point d'étape en janvier, avant la période fiscale.", redigePar: "Claire Morel", redigeLe: "2026-10-08T16:00:00.000Z",
    }],
  }),
  // DCG 3 : historiques
  st("s13a", "e13", "DCG1", "Fiduciaire Marchand", "Villefranche-sur-Saône", "Expertise comptable", "ty7", "2025-06-02", "2025-06-20", "Validée équipe"),
  st("s13b", "e13", "DCG2", "Industries Mécaniques du Centre", "Clermont-Ferrand", "Industrie", "ty3", "2026-06-01", "2026-07-03", "Validée équipe", { evaluation: { competencesTechniques: 5, postureCommunication: 4, autonomie: 5, appreciationGlobale: 5, commentaire: "Excellente stagiaire, force de proposition.", date: "2026-07-03" } }),
  st("s14a", "e14", "DCG1", "Audit Conseil Lyon", "Lyon", "Audit", "ty4", "2025-06-02", "2025-06-20", "Validée équipe"),
  st("s14b", "e14", "DCG2", "Audit Conseil Lyon", "Lyon", "Audit", "ty4", "2026-06-01", "2026-07-03", "Validée équipe"),
  st("s15a", "e15", "DCG1", "Fiduciaire Marchand", "Villefranche-sur-Saône", "Expertise comptable", "ty7", "2025-06-02", "2025-06-20", "Validée équipe"),
  st("s15b", "e15", "DCG2", "Cabinet Durand & Associés", "Lyon", "Expertise comptable", "ty1", "2026-06-01", "2026-07-03", "Manquante", { visaConfidentialite: false }),
  st("s17a", "e17", "DCG3", "Cabinet Durand & Associés", "Lyon", "Expertise comptable", "ty1", "2026-09-07", "2026-10-30", "Validée équipe", { semaines: 8, missions: "Stage de mise à niveau (admission parallèle) : tenue comptable, déclarations fiscales, relation client." }),
  st("s18a", "e18", "DCG1", "Groupe Alimentaire Rhône SA", "Lyon", "Agroalimentaire", "ty2", "2025-06-02", "2025-06-20", "Validée équipe"),
  st("s18b", "e18", "DCG2", "Groupe Alimentaire Rhône SA", "Lyon", "Agroalimentaire", "ty2", "2026-06-01", "2026-07-03", "Validée équipe"),
];

let cId = 0;
const cand = (etudiantId: string, entreprise: string, ville: string, typeStructure: Candidature["typeStructure"], canal: Candidature["canal"], statut: Candidature["statut"], date: string, relances = 0): Candidature =>
  ({ id: `c${++cId}`, etudiantId, entreprise, ville, typeStructure, canal, statut, date, relances });

const candidatures: Candidature[] = [
  cand("e1", "Cabinet Durand & Associés", "Lyon", "Cabinet d'expertise comptable", "Candidature spontanée", "Entretien", "2026-10-02", 1),
  cand("e1", "KPMG Lyon", "Lyon", "Cabinet d'expertise comptable", "Réponse à une offre", "Refusée", "2026-10-03"),
  cand("e1", "Banque Populaire AURA", "Lyon", "Banque / Assurance", "Forum / Salon", "Envoyée", "2026-10-15"),
  cand("e1", "Fiduciaire Marchand", "Villefranche-sur-Saône", "Cabinet d'expertise comptable", "Plateforme école", "Relancée", "2026-10-20", 2),
  cand("e1", "Métropole de Lyon", "Lyon", "Secteur public", "Réponse à une offre", "Envoyée", "2026-11-04"),
  cand("e1", "Groupe SEB", "Écully", "Entreprise privée", "LinkedIn", "Envoyée", "2026-11-10"),
  cand("e1", "Restos du Cœur 69", "Lyon", "Association", "Réseau personnel", "Relancée", "2026-11-12", 1),
  cand("e2", "In Extenso", "Lyon", "Cabinet d'expertise comptable", "Candidature spontanée", "Envoyée", "2026-11-03"),
  cand("e2", "Boulangerie Paul", "Lyon", "Entreprise privée", "Réseau personnel", "Refusée", "2026-11-05"),
  cand("e2", "Fiducial", "Lyon", "Cabinet d'expertise comptable", "Plateforme école", "Envoyée", "2026-11-18"),
  ...["Audit Conseil Lyon", "Mazars", "Grant Thornton", "Exco", "Cabinet Lamy", "Orféo", "Sofidec", "Groupama", "Crédit Agricole"].map((n, i) =>
    cand("e3", n, "Lyon", i < 7 ? "Cabinet d'expertise comptable" : "Banque / Assurance", i % 2 ? "Candidature spontanée" : "Réponse à une offre", i === 0 ? "Acceptée" : i < 3 ? "Refusée" : "Envoyée", `2026-09-${String(10 + i).padStart(2, "0")}`, i % 3 === 0 ? 1 : 0)),
  ...["Fiduciaire Marchand", "Cabinet Duval", "Axens Conseil", "Sud Expertise", "Cabinet Moreau"].map((n, i) =>
    cand("e4", n, "Villefranche-sur-Saône", "Cabinet d'expertise comptable", "Candidature spontanée", i === 0 ? "Acceptée" : "Refusée", `2026-09-0${i + 1}`)),
  cand("e5", "Decathlon Logistique", "Saint-Quentin-Fallavier", "Entreprise privée", "LinkedIn", "Envoyée", "2026-11-15"),
  cand("e5", "Cabinet Ravier", "Bron", "Cabinet d'expertise comptable", "Candidature spontanée", "Envoyée", "2026-11-19"),
  ...["Cabinet Ferrand", "Expertis", "Cabinet Ollier", "Ville de Bron", "Société Générale"].map((n, i) =>
    cand("e6", n, "Bron", i < 3 ? "Cabinet d'expertise comptable" : i === 3 ? "Secteur public" : "Banque / Assurance", "Candidature spontanée", i === 1 ? "Entretien" : "Envoyée", `2026-10-${String(5 + i * 3).padStart(2, "0")}`, i === 0 ? 2 : 0)),
];

const soutenances: Soutenance[] = [
  { id: "so1", etudiantId: "e13", date: "2026-11-24", heure: "09:00", salle: "B204", juryUE13Id: "t2", juryTechniqueId: "t4", grille: { criteres: { "s-normes": 3, "s-valoriser": 2, "s-structurer": 2, "s-concepts": 2, "s-maitrise": 2, "s-demarche": 1, "c-presenter": 1, "c-analyser": 2, "c-justifier": 1 }, commentaire: "Sujet : exposé maîtrisé et bien rythmé ; approfondir les limites de la démarche et préciser l'usage de l'IA déclaré dans l'annexe n° 1. Situation : analyse juste, préconisations à mieux justifier.", date: "2026-11-24" } },
  { id: "so2", etudiantId: "e14", date: "2026-12-08", heure: "10:00", salle: "B204", juryUE13Id: "t1", juryTechniqueId: "t3" },
  { id: "so3", etudiantId: "e16", date: "2026-12-08", heure: "11:00", salle: "B204", juryUE13Id: "t1", juryTechniqueId: "t4" },
];

export function creerEtatInitial(): AppState {
  return progressionDemo(scellerDemo({
    version: 5,
    session: { role: "equipe", etudiantId: "e1", tuteurId: "ty3" },
    acces: {
      "enseignant:t1": { actif: true, admin: true, invitationLe: "2026-09-01T08:00:00.000Z", derniereConnexion: "2026-11-25T17:12:00.000Z" },
      "enseignant:t2": { actif: true, invitationLe: "2026-09-01T08:00:00.000Z", derniereConnexion: "2026-11-24T09:30:00.000Z" },
      "etudiant:e5": { actif: true },
      "tuteur:ty5": { actif: false, invitationLe: "2026-05-04T08:00:00.000Z" },
    },
    imports: [{ date: "2026-09-08T09:15:00.000Z", type: "Élèves", fichier: "export_ecoledirecte_DCG_2026.csv", crees: 18, ignores: 0, auteur: "Claire Morel" }],
    anneeUniversitaire: "2026-2027",
    dateClotureInscriptionsDCG3: "2026-12-18",
    enseignants: structuredClone(enseignants),
    tuteurs: structuredClone(tuteurs),
    etudiants: structuredClone(etudiants),
    stages: structuredClone(stages),
    candidatures: structuredClone(candidatures),
    soutenances: structuredClone(soutenances),
    guides: structuredClone(GUIDES_INITIAUX),
    cours: structuredClone(COURS_DEMO),
    // Identité fictive : les conventions et le menu de la démo montrent un établissement renseigné
    parametres: { ...structuredClone(PARAMETRES_DEFAUT), etablissement: {
      nom: "Lycée Jean-Moulin", adresse: "12 rue de la République", codePostal: "69002", ville: "Lyon",
      telephone: "04 72 00 00 00", email: "dcg@lycee-demo.exemple.fr", representantNom: "Hélène Bertin", representantFonction: "Proviseure",
    } },
  }), new Date().toISOString().slice(0, 10));
}

/** État vide (mode connecté Supabase) : les données viennent de la base. */
export function creerEtatVide(): AppState {
  return {
    version: 5,
    session: { role: "equipe", etudiantId: "", tuteurId: "" },
    acces: {},
    imports: [],
    anneeUniversitaire: "2026-2027",
    dateClotureInscriptionsDCG3: "2026-12-18",
    enseignants: [], tuteurs: [], etudiants: [], stages: [], candidatures: [], soutenances: [],
    guides: [], cours: [],
  };
}
