"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Link2, ShieldAlert } from "lucide-react";
import { actions } from "@/lib/store";
import { Callout } from "@/components/ui";

export default function MagicLink() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const [ko, setKo] = useState(false);
  useEffect(() => {
    if (actions.connexionMagicLink(token)) router.replace("/tuteur");
    else setKo(true);
  }, [token, router]);
  return (
    <div className="mx-auto mt-16 max-w-md">
      {ko ? <Callout tone="rose" icon={ShieldAlert} title="Lien invalide ou révoqué">Ce lien de connexion n&apos;est plus valide. Contactez l&apos;équipe pédagogique pour en recevoir un nouveau.</Callout>
        : <Callout icon={Link2} title="Connexion sécurisée en cours…">Vérification de votre lien d&apos;accès tuteur.</Callout>}
    </div>
  );
}
