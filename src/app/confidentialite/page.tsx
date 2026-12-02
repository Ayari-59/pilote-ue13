import type { Metadata } from "next";
import Link from "next/link";
import { PagePublique, Section, EDITEUR } from "@/components/PagePublique";

export const metadata: Metadata = {
  title: "Politique de confidentialité — SupStage",
  description: "Comment SupStage traite les données personnelles des étudiants, tuteurs et équipes pédagogiques, y compris les données issues de Google Drive.",
};

const A = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} className="font-medium text-jalon-500 underline underline-offset-2" target="_blank" rel="noopener noreferrer">{children}</a>
);

export default function Confidentialite() {
  return (
    <PagePublique
      titre="Politique de confidentialité"
      intro={<p>SupStage est une application web de suivi des stages de l&apos;UE 13 du DCG (Communication professionnelle). Elle est utilisée par les équipes pédagogiques des établissements, leurs étudiants et les tuteurs d&apos;entreprise. Cette page explique quelles données sont traitées, pourquoi, où elles sont hébergées et quels sont vos droits, conformément au Règlement général sur la protection des données (RGPD) et à la loi Informatique et Libertés.</p>}
    >
      <Section titre="1. Qui est responsable de vos données ?">
        <p><strong>L&apos;établissement de formation</strong> qui utilise SupStage (lycée, école, centre de formation) est <strong>responsable du traitement</strong> des données de ses étudiants, de ses enseignants et des tuteurs d&apos;entreprise : c&apos;est lui qui décide d&apos;ouvrir les comptes et de suivre les stages dans l&apos;application.</p>
        <p><strong>SupStage</strong> agit comme <strong>sous-traitant</strong> au sens de l&apos;article 28 du RGPD : il héberge et traite ces données pour le compte de l&apos;établissement, uniquement selon ses instructions. SupStage est en revanche responsable des traitements propres au fonctionnement du site (sécurité, connexion, envoi des e-mails de connexion).</p>
        <p>Éditeur : {EDITEUR.nom}, {EDITEUR.adresse}. Contact : <a href={`mailto:${EDITEUR.contact}`} className="font-medium text-jalon-500 underline underline-offset-2">{EDITEUR.contact}</a>. Voir aussi les <Link href="/mentions-legales" className="font-medium text-jalon-500 underline underline-offset-2">mentions légales</Link>.</p>
      </Section>

      <Section titre="2. Quelles données sont traitées ?">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Étudiants</strong> : nom, prénom, adresse e-mail, promotion et année du DCG, statut (stagiaire ou alternant), informations sur les stages (entreprise, dates, missions, tuteur), documents déposés (CV, lettres, conventions, attestations, rapport), échéances, appréciations et éléments de suivi saisis par l&apos;équipe pédagogique, informations de soutenance.</li>
          <li><strong>Tuteurs d&apos;entreprise</strong> : nom, prénom, fonction, entreprise, adresse e-mail et, le cas échéant, téléphone ; appréciations et attestations qu&apos;ils renseignent.</li>
          <li><strong>Équipe pédagogique</strong> : nom, prénom, adresse e-mail, rôle dans l&apos;établissement, visites et tutorats attribués.</li>
          <li><strong>Signatures électroniques</strong> des conventions : nom et qualité du signataire, adresse e-mail authentifiée, date et heure, adresse IP, conservés dans un journal non modifiable servant de preuve.</li>
          <li><strong>Données techniques</strong> : session de connexion, adresse IP et navigateur au moment de la connexion, codes de connexion à usage unique.</li>
        </ul>
        <p>SupStage ne collecte aucune donnée sensible au sens de l&apos;article 9 du RGPD et demande aux utilisateurs de ne pas en saisir dans les champs libres.</p>
      </Section>

      <Section titre="3. Pourquoi ces données sont-elles traitées ?">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Organiser et suivre les stages</strong> de l&apos;UE 13 : recherche de stage, conventions, visites, attestations, rapport et préparation de la soutenance. Base légale : mission d&apos;intérêt public d&apos;enseignement de l&apos;établissement (art. 6.1.e RGPD) ou, pour les établissements privés, exécution du contrat de formation (art. 6.1.b).</li>
          <li><strong>Signer électroniquement les conventions</strong> et en conserver la preuve. Base légale : obligation de l&apos;établissement d&apos;établir une convention de stage et intérêt légitime à en prouver la signature (art. 6.1.c et 6.1.f).</li>
          <li><strong>Vous connecter et sécuriser le service</strong> (lien et code envoyés par e-mail, prévention des abus). Base légale : intérêt légitime (art. 6.1.f).</li>
        </ul>
        <p>Les données ne sont <strong>jamais vendues</strong>, ni utilisées à des fins publicitaires, ni pour du profilage, ni pour entraîner des modèles d&apos;intelligence artificielle.</p>
      </Section>

      <Section titre="4. Données issues de Google Drive et de Microsoft OneDrive">
        <p>Si votre établissement l&apos;active, vous pouvez joindre un document stocké dans votre Google Drive ou votre OneDrive au lieu de le téléverser. Dans ce cas :</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>SupStage demande uniquement l&apos;autorisation Google <code className="rounded bg-slate-100 px-1 text-[13px]">drive.file</code>, qui limite l&apos;accès <strong>aux seuls fichiers que vous choisissez vous-même</strong> dans la fenêtre de sélection Google. SupStage ne voit pas le reste de votre Drive et ne peut pas le parcourir.</li>
          <li>Du fichier choisi, SupStage enregistre <strong>uniquement son nom et son lien de partage</strong>, pour que votre enseignant ou votre tuteur puisse l&apos;ouvrir. Le contenu du fichier n&apos;est ni lu, ni copié, ni modifié par SupStage.</li>
          <li>Le jeton d&apos;accès délivré par Google reste dans la mémoire de votre navigateur pendant la sélection (une heure au plus) ; il n&apos;est <strong>ni transmis à nos serveurs, ni conservé</strong>.</li>
          <li>Ces données ne sont partagées avec aucun tiers, sauf les personnes de votre établissement qui suivent votre stage, et ne sont pas utilisées pour de la publicité ou pour entraîner des modèles d&apos;intelligence artificielle.</li>
          <li>Vous pouvez retirer l&apos;autorisation à tout moment sur <A href="https://myaccount.google.com/permissions">myaccount.google.com/permissions</A> (Google) ou <A href="https://account.live.com/consent/Manage">account.live.com/consent/Manage</A> (Microsoft). Les liens déjà déposés restent visibles dans SupStage jusqu&apos;à leur suppression ; l&apos;accès réel au document dépend des droits de partage que vous avez définis dans votre Drive.</li>
        </ul>
        <p className="rounded-xl border border-jalon-500/30 bg-jalon-500/5 p-4">L&apos;utilisation et le transfert à toute autre application, par SupStage, des informations reçues des API Google respectent les <A href="https://developers.google.com/terms/api-services-user-data-policy">règles relatives aux données utilisateur des services API Google</A> (Google API Services User Data Policy), y compris les exigences d&apos;utilisation limitée (Limited Use).</p>
      </Section>

      <Section titre="5. Où sont hébergées les données et qui y a accès ?">
        <p>Au sein de l&apos;établissement, chaque personne ne voit que ce qui la concerne : un étudiant voit son propre dossier, un tuteur celui de ses stagiaires, l&apos;équipe pédagogique les étudiants de son établissement. Les établissements sont strictement cloisonnés entre eux.</p>
        <p>SupStage fait appel aux prestataires techniques suivants (sous-traitants ultérieurs) :</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead><tr className="border-b border-slate-200 text-slate-500"><th className="py-2 pr-3 font-semibold">Prestataire</th><th className="py-2 pr-3 font-semibold">Rôle</th><th className="py-2 font-semibold">Localisation des données</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              <tr><td className="py-2 pr-3">Vercel Inc.</td><td className="py-2 pr-3">Hébergement de l&apos;application et des documents déposés</td><td className="py-2">Application exécutée à Francfort (Union européenne) ; documents conservés dans le stockage privé Vercel Blob</td></tr>
              <tr><td className="py-2 pr-3">Neon (base PostgreSQL)</td><td className="py-2 pr-3">Base de données</td><td className="py-2">Francfort (Union européenne)</td></tr>
              <tr><td className="py-2 pr-3">Brevo (Sendinblue SAS)</td><td className="py-2 pr-3">Envoi des e-mails de connexion et de notification</td><td className="py-2">Union européenne (France)</td></tr>
              <tr><td className="py-2 pr-3">Google Fonts</td><td className="py-2 pr-3">Affichage des polices de caractères</td><td className="py-2">Google (reçoit l&apos;adresse IP du navigateur)</td></tr>
            </tbody>
          </table>
        </div>
        <p>Vercel et Neon sont des sociétés américaines : lorsqu&apos;un accès depuis les États-Unis est possible (support, maintenance), il est encadré par les clauses contractuelles types de la Commission européenne et, le cas échéant, par le cadre de protection des données UE–États-Unis (Data Privacy Framework).</p>
      </Section>

      <Section titre="6. Combien de temps les données sont-elles conservées ?">
        <ul className="list-disc space-y-2 pl-5">
          <li>Codes de connexion : 15 minutes. Session de connexion : 30 jours au plus sans activité.</li>
          <li>Dossiers de stage et documents : pendant la scolarité de l&apos;étudiant en DCG, puis pendant la durée fixée par l&apos;établissement ; à défaut, ils sont supprimés au plus tard un an après la fin du cursus.</li>
          <li>Journal de preuve des signatures : pendant la durée de conservation de la convention fixée par l&apos;établissement.</li>
          <li>Comptes : supprimés ou désactivés à la demande de l&apos;établissement, ou à la fin du contrat entre l&apos;établissement et SupStage.</li>
        </ul>
      </Section>

      <Section titre="7. Cookies et stockage local">
        <p>SupStage n&apos;utilise <strong>aucun cookie publicitaire ni outil de mesure d&apos;audience</strong>. Seul un cookie strictement nécessaire maintient votre session de connexion ; il est exempté de consentement. Le mode démonstration enregistre des données fictives dans le stockage local de votre navigateur, sans les envoyer à nos serveurs.</p>
      </Section>

      <Section titre="8. Sécurité">
        <p>Les échanges sont chiffrés (HTTPS). La connexion se fait sans mot de passe, par un lien ou un code à usage unique envoyé à l&apos;adresse enregistrée par l&apos;établissement. Les droits d&apos;accès sont contrôlés côté serveur, dans la base de données elle-même, pour chaque rôle et chaque établissement. Les documents déposés sont stockés de manière privée et ne sont accessibles qu&apos;aux personnes autorisées.</p>
      </Section>

      <Section titre="9. Vos droits">
        <p>Vous disposez d&apos;un droit d&apos;accès, de rectification, d&apos;effacement, de limitation et d&apos;opposition, ainsi que du droit à la portabilité de vos données lorsqu&apos;il s&apos;applique. Adressez votre demande en priorité à votre établissement, responsable du traitement ; vous pouvez aussi écrire à <a href={`mailto:${EDITEUR.contact}`} className="font-medium text-jalon-500 underline underline-offset-2">{EDITEUR.contact}</a>, qui la transmettra à l&apos;établissement et vous répondra dans un délai d&apos;un mois.</p>
        <p>Si vous estimez que vos droits ne sont pas respectés, vous pouvez introduire une réclamation auprès de la CNIL (<A href="https://www.cnil.fr/fr/plaintes">www.cnil.fr</A>).</p>
      </Section>

      <Section titre="10. Modifications">
        <p>Cette politique peut évoluer, notamment lors de l&apos;ajout de nouvelles fonctionnalités. La date de dernière mise à jour figure en haut de la page ; en cas de changement important, les utilisateurs en sont informés dans l&apos;application.</p>
      </Section>
    </PagePublique>
  );
}
