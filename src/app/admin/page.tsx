"use client";
import { useState } from "react";
import Link from "next/link";
import { KeyRound, Users, GraduationCap, Building2, Mail, Power, ShieldCheck, Plus, Upload, CheckCircle2, Clock, Copy, AtSign } from "lucide-react";
import { actions, useAppState, estModeConnecte } from "@/lib/store";
import { preparerEmailInvitation } from "@/lib/cloud";
import { emailProvisoire, emailValide } from "@/lib/import";
import { ReglagesDocuments } from "@/components/ReglagesDocuments";
import { accesDe, cleAcces, formatDateHeure, promoLabel, UES, LIBELLES_PROFIL } from "@/lib/rules";
import type { Promo, StatutInscription, TypeCompte, UE, Enseignant, TypeContrat } from "@/lib/types";
import { Badge, Button, Callout, Card, Checkbox, Field, FilterChips, Input, Modal, PageHeader, SearchInput, Select, StatCard, Tabs, toast, cx, LIBELLE_INSCRIPTION } from "@/components/ui";

type Ligne = { type: TypeCompte; id: string; nom: string; email: string; detail: string; tuteurToken?: string };
type FiltreEtat = "tous" | "actifs" | "desactives" | "jamais" | "sansemail";

export default function Administration() {
  const s = useAppState();
  const [tab, setTab] = useState<TypeCompte>("etudiant");
  const [q, setQ] = useState("");
  const [f, setF] = useState<FiltreEtat>("tous");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [ajout, setAjout] = useState<TypeCompte | null>(null);
  const [edition, setEdition] = useState<Ligne | null>(null);

  const lignes: Record<TypeCompte, Ligne[]> = {
    enseignant: s.enseignants.map((t) => ({ type: "enseignant", id: t.id, nom: `${t.prenom} ${t.nom}`, email: t.email, detail: `${t.fonction} · ${t.specialites.join(", ")}` })),
    etudiant: s.etudiants.map((e) => ({ type: "etudiant", id: e.id, nom: `${e.prenom} ${e.nom}`, email: e.email, detail: `${promoLabel(e.promo)} · ${e.statutInscription}` })),
    tuteur: s.tuteurs.map((t) => ({ type: "tuteur", id: t.id, nom: `${t.prenom} ${t.nom}`, email: t.email, detail: `${t.fonction} · ${t.entreprise}`, tuteurToken: t.magicToken })),
  };
  const toutes = [...lignes.enseignant, ...lignes.etudiant, ...lignes.tuteur];
  const actifs = toutes.filter((l) => accesDe(s, l.type, l.id).actif).length;
  const jamais = toutes.filter((l) => !accesDe(s, l.type, l.id).invitationLe).length;
  const admins = s.enseignants.filter((t) => accesDe(s, "enseignant", t.id).admin).length;

  const liste = lignes[tab]
    .filter((l) => !q || `${l.nom} ${l.email} ${l.detail}`.toLowerCase().includes(q.toLowerCase()))
    .filter((l) => {
      const a = accesDe(s, l.type, l.id);
      return f === "tous" || (f === "actifs" ? a.actif : f === "desactives" ? !a.actif : f === "sansemail" ? emailProvisoire(l.email) : !a.invitationLe);
    });
  const cles = liste.map((l) => cleAcces(l.type, l.id));
  const tousSel = cles.length > 0 && cles.every((k) => sel.has(k));
  const toggle = (k: string) => setSel((p) => { const n = new Set(p); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  const inviter = (ks: string[]) => {
    const emailDe = (k: string) => toutes.find((l) => cleAcces(l.type, l.id) === k)?.email ?? "";
    const actives = ks.filter((k) => { const [type, id] = k.split(":") as [TypeCompte, string]; return accesDe(s, type, id).actif && !emailProvisoire(emailDe(k)); });
    const sansEmail = ks.filter((k) => emailProvisoire(emailDe(k))).length;
    if (!actives.length) { toast(sansEmail ? "Aucune invitation : complétez d'abord l'adresse e-mail" : "Aucun compte actif sélectionné", "error"); return; }
    actions.inviter(actives);
    const ignores = (actives.length + sansEmail < ks.length ? ` · ${ks.length - actives.length - sansEmail} compte(s) désactivé(s) ignoré(s)` : "") + (sansEmail ? ` · ${sansEmail} sans e-mail ignoré(s)` : "");
    if (estModeConnecte()) {
      const emails = actives.map((k) => toutes.find((l) => cleAcces(l.type, l.id) === k)?.email ?? "");
      const r = preparerEmailInvitation(emails);
      toast(r === "copie" ? `${actives.length} adresse(s) copiée(s) : collez-les en copie cachée dans votre messagerie${ignores}` : `Accès ouverts : votre messagerie prépare l'e-mail d'invitation${ignores}`, "info");
    } else toast(`${actives.length} invitation(s) envoyée(s) (envoi simulé)${ignores}`);
    setSel(new Set());
  };
  const copierLien = async (token: string) => {
    const url = `${window.location.origin}${process.env.NEXT_PUBLIC_STATIC_SITE ? "/#magic-" : "/magic/"}${token}`;
    try { await navigator.clipboard.writeText(url); toast("Lien d'accès copié"); } catch { toast(url, "info"); }
  };

  return (
    <div>
      <PageHeader eyebrow="Paramètres" icon={KeyRound} title="Utilisateurs et accès"
        subtitle="Administration des comptes : enseignants (dont droits d'administration), élèves et tuteurs d'entreprise. Activez, désactivez et invitez les utilisateurs ; importez les listes depuis École Directe ou Pronote."
        actions={<Link href="/admin/import" className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"><Upload className="h-4 w-4" />Importer (École Directe / Pronote)</Link>} />

      <ReglagesDocuments />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Comptes" icon={Users} value={toutes.length} hint={`${lignes.enseignant.length} enseignants · ${lignes.etudiant.length} élèves · ${lignes.tuteur.length} tuteurs`} />
        <StatCard label="Comptes actifs" icon={CheckCircle2} tone="emerald" value={actifs} hint={`${toutes.length - actifs} désactivé(s)`} />
        <StatCard label="Jamais invités" icon={Clock} tone={jamais ? "amber" : "emerald"} value={jamais} hint="Aucun lien d'accès envoyé" />
        <StatCard label="Administrateurs" icon={ShieldCheck} tone="indigo" value={admins} hint="Gestion des accès et imports" />
      </div>

      <div className="mt-6">
        <Tabs active={tab} onChange={(t) => { setTab(t); setSel(new Set()); }} tabs={[
          { id: "etudiant", label: `Élèves (${lignes.etudiant.length})`, icon: GraduationCap },
          { id: "enseignant", label: `Enseignants (${lignes.enseignant.length})`, icon: Users },
          { id: "tuteur", label: `Tuteurs entreprise (${lignes.tuteur.length})`, icon: Building2 },
        ]} />
      </div>

      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterChips value={f} onChange={setF} options={[{ value: "tous", label: "Tous" }, { value: "actifs", label: "Actifs" }, { value: "desactives", label: "Désactivés" }, { value: "jamais", label: "Jamais invités" }, { value: "sansemail", label: "E-mail à compléter", count: lignes[tab].filter((l) => emailProvisoire(l.email)).length }]} />
        <div className="flex flex-wrap gap-2">
          <SearchInput value={q} onChange={setQ} placeholder="Nom, e-mail, classe…" />
          <Button variant="secondary" icon={Plus} onClick={() => setAjout(tab)}>Ajouter</Button>
        </div>
      </div>

      {sel.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-indigo-50 px-4 py-2 text-sm text-indigo-900">
          <span className="font-medium">{sel.size} sélectionné(s)</span>
          <Button size="sm" icon={Mail} onClick={() => inviter([...sel])}>Envoyer les invitations</Button>
          <Button size="sm" variant="secondary" icon={Power} onClick={() => { [...sel].forEach((k) => { const [type, id] = k.split(":") as [TypeCompte, string]; actions.majAcces(type, id, { actif: false }); }); toast(`${sel.size} compte(s) désactivé(s)`, "info"); setSel(new Set()); }}>Désactiver</Button>
          <Button size="sm" variant="secondary" icon={CheckCircle2} onClick={() => { [...sel].forEach((k) => { const [type, id] = k.split(":") as [TypeCompte, string]; actions.majAcces(type, id, { actif: true }); }); toast(`${sel.size} compte(s) réactivé(s)`); setSel(new Set()); }}>Réactiver</Button>
        </div>
      )}

      <Card padded={false}>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="w-10 px-4 py-2.5"><label className="inline-flex h-6 w-6 cursor-pointer items-center justify-center"><input type="checkbox" aria-label="Tout sélectionner" checked={tousSel} onChange={() => setSel(tousSel ? new Set() : new Set(cles))} className="h-4 w-4 rounded border-slate-300 text-indigo-600" /></label></th>
                <th className="px-3 py-2.5">Utilisateur</th><th className="px-3 py-2.5">Profil</th><th className="px-3 py-2.5">Accès</th><th className="px-3 py-2.5">Invitation</th><th className="px-3 py-2.5">Dernière connexion</th><th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {liste.map((l) => {
                const k = cleAcces(l.type, l.id);
                const a = accesDe(s, l.type, l.id);
                return (
                  <tr key={k} className={cx("hover:bg-slate-50", !a.actif && "bg-slate-50/70 text-slate-500")}>
                    <td className="px-4 py-2.5"><label className="inline-flex h-6 w-6 cursor-pointer items-center justify-center"><input type="checkbox" aria-label={`Sélectionner ${l.nom}`} checked={sel.has(k)} onChange={() => toggle(k)} className="h-4 w-4 rounded border-slate-300 text-indigo-600" /></label></td>
                    <td className="px-3 py-2.5"><p className="font-medium text-slate-800">{l.nom}</p>{emailProvisoire(l.email) ? <Badge tone="amber" icon={AtSign}>E-mail à compléter</Badge> : <p className="text-xs text-slate-500">{l.email}</p>}</td>
                    <td className="px-3 py-2.5 text-xs text-slate-600">{l.detail}{a.admin && <Badge tone="indigo" icon={ShieldCheck} className="ml-1">Admin</Badge>}</td>
                    <td className="px-3 py-2.5">{a.actif ? <Badge tone="emerald">Actif</Badge> : <Badge tone="rose">Désactivé</Badge>}</td>
                    <td className="px-3 py-2.5 text-xs">{a.invitationLe ? formatDateHeure(a.invitationLe) : <span className="text-slate-500">Jamais</span>}</td>
                    <td className="px-3 py-2.5 text-xs">{a.derniereConnexion ? formatDateHeure(a.derniereConnexion) : "—"}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right">
                      {l.type === "enseignant" && <Button size="sm" variant="ghost" icon={ShieldCheck} disabled={a.admin && admins <= 1} title={a.admin && admins <= 1 ? "Il doit rester au moins un administrateur" : undefined} onClick={() => { actions.majAcces("enseignant", l.id, { admin: !a.admin }); toast(a.admin ? "Droits d'administration retirés" : "Droits d'administration accordés"); }}>{a.admin ? "Retirer admin" : "Rendre admin"}</Button>}
                      {l.tuteurToken && a.actif && !estModeConnecte() && <Button size="sm" variant="ghost" icon={Copy} onClick={() => copierLien(l.tuteurToken!)}>Lien</Button>}
                      <Button size="sm" variant="ghost" icon={AtSign} aria-label={`Modifier l'e-mail de ${l.nom}`} title="Modifier l'adresse e-mail" onClick={() => setEdition(l)} />
                      <Button size="sm" variant="ghost" icon={Mail} disabled={!a.actif || emailProvisoire(l.email)} title={emailProvisoire(l.email) ? "Complétez d'abord l'adresse e-mail" : undefined} onClick={() => inviter([k])}>{a.invitationLe ? "Renvoyer" : "Inviter"}</Button>
                      <Button size="sm" variant={a.actif ? "ghost" : "secondary"} icon={Power} title={a.actif ? "Désactiver l'accès" : undefined} disabled={a.actif && a.admin && admins <= 1} onClick={() => { actions.majAcces(l.type, l.id, { actif: !a.actif }); toast(a.actif ? `Accès de ${l.nom} désactivé` : `Accès de ${l.nom} réactivé`, a.actif ? "info" : "success"); }}>{a.actif ? <span className="sr-only">Désactiver l&apos;accès de {l.nom}</span> : "Réactiver"}</Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="mt-4"><Callout>Mode démonstration : les invitations ne sont pas réellement envoyées. En production, chaque invitation envoie un lien de connexion sécurisé par e-mail (sans mot de passe) et un compte désactivé ne peut plus se connecter.</Callout></div>

      {ajout && <AjoutModal type={ajout} onClose={() => setAjout(null)} />}
      {edition && <EmailModal ligne={edition} existants={toutes} onClose={() => setEdition(null)} />}
    </div>
  );
}

function EmailModal({ ligne, existants, onClose }: { ligne: Ligne; existants: Ligne[]; onClose: () => void }) {
  const [email, setEmail] = useState(emailProvisoire(ligne.email) ? "" : ligne.email);
  const e = email.trim().toLowerCase();
  const pris = existants.some((l) => l.email.toLowerCase() === e && !(l.type === ligne.type && l.id === ligne.id));
  const erreur = e && !emailValide(e) ? "Adresse e-mail invalide" : pris ? "Adresse déjà utilisée par un autre compte" : undefined;
  const ok = !!e && !erreur;
  const valider = () => { if (!ok) return; actions.majEmail(ligne.type, ligne.id, e); toast(`Adresse de ${ligne.nom} enregistrée`); onClose(); };
  return (
    <Modal open onClose={onClose} title={`Adresse e-mail · ${ligne.nom}`}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button disabled={!ok} onClick={valider}>Enregistrer</Button></>}>
      <form onSubmit={(ev) => { ev.preventDefault(); valider(); }}>
        <Field label="E-mail" error={erreur} hint="Le lien de connexion sera envoyé à cette adresse.">
          <Input type="email" autoFocus value={email} onChange={(ev) => setEmail(ev.target.value)} placeholder="prenom.nom@exemple.fr" />
        </Field>
      </form>
    </Modal>
  );
}

function AjoutModal({ type, onClose }: { type: TypeCompte; onClose: () => void }) {
  const [f, setF] = useState({ prenom: "", nom: "", email: "", promo: "DCG1" as Promo, statut: "Inscrit cursus complet" as StatutInscription, alternance: "" as "" | TypeContrat, fonctionE: "Enseignant technique" as Enseignant["fonction"], specialites: [] as UE[], capacite: 4, heures: 0, entreprise: "", fonctionT: "", telephone: "", inviter: true });
  const emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email);
  const ok = f.prenom.trim() && f.nom.trim() && emailOk && (type !== "tuteur" || f.entreprise.trim());
  const titres = { etudiant: "Ajouter un élève", enseignant: "Ajouter un enseignant", tuteur: "Ajouter un tuteur entreprise" };
  return (
    <Modal open onClose={onClose} title={titres[type]}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button disabled={!ok} onClick={() => {
        let id = "";
        if (type === "etudiant") id = actions.ajouterEtudiant({ prenom: f.prenom.trim(), nom: f.nom.trim(), email: f.email.trim(), promo: f.promo, statutInscription: f.statut, alternance: f.alternance || undefined });
        if (type === "enseignant") id = actions.ajouterEnseignant({ prenom: f.prenom.trim(), nom: f.nom.trim(), email: f.email.trim(), fonction: f.fonctionE, specialites: f.specialites, capaciteTutorat: f.capacite, heuresUE13: f.heures });
        if (type === "tuteur") id = actions.ajouterTuteur({ prenom: f.prenom.trim(), nom: f.nom.trim(), email: f.email.trim(), entreprise: f.entreprise.trim(), fonction: f.fonctionT.trim(), telephone: f.telephone.trim() });
        if (f.inviter) actions.inviter([`${type}:${id}`]);
        if (f.inviter && estModeConnecte()) preparerEmailInvitation([f.email]);
        toast(`${f.prenom} ${f.nom} ajouté(e)${f.inviter ? (estModeConnecte() ? " — l'e-mail d'invitation est prêt dans votre messagerie" : " — invitation envoyée (simulée)") : ""}`);
        onClose();
      }}>Ajouter</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Prénom"><Input value={f.prenom} onChange={(e) => setF({ ...f, prenom: e.target.value })} /></Field>
        <Field label="Nom"><Input value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} /></Field>
        <div className="sm:col-span-2"><Field label="E-mail" error={f.email && !emailOk ? "Adresse e-mail invalide" : undefined}><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field></div>
        {type === "etudiant" && <>
          <Field label="Promotion"><Select value={f.promo} onChange={(e) => setF({ ...f, promo: e.target.value as Promo })}>{(["DCG1", "DCG2", "DCG3"] as const).map((p) => <option key={p} value={p}>{promoLabel(p)}</option>)}</Select></Field>
          <div className="sm:col-span-2"><Field label="Profil" hint="Parcours scolaire (stages avec convention) ou alternant (contrat) : un élève ne peut pas être les deux."><Select value={f.alternance} onChange={(e) => setF({ ...f, alternance: e.target.value as "" | TypeContrat })}>{LIBELLES_PROFIL.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</Select></Field></div>
          <Field label="Statut d'inscription"><Select value={f.statut} onChange={(e) => setF({ ...f, statut: e.target.value as StatutInscription })}>{(["Inscrit cursus complet", "Dispensé BTS CG", "Admis parallèle - Rattrapage P1/P2"] as const).map((x) => <option key={x} value={x}>{LIBELLE_INSCRIPTION[x]}</option>)}</Select></Field>
        </>}
        {type === "enseignant" && <>
          <Field label="Fonction"><Select value={f.fonctionE} onChange={(e) => setF({ ...f, fonctionE: e.target.value as Enseignant["fonction"] })}>{(["Coordination UE 13", "Enseignant UE 13", "Enseignant technique"] as const).map((x) => <option key={x}>{x}</option>)}</Select></Field>
          <Field label="Capacité de tutorat"><Input type="number" min={0} value={f.capacite} onChange={(e) => setF({ ...f, capacite: Number(e.target.value) })} /></Field>
          <Field label="Heures d'enseignement UE 13 / an"><Input type="number" min={0} value={f.heures} onChange={(e) => setF({ ...f, heures: Number(e.target.value) })} /></Field>
          <div className="sm:col-span-2">
            <p className="mb-1 text-xs font-medium text-slate-700">Spécialités</p>
            <div className="flex flex-wrap gap-1.5">{UES.map((u) => { const on = f.specialites.includes(u.code); return <button key={u.code} type="button" title={u.libelle} onClick={() => setF({ ...f, specialites: on ? f.specialites.filter((x) => x !== u.code) : [...f.specialites, u.code] })} className={cx("rounded-full px-2.5 py-1 text-xs ring-1 ring-inset", on ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-slate-600 ring-slate-300")}>{u.code}</button>; })}</div>
          </div>
        </>}
        {type === "tuteur" && <>
          <Field label="Entreprise / organisme"><Input value={f.entreprise} onChange={(e) => setF({ ...f, entreprise: e.target.value })} /></Field>
          <Field label="Fonction"><Input value={f.fonctionT} onChange={(e) => setF({ ...f, fonctionT: e.target.value })} /></Field>
          <Field label="Téléphone"><Input value={f.telephone} onChange={(e) => setF({ ...f, telephone: e.target.value })} /></Field>
        </>}
        <div className="sm:col-span-2"><Checkbox checked={f.inviter} onChange={(v) => setF({ ...f, inviter: v })} label="Envoyer l'invitation d'accès immédiatement" /></div>
      </div>
    </Modal>
  );
}
