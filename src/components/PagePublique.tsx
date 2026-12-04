// Gabarit des pages publiques (confidentialité, mentions légales) : rendu côté serveur, lisible sans
// connexion ni JavaScript — exigence de Google pour l'écran de consentement OAuth.
// Volontairement sans import de composants « use client » (ui.tsx, Logo.tsx).
import Link from "next/link";
import type { ReactNode } from "react";

/** Informations légales de l'éditeur : à compléter avant la mise en ligne (voir docs/google-oauth.md). */
export const EDITEUR = {
  // TODO éditeur : remplacer « en cours de mise à jour » par les vraies informations
  nom: "SupStage (coordonnées de l'éditeur en cours de mise à jour)",
  statut: "en cours de mise à jour",
  adresse: "en cours de mise à jour",
  siret: "en cours de mise à jour",
  directeurPublication: "en cours de mise à jour",
  contact: "contact@supstage.fr",
};

export const MAJ_LEGALE = "2 décembre 2026";

export const LIENS_LEGAUX = [
  { href: "/confidentialite", label: "Confidentialité" },
  { href: "/mentions-legales", label: "Mentions légales" },
];

const TRACE_S = "M30.5 15.5c-1.5-2-4-3.2-7-3.2-4.3 0-7.3 2.3-7.3 5.6 0 3.4 2.9 4.7 7 5.7 4.2 1 7.1 2.3 7.1 5.9 0 3.5-3.2 5.9-7.6 5.9-3.4 0-6.2-1.3-7.8-3.5";

export function PagePublique({ titre, intro, children }: { titre: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f4f4f0] text-slate-800">
      <header className="bg-nuit-900 text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3" aria-label="SupStage, accueil">
            <svg width="36" height="36" viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
              <rect width="48" height="48" rx="13" fill="#1D4F91" />
              <path d={TRACE_S} fill="none" stroke="#fff" strokeWidth="5.6" strokeLinecap="round" />
              <circle cx="36" cy="36" r="9" fill="#3FD1BB" stroke="#1D4F91" strokeWidth="2.5" />
              <path d="M31.8 36.2l3 3 5.4-6" fill="none" stroke="#0F2240" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="leading-tight">
              <span className="block font-display text-lg font-extrabold tracking-[-0.01em]">Sup<span className="text-jalon-300">Stage</span></span>
              <span className="block text-xs text-slate-400">Suivi de stage · DCG UE 13</span>
            </span>
          </Link>
          <Link href="/" className="rounded-lg bg-white/10 px-3 py-1.5 text-sm font-medium hover:bg-white/20">Se connecter</Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-3xl font-extrabold tracking-[-0.02em] text-nuit-900">{titre}</h1>
        <p className="mt-2 text-sm text-slate-500">Dernière mise à jour : {MAJ_LEGALE}</p>
        {intro && <div className="mt-6 text-[15px] leading-relaxed text-slate-700">{intro}</div>}
        <div className="texte-legal mt-8 space-y-8 rounded-2xl border border-slate-200/70 bg-white p-6 text-[15px] leading-relaxed sm:p-8">{children}</div>
      </main>

      <PiedLegal />
    </div>
  );
}

export function Section({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-bold text-nuit-900">{titre}</h2>
      {children}
    </section>
  );
}

/** Pied de page commun : réutilisé sur l'écran de connexion et dans l'application. */
export function PiedLegal({ className = "", sombre = false }: { className?: string; sombre?: boolean }) {
  return (
    <footer className={`px-4 pb-8 text-center text-xs ${sombre ? "text-slate-300 [&_a:hover]:text-white" : "text-slate-500"} ${className}`}>
      <nav aria-label="Informations légales" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        <span>© 2026 SupStage</span>
        {LIENS_LEGAUX.map((l) => <Link key={l.href} href={l.href} className="underline-offset-2 hover:text-slate-700 hover:underline">{l.label}</Link>)}
        <a href="mailto:contact@supstage.fr" className="underline-offset-2 hover:text-slate-700 hover:underline">contact@supstage.fr</a>
      </nav>
    </footer>
  );
}
