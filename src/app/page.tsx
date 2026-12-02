"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getState } from "@/lib/store";
import { PiedLegal } from "@/components/PagePublique";

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    const r = getState().session.role;
    router.replace(r === "equipe" ? "/equipe" : r === "etudiant" ? "/etudiant" : "/tuteur");
  }, [router]);
  // Contenu présent dans le HTML servi : nom, objet et liens légaux lisibles même sans JavaScript
  return (
    <div className="p-8">
      <h1 className="font-display text-lg font-bold text-nuit-900">SupStage — suivi des stages de l&apos;UE 13 du DCG</h1>
      <p className="mt-1 text-sm text-slate-500">Plateforme des équipes pédagogiques, des étudiants et des tuteurs d&apos;entreprise. Chargement…</p>
      <PiedLegal className="mt-6 px-0 text-left" />
    </div>
  );
}
