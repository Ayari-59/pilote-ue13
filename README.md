# SupStage — suivi de stage DCG, UE 13 Communication professionnelle (session 2027)

Application web de suivi et de pilotage pluriannuel de l'UE 13 du DCG (référentiel réforme session 2027, arrêté du 4 août 2025), pour l'équipe pédagogique, les étudiants (DCG 1, 2, 3) et les tuteurs d'entreprise.

**Stack :** Next.js 15 (App Router), React 19, TypeScript strict, Tailwind CSS 3.4, lucide-react.
**Persistance :** `localStorage` (démo testable sans configuration) + schéma Supabase prêt pour la production (`supabase/schema.sql`).

---

## 1. Lancer l'application

```bash
npm install
npm run dev          # développement : http://localhost:3000
# ou
npm run build        # compile + vérifie TypeScript (0 erreur)
npm start            # production : http://localhost:3000
```

Node 18.18+ requis (testé avec Node 22). Le bouton **« Réinitialiser la démo »** (bas de la barre latérale) restaure le jeu de données initial.

---

## 2. Arborescence

```
appli-ue13/
├── package.json · tsconfig.json · next.config.mjs · tailwind.config.ts · postcss.config.mjs
├── supabase/
│   └── schema.sql                 # tables PostgreSQL, contraintes, triggers, RLS, storage
└── src/
    ├── app/
    │   ├── layout.tsx · globals.css   # shell + styles d'impression @media print
    │   ├── page.tsx                   # redirection vers l'espace du rôle actif
    │   ├── equipe/
    │   │   ├── page.tsx               # Vue d'ensemble, KPIs, alertes bloquantes, liste étudiants
    │   │   ├── dcg1/page.tsx          # CV/LM, suivi des candidatures, stage n°1, fiches Com. Pro
    │   │   ├── conventions/page.tsx   # Conventions tripartites et circuit de signature
    │   │   ├── dcg23/page.tsx         # Parties 1/2/3, problématiques, contrôle pré-SIEC, statuts DCG 3
    │   │   ├── soutenances/page.tsx   # Planning, jurys binômes, grille, fiche synthèse imprimable
    │   │   ├── tutorats/page.tsx      # Charges enseignants, attribution automatique équitable
    │   │   ├── tuteurs/page.tsx       # Annuaire tuteurs, mi-parcours, évaluations, Magic Links
    │   │   └── guides/page.tsx        # 4 onglets, mode édition, impression, diffusion horodatée
    │   ├── etudiant/
    │   │   ├── page.tsx               # Portail étudiant (DCG 1 ou DCG 2/3)
    │   │   └── guides/page.tsx        # Guide de la promotion + checklist + trames
    │   ├── tuteur/
    │   │   ├── page.tsx               # Fiche stagiaire, évaluation, signature, visa
    │   │   └── livret/page.tsx        # Livret d'accueil tuteur
    │   └── magic/[token]/page.tsx     # Connexion par Magic Link simulée
    ├── components/
    │   ├── AppShell.tsx               # Barre latérale + sélecteur de rôle global
    │   ├── ui.tsx                     # Badges, boutons, cartes, modales, filtres, toasts…
    │   ├── shared.tsx                 # Jauge 8 sem., validation 1 clic, dossier pluriannuel
    │   ├── GuideView.tsx              # Rendu commun des guides
    │   ├── Convention.tsx             # Document de convention + circuit de signature
    │   └── StageFormModal.tsx
    └── lib/
        ├── types.ts                   # Modèle de données métier
        ├── rules.ts                   # Règles réglementaires, alertes, conformité, attribution, jurys
        ├── store.ts                   # Couche de données localStorage + actions métier
        ├── seed.ts                    # Jeu de données réaliste 2026-2027
        ├── guides.ts                  # Contenu des guides & catalogue de trames
        └── trames.ts                  # Génération des trames modèles (.doc)
```

---

## 3. Fonctionnalités

### Sélecteur de rôle global (haut de la barre latérale)
- **Équipe** (connexion simulée : coordination UE 13).
- **Étudiant** : choix de l'étudiant simulé parmi les promotions DCG 1, 2 ou 3.
- **Tuteur** : choix du tuteur (Magic Link simulé). Un vrai lien `/magic/<jeton>` fonctionne aussi (copiable depuis l'annuaire des tuteurs, régénérable donc révocable).

### 0. Espace administrateur
- **Utilisateurs & accès** : élèves, enseignants et tuteurs entreprise sur trois onglets ; activer / désactiver un compte (un compte désactivé est bloqué dans son espace et son Magic Link est refusé), envoyer ou renvoyer l'invitation d'accès, sélection multiple, droits d'administration pour les enseignants (au moins un administrateur est toujours conservé), ajout manuel d'un élève, d'un enseignant ou d'un tuteur.
- **Import École Directe ou Pronote** : choix du logiciel (mémorisé), dépôt d'un export CSV/TXT ou liste collée depuis Pronote (Ctrl+A, Ctrl+C) ; colonne Pronote « Élève » (NOM Prénom), « Classe(s) », « Adresse e-mail » reconnues, colonnes des responsables légaux jamais prises pour l'élève ; dépôt d'un export CSV (séparateur `;` ou `,`, encodage UTF-8 ou Windows-1252) ou Excel (.xlsx, .xls) ; reconnaissance automatique des colonnes (corrigeable) ; promotion déduite de la classe (« DCG 1 », « 1DCG », « DCG2-A »…) ou promotion par défaut ; contrôle des erreurs (champ obligatoire manquant, e-mail invalide) et des doublons (déjà présent ou en double dans le fichier) ; invitations envoyées à l'import ; historique des imports ; modèle CSV.

### A. Espace équipe pédagogique
1. **Vue d'ensemble** : effectifs par promo, conformité 8 semaines (DCG 3), taux d'attestations collectées (stages terminés), dossiers prêts SIEC/Cyclades. Alertes calculées automatiquement et filtrables : attestation manquante, < 5 candidatures DCG 1, fiche Com. Pro manquante/non validée, dépassement de pagination (P1 > 6, P2 > 4, P3 hors 20–30, total > 40), annexe IA absente, quota 8 semaines non atteint, anonymisation. Dossier pluriannuel complet en modale (imprimable).
2. **Parcours DCG 1** : validation 1 clic `Validé` / `À revoir` + commentaire pour CV et LM ; suivi des candidatures par étudiant (« Mes candidatures » côté élève) (démarches, relances, entretiens) ; convention, fiche signalétique, attestation n°1 (validation = +4 semaines) ; consultation/validation de la fiche d'observation en 5 rubriques.
3. **Parcours DCG 2 & 3** : suivi P1/P2/P3 avec pagination, rappel de la fiche DCG 1 dans la Partie 2 ; validation / rétention des 3 pistes de problématique (UE 2, 4, 6, 9, 10, 11…) ; contrôle pré-SIEC en 10 points ; gestion des statuts `Inscrit cursus complet`, `Dispensé BTS CG`, `Admis parallèle - Rattrapage P1/P2`.
4. **Soutenances blanches** : créneaux de 60 min (15 + 45), jury binôme 1 enseignant UE 13 + 1 enseignant technique, blocage si un membre est le tuteur pédagogique de l'étudiant ; planification automatique ; grille numérique ; fiche synthèse imprimable.
5. **Répartition des tutorats** : compteur en temps réel (suivi de rapport) distinct des heures d'enseignement UE 13 ; attribution automatique (spécialiste de l'UE de la problématique, puis ratio charge/capacité le plus faible) avec aperçu avant application.
6. **Tuteurs entreprise** : annuaire, stages DCG 1/DCG 2 rattachés, point mi-parcours, statut de l'évaluation, copie / régénération du Magic Link.
7. **Guides & circulaires** (DCG 1, DCG 2, DCG 3, Livret tuteur) : mode édition (dates limites, consignes locales), impression PDF propre (`@media print`), diffusion horodatée avec historique.

8. **Conventions de stage & signature électronique** : création de la convention tripartite à partir des données du stage (parties, dates, durée, missions, tuteurs, horaires, gratification, avantages) ; circuit imposé étudiant → tuteur entreprise (via son Magic Link) → établissement ; chaque signature est horodatée avec une empreinte du document ; tableau de suivi (à créer, en cours, à signer par l'établissement, signées), relances, annulation, téléchargement du document signé ; alerte « à surveiller » à J-15 et alerte **bloquante** si le stage commence sans convention entièrement signée.

### B. Portail étudiant
- Jauge `X / 8 semaines validées` et état des livrables.
- **DCG 1** : dépôt / mise à jour CV et LM, « Mes candidatures » interactif (ajout, relance, statut, suppression), fiche d'observation guidée (brouillon puis dépôt, verrouillée une fois déposée).
- **DCG 2/3** : journal de bord, consultation de la fiche DCG 1, 3 pistes de problématique, dépôt versionné V1 / V2 / Définitive avec **comptage automatique des pages du PDF**, contrôle de la pagination et auto-checklist (attestations, anonymisation, Charte IA). La version définitive est bloquée tant qu'un point n'est pas conforme.
- Lecture et signature électronique de ses conventions de stage (premier signataire du circuit).
- Guides de la promotion avec checklist personnelle et trames téléchargeables (CV/LM, fiche signalétique, grille d'observation, trame P1/P2, tableau Charte IA, attestation, grille d'évaluation tuteur).

### C. Espace tuteur entreprise
- Fiche du stagiaire (DCG 1 ou DCG 2), missions, contacts, livret d'accueil.
- Lecture et signature électronique de la convention de stage (deuxième signataire, après l'étudiant).
- Évaluation de fin de stage (technique, posture/communication, autonomie, appréciation globale + commentaire), visible immédiatement dans le dossier de l'étudiant.
- Signature électronique de l'attestation (case de certification + 1 clic) : les semaines sont créditées aussitôt sur le compteur.
- Visa de confidentialité horodaté, avec rappel du sujet du rapport.

---

## 4. Passage en production (Supabase / Vercel)

1. Créer un projet Supabase et exécuter `supabase/schema.sql` dans l'éditeur SQL.
2. Créer les buckets privés `documents` et `rapports` (politiques fournies en commentaire à la fin du fichier).
3. Authentification : e-mail OTP / Magic Link (`supabase.auth.signInWithOtp`) pour les tuteurs ; SSO ou mot de passe pour l'équipe et les étudiants.
4. Remplacer le corps des fonctions de `src/lib/store.ts` (`actions.*`) par les appels `@supabase/supabase-js` correspondants : chaque action correspond à une table du schéma.
5. Déployer sur Vercel avec `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

Le schéma inclut : enums métier, vue `v_semaines_validees`, contraintes de pagination (P1 ≤ 6, P2 ≤ 4, P3 ≤ 30, total ≤ 40, version définitive avec P3 ≥ 20 + Charte IA + anonymisation), unicité de la problématique retenue, trigger anti auto-évaluation des jurys, triggers qui protègent les colonnes (un étudiant ne peut pas valider ses propres pièces, un tuteur ne peut que signer, viser et évaluer), RLS complètes par rôle.

---

## 5. Hypothèses réglementaires (à vérifier dans le texte officiel)

Les points ci-dessous ne figurent pas dans le cahier des charges ; ils sont **paramétrés comme hypothèses** et signalés dans l'interface par un badge « Hypothèse » :

| # | Hypothèse | Où la modifier |
|---|-----------|----------------|
| H1 | « Dispensé BTS CG » crédite **8 semaines par équivalence** et dispense de la fiche d'observation DCG 1 | `REGLES.equivalenceBTSCG` (`rules.ts`), `ficheRequise()` |
| H2 | « Admis parallèle – Rattrapage P1/P2 » : stage de mise à niveau (8 sem. dans la démo), fiche DCG 1 non exigée, P1/P2 produites en DCG 3 | `ficheRequise()`, guide DCG 3 |
| H3 | Date de clôture des inscriptions DCG 3 fixée au **18/12/2026** (modifiable dans le guide DCG 3, mode édition) | Guides > DCG 3 |
| H4 | Gratification **confirmée** : obligatoire au-delà de 2 mois (44 jours de présence) dans le même organisme au cours de l'année d'enseignement, minimum légal 4,50 €/h en 2026 ; contrôle bloquant à la création de la convention | `REGLES.gratification*`, `gratificationObligatoire`, `controleGratification` (`rules.ts`) |
| H5 | Consignes de mise en forme (12 pt, interligne 1,5, marges 2,5 cm) | `guides.ts` |
| H6 | Barème de soutenance blanche **propre à l'établissement** (aucune grille officielle publiée) : 20 points en 8 critères, dont la maîtrise du programme de l'UE 13 (art. 10 : la commission peut interroger sur tout le programme) ; membre professionnel invité facultatif, la commission officielle associant un enseignant et un professionnel (art. 9) | `CRITERES_SOUTENANCE` (`rules.ts`), page Soutenances |
| H7 | Annexe IA **alignée sur le modèle officiel du SIEC** (« Annexe n° 1 Usage de l'IA », types A à D, tableau et engagement), placée au début du rapport ; usage sans appropriation personnelle = fraude (arrêté, art. 9) | `trames.ts` (`charte-ia`), `rapport.ts` |
| H8 | Libellés des UE repris de l'arrêté du 4 août 2025 (UE 2 « Droit des affaires ») | `UES` (`rules.ts`) |
| H9 | Validité du Magic Link : 90 jours (schéma SQL) | `magic_links.expire_le` |
| H10 | Ordre du circuit de signature de la convention : étudiant → tuteur entreprise → établissement | `ORDRE_SIGNATURE` (`rules.ts`) |
| H11 | Alerte « convention non signée » à J-15 du début du stage | `DELAI_ALERTE_CONVENTION` (`rules.ts`) |
| H12 | Niveau de signature électronique suffisant pour une convention de stage (signature simple ou avancée eIDAS) : à valider avec l'établissement ; dans la démo, la signature est simulée (case « lu et approuvé » + horodatage + empreinte) | `Convention.tsx`, table `signatures_convention` |
| H14 | Exports École Directe : format **vérifié** sur une liste de classe (bandeau de 6 lignes, colonne unique « Nom » au format « NOM Prénom », classe « DCG 1ère année », pas d'e-mail) ; export des entreprises / tuteurs encore à confirmer | `CHAMPS`, `lireFichier`, `separerNomPrenom` (`src/lib/import.ts`) |
| H15 | Consignes du professeur visiteur (9 consignes) et rubriques du compte rendu de visite : trame proposée, modifiable par l'équipe | `CONSIGNES_VISITE_DEFAUT` (`rules.ts`), page Visites de stage |
| H13 | Articles de la convention : trame complétée (finalité pédagogique, horaires et présence, lieu et service, congés et absences, accident, règlement intérieur, suspension et résiliation, attestation à 7 mentions, fiche pays pour l'étranger, phrase de gratification exacte) ; reste à remplacer par le modèle officiel de l'établissement | `texteConvention` (`src/lib/signature.ts`) |
| H18 | Exports Pronote (liste des élèves) : intitulés courants pris en charge (« Élève », « Nom », « Prénom », « Classe(s) », « Adresse e-mail », colonnes des responsables ignorées), fichier .xls texte accepté ; **à confirmer sur un export réel** | `CHAMPS`, `COLONNE_RESPONSABLE`, `lireFichier`, `lireTexte` (`src/lib/import.ts`) |
| H17 | Calendrier des stages (démo, demande du 27/11/2026) : DCG 1 = 3 semaines, DCG 2 = 5 semaines, tous deux à partir du premier lundi de juin (8 semaines au total) ; périodes modifiables dans Calendrier & échéances | `PARAMETRES_DEFAUT.periodesStage`, `REGLES.semainesParStage`, `seed.ts` |
| H21 | Plan balisé du rapport : sont fixés par l'annexe 1 de l'arrêté la structure en 3 parties, les limites de pages (P1 ≤ 6, P2 ≤ 4, P3 20 à 30) et le total de 40 p. de développement « comprenant trois parties distinctes », hors annexes et bibliographie ; le texte ne parle pas de l'introduction ni de la conclusion : **l'établissement les inclut dans les 40 p.** (comptées dans P1 et P3) ; l'Annexe n° 1 « Usage de l'IA » va au début du rapport (SIEC). Page de garde, consignes et exemples sont des recommandations modifiables | `TRAME_RAPPORT_DEFAUT` (`src/lib/rapport.ts`) |
| H19 | Alternance : le contrat d'apprentissage ou de professionnalisation signé tient lieu de convention de stage et compte pour l'obligation de 8 semaines ; semaines en entreprise estimées au prorata du rythme (jours en entreprise / 5), affichées « en attente » pendant le contrat et **créditées seulement à la vérification de l'attestation de fin de contrat** ; **à confirmer auprès de l'inspection** | `semainesEntreprise`, `semainesEnAttente`, `semainesValidees` (`src/lib/rules.ts`) |
| H20 | Suivi des alternants : entretien de démarrage dans les 60 jours du contrat, puis au moins un entretien tous les 90 jours (réglables dans la page Alternants) ; ils remplacent la visite de stage unique | `ALTERNANCE_DEFAUT`, `prochainEntretien` (`src/lib/rules.ts`) |
| H22 | Attestation de stage : les semaines ne sont créditées qu'après **vérification par l'équipe** de l'attestation officielle (7 mentions exigées par le SIEC, date d'édition postérieure au stage, signature de l'employeur ou du dirigeant) ; la confirmation en ligne du tuteur ne suffit plus | `MENTIONS_ATTESTATION`, `stageCredite`, `VerificationAttestation` (`src/components/Attestation.tsx`) |
| H23 | Lieu de stage recevable (annexe 1) : cabinet d'expertise comptable, commissariat aux comptes, ou service comptable et financier de tout autre organisme, en France ou à l'étranger ; un stage hors de ces lieux n'est pas crédité | `etatLieu`, `TYPES_ORGANISME` (`rules.ts`) |
| H24 | Programme officiel de l'UE 13 (annexe 1, 60 h : Partie 1 = 20 h, Partie 2 = 40 h, répartition indicative) : chaque séance se rattache aux items 1.1 à 2.2.2 | `PROGRAMME_UE13`, `couvertureProgramme` (`src/lib/cours.ts`) |
| H25 | Problématique de Partie 3 rattachée à l'UE 13 : l'annexe 1 exige un sujet « directement en rapport avec au moins une UE du DCG » sans exclure l'UE 13 ; option de l'établissement, **désactivée par défaut** en attendant l'avis de l'inspection | `Parametres.ue13EnPartie3`, `uesProblematique` (`rules.ts`), page Plan du rapport |
| H26 | Dépôt du rapport : V1 et V2 en PDF, Word (.docx, .doc) ou OpenDocument (.odt) pour permettre l'annotation ; version définitive en PDF seulement (version figée). Dates limites lues dans le calendrier du guide de la promotion ; un dépôt tardif est accepté mais marqué « en retard ». Le jury des soutenances blanches reçoit la dernière version déposée au plus tard le jour de la soutenance. Le dépôt officiel pour l'examen reste celui de l'académie | `DepotRapport.tsx`, `echeanceVersion`, `versionPourSoutenance` (`rules.ts`), `neon/42-rapport-word.sql` |
| H27 | Rapport dans le Drive du tuteur pédagogique : si le tuteur pédagogique de l'étudiant a relié un Google Drive, OneDrive ou Nuage (le même que pour les devoirs), chaque version est déposée à son nom dans « SupStage › <promo — année> › Rapports de stage », fichier « NOM Prénom — V1.ext » (20 Mo max.) ; une nouvelle version du même libellé remplace l'ancienne (corbeille). Sinon, dépôt dans SupStage comme avant. L'équipe et l'élève ouvrent le fichier via SupStage | `src/server/rapports.ts`, `src/app/api/rapports/*`, `src/lib/rapportsCloud.ts`, `neon/43-rapports-cloud.sql` |

Règles du cahier des charges **implémentées telles quelles** : 8 semaines cumulées avec attestation obligatoire ; minimum de 5 candidatures en DCG 1 ; rapport de 40 p. maximum hors annexes et bibliographie (P1 ≤ 6, P2 ≤ 4, P3 de 20 à 30) ; fiche d'observation en 5 rubriques ; Charte IA en annexe 1 ; anonymisation de l'établissement ; soutenance 15 + 45 min ; jury binôme sans le tuteur pédagogique.

---

## 6. Limites de la version de démonstration
- Les fichiers déposés ne sont pas stockés (seul le nom et, pour les PDF, le nombre de pages sont conservés) ; en production ils vont dans Supabase Storage.
- Les diffusions de guides, les Magic Links et les relances de signature sont simulés (pas d'envoi d'e-mail).
- La signature électronique est simulée : en production, brancher un prestataire (Yousign, DocuSign) via son API, en stockant l'identifiant d'enveloppe et le fichier de preuve dans la table `conventions`.
- Les données vivent dans le navigateur (`localStorage`) et sont propres à chaque poste.

---

## 7. Aperçu autonome (sans installation)

`node preview/build.mjs` produit `preview/dist/appli-ue13.html` : toute l'application dans un seul fichier HTML, avec un routage par ancre (`#equipe`, `#etudiant`, `#tuteur`, `#magic-<jeton>`…). Cet aperçu est publié en page privée sur claude.ai. Dans cet aperçu, l'impression et le téléchargement des trames ne fonctionnent pas (le cadre de visualisation les bloque) ; ils fonctionnent dans la version installée.

---

## 8. Déploiement sur Cloudflare Pages (sans terminal)

`node preview/build.mjs` produit aussi `preview/dist/site/` (`index.html` + `_headers`), une version web autonome sans les limitations de l'aperçu (impression et téléchargements actifs). Le dossier partagé contient la version prête : `deploiement-cloudflare/` et `pilotage-ue13-site.zip`.

1. Se connecter sur dash.cloudflare.com (compte gratuit suffisant).
2. **Workers & Pages** → **Créer** → onglet **Pages** → **Importer des ressources** (« Upload assets » / « Direct Upload »).
3. Nommer le projet (ex. `pilotage-ue13`) → **Créer le projet**.
4. Glisser `pilotage-ue13-site.zip` (ou le dossier `deploiement-cloudflare`) → **Déployer le site**.
5. L'application est en ligne sur `https://pilotage-ue13.pages.dev`.

Pour une mise à jour : **Créer un nouveau déploiement** dans le projet et déposer le nouveau zip. Pour restreindre l'accès : Cloudflare Zero Trust → Access (gratuit jusqu'à 50 utilisateurs). Les données restent locales à chaque navigateur tant que Supabase n'est pas branché.

---

### Calendrier & échéances (paramétrable)

Page **Équipe → Calendrier & échéances** (aussi dans le menu Admin) : toutes les dates de l'UE 13 au même endroit, enregistrées en base (ligne `config` + guides) et reprises partout.
- Année universitaire et **clôture des inscriptions DCG 3** (liée à l'échéance du guide DCG 3) ; bouton **Passer à l'année suivante** qui décale toutes les dates d'un an.
- **Échéances par promotion** (DCG 1, DCG 2, DCG 3, tuteurs) : modifier le libellé ou la date, ajouter, supprimer ; état (passée, proche, à venir) et **vue annuelle** mois par mois.
- **Délais d'alerte** : J-x pour une convention non signée (alimente alertes et page Conventions) ; délai d'une échéance « proche ».
- **Périodes de stage** DCG 1 / DCG 2 : dates proposées par défaut à la saisie d'un stage.
- **Soutenances blanches** : plage de dates, horaires, salle, durées exposé / entretien / battement ; la planification automatique enchaîne les créneaux et passe au jour ouvré suivant.
- Bandeau **Prochaines échéances** sur le tableau de bord équipe, le portail étudiant (sa promotion) et l'espace tuteur.

## 9. Mode connecté (Supabase) — en place

Le site en ligne fonctionne avec de **vrais comptes** dès que `.env` contient l'URL et la clé publique du projet Supabase (c'est le cas : projet `sjnegwbknrmcdmkpsjhu`). L'aperçu autonome (artifact) reste en démonstration.

**Fonctionnement**
- Connexion par **lien e-mail ou code à 6 chiffres** (Supabase Auth, sans mot de passe) : le même e-mail contient le lien et le code (`verifyOtp`, type `email`). Le modèle d'e-mail Supabase (« Magic Link » et « Confirm signup ») doit contenir `{{ .Token }}` : modèle prêt dans `supabase/modeles-email/connexion-lien-et-code.html`. Test : `tests/e2e/code-otp.js` (8 contrôles). L'adresse doit correspondre à un compte de `ue13_comptes` ; sinon l'écran « Aucun accès pour cette adresse » s'affiche.
- Le compte fixe l'espace : un enseignant voit l'espace équipe (+ Admin s'il est administrateur) ; un élève ou un tuteur ne voit que son espace. Plus de sélecteur ni de simulation.
- Données : une ligne JSON par fiche (élève, stage, candidature, soutenance, guide…) dans `ue13_objets`. Chaque action ne renvoie que les fiches modifiées (`src/lib/cloud.ts`). Rechargement automatique au retour sur l'onglet (travail à plusieurs).
- Règles d'accès RLS (`supabase/connexion-app.sql`) : équipe = tout ; élève = ses fiches + nom de ses tuteurs ; tuteur = ses stages + élèves encadrés ; comptes enseignants et droits admin réservés aux administrateurs ; au moins un administrateur actif conservé.
- Protection des champs côté base : un élève ne peut pas changer sa promotion, son statut d'inscription, son tuteur pédagogique, ni les données d'un stage autres que les signatures de convention ; un tuteur ne modifie que attestation, évaluation, visa, mi-parcours et signatures.
- Invitations : ajouter ou importer une personne crée son compte ; le bouton « Inviter » prépare l'e-mail d'invitation dans la messagerie de l'administrateur (copie cachée). Aucune clé secrète n'est utilisée par le navigateur.
- « Voir la démonstration » sur l'écran de connexion bascule sur les données fictives (dans le navigateur) ; « Quitter la démo » revient à la connexion.

**Installation (une fois)**
1. SQL Editor : exécuter `supabase/schema.sql` puis `supabase/connexion-app.sql` (ce dernier crée le premier administrateur ; le script peut être relancé).
2. Authentication → URL Configuration : *Site URL* = `https://pilotage-ue13.pages.dev`, *Redirect URLs* : ajouter `https://pilotage-ue13.pages.dev/**`.
3. Authentication → Emails → SMTP Settings : brancher un service d'envoi (Brevo, Resend, Mailjet…). Sans cela, Supabase n'envoie les liens qu'aux membres de l'équipe du projet et en très petit nombre par heure.
4. Redéployer le site (section 8).

**Limites connues (H15)** : les statuts de validation imbriqués dans la fiche élève (CV, LM, fiche d'observation, problématiques) restent techniquement modifiables par l'élève via l'API ; la traçabilité est assurée par `maj_par` / `maj_le`. Pour un verrouillage strict, éclater ces statuts dans une table dédiée. Les fichiers déposés restent des noms de fichiers (pas encore de stockage Supabase Storage). Deux personnes modifiant la même fiche au même instant : la dernière écriture l'emporte.

Tests : script SQL vérifié sur PostgreSQL 16 (règles par profil, garde du dernier admin, idempotence) ; parcours complet testé dans le navigateur (connexion, import Excel/CSV, désactivation, candidature élève, signature tuteur, adresse inconnue) contre une base locale reproduisant Supabase.

## 10. Plateforme multi-établissements (SaaS)

Script : `supabase/multi-etablissements.sql`, à exécuter **après** `schema.sql` et `connexion-app.sql` (relançable ; ne plus relancer `connexion-app.sql` ensuite). Les données existantes deviennent l'établissement « principal » (à renommer dans la console).

- **Isolation** : chaque compte et chaque fiche porte un `etablissement_id` ; toutes les règles RLS sont évaluées dans l'établissement de la ligne. Testé : un établissement ne voit ni les élèves, ni les comptes, ni les fiches d'un autre.
- **Administrateur de la plateforme** (`ue13_superadmins`) : console **Plateforme → Établissements** pour créer un établissement et son premier administrateur (invitation préparée dans la messagerie), ajouter un administrateur, renommer, fixer le quota de stockage, suspendre / réactiver. La console ne montre que des chiffres agrégés (effectifs, dernière connexion) : la plateforme ne lit pas les données des élèves.
- **Administrateur d'établissement** : gère ses comptes, imports École Directe, calendrier, comme avant ; il peut renommer son établissement mais pas le suspendre ni changer son quota. Il reste toujours au moins un administrateur actif par établissement.
- **Connexion** : une personne présente dans plusieurs établissements choisit l'établissement à la connexion, puis peut en changer dans la barre latérale ; le nom de l'établissement y est affiché. Un établissement suspendu bloque tous ses comptes.
- **Stockage des documents** (prochaine étape) : colonnes `stockage` (supabase, lien, google_drive, onedrive, dropbox) et `quota_mo` (200 Mo par défaut) déjà en place. Garde-fous retenus : PDF uniquement (≤ 5 Mo), quota par établissement avec alerte à 80 %, seules V1 / V2 / définitive conservées, cours et gros fichiers hébergés chez l'établissement (Drive, OneDrive, Dropbox) ou par lien de partage, archivage en fin d'année.

## 11. Dépôt des documents et des cours

Script : `supabase/documents.sql` (après `multi-etablissements.sql`, relançable). Crée l'espace privé `ue13-documents` et ses règles.

- **Stockage intégré** (par défaut) : CV, lettre de motivation et versions du rapport sont téléversés dans `<établissement>/<élève>/<catégorie>/`. PDF, JPEG ou PNG, **5 Mo maximum** (vérifié dans le navigateur et par Supabase). Ouverture par lien signé valable 5 minutes.
- **Quota par établissement** (`quota_mo`, fixé dans la console plateforme) : au-delà, la base refuse tout nouveau fichier. Jauge et alerte à 80 % dans Admin → « Documents de l'établissement ».
- **Une seule version conservée** : un nouveau CV / LM remplace l'ancien fichier (supprimé) ; un nouveau dépôt V1, V2 ou définitive remplace la version de même libellé.
- **Liens de partage** : toujours possibles (fichier > 5 Mo, documents hébergés ailleurs). Mode « Liens uniquement » réglable par l'administrateur : aucun fichier n'est alors stocké.
- **Cours & ressources** : dans chaque guide (mode édition), l'équipe ajoute des liens vers ses supports (Drive, OneDrive, Teams, Moodle…) ; les élèves les voient dans « Guides de ma promotion ». Aucun cours n'est stocké dans Supabase.
- **Droits** : équipe = fichiers de son établissement ; élève = son dossier ; tuteur = dossier de ses stagiaires ; aucun accès d'un établissement à un autre.
- **À venir** : Google Drive, OneDrive / Teams, Dropbox (affichés « Bientôt » dans les réglages).

Vocabulaire : le suivi des candidatures s'appelle « Mes candidatures » côté élève et « Suivi des candidatures » côté équipe (anciennement « CRM »).


## 12. Import École Directe (format réel) et visites de stage

### Import des listes de classe
- Le bandeau de l'export (date d'édition, année scolaire, classe, professeur principal, effectif) est reconnu : la ligne des intitulés est cherchée automatiquement dans les 40 premières lignes.
- La colonne unique « Nom » (« AIT MOHA Kawtar ») est découpée en NOM (mots en majuscules) et Prénom ; les noms composés (« DEJANS--LAMAND ») sont conservés.
- La date de naissance et le sexe ne sont pas importés (minimisation RGPD).
- L'export ne contient pas d'e-mail : trois façons de les compléter, sans jamais inviter une adresse provisoire :
  1. indiquer le domaine de messagerie de l'établissement à l'import (adresses `prenom.nom@domaine`) ;
  2. importer ensuite un fichier `Nom ; Prénom ; E-mail` : les élèves existants reçoivent leur adresse (statut « E-mail ajouté »), sans doublon ;
  3. saisir l'adresse dans Administration (bouton « E-mail », filtre « E-mail à compléter »).
- Test : `tests/e2e/import-ecoledirecte.js` avec un fichier fictif au même format (`tests/e2e/fixtures/`).

### Visites de stage (Espace équipe > Visites de stage)
- Stages concernés : DCG 1 et DCG 2 en cours ou à venir.
- Répartition par professeur (compteur, villes, maximum réglable) et **répartition automatique** : tuteur pédagogique de l'élève en priorité, puis regroupement des déplacements par ville, puis professeur le moins chargé ; aperçu avant application.
- Planification : professeur, date, heure, mode (sur place, visioconférence, téléphone) ; alerte si la date sort de la période du stage.
- **Fiche de visite** imprimable : stage, tuteur entreprise et ses coordonnées, consignes, puis **compte rendu** (personnes rencontrées, accueil, conformité des missions, posture, lien avec l'UE 13, vigilance, alerte à la coordination, suite à donner).
- **Consignes du professeur visiteur** : 9 consignes par défaut (H15), modifiables par l'équipe et enregistrées dans les paramètres de l'établissement.
- L'élève et le tuteur entreprise voient la date et le professeur de la visite, jamais le compte rendu (protégé en base : seuls les enseignants peuvent l'écrire).
- Test : `tests/e2e/visites.js`.

## 13. Signature électronique simple des conventions (H16)

- Procédé : signature électronique simple (eIDAS art. 25, Code civil art. 1367). Le signataire est identifié par son lien de connexion e-mail, lit la convention, coche son consentement et recopie son nom.
- Le texte est figé à la première signature (`contenuFige`) et scellé par une empreinte SHA-256 (`empreinteDoc`) ; chaque signature est chaînée à la précédente (`src/lib/signature.ts`).
- En mode connecté, `supabase/signature.sql` (à exécuter après multi-etablissements.sql et documents.sql) : vérifie le signataire et l'ordre, impose l'horodatage serveur, l'e-mail authentifié et l'IP, fige texte et signatures, tient le journal `ue13_signatures` (non modifiable, lisible par l'équipe seulement, conservé même si la convention est annulée).
- « Dossier de preuve (PDF) » : convention + certificat de signature, à imprimer ou enregistrer en PDF.
- Tests : `tests/e2e/signature.js` (26 contrôles, dont 3 tentatives de fraude).
- H16 : la signature simple suffit pour une convention de stage ; un prestataire qualifié (Yousign…) reste possible plus tard.

## 14. Aide contextuelle

- Bouton « Aide » en bas à droite de chaque écran (raccourci : touche « ? » ou F1, Échap pour fermer). Il s'affiche aussi au-dessus des fenêtres ouvertes.
- Contenu par écran dans `src/lib/aide.ts` : à quoi sert l'écran, pas à pas, fenêtres de l'écran, astuces, questions fréquentes, plus des questions générales. Une recherche couvre toute l'aide.
- Un point orange signale un écran dont l'aide n'a pas encore été ouverte.
- Test : `tests/e2e/aide.js` (23 contrôles).

## 15. Sélecteurs Google Drive et OneDrive (niveau 1)

- Boutons « Choisir dans Google Drive » / « Choisir dans OneDrive » dans la fenêtre de dépôt par lien, le dépôt du rapport et les ressources de cours (`src/lib/selecteurs.ts`, `SelecteursCloud` dans `src/components/Depot.tsx`). Ils n'apparaissent que si les identifiants sont renseignés.
- Identifiants publics (aucun secret) à mettre dans `.env` avant `node preview/build.mjs` : `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_GOOGLE_API_KEY`, `NEXT_PUBLIC_GOOGLE_APP_ID` (numéro du projet), `NEXT_PUBLIC_ONEDRIVE_CLIENT_ID`.
- Google : portée `drive.file` (accès aux seuls fichiers choisis). OneDrive : sélecteur v7.2, action « share » (crée un lien de partage) ; adresse de retour `https://<site>/?onedrive=1` (le site ne démarre pas l'application sur cette adresse).
- Test : `tests/e2e/selecteurs.js` (scripts Google et Microsoft simulés).

## Plan balisé du rapport de stage (H18)

- **Étudiant** (`/etudiant/rapport`, « Mon rapport de stage ») : plan du rapport partie par partie (liminaires, introduction, Parties 1 à 3, conclusion, bibliographie, annexes) avec, pour chacune, objectif, attendus du jury, sous-parties balisées (consigne, exemple réussi, formulation à éviter), erreurs fréquentes, auto-vérification avant dépôt, état d'avancement et notes personnelles. Les parties de l'année sont mises en avant ; rappel de la fiche d'observation en Partie 2 et de la problématique en Partie 3 ; retour de l'équipe affiché en tête de partie. « Trame balisée (.doc) » génère un document Word avec titres, consignes et points de vérification.
- **Équipe** (`/equipe/rapport`, « Plan du rapport ») : suivi de l'avancement par promotion (état, points vérifiés, pages déposées hors limites en rouge, notes de l'étudiant), éditeur du plan (titres, pages, années, consignes, exemples, erreurs, points de vérification, ajout/ordre/suppression des parties et sous-parties), aperçu étudiant, retour au plan par défaut.
- **Données** : le plan de l'établissement est enregistré dans `parametres.trameRapport` (ligne `config/general`, absent = plan par défaut) ; le suivi de l'étudiant dans `etudiant.suiviRapport` (champ JSON de sa fiche, modifiable par lui). Aucune modification SQL.
- Test : `tests/e2e/rapport.js` (mode démonstration, port 3013).

## Alternants (H19, H20)

- **Profil de l'élève, exclusif** : « Parcours scolaire (stages) » ou « Alternant » (apprentissage ou contrat de professionnalisation), choisi sur la fiche élève (dossier pluriannuel), à l'ajout d'un élève ou à l'import (colonne « Alternance » : « Apprentissage », « Contrat pro »… ; à défaut, classe libellée « alternance » ou « apprentis »). Un élève ne peut pas être les deux : le changement de profil est refusé tant qu'il reste des périodes de l'autre profil (l'équipe peut les supprimer après confirmation). Le formulaire de période en entreprise découle du profil (stage avec convention, ou contrat). Champ `Etudiant.alternance` ; pour les fiches plus anciennes, le profil est déduit d'un contrat existant. Badge « Apprenti » / « Contrat pro » à côté du nom.
- **Contrat au lieu de la convention** : même validation manuelle que les conventions papier (case « Contrat signé », date, copie numérisée facultative, historique). Pas de circuit de signature électronique pour un contrat.
- **Calendrier et alertes** : semaines en entreprise estimées d'après le rythme ; alertes « contrat non validé » et « entretien de suivi en retard » ; les contrats ne passent pas par la page Visites de stage.
- **Maître d'apprentissage** : le tuteur entreprise du contrat ; dans son espace, il voit le contrat, les entretiens, l'évaluation et l'attestation de fin de contrat.
- **Entretiens de suivi** (`/equipe/alternance`, « Alternants ») : démarrage, points d'étape, bilan de fin d'année, avec missions, progression, matière pour le rapport, alerte et suite à donner. L'élève et le maître d'apprentissage les consultent.
- **Rapport** : mêmes parties et mêmes limites de pages ; chaque partie peut porter des « consignes pour les alternants » (`PartieTrame.alternance`), modifiables par l'équipe, affichées seulement aux alternants.
- **Données** : champs `contrat` et `entretiens` de la fiche stage, `parametres.alternance` ; aucun script SQL (données en JSON).
- Test : `tests/e2e/alternance.js` (mode démonstration, port 3013).

## Paramétrage des règles du diplôme (lot 1)
- **Trois niveaux** : valeurs inscrites dans le code (`REGLES_TEXTE`, `src/lib/rules.ts`) → référentiel de la plateforme (table `ue13_referentiel`, console plateforme) → dérogations de l'établissement (`parametres.derogations`, page **Administration › Réglages de l'établissement**). Les montants légaux (gratification) ne sont pas dérogeables.
- Chaque écart garde sa valeur, son motif, sa date et son auteur ; il est recopié dans `ue13_etablissements.derogations` pour la console plateforme.
- `REGLES` contient les valeurs en vigueur pour l'établissement courant : le store le recalcule à chaque changement d'état (`synchroniserRegles`).
- **Base** : exécuter `neon/30-parametrage.sql` une fois (relançable) sur la base existante, AVANT la mise en ligne. Sans ce script, l'application garde les valeurs du code.
- Test : `tests/e2e/parametrage.js` (22 contrôles, base vierge, mode connecté).

## Listes de référence propres à l'établissement (lot 2)
- Onglet **Listes de référence** des Réglages : lieux de stage recevables (type, recevabilité, aide), mentions de l'attestation, titres et consignes des 5 rubriques de la fiche d'observation, grille de soutenance (critères, blocs, points ; total recalculé), objets des entretiens d'alternance.
- Données : `parametres.listes` (ligne `config/general`), chaque liste avec date et auteur ; absente = liste de référence. Les tableaux exportés (`TYPES_ORGANISME`, `MENTIONS_ATTESTATION`, `RUBRIQUES_FICHE`, `CRITERES_SOUTENANCE`, `OBJETS_ENTRETIEN`, `NOTE_MAX_SOUTENANCE`) sont recalculés par `synchroniserRegles`. Les listes adaptées apparaissent dans la console plateforme. Aucun script SQL de plus.
- Test : `tests/e2e/listes.js` (21 contrôles, site statique de démonstration).

## Identité de l'établissement et modules (lot 3)
- Onglet **Établissement** des Réglages : nom, code UAI, adresse, téléphone, e-mail, signataire des conventions et sa fonction, logo (réduit à 320 px dans le navigateur, enregistré en PNG dans `parametres.etablissement.logo`). Le nom et le logo s'affichent dans le menu ; le texte des nouvelles conventions et le dossier de preuve les reprennent (les conventions signées gardent leur texte figé). En ligne, le nom met aussi à jour la fiche `ue13_etablissements` (console plateforme).
- **Modules activables** (`parametres.modules`) : Cours UE 13, Suivi des alternants, Visites de stage, Soutenances blanches, Statistiques. Un module désactivé disparaît des menus (équipe et étudiants) ; l'accès direct affiche « Module désactivé » ; les données sont conservées. Alternance désactivée : plus d'alerte d'entretien en retard.
- Test : `tests/e2e/etablissement.js` (16 contrôles, site statique de démonstration).

## Textes de l'établissement (lot 4)
- Onglet **Textes** des Réglages (`parametres.textes`) ; un texte vide ou identique au texte par défaut n'est pas stocké.
- **E-mail d'invitation** (objet et corps) : modèle utilisé par « Envoyer les invitations » (Utilisateurs & accès, Import). Variables : `{site}`, `{etablissement}`. La console plateforme garde le modèle par défaut. L'e-mail de connexion (lien + code) reste envoyé par SupStage.
- **Dispositions de la convention** : ajoutées en « Article 8 ter — Dispositions propres à l'établissement » des nouvelles conventions (une ligne par paragraphe). Les conventions signées gardent leur texte figé.
- **Messages d'accueil** : encadré « Message de <établissement> » en tête de l'espace étudiant et de l'espace tuteur ; vide = rien d'affiché.
- Test : `tests/e2e/textes.js` (18 contrôles, site statique de démonstration).
