"use client";
import { AideContextuelle } from "./AideContextuelle";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  LayoutDashboard, Briefcase, FileText, Mic, Scale, Building2, BookOpen, GraduationCap, UserRound,
  Users, RotateCcw, CalendarDays, Landmark, ArrowLeftRight, LogOut, CloudUpload, FileSignature, KeyRound, Upload, Lock, Menu, X, ClipboardList, Link2, MapPin, ShieldCheck, type LucideIcon, Library, ListTree, PenLine, Repeat, ChevronRight, Building, Award, LayoutGrid, BarChart3, SlidersHorizontal, PowerOff } from "lucide-react";
import { actions, resetDemo, useAppState } from "@/lib/store";
import { calculerAlertes, promoLabel, accesDe, moduleDeLaPage, identiteDe } from "@/lib/rules";
import type { AppState, Role } from "@/lib/types";
import { cx, Toaster, useMounted } from "./ui";
import { demarrerCloud, useStatutCloud, rolesAutorises, deconnexion, choisirDemo, connexionConfiguree, useEcrituresEnCours, choisirEtablissement } from "@/lib/cloud";
import { EcranConnexion } from "./Connexion";
import { LIENS_LEGAUX } from "./PagePublique";

/** Pages publiques (lisibles sans compte) : affichées hors de la coquille de l'application. */
const PAGES_PUBLIQUES = LIENS_LEGAUX.map((l) => l.href);
import { Pictogramme, NomMarque } from "./Logo";
import { PageSquelette } from "./donnees";
import { TEINTES, TEINTE_GROUPE, TeinteContexte, teinteIcone, type Teinte } from "@/lib/couleurs";

// Navigation par grandes fonctions. `court` + `mobile` : entrée de la barre du bas sur téléphone.
type ItemNav = { href: string; label: string; icon: LucideIcon; groupe?: string; court?: string; mobile?: boolean };
const NAV: Record<Role, ItemNav[]> = {
  plateforme: [
    { href: "/plateforme", label: "Établissements", icon: Landmark, groupe: "Plateforme", court: "Établissements", mobile: true },
  ],
  admin: [
    { href: "/admin", label: "Utilisateurs et accès", icon: KeyRound, groupe: "Paramètres", court: "Accès", mobile: true },
    { href: "/admin/reglages", label: "Réglages de l'établissement", icon: SlidersHorizontal, court: "Réglages", mobile: true },
    { href: "/admin/import", label: "Import École Directe ou Pronote", icon: Upload, court: "Import", mobile: true },
    { href: "/equipe/calendrier", label: "Calendrier et échéances", icon: CalendarDays, court: "Calendrier", mobile: true },
    { href: "/equipe", label: "Espace équipe pédagogique", icon: LayoutDashboard, groupe: "Accès rapide" },
  ],
  equipe: [
    { href: "/equipe", label: "Tableau de bord", icon: LayoutDashboard, groupe: "Pilotage", court: "Accueil", mobile: true },
    { href: "/equipe/calendrier", label: "Calendrier et échéances", icon: CalendarDays },
    { href: "/equipe/statistiques", label: "Statistiques", icon: BarChart3 },
    { href: "/equipe/etudiants", label: "Tous les étudiants", icon: Users, groupe: "Parcours étudiants", court: "Étudiants", mobile: true },
    { href: "/equipe/dcg1", label: "Parcours DCG 1", icon: Briefcase },
    { href: "/equipe/dcg2", label: "Parcours DCG 2", icon: FileText },
    { href: "/equipe/dcg3", label: "Parcours DCG 3", icon: GraduationCap },
    { href: "/equipe/alternance", label: "Alternants", icon: Repeat },
    { href: "/equipe/entreprises", label: "Entreprises d'accueil", icon: Building, groupe: "Relations entreprises" },
    { href: "/equipe/tuteurs", label: "Tuteurs entreprise", icon: Building2 },
    { href: "/equipe/conventions", label: "Conventions de stage", icon: FileSignature, groupe: "Gestion administrative", court: "Conventions", mobile: true },
    { href: "/equipe/visites", label: "Visites de stage", icon: MapPin, groupe: "Suivi des stages", court: "Visites", mobile: true },
    { href: "/equipe/tutorats", label: "Répartition des tutorats", icon: Scale },
    { href: "/equipe/rapport", label: "Rapports et plan", icon: ListTree, groupe: "Évaluation pédagogique" },
    { href: "/equipe/soutenances", label: "Soutenances blanches", icon: Mic },
    { href: "/equipe/evaluations", label: "Évaluations", icon: Award },
    { href: "/equipe/cours", label: "Cours UE 13", icon: Library, groupe: "Ressources pédagogiques" },
    { href: "/equipe/guides", label: "Guides et circulaires", icon: BookOpen },
  ],
  etudiant: [
    { href: "/etudiant", label: "Mon parcours", icon: ClipboardList, groupe: "Mon espace", court: "Parcours", mobile: true },
    { href: "/etudiant/cours", label: "Mes cours UE 13", icon: Library, court: "Cours", mobile: true },
    { href: "/etudiant/rapport", label: "Mon rapport de stage", icon: PenLine, court: "Rapport", mobile: true },
    { href: "/etudiant/guides", label: "Guides de ma promotion", icon: BookOpen, court: "Guides", mobile: true },
  ],
  tuteur: [
    { href: "/tuteur", label: "Mon stagiaire", icon: UserRound, groupe: "Mon espace", court: "Stagiaire", mobile: true },
    { href: "/tuteur/livret", label: "Livret d'accueil tuteur", icon: BookOpen, court: "Livret", mobile: true },
  ],
};

const ROLES: { id: Role; label: string; short: string; icon: LucideIcon }[] = [
  { id: "plateforme", label: "Plateforme (tous les établissements)", short: "Plateforme", icon: Landmark },
  { id: "admin", label: "Administration", short: "Admin", icon: KeyRound },
  { id: "equipe", label: "Équipe pédagogique", short: "Équipe", icon: Users },
  { id: "etudiant", label: "Portail étudiant", short: "Étudiant", icon: GraduationCap },
  { id: "tuteur", label: "Espace tuteur entreprise", short: "Tuteur", icon: Building2 },
];

const HOME: Record<Role, string> = { plateforme: "/plateforme", admin: "/admin", equipe: "/equipe", etudiant: "/etudiant", tuteur: "/tuteur" };

/** Menu sans les pages des modules désactivés ; l'intitulé de groupe passe à l'élément suivant */
function navVisible(items: ItemNav[], s: AppState): ItemNav[] {
  const out: ItemNav[] = [];
  let groupeEnAttente: string | undefined;
  for (const it of items) {
    if (moduleDeLaPage(s, it.href)) { groupeEnAttente ??= it.groupe; continue; }
    out.push(groupeEnAttente && !it.groupe ? { ...it, groupe: groupeEnAttente } : it);
    groupeEnAttente = undefined;
  }
  return out;
}

export function AppShell({ children }: { children: ReactNode }) {
  const s = useAppState();
  const mounted = useMounted();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const role = s.session.role;
  const cloud = useStatutCloud();
  const ecritures = useEcrituresEnCours();
  const autorises = rolesAutorises(); // null en démonstration
  const connecte = cloud.etat === "pret";

  useEffect(() => { demarrerCloud(); }, []);

  // L'URL fait foi : on aligne le rôle actif sur l'espace consulté
  useEffect(() => {
    if (!mounted || PAGES_PUBLIQUES.includes(pathname)) return;
    const seg = pathname.split("/")[1] as Role | "magic" | "";
    if (autorises) {
      // compte réel : seuls les espaces correspondant au compte sont accessibles
      if (seg === "" || seg === "magic" || !autorises.includes(seg)) { router.replace(HOME[autorises.includes(role) ? role : autorises[0]]); return; }
      if (seg !== role) actions.setRole(seg);
      return;
    }
    if ((seg === "admin" || seg === "equipe" || seg === "etudiant" || seg === "tuteur" || seg === "plateforme") && seg !== role) actions.setRole(seg);
  }, [pathname, mounted, role, autorises, router]);

  useEffect(() => setOpen(false), [pathname]);

  const changerRole = (r: Role) => { actions.setRole(r); router.push(HOME[r]); };
  const nbAlertes = mounted ? calculerAlertes(s).filter((a) => a.gravite === "bloquant").length : 0;
  const etudiant = s.etudiants.find((e) => e.id === s.session.etudiantId);
  const tuteur = s.tuteurs.find((t) => t.id === s.session.tuteurId);
  const bloque = role === "etudiant" && etudiant && !accesDe(s, "etudiant", etudiant.id).actif ? `${etudiant.prenom} ${etudiant.nom}`
    : role === "tuteur" && tuteur && !accesDe(s, "tuteur", tuteur.id).actif ? `${tuteur.prenom} ${tuteur.nom}` : null;

  const nav = navVisible(NAV[role], s);
  const moduleCoupe = mounted ? moduleDeLaPage(s, pathname) : null;
  const identite = identiteDe(s);
  const nomEtab = identite.nom || (connecte ? cloud.etab?.nom : undefined);
  const pageActive = nav.find((item) => (item.href === HOME[role] ? pathname === item.href : pathname.startsWith(item.href)));
  const espace = ROLES.find((r) => r.id === role);
  // Teinte de chaque entrée du menu : celle de son module (groupe) ; dans « Mon espace », celle de l'objet
  const teinteEspace: Teinte = role === "etudiant" ? "jalon" : role === "tuteur" ? "violet" : "bleu";
  const teintes = new Map<ItemNav, Teinte>();
  NAV[role].reduce<string | undefined>((groupe, item) => {
    const g = item.groupe ?? groupe;
    teintes.set(item, g === "Mon espace" || !g ? teinteIcone(item.icon) ?? teinteEspace : TEINTE_GROUPE[g] ?? teinteEspace);
    return g;
  }, undefined);
  // Rubrique de la page active (fil d'Ariane) : le dernier intitulé de groupe qui la précède
  const rubriqueActive = pageActive ? nav.slice(0, nav.indexOf(pageActive) + 1).reverse().find((i) => i.groupe)?.groupe : undefined;
  const contexteTeinte = { module: (pageActive && teintes.get(pageActive)) || teinteEspace, espace: role };
  const enseignantConnecte = connecte ? s.enseignants.find((x) => x.id === cloud.compte?.ref_id) : null;
  const utilisateur: { nom: string; detail: string } | null =
    role === "etudiant" && etudiant ? { nom: `${etudiant.prenom} ${etudiant.nom}`, detail: `Étudiant · ${promoLabel(etudiant.promo)}` }
    : role === "tuteur" && tuteur ? { nom: `${tuteur.prenom} ${tuteur.nom}`, detail: "Tuteur entreprise" }
    : role === "plateforme" ? { nom: connecte ? cloud.email : "Plateforme", detail: "Administration plateforme" }
    : connecte ? { nom: enseignantConnecte ? `${enseignantConnecte.prenom} ${enseignantConnecte.nom}` : cloud.email, detail: cloud.compte?.admin ? "Enseignant · administrateur" : "Enseignant" }
    : { nom: "Claire Morel", detail: role === "admin" ? "Administratrice" : "Coordination pédagogique" };
  const initiales = (utilisateur?.nom ?? "?").split(/[\s.@]+/).filter(Boolean).slice(0, 2).map((m) => m[0]?.toUpperCase()).join("");

  // Titre de l'onglet propre à chaque page (historique, onglets multiples, lecteurs d'écran)
  useEffect(() => {
    if (!mounted) return;
    const page = pageActive?.label ?? espace?.label;
    document.title = page ? `${page} · SupStage` : "SupStage";
  }, [mounted, pageActive, espace]);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-white/[0.06] px-5 py-5">
        <Pictogramme taille={36} sombre />
        <div className="leading-tight">
          <p className="text-[16px]"><NomMarque sombre /></p>
          <p className="mt-0.5 text-xs text-slate-400">Suivi de stage · DCG UE 13</p>
        </div>
      </div>

      {nomEtab && role !== "plateforme" && (
        <div className="mx-4 mt-4 flex items-center gap-2.5 rounded-lg bg-white/[0.04] px-3 py-2 ring-1 ring-white/[0.07]">
          {identite.logo && <img src={identite.logo} alt="" className="h-9 w-9 shrink-0 rounded bg-white object-contain p-0.5" />}
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">Établissement</p>
            <p className="truncate text-sm font-medium text-white" title={nomEtab}>{nomEtab}</p>
          </div>
        </div>
      )}
      {connecte && (new Set(cloud.etabs.map((x) => x.etablissement_id)).size > 1 || (cloud.superadmin && cloud.etabs.length > 0)) && (
        <div className="mx-4 mt-3">
          <label className="mb-1 flex items-center gap-1 px-1 text-xs text-slate-400"><ArrowLeftRight className="h-3 w-3" /> Changer d&apos;établissement</label>
          <select aria-label="Changer d'établissement" value={cloud.etab?.id ?? ""} onChange={(e) => choisirEtablissement(e.target.value || null)}
            className="w-full rounded-lg border-0 bg-white/[0.06] px-2 py-1.5 text-sm text-white ring-1 ring-white/10 focus:ring-indigo-400 [&>*]:text-slate-900">
            {cloud.superadmin && <option value="">— Console plateforme —</option>}
            {[...new Map(cloud.etabs.map((x) => [x.etablissement_id, x.etablissement_nom])).entries()].map(([id, nom]) => <option key={id} value={id}>{nom}</option>)}
          </select>
        </div>
      )}

      {/* Sélecteur de rôle global */}
      <div className="px-4 pt-4">
        <p className="mb-1.5 px-1 text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">Espace</p>
        <div className={cx("grid gap-0.5 rounded-lg bg-black/20 p-0.5 ring-1 ring-white/[0.07]", autorises ? (autorises.length > 2 ? "grid-cols-3" : autorises.length > 1 ? "grid-cols-2" : "grid-cols-1") : "grid-cols-4")}>
          {ROLES.filter((r) => (autorises ? autorises.includes(r.id) : r.id !== "plateforme")).map((r) => (
            <button key={r.id} type="button" title={r.label} onClick={() => changerRole(r.id)}
              className={cx("flex flex-col items-center gap-0.5 rounded-md px-1 py-1.5 text-xs font-medium transition-colors", role === r.id ? "bg-white text-nuit-900 shadow-sm" : "text-slate-400 hover:bg-white/[0.07] hover:text-white")}>
              <r.icon className="h-4 w-4" />{r.short}
            </button>
          ))}
        </div>

        {role === "etudiant" && !autorises && (
          <div className="mt-3">
            <label className="mb-1 block px-1 text-xs text-slate-400">Simuler l&apos;étudiant</label>
            <select aria-label="Simuler l'étudiant" value={s.session.etudiantId} onChange={(e) => actions.setEtudiantCourant(e.target.value)}
              className="w-full rounded-lg border-0 bg-white/[0.06] px-2 py-1.5 text-sm text-white ring-1 ring-white/10 focus:ring-indigo-400 [&>*]:text-slate-900">
              {(["DCG1", "DCG2", "DCG3"] as const).map((p) => (
                <optgroup key={p} label={promoLabel(p)}>
                  {s.etudiants.filter((e) => e.promo === p).map((e) => <option key={e.id} value={e.id}>{e.prenom} {e.nom}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
        )}
        {role === "tuteur" && !autorises && (
          <div className="mt-3">
            <label className="mb-1 flex items-center gap-1 px-1 text-xs text-slate-400"><Link2 className="h-3 w-3" /> Connexion simulée (démonstration)</label>
            <select aria-label="Connexion simulée (démonstration)" value={s.session.tuteurId} onChange={(e) => actions.setTuteurCourant(e.target.value)}
              className="w-full rounded-lg border-0 bg-white/[0.06] px-2 py-1.5 text-sm text-white ring-1 ring-white/10 focus:ring-indigo-400 [&>*]:text-slate-900">
              {s.tuteurs.map((t) => <option key={t.id} value={t.id}>{t.prenom} {t.nom} — {t.entreprise}</option>)}
            </select>
          </div>
        )}
      </div>

      <nav className="mt-2 flex-1 px-3 pb-4" aria-label="Navigation principale">
        {nav.map((item) => {
          const active = item === pageActive;
          return (
            <div key={item.href}>
              {item.groupe && <p className="mb-1 mt-5 px-3 text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">{item.groupe}</p>}
              <Link href={item.href} aria-current={active ? "page" : undefined}
                className={cx("relative mb-px flex items-center gap-2.5 rounded-md px-3 py-[7px] text-[13.5px] transition-colors", active ? "bg-white/[0.08] font-medium text-white before:absolute before:inset-y-2 before:-left-3 before:w-[3px] before:rounded-r-full before:bg-jalon-300" : "text-slate-300/90 hover:bg-white/[0.04] hover:text-white")}>
                <item.icon className={cx("h-4 w-4", TEINTES[teintes.get(item) ?? "bleu"].menu)} strokeWidth={1.9} />
                <span className="flex-1 truncate">{item.label}</span>
                {item.href === "/equipe" && nbAlertes > 0 && <span className="tabular rounded bg-rose-600 px-1.5 py-px text-xs font-semibold text-white">{nbAlertes}</span>}
              </Link>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/[0.07] bg-black/10 px-4 py-4">
        {utilisateur && (
          <div className="mb-3 flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-jalon-500/15 text-xs font-bold text-jalon-300 ring-1 ring-inset ring-jalon-300/30">{initiales}</span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[13px] font-medium text-white" title={utilisateur.nom}>{utilisateur.nom}</p>
              <p className="flex items-center gap-1 truncate text-xs text-slate-400"><ShieldCheck className="h-3 w-3 shrink-0 text-jalon-300" />{utilisateur.detail}</p>
            </div>
          </div>
        )}
        {connecte ? (
          <button type="button" onClick={() => void deconnexion()}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-slate-300 ring-1 ring-white/10 hover:bg-white/10 hover:text-white">
            <LogOut className="h-3.5 w-3.5" /> Se déconnecter
          </button>
        ) : (
          <>
            <button type="button" onClick={() => { if (window.confirm("Réinitialiser toutes les données de démonstration ?")) { resetDemo(); router.push("/equipe"); } }}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-slate-300 ring-1 ring-white/10 hover:bg-white/10 hover:text-white">
              <RotateCcw className="h-3.5 w-3.5" /> Réinitialiser la démo
            </button>
            {connexionConfiguree && (
              <button type="button" onClick={() => choisirDemo(false)} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-white px-2 py-1.5 text-xs font-semibold text-nuit-900 hover:bg-slate-100">
                <LogOut className="h-3.5 w-3.5" /> Quitter la démo et se connecter
              </button>
            )}
          </>
        )}
        <p className="mt-2 flex flex-wrap items-center justify-center gap-1 text-center text-xs text-slate-400">
          {connecte ? (ecritures > 0 ? <><CloudUpload className="h-3 w-3 animate-pulse" /> Enregistrement…</> : <>Année {s.anneeUniversitaire} · données enregistrées en ligne</>)
            : <>Année {s.anneeUniversitaire} · démonstration (données fictives)</>}
          {process.env.NEXT_PUBLIC_VERSION && <span className="ml-1">· version du {process.env.NEXT_PUBLIC_VERSION}</span>}
        </p>
        <p className="mt-1 flex justify-center gap-3 text-xs text-slate-400">
          {LIENS_LEGAUX.map((l) => <Link key={l.href} href={l.href} className="hover:text-slate-600 hover:underline">{l.label}</Link>)}
        </p>
      </div>
    </div>
  );

  if (PAGES_PUBLIQUES.includes(pathname)) return <>{children}</>;
  if (mounted && cloud.etat !== "demo" && cloud.etat !== "pret") return <><EcranConnexion statut={cloud} /><Toaster /></>;

  return (
    <div className="app-shell min-h-screen">
      <a href="#contenu" onClick={(e) => { e.preventDefault(); document.getElementById("contenu")?.focus(); }}
        className="no-print sr-only z-[80] rounded-lg bg-nuit-900 px-4 py-2.5 text-sm font-semibold text-white shadow-flottant focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Aller au contenu
      </a>
      <aside className="no-print fixed inset-y-0 left-0 z-40 hidden w-[17.5rem] overflow-y-auto bg-nuit-900 lg:block">{sidebar}</aside>
      {open && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-nuit-950/60 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto bg-nuit-900 shadow-flottant">
            <button type="button" onClick={() => setOpen(false)} className="absolute right-3 top-5 text-slate-400" aria-label="Fermer le menu"><X className="h-5 w-5" /></button>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="app-content lg:ml-[17.5rem]">
        <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md supports-[backdrop-filter]:bg-white/75">
          <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button type="button" onClick={() => setOpen(true)} aria-label="Ouvrir le menu" className="-ml-1.5 rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu className="h-5 w-5" /></button>
            <div className="flex items-center gap-2 lg:hidden">
              <Pictogramme taille={26} />
              <NomMarque className="text-[15px]" />
            </div>
            <nav aria-label="Fil d'Ariane" className="hidden min-w-0 items-center gap-1.5 text-sm lg:flex">
              <span className="text-slate-500">{espace?.label}</span>
              {rubriqueActive && rubriqueActive !== "Mon espace" && <><ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300" /><span className="text-slate-500">{rubriqueActive}</span></>}
              {pageActive && <><ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300" /><span className="truncate font-medium text-slate-900">{pageActive.label}</span></>}
            </nav>
            <div className="ml-auto flex items-center gap-2">
              {mounted && <AideContextuelle chemin={pathname} />}
              <span className="tabular hidden rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 sm:inline">{s.anneeUniversitaire}</span>
              {connecte ? (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200/80" title="Données enregistrées en ligne">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{ecritures > 0 ? "Enregistrement…" : <><span className="sm:hidden">En ligne</span><span className="hidden max-w-[14rem] truncate sm:inline">{cloud.etab?.nom ?? "Connecté"}</span></>}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200/90" title="Données fictives enregistrées dans ce navigateur">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />Démonstration
                </span>
              )}
            </div>
          </div>
        </header>
        <main id="contenu" tabIndex={-1} className="mx-auto max-w-7xl px-4 pb-28 focus:outline-none pt-6 sm:px-6 lg:px-8 lg:pb-16 lg:pt-8">
          {!mounted ? <PageSquelette />
            : bloque ? (
              <div className="mx-auto mt-16 max-w-md rounded-xl border border-rose-200 bg-white p-6 text-center shadow-carte">
                <Lock className="mx-auto h-8 w-8 text-rose-500" />
                <p className="mt-2 font-semibold text-rose-900">Accès désactivé</p>
                <p className="mt-1 text-sm text-rose-800">Le compte de {bloque} a été désactivé par l&apos;administration. Contactez l&apos;équipe pédagogique pour le réactiver.</p>
              </div>
            ) : moduleCoupe ? (
              <div className="mx-auto mt-16 max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-carte">
                <PowerOff className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-2 font-semibold text-slate-900">Module désactivé</p>
                <p className="mt-1 text-sm text-slate-600">Le module « {moduleCoupe.libelle} » n&apos;est pas utilisé par votre établissement. Un administrateur peut le réactiver dans Réglages de l&apos;établissement.</p>
              </div>
            ) : <TeinteContexte.Provider value={contexteTeinte}>{children}</TeinteContexte.Provider>}
        </main>
      </div>
      {/* Téléphone : navigation au pouce, toujours visible */}
      <nav aria-label="Navigation rapide" className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        <ul className="mx-auto flex max-w-lg">
          {nav.filter((i) => i.mobile).map((item) => {
            const active = item === pageActive;
            return (
              <li key={item.href} className="flex-1">
                <Link href={item.href} aria-current={active ? "page" : undefined} className={cx("flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium", active ? "text-indigo-700" : "text-slate-500")}>
                  <span className={cx("flex h-7 w-12 items-center justify-center rounded-full transition-colors", active && "bg-indigo-50")}><item.icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.8} /></span>
                  {item.court ?? item.label}
                </Link>
              </li>
            );
          })}
          <li className="flex-1">
            <button type="button" onClick={() => setOpen(true)} className="flex h-16 w-full flex-col items-center justify-center gap-1 text-xs font-medium text-slate-500">
              <span className="flex h-7 w-12 items-center justify-center"><LayoutGrid className="h-5 w-5" strokeWidth={1.8} /></span>
              Menu
            </button>
          </li>
        </ul>
      </nav>
      <Toaster />
    </div>
  );
}
