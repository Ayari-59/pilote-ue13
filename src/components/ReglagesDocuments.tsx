"use client";
import { useEffect, useState } from "react";
import { HardDrive, Link2, Cloud, ShieldCheck } from "lucide-react";
import { clientBase, majEtabCourant, useStatutCloud } from "@/lib/cloud";
import { usageStockage } from "@/lib/documents";
import { servicesDisponibles, type ServiceCloud } from "@/lib/selecteurs";
import { Badge, Card, ProgressBar, toast, cx } from "./ui";
import { useAppState } from "@/lib/store";
import { parametresDe } from "@/lib/rules";

const declares = servicesDisponibles();
const OPTIONS: { id: string; titre: string; detail: string; dispo: boolean }[] = [
  { id: "nuage", titre: "Nuage apps.education.fr", detail: "Chacun dépose son fichier (PDF, JPEG, PNG, 20 Mo max.) depuis son ordinateur ou son téléphone ; SupStage le range dans le Nuage de l'enseignant référent, sans quota SupStage ni compte pour les étudiants.", dispo: true },
  { id: "google_drive", titre: "Google Drive", detail: "Aucun fichier stocké : chacun choisit son document dans son Google Drive, le lien de partage est récupéré automatiquement.", dispo: declares.includes("google_drive" as ServiceCloud) },
  { id: "supabase", titre: "Stockage intégré", detail: "Fichiers déposés dans l'application : PDF, JPEG ou PNG, 5 Mo max., dans la limite du quota. Un lien de partage reste possible.", dispo: true },
  { id: "lien", titre: "Liens de partage uniquement", detail: "Aucun fichier stocké : chacun colle le lien de son document (Drive, OneDrive, Dropbox, Moodle…).", dispo: true },
  { id: "onedrive", titre: "OneDrive / Teams", detail: "Aucun fichier stocké : choix du document dans OneDrive ou SharePoint/Teams (compte de l'établissement), lien de partage créé automatiquement.", dispo: declares.includes("onedrive" as ServiceCloud) },
  { id: "dropbox", titre: "Dropbox", detail: "Aucun fichier stocké : choix du document dans Dropbox, lien de partage récupéré automatiquement.", dispo: declares.includes("dropbox" as ServiceCloud) },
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
    const sb = clientBase(); if (!sb || id === etab.stockage) return;
    const { error } = await sb.from("ue13_etablissements").update({ stockage: id }).eq("id", etab.id);
    if (error) { toast(`Réglage refusé : ${error.message}`, "error"); return; }
    majEtabCourant({ stockage: id }); toast("Mode de dépôt des documents mis à jour");
  };
  return (
    <Card title="Documents de l'établissement" icon={HardDrive} className="mb-5"
      actions={etab.stockage === "nuage" ? undefined : <Badge tone={pct >= 100 ? "rose" : pct >= 80 ? "amber" : "emerald"}>{usage === null ? "…" : `${(usage / 1024 / 1024).toFixed(1)} Mo / ${etab.quota_mo} Mo`}</Badge>}>
      {/* En haut : les deux modes prioritaires (Nuage recommandé, Google Drive), en grand ; en bas : les autres */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
        {OPTIONS.filter((o) => o.id !== "dropbox" || o.dispo).map((o, i, liste) => (
          <button key={o.id} type="button" disabled={!o.dispo} onClick={() => void choisir(o.id)}
            className={cx("rounded-lg p-3 text-left ring-1 transition disabled:cursor-not-allowed disabled:opacity-60",
              i < 2 ? "lg:col-span-3" : liste.length - 2 === 3 ? "lg:col-span-2" : "lg:col-span-3",
              // tablette (2 colonnes) : une dernière carte seule prend toute la largeur
              i === liste.length - 1 && liste.length % 2 === 1 && "sm:col-span-2",
              etab.stockage === o.id ? "bg-indigo-50 ring-2 ring-indigo-500" : o.id === "nuage" ? "ring-2 ring-emerald-400 hover:bg-slate-50" : "ring-slate-200 hover:bg-slate-50")}>
            <p className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
              {o.id === "supabase" ? <HardDrive className="h-4 w-4" /> : o.id === "lien" ? <Link2 className="h-4 w-4" /> : <Cloud className="h-4 w-4" />}{o.titre}
            </p>
            {o.id === "nuage" && <Badge tone="emerald" icon={ShieldCheck} className="mt-1">Recommandé</Badge>}
            <p className="mt-1 text-xs text-slate-600">{o.detail}</p>
            {!o.dispo && <Badge className="mt-2">Bientôt</Badge>}
          </button>
        ))}
      </div>
      {etab.stockage === "nuage" && <InfoNuage />}
      {["google_drive", "onedrive", "dropbox"].includes(etab.stockage) && (
        <p className="mt-4 text-xs text-slate-600">Les documents restent dans l&apos;espace de chacun : l&apos;application ne garde que le lien. Demandez aux élèves de partager leurs fichiers avec l&apos;équipe pédagogique (ou « toute personne disposant du lien » au sein de l&apos;établissement). Un lien collé à la main reste possible.</p>
      )}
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

/** Mode Nuage : rappel de l'enseignant référent qui reçoit les documents */
function InfoNuage() {
  const s = useAppState();
  const r = parametresDe(s).rapports;
  const ref = r?.destinataire === "referent" ? s.enseignants.find((x) => x.id === r.referentId) : null;
  return ref
    ? <p className="mt-4 text-xs text-slate-600">Les documents arrivent dans le Nuage de <b>{ref.prenom} {ref.nom}</b>, dossier « SupStage › promo › Documents › NOM Prénom ». L&apos;équipe, l&apos;étudiant et son tuteur en entreprise les ouvrent depuis SupStage. {ref.prenom} {ref.nom} doit avoir relié son Nuage dans la page <b>Cours UE 13</b>.</p>
    : <p className="mt-4 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200">Choisissez ci-dessous, dans « Destinataire des rapports de stage », <b>l&apos;enseignant qui reçoit tous les rapports</b> : c&apos;est dans son Nuage que les documents seront rangés. En attendant, les dépôts de fichiers sont refusés (les liens restent possibles).</p>;
}
