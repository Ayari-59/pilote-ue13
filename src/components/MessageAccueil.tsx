"use client";
import { Megaphone } from "lucide-react";
import { useAppState } from "@/lib/store";
import { identiteDe, parametresDe } from "@/lib/rules";
import { Callout } from "./ui";

/** Message de l'établissement en tête de l'espace étudiant ou tuteur (Réglages › Textes) */
export function MessageAccueil({ public: cible }: { public: "etudiant" | "tuteur" }) {
  const s = useAppState();
  const t = parametresDe(s).textes?.[cible === "etudiant" ? "accueilEtudiant" : "accueilTuteur"]?.trim();
  if (!t) return null;
  const nom = identiteDe(s).nom;
  return (
    <div className="mb-5" data-message-accueil>
      <Callout icon={Megaphone} title={nom ? `Message de ${nom}` : "Message de l'établissement"}>
        {t.split("\n").map((l, i) => <span key={i} className="block min-h-[0.75em]">{l}</span>)}
      </Callout>
    </div>
  );
}
