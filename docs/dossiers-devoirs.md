# Dossier Google Drive / OneDrive par devoir — mise en service

## Ce que fait la fonction
1. L'enseignant relie **une fois** son Google Drive ou son OneDrive (selon le choix de l'établissement), depuis la page **Cours UE 13**.
2. Quand il enregistre une séance avec un devoir, SupStage crée le dossier **SupStage › DCG 1 — 2026-2027 › titre du devoir** dans son espace.
3. L'élève clique sur **Déposer mon fichier** : SupStage dépose le fichier dans ce dossier, au nom de l'enseignant, sous le nom **NOM Prénom.ext**. L'élève n'a besoin d'aucun compte Google ou Microsoft et n'a aucun partage à régler. Un nouveau dépôt remplace le précédent (l'ancien va à la corbeille).
4. Toute l'équipe ouvre les rendus depuis SupStage ; l'enseignant les retrouve aussi directement dans son Drive / OneDrive.

Rien n'est stocké dans Vercel Blob : le fichier ne fait que transiter (par morceaux de 3,75 Mo, 20 Mo maximum).

## Autorisations demandées (les plus étroites possibles)
- **Google** : `drive.file` — SupStage ne voit que les dossiers et fichiers qu'il a créés. Ce périmètre est « non sensible » : pas de vérification longue par Google.
- **Microsoft** : `Files.ReadWrite.AppFolder` + `offline_access` — SupStage n'accède qu'au dossier **Applications › SupStage** du OneDrive. Comptes d'établissement : consentement de l'administrateur tant que l'éditeur n'est pas vérifié.

Le jeton qui permet à SupStage d'agir au nom de l'enseignant est chiffré (AES-256-GCM) dans la table `ue13_liaisons_cloud`, lisible seulement par le serveur. L'enseignant peut **Délier** à tout moment (et retirer l'accès dans son compte Google / Microsoft).

## Mise en service (dans l'ordre)
1. **Base Neon** : exécuter `neon/40-devoirs-cloud.sql` dans l'éditeur SQL de Neon (idempotent). Il enregistre aussi les séquences de cours en ligne (collection `cours`).
2. **Google Cloud** › API et services › Identifiants › client OAuth « Web » existant :
   - URI de redirection autorisée : `https://supstage.fr/api/cloud/retour` (et `https://test.supstage.fr/api/cloud/retour` pour la version de test) ;
   - copier le **code secret du client**.
3. **Azure** › Inscriptions d'applications › SupStage (56ccaaf8-…) :
   - Authentification › plateforme **Web** : ajouter `https://supstage.fr/api/cloud/retour` ;
   - Certificats et secrets › **Nouveau secret client** : copier la **valeur** ;
   - Autorisations d'API › Microsoft Graph › déléguées : `Files.ReadWrite.AppFolder`, `offline_access`, `openid`, `email`, `profile`.
4. **Vercel** (production + preview), variables serveur : `GOOGLE_CLIENT_SECRET`, `ONEDRIVE_CLIENT_SECRET`. Facultatif : `UE13_CLE_CLOUD` (clé de chiffrement dédiée ; sinon dérivée de `BETTER_AUTH_SECRET` — ne pas changer ensuite, sinon les enseignants doivent relier à nouveau leur compte).

Tant qu'un secret manque, le bandeau indique que le service n'est pas activé et les élèves rendent un lien ou un texte comme avant.
