"use client";
import { useState } from "react";
import { actions, useAppState } from "@/lib/store";
import { Button, Field, Input, Modal, Select, toast } from "@/components/ui";
import { parametresDe } from "@/lib/rules";

export function StageFormModal({ etudiantId, niveau, onClose }: { etudiantId: string | null; niveau: "DCG1" | "DCG2" | "DCG3"; onClose: () => void }) {
  const s = useAppState();
  const periode = niveau === "DCG3" ? undefined : parametresDe(s).periodesStage[niveau];
  const [f, setF] = useState({ entreprise: "", ville: "", secteur: "", tuteurId: "", dateDebut: periode?.debut ?? "", dateFin: periode?.fin ?? "", semaines: 4, missions: "" });
  const e = s.etudiants.find((x) => x.id === etudiantId);
  if (!e) return null;
  const valid = f.entreprise && f.dateDebut && f.dateFin && f.dateFin >= f.dateDebut;
  return (
    <Modal open onClose={onClose} title={`Nouveau stage ${niveau.replace("DCG", "DCG ")} — ${e.prenom} ${e.nom}`}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button disabled={!valid} onClick={() => {
        actions.ajouterStage({ etudiantId: e.id, niveau, entreprise: f.entreprise, ville: f.ville, secteur: f.secteur, tuteurId: f.tuteurId || undefined, dateDebut: f.dateDebut, dateFin: f.dateFin, semaines: f.semaines, missions: f.missions, convention: "Déposé", ficheSignaletique: "Non déposé" });
        toast("Stage enregistré"); onClose();
      }}>Enregistrer</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Organisation d'accueil"><Input value={f.entreprise} onChange={(ev) => setF({ ...f, entreprise: ev.target.value })} /></Field>
        <Field label="Ville"><Input value={f.ville} onChange={(ev) => setF({ ...f, ville: ev.target.value })} /></Field>
        <Field label="Secteur"><Input value={f.secteur} onChange={(ev) => setF({ ...f, secteur: ev.target.value })} /></Field>
        <Field label="Tuteur entreprise">
          <Select value={f.tuteurId} onChange={(ev) => setF({ ...f, tuteurId: ev.target.value })}>
            <option value="">— À renseigner —</option>
            {s.tuteurs.map((t) => <option key={t.id} value={t.id}>{t.prenom} {t.nom} ({t.entreprise})</option>)}
          </Select>
        </Field>
        <Field label="Début"><Input type="date" value={f.dateDebut} onChange={(ev) => setF({ ...f, dateDebut: ev.target.value })} /></Field>
        <Field label="Fin" error={f.dateFin && f.dateDebut && f.dateFin < f.dateDebut ? "La fin doit suivre le début" : undefined}><Input type="date" value={f.dateFin} onChange={(ev) => setF({ ...f, dateFin: ev.target.value })} /></Field>
        <Field label="Durée (semaines)"><Input type="number" min={1} max={12} value={f.semaines} onChange={(ev) => setF({ ...f, semaines: Number(ev.target.value) })} /></Field>
        <Field label="Missions"><Input value={f.missions} onChange={(ev) => setF({ ...f, missions: ev.target.value })} /></Field>
      </div>
    </Modal>
  );
}
