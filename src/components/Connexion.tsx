"use client";
import { useState } from "react";
import { Mail, LogOut, Loader2, AlertTriangle, PlayCircle, CheckCircle2, UserX, Landmark, School, KeyRound, Lock, ShieldCheck, BookOpenCheck, FileText, ArrowRight } from "lucide-react";
import { envoyerLien, verifierCode, deconnexion, choisirDemo, choisirEtablissement, type StatutCloud } from "@/lib/cloud";
import { Button, cx } from "./ui";
import { Pictogramme, NomMarque } from "./Logo";
import { PiedLegal } from "./PagePublique";
import { FondAurore, TraceParcours } from "./Aurore";

const GARANTIES = [
  { icone: Lock, texte: "Connexion sans mot de passe" },
  { icone: ShieldCheck, texte: "Accès réservé aux comptes de l'établissement" },
  { icone: BookOpenCheck, texte: "Référentiel DCG, session 2027" },
];

/** Notifications d'exemple qui flottent autour de la carte (décor, sans données réelles) */
function Notification({ icone: Icone, titre, texte, teinte, className, delai = 0 }: { icone: typeof Lock; titre: string; texte: string; teinte: string; className: string; delai?: number }) {
  return (
    <div aria-hidden className={cx("aurore-flotte pointer-events-none absolute z-10 hidden items-center gap-3 rounded-2xl bg-white/95 px-4 py-3 text-nuit-900 shadow-[0_20px_40px_-18px_rgba(0,0,0,0.6)] xl:flex", className)} style={{ animationDelay: `${delai}s` }}>
      <span className={cx("flex h-8 w-8 items-center justify-center rounded-[10px]", teinte)}><Icone className="h-[17px] w-[17px]" strokeWidth={2.4} /></span>
      <span><span className="block text-[13px] font-bold">{titre}</span><span className="block text-xs text-slate-600">{texte}</span></span>
    </div>
  );
}

// Direction « Aurore » (04/12/2026) : plein écran marine animé, accroche à gauche, carte de connexion à droite
function Cadre({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#0A1830] text-white">
      <FondAurore espace="connexion" />
      <header role="banner" className="relative flex items-center gap-3 px-5 pt-6 sm:px-10 lg:px-16 lg:pt-9">
        <Pictogramme taille={40} sombre />
        <div className="leading-tight">
          <p className="text-lg"><NomMarque sombre /></p>
          <p className="text-xs text-slate-300">Suivi de stage · DCG UE 13 Communication professionnelle</p>
        </div>
      </header>

      <main className="relative mx-auto grid w-full max-w-[1400px] flex-1 items-center gap-10 px-5 py-8 sm:px-10 lg:grid-cols-[minmax(0,1fr)_26.5rem] lg:gap-16 lg:px-16 lg:py-6">
        <section aria-label="Présentation de SupStage" className="aurore-entree min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] py-1.5 pl-1.5 pr-3.5 text-[13px] font-semibold text-slate-100 ring-1 ring-white/15">
            <span className="rounded-full bg-jalon-300 px-2.5 py-0.5 font-bold text-nuit-950">DCG</span>Conforme à la réforme, session 2027
          </p>
          <h2 className="mt-6 max-w-[42rem] font-display text-[2.1rem] font-extrabold leading-[1.06] tracking-[-0.03em] sm:text-5xl xl:text-[3.6rem]">
            Chaque stage suivi, de la première candidature à la{" "}
            <span className="bg-gradient-to-r from-jalon-300 to-[#8fd9ff] bg-clip-text text-transparent">soutenance</span>.
          </h2>
          <p className="mt-5 max-w-[36rem] text-base leading-relaxed text-slate-300 sm:text-[19px]">
            Équipe pédagogique, étudiants et tuteurs entreprise partagent le même parcours, sans tableur ni relance oubliée.
          </p>
          <div className="mt-12 hidden pr-6 lg:block"><TraceParcours /></div>
        </section>

        <div className="relative w-full max-w-[26.5rem] justify-self-center lg:justify-self-end">
          <Notification icone={CheckCircle2} titre="Convention signée" texte="par le tuteur entreprise" teinte="bg-jalon-50 text-jalon-700" className="-left-14 -top-12" />
          <div className="aurore-entree rounded-3xl bg-white p-6 text-slate-800 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.75),0_0_0_1px_rgba(255,255,255,0.14)] sm:p-9" style={{ animationDelay: ".15s" }}>{children}</div>
          <Notification icone={FileText} titre="Rapport déposé · Partie 1" texte="dans les limites de pages" teinte="bg-iris-50 text-iris-700" className="-bottom-10 -right-10" delai={1.2} />
        </div>
      </main>

      <div className="relative border-t border-white/10 px-5 pt-5 sm:px-10 lg:px-16">
        <section aria-label="Garanties">
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-slate-300 lg:justify-start">
            {GARANTIES.map((g) => <li key={g.texte} className="flex items-center gap-1.5"><g.icone className="h-3.5 w-3.5 text-jalon-300" />{g.texte}</li>)}
          </ul>
        </section>
        <PiedLegal sombre className="mt-3 pb-5 lg:text-left [&_nav]:lg:justify-start" />
      </div>
    </div>
  );
}

// Lien discret : la démonstration ne doit pas concurrencer la vraie connexion
const LienDemo = () => (
  <p className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
    Découvrir SupStage sans compte ?{" "}
    <button type="button" onClick={() => choisirDemo(true)} className="inline-flex items-center gap-1 rounded font-medium text-indigo-700 underline-offset-2 hover:underline">
      <PlayCircle className="h-3.5 w-3.5" /> Voir la démonstration
    </button>{" "}
    (données fictives)
  </p>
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
          <label className="mt-6 block text-sm font-semibold text-slate-700" htmlFor="code">Code à 6 chiffres</label>
          <input id="code" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="mt-1.5 h-14 w-full rounded-lg border border-slate-300 px-3.5 text-center font-mono text-2xl tracking-[0.5em] shadow-[0_1px_2px_rgba(15,34,64,0.04)] focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100" placeholder="••••••" />
          {erreur && <p className="mt-2 text-sm text-rose-600">{erreur}</p>}
          <Button type="submit" className="mt-4 w-full !h-11" icon={verif ? Loader2 : KeyRound} disabled={verif || code.length < 6}>
            {verif ? "Vérification…" : "Se connecter avec le code"}
          </Button>
          <button type="button" onClick={() => { setEnvoi("idle"); setCode(""); setErreur(null); }} className="mt-4 text-sm text-indigo-600 hover:underline">Changer d&apos;adresse ou renvoyer un e-mail</button>
        </form>
      ) : (
        <form onSubmit={envoyer}>
          <h1 className="font-display text-[1.75rem] font-extrabold leading-tight tracking-[-0.02em] text-nuit-900">Connexion à votre espace</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">Enseignants, étudiants et tuteurs : saisissez l&apos;adresse e-mail enregistrée par l&apos;établissement. Vous recevrez un lien et un code de connexion.</p>
          <label className="mt-6 block text-sm font-semibold text-slate-700" htmlFor="email">Adresse e-mail</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base shadow-[0_1px_2px_rgba(15,34,64,0.04)] transition hover:border-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100" placeholder="prenom.nom@exemple.fr" />
          {(erreur ?? (statut.etat === "deconnecte" ? statut.message : null)) && <p className="mt-2 text-sm text-rose-600">{erreur ?? (statut.etat === "deconnecte" ? statut.message : null)}</p>}
          <Button type="submit" className="aurore-reflet mt-5 w-full !h-12 !bg-gradient-to-r from-indigo-600 to-jalon-600 text-[15px] shadow-[0_12px_30px_-10px_rgba(19,163,143,0.7)] hover:brightness-110" icon={envoi === "cours" ? Loader2 : Mail} disabled={envoi === "cours"}>
            {envoi === "cours" ? "Envoi…" : <span className="inline-flex items-center gap-2">Recevoir mon lien et mon code <ArrowRight className="h-4 w-4" /></span>}
          </Button>
        </form>
      )}
      <LienDemo />
    </Cadre>
  );
}
