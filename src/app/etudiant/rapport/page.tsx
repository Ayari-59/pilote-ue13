"use client";
import { useState } from "react";
import { FileText, Download, Printer, Route, Info, MessagesSquare, Lightbulb, Building2, ArrowDownUp } from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import { avancement, partiesDeLAnnee, trameDe, trameWord, ORDRES_RAPPORT, ordreDe, partiesDansLOrdre } from "@/lib/rapport";
import { REGLES, contratDe, profilAlternance, libelleUE, pagination, promoLabel, avancementFiche, stagesDe, problematiqueRetenue, etapeProblematique, versionsAnnee, echeanceVersion, joursAvant } from "@/lib/rules";
import { avancementFicheOrganisation, organisationsDesStages, contexteRapport } from "@/lib/ficheOrganisation";
import { FicheProblematiqueView } from "@/components/FicheProblematique";
import { avancementFicheProblematique } from "@/lib/ficheProblematique";
import { FicheOrganisationView } from "@/components/FicheOrganisation";
import { telechargerDoc } from "@/lib/trames";
import { Button, Callout, Card, PageHeader, ProgressBar, toast, cx } from "@/components/ui";
import { FicheObservationView } from "@/components/shared";
import type { Etudiant } from "@/lib/types";
import { PartieDetail, SommairePlan } from "@/components/PlanRapport";
import { DepotRapport } from "@/components/DepotRapport";

const MESSAGE_ANNEE = {
  DCG1: "En DCG 1, vous n'écrivez pas encore le rapport : votre fiche d'observation Com. Pro prépare la Partie 2. Parcourez le plan pour savoir où vous allez.",
  DCG2: "En DCG 2, vous rédigez les Parties 1 et 2 et vous choisissez la problématique de la Partie 3.",
  DCG3: "En DCG 3, vous rédigez la Partie 3, puis vous assemblez et vérifiez le rapport complet avant le dépôt.",
} as const;

export default function RapportEtudiant() {
  const s = useAppState();
  const e = s.etudiants.find((x) => x.id === s.session.etudiantId) ?? s.etudiants[0];
  const trame = trameDe(s);
  const annee = partiesDeLAnnee(trame, e.promo);
  // partie affichée : par défaut, la première partie de l'année de l'étudiant (remise à zéro si l'étudiant change)
  const [choix, setChoix] = useState<{ etu: string; id: string } | null>(null);
  const setActif = (id: string) => setChoix({ etu: e.id, id });
  const actif = choix?.etu === e.id ? choix.id : (annee[0] ?? trame.parties[0])?.id;
  const partie = trame.parties.find((p) => p.id === actif) ?? trame.parties[0];
  const av = avancement(e, annee);
  const pag = pagination(e);
  const retenue = problematiqueRetenue(e);
  const etapePb = etapeProblematique(e);
  const profil = profilAlternance(s, e.id);
  const contrat = contratDe(s, e.id);
  const ficheRemplie = avancementFiche(e.ficheObservation).remplies > 0;
  // Le dépôt passe en tête seulement quand une version est attendue dans les 30 jours (ou en retard) ; sinon il vient après le plan
  const vers = versionsAnnee(e).map((v) => v.label);
  const derniere = e.promo === "DCG2" ? "V2" : "Définitive";
  const prochaineVersion = vers.includes("V2") ? derniere : vers.includes("V1") ? "V2" : "V1";
  const echProchaine = vers.includes(derniere) ? undefined : echeanceVersion(s, e, prochaineVersion);
  const depotEnTete = !!echProchaine && joursAvant(echProchaine.date) <= 30;
  const depot = e.promo !== "DCG1" && <DepotRapport key={`dr-${e.id}-${e.rapport.versions.length}`} e={e} />;

  return (
    <div>
      <PageHeader eyebrow="Mon espace" icon={FileText} title="Mon rapport de stage"
        subtitle={`Plan balisé du rapport UE 13, consignes et exemples partie par partie, et auto-vérification avant chaque dépôt · ${promoLabel(e.promo)}`}
        actions={<>
          <Button variant="secondary" icon={Download} onClick={() => { telechargerDoc("trame-rapport-balisee.doc", "Rapport de stage UE 13 — trame balisée", trameWord(trame, ordreDe(e))); toast("Trame balisée téléchargée (.doc)"); }}>Trame balisée (.doc)</Button>
          <Button variant="secondary" icon={Printer} onClick={() => window.print()}>Imprimer</Button>
        </>} />

      {depot && depotEnTete && <div className="mb-5">{depot}</div>}

      <div className="mb-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Ce que vous faites cette année" icon={Route}>
          <p className="text-sm text-slate-700">{MESSAGE_ANNEE[e.promo]}</p>
          {profil && <p className="mt-2 text-sm text-violet-800">Vous êtes en alternance ({profil.toLowerCase()}{contrat ? ` chez ${contrat.entreprise}` : ""}) : le rapport garde les mêmes parties et les mêmes limites de pages, mais il s&apos;appuie sur les missions de toute la durée du contrat. Des consignes propres aux alternants sont signalées dans chaque partie.</p>}
          {annee.length > 0 && <div className="mt-3"><ProgressBar value={av.faits} max={av.total} tone={av.pct === 100 ? "emerald" : "indigo"} label={`Auto-vérification : ${av.faits} / ${av.total} points`} /></div>}
          <p className="mt-3 text-xs text-slate-500">Rapport : {REGLES.pagesMaxTotal} pages maximum hors annexes et bibliographie (le respect du nombre de pages est évalué) · repères du référentiel : Partie 1 ≤ {REGLES.pagesMaxP1} p. · Partie 2 ≤ {REGLES.pagesMaxP2} p. · Partie 3 de {REGLES.pagesMinP3} à {REGLES.pagesMaxP3} p.
            {e.rapport.versions.length > 0 && <> · Dernier dépôt : {pag.total} p.</>}</p>
        </Card>
        <Card title="Vos points d'appui" icon={Lightbulb}>
          <ul className="space-y-2 text-sm text-slate-700">
            <li><span className="font-medium">Fiche d&apos;observation :</span> {ficheRemplie ? "remplie, elle nourrit la Partie 2." : "à compléter dans « Mon parcours »."}</li>
            <li><span className="font-medium">Problématique :</span> {retenue ? `« ${retenue.intitule} » (${libelleUE(retenue.ue)}) · ${etapePb.toLowerCase()}` : e.promo === "DCG1" ? "à proposer en DCG 2." : "pas encore retenue."}</li>
            {e.promo !== "DCG1" && <li><a href="#depot-rapport" className="font-medium text-indigo-700 hover:underline">Déposer une version du rapport</a></li>}
          </ul>
        </Card>
      </div>

      {e.promo !== "DCG1" && <OrdreRapportCard e={e} contexte={contexteRapport(e.ficheOrganisation)} />}

      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        <Card title="Plan du rapport" icon={FileText} padded={false} className="self-start lg:sticky lg:top-4">
          <div className="p-2"><SommairePlan parties={partiesDansLOrdre(trame, ordreDe(e))} actif={partie?.id ?? ""} onChoisir={setActif} etudiant={e} annee={new Set(annee.map((p) => p.id))} /></div>
        </Card>
        <div className="min-w-0 space-y-4">
          {partie ? <PartieDetail key={`${e.id}-${partie.id}`} partie={partie} etudiant={e} alternant={!!profil} /> : <Callout icon={Info}>Aucun plan n&apos;est défini pour le moment.</Callout>}
          {partie?.id === "partie1" && e.ficheOrganisation && !avancementFicheOrganisation(e.ficheOrganisation).vide && (
            <Card id="rappel-organisation" title="Rappel : mon organisation et mes missions" icon={Building2} subtitle="Notes prises pendant vos stages">
              <FicheOrganisationView fiche={e.ficheOrganisation} noms={organisationsDesStages(stagesDe(s, e.id))} />
            </Card>
          )}
          {partie?.id === "partie1" && (!e.ficheOrganisation || avancementFicheOrganisation(e.ficheOrganisation).vide) && (
            <Callout icon={Info} title="Préparez cette partie pendant le stage">Remplissez la fiche « Mon organisation et mes missions » dans votre espace (Mon parcours) : chiffres, organigramme et missions notés sur place.</Callout>
          )}
          {partie?.id === "partie2" && ficheRemplie && (
            <Card title="Rappel : ma fiche d'observation (DCG 1)" icon={MessagesSquare} subtitle="Point de départ de la Partie 2">
              <FicheObservationView fiche={e.ficheObservation} />
            </Card>
          )}
          {partie?.id === "partie3" && e.ficheProblematique && !avancementFicheProblematique(e.ficheProblematique).vide ? (
            <Card id="rappel-problematique" title="Rappel : thème, problématique et plan" icon={Lightbulb} subtitle="Ma fiche « Thème et problématique »">
              <FicheProblematiqueView fiche={e.ficheProblematique} />
            </Card>
          ) : partie?.id === "partie3" && (
            <>
              {retenue && <Callout icon={Lightbulb} title="Ma problématique">« {retenue.intitule} » — {libelleUE(retenue.ue)} ({etapePb.toLowerCase()})</Callout>}
              <Callout icon={Info} title="Préparez cette partie avec la fiche « Thème et problématique »">Dans votre espace (Mon parcours) : constat de terrain, question, faisabilité, puis un plan proposé que votre tuteur pédagogique valide.</Callout>
            </>
          )}
        </div>
      </div>
      {depot && !depotEnTete && <div className="mt-5">{depot}</div>}
    </div>
  );
}

/** Choix de l'ordre du rapport et rappel du contexte unique (webinaire de l'inspection DCG, décembre 2026) */
function OrdreRapportCard({ e, contexte }: { e: Etudiant; contexte?: "stage1" | "stage2" | "meme" }) {
  const ordre = ordreDe(e);
  return (
    <Card className="mb-5" title="Présentation de mon rapport" icon={ArrowDownUp}
      subtitle="Le plan en trois parties du référentiel est une suggestion : il n'est pas obligatoire">
      <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Ordre du rapport">
        {ORDRES_RAPPORT.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={ordre === o.id}
            onClick={() => { if (ordre !== o.id) { actions.choisirOrdreRapport(e.id, o.id); toast("Ordre du rapport enregistré"); } }}
            className={cx("rounded-lg border px-3 py-2 text-left text-sm transition", ordre === o.id ? "border-indigo-600 bg-indigo-50 text-indigo-900" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50")}>
            <span className="block font-semibold">{o.libelle}</span>
            <span className="block text-xs text-slate-600">{o.detail}</span>
          </button>
        ))}
      </div>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-slate-600">
        <li><b>Un seul contexte</b> est présenté : l&apos;organisation de votre thème ou de votre situation de communication. {contexte === "meme" ? "Vos deux stages ont eu lieu dans la même organisation." : contexte ? `Vous avez retenu celle du ${contexte === "stage1" ? "1er" : "2e"} stage.` : e.promo === "DCG3" ? "Choisissez-la dans la fiche « Mon organisation et mes missions » (Mon parcours)." : "Vous la choisirez en DCG 3, dans la fiche « Mon organisation et mes missions »."}</li>
        <li><b>Un seul lieu de stage à l&apos;écrit</b> : le thème et les missions présentées se rattachent à ce lieu. L&apos;expérience personnelle ne peut pas, a priori, servir de base au thème.</li>
        <li>L&apos;autre lieu de stage peut servir de comparaison à l&apos;oral. Les schémas sont possibles ; anonymisez le client et les tiers (confidentialité, RGPD).</li>
        <li>Le plan à gauche et la trame balisée (.doc) suivent l&apos;ordre choisi.</li>
      </ul>
    </Card>
  );
}
