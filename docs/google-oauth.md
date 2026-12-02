# Écran de consentement Google (Google Auth Platform)

Valeurs à saisir dans Google Cloud Console › projet « SupStage » › Google Auth Platform.

## Branding
| Champ | Valeur |
|---|---|
| Nom de l'application | SupStage |
| E-mail d'assistance utilisateur | contact@supstage.fr (ou l'adresse Gmail du compte propriétaire) |
| Logo | facultatif ; un logo déclenche une vérification de la marque (public/marque/) |
| Page d'accueil de l'application | https://supstage.fr |
| Règles de confidentialité | https://supstage.fr/confidentialite |
| Conditions d'utilisation | https://supstage.fr/mentions-legales (facultatif) |
| Domaines autorisés | supstage.fr |
| Coordonnées du développeur | adresse e-mail de l'éditeur |

## Accès aux données
Seul champ d'application : `https://www.googleapis.com/auth/drive.file` (non sensible).

## Préalables
- Le domaine supstage.fr doit être validé dans Google Search Console avec le même compte Google (enregistrement TXT chez OVH).
- Les pages /confidentialite et /mentions-legales sont publiques (hors coquille de l'application, rendues côté serveur).
- Compléter `EDITEUR` dans `src/components/PagePublique.tsx` avant la publication.
