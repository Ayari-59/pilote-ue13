// Aide contextuelle : un contenu par écran (clé = chemin de la page).
// Rédaction : phrases courtes, vocabulaire de l'application, pas de jargon technique.

export interface Aide {
  titre: string;
  pour: string; // public concerné
  objectif: string; // à quoi sert l'écran
  etapes: string[]; // pas à pas
  fenetres?: { nom: string; texte: string }[]; // fenêtres (modales) ouvertes depuis cet écran
  astuces?: string[];
  faq?: { q: string; r: string }[];
}

export const AIDES: Record<string, Aide> = {
  "/plateforme": {
    titre: "Console plateforme",
    pour: "Administrateur de la plateforme",
    objectif: "Créer et gérer les établissements qui utilisent SupStage, et désigner leur premier administrateur. La console ne donne jamais accès aux données des élèves.",
    etapes: [
      "Cliquez sur « Nouvel établissement », saisissez son nom, sa ville et son quota de stockage (en Mo).",
      "Dans la carte de l'établissement, cliquez sur « Ajouter un administrateur » : prénom, nom, e-mail.",
      "L'administrateur reçoit un lien de connexion et prend la main : il importe ses listes et invite ses collègues.",
      "Utilisez « Modifier » pour changer le quota ou le mode de stockage des documents, et le bouton d'activation pour suspendre un établissement.",
    ],
    astuces: ["Les compteurs (élèves, enseignants, tuteurs, stockage utilisé) sont des totaux : aucun nom ni document n'est visible ici.", "« Actualiser » recharge les statistiques."],
    faq: [{ q: "Un établissement suspendu perd-il ses données ?", r: "Non. Ses utilisateurs ne peuvent plus se connecter, mais tout est conservé et revient à la réactivation." }],
  },
  "/admin": {
    titre: "Utilisateurs & accès",
    pour: "Administrateur de l'établissement",
    objectif: "Gérer tous les comptes de l'établissement : enseignants, élèves et tuteurs entreprise. Vous activez, désactivez, corrigez les adresses et envoyez les invitations de connexion.",
    etapes: [
      "Choisissez l'onglet : Élèves, Enseignants ou Tuteurs entreprise.",
      "Filtrez (Actifs, Désactivés, Jamais invités, E-mail à compléter) ou cherchez un nom.",
      "Pour ajouter quelqu'un : « Ajouter », ou mieux, « Importer (École Directe / Pronote) » pour toute une classe.",
      "Cochez des personnes puis « Envoyer les invitations » : chacune reçoit un lien de connexion par e-mail, sans mot de passe.",
      "« E-mail » corrige une adresse ; « Désactiver » coupe l'accès sans rien effacer.",
    ],
    fenetres: [
      { nom: "Ajouter", texte: "Fiche de la personne. Pour un enseignant, indiquez ses heures UE 13 et sa capacité de tutorat (utilisées pour répartir équitablement les tutorats et les visites). Cochez « Envoyer l'invitation » pour qu'elle reçoive tout de suite son lien." },
      { nom: "Adresse e-mail", texte: "Remplace l'adresse d'une personne. Une adresse « @a-completer.fr » est provisoire : elle vient d'un import sans e-mail et doit être corrigée avant d'inviter." },
    ],
    astuces: ["Un compte « Jamais invité » ne peut pas encore se connecter : pensez à l'inviter.", "Les droits d'administration se donnent dans l'onglet Enseignants."],
    faq: [
      { q: "Un élève n'a pas reçu son lien.", r: "Vérifiez son adresse, demandez-lui de regarder ses courriers indésirables, puis renvoyez l'invitation. Le lien est valable une heure." },
      { q: "Désactiver supprime-t-il les données ?", r: "Non. Le compte ne peut plus se connecter, mais son dossier reste intact et peut être réactivé." },
    ],
  },
  "/admin/import": {
    titre: "Import École Directe ou Pronote",
    pour: "Administrateur de l'établissement",
    objectif: "Créer en une fois les comptes d'une classe (élèves) ou de l'équipe (enseignants) à partir d'un export École Directe ou Pronote (Excel, CSV ou TXT), ou d'une liste collée.",
    etapes: [
      "1. Choisissez le logiciel (École Directe ou Pronote) et le type de liste : élèves ou entreprises et tuteurs.",
      "2. Déposez le fichier exporté (.xlsx, .xls, .csv ou .txt), ou collez la liste copiée depuis Pronote (Ctrl+A puis Ctrl+C). La ligne d'en-tête et la classe sont détectées automatiquement.",
      "3. Vérifiez la correspondance des colonnes. Si le nom et le prénom sont dans la même colonne (« NOM Prénom », colonne « Élève » de Pronote), choisissez « Dans la colonne Nom ».",
      "Sans colonne e-mail : saisissez le domaine de messagerie des élèves (ex. lycee-exemple.fr) pour générer prenom.nom@domaine, ou laissez vide pour des adresses provisoires à compléter.",
      "4. Contrôlez l'aperçu (nouveaux, déjà présents, e-mails complétés, erreurs), puis importez.",
    ],
    astuces: ["Réimporter le même fichier ne crée pas de doublons : les élèves existants sont reconnus.", "Si l'application vous dit que le fichier ressemble à une autre liste, cliquez sur « Importer comme … ».", "« Modèle de fichier » fournit un CSV vierge au bon format.", "Pronote : les colonnes des responsables légaux (e-mail, nom) ne sont jamais prises pour celles de l'élève."],
    faq: [{ q: "Les colonnes ne sont pas reconnues.", r: "Rechargez la page (Ctrl+Maj+R) pour être sûr d'avoir la dernière version, puis associez les colonnes à la main dans l'étape 3." }],
  },
  "/equipe": {
    titre: "Vue d'ensemble & alertes",
    pour: "Équipe pédagogique",
    objectif: "Tableau de bord : voir d'un coup d'œil la situation de toutes les promotions et ce qui demande une action aujourd'hui.",
    etapes: [
      "Les six indicateurs du haut (étudiants, stages en cours, conventions, rapports, soutenances) sont cliquables : ils ouvrent la page où agir.",
      "« Actions prioritaires » regroupe les alertes par nature, les bloquantes d'abord : cliquez sur une ligne pour aller la traiter.",
      "« Étudiants à accompagner » liste les dossiers qui cumulent le plus d'alertes : cliquez pour ouvrir le dossier complet.",
      "Plus bas : prochaines échéances, avancement par promotion, raccourcis et détail de toutes les alertes (filtrable par type).",
    ],
    astuces: ["Le chiffre rouge dans le menu indique le nombre d'alertes bloquantes.", "La liste complète des étudiants est dans « Tous les étudiants »."],
  },
  "/equipe/etudiants": {
    titre: "Tous les étudiants",
    pour: "Équipe pédagogique",
    objectif: "Retrouver n'importe quel étudiant, toutes promotions confondues, et ouvrir son dossier pluriannuel.",
    etapes: [
      "Tapez un nom, une adresse e-mail ou une entreprise dans la recherche : la liste se filtre instantanément.",
      "Les filtres limitent la liste à une promotion, aux étudiants avec alertes ou aux alternants.",
      "Cliquez sur un titre de colonne pour trier (nom, promotion, semaines, alertes).",
      "Cliquez sur une ligne pour ouvrir le dossier : informations, documents, stages, rapport et historique.",
    ],
    fenetres: [{ nom: "Dossier étudiant", texte: "En-tête, points à traiter, documents déposés, stages et conventions, rapport, conformité et historique daté. « Imprimer » produit un PDF du dossier." }],
  },
  "/equipe/entreprises": {
    titre: "Entreprises d'accueil",
    pour: "Équipe pédagogique",
    objectif: "Voir les organisations qui accueillent vos étudiants, leurs tuteurs et l'état de leurs conventions.",
    etapes: [
      "La liste se construit toute seule à partir des stages et des tuteurs enregistrés : rien à saisir ici.",
      "Filtrez les organisations qui accueillent en ce moment ou dont une convention reste à finaliser.",
      "Cliquez sur une ligne pour ouvrir la fiche : tuteurs (e-mail, téléphone), stages avec l'avancement des signatures, historique.",
    ],
    astuces: ["Deux écritures d'un même nom (majuscules, accents) sont regroupées automatiquement."],
  },
  "/equipe/statistiques": {
    titre: "Statistiques",
    pour: "Équipe pédagogique",
    objectif: "Suivre en chiffres l'année en cours : conventions signées, entreprises d'accueil, avancement des rapports et résultats des soutenances blanches, par promotion et par profil.",
    etapes: [
      "Choisissez une promotion (ou « Toutes promos ») et un profil : tous, scolaires ou alternants.",
      "Les quatre chiffres clés en haut mènent au module concerné : cliquez pour voir le détail élève par élève.",
      "Chaque tableau donne le nombre, la base de calcul et la part en pourcentage.",
      "Avec « Tous », le tableau « Scolaires et alternants » compare les deux profils sur les mêmes indicateurs.",
      "« Exporter (.csv) » télécharge la sélection affichée, à ouvrir dans Excel ou LibreOffice.",
    ],
    astuces: [
      "Une convention signée à la main et validée par l'équipe compte comme signée ; pour un alternant, c'est le contrat validé qui compte.",
      "Les parties 1 et 2 du rapport sont comptées sur les DCG 2 et 3, la partie 3 et les versions déposées sur les DCG 3.",
    ],
    faq: [
      { q: "Puis-je comparer avec l'an dernier ?", r: "Pas encore : SupStage ne garde que l'année en cours. Exportez les statistiques en fin d'année pour les conserver." },
      { q: "Cette page modifie-t-elle des données ?", r: "Non. Tout est calculé à l'ouverture, à partir de ce qui est déjà saisi." },
    ],
  },
  "/equipe/evaluations": {
    titre: "Évaluations",
    pour: "Équipe pédagogique",
    objectif: "Consulter en un seul endroit les évaluations de fin de stage des tuteurs et les notes des soutenances blanches.",
    etapes: [
      "Onglet « Fin de stage » : les quatre appréciations du tuteur pour chaque stage évalué.",
      "Onglet « Soutenances blanches » : la note de chaque grille saisie par le jury.",
      "Cliquez sur une ligne pour ouvrir le dossier de l'étudiant.",
    ],
    astuces: ["Cette page ne modifie rien : les évaluations se saisissent dans l'espace tuteur et dans la page Soutenances."],
  },
  "/equipe/dcg1": {
    titre: "Parcours DCG 1",
    pour: "Équipe pédagogique",
    objectif: "Suivre l'employabilité des DCG 1 : CV, lettre, candidatures (5 minimum), stage d'immersion et fiche d'observation d'une situation de communication professionnelle.",
    etapes: [
      "Repérez les élèves en retard grâce aux badges et filtres.",
      "« Valider » ou « À revoir » sur le CV et la lettre : votre commentaire apparaît chez l'élève.",
      "« Voir les candidatures » ouvre le suivi des démarches de l'élève.",
      "« Enregistrer un stage » crée le stage DCG 1 ; la convention se prépare ensuite dans « Conventions de stage ».",
      "« Consulter » la fiche d'observation pour suivre son avancement : l'élève la commence pendant le stage et la dépose à la rentrée de DCG 2 (validation depuis « Parcours DCG 2 »).",
    ],
    fenetres: [
      { nom: "Suivi des candidatures", texte: "Liste des entreprises contactées, canal, date et statut. L'objectif minimum est rappelé en haut." },
      { nom: "Fiche d'observation", texte: "L'intitulé, puis les 3 temps remplis par l'élève : décrire (QQOQCCP), analyser (acteurs, message, canal, freins et bruits, résultats), préconiser. Elle prépare la Partie 2 du rapport en DCG 2." },
    ],
  },
  "/equipe/conventions": {
    titre: "Conventions de stage",
    pour: "Équipe pédagogique",
    objectif: "Créer les conventions et suivre leur signature électronique : étudiant, puis tuteur entreprise, puis établissement.",
    etapes: [
      "Pour un stage sans convention : « Créer la convention », renseignez horaires, gratification et avantages, puis « Créer et lancer le circuit ».",
      "L'élève signe depuis son espace, puis le tuteur depuis le sien. La colonne « Prochain signataire » indique qui doit agir.",
      "« Relancer » rappelle au signataire en attente qu'il doit signer.",
      "Quand c'est votre tour, « Signer » : lisez la convention, cochez le consentement, recopiez votre nom, puis « Signer électroniquement ».",
      "Une fois signée par les trois parties, téléchargez le « Dossier de preuve (PDF) » et archivez-le.",
    ],
    fenetres: [
      { nom: "Créer la convention", texte: "Les informations du stage (dates, entreprise, missions, tuteurs) sont reprises automatiquement ; vous complétez horaires, gratification et avantages." },
      { nom: "Convention (consultation / signature)", texte: "Circuit de signature, texte de la convention et zone de signature. Le badge « Texte figé et intègre » confirme que le document n'a pas changé depuis la première signature." },
    ],
    astuces: ["Les conventions urgentes (début de stage proche) sont signalées en orange puis en rouge.", "Après la première signature, le texte est figé : pour corriger une erreur, utilisez « Annuler et recréer » (le journal des signatures est conservé)."],
    faq: [
      { q: "Quelle est la valeur de cette signature ?", r: "C'est une signature électronique simple (eIDAS art. 25, Code civil art. 1367) : identité par lien e-mail, consentement, nom recopié, horodatage serveur, empreinte SHA-256 du texte. Le dossier de preuve contient le certificat." },
      { q: "Le tuteur ne peut pas signer.", r: "L'élève doit signer d'abord. Vérifiez aussi que le tuteur a bien reçu son invitation (Utilisateurs & accès > Tuteurs entreprise)." },
    ],
  },
  "/equipe/dcg2": {
    titre: "Parcours DCG 2",
    pour: "Équipe pédagogique",
    objectif: "Suivre la deuxième année du rapport de stage : rédaction des Parties 1 et 2 et choix de la problématique de la Partie 3.",
    etapes: [
      "« Suivi Parties 1 et 2 » : repérez l'état de chaque élève et le nombre de pages déclaré (en rouge hors limites).",
      "Colonne « Fiche (stage DCG 1) » : la fiche d'observation du stage de DCG 1 est déposée à la rentrée (début octobre). Cliquez sur son statut pour la lire, puis « Valider » ou « À revoir » : elle sert de base à la Partie 2.",
      "Ouvrez une partie pour lire la version déposée, puis « Valider » ou « À revoir » avec un commentaire.",
      "« Pistes de problématiques » : « Retenir » celle qui sera travaillée en DCG 3, ou « À revoir » avec un commentaire. Sous les pistes, la fiche « Thème et problématique » de l'élève : « Valider le plan » ou « Plan à revoir » avec un commentaire. Une piste ou un thème rattaché à l'UE 13 est signalé : le thème ne peut pas porter sur l'UE 13 (réponse de l'inspection, décembre 2026).",
      "Le plan de la Partie 3 suit l'une des trois structures proposées à l'élève (ou la sienne) ; un plan dont les titres d'exemple n'ont pas été reformulés ne peut pas être déposé.",
    ],
    astuces: ["Les versions déposées (fichiers) se retrouvent aussi dans « Rapports & plan › Rapports reçus »."],
  },
  "/equipe/dcg3": {
    titre: "Parcours DCG 3",
    pour: "Équipe pédagogique",
    objectif: "Suivre la troisième année : Partie 3, rapport complet, conformité avant l'inscription SIEC / Cyclades (charte IA, anonymisation, attestations) et statuts des entrants directs.",
    etapes: [
      "« Suivi Parties 1 / 2 / 3 » : ouvrez une partie pour lire la version déposée, puis « Valider » ou « À revoir ».",
      "« Problématiques » : vérifiez la problématique retenue de chaque élève.",
      "« Contrôle pré-SIEC / Cyclades » : repérez les dossiers incomplets avant l'inscription à l'examen.",
      "« Statuts d'inscription » : pour les entrants directs, renseignez le statut (équivalences de stage).",
    ],
    astuces: ["« Hypothèses de paramétrage » rappelle les choix réglementaires retenus par l'établissement.", "Les soutenances blanches se planifient dans « Soutenances blanches »."],
  },
  "/equipe/soutenances": {
    titre: "Soutenances blanches",
    pour: "Équipe pédagogique",
    objectif: "Planifier les soutenances blanches des DCG 3 avec un jury interne (UE 13 + UE technique, plus un professionnel invité si possible) et noter avec la grille d'entraînement en deux exercices (sujet sur 15, situation de communication sur 5).",
    etapes: [
      "« Planification automatique » : choisissez la date, le premier créneau et la salle, puis « Générer ». Les jurys sont proposés en équilibrant la charge.",
      "Ajustez si besoin avec « Ajouter un créneau », « Modifier » ou « Supprimer ».",
      "Le jour J, ouvrez la grille d'entraînement de l'établissement et notez chaque compétence des deux exercices, puis ajoutez l'appréciation du jury. Pas de questions types : partez du rapport et de la situation présentée.",
      "« Synthèse » produit la fiche à imprimer ou enregistrer en PDF.",
    ],
    astuces: ["Les durées des deux exercices (présentation et questions) et le battement se règlent dans Calendrier & échéances."],
  },
  "/equipe/tutorats": {
    titre: "Répartition des tutorats",
    pour: "Équipe pédagogique",
    objectif: "Attribuer à chaque élève de DCG 2 et DCG 3 un tuteur pédagogique, en répartissant la charge selon les heures UE 13 et la capacité de chaque enseignant.",
    etapes: [
      "Consultez la « Charge par enseignant » : suivis actuels et capacité.",
      "Attribuez un tuteur élève par élève, ou lancez l'attribution automatique équitable.",
      "Vérifiez l'aperçu, puis appliquez.",
    ],
    astuces: ["La capacité de tutorat se règle dans la fiche de chaque enseignant (Utilisateurs & accès)."],
  },
  "/equipe/visites": {
    titre: "Visites de stage",
    pour: "Équipe pédagogique",
    objectif: "Répartir les visites de stage entre les professeurs, les planifier, remettre les consignes au professeur visiteur et recueillir le compte rendu.",
    etapes: [
      "Réglez le « Nombre maximal de visites par professeur » si besoin.",
      "« Répartition automatique » : le tuteur pédagogique de l'élève est prioritaire et les stages d'une même ville sont regroupés. Vérifiez l'aperçu, puis appliquez.",
      "Dans le tableau, choisissez ou changez le professeur, puis saisissez date, heure et mode (sur place, visio, téléphone). La visite passe en « Planifiée ».",
      "Ouvrez la fiche de visite : coordonnées du tuteur, consignes, puis compte rendu après la visite.",
      "Une alerte cochée dans le compte rendu apparaît dans le tableau et dans les alertes de l'équipe.",
    ],
    fenetres: [
      { nom: "Fiche de visite", texte: "Résumé du stage, contacts, consignes et formulaire de compte rendu (personnes rencontrées, missions observées, posture, points de vigilance, suite à donner). « Imprimer » donne une version papier à emporter." },
      { nom: "Consignes du professeur visiteur", texte: "Liste des consignes remises avec chaque fiche. « Modifier » pour les adapter à votre établissement, « Consignes par défaut » pour revenir au modèle." },
    ],
    astuces: ["L'élève et le tuteur voient la date de visite prévue, mais pas le compte rendu."],
  },
  "/equipe/tuteurs": {
    titre: "Tuteurs entreprise",
    pour: "Équipe pédagogique",
    objectif: "Retrouver les maîtres de stage, leurs coordonnées et leurs stagiaires, et consigner le point mi-parcours.",
    etapes: [
      "Chaque carte présente un tuteur, son entreprise et ses stagiaires.",
      "« Copier le Magic Link » donne son lien d'accès personnel (à envoyer s'il a perdu son invitation).",
      "Rédigez la synthèse de l'échange mi-parcours, puis « Enregistrer ».",
    ],
  },
  "/equipe/cours": {
    titre: "Cours UE 13",
    pour: "Équipe pédagogique",
    objectif: "Construire la progression de chaque promotion : séquences, séances datées, supports en lien, livrable préparé et auto-évaluation (QCM). Aucun fichier n'est stocké : les supports restent sur Drive, OneDrive ou Moodle.",
    etapes: [
      "Choisissez la promotion (DCG 1, 2 ou 3).",
      "« Nouvelle séquence » crée un bloc de séances autour d'un objectif.",
      "« Séance » ajoute une séance : date, durée, objectifs, notions, livrable préparé, travail à faire et supports (liens).",
      "Cochez « Visible par les élèves » pour publier la séance ; sinon elle reste en brouillon.",
      "Pour demander un devoir, cochez « Demander un devoir » dans la séance : consigne, date limite, forme du rendu (lien, texte ou les deux).",
      "Pour recevoir les fichiers des élèves, reliez une fois votre espace dans le bandeau en haut de la page. Le Nuage apps.education.fr est recommandé : gratuit, fourni par l'Éducation nationale, sans compte Google ni Microsoft. SupStage y crée un dossier par devoir.",
      "Le badge « Devoir : x/y rendus » ouvre la liste des rendus : lisez, puis « Valider » ou « À revoir » avec un commentaire.",
      "« QCM » permet d'écrire les questions d'auto-évaluation ; rattachez chaque question à une notion.",
      "La carte « Notions les moins maîtrisées » classe les notions selon le taux d'erreurs aux QCM : à reprendre en classe.",
    ],
    fenetres: [
      { nom: "Séance", texte: "Tout le contenu de la séance. Le livrable choisi apparaît chez l'élève avec un lien direct ; les boutons Drive / OneDrive remplissent le lien du support." },
      { nom: "Auto-évaluation", texte: "Questions à 2 à 4 choix, avec la bonne réponse cochée et une explication facultative affichée après correction." },
    ],
    astuces: ["Le score des QCM n'est pas une note : c'est un indicateur de compréhension.", "Au passage à l'année suivante (Calendrier & échéances), la progression est reconduite avec toutes les dates décalées d'un an."],
  },
  "/etudiant/cours": {
    titre: "Mes cours UE 13",
    pour: "Étudiant",
    objectif: "Retrouver vos séances, leurs supports et le travail à faire, et vérifier vos connaissances avec un QCM par séquence.",
    etapes: [
      "La « Prochaine séance » est affichée en haut avec ses objectifs et ses supports.",
      "Après une séance, cliquez sur « Marquer comme revue » pour suivre votre avancement.",
      "Le bandeau orange indique le travail à faire et le livrable concerné : cliquez dessus pour y aller.",
      "Si la séance comporte un devoir, rendez-le dans l'encadré bleu (lien de partage ou texte) avant la date limite. Le retour de l'équipe s'affiche au même endroit.",
      "En fin de séquence, « Faire le QCM » : vous voyez votre score, les explications et les séances à revoir pour les questions manquées. Vous pouvez recommencer.",
    ],
    astuces: ["Votre score au QCM n'est pas une note ; l'équipe voit seulement la réussite moyenne."],
  },
  "/equipe/guides": {
    titre: "Guides & circulaires",
    pour: "Équipe pédagogique",
    objectif: "Diffuser aux élèves et aux tuteurs les consignes de chaque période (DCG 1, 2, 3 et tuteurs), avec checklist et trames modèles.",
    etapes: [
      "Choisissez le guide de la période.",
      "« Diffuser » : sélectionnez les destinataires, puis « Diffuser maintenant ».",
      "« Imprimer / PDF » pour une version papier.",
      "En « Mode édition », ajoutez des liens vers vos cours hébergés ailleurs (Drive, OneDrive, Moodle…) dans « Cours & ressources » ; les boutons « Choisir dans Google Drive / OneDrive » remplissent le lien pour vous.",
    ],
  },
  "/equipe/rapport": {
    titre: "Rapports & plan",
    pour: "Équipe pédagogique",
    objectif: "Retrouver les rapports déposés par les étudiants et leur renvoyer un retour, définir le plan balisé du rapport de stage que voient les étudiants (consignes, exemples, erreurs fréquentes, points d'auto-vérification) et suivre l'avancement de la rédaction de chacun.",
    etapes: [
      "« Rapports reçus » : choisissez DCG 2 ou DCG 3. Chaque colonne (V1, V2, définitive) rappelle la date limite ; chaque version déposée s'ouvre d'un clic et porte « À temps » ou « En retard ».",
      "« Donner un retour » : écrivez votre commentaire et, si besoin, joignez le rapport annoté (PDF ou Word). L'étudiant le voit sous sa version dans « Mon rapport de stage ».",
      "« Suivi de la rédaction » : choisissez la promotion. Chaque colonne montre l'état déclaré par l'étudiant, les points vérifiés et, s'il a déposé une version, le nombre de pages (en rouge hors limites).",
      "« Notes » ouvre les notes de travail que l'étudiant a écrites pour chaque partie.",
      "« Modifier le plan » : dépliez une partie, adaptez le titre, les limites de pages, les années concernées, les consignes, les exemples et les points de vérification, puis « Enregistrer ».",
      "« Aperçu étudiant » montre exactement ce que voient les élèves.",
      "« Trame balisée (.doc) » télécharge un document Word avec tous les titres et les consignes, prêt à remplir.",
    ],
    astuces: [
      "Les éléments marqués « Recommandation » ne sont pas réglementaires (page de garde, introduction, conclusion) : gardez-les, modifiez-les ou supprimez-les selon vos consignes.",
      "Modifier le texte d'un point de vérification conserve les cases déjà cochées par les étudiants.",
      "Les dates limites des versions viennent du calendrier du guide de chaque promotion (libellés « Dépôt V1 », « Dépôt V2 », « Dépôt version définitive » ; en DCG 2 « Dépôt Partie 1 / Partie 2 »).",
      "Le jury des soutenances blanches ouvre le rapport depuis « Soutenances blanches » (bouton « Rapport » sur chaque créneau).",
      "« Revenir au plan par défaut » remplace votre version par celle de SupStage.",
    ],
  },
  "/equipe/calendrier": {
    titre: "Calendrier & échéances",
    pour: "Équipe pédagogique",
    objectif: "Paramétrer l'année : échéances par promotion, périodes de stage, délais d'alerte, durées des soutenances et passage à l'année suivante.",
    etapes: [
      "Ajoutez les échéances de chaque promotion (date, libellé, public) : elles s'affichent chez les élèves et les tuteurs concernés.",
      "Indiquez la date de clôture des inscriptions DCG 3.",
      "Réglez les délais d'alerte (convention non signée, échéance proche).",
      "Réglez les soutenances blanches : premier créneau, durées, battement, salle.",
      "En fin d'année, « Passer à l'année suivante » fait monter les promotions et décale les dates d'un an.",
    ],
    astuces: ["La vue annuelle permet de repérer les périodes chargées."],
    faq: [{ q: "Le passage à l'année suivante efface-t-il des dossiers ?", r: "Non. Les dossiers pluriannuels sont conservés ; seuls les dates et les niveaux avancent. Vérifiez tout de même votre calendrier après le passage." }],
  },
  "/etudiant": {
    titre: "Mon parcours",
    pour: "Étudiant",
    objectif: "Tout votre suivi UE 13 au même endroit, du DCG 1 au DCG 3 : échéances, semaines de stage validées, documents, candidatures, conventions, journal de bord et rapport.",
    etapes: [
      "Regardez d'abord les « Prochaines échéances » et la « Progression réglementaire » (8 semaines de stage minimum sur le cursus).",
      "Déposez votre CV et votre lettre de motivation ; lisez le retour de l'équipe s'il y en a un.",
      "DCG 1 : enregistrez chaque candidature (5 minimum), puis commencez votre fiche d'observation pendant le stage (décrire avec le QQOQCCP). Vous la finissez et la déposez à la rentrée de DCG 2.",
      "Convention : lisez-la, cochez le consentement, recopiez votre nom, puis « Signer électroniquement ». Votre tuteur signe ensuite, puis l'établissement.",
      "Pendant le stage : tenez votre journal de bord et complétez « Mon organisation et mes missions » (chiffres, organigramme, missions), la matière de la Partie 1 du rapport.",
      "DCG 2 et 3 : proposez vos pistes de problématique, puis remplissez la fiche « Thème et problématique » (constat, question, faisabilité) et déposez le plan pour qu'il soit validé ; le thème est tiré du stage et ne peut pas porter sur l'UE 13 ; déposez ensuite les versions de chaque partie du rapport.",
      "Plan de la Partie 3 : choisissez une structure (diagnostic puis propositions, étude comparative ou évaluation d'un dispositif) ; SupStage propose des titres d'exemple construits à partir de vos réponses. Ce n'est pas un usage d'IA générative, mais chaque titre doit être reformulé avec vos mots avant le dépôt.",
    ],
    astuces: ["Un badge vert signifie validé, orange « à revoir » : lisez le commentaire de l'équipe.", "Les fichiers de plus de 5 Mo se déposent par un lien de partage (Drive, OneDrive…).", "Les boutons « Choisir dans Google Drive » et « Choisir dans OneDrive » remplissent le lien de partage automatiquement. Avec Google Drive, vérifiez ensuite que le fichier est bien partagé avec l'équipe."],
    faq: [
      { q: "Je ne peux pas signer ma convention.", r: "Vérifiez que vous avez coché la case et recopié votre nom exactement comme affiché (majuscules et accents n'ont pas d'importance)." },
      { q: "Mes semaines de stage ne sont pas comptées.", r: "Elles sont comptées quand l'équipe a vérifié l'attestation officielle remise par l'organisme (signée par l'employeur, avec les mentions exigées) et que le lieu de stage est recevable. Remettez-la dès la fin du stage." },
    ],
  },
  "/etudiant/guides": {
    titre: "Guides de ma promotion",
    pour: "Étudiant",
    objectif: "Les consignes de votre période, une checklist personnelle et les trames modèles à télécharger.",
    etapes: ["Lisez le guide de votre promotion.", "Cochez la checklist au fur et à mesure.", "Téléchargez les trames (CV, lettre, fiche d'observation, rapport).", "« Imprimer » pour une version papier."],
  },
  "/etudiant/rapport": {
    titre: "Mon rapport de stage",
    pour: "Étudiant",
    objectif: "Rédiger votre rapport partie par partie : le plan balisé vous donne, pour chaque partie, l'objectif, les attendus du jury, des consignes et des exemples, les erreurs fréquentes et une liste de points à vérifier avant chaque dépôt.",
    etapes: [
      "« Présentation de mon rapport » : choisissez l'ordre (contexte → situation → thème, ou contexte → thème → situation). Le plan du référentiel est une suggestion, pas une obligation ; un seul contexte est présenté.",
      "Choisissez une partie dans le plan à gauche : celles marquées « cette année » sont à travailler maintenant.",
      "Dépliez chaque sous-partie pour lire la consigne, l'exemple réussi et la formulation à éviter.",
      "Notez vos idées dans « Mes notes et idées » (enregistrées quand vous quittez le champ).",
      "Avant de déposer une version, cochez les points d'auto-vérification puis indiquez « Relue et vérifiée ».",
      "« Trame balisée (.doc) » télécharge un document Word avec tous les titres et les consignes, dans l'ordre choisi, à remplir.",
    ],
    astuces: ["Le retour de l'équipe sur chaque partie s'affiche en haut de la partie.", "Le dépôt des versions V1, V2 et définitive se fait dans « Mon parcours »."],
  },
  "/tuteur": {
    titre: "Mon stagiaire",
    pour: "Tuteur entreprise",
    objectif: "Accompagner votre stagiaire : signer la convention, suivre son compteur de semaines, évaluer son stage, confirmer la fin du stage, faire établir l'attestation officielle et viser la confidentialité du rapport.",
    etapes: [
      "Si vous suivez plusieurs stagiaires, choisissez-le dans les onglets en haut.",
      "Convention : lisez-la, cochez le consentement, recopiez votre nom, puis « Signer électroniquement ».",
      "En fin de stage : remplissez l'évaluation (1 à 5) et « Transmettre l'évaluation ».",
      "Confirmez la fin du stage, puis faites signer par l'employeur ou le dirigeant l'attestation officielle (modèle pré-rempli téléchargeable) : c'est elle qui justifie les semaines, après vérification par l'équipe.",
      "Quand le rapport est prêt, donnez votre visa de confidentialité.",
    ],
    astuces: ["Votre accès se fait par un lien personnel envoyé par e-mail : aucun mot de passe à retenir.", "Le « Livret d'accueil tuteur » explique votre rôle et le calendrier."],
    faq: [{ q: "Qui contacter en cas de difficulté ?", r: "Le tuteur pédagogique indiqué dans la fiche du stagiaire, ou la coordination UE 13 de l'établissement." }],
  },
  "/tuteur/livret": {
    titre: "Livret d'accueil tuteur",
    pour: "Tuteur entreprise",
    objectif: "Votre rôle, le calendrier du stage et les modalités d'évaluation du stagiaire.",
    etapes: ["Lisez le livret avant l'arrivée du stagiaire.", "« Imprimer » pour le garder à portée de main."],
  },
};

/** Aide générale, affichée sous l'aide de l'écran. */
export const AIDE_GENERALE: { q: string; r: string }[] = [
  { q: "Comment me connecter ?", r: "Saisissez votre adresse e-mail sur l'écran de connexion : vous recevez un lien, valable une heure, qui ouvre votre espace. Aucun mot de passe." },
  { q: "Mes modifications sont-elles enregistrées ?", r: "Oui, automatiquement. « Enregistrement… » s'affiche quelques instants pendant l'envoi." },
  { q: "L'affichage semble ancien ou incomplet.", r: "Rechargez la page avec Ctrl+Maj+R (Cmd+Maj+R sur Mac). La version affichée en bas du menu indique la date de mise à jour." },
  { q: "Imprimer ou enregistrer en PDF ?", r: "Utilisez les boutons « Imprimer / PDF », puis choisissez « Enregistrer au format PDF » comme imprimante." },
];

export const aidePour = (chemin: string): Aide | undefined => AIDES[chemin];
