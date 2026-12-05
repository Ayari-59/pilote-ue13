"use client";
import { useMemo, useState } from "react";
import { Users, ArrowRight, GraduationCap, AlertTriangle, Repeat } from "lucide-react";
import { useAppState } from "@/lib/store";
import { REGLES, calculerAlertes, estAlternant, promoLabel, semainesValidees, stagesDe, type Alerte } from "@/lib/rules";
import { Badge, Button, Card, FilterChips, PageHeader } from "@/components/ui";
import { DossierEtudiantModal, JaugeSemaines } from "@/components/shared";
import { BadgeAlternant } from "@/components/Alternance";
import { BadgeConvention } from "@/components/Convention";
import { Indicateur, TableDonnees, type Colonne } from "@/components/donnees";
import type { Etudiant, Promo } from "@/lib/types";

type Filtre = "tous" | Promo | "alertes" | "alternants";

/** Liste unique des étudiants de l'établissement : recherche, filtres, tri, accès au dossier */
export default function Etudiants() {
  const s = useAppState();
  const [f, setF] = useState<Filtre>("tous");
  const [dossier, setDossier] = useState<string | null>(null);
  const alertes = useMemo(() => calculerAlertes(s), [s]);
  const alertesDe = (id: string) => alertes.filter((a: Alerte) => a.etudiantId === id);

  const lignes = s.etudiants.filter((e) =>
    f === "tous" ? true : f === "alertes" ? alertesDe(e.id).length > 0 : f === "alternants" ? estAlternant(s, e.id) : e.promo === f);
  const nb = (p: Promo) => s.etudiants.filter((e) => e.promo === p).length;
  const aAccompagner = s.etudiants.filter((e) => alertesDe(e.id).some((a) => a.gravite === "bloquant")).length;
  const alternants = s.etudiants.filter((e) => estAlternant(s, e.id)).length;
  const tuteurPeda = (e: Etudiant) => { const t = s.enseignants.find((x) => x.id === e.tuteurPedagogiqueId); return t ? `${t.prenom} ${t.nom}` : ""; };
  const dernierStage = (e: Etudiant) => stagesDe(s, e.id).sort((a, b) => b.dateDebut.localeCompare(a.dateDebut))[0];

  const colonnes: Colonne<Etudiant>[] = [
    { id: "nom", titre: "Étudiant", mobile: "titre", tri: (e) => `${e.nom} ${e.prenom}`,
      rendu: (e) => <span className="block min-w-0"><span className="font-medium text-slate-900">{e.prenom} {e.nom}</span><BadgeAlternant s={s} etudiantId={e.id} />
        <span className="hidden max-w-[15rem] truncate text-xs font-normal text-slate-500 md:block">{e.statutInscription !== "Inscrit cursus complet" ? e.statutInscription : e.email}</span></span> },
    { id: "promo", titre: "Promo", tri: (e) => e.promo, rendu: (e) => <Badge tone="indigo">{promoLabel(e.promo)}</Badge> },
    { id: "semaines", titre: "Semaines", tri: (e) => semainesValidees(s, e), rendu: (e) => <JaugeSemaines s={s} e={e} compact /> },
    { id: "stage", titre: "Dernier stage", tri: (e) => dernierStage(e)?.entreprise ?? "",
      rendu: (e) => { const st = dernierStage(e); return st ? <span className="block min-w-0"><span className="block max-w-[14rem] truncate text-slate-700" title={st.entreprise}>{st.entreprise}</span><BadgeConvention st={st} /></span> : <span className="text-slate-500">Aucun</span>; } },
    { id: "tuteur", titre: "Tuteur pédagogique", tri: (e) => tuteurPeda(e), rendu: (e) => tuteurPeda(e) || <span className="text-slate-500">Non attribué</span>, mobile: "masque" },
    { id: "alertes", titre: "Alertes", tri: (e) => alertesDe(e.id).length,
      rendu: (e) => { const a = alertesDe(e.id); const b = a.filter((x) => x.gravite === "bloquant").length; return a.length ? <Badge tone={b ? "rose" : "amber"} icon={AlertTriangle}>{a.length}</Badge> : <Badge tone="emerald">À jour</Badge>; } },
  ];

  return (
    <div>
      <PageHeader icon={Users} eyebrow="Parcours étudiants" title="Tous les étudiants"
        subtitle="Liste unique des étudiants, toutes promotions confondues. Cliquez sur une ligne pour ouvrir le dossier pluriannuel complet." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicateur label="Étudiants suivis" icon={GraduationCap} value={s.etudiants.length} hint={`DCG 1 : ${nb("DCG1")} · DCG 2 : ${nb("DCG2")} · DCG 3 : ${nb("DCG3")}`} />
        <Indicateur label="À accompagner" icon={AlertTriangle} tone={aAccompagner ? "rose" : "emerald"} value={aAccompagner} hint="Au moins une alerte bloquante" />
        <Indicateur label="Alternants" icon={Repeat} tone="violet" value={alternants} hint="Contrat d'apprentissage ou de professionnalisation" href="/equipe/alternance" />
        <Indicateur label={`Quota ${REGLES.semainesMinimum} semaines (DCG 3)`} icon={GraduationCap} tone="emerald" value={`${s.etudiants.filter((e) => e.promo === "DCG3" && semainesValidees(s, e) >= REGLES.semainesMinimum).length} / ${nb("DCG3")}`} hint={`Étudiants de DCG 3 à ${REGLES.semainesMinimum} semaines ou plus`} />
      </div>

      <Card className="mt-6" padded={false}>
        <TableDonnees lignes={lignes} colonnes={colonnes} cle={(e) => e.id} libelleLigne="étudiant"
          recherche={(e) => `${e.prenom} ${e.nom} ${e.email} ${dernierStage(e)?.entreprise ?? ""} ${tuteurPeda(e)}`} placeholder="Nom, e-mail, entreprise…"
          triInitial={{ id: "nom", sens: "asc" }} onLigne={(e) => setDossier(e.id)}
          vide="Aucun étudiant pour ce filtre" videTexte="Les étudiants s'ajoutent par l'import École Directe ou Pronote (menu Paramètres)."
          filtres={<FilterChips value={f} onChange={setF} options={[
            { value: "tous", label: "Tous", count: s.etudiants.length },
            { value: "DCG1", label: "DCG 1", count: nb("DCG1") },
            { value: "DCG2", label: "DCG 2", count: nb("DCG2") },
            { value: "DCG3", label: "DCG 3", count: nb("DCG3") },
            { value: "alertes", label: "Avec alertes", count: s.etudiants.filter((e) => alertesDe(e.id).length > 0).length },
            { value: "alternants", label: "Alternants", count: alternants },
          ]} />}
          actions={(e) => <Button size="sm" variant="secondary" icon={ArrowRight} onClick={() => setDossier(e.id)}>Dossier</Button>} />
      </Card>

      <DossierEtudiantModal s={s} etudiantId={dossier} onClose={() => setDossier(null)} />
    </div>
  );
}
