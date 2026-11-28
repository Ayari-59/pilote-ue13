# Charte SupStage, piste « Jalon »

Le S est un parcours à trois jalons : candidature, stage, soutenance. Il reste générique « suivi de stage »,
quel que soit le diplôme.

## Fichiers
| Fichier | Usage |
|---|---|
| `supstage-pictogramme.svg` | Pictogramme seul (fond marine) |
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
| Vert d'eau | `#13A38F` | `jalon-500` | Accent de marque (jalons, « Stage ») ; `jalon-300` `#3FD1BB` sur fond foncé |
| Bleu pâle | `#E8EEF7` | `indigo-50`/`100` | Fonds de pastilles et de survol |
| Fond | `#F6F8FB` | — | Fond de page |

Les couleurs d'état (vert validé, ambre à surveiller, rouge bloquant) restent séparées de la marque.

## Typographie
- Titres : **Manrope** 700–800 (Google Fonts).
- Texte : **Inter** 400–600.
- E-mails : Arial (polices web non fiables dans les messageries).
