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

Règles : pas de dégradés décoratifs, pas de pastel dominant ; la couleur porte un **sens** (état), jamais la décoration seule.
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
