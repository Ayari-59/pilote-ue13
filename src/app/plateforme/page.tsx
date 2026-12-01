"use client";
import { useCallback, useEffect, useState } from "react";
import { Landmark, Plus, Power, ShieldCheck, Users, GraduationCap, Building2, HardDrive, Pencil, Check, X, Mail, RefreshCw } from "lucide-react";
import { clientBase, preparerEmailInvitation, useStatutCloud } from "@/lib/cloud";
import { formatDateHeure, uid } from "@/lib/rules";
import { Badge, Button, Callout, Card, Field, Input, Modal, PageHeader, StatCard, toast, EmptyState } from "@/components/ui";

interface Etablissement { id: string; nom: string; ville: string | null; actif: boolean; cree_le: string; quota_mo: number; stockage: string }
interface Stats { etablissement_id: string; enseignants: number; etudiants: number; tuteurs: number; admins: number; derniere_activite: string | null }
interface CompteAdmin { etablissement_id: string; ref_id: string; email: string; actif: boolean; admin: boolean; invitation_le: string | null; derniere_connexion: string | null }

const STOCKAGE: Record<string, string> = { supabase: "Stockage intégré", lien: "Liens de partage", google_drive: "Google Drive", onedrive: "OneDrive / Teams", dropbox: "Dropbox" };
const emailOk = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.trim());
const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "etab";
const message = (e: unknown) => (e as { message?: string })?.message ?? String(e);

export default function Plateforme() {
  const cloud = useStatutCloud();
  const sb = clientBase();
  const [etabs, setEtabs] = useState<Etablissement[]>([]);
  const [stats, setStats] = useState<Record<string, Stats>>({});
  const [admins, setAdmins] = useState<CompteAdmin[]>([]);
  const [charge, setCharge] = useState(false);
  const [creation, setCreation] = useState(false);
  const [ajoutAdmin, setAjoutAdmin] = useState<Etablissement | null>(null);
  const [edition, setEdition] = useState<{ id: string; nom: string; ville: string; quota: string } | null>(null);

  const recharger = useCallback(async () => {
    if (!sb) return;
    const [e, st, ad] = await Promise.all([
      sb.from("ue13_etablissements").select("*").order("nom"),
      sb.rpc("ue13_stats_etablissements"),
      sb.from("ue13_comptes").select("etablissement_id,ref_id,email,actif,admin,invitation_le,derniere_connexion").eq("type", "enseignant").eq("admin", true),
    ]);
    if (e.error || st.error || ad.error) { toast(`Chargement impossible : ${message(e.error ?? st.error ?? ad.error)}`, "error"); return; }
    setEtabs(e.data as Etablissement[]);
    setStats(Object.fromEntries((st.data as Stats[]).map((x) => [x.etablissement_id, x])));
    setAdmins(ad.data as CompteAdmin[]);
    setCharge(true);
  }, [sb]);
  useEffect(() => { void recharger(); }, [recharger]);

  if (cloud.etat !== "pret" || !cloud.superadmin || !sb) {
    return (
      <div>
        <PageHeader eyebrow="Plateforme" icon={Landmark} title="Console plateforme" subtitle="Gestion des établissements utilisant SupStage." />
        <Callout tone="amber" title="Réservé à l'administrateur de la plateforme">Cette console est disponible sur le site en ligne, pour un compte déclaré comme administrateur de la plateforme. En démonstration, chaque espace correspond à un seul établissement fictif.</Callout>
      </div>
    );
  }

  const basculer = async (e: Etablissement) => {
    if (e.actif && !window.confirm(`Suspendre « ${e.nom} » ? Plus aucun compte de cet établissement ne pourra se connecter (les données sont conservées).`)) return;
    const { error } = await sb.from("ue13_etablissements").update({ actif: !e.actif }).eq("id", e.id);
    if (error) toast(message(error), "error"); else { toast(e.actif ? "Établissement suspendu" : "Établissement réactivé", "info"); void recharger(); }
  };
  const enregistrerEdition = async () => {
    if (!edition) return;
    const { error } = await sb.from("ue13_etablissements").update({ nom: edition.nom.trim(), ville: edition.ville.trim() || null, quota_mo: Math.max(0, Math.round(Number(edition.quota) || 0)) }).eq("id", edition.id);
    if (error) toast(message(error), "error"); else { toast("Établissement mis à jour"); setEdition(null); void recharger(); }
  };

  const total = (k: "enseignants" | "etudiants" | "tuteurs") => Object.values(stats).reduce((a, x) => a + Number(x[k] ?? 0), 0);

  return (
    <div>
      <PageHeader eyebrow="Plateforme" icon={Landmark} title="Console plateforme"
        subtitle="Créez les établissements et nommez leurs administrateurs. Par confidentialité, la plateforme ne voit que des chiffres : les données des élèves restent visibles uniquement par chaque établissement."
        actions={<div className="flex gap-2"><Button variant="secondary" icon={RefreshCw} onClick={() => void recharger()}>Actualiser</Button><Button icon={Plus} onClick={() => setCreation(true)}>Nouvel établissement</Button></div>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Établissements" icon={Landmark} value={etabs.length} hint={`${etabs.filter((e) => e.actif).length} actif(s)`} />
        <StatCard label="Enseignants" icon={Users} tone="sky" value={total("enseignants")} />
        <StatCard label="Élèves" icon={GraduationCap} tone="emerald" value={total("etudiants")} />
        <StatCard label="Tuteurs entreprise" icon={Building2} tone="amber" value={total("tuteurs")} />
      </div>

      <div className="mt-5 space-y-4">
        {charge && etabs.length === 0 && <EmptyState title="Aucun établissement" />}
        {etabs.map((e) => {
          const st = stats[e.id]; const ad = admins.filter((a) => a.etablissement_id === e.id);
          const enEdition = edition?.id === e.id;
          return (
            <Card key={e.id}
              title={enEdition ? (
                <span className="flex flex-wrap items-center gap-2">
                  <Input aria-label="Nom" value={edition.nom} onChange={(x) => setEdition({ ...edition, nom: x.target.value })} className="w-64" />
                  <Input aria-label="Ville" placeholder="Ville" value={edition.ville} onChange={(x) => setEdition({ ...edition, ville: x.target.value })} className="w-40" />
                </span>
              ) : <span className="flex flex-wrap items-center gap-2">{e.nom}{e.ville && <span className="text-sm font-normal text-slate-500">· {e.ville}</span>}{!e.actif && <Badge tone="rose">Suspendu</Badge>}</span>}
              subtitle={`Créé le ${formatDateHeure(e.cree_le)} · identifiant ${e.id}`}
              actions={enEdition ? (
                <div className="flex gap-1"><Button size="sm" icon={Check} disabled={!edition.nom.trim()} onClick={() => void enregistrerEdition()}>Enregistrer</Button><Button size="sm" variant="ghost" icon={X} onClick={() => setEdition(null)} aria-label="Annuler" /></div>
              ) : (
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEdition({ id: e.id, nom: e.nom, ville: e.ville ?? "", quota: String(e.quota_mo) })}>Modifier</Button>
                  <Button size="sm" variant={e.actif ? "ghost" : "secondary"} icon={Power} onClick={() => void basculer(e)}>{e.actif ? "Suspendre" : "Réactiver"}</Button>
                </div>
              )}>
              <div className="grid gap-4 lg:grid-cols-3">
                <div className="flex flex-wrap gap-2 text-sm">
                  <Badge tone="sky">{st?.enseignants ?? 0} enseignant(s)</Badge>
                  <Badge tone="emerald">{st?.etudiants ?? 0} élève(s)</Badge>
                  <Badge tone="amber">{st?.tuteurs ?? 0} tuteur(s)</Badge>
                  <p className="w-full text-xs text-slate-500">Dernière connexion : {st?.derniere_activite ? formatDateHeure(st.derniere_activite) : "aucune"}</p>
                </div>
                <div className="text-sm">
                  <p className="flex items-center gap-1.5 font-medium text-slate-800"><HardDrive className="h-4 w-4 text-slate-500" /> Documents</p>
                  <p className="mt-1 text-xs text-slate-600">{STOCKAGE[e.stockage] ?? e.stockage}</p>
                  {enEdition ? (
                    <div className="mt-2 flex items-center gap-2"><span className="text-xs text-slate-600">Quota</span><Input type="number" min={0} value={edition.quota} onChange={(x) => setEdition({ ...edition, quota: x.target.value })} className="w-24" /><span className="text-xs text-slate-600">Mo</span></div>
                  ) : <p className="text-xs text-slate-600">Quota de stockage intégré : <b>{e.quota_mo} Mo</b></p>}
                </div>
                <div className="text-sm">
                  <p className="flex items-center gap-1.5 font-medium text-slate-800"><ShieldCheck className="h-4 w-4 text-slate-500" /> Administrateur(s)</p>
                  <ul className="mt-1 space-y-1">
                    {ad.map((a) => (
                      <li key={a.ref_id} className="flex flex-wrap items-center gap-1.5 text-xs text-slate-700">
                        {a.email}{!a.actif && <Badge tone="rose">désactivé</Badge>}
                        <span className="text-slate-500">· {a.derniere_connexion ? `connecté le ${formatDateHeure(a.derniere_connexion)}` : "jamais connecté"}</span>
                      </li>
                    ))}
                    {ad.length === 0 && <li className="text-xs text-rose-600">Aucun administrateur</li>}
                  </ul>
                  <Button size="sm" variant="ghost" icon={Plus} className="mt-1" onClick={() => setAjoutAdmin(e)}>Ajouter un administrateur</Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {creation && <FormulaireAdmin titre="Nouvel établissement" avecEtablissement onClose={() => setCreation(false)} onDone={() => { setCreation(false); void recharger(); }} />}
      {ajoutAdmin && <FormulaireAdmin titre={`Nouvel administrateur — ${ajoutAdmin.nom}`} etablissement={ajoutAdmin} onClose={() => setAjoutAdmin(null)} onDone={() => { setAjoutAdmin(null); void recharger(); }} />}
    </div>
  );
}

function FormulaireAdmin({ titre, avecEtablissement, etablissement, onClose, onDone }: { titre: string; avecEtablissement?: boolean; etablissement?: Etablissement; onClose: () => void; onDone: () => void }) {
  const sb = clientBase()!;
  const [f, setF] = useState({ nom: "", ville: "", quota: "200", prenomA: "", nomA: "", email: "" });
  const [envoi, setEnvoi] = useState(false);
  const ok = (!avecEtablissement || f.nom.trim()) && f.prenomA.trim() && f.nomA.trim() && emailOk(f.email);
  const valider = async () => {
    setEnvoi(true);
    try {
      let etabId = etablissement?.id ?? "";
      if (avecEtablissement) {
        etabId = `${slug(f.nom)}-${Math.random().toString(36).slice(2, 6)}`;
        const { error } = await sb.from("ue13_etablissements").insert({ id: etabId, nom: f.nom.trim(), ville: f.ville.trim() || null, quota_mo: Math.max(0, Math.round(Number(f.quota) || 0)) });
        if (error) throw error;
      }
      const refId = uid("adm");
      const email = f.email.trim().toLowerCase();
      const c = await sb.from("ue13_comptes").insert({ etablissement_id: etabId, type: "enseignant", ref_id: refId, email, admin: true, actif: true, invitation_le: new Date().toISOString() });
      if (c.error) throw c.error;
      const o = await sb.from("ue13_objets").insert({ etablissement_id: etabId, collection: "enseignants", id: refId, data: {
        id: refId, prenom: f.prenomA.trim(), nom: f.nomA.trim(), email, fonction: "Coordination UE 13", specialites: [], heuresUE13: 0, capaciteTutorat: 4,
      } });
      if (o.error) throw o.error;
      preparerEmailInvitation([email]);
      toast(avecEtablissement ? `Établissement créé. L'e-mail d'invitation de l'administrateur est prêt dans votre messagerie.` : "Administrateur ajouté : l'e-mail d'invitation est prêt dans votre messagerie.");
      onDone();
    } catch (e) {
      const m = message(e);
      toast(/duplicate|unique/i.test(m) ? "Cette adresse e-mail a déjà un compte dans cet établissement." : `Création impossible : ${m}`, "error");
    } finally { setEnvoi(false); }
  };
  return (
    <Modal open onClose={onClose} title={titre}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button icon={Mail} disabled={!ok || envoi} onClick={() => void valider()}>{envoi ? "Création…" : "Créer et inviter"}</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        {avecEtablissement && (<>
          <div className="sm:col-span-2"><Field label="Nom de l'établissement"><Input value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} placeholder="Lycée …, École de commerce …" /></Field></div>
          <Field label="Ville"><Input value={f.ville} onChange={(e) => setF({ ...f, ville: e.target.value })} /></Field>
          <Field label="Quota de stockage (Mo)" hint="Pour les documents déposés dans l'application."><Input type="number" min={0} value={f.quota} onChange={(e) => setF({ ...f, quota: e.target.value })} /></Field>
          <p className="text-sm font-medium text-slate-800 sm:col-span-2">Premier administrateur</p>
        </>)}
        <Field label="Prénom"><Input value={f.prenomA} onChange={(e) => setF({ ...f, prenomA: e.target.value })} /></Field>
        <Field label="Nom"><Input value={f.nomA} onChange={(e) => setF({ ...f, nomA: e.target.value })} /></Field>
        <div className="sm:col-span-2"><Field label="E-mail" error={f.email && !emailOk(f.email) ? "Adresse invalide" : undefined}><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field></div>
      </div>
      <p className="mt-3 text-xs text-slate-500">L&apos;administrateur se connecte avec cette adresse (lien e-mail) ; il gère ensuite lui-même ses enseignants, élèves, tuteurs et imports École Directe ou Pronote.</p>
    </Modal>
  );
}
