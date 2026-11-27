"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getState } from "@/lib/store";

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    const r = getState().session.role;
    router.replace(r === "equipe" ? "/equipe" : r === "etudiant" ? "/etudiant" : "/tuteur");
  }, [router]);
  return <p className="p-8 text-sm text-slate-500">Chargement…</p>;
}
