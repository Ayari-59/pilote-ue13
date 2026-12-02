import type { Metadata } from "next";
import Link from "next/link";
import { PagePublique, Section, EDITEUR } from "@/components/PagePublique";

export const metadata: Metadata = {
  title: "Mentions légales — SupStage",
  description: "Éditeur, hébergeur et conditions d'utilisation du site supstage.fr.",
};

export default function MentionsLegales() {
  return (
    <PagePublique titre="Mentions légales" intro={<p>Informations prévues par l&apos;article 6 de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l&apos;économie numérique (LCEN).</p>}>
      <Section titre="Éditeur du site">
        <ul className="space-y-1">
          <li><strong>Nom :</strong> {EDITEUR.nom}</li>
          <li><strong>Statut :</strong> {EDITEUR.statut}</li>
          <li><strong>Adresse :</strong> {EDITEUR.adresse}</li>
          <li><strong>SIRET :</strong> {EDITEUR.siret}</li>
          <li><strong>Directeur de la publication :</strong> {EDITEUR.directeurPublication}</li>
          <li><strong>Contact :</strong> <a href={`mailto:${EDITEUR.contact}`} className="font-medium text-jalon-500 underline underline-offset-2">{EDITEUR.contact}</a></li>
        </ul>
      </Section>

      <Section titre="Hébergement">
        <p><strong>Vercel Inc.</strong>, 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis — <a href="https://vercel.com" className="font-medium text-jalon-500 underline underline-offset-2">vercel.com</a>. L&apos;application s&apos;exécute dans la région de Francfort (Union européenne).</p>
        <p><strong>Base de données :</strong> Neon, hébergée à Francfort (Union européenne). <strong>Nom de domaine :</strong> OVH SAS, 2 rue Kellermann, 59100 Roubaix, France.</p>
      </Section>

      <Section titre="Objet du site">
        <p>SupStage est un outil de suivi des stages de l&apos;UE 13 du DCG mis à la disposition des établissements de formation, de leurs étudiants et des tuteurs d&apos;entreprise. L&apos;accès aux espaces de suivi est réservé aux personnes dont l&apos;adresse e-mail a été enregistrée par un établissement.</p>
      </Section>

      <Section titre="Données personnelles">
        <p>Le traitement des données personnelles est décrit dans la <Link href="/confidentialite" className="font-medium text-jalon-500 underline underline-offset-2">politique de confidentialité</Link>.</p>
      </Section>

      <Section titre="Propriété intellectuelle">
        <p>Le nom SupStage, le logo, la charte graphique et le code de l&apos;application sont protégés. Toute reproduction sans autorisation est interdite. Les documents déposés par les utilisateurs restent la propriété de leurs auteurs. Les textes officiels du référentiel DCG cités dans l&apos;application appartiennent à leurs auteurs publics.</p>
      </Section>

      <Section titre="Responsabilité">
        <p>SupStage s&apos;efforce d&apos;assurer l&apos;exactitude des informations et la disponibilité du service, sans pouvoir les garantir en toutes circonstances. Les règles d&apos;organisation des stages restent fixées par les textes officiels et par chaque établissement.</p>
      </Section>
    </PagePublique>
  );
}
