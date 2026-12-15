"use client";
// Interface des dossiers de devoirs Google Drive / OneDrive / Nuage : liaison du compte de l'enseignant,
// création du dossier d'un devoir, dépôt direct du rendu par l'élève.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CheckCircle2, FolderOpen, FolderPlus, Link2, Loader2, Repeat, ShieldCheck, Unlink, UploadCloud, X } from "lucide-react";
import { actions, getState } from "@/lib/store";
import type { Seance, SequenceCours } from "@/lib/types";
import { DETAIL_SERVICE, SERVICE_RECOMMANDE, EXTENSIONS_RENDU, LIBELLE_SERVICE, cheminDossier, choisirService, creerDossier, delierCompte, deposerRendu, rafraichirLiaison, relierCompte, relierNuage, useLiaison, type EtatService } from "@/lib/devoirsCloud";
import { Badge, Button, Field, Input, cx, toast } from "./ui";

const CLE_PLUS_TARD = "supstage-bandeau-drive-plus-tard";

/** Crée le dossier du devoir d'une séance et l'enregistre ; renvoie false si impossible */
export async function creerDossierSeance(seq: SequenceCours, seance: Seance, silencieux = false): Promise<boolean> {
  const r = await creerDossier(seance.id, cheminDossier(seq.promo, getState().anneeUniversitaire, seance.titre));
  if (!r.ok) {
    if (!silencieux || !r.nonRelie) toast(r.nonRelie ? `${r.message} Le dossier sera créé ensuite depuis la liste des séances.` : r.message, "error");
    return false;
  }
  actions.lierDossierDevoir(seq.id, seance.id, r.dossier);
  toast(`Dossier du devoir créé dans votre ${LIBELLE_SERVICE[r.dossier.service]}`);
  return true;
}

/** Bandeau de la page Cours (équipe) : service où l'enseignant reçoit les devoirs */
export function BandeauStockageDevoirs({ pour = "devoirs" }: { pour?: "devoirs" | "rapports" } = {}) {
  const rapports = pour === "rapports";
  const l = useLiaison();
  const [choix, setChoix] = useState(false);
  const [nuage, setNuage] = useState(false);
  const [occupe, setOccupe] = useState(false);
  // « Plus tard » : le bandeau de choix se réduit à une ligne (mémorisé sur cet appareil)
  const [plusTard, setPlusTard] = useState(false);
  useEffect(() => { try { setPlusTard(localStorage.getItem(CLE_PLUS_TARD) === "1"); } catch { /* stockage indisponible */ } }, []);
  const reporter = (v: boolean) => { setPlusTard(v); try { if (v) localStorage.setItem(CLE_PLUS_TARD, "1"); else localStorage.removeItem(CLE_PLUS_TARD); } catch { /* stockage indisponible */ } };
  // Retour de Google / Microsoft : …?cloud=ok&compte=… ou ?cloud=erreur&message=…
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const c = p.get("cloud");
    if (!c) return;
    if (c === "ok") toast(`Compte relié${p.get("compte") ? ` : ${p.get("compte")}` : ""}. Les dossiers des devoirs seront créés automatiquement.`);
    else toast(p.get("message") || "Liaison impossible.", "error");
    window.history.replaceState(null, "", window.location.pathname);
    void rafraichirLiaison();
  }, []);
  if (!l.services.length) return null;
  const actif = l.services.find((x) => x.actif);
  if (!l.charge) return <div className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">Vérification de votre espace de dépôt des devoirs…</div>;

  if (!actif && !choix && plusTard) {
    return (
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-slate-50 px-4 py-2 text-sm text-slate-600 ring-1 ring-slate-200">
        <FolderOpen className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        <span className="min-w-0 flex-1">{rapports ? "Rapports consultables ici ; aucun Drive relié pour les recevoir." : "Aucun espace relié pour recevoir les devoirs."}</span>
        <Button size="sm" variant="ghost" icon={Link2} onClick={() => reporter(false)}>Relier un espace</Button>
      </div>
    );
  }

  if (actif && !choix) {
    const nom = LIBELLE_SERVICE[actif.service];
    // Service déjà choisi : une seule ligne, le détail au survol
    return (
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-emerald-50/70 px-4 py-2 ring-1 ring-emerald-200">
        <div className="flex min-w-0 flex-1 items-center gap-2 text-sm">
          <FolderOpen className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <p className="min-w-0 break-words text-emerald-900" title={rapports
              ? "Chaque version déposée par vos tutorés arrive aussi dans « SupStage › promo › Rapports de stage », nommée « NOM Prénom — V1 ». Le même service reçoit vos devoirs."
              : "Chaque devoir a son dossier « SupStage › promo › devoir ». Les élèves y déposent leur fichier depuis SupStage, sans compte ni partage à régler."}>
            <b>{rapports ? "Rapports de vos tutorés" : "Dépôt des devoirs"} dans votre {nom}</b>{actif.compte && <> · {actif.compte}</>}{rapports ? " (dossier « Rapports de stage »)" : " (un dossier par devoir)"}
          </p>
        </div>
        {/* Téléphone : boutons sous le texte ; écran large : à droite */}
        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          {l.services.length > 1 && <Button size="sm" variant="secondary" icon={Repeat} onClick={() => setChoix(true)}>Changer de service</Button>}
          <Button size="sm" variant="ghost" icon={Unlink} disabled={occupe} onClick={async () => { setOccupe(true); await delierCompte(actif.service); setOccupe(false); toast(`${nom} délié`, "info"); }}>Délier</Button>
        </div>
      </div>
    );
  }

  const utiliser = async (x: EtatService) => {
    if (x.relie) { setOccupe(true); await choisirService(x.service); setOccupe(false); setChoix(false); toast(`Nouveaux devoirs : dossiers créés dans votre ${LIBELLE_SERVICE[x.service]}`); return; }
    if (x.service === "nuage") { setNuage(true); return; }
    relierCompte(x.service);
  };
  return (
    <div className="mt-5 rounded-xl bg-sky-50/70 px-4 py-4 ring-1 ring-sky-200">
      <div className="flex items-start gap-3">
        <FolderOpen className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" />
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-semibold text-sky-900">{actif ? (rapports ? "Changer de service pour les devoirs et les rapports" : "Changer de service pour les nouveaux devoirs") : rapports ? "Recevoir aussi les rapports de vos tutorés dans votre Drive ?" : "Où voulez-vous recevoir les devoirs de vos élèves ?"}</p>
          <p className="text-sky-900/80">{actif
            ? "Les devoirs déjà créés gardent leur dossier ; les nouveaux iront dans le service choisi."
            : rapports
              ? "Reliez une seule fois l'espace de votre choix : SupStage y dépose, à votre nom, chaque version du rapport de vos tutorés (et les devoirs de vos élèves). Sinon, les rapports restent consultables ici."
              : "Reliez une seule fois l'espace de votre choix : SupStage y crée un dossier par devoir et y dépose les fichiers des élèves."}</p>
        </div>
        {actif ? <Button size="sm" variant="ghost" className="shrink-0" icon={X} onClick={() => { setChoix(false); setNuage(false); }}>Annuler</Button>
          : <Button size="sm" variant="ghost" className="shrink-0" onClick={() => reporter(true)}>Plus tard</Button>}
      </div>
      <ul aria-label="Services de dépôt" className="mt-3 grid gap-2 sm:grid-cols-3">
        {l.services.map((x) => (
          <li key={x.service} className={cx("flex flex-col rounded-lg bg-white p-3", x.actif ? "ring-1 ring-emerald-300" : x.service === SERVICE_RECOMMANDE ? "ring-2 ring-emerald-400" : "ring-1 ring-slate-200")}>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-semibold text-slate-900">{LIBELLE_SERVICE[x.service]}</span>
              {x.service === SERVICE_RECOMMANDE && l.services.length > 1 && <Badge tone="emerald" icon={ShieldCheck}>Recommandé</Badge>}
              {l.defaut === x.service && x.service !== SERVICE_RECOMMANDE && l.services.length > 1 && <Badge tone="sky">Conseillé par l&apos;établissement</Badge>}
            </div>
            <p className="mt-0.5 flex-1 text-xs text-slate-500">{DETAIL_SERVICE[x.service]}{x.relie && x.compte ? ` · relié : ${x.compte}` : ""}</p>
            <div className="mt-2">
              {x.actif ? <Badge tone="emerald" icon={CheckCircle2}>Utilisé actuellement</Badge>
                : !x.configure ? <p className="text-xs text-slate-500">Pas encore activé sur le serveur.</p>
                : <Button size="sm" variant={x.relie || x.service === SERVICE_RECOMMANDE || l.defaut === x.service ? "primary" : "secondary"} icon={Link2} disabled={occupe}
                    onClick={() => void utiliser(x)}>{x.relie ? `Utiliser ${LIBELLE_SERVICE[x.service]}` : `Relier mon ${LIBELLE_SERVICE[x.service]}`}</Button>}
            </div>
          </li>
        ))}
      </ul>
      {nuage && <FormulaireNuage onFin={(ok) => { setNuage(false); if (ok) setChoix(false); }} />}
    </div>
  );
}

/** Liaison du Nuage apps.education.fr : adresse, nom d'utilisateur et mot de passe d'application */
function FormulaireNuage({ onFin }: { onFin: (ok: boolean) => void }) {
  const [serveur, setServeur] = useState("");
  const [identifiant, setIdentifiant] = useState("");
  const [mdp, setMdp] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  const envoyer = async (e: FormEvent) => {
    e.preventDefault();
    setOccupe(true); setErreur(null);
    const r = await relierNuage(serveur, identifiant, mdp);
    setOccupe(false);
    if (!r.ok) { setErreur(r.message); return; }
    setMdp("");
    toast(`Nuage relié : ${r.compte}. Les dossiers des devoirs seront créés automatiquement.`);
    onFin(true);
  };
  return (
    <form onSubmit={envoyer} className="mt-3 rounded-lg bg-white p-4 ring-1 ring-slate-200" aria-label="Relier mon Nuage">
      <p className="text-sm font-semibold text-slate-900">Relier votre Nuage apps.education.fr</p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs text-slate-600">
        <li>Ouvrez votre Nuage, cliquez sur votre avatar (en haut à droite) puis <b>Paramètres personnels › Sécurité</b>.</li>
        <li>En bas de la page, saisissez <b>SupStage</b> comme nom d&apos;application puis cliquez sur <b>Créer un nouveau mot de passe d&apos;application</b>.</li>
        <li>Copiez ici le <b>nom d&apos;utilisateur</b> et le <b>mot de passe</b> affichés, ainsi que l&apos;adresse de votre Nuage (barre d&apos;adresse du navigateur).</li>
      </ol>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Field label="Adresse de votre Nuage" hint="Par exemple https://nuage03.apps.education.fr">
          <Input value={serveur} onChange={(e) => setServeur(e.target.value)} placeholder="https://nuage…apps.education.fr" autoComplete="url" required />
        </Field>
        <Field label="Nom d'utilisateur">
          <Input value={identifiant} onChange={(e) => setIdentifiant(e.target.value)} autoComplete="off" spellCheck={false} required />
        </Field>
        <Field label="Mot de passe d'application">
          <Input type="password" value={mdp} onChange={(e) => setMdp(e.target.value)} autoComplete="new-password" required />
        </Field>
      </div>
      {erreur && <p role="alert" className="mt-2 text-xs text-rose-700">{erreur}</p>}
      <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-500"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />Ce n&apos;est pas votre mot de passe académique : il ne sert qu&apos;à SupStage, il est chiffré et vous pouvez le révoquer à tout moment dans votre Nuage.</p>
      <div className="mt-3 flex gap-2">
        <Button type="submit" size="sm" icon={occupe ? Loader2 : Link2} disabled={occupe}>{occupe ? "Vérification…" : "Relier mon Nuage"}</Button>
        <Button size="sm" variant="ghost" onClick={() => onFin(false)}>Annuler</Button>
      </div>
    </form>
  );
}

/** Rappel dans l'éditeur de séance : où le dossier du devoir sera créé */
export function InfoDossierEditeur({ seq, seance }: { seq: SequenceCours; seance: Seance }) {
  const l = useLiaison();
  if (!l.services.length) return null;
  const d = seance.devoir?.dossier;
  return (
    <p className="mt-3 flex items-start gap-2 rounded-lg bg-white px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-200">
      <FolderOpen className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
      {d ? <span>Les élèves déposent leur fichier dans le dossier du devoir ({LIBELLE_SERVICE[d.service]}{d.proprietaire ? ` de ${d.proprietaire}` : ""}).</span>
        : l.actif ? <span>À l&apos;enregistrement, un dossier <b>SupStage › {cheminDossier(seq.promo, getState().anneeUniversitaire, seance.titre || "titre de la séance").join(" › ")}</b> sera créé dans votre {LIBELLE_SERVICE[l.actif]}. Chaque élève y déposera son fichier, nommé « NOM Prénom ».</span>
        : <span>Reliez votre Nuage, Google Drive ou OneDrive (bandeau en haut de la page) pour qu&apos;un dossier de dépôt soit créé pour ce devoir. Sans cela, les élèves rendent un lien ou un texte.</span>}
    </p>
  );
}

/** Dans la liste des séances : lien vers le dossier, ou bouton pour le créer */
export function DossierSeance({ seq, seance }: { seq: SequenceCours; seance: Seance }) {
  const l = useLiaison();
  const [enCours, setEnCours] = useState(false);
  const d = seance.devoir?.dossier;
  if (!seance.devoir) return null;
  if (d?.url) return (
    <a href={d.url} target="_blank" rel="noopener noreferrer" title={`Ouvrir le dossier du devoir dans ${LIBELLE_SERVICE[d.service]}`}
      className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-800 ring-1 ring-sky-200 hover:bg-sky-100">
      <FolderOpen className="h-3.5 w-3.5" />Dossier {LIBELLE_SERVICE[d.service]}
    </a>
  );
  if (!l.actif) return null;
  return (
    <button type="button" disabled={enCours} onClick={async () => { setEnCours(true); await creerDossierSeance(seq, seance); setEnCours(false); }}
      className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-xs font-medium text-sky-800 ring-1 ring-sky-300 hover:bg-sky-50 disabled:opacity-60">
      {enCours ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FolderPlus className="h-3.5 w-3.5" />}Créer le dossier
    </button>
  );
}

/** Élève : dépôt direct du fichier dans le dossier du devoir */
export function DepotRenduDossier({ etudiantId, seance, onDepose }: { etudiantId: string; seance: Seance; onDepose: (r: { fichier: string; lien?: string }) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [prog, setProg] = useState<number | null>(null);
  const d = seance.devoir?.dossier;
  if (!d) return null;
  const envoyer = async (f?: File) => {
    if (!f) return;
    setProg(0);
    const r = await deposerRendu(f, seance.id, etudiantId, setProg);
    setProg(null);
    if (!r.ok) { toast(r.message, "error"); return; }
    onDepose({ fichier: r.nom, lien: r.lien });
  };
  return (
    <div className="rounded-lg bg-white px-3 py-2.5 ring-1 ring-sky-200">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" icon={prog === null ? UploadCloud : undefined} disabled={prog !== null} onClick={() => ref.current?.click()}>
          {prog === null ? "Déposer mon fichier" : <><Loader2 className="h-3.5 w-3.5 animate-spin" />Envoi… {Math.round(prog * 100)} %</>}
        </Button>
        <span className="text-xs text-slate-500">PDF, Word, PowerPoint, Excel, OpenDocument ou image · 20 Mo maximum</span>
      </div>
      <p className="mt-1.5 flex items-start gap-1.5 text-xs text-slate-600"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />Votre fichier arrive directement dans le dossier du devoir de votre enseignant ({LIBELLE_SERVICE[d.service]}). Aucun compte ni partage à régler.</p>
      <input ref={ref} type="file" accept={EXTENSIONS_RENDU} className="hidden" aria-label="Fichier du devoir" onChange={(ev) => { void envoyer(ev.target.files?.[0]); ev.target.value = ""; }} />
    </div>
  );
}
