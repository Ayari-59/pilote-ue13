"use client";
import { useCallback, useEffect, useState } from "react";
import { Landmark, Plus, Power, ShieldCheck, Users, GraduationCap, Building2, HardDrive, Pencil, Check, X, Mail, RefreshCw, Scale, Save, AlertTriangle, RotateCcw } from "lucide-react";
import { clientBase, preparerEmailInvitation, useStatutCloud } from "@/lib/cloud";
import { formatDateHeure, uid, REGLES_META, REGLES_TEXTE, LIBELLE_NATURE, definirReferentielPlateforme, incoherencesRegles, metaRegle, reglesValides, type CleRegle, type Regles, LIBELLE_LISTE } from "@/lib/rules";
import { Badge, Button, Callout, Card, Field, Input, Modal, PageHeader, StatCard, toast, EmptyState, cx } from "@/components/ui";

interface Ecart { valeur: number; reference: number; motif: string | null; majLe: string | null; majPar: string | null }
interface Etablissement { id: string; nom: string; ville: string | null; actif: boolean; cree_le: string; quota_mo: number; stockage: string; derogations?: Record<string, Ecart> | null }
interface Stats { etablissement_id: string; enseignants: number; etudiants: number; tuteurs: number; admins: number; derniere_activite: string | null }
interface CompteAdmin { etablissement_id: string; ref_id: string; email: string; actif: boolean; admin: boolean; invitation_le: string | null; derniere_connexion: string | null }

const STOCKAGE: Record<string, string> = { nuage: "Nuage apps.education.fr", supabase: "Stockage intégré", lien: "Liens de partage", google_drive: "Google Drive", onedrive: "OneDrive / Teams", dropbox: "Dropbox" };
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

      <ReferentielRegles />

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
              <EcartsEtablissement ecarts={e.derogations} />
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
      preparerEmailInvitation([email], false);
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

// ------------------------------------------------------------------ Règles du diplôme
const fmtR = (c: CleRegle, v: number) => (metaRegle(c).pas ? v.toFixed(2).replace(".", ",") : String(v));

/** Écarts choisis par un établissement (résumé écrit par son administrateur) */
function EcartsEtablissement({ ecarts }: { ecarts?: Record<string, Ecart> | null }) {
  const liste = Object.entries(ecarts ?? {}).filter(([k]) => REGLES_META.some((m) => m.cle === k));
  const listes = Object.entries(ecarts ?? {}).filter(([k]) => k.startsWith("liste:") && k.slice(6) in LIBELLE_LISTE) as unknown as [string, { elements: number; majLe: string | null; majPar: string | null }][];
  if (!liste.length && !listes.length) return <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500"><Scale className="mr-1 inline h-3.5 w-3.5" />Règles du diplôme : conformes au référentiel.</p>;
  return (
    <div className="mt-4 border-t border-slate-100 pt-3">
      <p className="flex items-center gap-1.5 text-sm font-medium text-slate-800"><Scale className="h-4 w-4 text-slate-500" /> {liste.length} règle(s) et {listes.length} liste(s) propres à l&apos;établissement</p>
      <ul className="mt-1.5 space-y-1">
        {liste.map(([k, x]) => {
          const m = metaRegle(k as CleRegle);
          return (
            <li key={k} className="flex flex-wrap items-center gap-1.5 text-xs text-slate-700">
              <Badge tone={m.nature === "officiel" ? "amber" : "sky"}>{m.nature === "officiel" ? "Écart au texte officiel" : "Choix local"}</Badge>
              <span><b>{m.libelle}</b> : {fmtR(m.cle, x.valeur)} {m.unite} (référentiel : {fmtR(m.cle, x.reference)})</span>
              <span className="text-slate-500">· {x.motif ? `motif : ${x.motif}` : "motif non précisé"}{x.majPar ? ` · ${x.majPar}` : ""}{x.majLe ? `, le ${formatDateHeure(x.majLe)}` : ""}</span>
            </li>
          );
        })}
        {listes.map(([k, x]) => (
          <li key={k} className="flex flex-wrap items-center gap-1.5 text-xs text-slate-700">
            <Badge tone="sky">Liste adaptée</Badge>
            <span><b>{LIBELLE_LISTE[k.slice(6) as keyof typeof LIBELLE_LISTE]}</b> : {x.elements} élément(s)</span>
            <span className="text-slate-500">{x.majPar ? `· ${x.majPar}` : ""}{x.majLe ? `, le ${formatDateHeure(x.majLe)}` : ""}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Référentiel national des règles, tenu par l'administrateur de la plateforme */
function ReferentielRegles() {
  const sb = clientBase();
  const [etat, setEtat] = useState<"chargement" | "absent" | "pret">("chargement");
  const [enregistre, setEnregistre] = useState<Partial<Regles>>({});
  const [brouillon, setBrouillon] = useState<Record<string, string>>({});
  const [maj, setMaj] = useState<{ le: string; par: string | null } | null>(null);
  const [ouvert, setOuvert] = useState(false);

  const charger = useCallback(async () => {
    if (!sb) return;
    const { data, error } = await sb.from("ue13_referentiel").select("regles,maj_le,maj_par").eq("id", "national").maybeSingle();
    if (error || !data) { setEtat("absent"); return; }
    const d = data as { regles: unknown; maj_le: string; maj_par: string | null };
    const r = reglesValides(d.regles);
    setEnregistre(r);
    setBrouillon(Object.fromEntries(REGLES_META.map((m) => [m.cle, String(r[m.cle] ?? REGLES_TEXTE[m.cle])])));
    setMaj({ le: d.maj_le, par: d.maj_par });
    setEtat("pret");
  }, [sb]);
  useEffect(() => { void charger(); }, [charger]);

  const valeurs = Object.fromEntries(REGLES_META.map((m) => [m.cle, Number((brouillon[m.cle] ?? "").replace(",", "."))])) as unknown as Regles;
  const invalides = REGLES_META.filter((m) => !Number.isFinite(valeurs[m.cle]) || brouillon[m.cle] === "" || valeurs[m.cle] < m.min || valeurs[m.cle] > m.max);
  const modifie = REGLES_META.some((m) => valeurs[m.cle] !== (enregistre[m.cle] ?? REGLES_TEXTE[m.cle]));
  const incoherences = invalides.length ? [] : incoherencesRegles(valeurs);
  const nbAdaptees = Object.keys(enregistre).filter((k) => enregistre[k as CleRegle] !== REGLES_TEXTE[k as CleRegle]).length;

  const enregistrer = async () => {
    if (!sb || invalides.length) return;
    // seules les valeurs qui diffèrent du code sont gardées : une mise à jour du code s'applique aux autres
    const regles = Object.fromEntries(REGLES_META.filter((m) => valeurs[m.cle] !== REGLES_TEXTE[m.cle]).map((m) => [m.cle, valeurs[m.cle]]));
    const { error } = await sb.from("ue13_referentiel").update({ regles }).eq("id", "national");
    if (error) { toast(message(error), "error"); return; }
    definirReferentielPlateforme(regles);
    toast("Référentiel enregistré : il s'applique à tous les établissements à leur prochain chargement");
    void charger();
  };

  return (
    <Card className="mt-5" title="Référentiel des règles du diplôme" icon={Scale}
      subtitle="Valeurs appliquées par défaut à tous les établissements. Un établissement peut s'en écarter : l'écart apparaît sur sa fiche ci-dessous. Les montants légaux s'imposent à tous."
      actions={etat === "pret" && <Button size="sm" variant="secondary" onClick={() => setOuvert((o) => !o)}>{ouvert ? "Replier" : "Afficher et modifier"}</Button>}>
      {etat === "chargement" && <p className="text-sm text-slate-500">Chargement…</p>}
      {etat === "absent" && <Callout tone="amber" icon={AlertTriangle} title="Base à compléter">Exécutez le script <code>neon/30-parametrage.sql</code> dans l&apos;éditeur SQL de Neon : en attendant, les valeurs inscrites dans l&apos;application s&apos;appliquent partout et les écarts des établissements ne remontent pas ici.</Callout>}
      {etat === "pret" && (
        <>
          <p className="text-sm text-slate-600">{nbAdaptees ? `${nbAdaptees} valeur(s) mise(s) à jour par la plateforme par rapport aux textes inscrits dans l'application.` : "Valeurs des textes officiels inscrites dans l'application."}{maj?.par ? ` Dernière modification le ${formatDateHeure(maj.le)} par ${maj.par}.` : ""}</p>
          {ouvert && (
            <div className="mt-4 space-y-4">
              {incoherences.length > 0 && <Callout tone="amber" icon={AlertTriangle} title="Règles incohérentes">{incoherences.map((x) => <span key={x} className="block">{x}</span>)}</Callout>}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {REGLES_META.map((m) => {
                  const different = valeurs[m.cle] !== REGLES_TEXTE[m.cle];
                  return (
                    <div key={m.cle} className={cx("rounded-lg border border-slate-200 p-3", different && "border-indigo-200 bg-indigo-50/40")}>
                      <Field label={m.libelle} error={invalides.includes(m) ? `Entre ${m.min} et ${m.max}` : undefined}
                        hint={<>{LIBELLE_NATURE[m.nature]} · {m.source}{different && <> · texte inscrit : {fmtR(m.cle, REGLES_TEXTE[m.cle])}</>}</>}>
                        <div className="flex items-center gap-2">
                          <Input type="number" min={m.min} max={m.max} step={m.pas ?? 1} className="w-28" value={brouillon[m.cle] ?? ""} onChange={(e) => setBrouillon({ ...brouillon, [m.cle]: e.target.value })} />
                          <span className="text-xs text-slate-500">{m.unite}</span>
                        </div>
                      </Field>
                    </div>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button icon={Save} disabled={!modifie || invalides.length > 0} onClick={() => void enregistrer()}>Enregistrer le référentiel</Button>
                <Button variant="ghost" icon={RotateCcw} disabled={!modifie} onClick={() => setBrouillon(Object.fromEntries(REGLES_META.map((m) => [m.cle, String(enregistre[m.cle] ?? REGLES_TEXTE[m.cle])])))}>Annuler</Button>
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
