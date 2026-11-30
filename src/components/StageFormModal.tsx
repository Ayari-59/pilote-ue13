"use client";
import { useState } from "react";
import { actions, useAppState } from "@/lib/store";
import { Button, Callout, Field, Input, Modal, Select, toast } from "@/components/ui";
import { parametresDe, semainesEntreprise, today } from "@/lib/rules";
import type { TypeContrat } from "@/lib/types";

type TypePeriode = "stage" | TypeContrat;

/** Année scolaire de septembre à fin août, à partir de la date du jour */
function anneeContrat() {
  const t = today();
  const a = Number(t.slice(0, 4)) - (t.slice(5, 7) < "08" ? 1 : 0);
  return { debut: `${a}-09-01`, fin: `${a + 1}-08-31` };
}

export function StageFormModal({ etudiantId, niveau, onClose, typeInitial = "stage" }: { etudiantId: string | null; niveau: "DCG1" | "DCG2" | "DCG3"; onClose: () => void; typeInitial?: TypePeriode }) {
  const s = useAppState();
  const periode = niveau === "DCG3" ? undefined : parametresDe(s).periodesStage[niveau];
  const [type, setType] = useState<TypePeriode>(typeInitial);
  const contrat = type !== "stage";
  const annee = anneeContrat();
  const [f, setF] = useState({
    entreprise: "", ville: "", secteur: "", tuteurId: "",
    dateDebut: (typeInitial === "stage" ? periode?.debut : annee.debut) ?? "", dateFin: (typeInitial === "stage" ? periode?.fin : annee.fin) ?? "",
    semaines: 4, missions: "", rythme: "2 jours à l'école, 3 jours en entreprise", joursEntreprise: 3, cfa: "",
  });
  const e = s.etudiants.find((x) => x.id === etudiantId);
  if (!e) return null;
  const choisirType = (t: TypePeriode) => {
    setType(t);
    // dates par défaut : période de stage de la promotion, ou année scolaire pour un contrat
    if (t === "stage") setF({ ...f, dateDebut: periode?.debut ?? "", dateFin: periode?.fin ?? "" });
    else if (!contrat) setF({ ...f, dateDebut: annee.debut, dateFin: annee.fin });
  };
  const datesOk = f.dateDebut && f.dateFin && f.dateFin >= f.dateDebut;
  const semainesCalc = contrat && datesOk ? semainesEntreprise(f.dateDebut, f.dateFin, f.joursEntreprise) : f.semaines;
  const valid = f.entreprise && datesOk && (!contrat || f.rythme.trim());
  const promo = niveau.replace("DCG", "DCG ");
  return (
    <Modal open onClose={onClose} title={contrat ? `Nouveau contrat d'alternance — ${e.prenom} ${e.nom}` : `Nouveau stage ${promo} — ${e.prenom} ${e.nom}`}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button disabled={!valid} onClick={() => {
        actions.ajouterStage({
          etudiantId: e.id, niveau, entreprise: f.entreprise, ville: f.ville, secteur: f.secteur, tuteurId: f.tuteurId || undefined,
          dateDebut: f.dateDebut, dateFin: f.dateFin, semaines: semainesCalc, missions: f.missions,
          convention: contrat ? "Non déposé" : "Déposé", ficheSignaletique: "Non déposé",
          ...(contrat ? { contrat: { type, rythme: f.rythme.trim(), joursEntrepriseParSemaine: f.joursEntreprise, cfa: f.cfa.trim() || undefined }, entretiens: [] } : {}),
        });
        toast(contrat ? "Contrat d'alternance enregistré : à valider dès réception du contrat signé" : "Stage enregistré"); onClose();
      }}>Enregistrer</Button></>}>
      <div className="mb-3">
        <Field label="Statut de l'élève en entreprise">
          <Select value={type} onChange={(ev) => choisirType(ev.target.value as TypePeriode)}>
            <option value="stage">Stage (convention de stage)</option>
            <option value="Apprentissage">Alternant : contrat d&apos;apprentissage</option>
            <option value="Contrat de professionnalisation">Alternant : contrat de professionnalisation</option>
          </Select>
        </Field>
        {contrat && <Callout>Le contrat remplace la période de stage et la convention : l&apos;équipe le valide à réception du contrat signé (avec sa copie numérisée). Le maître d&apos;apprentissage ou le tuteur suit l&apos;alternant toute l&apos;année.</Callout>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={contrat ? "Employeur" : "Organisation d'accueil"}><Input value={f.entreprise} onChange={(ev) => setF({ ...f, entreprise: ev.target.value })} /></Field>
        <Field label="Ville"><Input value={f.ville} onChange={(ev) => setF({ ...f, ville: ev.target.value })} /></Field>
        <Field label="Secteur"><Input value={f.secteur} onChange={(ev) => setF({ ...f, secteur: ev.target.value })} /></Field>
        <Field label={contrat ? (type === "Apprentissage" ? "Maître d'apprentissage" : "Tuteur en entreprise") : "Tuteur entreprise"}>
          <Select value={f.tuteurId} onChange={(ev) => setF({ ...f, tuteurId: ev.target.value })}>
            <option value="">— À renseigner —</option>
            {s.tuteurs.map((t) => <option key={t.id} value={t.id}>{t.prenom} {t.nom} ({t.entreprise})</option>)}
          </Select>
        </Field>
        <Field label={contrat ? "Début du contrat" : "Début"}><Input type="date" value={f.dateDebut} onChange={(ev) => setF({ ...f, dateDebut: ev.target.value })} /></Field>
        <Field label={contrat ? "Fin du contrat" : "Fin"} error={f.dateFin && f.dateDebut && f.dateFin < f.dateDebut ? "La fin doit suivre le début" : undefined}><Input type="date" value={f.dateFin} onChange={(ev) => setF({ ...f, dateFin: ev.target.value })} /></Field>
        {contrat ? <>
          <Field label="Rythme de l'alternance" hint="Exemple : 2 jours à l'école, 3 jours en entreprise ; ou 1 semaine sur 2."><Input value={f.rythme} onChange={(ev) => setF({ ...f, rythme: ev.target.value })} /></Field>
          <Field label="Jours en entreprise par semaine (en moyenne)" hint={datesOk ? `Soit environ ${semainesCalc} semaines en entreprise sur la durée du contrat.` : undefined}>
            <Input type="number" min={1} max={5} step={0.5} value={f.joursEntreprise} onChange={(ev) => setF({ ...f, joursEntreprise: Number(ev.target.value) || 3 })} />
          </Field>
          <Field label="CFA ou organisme de formation (facultatif)"><Input value={f.cfa} onChange={(ev) => setF({ ...f, cfa: ev.target.value })} /></Field>
        </> : <Field label="Durée (semaines)"><Input type="number" min={1} max={12} value={f.semaines} onChange={(ev) => setF({ ...f, semaines: Number(ev.target.value) })} /></Field>}
        <Field label={contrat ? "Missions confiées sur l'année" : "Missions"}><Input value={f.missions} onChange={(ev) => setF({ ...f, missions: ev.target.value })} /></Field>
      </div>
    </Modal>
  );
}
