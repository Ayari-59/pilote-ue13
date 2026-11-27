"use client";
import { useEffect, useState } from "react";
import { HardDrive, Link2, Cloud } from "lucide-react";
import { clientSupabase, majEtabCourant, useStatutCloud } from "@/lib/cloud";
import { usageStockage } from "@/lib/documents";
import { Badge, Card, ProgressBar, toast, cx } from "./ui";

const OPTIONS: { id: string; titre: string; detail: string; dispo: boolean }[] = [
  { id: "supabase", titre: "Stockage intégré", detail: "Fichiers déposés dans l'application : PDF, JPEG ou PNG, 5 Mo max., dans la limite du quota. Un lien de partage reste possible.", dispo: true },
  { id: "lien", titre: "Liens de partage uniquement", detail: "Aucun fichier stocké : chacun colle le lien de son document (Drive, OneDrive, Dropbox, Moodle…).", dispo: true },
  { id: "google_drive", titre: "Google Drive", detail: "Dépôt direct dans le Drive de l'établissement.", dispo: false },
  { id: "onedrive", titre: "OneDrive / Teams", detail: "Dépôt direct dans le OneDrive ou l'équipe Teams de l'établissement.", dispo: false },
  { id: "dropbox", titre: "Dropbox", detail: "Dépôt direct dans le Dropbox de l'établissement.", dispo: false },
];

/** Réglage du mode de dépôt des documents et jauge du quota (administrateur d'établissement) */
export function ReglagesDocuments() {
  const cloud = useStatutCloud();
  const [usage, setUsage] = useState<number | null>(null);
  const etab = cloud.etat === "pret" ? cloud.etab : null;
  useEffect(() => { if (etab) void usageStockage().then(setUsage); }, [etab]);
  if (!etab) return null;
  const quota = etab.quota_mo * 1024 * 1024;
  const pct = quota ? Math.round(((usage ?? 0) / quota) * 100) : 100;
  const choisir = async (id: string) => {
    const sb = clientSupabase(); if (!sb || id === etab.stockage) return;
    const { error } = await sb.from("ue13_etablissements").update({ stockage: id }).eq("id", etab.id);
    if (error) { toast(`Réglage refusé : ${error.message}`, "error"); return; }
    majEtabCourant({ stockage: id }); toast("Mode de dépôt des documents mis à jour");
  };
  return (
    <Card title="Documents de l'établissement" icon={HardDrive} className="mb-5"
      actions={<Badge tone={pct >= 100 ? "rose" : pct >= 80 ? "amber" : "emerald"}>{usage === null ? "…" : `${(usage / 1024 / 1024).toFixed(1)} Mo / ${etab.quota_mo} Mo`}</Badge>}>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {OPTIONS.map((o) => (
          <button key={o.id} type="button" disabled={!o.dispo} onClick={() => void choisir(o.id)}
            className={cx("rounded-lg p-3 text-left ring-1 transition disabled:cursor-not-allowed disabled:opacity-60",
              etab.stockage === o.id ? "bg-indigo-50 ring-2 ring-indigo-500" : "ring-slate-200 hover:bg-slate-50")}>
            <p className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
              {o.id === "supabase" ? <HardDrive className="h-4 w-4" /> : o.id === "lien" ? <Link2 className="h-4 w-4" /> : <Cloud className="h-4 w-4" />}{o.titre}
            </p>
            <p className="mt-1 text-xs text-slate-600">{o.detail}</p>
            {!o.dispo && <Badge className="mt-2">Bientôt</Badge>}
          </button>
        ))}
      </div>
      {etab.stockage === "supabase" && (
        <div className="mt-4">
          <ProgressBar value={Math.min(pct, 100)} max={100} tone={pct >= 100 ? "rose" : pct >= 80 ? "amber" : "emerald"} label={`Espace utilisé : ${pct} % du quota`} />
          {pct >= 80 && <p className="mt-1 text-xs text-amber-700">{pct >= 100 ? "Quota atteint : les nouveaux dépôts de fichiers sont refusés (les liens restent possibles)." : "Attention : plus de 80 % du quota est utilisé."} Le quota est fixé par l&apos;administrateur de la plateforme.</p>}
          <p className="mt-1 text-xs text-slate-500">Seules la dernière version du CV, de la lettre et de chaque version du rapport (V1, V2, définitive) sont conservées. Les cours et supports volumineux se partagent par lien dans les guides.</p>
        </div>
      )}
    </Card>
  );
}
