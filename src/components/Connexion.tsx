"use client";
import { useState } from "react";
import { Mail, LogOut, Loader2, AlertTriangle, PlayCircle, CheckCircle2, UserX, Landmark, School, KeyRound } from "lucide-react";
import { envoyerLien, verifierCode, deconnexion, choisirDemo, choisirEtablissement, type StatutCloud } from "@/lib/cloud";
import { Button, cx } from "./ui";

const ATOUTS = [
  { titre: "Suivi pluriannuel", texte: "Du DCG 1 au DCG 3 : candidatures, stages, 8 semaines, rapport et soutenance." },
  { titre: "Conventions et attestations", texte: "Circuit de signature élève, tuteur, établissement, avec alertes automatiques." },
  { titre: "Visites et tutorats", texte: "Répartition équitable entre professeurs, consignes et comptes rendus." },
];

function Logo({ grand }: { grand?: boolean }) {
  return (
    <div className={cx("font-display flex items-center justify-center rounded-xl bg-gradient-to-br from-indigo-400 to-indigo-700 font-extrabold text-white shadow-lg shadow-indigo-900/30 ring-1 ring-white/10", grand ? "h-12 w-12 text-base" : "h-10 w-10 text-sm")}>13</div>
  );
}

function Cadre({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-[#f5f7fb]">
      <div className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-gradient-to-br from-nuit-900 via-nuit-850 to-indigo-950 p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-sky-400/10 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <Logo grand />
          <div>
            <p className="font-display text-lg font-bold tracking-[-0.01em]">Pilotage UE 13</p>
            <p className="text-xs text-slate-400">DCG · Communication professionnelle · Session 2027</p>
          </div>
        </div>
        <div className="relative max-w-md">
          <h2 className="font-display text-3xl font-bold leading-tight tracking-[-0.01em]">Toute l&apos;UE 13, de la première candidature à la soutenance.</h2>
          <ul className="mt-8 space-y-5">
            {ATOUTS.map((a) => (
              <li key={a.titre} className="flex gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-indigo-300" />
                <div><p className="font-semibold">{a.titre}</p><p className="text-sm text-slate-400">{a.texte}</p></div>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-slate-500">Équipe pédagogique · Étudiants · Tuteurs entreprise</p>
      </div>
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <Logo />
            <div>
              <p className="font-display font-bold text-slate-900">Pilotage UE 13</p>
              <p className="text-xs text-slate-500">DCG · Communication professionnelle · Session 2027</p>
            </div>
          </div>
          <div className="rounded-2xl bg-white p-7 shadow-carte ring-1 ring-slate-200/80 sm:p-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

const LienDemo = () => (
  <button type="button" onClick={() => choisirDemo(true)} className="mt-6 flex w-full items-center justify-center gap-1.5 border-t border-slate-100 pt-5 text-sm text-slate-500 hover:text-indigo-600">
    <PlayCircle className="h-3.5 w-3.5" /> Voir la démonstration (données fictives)
  </button>
);

export function EcranConnexion({ statut }: { statut: StatutCloud }) {
  const [email, setEmail] = useState("");
  const [envoi, setEnvoi] = useState<"idle" | "cours" | "ok">("idle");
  const [erreur, setErreur] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [verif, setVerif] = useState(false);

  if (statut.etat === "init" || statut.etat === "chargement") {
    return <Cadre><p className="flex items-center gap-2 text-sm text-slate-600"><Loader2 className="h-4 w-4 animate-spin" /> Chargement de vos données…</p></Cadre>;
  }
  if (statut.etat === "erreur") {
    return (
      <Cadre>
        <p className="flex items-center gap-2 font-medium text-rose-700"><AlertTriangle className="h-4 w-4" /> Connexion au serveur impossible</p>
        <p className="mt-2 break-words text-sm text-slate-600">{statut.message}</p>
        <div className="mt-4 flex gap-2">
          <Button onClick={() => window.location.reload()}>Réessayer</Button>
          <Button variant="secondary" icon={LogOut} onClick={() => void deconnexion()}>Se déconnecter</Button>
        </div>
      </Cadre>
    );
  }
  if (statut.etat === "choix-etab") {
    const etabs = [...new Map(statut.etabs.map((e) => [e.etablissement_id, e])).values()];
    const libelle = (t: string, admin: boolean) => t === "enseignant" ? (admin ? "Enseignant · administrateur" : "Enseignant") : t === "etudiant" ? "Étudiant" : "Tuteur entreprise";
    return (
      <Cadre>
        <h1 className="text-lg font-semibold text-slate-900">Choisissez votre établissement</h1>
        <p className="mt-1 text-sm text-slate-600">Votre adresse <strong>{statut.email}</strong> a accès à plusieurs établissements.</p>
        <ul className="mt-4 space-y-2">
          {etabs.map((e) => (
            <li key={e.etablissement_id}>
              <button type="button" onClick={() => choisirEtablissement(e.etablissement_id)}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left ring-1 ring-slate-200 hover:bg-indigo-50 hover:ring-indigo-300">
                <School className="h-5 w-5 text-indigo-500" />
                <span><span className="block text-sm font-medium text-slate-900">{e.etablissement_nom}</span><span className="text-xs text-slate-500">{libelle(e.type, e.admin)}</span></span>
              </button>
            </li>
          ))}
          {statut.superadmin && (
            <li><button type="button" onClick={() => choisirEtablissement(null)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left ring-1 ring-slate-200 hover:bg-slate-50">
              <Landmark className="h-5 w-5 text-slate-500" /><span className="text-sm font-medium text-slate-900">Console plateforme</span>
            </button></li>
          )}
        </ul>
        <Button className="mt-4" variant="ghost" icon={LogOut} onClick={() => void deconnexion()}>Se déconnecter</Button>
      </Cadre>
    );
  }
  if (statut.etat === "sans-compte") {
    return (
      <Cadre>
        <p className="flex items-center gap-2 font-medium text-amber-800"><UserX className="h-4 w-4" /> Aucun accès pour cette adresse</p>
        <p className="mt-2 text-sm text-slate-600">
          Vous êtes connecté avec <strong>{statut.email}</strong>, mais aucun compte actif ne correspond à cette adresse.
          Demandez à l&apos;équipe pédagogique de vous ajouter, ou de vérifier l&apos;adresse enregistrée.
        </p>
        <Button className="mt-4" variant="secondary" icon={LogOut} onClick={() => void deconnexion()}>Utiliser une autre adresse</Button>
      </Cadre>
    );
  }

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { setErreur("Adresse e-mail invalide."); return; }
    setErreur(null); setEnvoi("cours");
    const err = await envoyerLien(email);
    if (err) { setErreur(err); setEnvoi("idle"); } else setEnvoi("ok");
  };

  const valider = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null); setVerif(true);
    const err = await verifierCode(email, code);
    setVerif(false);
    if (err) setErreur(err); // sinon la session s'ouvre et l'écran de chargement prend le relais
  };

  return (
    <Cadre>
      {envoi === "ok" ? (
        <form onSubmit={valider}>
          <p className="flex items-center gap-2 font-medium text-emerald-700"><CheckCircle2 className="h-5 w-5" /> Demande envoyée</p>
          <p className="mt-2 text-sm text-slate-600">
            Si l&apos;adresse <strong>{email.trim()}</strong> est enregistrée par l&apos;établissement, un e-mail de connexion vient de lui être envoyé. Deux possibilités :
            cliquez sur le lien qu&apos;il contient, ou saisissez ci-dessous le code à 6 chiffres (pratique sur téléphone ou si
            l&apos;e-mail est ouvert sur un autre appareil). Pensez à vérifier les courriers indésirables.
          </p>
          <label className="mt-5 block text-sm font-medium text-slate-700" htmlFor="code">Code à 6 chiffres</label>
          <input id="code" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-center font-mono text-xl tracking-[0.5em] focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100" placeholder="••••••" />
          {erreur && <p className="mt-2 text-sm text-rose-600">{erreur}</p>}
          <Button type="submit" className="mt-4 w-full !py-2.5" icon={verif ? Loader2 : KeyRound} disabled={verif || code.length < 6}>
            {verif ? "Vérification…" : "Se connecter avec le code"}
          </Button>
          <button type="button" onClick={() => { setEnvoi("idle"); setCode(""); setErreur(null); }} className="mt-4 text-sm text-indigo-600 hover:underline">Changer d&apos;adresse ou renvoyer un e-mail</button>
        </form>
      ) : (
        <form onSubmit={envoyer}>
          <h1 className="text-2xl font-bold tracking-[-0.01em] text-slate-900">Bienvenue</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">Enseignants, étudiants et tuteurs : saisissez l&apos;adresse e-mail enregistrée par l&apos;établissement. Vous recevrez un lien et un code de connexion, sans mot de passe.</p>
          <label className="mt-5 block text-sm font-medium text-slate-700" htmlFor="email">Adresse e-mail</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100" placeholder="prenom.nom@exemple.fr" />
          {(erreur ?? (statut.etat === "deconnecte" ? statut.message : null)) && <p className="mt-2 text-sm text-rose-600">{erreur ?? (statut.etat === "deconnecte" ? statut.message : null)}</p>}
          <Button type="submit" className="mt-5 w-full !py-2.5" icon={envoi === "cours" ? Loader2 : Mail} disabled={envoi === "cours"}>
            {envoi === "cours" ? "Envoi…" : "Recevoir mon lien et mon code"}
          </Button>
        </form>
      )}
      <LienDemo />
    </Cadre>
  );
}
