"use client";
import { useState } from "react";
import Link from "next/link";
import { Building2, Copy, RefreshCw, ExternalLink, Mail, Phone, CalendarClock, Award, CheckCircle2 } from "lucide-react";
import { actions, useAppState, estModeConnecte } from "@/lib/store";
import { formatDate, formatDateHeure, promoLabel, libelleStage } from "@/lib/rules";
import { Badge, Button, Card, FilterChips, Modal, PageHeader, SearchInput, StatutBadge, Textarea, toast, Field, Avatar } from "@/components/ui";

export default function Tuteurs() {
  const s = useAppState();
  const [q, setQ] = useState("");
  const [f, setF] = useState<"tous" | "eval" | "mi">("tous");
  const [mp, setMp] = useState<string | null>(null);
  const [com, setCom] = useState("");

  const lien = (token: string) => `${typeof window !== "undefined" ? window.location.origin + window.location.pathname.replace(/\/equipe\/tuteurs\/?$/, "/") : ""}${process.env.NEXT_PUBLIC_STATIC_SITE ? "#magic-" : "magic/"}${token}`;
  const copier = async (token: string) => {
    try { await navigator.clipboard.writeText(lien(token)); toast("Lien de connexion copié dans le presse-papiers"); }
    catch { toast(lien(token), "info"); }
  };

  const tuteurs = s.tuteurs.filter((t) => !q || `${t.prenom} ${t.nom} ${t.entreprise}`.toLowerCase().includes(q.toLowerCase()))
    .filter((t) => {
      const st = s.stages.filter((x) => x.tuteurId === t.id);
      if (f === "eval") return st.some((x) => !x.evaluation);
      if (f === "mi") return st.some((x) => !x.pointMiParcours.fait);
      return true;
    });

  const stageMp = s.stages.find((x) => x.id === mp);

  return (
    <div>
      <PageHeader eyebrow="Relations entreprises" icon={Building2} title="Tuteurs entreprise"
        subtitle="Annuaire des tuteurs reliés aux stages DCG 1 et DCG 2, suivi du point mi-parcours, statut de l'évaluation de fin de stage et accès par lien de connexion personnel." />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterChips value={f} onChange={setF} options={[{ value: "tous", label: "Tous", count: s.tuteurs.length }, { value: "mi", label: "Mi-parcours à faire" }, { value: "eval", label: "Évaluation en attente" }]} />
        <SearchInput value={q} onChange={setQ} placeholder="Nom, organisation…" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {tuteurs.map((t) => {
          const stages = s.stages.filter((x) => x.tuteurId === t.id).sort((a, b) => b.dateDebut.localeCompare(a.dateDebut));
          return (
            <Card key={t.id} title={<span className="flex items-center gap-2"><Avatar prenom={t.prenom} nom={t.nom} tone="emerald" />{t.prenom} {t.nom}</span>} subtitle={`${t.fonction} — ${t.entreprise}`}>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                <span><Mail className="mr-1 inline h-3.5 w-3.5" />{t.email}</span>
                <span><Phone className="mr-1 inline h-3.5 w-3.5" />{t.telephone}</span>
                <span className="text-slate-500">Dernier accès : {t.dernierAcces ? formatDateHeure(t.dernierAcces) : "jamais"}</span>
              </div>
              {estModeConnecte() ? (
                <p className="mt-3 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">Connexion par lien e-mail à l&apos;adresse ci-dessus (accès géré dans Administration).</p>
              ) : <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-2">
                <code className="flex-1 truncate text-xs text-slate-600">/magic/{t.magicToken}</code>
                <Button size="sm" variant="secondary" icon={Copy} onClick={() => copier(t.magicToken)}>Copier le lien de connexion</Button>
                <Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => { actions.regenererMagicLink(t.id); toast("Nouveau lien généré, l'ancien est révoqué"); }} aria-label="Régénérer" />
                <Link href={`/magic/${t.magicToken}`} className="inline-flex min-h-6 items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"><ExternalLink className="h-3.5 w-3.5" />Tester</Link>
              </div>}
              <div className="mt-3 space-y-2">
                {stages.length === 0 && <p className="text-sm text-slate-500">Aucun stagiaire.</p>}
                {stages.map((st) => {
                  const e = s.etudiants.find((x) => x.id === st.etudiantId);
                  return (
                    <div key={st.id} className="rounded-lg border border-slate-200 p-2.5 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium">{e?.prenom} {e?.nom} <Badge tone={st.contrat ? "violet" : "indigo"}>{libelleStage(st)}</Badge></span>
                        <span className="text-xs text-slate-500">{formatDate(st.dateDebut)} → {formatDate(st.dateFin)}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        <CalendarClock className="h-3.5 w-3.5 text-slate-500" />Mi-parcours : {st.pointMiParcours.fait ? <Badge tone="emerald">Fait le {formatDate(st.pointMiParcours.date)}</Badge> : <><Badge tone="amber">À réaliser</Badge><Button size="sm" variant="ghost" onClick={() => { setMp(st.id); setCom(""); }}>Saisir</Button></>}
                        <Award className="ml-2 h-3.5 w-3.5 text-slate-500" />Évaluation : {st.evaluation ? <Badge tone="emerald" icon={CheckCircle2}>Reçue</Badge> : <Badge>En attente</Badge>}
                        <span className="ml-2">Attestation : <StatutBadge statut={st.attestation.statut} /></span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={!!stageMp} onClose={() => setMp(null)} title="Compte rendu du point mi-parcours"
        footer={<><Button variant="secondary" onClick={() => setMp(null)}>Annuler</Button><Button onClick={() => { if (stageMp) actions.enregistrerPointMiParcours(stageMp.id, com); toast("Point mi-parcours enregistré"); setMp(null); }}>Enregistrer</Button></>}>
        <Field label="Synthèse de l'échange tuteur entreprise / tuteur pédagogique"><Textarea rows={4} value={com} onChange={(e) => setCom(e.target.value)} /></Field>
      </Modal>
    </div>
  );
}
