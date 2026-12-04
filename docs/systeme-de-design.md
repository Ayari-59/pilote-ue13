# Système de design SupStage (identité « Jalon »)

Référence pour toute nouvelle page. Objectif : une interface sobre, lisible et crédible, où chaque écran répond à trois questions :
**où suis-je ?** (fil d'Ariane, surtitre, titre), **que dois-je faire ?** (actions prioritaires, badges d'état),
**quelle est la prochaine étape ?** (bouton principal, « prochain signataire », frise d'étapes).

## 1. Couleurs

| Rôle | Jeton Tailwind | Valeur | Usage |
|---|---|---|---|
| Bleu nuit | `nuit-900` / `nuit-950` | #0f2240 / #0a1830 | Barre latérale, titres forts |
| Bleu soutenu (principal) | `indigo-600` (remappé) | #1D4F91 | Boutons principaux, liens, élément actif |
| Vert d'eau (marque) | `jalon-500` | #13A38F | Surtitres, repères « jalon », indicateur actif |
| Fond | `--fond` | #F4F4F0 | Fond de page, gris chaud |
| Surfaces | `white` + `border-slate-200/90` | — | Cartes, tableaux, fenêtres |
| Succès | `emerald-*` | — | Validé, signé, conforme |
| Vigilance | `amber-*` | — | À surveiller, à revoir, en attente |
| Bloquant / erreur | `rose-*` | — | Alerte bloquante, refus, suppression |

Règles : la couleur porte toujours un **sens** : un **état** (badges, points) ou un **repère** (module, espace), jamais la décoration seule.

### 1 bis. Couleurs de repère (02/12/2026, `src/lib/couleurs.ts`)

| Module (groupe du menu) | Teinte | Exemples |
|---|---|---|
| Pilotage | bleu `indigo` | Tableau de bord, Statistiques |
| Étudiants | `violet` | Étudiants, parcours, alternants |
| Entreprises | ambre `amber` | Entreprises, tuteurs |
| Conventions | vert d'eau `jalon` | Conventions, signatures |
| Suivi des stages | ciel `sky` | Visites, tutorats, échéances |
| Rapports & soutenances | `orange` | Rapport, soutenances, évaluations |
| Ressources | prune `pink-700` | Cours, guides |

- **Menu** : chaque icône prend la teinte de son module (version claire `-300` sur marine).
- **En-tête de page** : pastille pleine et surtitre à la teinte du module de la page.
- **Cartes** : pastille pleine selon l'objet de l'icône (`teinteIcone` : une convention est toujours vert d'eau), sinon le module de la page ; prop `teinte` pour forcer.
- **Indicateurs** (`StatCard`) : carte teintée + pastille pleine. `tone` = teinte de la carte, `etat` = couleur du point d'état quand elle diffère (ex. carte Conventions vert d'eau, point ambre « en attente »).
- **Bandeau d'accueil** : couleur de l'espace (équipe bleu, étudiant vert d'eau, tuteur violet `iris`), dégradé vers le marine.
- Les couleurs d'état (vert, ambre, rose) restent réservées aux badges, points d'état et alertes. Contrôle `tests/e2e/accessibilite.js` obligatoire après tout changement de teinte.
Chaque badge d'état associe couleur **et** libellé (accessibilité).

## 2. Typographie et espacements

- Titres : Manrope (`font-display`), `text-titre-page` pour le titre de page ; surtitre `text-surtitre` en capitales vert d'eau.
- Texte : Inter, `text-sm` par défaut, chiffres en `tabular` (alignés).
- Grille d'espacement Tailwind (multiples de 4 px) : `gap-3` entre indicateurs, `gap-6` entre blocs, `p-5` dans les cartes.
- Ombres : `shadow-carte` (cartes), `shadow-flottant` (fenêtres, menus), `shadow-bouton`.

## 3. Composants (src/components/ui.tsx)

| Composant | Rôle |
|---|---|
| `PageHeader` | En-tête de page : icône, surtitre (`eyebrow`), titre, sous-titre (3 lignes max. sur mobile), actions |
| `Card` | Bloc de contenu avec titre, icône, sous-titre et actions |
| `StatCard` | Indicateur chiffré avec icône et tonalité d'état |
| `Button` | Variantes `primary`, `secondary`, `ghost`, `danger`, `success`, `warning`, `valider`, `revoir` ; tailles `sm`, `md` (plus hautes sur mobile pour le pouce) |
| `Badge`, `StatutBadge` | États sobres (couleur + libellé) |
| `FilterChips`, `SearchInput`, `Tabs` | Filtrage et navigation interne |
| `Modal` | Fenêtre (plein écran en bas sur mobile) |
| `EmptyState`, `Callout` | État vide, information, avertissement |
| `ProgressBar` | Avancement chiffré |
| `toast` / `Toaster` | Confirmation de succès ou d'erreur (au-dessus de la navigation mobile) |

## 4. Composants de données (src/components/donnees.tsx, nouveaux)

| Composant | Rôle |
|---|---|
| `TableDonnees` | Tableau réutilisable : recherche, filtres, tri par colonne, pagination (25 lignes), état vide ; **affiché en cartes sur mobile** (un seul rendu, choisi par `useEcranEtroit`) |
| `Indicateur` | `StatCard` cliquable menant au module concerné |
| `FriseEtapes` | Progression d'un processus (ex. signatures de convention), compacte ou détaillée |
| `EnTeteFiche`, `SectionFiche`, `Info` | Structure homogène des fiches : en-tête, informations principales, sections |
| `Historique` | Chronologie construite à partir des dates existantes (aucune donnée nouvelle) |
| `Squelette`, `PageSquelette` | État de chargement |

## 4 bis. Graphiques (src/components/graphiques.tsx) et bandeau

Graphiques en SVG pur, sans dépendance, alimentés uniquement par des données saisies dans SupStage ; chaque valeur reste écrite à côté (lisible sans couleur).

| Composant | Usage |
|---|---|
| `Anneau` | Répartition d'un total (ex. conventions signées / en signature / non créées), total au centre |
| `BarresH` | Classement (secteurs, entreprises) ou étapes successives (rapport) |
| `Colonnes` | Répartition par tranches (notes de soutenance) |
| `JaugeCercle`, `BarreEmpilee` | Pourcentage compact, répartition sur une ligne |
| `Bandeau` (donnees.tsx) | En-tête marine des pages d'accueil (tableau de bord, étudiant, tuteur) : titre, situation, actions, chiffres clés |

Palette `COULEURS` : bleu #1D4F91, vert d'eau #13A38F, ciel #5B9BD5, ambre #F2A93B, corail #E8604C, violet #7B6CD9. Vert = fait, ambre = en cours, corail = à traiter.

## 5. États explicites

| État | Traitement |
|---|---|
| Chargement | `PageSquelette` à l'ouverture de l'espace |
| Vide | `EmptyState` avec phrase d'action (« Aucune action en attente ») |
| Succès / erreur | `toast` vert ou rouge |
| En attente | Badge ambre + « prochain signataire » / « à relire » |
| Terminé | Badge vert « Validé », « Signée », « Conforme » |
| Bloquant | Badge et icône rose, remonté en tête des actions prioritaires |

## 6. Navigation

- Ordinateur : barre latérale groupée par fonctions (Pilotage, Étudiants, Entreprises, Conventions, Suivi des stages,
  Rapports & soutenances, Ressources, Paramètres), selon le profil.
- Mobile : barre d'accès rapide en bas (4 raccourcis + « Menu »), bouton d'aide décalé au-dessus.
- Toutes les routes existantes sont conservées ; nouvelles routes : `/equipe/etudiants`, `/equipe/entreprises`, `/equipe/evaluations`.

## 7. Règles pour une nouvelle page

1. `PageHeader` avec surtitre (module) et une action principale au plus en bouton plein.
2. Indicateurs en tête si la page pilote un volume (`Indicateur`/`StatCard`).
3. Listes via `TableDonnees` (jamais de tableau qui déborde sur mobile).
4. Chaque élément en attente indique **qui** doit agir et **quoi** faire ensuite.
5. Une entrée dans `src/lib/aide.ts` (aide contextuelle) pour toute nouvelle route.

## 7 bis. Pages d'accueil (règles issues de l'audit du 01/12/2026)

- **L'action avant l'analyse** : bandeau, 4 indicateurs au plus, puis une seule liste « À traiter » ; les graphiques viennent ensuite (ou dans Statistiques).
- **Une information, un seul endroit** : pas de doublon d'alertes, de raccourcis répétant le menu ou de résumé recopiant un bloc voisin.
- **Tuteur et étudiant** : un bloc « Ce que vous avez à faire » en tête, avec un bouton par tâche qui mène à la bonne section.
- **État ≠ action** : le badge dit l'état ; les boutons proposent seulement les actions possibles dans cet état (« Valider », « Demander une correction », « Annuler la validation »). Un bouton indisponible est gris neutre et sa raison est écrite à côté.
- **Couleurs des graphiques** : une seule couleur pour un classement ; couleurs d'état (vert, ambre, corail) uniquement pour des états, avec légende.

## 8. Accessibilité (règles issues de l'audit du 01/12/2026)

- **Contrastes** : texte secondaire en `slate-500` (remappé en #5B6779, 4,5:1 sur blanc et sur le fond #F4F4F0) ; jamais de `text-slate-400` sur fond clair (réservé aux fonds marine) ; ambre en `amber-700` pour un texte ; surtitres verts en `jalon-700` sur fond clair, `jalon-300` sur marine. Pas d'`opacity-*` pour « griser » un texte.
- **Tailles** : texte courant 12 px minimum (`text-xs`) ; 11 px toléré seulement pour les capitales espacées (surtitres, rubriques) et les pastilles de compteur.
- **Cibles** : boutons et liens d'action d'au moins 32 px de haut (40 px pour une échelle de notes) ; cases à cocher 20 px.
- **Formulaires** : chaque champ a un libellé (`Field`) ou un `aria-label` explicite ; une colonne d'actions a un en-tête masqué « Actions ».
- **Navigation** : lien « Aller au contenu » au premier Tab ; titre d'onglet « Page · SupStage » ; aide ouverte depuis le bouton « Aide » de la barre du haut (ou touche ?), jamais un bouton flottant au-dessus du contenu.
- **Zones défilantes** : `tabIndex={0}` et un `aria-label` pour qu'elles soient lisibles au clavier.

## Direction « Aurore » (04/12/2026)

- `src/components/Aurore.tsx` : `FondAurore` (trois halos flous qui dérivent lentement, teintes par espace ; `interne` garde les halos dans le cadre) et `TraceParcours` (le parcours en 3 jalons, tracé qui se dessine).
- Page de connexion : plein écran marine animé, accroche à gauche, carte de connexion blanche à droite, notifications décoratives qui flottent (`aria-hidden`, masquées sous 1280 px).
- `Bandeau` : fond Aurore dans les 3 espaces ; prop `frise` (jalons de la promotion, jauges qui se remplissent), utilisée par le tableau de bord équipe, masquée sur téléphone pour garder l'accueil court.
- Classes `aurore-*` dans `globals.css`. Règle : toute animation est coupée par `prefers-reduced-motion`, et rien de décoratif ne porte d'information.

## Direction « Tableau vivant » (04/12/2026)

- `src/lib/activite.ts` : dates réellement saisies (candidatures, conventions signées, versions de rapport, visites effectuées) → comptes par semaine et cumul depuis la rentrée. Rien n'est estimé ni projeté.
- `src/components/Vivant.tsx` : `CarteTendance` (total, « +N en 7 jours », mini-courbe sur 10 semaines), `CourbeCumul`, `Entonnoir` (barres qui se remplissent), `AnneauProgression`, `FriseParcours` (fait / en cours / à venir).
- Tableau de bord équipe : section « Activité de la promotion » après « À traiter » (règle 7 bis), masquée sur téléphone (lien vers Statistiques). Espace étudiant : carte « Mon parcours » (anneau des semaines + frise des 5 étapes de la promotion) à la place de « Progression réglementaire ».
- Classes `vivant-*` dans `globals.css` (tracés avec `pathLength = 1`), coupées par `prefers-reduced-motion` ; chaque graphique a un texte équivalent.
