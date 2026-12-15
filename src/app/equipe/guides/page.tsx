"use client";
import { useState } from "react";
import { BookOpen, Pencil, Eye, Printer, Megaphone } from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import type { GuideId } from "@/lib/types";
import { Button, Modal, PageHeader, Select, Tabs, toast, Field } from "@/components/ui";
import { GuideView } from "@/components/GuideView";

const CIBLES: Record<GuideId, string[]> = {
  DCG1: ["Étudiants DCG 1", "Étudiants DCG 1 + tuteurs entreprise DCG 1"],
  DCG2: ["Étudiants DCG 2", "Étudiants DCG 2 + tuteurs entreprise DCG 2"],
  DCG3: ["Étudiants DCG 3", "Étudiants DCG 3 + équipe pédagogique"],
  TUTEUR: ["Tous les tuteurs entreprise", "Tuteurs entreprise DCG 1", "Tuteurs entreprise DCG 2"],
};

export default function GuidesEquipe() {
  const s = useAppState();
  const [tab, setTab] = useState<GuideId>("DCG1");
  const [edition, setEdition] = useState(false);
  const [diff, setDiff] = useState(false);
  const [cible, setCible] = useState("");
  const guide = s.guides.find((g) => g.id === tab);
  if (!guide) return null;
  return (
    <div>
      <PageHeader eyebrow="Ressources pédagogiques" icon={BookOpen} title="Guides et circulaires par période"
        subtitle="Contenu réglementaire par période, modifiable par l'équipe (dates limites, consignes locales), imprimable en PDF et diffusable avec horodatage."
        actions={<>
          <Button variant={edition ? "primary" : "secondary"} icon={edition ? Eye : Pencil} onClick={() => setEdition((v) => !v)}>{edition ? "Terminer l'édition" : "Mode édition"}</Button>
          <Button variant="secondary" icon={Printer} onClick={() => window.print()}>Imprimer / PDF</Button>
          <Button icon={Megaphone} onClick={() => { setCible(CIBLES[tab][0]); setDiff(true); }}>Diffuser</Button>
        </>} />
      <Tabs active={tab} onChange={(t) => setTab(t)} tabs={[
        { id: "DCG1", label: "DCG 1" }, { id: "DCG2", label: "DCG 2" }, { id: "DCG3", label: "DCG 3" }, { id: "TUTEUR", label: "Livret du tuteur en entreprise" },
      ]} />
      <GuideView guide={guide} edition={edition} />
      <Modal open={diff} onClose={() => setDiff(false)} title={`Diffuser « ${guide.titre} »`}
        footer={<><Button variant="secondary" onClick={() => setDiff(false)}>Annuler</Button><Button icon={Megaphone} onClick={() => { actions.diffuserGuide(guide.id, cible, "Claire Morel"); toast(`Guide diffusé à : ${cible}`); setDiff(false); }}>Diffuser maintenant</Button></>}>
        <Field label="Destinataires" hint="La diffusion est horodatée et tracée dans l'historique du guide (envoi simulé en mode démo).">
          <Select value={cible} onChange={(e) => setCible(e.target.value)}>{CIBLES[tab].map((c) => <option key={c}>{c}</option>)}</Select>
        </Field>
      </Modal>
    </div>
  );
}
