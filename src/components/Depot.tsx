"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FileUp, Link2, Loader2, ExternalLink, FileText } from "lucide-react";
import { ACCEPT, lienValide, modeDepot, ouvrirDocument, televerser, type RefDocument } from "@/lib/documents";
import { Button, Field, Input, Modal, toast, cx } from "./ui";
import { choisirDansDropbox, choisirDansGoogleDrive, choisirDansOneDrive, prechargerDropbox, prechargerGoogle, prechargerOneDrive, servicesDisponibles, type FichierChoisi, type ServiceCloud } from "@/lib/selecteurs";
import { getStatutCloud } from "@/lib/cloud";

/**
 * Bouton de dépôt : fichier (stockage intégré, PDF ≤ 5 Mo) et/ou lien de partage selon le
 * réglage de l'établissement. En démonstration, seul le nom du fichier est conservé.
 */
export function BoutonDepot({ eleveId, categorie, libelle, onDepose, className, variante = "primaire", lienSeulPossible = true, accept = ACCEPT }: {
  eleveId: string; categorie: string; libelle: ReactNode; onDepose: (r: RefDocument) => void;
  className?: string; variante?: "primaire" | "secondaire"; lienSeulPossible?: boolean; accept?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [enCours, setEnCours] = useState(false);
  const [lien, setLien] = useState<{ url: string; nom: string } | null>(null);
  const mode = modeDepot();

  const choisir = async (f?: File) => {
    if (!f) return;
    setEnCours(true);
    const r = await televerser(f, eleveId, categorie);
    setEnCours(false);
    if (typeof r === "string") toast(r, "error"); else onDepose(r);
  };
  const cls = variante === "primaire"
    ? "bg-indigo-600 text-white hover:bg-indigo-700"
    : "bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50";

  return (
    <span className={cx("inline-flex flex-wrap items-center gap-2", className)}>
      {mode !== "lien" && (
        <button type="button" disabled={enCours} onClick={() => ref.current?.click()}
          className={cx("inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-60", cls)}>
          {enCours ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileUp className="h-3.5 w-3.5" />}{enCours ? "Envoi…" : libelle}
        </button>
      )}
      {mode !== "demo" && lienSeulPossible && (
        <button type="button" onClick={() => setLien({ url: "", nom: "" })}
          className={cx("inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium", mode === "lien" ? cls : "text-indigo-700 hover:underline")}>
          <Link2 className="h-3.5 w-3.5" />{mode === "lien" ? libelle : "ou un lien"}
        </button>
      )}
      <input ref={ref} type="file" accept={accept} className="hidden" aria-label="Choisir un fichier" onChange={(ev) => { void choisir(ev.target.files?.[0]); ev.target.value = ""; }} />
      {lien && (
        <Modal open onClose={() => setLien(null)} title="Déposer par lien de partage"
          footer={<><Button variant="secondary" onClick={() => setLien(null)}>Annuler</Button>
            <Button disabled={!lienValide(lien.url)} onClick={() => { onDepose({ fichier: lien.nom.trim() || "Document en ligne", lien: lien.url.trim() }); setLien(null); }}>Enregistrer le lien</Button></>}>
          <div className="space-y-3">
            <SelecteursCloud onChoisi={(f) => setLien({ url: f.url, nom: lien.nom || f.nom })} />
            <Field label="Lien de partage (https://…)" hint="Google Drive, OneDrive, Dropbox, Moodle… Vérifiez que le lien est accessible à l'équipe pédagogique.">
              <Input autoFocus value={lien.url} placeholder="https://" onChange={(e) => setLien({ ...lien, url: e.target.value })} />
            </Field>
            <Field label="Nom du document"><Input value={lien.nom} placeholder="ex. CV_Dupont.pdf" onChange={(e) => setLien({ ...lien, nom: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </span>
  );
}

/** Nom du document, cliquable quand le fichier ou le lien est consultable */
export function LienDocument({ doc, className }: { doc: { fichier?: string; chemin?: string; lien?: string }; className?: string }) {
  if (!doc.fichier && !doc.lien) return null;
  const consultable = Boolean(doc.chemin || doc.lien);
  if (!consultable) return <span className={className}>{doc.fichier}</span>;
  return (
    <button type="button" title="Ouvrir le document" onClick={() => void ouvrirDocument(doc).then((e) => e && toast(e, "error"))}
      className={cx("inline-flex items-center gap-1 font-medium text-indigo-700 hover:underline", className)}>
      {doc.lien ? <ExternalLink className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}{doc.fichier || "Document"}
    </button>
  );
}

const LogoDrive = () => (
  <svg viewBox="0 0 87.3 78" className="h-4 w-4" aria-hidden="true"><path fill="#0066da" d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3L27.5 53H0c0 1.55.4 3.1 1.2 4.5z"/><path fill="#00ac47" d="M43.65 25 29.9 1.2c-1.35.8-2.5 1.9-3.3 3.3L1.2 48.5A9.06 9.06 0 0 0 0 53h27.5z"/><path fill="#ea4335" d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H59.8l5.85 11.5z"/><path fill="#00832d" d="M43.65 25 57.4 1.2C56.05.4 54.5 0 52.9 0H34.4c-1.6 0-3.15.45-4.5 1.2z"/><path fill="#2684fc" d="M59.8 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z"/><path fill="#ffba00" d="M73.4 26.5 60.7 4.5c-.8-1.4-1.95-2.5-3.3-3.3L43.65 25 59.8 53h27.45c0-1.55-.4-3.1-1.2-4.5z"/></svg>
);
const LogoOneDrive = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true"><path fill="#0364b8" d="M14.5 15.5 9.9 10.9l4.5-3.3a6 6 0 0 1 9.2 4.3z"/><path fill="#0078d4" d="M9.9 10.9a7.4 7.4 0 0 0-6.6-1.7A5 5 0 0 0 4.9 19h1.2l8.4-3.5z"/><path fill="#1490df" d="M23.6 11.9A4.3 4.3 0 0 1 19.6 19H4.9a5 5 0 0 1-1.6-.3l11.2-5.4 2.9-1.4z"/><path fill="#28a8ea" d="M14.5 15.5 9.9 10.9 3.3 9.2l11.2 6.3z" opacity=".5"/></svg>
);

const LogoDropbox = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true"><path fill="#0061ff" d="M6 2 0 5.8l6 3.8 6-3.8zm12 0-6 3.8 6 3.8 6-3.8zM0 13.4l6 3.8 6-3.8-6-3.8zm18-3.8-6 3.8 6 3.8 6-3.8zM6 18.5l6 3.8 6-3.8-6-3.8z"/></svg>
);

const SERVICES: Record<ServiceCloud, { libelle: string; logo: () => ReactNode; choisir: () => Promise<FichierChoisi | null>; precharger: () => Promise<void>; ok: string }> = {
  google_drive: { libelle: "Choisir dans Google Drive", logo: LogoDrive, choisir: choisirDansGoogleDrive, precharger: prechargerGoogle, ok: "Lien récupéré. Vérifiez dans Drive que le fichier est partagé avec l'équipe pédagogique." },
  onedrive: { libelle: "Choisir dans OneDrive", logo: LogoOneDrive, choisir: choisirDansOneDrive, precharger: prechargerOneDrive, ok: "Lien de partage OneDrive créé." },
  dropbox: { libelle: "Choisir dans Dropbox", logo: LogoDropbox, choisir: choisirDansDropbox, precharger: prechargerDropbox, ok: "Lien de partage Dropbox récupéré." },
};

/** Services proposés : celui choisi par l'établissement en premier (ou seul), sinon tous ceux déclarés. */
function servicesProposes(): ServiceCloud[] {
  const dispo = servicesDisponibles();
  const st = getStatutCloud();
  const choix = st.etat === "pret" ? st.etab?.stockage : undefined;
  return dispo.includes(choix as ServiceCloud) ? [choix as ServiceCloud] : dispo;
}

/** Boutons « Choisir dans Google Drive / OneDrive / Dropbox » : remplissent le lien de partage automatiquement. */
export function SelecteursCloud({ onChoisi, className }: { onChoisi: (f: FichierChoisi) => void; className?: string }) {
  const [services] = useState(servicesProposes);
  const [enCours, setEnCours] = useState<ServiceCloud | null>(null);
  useEffect(() => { for (const q of services) void SERVICES[q].precharger().catch(() => {}); }, [services]);
  if (!services.length) return null;
  const lancer = async (q: ServiceCloud) => {
    setEnCours(q);
    try {
      const f = await SERVICES[q].choisir();
      if (f) { onChoisi(f); toast(SERVICES[q].ok); }
    } catch (e) { toast(e instanceof Error ? e.message : "Sélecteur indisponible", "error"); }
    finally { setEnCours(null); }
  };
  const cls = "inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-medium text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 disabled:opacity-60";
  return (
    <div className={cx("flex flex-wrap gap-2", className)}>
      {services.map((q) => {
        const Logo = SERVICES[q].logo;
        return <button key={q} type="button" className={cls} disabled={!!enCours} onClick={() => void lancer(q)}>{enCours === q ? <Loader2 className="h-4 w-4 animate-spin" /> : <Logo />}{SERVICES[q].libelle}</button>;
      })}
    </div>
  );
}
