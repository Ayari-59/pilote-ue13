"use client";
import { useState } from "react";
import { Mail, LogOut, Loader2, AlertTriangle, PlayCircle, CheckCircle2, UserX, Landmark, School, KeyRound, Lock, ShieldCheck, BookOpenCheck } from "lucide-react";
import { envoyerLien, verifierCode, deconnexion, choisirDemo, choisirEtablissement, type StatutCloud } from "@/lib/cloud";
import { Button, cx } from "./ui";
import { Pictogramme, NomMarque } from "./Logo";
import { PiedLegal } from "./PagePublique";

// Les trois jalons du logo racontent le parcours suivi par l'application
const JALONS = [
  { titre: "Candidatures & conventions", texte: "CV, lettres, démarches, puis circuit de signature élève, tuteur et établissement." },
  { titre: "Stages & encadrement", texte: "8 semaines suivies du DCG 1 au DCG 3, attestations, visites et tutorats répartis équitablement." },
  { titre: "Rapport & soutenance", texte: "Plan guidé, dépôts successifs, contrôles de conformité et dossier prêt pour l'inscription." },
];

const GARANTIES = [
  { icone: Lock, texte: "Connexion sans mot de passe" },
  { icone: ShieldCheck, texte: "Accès réservé aux comptes de l'établissement" },
  { icone: BookOpenCheck, texte: "Référentiel DCG, session 2027" },
];

function Cadre({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-[#f4f4f0]">
      <aside aria-label="Présentation de SupStage" className="relative hidden w-[44%] max-w-[640px] flex-col justify-between overflow-hidden bg-nuit-900 px-12 py-11 text-white lg:flex">
        {/* Trame discrète + tracé du S en filigrane */}
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_at_70%_30%,black,transparent_70%)]" />
        <svg aria-hidden viewBox="0 0 48 48" className="pointer-events-none absolute -bottom-40 -right-40 h-[520px] w-[520px] opacity-[0.045]">
          <path d="M30.5 15.5c-1.5-2-4-3.2-7-3.2-4.3 0-7.3 2.3-7.3 5.6 0 3.4 2.9 4.7 7 5.7 4.2 1 7.1 2.3 7.1 5.9 0 3.5-3.2 5.9-7.6 5.9-3.4 0-6.2-1.3-7.8-3.5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
        <div className="relative flex items-center gap-3">
          <Pictogramme taille={40} sombre />
          <div className="leading-tight">
            <p className="text-lg"><NomMarque sombre /></p>
            <p className="text-xs text-slate-400">Suivi de stage · DCG UE 13 Communication professionnelle</p>
          </div>
        </div>

        <div className="relative max-w-[32rem]">
          <p className="text-surtitre font-semibold uppercase text-jalon-300">Plateforme de l&apos;équipe pédagogique</p>
          <h2 className="mt-3 font-display text-[2.3rem] font-extrabold leading-[1.12] tracking-[-0.025em]">Le suivi de l&apos;UE 13, <span className="text-jalon-300">de la première candidature à la soutenance.</span></h2>
          <ol className="mt-7 grid grid-cols-3 gap-3">
            {JALONS.map((j, i) => (
              <li key={j.titre} className="rounded-xl bg-white/[0.06] p-3 ring-1 ring-white/10">
                <span className="font-display text-xs font-bold text-jalon-300">0{i + 1}</span>
                <p className="mt-1 text-[13px] font-semibold leading-snug text-white">{j.titre}</p>
              </li>
            ))}
          </ol>
          <ApercuProduit />
        </div>

        <ul className="relative flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-6 text-xs text-slate-400">
          {GARANTIES.map((g) => <li key={g.texte} className="flex items-center gap-1.5"><g.icone className="h-3.5 w-3.5 text-jalon-300" />{g.texte}</li>)}
        </ul>
      </aside>

      <main className="flex flex-1 flex-col px-4 py-8 sm:px-8">
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-[26rem]">
            <div className="relative mb-6 overflow-hidden rounded-2xl bg-nuit-900 p-5 text-white lg:hidden">
              <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-jalon-500/25 blur-2xl" />
              <div className="relative flex items-center gap-3">
                <Pictogramme taille={40} sombre />
                <div className="leading-tight">
                  <p className="text-lg"><NomMarque sombre /></p>
                  <p className="text-xs text-slate-400">Suivi de stage · DCG UE 13</p>
                </div>
              </div>
              <p className="relative mt-4 font-display text-xl font-extrabold leading-snug tracking-[-0.02em]">Le suivi de l&apos;UE 13, <span className="text-jalon-300">de la candidature à la soutenance.</span></p>
            </div>
            <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-flottant sm:p-8">{children}</div>
            <ul className="mt-6 space-y-1.5 text-xs text-slate-500 lg:hidden">
              {GARANTIES.map((g) => <li key={g.texte} className="flex items-center gap-1.5"><g.icone className="h-3.5 w-3.5 text-jalon-500" />{g.texte}</li>)}
            </ul>
          </div>
        </div>
        <p className="mt-8 text-center text-xs text-slate-500">SupStage · Équipe pédagogique, étudiants et tuteurs entreprise</p>
        <PiedLegal className="mt-2 pb-0" />
      </main>
    </div>
  );
}

/** Aperçu illustratif de l'application (valeurs d'exemple), pour la page de connexion */
function ApercuProduit() {
  const segs = [{ v: 17, c: "#13A38F" }, { v: 2, c: "#F2A93B" }, { v: 1, c: "#E8604C" }];
  const total = 20; const r = 26; const C = 2 * Math.PI * r; let cumul = 0;
  return (
    <div aria-hidden className="relative mt-7 rounded-2xl bg-white p-4 text-slate-800 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)]">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Aperçu · tableau de bord</p>
        <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[11px] font-semibold text-rose-600 ring-1 ring-inset ring-rose-100">3 actions bloquantes</span>
      </div>
      <div className="mt-3 flex items-center gap-4">
        <div className="relative h-[68px] w-[68px] shrink-0">
          <svg viewBox="0 0 68 68" className="-rotate-90">
            <circle cx="34" cy="34" r={r} fill="none" stroke="#EEF1F5" strokeWidth="9" />
            {segs.map((x) => { const l = (x.v / total) * C; const el = <circle key={x.c} cx="34" cy="34" r={r} fill="none" stroke={x.c} strokeWidth="9" strokeDasharray={`${l - 2} ${C}`} strokeDashoffset={-cumul} />; cumul += l; return el; })}
          </svg>
          <span className="absolute inset-0 flex items-center justify-center font-display text-sm font-extrabold">85%</span>
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          {[["Partie 1 validée", 75, "#1D4F91"], ["Partie 2 validée", 50, "#5B9BD5"], ["Version définitive", 30, "#13A38F"]].map(([l, w, c]) => (
            <div key={l as string}>
              <div className="flex justify-between text-xs"><span className="text-slate-600">{l}</span><span className="font-semibold">{w} %</span></div>
              <div className="mt-0.5 h-1.5 rounded-full bg-[#EEF1F5]"><div className="h-full rounded-full" style={{ width: `${w}%`, background: c as string }} /></div>
            </div>
          ))}
        </div>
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
          <h1 className="text-[1.6rem] font-bold leading-tight tracking-[-0.02em] text-slate-900">Connexion à votre espace</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">Enseignants, étudiants et tuteurs : saisissez l&apos;adresse e-mail enregistrée par l&apos;établissement. Vous recevrez un lien et un code de connexion.</p>
          <label className="mt-6 block text-sm font-semibold text-slate-700" htmlFor="email">Adresse e-mail</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm shadow-[0_1px_2px_rgba(15,34,64,0.04)] transition hover:border-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100" placeholder="prenom.nom@exemple.fr" />
          {(erreur ?? (statut.etat === "deconnecte" ? statut.message : null)) && <p className="mt-2 text-sm text-rose-600">{erreur ?? (statut.etat === "deconnecte" ? statut.message : null)}</p>}
          <Button type="submit" className="mt-5 w-full !h-11" icon={envoi === "cours" ? Loader2 : Mail} disabled={envoi === "cours"}>
            {envoi === "cours" ? "Envoi…" : "Recevoir mon lien et mon code"}
          </Button>
        </form>
      )}
      <LienDemo />
    </Cadre>
  );
}
