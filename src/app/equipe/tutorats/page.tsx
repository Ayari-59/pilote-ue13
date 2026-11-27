"use client";
import { useState } from "react";
import { Scale, Wand2, GraduationCap, Clock, UserCheck } from "lucide-react";
import { actions, useAppState } from "@/lib/store";
import { chargeTutorat, problematiqueRetenue, promoLabel, attributionAutomatique } from "@/lib/rules";
import { Badge, Button, Callout, Card, FilterChips, Modal, PageHeader, ProgressBar, SearchInput, Select, toast, Avatar } from "@/components/ui";

export default function Tutorats() {
  const s = useAppState();
  const [q, setQ] = useState("");
  const [f, setF] = useState<"tous" | "sans">("tous");
  const [apercu, setApercu] = useState(false);

  const totalSuivis = s.etudiants.filter((e) => e.tuteurPedagogiqueId).length;
  const totalCapacite = s.enseignants.reduce((n, t) => n + t.capaciteTutorat, 0);
  const sans = s.etudiants.filter((e) => e.promo !== "DCG1" && !e.tuteurPedagogiqueId);
  const propositions = attributionAutomatique(s);
  const nom = (id: string) => { const t = s.enseignants.find((x) => x.id === id); return t ? `${t.prenom} ${t.nom}` : "—"; };

  const etudiants = s.etudiants.filter((e) => e.promo !== "DCG1")
    .filter((e) => f === "tous" || !e.tuteurPedagogiqueId)
    .filter((e) => !q || `${e.prenom} ${e.nom}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageHeader icon={Scale} title="Équité & répartition des tutorats"
        subtitle="Compteur en temps réel du suivi individuel de rapport par enseignant, distinct des heures d'enseignement UE 13. L'attribution automatique croise l'UE de la problématique et la spécialité / charge disponible."
        actions={<Button icon={Wand2} disabled={!sans.length} onClick={() => setApercu(true)}>Attribution automatique équitable ({sans.length})</Button>} />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Card><p className="text-xs uppercase text-slate-500">Étudiants suivis</p><p className="text-2xl font-semibold">{totalSuivis}</p><p className="text-xs text-slate-500">sur {totalCapacite} places de tutorat</p></Card>
        <Card><p className="text-xs uppercase text-slate-500">Sans tuteur pédagogique</p><p className={`text-2xl font-semibold ${sans.length ? "text-amber-600" : "text-emerald-600"}`}>{sans.length}</p><p className="text-xs text-slate-500">DCG 2 et DCG 3</p></Card>
        <Card><p className="text-xs uppercase text-slate-500">Heures d&apos;enseignement UE 13</p><p className="text-2xl font-semibold">{s.enseignants.reduce((n, t) => n + t.heuresUE13, 0)} h</p><p className="text-xs text-slate-500">face à face pédagogique (hors suivi)</p></Card>
      </div>

      <Card title="Charge par enseignant" icon={UserCheck} padded={false}>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-5 py-2.5">Enseignant</th><th className="px-3 py-2.5">Spécialités</th><th className="px-3 py-2.5"><Clock className="mr-1 inline h-3.5 w-3.5" />Enseignement UE 13</th><th className="px-3 py-2.5 w-64"><GraduationCap className="mr-1 inline h-3.5 w-3.5" />Suivi individuel de rapport</th><th className="px-3 py-2.5">Tutorés</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {s.enseignants.map((t) => {
                const n = chargeTutorat(s, t.id);
                const tutores = s.etudiants.filter((e) => e.tuteurPedagogiqueId === t.id);
                return (
                  <tr key={t.id}>
                    <td className="px-5 py-3"><div className="flex items-center gap-2"><Avatar prenom={t.prenom} nom={t.nom} /><div><p className="font-medium">{t.prenom} {t.nom}</p><p className="text-xs text-slate-400">{t.fonction}</p></div></div></td>
                    <td className="px-3 py-3"><div className="flex flex-wrap gap-1">{t.specialites.map((u) => <Badge key={u} tone={u === "UE 13" ? "indigo" : "sky"}>{u}</Badge>)}</div></td>
                    <td className="px-3 py-3">{t.heuresUE13 ? <span className="font-medium">{t.heuresUE13} h / an</span> : <span className="text-xs text-slate-400">—</span>}</td>
                    <td className="px-3 py-3"><div className="mb-1 flex justify-between text-xs"><span className="font-semibold">{n} / {t.capaciteTutorat} étudiants</span>{n >= t.capaciteTutorat && <Badge tone="rose">Complet</Badge>}</div><ProgressBar value={n} max={t.capaciteTutorat} size="sm" tone={n >= t.capaciteTutorat ? "rose" : n / t.capaciteTutorat > 0.7 ? "amber" : "emerald"} /></td>
                    <td className="px-3 py-3 text-xs text-slate-600">{tutores.map((e) => `${e.prenom} ${e.nom[0]}.`).join(", ") || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="mt-6" title="Affectation des tuteurs pédagogiques (DCG 2 & DCG 3)" icon={GraduationCap} padded={false}
        actions={<><FilterChips value={f} onChange={setF} options={[{ value: "tous", label: "Tous" }, { value: "sans", label: "Sans tuteur", count: sans.length }]} /><SearchInput value={q} onChange={setQ} /></>}>
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-5 py-2.5">Étudiant</th><th className="px-3 py-2.5">Promo</th><th className="px-3 py-2.5">Problématique (UE)</th><th className="px-3 py-2.5">Tuteur pédagogique</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {etudiants.map((e) => {
              const pb = problematiqueRetenue(e) ?? e.rapport.problematiques[0];
              return (
                <tr key={e.id}>
                  <td className="px-5 py-2.5 font-medium">{e.prenom} {e.nom}</td>
                  <td className="px-3 py-2.5"><Badge tone="indigo">{promoLabel(e.promo)}</Badge></td>
                  <td className="px-3 py-2.5 text-xs">{pb ? <><Badge tone="sky">{pb.ue}</Badge> <span className="text-slate-600">{pb.intitule.slice(0, 60)}{pb.intitule.length > 60 ? "…" : ""}</span></> : <span className="text-slate-400">Aucune piste</span>}</td>
                  <td className="px-3 py-2.5">
                    <Select value={e.tuteurPedagogiqueId ?? ""} onChange={(ev) => { actions.setTuteurPedagogique(e.id, ev.target.value); toast("Tuteur pédagogique mis à jour"); }} className="max-w-xs">
                      <option value="">— Non attribué —</option>
                      {s.enseignants.map((t) => { const n = chargeTutorat(s, t.id); return <option key={t.id} value={t.id} disabled={n >= t.capaciteTutorat && e.tuteurPedagogiqueId !== t.id}>{t.prenom} {t.nom} ({n}/{t.capaciteTutorat}){pb && t.specialites.includes(pb.ue) ? " ★" : ""}</option>; })}
                    </Select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <Modal open={apercu} onClose={() => setApercu(false)} size="lg" title="Aperçu de l'attribution automatique équitable"
        footer={<><Button variant="secondary" onClick={() => setApercu(false)}>Annuler</Button><Button icon={Wand2} disabled={!propositions.length} onClick={() => { const r = actions.attributionAutomatique(); toast(`${r.length} tuteur(s) attribué(s)`); setApercu(false); }}>Appliquer {propositions.length} attribution(s)</Button></>}>
        <Callout>Algorithme : pour chaque étudiant sans tuteur (DCG 3 en priorité), sélection parmi les enseignants spécialistes de l&apos;UE de la problématique ayant de la capacité, puis de celui dont le ratio charge / capacité est le plus faible. À défaut de spécialiste disponible, l&apos;enseignant le moins chargé est retenu.</Callout>
        <table className="mt-4 min-w-full text-sm">
          <thead className="text-left text-xs uppercase text-slate-500"><tr><th className="py-2">Étudiant</th><th>Tuteur proposé</th><th>Motif</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {propositions.map((p) => { const e = s.etudiants.find((x) => x.id === p.etudiantId); return <tr key={p.etudiantId}><td className="py-2 font-medium">{e?.prenom} {e?.nom}</td><td>{nom(p.enseignantId)}</td><td className="text-xs text-slate-500">{p.raison}</td></tr>; })}
          </tbody>
        </table>
        {propositions.length < sans.length && <div className="mt-3"><Callout tone="amber">{sans.length - propositions.length} étudiant(s) ne peuvent être affectés : capacité de tutorat épuisée.</Callout></div>}
      </Modal>
    </div>
  );
}
