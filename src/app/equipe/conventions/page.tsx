"use client";
import { useState } from "react";
import { FileSignature, Plus, Eye, BellRing, Trash2, CheckCircle2, Clock, FilePlus2, AlertTriangle, Stamp } from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import { estAlternant, etatConvention, formatDate, joursAvantDebut, promoLabel, stageTermine, parametresDe, LIBELLE_SIGNATAIRE, ORDRE_SIGNATURE, prochainSignataire, controleGratification, gratificationObligatoire, REGLES, type EtatConvention } from "@/lib/rules";
import { Badge, Button, Callout, Card, Field, FilterChips, Input, Modal, PageHeader, Select, StatCard, Textarea, toast, Hypothese } from "@/components/ui";
import { FriseEtapes, TableDonnees, type Colonne } from "@/components/donnees";
import type { Stage } from "@/lib/types";
import { BadgeConvention, ConventionPanel, ValidationManuellePanel } from "@/components/Convention";
import { StageFormModal } from "@/components/StageFormModal";
import { LieuStagePanel } from "@/components/Attestation";

type Filtre = "tous" | EtatConvention | "attente";

export default function Conventions() {
  const s = useAppState();
  const [f, setF] = useState<Filtre>("tous");
  const [voir, setVoir] = useState<string | null>(null);
  const [creer, setCreer] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [etuStage, setEtuStage] = useState<string>("");
  const [stageForm, setStageForm] = useState<string | null>(null);

  const liste = [...s.stages].sort((a, b) => b.dateDebut.localeCompare(a.dateDebut))
    .filter((st) => f === "tous" || (f === "attente" ? etatConvention(st).startsWith("Attente") : etatConvention(st) === f));

  const n = (e: EtatConvention) => s.stages.filter((st) => etatConvention(st) === e).length;
  const enAttente = s.stages.filter((st) => etatConvention(st).startsWith("Attente")).length;
  const aMoi = s.stages.filter((st) => etatConvention(st) === "Attente établissement").length;
  const delai = parametresDe(s).delaiAlerteConvention;
  const urgentes = s.stages.filter((st) => etatConvention(st) !== "Signée" && !stageTermine(st) && joursAvantDebut(st) <= delai).length;

  const stVoir = s.stages.find((x) => x.id === voir);
  const stCreer = s.stages.find((x) => x.id === creer);
  const nomEtu = (id: string) => { const e = s.etudiants.find((x) => x.id === id); return e ? `${e.prenom} ${e.nom}` : "—"; };
  const etuSel = s.etudiants.find((x) => x.id === stageForm);

  const colonnes: Colonne<Stage>[] = [
    { id: "etu", titre: "Étudiant", mobile: "titre", tri: (st) => nomEtu(st.etudiantId), rendu: (st) => <span className="font-medium text-slate-900">{nomEtu(st.etudiantId)}</span> },
    { id: "stage", titre: "Stage", tri: (st) => st.entreprise,
      rendu: (st) => <span><Badge tone="indigo">{promoLabel(st.niveau)}</Badge> {st.contrat && <Badge tone="violet">{st.contrat.type === "Apprentissage" ? "Apprentissage" : "Contrat pro"}</Badge>} <span className="text-slate-700">{st.entreprise}</span><span className="block text-xs text-slate-500">{st.contrat ? `Alternance · ${st.contrat.rythme}` : st.conventionDoc?.reference ?? "—"}</span></span> },
    { id: "debut", titre: "Début", tri: (st) => st.dateDebut,
      rendu: (st) => { const j = joursAvantDebut(st); return <span className="whitespace-nowrap text-xs">{formatDate(st.dateDebut)}{etatConvention(st) !== "Signée" && !stageTermine(st) && <span className={j <= 0 ? "ml-1 font-semibold text-rose-600" : j <= delai ? "ml-1 font-semibold text-amber-700" : "ml-1 text-slate-500"}>{j <= 0 ? "commencé" : `dans ${j} j`}</span>}</span>; } },
    { id: "avancement", titre: "Avancement", tri: (st) => ORDRE_SIGNATURE.filter((r) => st.conventionDoc?.signatures[r]).length + (st.conventionManuelle ? 3 : 0),
      rendu: (st) => {
        const prochain = prochainSignataire(st);
        return <span className="flex flex-col items-start gap-1.5">
          {!st.contrat && <FriseEtapes compacte etapes={ORDRE_SIGNATURE.map((r) => ({ libelle: LIBELLE_SIGNATAIRE[r], fait: !!st.conventionDoc?.signatures[r] || !!st.conventionManuelle, actif: prochain === r }))} />}
          <BadgeConvention st={st} />
        </span>;
      } },
  ];

  return (
    <div>
      <PageHeader icon={FileSignature} eyebrow="Gestion administrative" title="Conventions de stage et contrats d'alternance"
        subtitle="Préparez la convention à partir des données du stage, puis suivez le circuit de signature : étudiant, tuteur entreprise, établissement. Les conventions signées à la main et les contrats d'alternance se valident aussi ici. Chaque validation est horodatée."
        actions={<Button icon={Plus} onClick={() => { setEtuStage(""); setNouveau(true); }}>Enregistrer un stage</Button>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Conventions signées" icon={CheckCircle2} tone="emerald" value={n("Signée")} hint={`sur ${s.stages.length} stages`} />
        <StatCard label="En cours de signature" icon={Clock} tone="sky" value={enAttente} hint={`dont ${aMoi} à signer par l'établissement`} />
        <StatCard label="À créer" icon={FilePlus2} tone="slate" value={n("Non créée")} hint="Stage enregistré sans convention" />
        <StatCard label={`Urgentes (début dans ${delai} j ou moins)`} icon={urgentes ? AlertTriangle : CheckCircle2} tone={urgentes ? "rose" : "emerald"} value={urgentes} hint="Stage imminent ou commencé" />
      </div>

      <Card className="mt-6" padded={false}>
        <TableDonnees lignes={liste} colonnes={colonnes} cle={(st) => st.id} libelleLigne="stage"
          recherche={(st) => `${nomEtu(st.etudiantId)} ${st.entreprise} ${st.conventionDoc?.reference ?? ""}`} placeholder="Étudiant, organisation, référence…"
          vide="Aucune convention pour ce filtre" videTexte="Enregistrez un stage pour préparer sa convention."
          filtres={<FilterChips value={f} onChange={setF} options={[
            { value: "tous", label: "Toutes", count: s.stages.length },
            { value: "Non créée", label: "À créer", count: n("Non créée") },
            { value: "attente", label: "En cours de signature", count: enAttente },
            { value: "Attente établissement", label: "À signer par l'établissement", count: aMoi },
            { value: "Signée", label: "Signées", count: n("Signée") },
          ]} />}
          actions={(st) => {
            const etat = etatConvention(st);
            const prochain = prochainSignataire(st);
            return st.contrat
              ? <Button size="sm" variant={st.conventionManuelle ? "secondary" : "primary"} icon={st.conventionManuelle ? Eye : Stamp} onClick={() => setVoir(st.id)}>{st.conventionManuelle ? "Ouvrir" : "Valider le contrat"}</Button>
              : etat === "Non créée"
              ? <span className="inline-flex flex-wrap justify-end gap-1.5">
                  <Button size="sm" variant="ghost" icon={Stamp} onClick={() => setVoir(st.id)}>Signée à la main</Button>
                  <Button size="sm" icon={FilePlus2} onClick={() => setCreer(st.id)}>Créer la convention</Button>
                </span>
              : <span className="inline-flex flex-wrap justify-end gap-1.5">
                  {etat !== "Signée" && prochain !== "etablissement" && <Button size="sm" variant="ghost" icon={BellRing} onClick={() => toast(`Relance envoyée à : ${prochain ? LIBELLE_SIGNATAIRE[prochain].toLowerCase() : ""} (envoi simulé)`, "info")}>Relancer</Button>}
                  <Button size="sm" variant={etat === "Attente établissement" ? "primary" : "secondary"} icon={Eye} onClick={() => setVoir(st.id)}>{etat === "Attente établissement" ? "Signer" : "Ouvrir"}</Button>
                </span>;
          }} />
      </Card>

      {/* Consultation / signature établissement */}
      <Modal open={!!stVoir} onClose={() => setVoir(null)} size="lg" title={stVoir ? stVoir.contrat ? `Contrat d'alternance — ${nomEtu(stVoir.etudiantId)}` : `Convention${stVoir.conventionDoc ? ` ${stVoir.conventionDoc.reference}` : ""} — ${nomEtu(stVoir.etudiantId)}` : ""}
        footer={stVoir && <>
          {stVoir.conventionDoc && etatConvention(stVoir) !== "Signée" && <Button variant="ghost" icon={Trash2} onClick={() => { actions.annulerConvention(stVoir.id); toast("Convention annulée (le journal des signatures est conservé)", "info"); setVoir(null); }}>Annuler et recréer</Button>}
          <Button variant="secondary" onClick={() => setVoir(null)}>Fermer</Button>
        </>}>
        {stVoir && (
          <div className="space-y-4">
            <LieuStagePanel key={`lieu-${stVoir.id}`} st={stVoir} />
            {stVoir.conventionDoc
              ? <ConventionPanel key={stVoir.id} s={s} st={stVoir} role="etablissement" signataire={{ nom: "Claire Morel", qualite: "Coordinatrice UE 13, pour le chef d'établissement" }} sansEncartManuelle />
              : stVoir.contrat ? <p className="text-sm text-slate-600">{stVoir.contrat.type} chez {stVoir.entreprise}, du {formatDate(stVoir.dateDebut)} au {formatDate(stVoir.dateFin)} · rythme : {stVoir.contrat.rythme}{stVoir.contrat.cfa ? ` · ${stVoir.contrat.cfa}` : ""}. Pour un alternant, le contrat signé tient lieu de convention de stage : vérifiez-le puis validez-le ci-dessous.</p>
              : !stVoir.conventionManuelle && <p className="text-sm text-slate-600">Convention établie hors de la plateforme (par exemple sur le modèle de l&apos;organisme d&apos;accueil) et signée à la main : cochez la case ci-dessous pour la valider.</p>}
            {/* Validation manuelle : proposée tant que le circuit électronique n'est pas terminé */}
            {(stVoir.conventionManuelle || etatConvention(stVoir) !== "Signée") && (
              <ValidationManuellePanel key={`m-${stVoir.id}`} s={s} st={stVoir} valideurDefaut={{ nom: "Claire Morel" }} />
            )}
          </div>
        )}
      </Modal>

      {stCreer && <CreerModal key={stCreer.id} stageId={stCreer.id} titre={`${nomEtu(stCreer.etudiantId)} — ${stCreer.entreprise}`} semaines={stCreer.semaines} onClose={() => setCreer(null)} />}

      <Modal open={nouveau} onClose={() => setNouveau(false)} title="Enregistrer un stage"
        footer={<><Button variant="secondary" onClick={() => setNouveau(false)}>Annuler</Button><Button disabled={!etuStage} onClick={() => { setNouveau(false); setStageForm(etuStage); }}>Continuer</Button></>}>
        <Field label="Étudiant"><Select value={etuStage} onChange={(e) => setEtuStage(e.target.value)}><option value="">—</option>{(["DCG1", "DCG2", "DCG3"] as const).map((p) => <optgroup key={p} label={promoLabel(p)}>{s.etudiants.filter((e) => e.promo === p && !estAlternant(s, e.id)).map((e) => <option key={e.id} value={e.id}>{e.prenom} {e.nom}</option>)}</optgroup>)}</Select></Field>
        <p className="mt-2 text-xs text-slate-500">Les alternants n&apos;ont pas de stage : leur contrat s&apos;enregistre dans la page « Alternants ».</p>
      </Modal>
      <StageFormModal etudiantId={stageForm} niveau={etuSel?.promo ?? "DCG1"} onClose={() => setStageForm(null)} />
    </div>
  );
}

function CreerModal({ stageId, titre, semaines, onClose }: { stageId: string; titre: string; semaines: number; onClose: () => void }) {
  const s = useAppState();
  const st = s.stages.find((x) => x.id === stageId);
  const [f, setF] = useState({ horaires: "35 h hebdomadaires, du lundi au vendredi", gratificationHoraire: 0, avantages: "" });
  const obligatoire = st ? gratificationObligatoire(s, st) : semaines > 8;
  const erreurGrat = st ? controleGratification(s, st, f.gratificationHoraire) : null;
  const minimum = REGLES.gratificationHoraireMin.toFixed(2).replace(".", ",");
  return (
    <Modal open onClose={onClose} title={`Créer la convention — ${titre}`}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button icon={FilePlus2} disabled={!!erreurGrat} onClick={() => { actions.creerConvention(stageId, f); toast("Convention créée : en attente de la signature de l'étudiant"); onClose(); }}>Créer et lancer le circuit</Button></>}>
      <div className="space-y-3">
        <Callout>Les informations du stage (parties, dates, durée, missions, tuteurs) sont reprises automatiquement. Complétez les conditions d&apos;accueil.</Callout>
        <Field label="Horaires"><Input value={f.horaires} onChange={(e) => setF({ ...f, horaires: e.target.value })} /></Field>
        <Field label="Gratification horaire (€)" error={erreurGrat ?? undefined}
          hint={obligatoire ? `Plus de 2 mois de présence dans cet organisme sur l'année : au moins ${minimum} € par heure (minimum légal ${REGLES.gratificationAnnee}).` : `Facultative : 2 mois de présence ou moins dans cet organisme sur l'année (obligatoire au-delà, au moins ${minimum} € par heure).`}>
          <Input type="number" min={0} step={0.01} value={f.gratificationHoraire} onChange={(e) => setF({ ...f, gratificationHoraire: Number(e.target.value) })} />
        </Field>
        <Field label="Avantages (restauration, transport…)"><Textarea rows={2} value={f.avantages} onChange={(e) => setF({ ...f, avantages: e.target.value })} /></Field>
        <div className="flex items-center gap-2 text-xs text-slate-500">Ordre de signature : étudiant → tuteur entreprise → établissement <Hypothese texte="Ordre à confirmer avec l'établissement" /></div>
      </div>
    </Modal>
  );
}
