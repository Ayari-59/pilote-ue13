"use client";
import { actions, useAppState } from "@/lib/store";
import { Modal, toast, Callout } from "@/components/ui";
import { FicheObservationView, ValidationControl } from "@/components/shared";

/** Consultation et validation de la fiche d'observation du stage DCG 1 (pages Parcours DCG 1 et DCG 2) */
export function FicheObservationModal({ etudiantId, onClose }: { etudiantId: string | null; onClose: () => void }) {
  const s = useAppState();
  const e = s.etudiants.find((x) => x.id === etudiantId);
  if (!e) return null;
  return (
    <Modal open onClose={onClose} size="lg" title={`Fiche d'observation Com. Pro — ${e.prenom} ${e.nom}`}>
      <Callout title="Passerelle vers la Partie 2">Fiche commencée pendant le stage de DCG 1, finie et déposée à la rentrée de DCG 2. Une fois validée, elle sert de base à la Partie 2 du rapport (≤ 4 pages).</Callout>
      <div className="mt-4"><FicheObservationView fiche={e.ficheObservation} /></div>
      <div className="mt-4 border-t border-slate-100 pt-4">
        <ValidationControl statut={e.ficheObservation.statut} commentaire={e.ficheObservation.commentaire}
          onValidate={(st, c) => { actions.validerFiche(e.id, st, c); toast(`Fiche : ${st}`); if (st === "Validé") onClose(); }} />
      </div>
    </Modal>
  );
}
