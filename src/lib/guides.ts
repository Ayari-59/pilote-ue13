// Guides & circulaires par période — contenu initial (modifiable par l'équipe)
// Les sections marquées `hypothese: true` reprennent des éléments à confirmer dans
// l'arrêté du 4 août 2025, la circulaire nationale d'organisation de la session 2027
// et le règlement intérieur de l'établissement.
import type { Guide } from "./types";

export const TRAMES: Record<string, { titre: string; description: string }> = {
  "cv-lm": { titre: "Trame CV & lettre de motivation", description: "Modèle de CV une page et structure de LM (vous / moi / nous)." },
  "fiche-signaletique": { titre: "Fiche signalétique de stage", description: "Coordonnées de l'organisation, du tuteur et descriptif des missions." },
  "grille-observation": { titre: "Grille d'observation Com. Pro DCG 1", description: "La fiche d'observation d'une situation de communication : décrire (QQOQCCP), analyser, préconiser." },
  "trame-p1-p2": { titre: "Trame Partie 1 / Partie 2", description: "Plan type : présentation de l'organisation et des missions ; analyse d'une situation de communication." },
  "charte-ia": { titre: "Annexe n° 1 — Usage de l'IA (modèle SIEC)", description: "Tableau officiel des usages de l'IA (types A à D, pages concernées) et engagement signé, à placer au début du rapport." },
  "attestation": { titre: "Modèle d'attestation de stage", description: "Attestation de l'employeur ou du dirigeant avec les 7 mentions exigées par le SIEC (fonction, missions, dates, cachet, date d'édition, signature)." },
  "evaluation-tuteur": { titre: "Grille d'évaluation tuteur entreprise", description: "Évaluation des compétences techniques, de la posture et de l'autonomie." },
};

export const GUIDES_INITIAUX: Guide[] = [
  {
    id: "DCG1",
    titre: "Guide DCG 1 — Employabilité, immersion & observation",
    sousTitre: "Première année : construire son projet, décrocher un premier stage de 3 semaines et observer une situation de communication professionnelle.",
    dates: [
      { id: "d1-1", libelle: "Dépôt CV et lettre de motivation (V1)", date: "2026-10-16" },
      { id: "d1-2", libelle: "5 candidatures minimum enregistrées dans « Mes candidatures »", date: "2026-12-18" },
      { id: "d1-3", libelle: "Dépôt de la convention de stage signée", date: "2027-03-26" },
      { id: "d1-4", libelle: "Stage DCG 1 (3 semaines, à partir du premier lundi de juin)", date: "2027-06-07" },
      { id: "d1-5", libelle: "Dépôt de l'attestation employeur (la fiche d'observation, commencée pendant le stage, se dépose à la rentrée de DCG 2)", date: "2027-07-02" },
    ],
    sections: [
      { id: "g1-a", titre: "Objectifs de la période", contenu: [
        "Construire des outils de candidature professionnels (CV, lettre de motivation) validés par l'équipe UE 13.",
        "Mener une démarche active de prospection : au moins 5 candidatures tracées dans « Mes candidatures » (entreprise, canal, relances, entretiens).",
        "Réaliser un stage de 3 semaines à partir du premier lundi de juin, première brique des 8 semaines exigées sur le cursus, dans un lieu recevable : cabinet d'expertise comptable, commissariat aux comptes, ou service comptable et financier d'une entreprise, d'une collectivité publique ou d'une association, en France ou à l'étranger.",
        "Observer et documenter une situation de communication professionnelle à l'aide de la fiche en trois temps (décrire avec le QQOQCCP, analyser, préconiser) : elle servira de point de départ à la Partie 2 du rapport.",
      ] },
      { id: "g1-b", titre: "Durée de stage et attestation", contenu: [
        "Texte officiel (arrêté du 4 août 2025, art. 10) : au moins 8 semaines de stage, ou une expérience professionnelle au moins équivalente. Règle de l'établissement : 3 semaines en DCG 1 et 5 semaines en DCG 2, à partir du premier lundi de juin, à justifier avant la clôture des inscriptions en DCG 3.",
        "Chaque période fait l'objet d'une attestation officielle de l'employeur ou du dirigeant. Le SIEC exige 7 mentions : identité et logo ou cachet de l'organisme, identité du candidat, dates d'entrée et de sortie, fonction occupée, missions effectuées, date d'édition postérieure à la période, nom et signature de l'employeur ou du dirigeant.",
        "Les semaines ne sont créditées sur le compteur qu'après vérification de cette attestation par l'équipe.",
      ] },
      { id: "g1-c", titre: "Gratification et cadre juridique", contenu: [
        "Un stage de 3 ou 5 semaines (moins de 2 mois) n'ouvre pas droit à gratification obligatoire ; l'organisme d'accueil peut en verser une à titre facultatif.",
        "Au-delà de 2 mois de présence (consécutifs ou non, soit plus de 44 jours) dans le même organisme au cours d'une même année d'enseignement, la gratification devient obligatoire : 15 % du plafond horaire de la Sécurité sociale, soit 4,50 € par heure en 2026 (Code de l'éducation, art. L124-6).",
        "La convention tripartite (étudiant, organisme d'accueil, établissement) doit être signée avant le premier jour du stage.",
      ] },
      { id: "g1-d", titre: "Fiche d'observation Com. Pro DCG 1 — décrire, analyser, préconiser", contenu: [
        "Intitulé : une phrase courte qui résume la situation observée, sans nom de personne.",
        "A. Décrire (QQOQCCP, réponses courtes et factuelles) : Qui ? Quoi ? Où ? Quand ? Comment ? Combien ? Pourquoi ?",
        "B. Analyser avec le schéma de la communication : 1. les acteurs (rôles, relations, intérêts) ; 2. le message (contenu, forme, compréhension) ; 3. le canal (adapté ou non) ; 4. les freins et bruits (techniques, sémantiques, psychologiques, culturels) ; 5. les résultats obtenus.",
        "C. Préconiser : ce qu'il faudrait améliorer et comment, chaque préconisation étant reliée à un frein identifié et à une notion du cours.",
        "Ces trois temps correspondent aux trois sections de la Partie 2 du rapport en DCG 2 (présentation, analyse, préconisations).",
        "Calendrier : la description se fait pendant le stage ; l'analyse et les préconisations relèvent de l'après-stage, mené à la rentrée de DCG 2, où la fiche est déposée et validée.",
        "Respect du secret professionnel : anonymisez les personnes et, si besoin, l'organisation.",
      ] },
    ],
    consignesLocales: [],
    checklist: [
      { id: "c1-1", libelle: "J'ai déposé mon CV et ma LM sur le portail" },
      { id: "c1-2", libelle: "J'ai enregistré au moins 5 candidatures dans « Mes candidatures »" },
      { id: "c1-3", libelle: "Ma convention de stage est signée par les trois parties" },
      { id: "c1-4", libelle: "J'ai transmis la fiche signalétique de stage" },
      { id: "c1-5", libelle: "J'ai remis l'attestation de stage signée par l'employeur" },
      { id: "c1-6", libelle: "J'ai commencé ma fiche d'observation Com. Pro pendant le stage (décrire avec le QQOQCCP)" },
    ],
    trames: ["cv-lm", "fiche-signaletique", "grille-observation", "attestation"],
    diffusions: [{ date: "2026-09-14T09:30:00.000Z", cible: "Étudiants DCG 1", auteur: "Claire Morel" }],
  },
  {
    id: "DCG2",
    titre: "Guide DCG 2 — Stage n°2, Parties 1 & 2 et choix de la problématique",
    sousTitre: "Deuxième année : compléter le quota de stage, rédiger les Parties 1 et 2 et proposer trois pistes de problématique.",
    dates: [
      { id: "d2-0", libelle: "Dépôt de la fiche d'observation Com. Pro du stage de DCG 1 (décrire, analyser, préconiser)", date: "2026-10-09" },
      { id: "d2-1", libelle: "Stage DCG 2 (5 semaines, à partir du premier lundi de juin)", date: "2027-06-07" },
      { id: "d2-2", libelle: "Dépôt des 3 pistes de problématique", date: "2027-03-12" },
      { id: "d2-3", libelle: "Dépôt Partie 1, 1er temps : organisation du stage de DCG 1 (≤ 6 p.)", date: "2027-04-09" },
      { id: "d2-4", libelle: "Dépôt Partie 2 (≤ 4 p.)", date: "2027-05-21" },
      { id: "d2-5", libelle: "Attestation employeur stage n°2", date: "2027-07-16" },
    ],
    sections: [
      { id: "g2-a", titre: "Partie 1 — Présentation de l'organisation et missions (≤ 6 pages)", contenu: [
        "Présenter un seul contexte : l'organisation où se situe votre thème ou votre situation de communication (activité, structure, environnement, organigramme simplifié) et le service d'accueil. L'autre lieu de stage n'est pas présenté ; il peut servir de comparaison à l'oral.",
        "Décrire les missions réalisées dans cette organisation et les compétences mobilisées : à l'écrit, le thème et les missions se rattachent à un seul lieu de stage ; les missions de l'autre stage peuvent servir de comparaison à l'oral.",
        "En deux temps : l'organisation du stage de DCG 1 au printemps du DCG 2 ; à la rentrée du DCG 3, vous choisissez l'organisation présentée dans le rapport (celle du 1er ou du 2e stage) et vous mettez la partie à jour.",
      ] },
      { id: "g2-b", titre: "Partie 2 — Analyse d'une situation de communication professionnelle (≤ 4 pages)", contenu: [
        "S'appuyer sur la fiche d'observation validée en DCG 1 (rappel disponible dans votre portail) ou sur une nouvelle situation vécue ou observée en contexte professionnel (le stage est recommandé, pas obligatoire).",
        "Situation recevable : une interaction entre au moins deux personnes en contexte professionnel : entretien de recrutement, accueil d'un stagiaire, écrit professionnel, échange sur LinkedIn, réunion, présentation d'un logiciel par un expert… Ne sont pas admis : un échange avec un agent conversationnel (IA), ni le rapport ou le thème comme support de la situation. Anonymisez le client et les tiers (confidentialité, RGPD).",
        "Présenter la situation, puis l'analyser avec les outils de l'UE 13 (schéma de la communication, typologie des bruits, communication interpersonnelle, en groupe, managériale…).",
        "Formuler des préconisations argumentées.",
      ] },
      { id: "g2-c", titre: "Choix de la problématique (Partie 3)", contenu: [
        "Proposer 3 pistes de problématique reliées à au moins une UE du DCG (par exemple UE 2, 4, 6, 9, 10, 11) et ancrées dans les observations de terrain (annexe 1 de l'arrêté du 4 août 2025).",
        "L'équipe valide ou demande une reformulation ; la piste retenue détermine l'attribution du tuteur pédagogique.",
        "Consignes de l'inspection (webinaire DCG, décembre 2026) : le thème se rattache au lieu de stage présenté dans le rapport ; l'expérience personnelle ne peut pas, a priori, servir de base au thème.",
        "Le thème ne peut pas porter sur l'UE 13. Réponse de l'inspection (décembre 2026) : « a priori, la partie 3 ne peut pas porter sur des situations de communication réalisées en cours d'UE 13 (contexte non professionnel) ».",
      ] },
      { id: "g2-d", titre: "Consignes rédactionnelles", hypothese: true, contenu: [
        "Règle de l'établissement : police lisible 12 pt, interligne 1,5, marges 2,5 cm, pagination continue.",
        "Le développement compte 40 pages maximum en trois parties (annexe 1 de l'arrêté) ; l'établissement y inclut l'introduction et la conclusion. Les annexes et la bibliographie ne sont pas comptées.",
        "Toute utilisation d'une IA est déclarée dans l'Annexe n° 1 officielle du SIEC (types A à D, pages concernées), placée au début du rapport et signée.",
      ] },
    ],
    consignesLocales: [],
    checklist: [
      { id: "c2-0", libelle: "Fiche d'observation du stage de DCG 1 déposée (base de la Partie 2)" },
      { id: "c2-1", libelle: "Convention du stage n°2 signée" },
      { id: "c2-2", libelle: "Journal de bord tenu pendant le stage" },
      { id: "c2-3", libelle: "Attestation du stage n°2 signée par l'employeur et remise" },
      { id: "c2-4", libelle: "3 pistes de problématique déposées" },
      { id: "c2-5", libelle: "Partie 1 déposée (≤ 6 p.)" },
      { id: "c2-6", libelle: "Partie 2 déposée (≤ 4 p.)" },
    ],
    trames: ["trame-p1-p2", "fiche-signaletique", "attestation", "charte-ia"],
    diffusions: [],
  },
  {
    id: "DCG3",
    titre: "Guide DCG 3 — Partie 3, conformité et soutenance",
    sousTitre: "Troisième année : rédiger la Partie 3, vérifier la conformité du dossier avant inscription SIEC / Cyclades et préparer la soutenance.",
    dates: [
      { id: "d3-0", libelle: "Contexte du rapport : organisation présentée choisie (1er ou 2e stage) et Partie 1 mise à jour (≤ 6 p.)", date: "2026-09-25" },
      { id: "d3-p", libelle: "Plan de la Partie 3 validé par l'équipe (fiche « Thème et problématique »)", date: "2026-09-30" },
      { id: "d3-1", libelle: "Justification des 8 semaines de stage", date: "2026-12-18" },
      { id: "d3-2", libelle: "Dépôt V1 du rapport complet", date: "2026-10-16" },
      { id: "d3-3", libelle: "Dépôt V2", date: "2026-11-20" },
      { id: "d3-4", libelle: "Soutenances blanches", date: "2026-11-24" },
      { id: "d3-5", libelle: "Dépôt version définitive", date: "2027-01-29" },
    ],
    sections: [
      { id: "g3-a", titre: "Structure du rapport : présentation suggérée par l'annexe 1 de l'arrêté (non obligatoire)", contenu: [
        "En tête : l'attestation (ou les attestations) de l'employeur certifiant la période, le lieu et la nature des missions.",
        "Un développement de 40 pages maximum en trois parties distinctes ; l'introduction et la conclusion générales sont comptées dans ces 40 pages.",
        "Partie 1 : présentation du contexte (une seule organisation, celle du thème ou de la situation de communication) et des missions — 6 pages maximum.",
        "Partie 2 : présentation et analyse d'une situation de communication professionnelle vécue et/ou observée — 4 pages maximum.",
        "Partie 3 : partie structurée sur un sujet en rapport avec au moins une UE du DCG et les observations du stagiaire — de 20 à 30 pages, hors annexes et bibliographie.",
        "Consignes de l'inspection (webinaire DCG, décembre 2026) : cette présentation est une suggestion, pas une obligation. Deux ordres sont possibles : le contexte, la situation de communication puis le thème ; ou le contexte, le thème puis la situation de communication, contextualisée rapidement. Un seul contexte est présenté.",
        "Le respect du nombre de pages est évalué (compétence « respecter les normes de communication écrite ») ; les schémas sont possibles ; le client et les tiers sont anonymisés (confidentialité, RGPD).",
      ] },
      { id: "g3-b", titre: "Usage de l'IA et anonymisation", contenu: [
        "L'Annexe n° 1 officielle du SIEC « Usage de l'IA » est jointe au début du rapport : usages de type A à D, pages concernées, engagement daté et signé. Elle est obligatoire même sans usage d'IA.",
        "Texte officiel (arrêté du 4 août 2025, art. 9) : l'usage d'une IA générative sans travail personnel d'appropriation constitue une fraude. La charte du SIEC prévoit une note éliminatoire et une convocation devant une commission disciplinaire en cas d'usage frauduleux ou non déclaré.",
        "Consignes de l'inspection (webinaire DCG, décembre 2026) : l'annexe n° 1 n'est pas évaluée en elle-même, et un usage de l'IA déclaré et approprié n'est pas pénalisé. Il peut au contraire être valorisé à l'oral : le jury interroge toujours la démarche et les outils mobilisés, dont l'IA.",
        "Remplir l'annexe : un plan construit avec l'IA se déclare en type B, avec les pages du sommaire ; un schéma réalisé avec l'IA se déclare en type A. Les prompts (requêtes saisies) ne sont pas exigés.",
        "Règle de l'établissement : l'établissement de formation est anonymisé dans l'ensemble du rapport (page de garde, en-têtes, remerciements).",
      ] },
      { id: "g3-c", titre: "Entrants directs en DCG 3", hypothese: true, contenu: [
        "Inscrit cursus complet : quota de 8 semaines justifié par les stages DCG 1 et DCG 2.",
        "Dispensé BTS CG : équivalence de stage retenue sur justificatif des stages du BTS (paramétrée à 8 semaines dans l'application — à confirmer).",
        "Admis parallèle — Rattrapage P1/P2 : réalisation d'un stage de mise à niveau et production accélérée des Parties 1 et 2 (fiche d'observation réalisée pendant ce stage).",
      ] },
      { id: "g3-d", titre: "Soutenance", contenu: [
        "Texte officiel (arrêté du 4 août 2025, art. 9 et 10) : épreuve orale d'1 heure maximum devant une commission composée d'un enseignant et d'un professionnel.",
        "Consignes de l'inspection (webinaire DCG, décembre 2026) : deux exercices distincts. Exercice 1 : présentation d'un sujet en rapport avec au moins une UE du DCG et les observations du stage, 45 minutes au plus (15 min de présentation, 30 min de questions), sur 15 points. Exercice 2 : présentation d'une situation de communication professionnelle, 15 minutes au plus (5 min de présentation, 10 min de questions), sur 5 points.",
        "Les questions du jury partent du rapport et de la situation présentée : pas de questions décontextualisées ni de questions types. Le jury interroge systématiquement la démarche méthodologique et les outils mobilisés, dont l'usage de l'IA déclaré dans l'annexe n° 1.",
        "Soutenance blanche : un enseignant d'UE 13 et un enseignant d'UE technique, rejoints si possible par un professionnel invité ; le tuteur pédagogique de l'étudiant ne siège pas dans son jury.",
      ] },
    ],
    consignesLocales: [],
    checklist: [
      { id: "c3-1", libelle: "8 semaines de stage justifiées (attestations)" },
      { id: "c3-2", libelle: "Partie 3 entre 20 et 30 pages" },
      { id: "c3-3", libelle: "Développement ≤ 40 pages, introduction et conclusion comprises (consigne de l'établissement)" },
      { id: "c3-4", libelle: "Annexe n° 1 « Usage de l'IA » (modèle SIEC) signée, au début du rapport" },
      { id: "c3-5", libelle: "Établissement de formation anonymisé" },
      { id: "c3-6", libelle: "Soutenance blanche réalisée" },
    ],
    trames: ["charte-ia", "trame-p1-p2", "attestation"],
    diffusions: [],
  },
  {
    id: "TUTEUR",
    titre: "Livret d'accueil — Tuteur entreprise",
    sousTitre: "Votre rôle dans l'accompagnement du stagiaire DCG et dans l'évaluation de son stage.",
    dates: [
      { id: "dt-1", libelle: "Point mi-parcours avec l'équipe pédagogique", date: "2027-06-18" },
      { id: "dt-2", libelle: "Évaluation de fin de stage, confirmation en ligne et attestation signée (DCG 1 : 25 juin, DCG 2 : 9 juillet)", date: "2027-06-25" },
    ],
    sections: [
      { id: "gt-a", titre: "Votre rôle", contenu: [
        "Accueillir et intégrer le stagiaire, lui confier des missions en lien avec la formation (comptabilité, gestion, droit, finance, contrôle de gestion).",
        "Faciliter l'observation d'au moins une situation de communication professionnelle (réunion, entretien client, échange inter-services).",
        "Participer au point de mi-parcours avec le tuteur pédagogique.",
      ] },
      { id: "gt-b", titre: "Évaluation et attestation", contenu: [
        "À la fin du stage, complétez l'évaluation professionnelle (compétences techniques, posture et communication, autonomie, appréciation globale).",
        "Confirmez en ligne la fin du stage, puis remettez l'attestation officielle : sur papier à en-tête avec le logo ou le cachet de l'organisation, avec la fonction occupée et les missions effectuées, datée après la fin du stage et signée par l'employeur ou le dirigeant. Un modèle pré-rempli est téléchargeable dans votre espace.",
        "L'équipe pédagogique vérifie l'attestation ; les semaines sont alors créditées sur le compteur de l'étudiant (8 semaines exigées sur le cursus).",
      ] },
      { id: "gt-c", titre: "Confidentialité", contenu: [
        "L'étudiant est tenu au secret professionnel. Le visa de confidentialité confirme que le sujet du rapport et les informations utilisées ne portent pas atteinte aux intérêts de l'organisation.",
        "Vous pouvez demander l'anonymisation de l'organisation ou de certaines données.",
      ] },
      { id: "gt-d", titre: "Accès à l'espace tuteur", hypothese: true, contenu: [
        "Accès sans mot de passe via un lien sécurisé personnel (Magic Link) transmis par l'équipe pédagogique.",
        "Le lien est strictement personnel ; contactez l'équipe en cas de perte ou de changement de tuteur.",
      ] },
    ],
    consignesLocales: [],
    checklist: [
      { id: "ct-1", libelle: "Convention signée" },
      { id: "ct-2", libelle: "Point mi-parcours réalisé" },
      { id: "ct-3", libelle: "Évaluation de fin de stage complétée" },
      { id: "ct-4", libelle: "Attestation signée par l'employeur ou le dirigeant et remise" },
      { id: "ct-5", libelle: "Visa de confidentialité donné" },
    ],
    trames: ["evaluation-tuteur", "attestation"],
    diffusions: [],
  },
];
