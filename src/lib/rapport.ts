// Plan balisé du rapport de stage UE 13 et guidage de la rédaction.
// La trame par défaut ci-dessous est modifiable par l'équipe pédagogique (page « Plan du rapport ») :
// la version de l'établissement est enregistrée dans les paramètres (config « general »).
// Les éléments marqués `hypothese: true` sont des recommandations d'usage, à aligner sur le texte
// officiel (arrêté du 4 août 2025, annexe 1) et sur les consignes de l'établissement.
import type { AppState, Etudiant, Promo, EtatPartie, OrdreRapport, PartieTrame, SuiviPartie, TrameRapport } from "./types";
export type { EtatPartie, BlocTrame, PartieTrame, SuiviPartie, TrameRapport } from "./types";
import { REGLES, parametresDe } from "./rules";

export const ETATS_PARTIE: { id: EtatPartie; label: string; tone: "slate" | "amber" | "sky" | "emerald" }[] = [
  { id: "a-faire", label: "À commencer", tone: "slate" },
  { id: "en-cours", label: "En cours de rédaction", tone: "amber" },
  { id: "redige", label: "Rédigée", tone: "sky" },
  { id: "relu", label: "Relue et vérifiée", tone: "emerald" },
];

const v = (id: string, libelle: string) => ({ id, libelle });

/** Thème de la Partie 3 hors UE 13 (réponse de l'inspection, M. Labbouz, 17/12/2026) */
export const THEME_UE13 = {
  attendu: "Un thème qui ne porte pas sur l'UE 13 : « a priori, la partie 3 ne peut pas porter sur des situations de communication réalisées en cours d'UE 13 (contexte non professionnel) » (réponse de l'inspection, décembre 2026).",
  erreur: "Un thème qui porte sur l'UE 13 ou sur une situation vécue en cours d'UE 13 : ce n'est pas un contexte professionnel (réponse de l'inspection, décembre 2026).",
  verifId: "p3-v7",
  verification: "Mon thème ne porte pas sur l'UE 13 ni sur une situation vécue en cours d'UE 13",
} as const;

/** Plan par défaut, recalculé à chaque appel pour suivre les règles en vigueur (pages par partie) */
export const trameRapportDefaut = (): TrameRapport => ({
  parties: [
    {
      id: "liminaires",
      court: "Liminaires",
      titre: "Page de garde, remerciements et sommaire",
      promos: ["DCG3"],
      horsTotal: true,
      hypothese: true,
      objectif: "Donner au jury, en un coup d'œil, l'identité du rapport et son organisation.",
      attendus: [
        "Une page de garde sobre : titre du rapport, problématique de la Partie 3, nom du candidat, session, période(s) de stage.",
        "Aucune mention de l'établissement de formation (nom, logo, ville) : il est anonymisé dans tout le rapport.",
        "Un sommaire paginé qui reprend exactement les titres du rapport.",
      ],
      blocs: [
        { id: "lim-garde", titre: "Page de garde", consigne: "Titre informatif, problématique, prénom et nom, « DCG — UE 13 Communication professionnelle — Session 2027 », organisation présentée dans le rapport (ou mention anonymisée), dates des stages.",
          exemple: "« Fiabiliser la facturation d'un cabinet en croissance : quels outils de contrôle pour une petite structure ? » — Rapport de stage DCG UE 13, session 2027.",
          aEviter: "« Mon rapport de stage » avec le logo du lycée ou de l'école." },
        { id: "lim-remerciements", titre: "Remerciements (facultatifs)", consigne: "Quelques lignes, sans nom de l'établissement de formation ni de l'équipe pédagogique. Les personnes de l'organisation peuvent être citées par leur fonction." },
        { id: "lim-sommaire", titre: "Sommaire", consigne: "Généré automatiquement par le traitement de texte (styles Titre 1, Titre 2, Titre 3), mis à jour juste avant le dépôt." },
      ],
      erreurs: [
        "Laisser le nom ou le logo de l'établissement de formation (en-tête, pied de page, remerciements).",
        "Un sommaire qui ne correspond plus aux titres après les dernières modifications.",
      ],
      verifications: [
        v("lim-v1", "La page de garde contient le titre, la problématique, mon nom et la session"),
        v("lim-v2", "L'établissement de formation n'apparaît nulle part (page de garde, en-têtes, remerciements)"),
        v("lim-v3", "Le sommaire est généré automatiquement et à jour"),
      ],
    },
    {
      id: "introduction",
      alternance: [
        "Présentez votre parcours en alternance : type de contrat, employeur, rythme (par exemple 2 jours à l'école, 3 jours en entreprise) et durée, au lieu des périodes de stage de 3 et 5 semaines.",
        "Montrez en une phrase ce que la durée du contrat vous a permis d'observer (évolution d'un dossier, cycle complet d'une clôture, saisonnalité de l'activité).",
      ],
      court: "Introduction",
      titre: "Introduction générale",
      promos: ["DCG3"],
      hypothese: true,
      objectif: "Situer le parcours de stage, faire comprendre le fil conducteur du rapport et annoncer son plan.",
      attendus: [
        "Une accroche liée au terrain (un fait, un chiffre, une situation vécue).",
        "Les stages réalisés en une phrase : organisation(s), durée, service.",
        "Le fil conducteur jusqu'à la problématique de la Partie 3.",
        `Une page environ, comptée dans les ${REGLES.pagesMaxP1} pages de la Partie 1. L'arrêté fixe « un développement de ${REGLES.pagesMaxTotal} pages maximum comprenant trois parties distinctes » sans parler de l'introduction ; par prudence, l'établissement l'inclut dans ce total.`,
        "L'annonce des trois parties.",
      ],
      blocs: [
        { id: "int-accroche", titre: "Accroche et contexte", consigne: "Partez d'un élément concret observé en stage, pas d'une généralité.",
          exemple: "« En juin, le cabinet a émis 340 factures en un mois, contre 210 l'année précédente, sans recrutement supplémentaire. »",
          aEviter: "« De nos jours, la communication est très importante dans les entreprises. »" },
        { id: "int-parcours", titre: "Le parcours de stage", consigne: "Les stages en une phrase (durées : 3 semaines en DCG 1, 5 semaines en DCG 2), puis l'organisation retenue comme contexte du rapport et pourquoi." },
        { id: "int-annonce", titre: "Annonce du plan", consigne: "Une phrase par partie, dans l'ordre que vous avez choisi : le contexte, puis la situation de communication et le thème, ou le thème puis la situation de communication." },
      ],
      erreurs: ["Raconter tout le stage au lieu d'annoncer le fil conducteur.", "Une introduction rédigée en premier et jamais reprise : écrivez-la en dernier."],
      verifications: [
        v("int-v1", "L'accroche part d'un fait concret du stage"),
        v("int-v2", "Le plan annoncé correspond exactement aux titres des parties"),
        v("int-v3", "L'introduction tient sur une page environ"),
      ],
    },
    {
      id: "partie1",
      alternance: [
        "Présentez l'organisation qui vous emploie et votre poste d'alternant, avec votre maître d'apprentissage (ou tuteur) cité par sa fonction.",
        "Le tableau des missions couvre toute la durée du contrat : regroupez-les par période (début, milieu, fin d'année) pour montrer la montée en compétences et en autonomie.",
        "Appuyez-vous sur les comptes rendus de vos entretiens de suivi pour dater les missions et les compétences acquises.",
        "Respectez la même limite de pages que les autres candidats : sélectionnez les missions les plus significatives plutôt que de tout lister.",
      ],
      court: "Partie 1",
      titre: "Présentation du contexte : l'organisation et les missions",
      promos: ["DCG2", "DCG3"],
      rapportKey: "partie1",
      pagesMax: REGLES.pagesMaxP1,
      objectif: "Présenter un seul contexte, l'organisation où se situe votre thème ou votre situation de communication, et montrer la place des missions que vous y avez réalisées.",
      attendus: [
        "Une présentation analytique d'une seule organisation (et non une plaquette commerciale) : activité, structure, environnement. C'est celle où se situe votre thème ou votre situation de communication ; l'autre lieu de stage n'est pas présenté, il peut servir de comparaison à l'oral.",
        "Le service d'accueil et votre place dans ce service.",
        "Les missions réalisées dans cette organisation, reliées aux compétences et aux UE du DCG ; celles de l'autre lieu de stage ne sont pas présentées, elles peuvent servir de comparaison à l'oral.",
        `Repère : ${REGLES.pagesMaxP1} pages maximum (présentation suggérée par le référentiel).`,
      ],
      blocs: [
        { id: "p1-org", titre: "1.1 L'organisation : identité et activité", consigne: "Forme juridique, secteur, activité principale, taille (effectif, chiffre d'affaires ou budget), clientèle. Citez vos sources (site, rapport annuel, Infogreffe, entretien avec le tuteur). Anonymisez si l'organisation le demande.",
          exemple: "« Le cabinet X, SARL d'expertise comptable de 14 salariés, accompagne 420 clients, principalement des TPE du commerce et de l'artisanat (source : entretien avec l'expert-comptable, juin 2026). »",
          aEviter: "« Le cabinet X est un cabinet dynamique et à l'écoute de ses clients. »" },
        { id: "p1-structure", titre: "1.2 Structure et environnement", consigne: "Organigramme simplifié (en figure, titré et commenté), principaux partenaires, contraintes réglementaires ou concurrentielles qui pèsent sur l'activité.",
          exemple: "« L'organigramme (figure 1) montre une structure à deux niveaux : trois chefs de mission encadrent chacun un pôle (social, comptable, juridique), ce qui explique la circulation des informations par le chef de mission. »" },
        { id: "p1-service", titre: "1.3 Le service d'accueil et ma place", consigne: "Rôle du service, personnes avec qui vous avez travaillé (par fonction), outils et logiciels utilisés, votre degré d'autonomie." },
        { id: "p1-missions", titre: "1.4 Missions réalisées et compétences mobilisées", consigne: "Présentez les missions réalisées dans l'organisation présentée (un seul lieu de stage), de préférence dans un tableau : mission, période, UE du DCG mobilisée, compétence développée, difficulté rencontrée. Les missions de l'autre stage ne vont pas dans le rapport : gardez-les pour une comparaison à l'oral.",
          exemple: "« Lettrage des comptes clients (DCG 2, semaines 1 à 3) — UE 9 Comptabilité — rigueur et maîtrise du logiciel ; difficulté : écarts de règlement non justifiés, résolus avec le chef de mission. »",
          aEviter: "« J'ai fait de la saisie, du classement et des photocopies. »" },
      ],
      erreurs: [
        "Copier le site internet ou la plaquette de l'organisation.",
        "Dépasser les 6 pages en détaillant l'historique de l'organisation.",
        "Lister les tâches sans dire ce qu'elles vous ont appris.",
        "Un organigramme sans titre, sans source et sans commentaire.",
      ],
      verifications: [
        v("p1-v1", "Chaque information chiffrée a une source"),
        v("p1-v2", "L'organigramme est titré, sourcé et commenté"),
        v("p1-v3", "Les missions présentées sont celles du lieu de stage retenu et sont reliées à des UE du DCG"),
        v("p1-v4", "J'ai respecté l'anonymisation demandée par l'organisation"),
        v("p1-v6", "Je présente une seule organisation : celle de mon thème ou de ma situation de communication"),
        v("p1-v5", `La partie tient en ${REGLES.pagesMaxP1} pages maximum`),
      ],
    },
    {
      id: "partie2",
      alternance: [
        "Choisissez une situation de communication précise et datée parmi celles vécues pendant le contrat, même si votre fiche d'observation DCG 1 portait sur une autre période.",
        "Votre statut de salarié en alternance fait partie du contexte : il peut expliquer votre place dans l'échange (collègue, interlocuteur des clients, relais du maître d'apprentissage).",
        "La durée de l'alternance permet souvent de mesurer les effets d'une préconisation : dites ce qui a été mis en place et ce que cela a changé.",
      ],
      court: "Partie 2",
      titre: "Analyse d'une situation de communication professionnelle",
      promos: ["DCG2", "DCG3"],
      rapportKey: "partie2",
      pagesMax: REGLES.pagesMaxP2,
      objectif: "Présenter une situation de communication vécue ou observée en contexte professionnel (de préférence en stage), l'analyser avec les notions de l'UE 13 et en tirer des préconisations.",
      attendus: [
        "Une situation précise, datée et délimitée (réunion, entretien de recrutement, accueil d'un stagiaire, échange client, écrit professionnel, échange sur LinkedIn, présentation d'un logiciel par un expert…).",
        "Une situation recevable : une interaction entre au moins deux personnes. Ne sont pas admis : un échange avec un agent conversationnel (IA), ni le rapport ou le thème comme support de la situation.",
        "Le client et les tiers anonymisés (confidentialité, RGPD) ; un schéma est possible (schéma de la communication, déroulé), titré et commenté.",
        "Si votre rapport présente le thème avant la situation, situez rapidement la situation dans son contexte.",
        "Une analyse qui mobilise explicitement les outils de l'UE 13 : schéma de la communication, canal et support, bruits, communication interpersonnelle, en groupe, managériale.",
        "Des préconisations argumentées et réalistes pour l'organisation.",
        `Repère : ${REGLES.pagesMaxP2} pages maximum (présentation suggérée par le référentiel).`,
      ],
      blocs: [
        { id: "p2-situation", titre: "2.1 Présentation de la situation", consigne: "Reprenez votre fiche d'observation (A, Décrire : intitulé et QQOQCCP) : contexte, acteurs (par fonction), objet de l'échange, déroulé. Restez factuel, au passé, sans jugement.",
          exemple: "« Le 12 juin, lors de la réunion hebdomadaire du pôle social (5 participants, 45 min), la cheffe de mission annonce le passage à un nouveau logiciel de paie à compter de septembre. »",
          aEviter: "« Il y avait une réunion où ça s'est mal passé parce que les gens n'étaient pas d'accord. »" },
        { id: "p2-analyse", titre: "2.2 Analyse avec les outils de l'UE 13", consigne: "Appuyez-vous sur la partie B de votre fiche (acteurs, message, canal, freins et bruits, résultats). Pour chaque élément, nommez la notion, définissez-la brièvement, puis appliquez-la à la situation : émetteur, récepteur, message, code, canal, rétroaction, bruits (techniques, sémantiques, psychologiques, culturels), style de management, dynamique de groupe.",
          exemple: "« Le message, transmis uniquement à l'oral, n'a pas permis de rétroaction : aucune question n'a été posée. Les deux gestionnaires les plus anciennes ont ensuite exprimé leur inquiétude en aparté, signe d'un bruit psychologique (crainte du changement) que le canal choisi n'a pas permis de traiter. »",
          aEviter: "« La communication n'était pas bonne car il y avait du bruit. »" },
        { id: "p2-preco", titre: "2.3 Bilan et préconisations", consigne: "Partez de la partie C de votre fiche. Deux ou trois préconisations, chacune reliée à un dysfonctionnement identifié, avec ses moyens, son coût approximatif et ses limites. Terminez par ce que cette analyse vous a appris.",
          exemple: "« Compléter l'annonce orale par une note écrite et une séance de questions-réponses une semaine plus tard, afin d'ouvrir un canal de rétroaction (coût : 1 h de réunion). »" },
      ],
      erreurs: [
        "Raconter la situation sans l'analyser.",
        "Citer des notions de cours sans les appliquer au cas.",
        "Des préconisations vagues (« mieux communiquer ») ou irréalistes pour une petite structure.",
        "Nommer des personnes : utilisez leur fonction.",
      ],
      verifications: [
        v("p2-v1", "La situation est datée, délimitée et présentée de façon factuelle"),
        v("p2-v2", "J'ai utilisé au moins trois notions de l'UE 13, chacune appliquée au cas"),
        v("p2-v3", "Chaque préconisation répond à un dysfonctionnement identifié"),
        v("p2-v4", "Les personnes sont désignées par leur fonction, le client et les tiers sont anonymisés"),
        v("p2-v6", "La situation met en relation au moins deux personnes : ce n'est ni un échange avec une IA, ni la présentation de mon rapport ou de mon thème"),
        v("p2-v5", `La partie tient en ${REGLES.pagesMaxP2} pages maximum`),
      ],
    },
    {
      id: "partie3",
      alternance: [
        "La problématique peut s'appuyer sur des données suivies sur plusieurs mois : c'est un atout de l'alternance pour le diagnostic.",
        "Faites valider le sujet par votre maître d'apprentissage ou tuteur (visa de confidentialité) avant de recueillir les données.",
        "Distinguez ce que vous avez observé de ce que vous avez vous-même mis en œuvre dans le cadre de vos missions.",
      ],
      court: "Partie 3",
      titre: "Développement structuré sur une problématique",
      promos: ["DCG3"],
      rapportKey: "partie3",
      pagesMin: REGLES.pagesMinP3,
      pagesMax: REGLES.pagesMaxP3,
      objectif: "Traiter une problématique ancrée dans le terrain et reliée à au moins une UE du DCG, avec une démarche structurée et argumentée.",
      attendus: [
        "Une problématique formulée sous forme de question, validée par l'équipe, reliée à au moins une UE du DCG.",
        "Un thème situé dans le lieu de stage présenté dans le rapport : l'expérience personnelle ne peut pas, a priori, servir de base au thème (consigne de l'inspection, décembre 2026).",
        THEME_UE13.attendu,
        "Un cadre conceptuel appuyé sur des sources identifiées (manuels, textes, articles).",
        "Une analyse du terrain fondée sur des données (documents, chiffres, entretiens, observations).",
        "Des propositions ou une réponse argumentée, avec leurs limites.",
        `Repère : entre ${REGLES.pagesMinP3} et ${REGLES.pagesMaxP3} pages (présentation suggérée par le référentiel).`,
      ],
      blocs: [
        { id: "p3-intro", titre: "3.0 Introduction de la partie", consigne: "Contexte, intérêt du sujet pour l'organisation, problématique en une question, méthode de travail (sources, entretiens, données), annonce du plan.",
          exemple: "« Comment un cabinet de 14 salariés peut-il réduire ses retards de facturation sans alourdir la charge des collaborateurs ? (UE 11 Contrôle de gestion, UE 4 Droit social) »",
          aEviter: "« La facturation dans les cabinets comptables. » (un thème, pas une problématique)" },
        { id: "p3-cadre", titre: "3.1 Cadre conceptuel", consigne: "Définissez les notions clés de l'UE mobilisée et présentez ce que disent les sources. Chaque emprunt est cité (auteur, année) et figure dans la bibliographie." },
        { id: "p3-diagnostic", titre: "3.2 Diagnostic du terrain", consigne: "Présentez vos données (tableaux, graphiques titrés et sourcés), votre méthode de collecte, puis analysez : qu'est-ce qui fonctionne, qu'est-ce qui pose problème, pourquoi ?",
          exemple: "« Sur les 60 dossiers étudiés (tableau 3), 41 % des factures sont émises plus de 15 jours après la fin de la mission ; les retards se concentrent sur les missions exceptionnelles, non prévues dans la lettre de mission. »" },
        { id: "p3-propositions", titre: "3.3 Propositions et discussion", consigne: "Propositions hiérarchisées, chiffrées si possible, avec conditions de mise en œuvre et limites. Confrontez-les au cadre conceptuel." },
        { id: "p3-conclusion", titre: "3.4 Conclusion de la partie", consigne: "Réponse claire à la problématique, limites de votre travail, ouverture." },
      ],
      erreurs: [
        "Un thème au lieu d'une question problématisée.",
        THEME_UE13.erreur,
        "Une partie théorique déconnectée du terrain (cours recopié).",
        "Des affirmations sans données ni sources.",
        `Moins de ${REGLES.pagesMinP3} pages : l'annexe 1 de l'arrêté suggère pour cette partie ${REGLES.pagesMinP3} à ${REGLES.pagesMaxP3} pages, et le respect du nombre de pages est évalué.`,
        "Des contenus produits par une IA non déclarés dans l'Annexe n° 1 « Usage de l'IA » : sans appropriation personnelle, c'est une fraude (arrêté, art. 9).",
      ],
      verifications: [
        v("p3-v1", "Ma problématique est une question et elle a été validée par l'équipe"),
        v("p3-v2", "Au moins une UE du DCG est explicitement mobilisée"),
        v("p3-v3", "Chaque source citée figure dans la bibliographie"),
        v("p3-v4", "Tableaux et graphiques sont numérotés, titrés, sourcés et commentés"),
        v("p3-v5", "La conclusion répond clairement à la problématique"),
        v("p3-v6", `La partie compte entre ${REGLES.pagesMinP3} et ${REGLES.pagesMaxP3} pages`),
        v(THEME_UE13.verifId, THEME_UE13.verification),
      ],
    },
    {
      id: "conclusion",
      alternance: [
        "Faites le bilan de l'année (ou des années) d'alternance et dites ce qu'elle apporte à votre projet : poursuite chez l'employeur, DSCG en alternance, autre orientation.",
      ],
      court: "Conclusion",
      titre: "Conclusion générale",
      promos: ["DCG3"],
      hypothese: true,
      objectif: "Faire le bilan du parcours de stage et le relier à votre projet professionnel.",
      attendus: [
        "Un bilan des apports des trois parties, sans les résumer une à une.",
        "Les compétences développées et ce qui reste à travailler.",
        "Le lien avec votre projet de poursuite d'études ou professionnel.",
        `Une page environ, comptée dans les pages de la Partie 3 (${REGLES.pagesMaxP3} pages au plus) : par choix de l'établissement, le total de ${REGLES.pagesMaxTotal} pages inclut introduction et conclusion.`,
      ],
      blocs: [
        { id: "conc-bilan", titre: "Bilan", consigne: "Ce que le stage et le rapport vous ont appris, appuyé sur un ou deux exemples." },
        { id: "conc-projet", titre: "Projet professionnel", consigne: "Comment cette expérience oriente votre suite de parcours (DSCG, master, cabinet, entreprise…).",
          exemple: "« La Partie 3 m'a fait découvrir le contrôle de gestion en cabinet : je souhaite poursuivre en DSCG en alternance dans une structure de taille comparable. »" },
      ],
      erreurs: ["Introduire une idée nouvelle non traitée dans le rapport.", "Une conclusion purement affective (« ce stage m'a beaucoup plu »)."],
      verifications: [
        v("conc-v1", "La conclusion fait le lien avec mon projet professionnel"),
        v("conc-v2", "Elle n'introduit aucune idée nouvelle"),
      ],
    },
    {
      id: "bibliographie",
      court: "Bibliographie",
      titre: "Bibliographie et sitographie",
      promos: ["DCG2", "DCG3"],
      horsTotal: true,
      objectif: "Permettre au jury de retrouver chaque source utilisée.",
      attendus: [
        "Toutes les sources citées dans le texte, et seulement elles.",
        "Une présentation homogène, classée par type (ouvrages, articles, textes, sites) puis par ordre alphabétique.",
      ],
      blocs: [
        { id: "bib-format", titre: "Présentation d'une référence", consigne: "Ouvrage : NOM Prénom, Titre, éditeur, année. Site : auteur ou organisme, titre de la page, adresse, date de consultation.",
          exemple: "« DUPONT Marie, Communication professionnelle DCG 13, Éditeur, 2026. » · « Ordre des experts-comptables, La lettre de mission, https://…, consulté le 3 mars 2027. »" },
      ],
      erreurs: ["Une liste de liens sans titre ni date de consultation.", "Des sources citées dans le texte mais absentes de la bibliographie."],
      verifications: [
        v("bib-v1", "Chaque référence citée dans le texte est dans la bibliographie"),
        v("bib-v2", "Les sites internet ont une date de consultation"),
      ],
    },
    {
      id: "annexes",
      alternance: [
        "Joignez l'attestation employeur de fin de contrat (ou, si le contrat est en cours, une attestation de présence) à la place des attestations de stage.",
      ],
      court: "Annexes",
      titre: "Annexes",
      promos: ["DCG2", "DCG3"],
      horsTotal: true,
      objectif: "Rassembler les documents utiles à la compréhension, sans alourdir le corps du rapport.",
      attendus: [
        "L'Annexe n° 1 « Usage de l'IA » du SIEC, complétée même en l'absence d'usage, placée au début du rapport (juste après le sommaire) comme le demande le modèle officiel.",
        "Les attestations de stage et les documents de travail utiles (anonymisés).",
        "Chaque annexe est numérotée, titrée et appelée dans le texte.",
      ],
      blocs: [
        { id: "ann-ia", titre: "Annexe n° 1 — Usage de l'IA (au début du rapport)", consigne: "Modèle officiel du SIEC : type d'usage (A à D), bref descriptif de l'usage et pages concernées, puis engagement daté et signé. Un plan construit avec l'IA : type B, pages du sommaire ; un schéma réalisé avec l'IA : type A. Les prompts ne sont pas exigés. L'annexe n'est pas évaluée : déclarez tous vos usages, vous pourrez expliquer votre démarche à l'oral. Trame téléchargeable dans « Guides de ma promotion »." },
        { id: "ann-docs", titre: "Annexes suivantes", consigne: "Documents produits ou utilisés pendant le stage, anonymisés, avec un renvoi dans le texte (« voir annexe 3 »)." },
      ],
      erreurs: ["Oublier l'Annexe n° 1 « Usage de l'IA » ou la reléguer en fin de rapport.", "Des annexes jamais citées dans le texte.", "Des documents internes non anonymisés."],
      verifications: [
        v("ann-v1", "L'Annexe n° 1 « Usage de l'IA » est complétée, signée et placée au début du rapport"),
        v("ann-v2", "Chaque annexe est numérotée, titrée et appelée dans le texte"),
        v("ann-v3", "Les documents de l'organisation sont anonymisés"),
      ],
    },
  ],
});

/** Textes livrés avant la consigne « un seul lieu de stage » (webinaire de l'inspection, décembre 2026) → textes actuels.
 *  Appliqué à la lecture d'un plan d'établissement : seuls les textes restés identiques à la version livrée changent. */
export const LIEU_UNIQUE_TRAME: [string, string][] = [
  ["Les missions réalisées en DCG 1 et en DCG 2, reliées aux compétences et aux UE du DCG.", "Les missions réalisées dans cette organisation, reliées aux compétences et aux UE du DCG ; celles de l'autre lieu de stage ne sont pas présentées, elles peuvent servir de comparaison à l'oral."],
  ["Présentez les missions des deux stages, de préférence dans un tableau : mission, période, UE du DCG mobilisée, compétence développée, difficulté rencontrée.", "Présentez les missions réalisées dans l'organisation présentée (un seul lieu de stage), de préférence dans un tableau : mission, période, UE du DCG mobilisée, compétence développée, difficulté rencontrée. Les missions de l'autre stage ne vont pas dans le rapport : gardez-les pour une comparaison à l'oral."],
  ["Les missions des deux stages sont reliées à des UE du DCG", "Les missions présentées sont celles du lieu de stage retenu et sont reliées à des UE du DCG"],
  ["Titre informatif, problématique, prénom et nom, « DCG — UE 13 Communication professionnelle — Session 2027 », organisation(s) d'accueil (ou mention anonymisée), dates des stages.", "Titre informatif, problématique, prénom et nom, « DCG — UE 13 Communication professionnelle — Session 2027 », organisation présentée dans le rapport (ou mention anonymisée), dates des stages."],
];

export function corrigerTrameLieuUnique(t: TrameRapport): TrameRapport {
  const txt = JSON.stringify(t);
  if (!LIEU_UNIQUE_TRAME.some(([a]) => txt.includes(JSON.stringify(a).slice(1, -1)))) return t;
  return JSON.parse(LIEU_UNIQUE_TRAME.reduce((acc, [a, b]) => acc.split(JSON.stringify(a).slice(1, -1)).join(JSON.stringify(b).slice(1, -1)), txt));
}

/** Plan d'établissement enregistré avant la consigne : la règle est ajoutée une fois à la Partie 3 (le reste du texte de l'équipe est gardé) */
export function ajouterRegleThemeUE13(t: TrameRapport): TrameRapport {
  const i = t.parties.findIndex((p) => p.id === "partie3");
  if (i < 0) return t;
  const p = t.parties[i];
  if (p.verifications.some((x) => x.id === THEME_UE13.verifId) || p.attendus.includes(THEME_UE13.attendu)) return t;
  const parties = [...t.parties];
  parties[i] = {
    ...p,
    attendus: [...p.attendus, THEME_UE13.attendu],
    erreurs: [...p.erreurs, THEME_UE13.erreur],
    verifications: [...p.verifications, { id: THEME_UE13.verifId, libelle: THEME_UE13.verification }],
  };
  return { ...t, parties };
}

export function trameDe(s: AppState): TrameRapport {
  const t = parametresDe(s).trameRapport;
  return t ? ajouterRegleThemeUE13(corrigerTrameLieuUnique(t)) : trameRapportDefaut();
}

/** Consignes « alternants » d'une partie : celles de l'établissement, sinon celles de la trame par défaut */
export function consignesAlternance(p: PartieTrame): string[] {
  if (p.alternance) return p.alternance;
  return trameRapportDefaut().parties.find((x) => x.id === p.id)?.alternance ?? [];
}

export const suiviDe = (e: Etudiant, partieId: string): SuiviPartie =>
  e.suiviRapport?.[partieId] ?? { etat: "a-faire", verifs: {} };

/** Parties à travailler pendant l'année de l'étudiant (DCG 1 : aperçu seulement) */
export const partiesDeLAnnee = (t: TrameRapport, promo: Promo) => t.parties.filter((p) => p.promos.includes(promo));

export function avancement(e: Etudiant, parties: PartieTrame[]) {
  let faits = 0, total = 0;
  for (const p of parties) {
    const s = suiviDe(e, p.id);
    total += p.verifications.length;
    faits += p.verifications.filter((x) => s.verifs[x.id]).length;
  }
  return { faits, total, pct: total ? Math.round((faits / total) * 100) : 0 };
}

export const libellePages = (p: PartieTrame) =>
  p.pagesMin && p.pagesMax ? `${p.pagesMin} à ${p.pagesMax} p.` : p.pagesMax ? `≤ ${p.pagesMax} p.` : p.pagesMin ? `≥ ${p.pagesMin} p.` : p.horsTotal ? "hors total" : "";

/** Les deux ordres admis par l'inspection (webinaire DCG, décembre 2026) : la présentation du référentiel n'est pas obligatoire */
export const ORDRES_RAPPORT: { id: OrdreRapport; libelle: string; detail: string }[] = [
  { id: "situation-theme", libelle: "Contexte → situation de communication → thème", detail: "Le contexte présenté est celui de la situation de communication ; c'est l'ordre suggéré par le référentiel." },
  { id: "theme-situation", libelle: "Contexte → thème → situation de communication", detail: "Le contexte présenté est celui du thème ; la situation de communication vient ensuite, contextualisée rapidement." },
];
export const ordreDe = (e?: Etudiant): OrdreRapport => e?.rapport.ordre ?? "situation-theme";

/** Parties dans l'ordre choisi : en « thème puis situation », la partie du thème (Partie 3) passe avant celle de la
 *  situation (Partie 2). Les libellés restent ceux du référentiel : l'étudiant numérote son rapport comme il l'entend. */
export function partiesDansLOrdre(t: TrameRapport, ordre: OrdreRapport = "situation-theme"): PartieTrame[] {
  if (ordre === "situation-theme") return t.parties;
  const i2 = t.parties.findIndex((p) => p.id === "partie2"), i3 = t.parties.findIndex((p) => p.id === "partie3");
  if (i2 < 0 || i3 < 0) return t.parties;
  const res = [...t.parties];
  res[i2] = t.parties[i3];
  res[i3] = t.parties[i2];
  return res;
}

/** Trame Word balisée, générée à partir du plan de l'établissement, dans l'ordre choisi par l'étudiant */
export function trameWord(t: TrameRapport, ordre?: OrdreRapport): string {
  const esc = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return partiesDansLOrdre(t, ordre).map((p) => {
    const pages = libellePages(p);
    return `<h1>${esc(p.court === p.titre ? p.titre : `${p.court} — ${p.titre}`)}${pages ? ` <span class="note">(${esc(pages)})</span>` : ""}</h1>
<p class="consigne"><b>Objectif :</b> ${esc(p.objectif)}</p>
<p class="consigne"><b>Attendus :</b></p><ul class="consigne">${p.attendus.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>
${p.blocs.map((b) => `<h2>${esc(b.titre)}</h2><p class="consigne">${esc(b.consigne)}</p>${b.exemple ? `<p class="consigne"><b>Exemple :</b> ${esc(b.exemple)}</p>` : ""}<p>[Rédigez ici]</p>`).join("\n")}
${consignesAlternance(p).length ? `<p class="consigne"><b>Si vous êtes en alternance :</b></p><ul class="consigne">${consignesAlternance(p).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
<p class="consigne"><b>Avant de déposer, vérifiez :</b></p><ul class="consigne">${p.verifications.map((x) => `<li>☐ ${esc(x.libelle)}</li>`).join("")}</ul>`;
  }).join("\n<br style=\"page-break-before:always\">\n");
}
