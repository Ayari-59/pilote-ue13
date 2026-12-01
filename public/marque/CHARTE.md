# Charte SupStage

Logo « S validé » (choisi le 01/12/2026) : un S très gras sur fond bleu institutionnel, accompagné d'une pastille
vert d'eau cochée : le stage suivi… et validé. Lisible jusqu'en 16 px (onglet du navigateur). Il reste générique
« suivi de stage », quel que soit le diplôme. Le pictogramme est identique sur fond clair et sur fond foncé.

## Fichiers
| Fichier | Usage |
|---|---|
| `supstage-pictogramme.svg` | Pictogramme seul (fond bleu #1D4F91) |
| `supstage-logo-clair.svg` / `.png` | Logo complet sur fond clair (documents, présentations) |
| `supstage-logo-fonce.svg` | Logo complet sur fond foncé |
| `supstage-email.png` | Logo des e-mails de connexion (le SVG n'est pas affiché par Gmail et Outlook) |
| `supstage-pictogramme-512.png` | Avatar, réseaux, stores |
| `src/app/icon.svg`, `src/app/apple-icon.png` | Favicon et icône iPhone/iPad (servis automatiquement par Next.js) |

Dans l'interface, utiliser les composants `Pictogramme` et `NomMarque` (`src/components/Logo.tsx`).

## Couleurs
| Nom | Hex | Tailwind | Rôle |
|---|---|---|---|
| Marine | `#0F2240` | `nuit-900` | Barre latérale, panneau de connexion, texte de marque |
| Bleu institutionnel | `#1D4F91` | `indigo-600` | Boutons, liens, éléments actifs |
| Vert d'eau | `#13A38F` | `jalon-500` | Accent de marque (« Stage ») ; `jalon-300` `#3FD1BB` pour la pastille cochée et sur fond foncé |
| Bleu pâle | `#E8EEF7` | `indigo-50`/`100` | Fonds de pastilles et de survol |
| Fond | `#F4F4F0` | — | Fond de page (gris chaud) |

Les couleurs d'état (vert validé, ambre à surveiller, rouge bloquant) restent séparées de la marque.

## Typographie
- Titres : **Manrope** 700–800 (Google Fonts).
- Texte : **Inter** 400–600.
- E-mails : Arial (polices web non fiables dans les messageries).
