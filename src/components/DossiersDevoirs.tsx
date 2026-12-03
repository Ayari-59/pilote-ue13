"use client";
// Interface des dossiers de devoirs Google Drive / OneDrive : liaison du compte de l'enseignant,
// création du dossier d'un devoir, dépôt direct du rendu par l'élève.
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, FolderOpen, FolderPlus, Link2, Loader2, Unlink, UploadCloud } from "lucide-react";
import { actions, getState } from "@/lib/store";
import type { Seance, SequenceCours } from "@/lib/types";
import { EXTENSIONS_RENDU, LIBELLE_SERVICE, cheminDossier, creerDossier, delierCompte, deposerRendu, rafraichirLiaison, relierCompte, serviceDossiers, useLiaison } from "@/lib/devoirsCloud";
import { Button, cx, toast } from "./ui";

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

/** Bandeau de la page Cours (équipe) : état de la liaison Drive / OneDrive de l'enseignant */
export function BandeauStockageDevoirs() {
  const l = useLiaison();
  const [occupe, setOccupe] = useState(false);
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
  const service = l.service ?? serviceDossiers();
  if (!service) return null;
  const nom = LIBELLE_SERVICE[service];
  return (
    <div className={cx("mt-5 flex flex-wrap items-center gap-3 rounded-xl px-4 py-3 ring-1", l.relie ? "bg-emerald-50/70 ring-emerald-200" : "bg-sky-50/70 ring-sky-200")}>
      <FolderOpen className={cx("h-5 w-5 shrink-0", l.relie ? "text-emerald-700" : "text-sky-700")} />
      <div className="min-w-0 flex-1 text-sm">
        {!l.charge ? <p className="text-slate-600">Vérification de votre {nom}…</p>
          : l.relie ? <><p className="font-semibold text-emerald-900">Dépôt des devoirs dans votre {nom}{l.compte && <span className="font-normal"> · {l.compte}</span>}</p>
            <p className="text-emerald-900/80">Chaque devoir a son dossier « SupStage › promo › devoir ». Les élèves y déposent leur fichier depuis SupStage, sans compte {service === "google_drive" ? "Google" : "Microsoft"} ni partage à régler.</p></>
          : !l.configure ? <p className="text-slate-700"><b>{nom}</b> n&apos;est pas encore activé sur le serveur pour le dépôt des devoirs. Les élèves rendent un lien ou un texte en attendant.</p>
          : <><p className="font-semibold text-sky-900">Reliez votre {nom} pour recevoir les devoirs dans un dossier</p>
            <p className="text-sky-900/80">Une seule fois : SupStage ne voit que les dossiers et fichiers qu&apos;il crée lui-même dans votre {nom}.</p></>}
      </div>
      {l.charge && l.configure && (l.relie
        ? <Button size="sm" variant="ghost" icon={Unlink} disabled={occupe} onClick={async () => { setOccupe(true); await delierCompte(); setOccupe(false); toast(`${nom} délié`, "info"); }}>Délier</Button>
        : <Button size="sm" icon={Link2} onClick={relierCompte}>Relier mon {nom}</Button>)}
    </div>
  );
}

/** Rappel dans l'éditeur de séance : où le dossier du devoir sera créé */
export function InfoDossierEditeur({ seq, seance }: { seq: SequenceCours; seance: Seance }) {
  const l = useLiaison();
  const service = l.service ?? serviceDossiers();
  if (!service) return null;
  const d = seance.devoir?.dossier;
  return (
    <p className="mt-3 flex items-start gap-2 rounded-lg bg-white px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-200">
      <FolderOpen className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
      {d ? <span>Les élèves déposent leur fichier dans le dossier du devoir ({LIBELLE_SERVICE[d.service]}{d.proprietaire ? ` de ${d.proprietaire}` : ""}).</span>
        : l.relie ? <span>À l&apos;enregistrement, un dossier <b>SupStage › {cheminDossier(seq.promo, getState().anneeUniversitaire, seance.titre || "titre de la séance").join(" › ")}</b> sera créé dans votre {LIBELLE_SERVICE[service]}. Chaque élève y déposera son fichier, nommé « NOM Prénom ».</span>
        : <span>Reliez votre {LIBELLE_SERVICE[service]} (bandeau en haut de la page) pour qu&apos;un dossier de dépôt soit créé pour ce devoir. Sans cela, les élèves rendent un lien ou un texte.</span>}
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
  if (!l.relie || !serviceDossiers()) return null;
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
