"use client";
import { useState } from "react";
import { FileSignature, Plus, Eye, BellRing, Trash2, CheckCircle2, Clock, FilePlus2, AlertTriangle, Stamp } from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import { estAlternant, etatConvention, formatDate, joursAvantDebut, promoLabel, stageTermine, parametresDe, LIBELLE_SIGNATAIRE, prochainSignataire, type EtatConvention } from "@/lib/rules";
import { Badge, Button, Callout, Card, Field, FilterChips, Input, Modal, PageHeader, SearchInput, Select, StatCard, Textarea, toast, Hypothese } from "@/components/ui";
import { BadgeConvention, ConventionPanel, ValidationManuellePanel } from "@/components/Convention";
import { StageFormModal } from "@/components/StageFormModal";

type Filtre = "tous" | EtatConvention | "attente";

export default function Conventions() {
  const s = useAppState();
  const [f, setF] = useState<Filtre>("tous");
  const [q, setQ] = useState("");
  const [voir, setVoir] = useState<string | null>(null);
  const [creer, setCreer] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [etuStage, setEtuStage] = useState<string>("");
  const [stageForm, setStageForm] = useState<string | null>(null);

  const liste = [...s.stages].sort((a, b) => b.dateDebut.localeCompare(a.dateDebut))
    .filter((st) => f === "tous" || (f === "attente" ? etatConvention(st).startsWith("Attente") : etatConvention(st) === f))
    .filter((st) => { const e = s.etudiants.find((x) => x.id === st.etudiantId); return !q || `${e?.prenom} ${e?.nom} ${st.entreprise}`.toLowerCase().includes(q.toLowerCase()); });

  const n = (e: EtatConvention) => s.stages.filter((st) => etatConvention(st) === e).length;
  const enAttente = s.stages.filter((st) => etatConvention(st).startsWith("Attente")).length;
  const aMoi = s.stages.filter((st) => etatConvention(st) === "Attente établissement").length;
  const delai = parametresDe(s).delaiAlerteConvention;
  const urgentes = s.stages.filter((st) => etatConvention(st) !== "Signée" && !stageTermine(st) && joursAvantDebut(st) <= delai).length;

  const stVoir = s.stages.find((x) => x.id === voir);
  const stCreer = s.stages.find((x) => x.id === creer);
  const nomEtu = (id: string) => { const e = s.etudiants.find((x) => x.id === id); return e ? `${e.prenom} ${e.nom}` : "—"; };
  const etuSel = s.etudiants.find((x) => x.id === stageForm);

  return (
    <div>
      <PageHeader icon={FileSignature} title="Conventions de stage & contrats d'alternance"
        subtitle="Création de la convention tripartite à partir des données du stage, puis circuit de signature électronique dans l'ordre : étudiant → tuteur entreprise (Magic Link) → établissement. Une convention signée à la main peut aussi être validée par l'équipe, avec sa copie numérisée. Pour un alternant, le contrat d'apprentissage ou de professionnalisation signé tient lieu de convention : l'équipe le valide de la même façon. Chaque validation est horodatée."
        actions={<Button icon={Plus} onClick={() => { setEtuStage(""); setNouveau(true); }}>Enregistrer un stage</Button>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Conventions signées" icon={CheckCircle2} tone="emerald" value={n("Signée")} hint={`sur ${s.stages.length} stages`} />
        <StatCard label="En cours de signature" icon={Clock} tone="sky" value={enAttente} hint={`dont ${aMoi} à signer par l'établissement`} />
        <StatCard label="À créer" icon={FilePlus2} tone="slate" value={n("Non créée")} hint="Stage enregistré sans convention" />
        <StatCard label={`Urgentes (≤ J-${delai})`} icon={AlertTriangle} tone={urgentes ? "rose" : "emerald"} value={urgentes} hint="Stage imminent ou commencé" />
      </div>

      <div className="mb-4 mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterChips value={f} onChange={setF} options={[
          { value: "tous", label: "Toutes", count: s.stages.length },
          { value: "Non créée", label: "À créer", count: n("Non créée") },
          { value: "attente", label: "En cours de signature", count: enAttente },
          { value: "Attente établissement", label: "À signer par l'établissement", count: aMoi },
          { value: "Signée", label: "Signées", count: n("Signée") },
        ]} />
        <SearchInput value={q} onChange={setQ} placeholder="Étudiant, organisation…" />
      </div>

      <Card padded={false}>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-5 py-2.5">Étudiant</th><th className="px-3 py-2.5">Stage</th><th className="px-3 py-2.5">Début</th><th className="px-3 py-2.5">État</th><th className="px-3 py-2.5">Prochaine signature</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {liste.map((st) => {
                const etat = etatConvention(st);
                const j = joursAvantDebut(st);
                const prochain = prochainSignataire(st);
                return (
                  <tr key={st.id} className="hover:bg-slate-50">
                    <td className="px-5 py-2.5 font-medium">{nomEtu(st.etudiantId)}</td>
                    <td className="px-3 py-2.5"><Badge tone="indigo">{promoLabel(st.niveau)}</Badge> {st.contrat && <Badge tone="violet">{st.contrat.type === "Apprentissage" ? "Apprentissage" : "Contrat pro"}</Badge>} <span className="text-slate-700">{st.entreprise}</span><span className="block text-xs text-slate-400">{st.contrat ? `Alternance · ${st.contrat.rythme}` : st.conventionDoc?.reference ?? "—"}</span></td>
                    <td className="px-3 py-2.5 text-xs">{formatDate(st.dateDebut)}{etat !== "Signée" && !stageTermine(st) && <span className={j <= 0 ? "ml-1 font-semibold text-rose-600" : j <= delai ? "ml-1 font-semibold text-amber-600" : "ml-1 text-slate-400"}>{j <= 0 ? "commencé" : `J-${j}`}</span>}</td>
                    <td className="px-3 py-2.5"><BadgeConvention st={st} /></td>
                    <td className="px-3 py-2.5 text-xs text-slate-600">{prochain ? LIBELLE_SIGNATAIRE[prochain] : "—"}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right">
                      {st.contrat
                        ? <Button size="sm" variant={st.conventionManuelle ? "secondary" : "success"} icon={st.conventionManuelle ? Eye : Stamp} onClick={() => setVoir(st.id)}>{st.conventionManuelle ? "Ouvrir" : "Valider le contrat"}</Button>
                        : etat === "Non créée"
                        ? <>
                            <Button size="sm" variant="ghost" icon={Stamp} onClick={() => setVoir(st.id)}>Signée à la main</Button>
                            <Button size="sm" icon={FilePlus2} onClick={() => setCreer(st.id)}>Créer la convention</Button>
                          </>
                        : <>
                            {etat !== "Signée" && prochain !== "etablissement" && <Button size="sm" variant="ghost" icon={BellRing} onClick={() => toast(`Relance envoyée à : ${prochain ? LIBELLE_SIGNATAIRE[prochain].toLowerCase() : ""} (envoi simulé)`, "info")}>Relancer</Button>}
                            <Button size="sm" variant={etat === "Attente établissement" ? "success" : "secondary"} icon={Eye} onClick={() => setVoir(st.id)}>{etat === "Attente établissement" ? "Signer" : "Ouvrir"}</Button>
                          </>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Consultation / signature établissement */}
      <Modal open={!!stVoir} onClose={() => setVoir(null)} size="lg" title={stVoir ? stVoir.contrat ? `Contrat d'alternance — ${nomEtu(stVoir.etudiantId)}` : `Convention${stVoir.conventionDoc ? ` ${stVoir.conventionDoc.reference}` : ""} — ${nomEtu(stVoir.etudiantId)}` : ""}
        footer={stVoir && <>
          {stVoir.conventionDoc && etatConvention(stVoir) !== "Signée" && <Button variant="ghost" icon={Trash2} onClick={() => { actions.annulerConvention(stVoir.id); toast("Convention annulée (le journal des signatures est conservé)", "info"); setVoir(null); }}>Annuler et recréer</Button>}
          <Button variant="secondary" onClick={() => setVoir(null)}>Fermer</Button>
        </>}>
        {stVoir && (
          <div className="space-y-4">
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
  const [f, setF] = useState({ horaires: "35 h hebdomadaires, du lundi au vendredi", gratificationHoraire: 0, avantages: "" });
  const longStage = semaines > 8;
  return (
    <Modal open onClose={onClose} title={`Créer la convention — ${titre}`}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button icon={FilePlus2} onClick={() => { actions.creerConvention(stageId, f); toast("Convention créée : en attente de la signature de l'étudiant"); onClose(); }}>Créer et lancer le circuit</Button></>}>
      <div className="space-y-3">
        <Callout>Les informations du stage (parties, dates, durée, missions, tuteurs) sont reprises automatiquement. Complétez les conditions d&apos;accueil.</Callout>
        <Field label="Horaires"><Input value={f.horaires} onChange={(e) => setF({ ...f, horaires: e.target.value })} /></Field>
        <Field label="Gratification horaire (€)" hint={longStage ? "Stage de plus de 2 mois : gratification minimale légale obligatoire." : "Facultative pour un stage de moins de 2 mois."}>
          <Input type="number" min={0} step={0.01} value={f.gratificationHoraire} onChange={(e) => setF({ ...f, gratificationHoraire: Number(e.target.value) })} />
        </Field>
        <Field label="Avantages (restauration, transport…)"><Textarea rows={2} value={f.avantages} onChange={(e) => setF({ ...f, avantages: e.target.value })} /></Field>
        <div className="flex items-center gap-2 text-xs text-slate-500">Ordre de signature : étudiant → tuteur entreprise → établissement <Hypothese texte="Ordre à confirmer avec l'établissement" /></div>
      </div>
    </Modal>
  );
}
