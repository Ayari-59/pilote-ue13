# Tests de bout en bout

Scripts Playwright qui rejouent les parcours réels (admin, élève, tuteur, multi-établissements, signature,
visites, import École Directe, sélecteurs Drive/OneDrive) **sur la vraie pile** : serveur Next.js
(API `/api/db`, connexion Better Auth) + base PostgreSQL locale préparée comme Neon.

## Préparer
1. PostgreSQL 16 avec un propriétaire **non super-utilisateur** (comme `neondb_owner` sur Neon) :
   base `neondb`, puis `psql -f neon/installation-complete.sql` (généré par `node neon/assembler.mjs`).
2. Construire et lancer le site avec, en variables d'environnement :
   `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL=http://localhost:3013`,
   `UE13_JOURNAL_CODES=/chemin/codes.jsonl` (les codes de connexion y sont écrits au lieu d'être envoyés ;
   jamais en production), `NEXT_PUBLIC_MODE_CONNECTE=1` au moment du `next build`, puis `next start -p 3013`.
   Pour `selecteurs.js`, construire aussi avec `NEXT_PUBLIC_GOOGLE_CLIENT_ID=x`, `NEXT_PUBLIC_GOOGLE_API_KEY=test-key`,
   `NEXT_PUBLIC_GOOGLE_APP_ID=123`, `NEXT_PUBLIC_ONEDRIVE_CLIENT_ID=test-od`.

## Lancer (base vierge à chaque série)
- Série 1 : `node e2e.js` (26 contrôles), puis `node cal.js` (10).
- Série 2 : `node multi.js` (17), `node import-ecoledirecte.js` (17), `node visites.js` (16), `node signature.js` (27), `node selecteurs.js` (9).
- Import Pronote, en mode démonstration (`next build` sans `NEXT_PUBLIC_MODE_CONNECTE`, puis `next start -p 3013`) : `node import-pronote.js` (11).
- Site statique de démonstration (`node preview/build.mjs`, servi sur http://localhost:8080) : `node aide.js` (23), `node cours.js` (15).
- Signature manuscrite des conventions, en mode démonstration : `node convention-manuelle.js` (11).
- Alternants, en mode démonstration : `node alternance.js` (49).
- Dépôt du rapport (étudiant Word/PDF → Rapports reçus → retour → soutenances blanches), en mode démonstration : `node depot-rapport.js` (27).
- Rapport déposé dans le Drive du tuteur pédagogique (`depot-rapport-cloud.js`, 21 contrôles) : même serveur que `dossiers-devoirs.js` (faux Google / Microsoft / Nuage), base vierge.
- Un seul enseignant reçoit tous les rapports dans son Nuage (réglage, dossiers créés dès la liaison, élève suivi par un autre tuteur, retour au réglage par défaut) : `node rapports-referent.js` (15), même serveur, base vierge.
- Documents de l'établissement dans le Nuage (mode « nuage » recommandé : réglage, CV de 6 Mo rangé dans le Nuage du référent, droits, référence signée, remplacement) : `node documents-nuage.js` (22), même serveur, base vierge.
- Statistiques, sur le site statique de démonstration : `node statistiques.js` (22).
- Fiche d'observation en 3 temps (étudiant, ancienne fiche, équipe, mobile), sur le site statique de démonstration : `node fiche-qqoqccp.js` (49).
- Fiche « Mon organisation et mes missions » (préparation de la Partie 1 : élève DCG 1/2, rappel dans « Mon rapport », dossier équipe, mobile), sur le site statique (8080) et l'application Next en démonstration (3013) : `node fiche-organisation.js` (14).
- Fiche « Thème et problématique » et validation du plan (règles, élève DCG 2, équipe, rappel Partie 3, dossier, mobile), sur l'application Next en démonstration (3013) : `node fiche-problematique.js` (29).
- Titres et aides des fiches organisation et thème/problématique réglables (Réglages › Listes de référence, élève, retour à la référence, mobile), sur le site statique : `node fiche-reglages.js` (21).
- Soutenance en deux exercices (webinaire de l'inspection : durées 15 + 30 / 5 + 10, grille 15 + 5 par familles de compétences, ancienne grille conservée, réglages et guide DCG 3, mobile), sur le site statique : `node soutenance-webinaire.js` (28).
- Rapport aligné sur le webinaire (ordre au choix, contexte unique dans la fiche et la frise DCG 3, situation recevable, guides enregistrés mis à jour, mobile), sur le site statique (8080) et l'application Next en démonstration (3013) : `node rapport-webinaire.js` (27).
- Discours sur l'IA et préparation de l'oral alignés sur le webinaire (guide DCG 3, séquence DCG 3 en deux exercices, guides et cours enregistrés mis à jour sans toucher aux textes modifiés, vue élève), sur le site statique (8080) : `node ia-oral-webinaire.js` (19).
- Partie 1 en deux temps (fiche organisation : 1er stage, 2e stage ou même organisation ; rappel, dossier équipe, guides DCG 2/3 et leur mise à jour), sur l'application Next en démonstration (3013) : `node fiche-deux-temps.js` (33).
- Thème et missions rattachés à un seul lieu de stage (webinaire : missions de l'autre stage « pour l'oral », lieu du thème et alerte si différent du contexte, rappel « pas d'expérience personnelle », guide DCG 2 mis à jour), sur l'application Next en démonstration (3013) : `node lieu-unique.js` (37).
- Thème hors UE 13 (réponse de l'inspection du 17/12/2026 : UE 13 retirée des UE de rattachement, consigne dans le plan, la fiche, les pistes et le guide DCG 2, alerte côté équipe, plans et guides enregistrés mis à jour), sur l'application Next en démonstration (3013) : `node theme-ue13.js` (24).
- Problématique : une seule progression (pistes → piste retenue → plan déposé → plan validé ; élève, tableau de bord, onglet équipe, visa du tuteur), sur l'application Next en démonstration (3013) : `node problematique-unique.js` (26).
| depot-annee.js | Dépôt rattaché à l'année (DCG 2 : V1 · Partie 1, V2 · Partie 2 ; historique DCG 2 gardé en DCG 3) et statut de l'équipe prioritaire (audit U1, U2) |
| sujet-tuteur.js | Accord du tuteur sur le sujet donné dans l'espace tuteur (question, périmètre, données), retiré si ces éléments changent ; visa de confidentialité détaillé (audit P4, U8) |
| fin-stage-tuteur.js | Espace tuteur : évaluation ouverte la dernière semaine du stage (dès le début pour l'alternance), confirmation de fin à partir du dernier jour ; grille « d'entraînement de l'établissement » (audit U7, P6) |
| lot-c.js | Lot C de l'audit : plan P3 en 3 structures à reformuler, compétences UE 13 du tuteur, fiche organisation allégée en DCG 1, journal étiqueté relié aux fiches, auto-positionnement (P3, P5, P7, P8, P9) |
| fiche-depot-dcg2.js | Fiche d'observation du stage DCG 1 déposée à la rentrée de DCG 2 : guides (échéance début octobre) et migration, formulaire élève en DCG 2, alertes, validation depuis Parcours DCG 2 |
- Fiches rangées dans l'ordre des parties 1-2-3 (Réglages, Mon parcours DCG 1 et DCG 2, dossier étudiant), sur le site statique (8080) et l'application Next (3013) : `node fiche-ordre.js` (7).
- Accessibilité (axe-core, WCAG 2.1 AA, 28 écrans ordinateur et téléphone + clavier), sur le site statique de démonstration : `node accessibilite.js` (59). À lancer avant chaque mise en production.
- Lot 1 de l'audit du 07/12 (échéances personnelles, date de clôture par promotion, statuts cohérents, démo), sur le site statique de démonstration : `node lot1-fiabilite.js` (22).
- Lots 2 et 3 de l'audit du 07/12 (accueil des alternants, pages raccourcies, référent unique, professionnel invité, compétences UE 13, espace tuteur, visites sur téléphone, libellés), sur le site statique de démonstration : `node lots-2-3.js` (32).
- Reprise en cours d'année : bouton « Fait et validé » du dossier élève (fiche, candidatures, plan P3, accord tuteur, versions du rapport, évaluation tuteur), sur le site statique de démonstration : `node fait-et-valide.js` (17).
- Dossiers de devoirs Google Drive / OneDrive / Nuage (`dossiers-devoirs.js`, 51 contrôles) : serveur lancé avec `NODE_OPTIONS="--require ./tests/e2e/faux-cloud.js"`, `GOOGLE_CLIENT_SECRET=gs`, `ONEDRIVE_CLIENT_SECRET=ms` (faux Google, Microsoft et Nuage apps.education.fr), construit comme pour `selecteurs.js`, base vierge.
- `docs.js` (dépôt de PDF) nécessite un espace Vercel Blob : il se vérifie sur la version de test Vercel.

`reel.js` ouvre de vraies sessions (demande de code + saisie du code). Chaque connexion de test utilise une
adresse IP fictive différente : la limite anti-abus (5 demandes de code par IP et par 5 minutes) reste active.
`mock.js` et `code-otp.js` sont les anciens tests de la version Supabase (conservés pour mémoire).
