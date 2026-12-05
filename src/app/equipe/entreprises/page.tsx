"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Building, Building2, Mail, Phone, Users, FileSignature, Send, ArrowRight, History, Briefcase, MapPin } from "lucide-react";
import { useAppState } from "@/lib/store";
import { etatConvention, formatDate, libelleStage, ORDRE_SIGNATURE, LIBELLE_SIGNATAIRE, prochainSignataire, promoLabel, stageTermine, today } from "@/lib/rules";
import { Badge, Button, Card, FilterChips, Modal, PageHeader } from "@/components/ui";
import { BadgeConvention } from "@/components/Convention";
import { EnTeteFiche, FriseEtapes, Historique, Indicateur, Info, SectionFiche, TableDonnees, type Colonne, type EvenementHistorique } from "@/components/donnees";
import type { AppState, Stage } from "@/lib/types";

/** Organisation d'accueil, reconstituée à partir des stages, des tuteurs et des candidatures déjà saisis */
interface Organisation {
  cle: string;
  nom: string;
  villes: string[];
  secteurs: string[];
  stages: Stage[];
  tuteurIds: string[];
  candidatures: number;
}

const normaliser = (x: string) => x.trim().toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/\s+/g, " ");

function organisations(s: AppState): Organisation[] {
  const m = new Map<string, Organisation>();
  const get = (nom: string) => {
    const cle = normaliser(nom);
    if (!m.has(cle)) m.set(cle, { cle, nom: nom.trim(), villes: [], secteurs: [], stages: [], tuteurIds: [], candidatures: 0 });
    return m.get(cle)!;
  };
  for (const st of s.stages) {
    if (!st.entreprise) continue;
    const o = get(st.entreprise);
    o.stages.push(st);
    if (st.ville && !o.villes.includes(st.ville)) o.villes.push(st.ville);
    if (st.secteur && !o.secteurs.includes(st.secteur)) o.secteurs.push(st.secteur);
    if (st.tuteurId && !o.tuteurIds.includes(st.tuteurId)) o.tuteurIds.push(st.tuteurId);
  }
  for (const t of s.tuteurs) {
    if (!t.entreprise) continue;
    const o = get(t.entreprise);
    if (!o.tuteurIds.includes(t.id)) o.tuteurIds.push(t.id);
  }
  // Les candidatures ne créent pas d'organisation : elles complètent celles qui accueillent ou ont accueilli
  for (const c of s.candidatures) { const o = m.get(normaliser(c.entreprise)); if (o) o.candidatures++; }
  return [...m.values()];
}

const enCours = (st: Stage) => st.dateDebut <= today() && !stageTermine(st);
const aVenir = (st: Stage) => st.dateDebut > today();

type Filtre = "toutes" | "accueil" | "attente";

export default function Entreprises() {
  const s = useAppState();
  const [f, setF] = useState<Filtre>("toutes");
  const [fiche, setFiche] = useState<string | null>(null);
  const orgs = useMemo(() => organisations(s), [s]);
  const conventionsEnAttente = (o: Organisation) => o.stages.filter((st) => !st.contrat && etatConvention(st) !== "Signée").length;
  const actives = (o: Organisation) => o.stages.filter((st) => enCours(st) || aVenir(st)).length;
  const lignes = orgs.filter((o) => f === "toutes" || (f === "accueil" ? actives(o) > 0 : conventionsEnAttente(o) > 0));
  const nomEtu = (id: string) => { const e = s.etudiants.find((x) => x.id === id); return e ? `${e.prenom} ${e.nom}` : "—"; };

  const colonnes: Colonne<Organisation>[] = [
    { id: "nom", titre: "Organisation", mobile: "titre", tri: (o) => o.nom,
      rendu: (o) => <span><span className="font-medium text-slate-900">{o.nom}</span><span className="hidden text-xs text-slate-500 md:block">{o.secteurs.join(" · ") || "Secteur non renseigné"}</span></span> },
    { id: "ville", titre: "Ville", tri: (o) => o.villes[0] ?? "", rendu: (o) => o.villes.join(", ") || <span className="text-slate-500">—</span> },
    { id: "stages", titre: "Stagiaires accueillis", tri: (o) => o.stages.length, className: "text-right md:text-left",
      rendu: (o) => <span className="tabular">{o.stages.length}{actives(o) > 0 && <span className="ml-1.5 text-xs text-emerald-700">dont {actives(o)} en cours ou à venir</span>}</span> },
    { id: "tuteurs", titre: "Tuteurs", tri: (o) => o.tuteurIds.length,
      rendu: (o) => o.tuteurIds.length ? <span className="text-slate-700">{o.tuteurIds.map((id) => { const t = s.tuteurs.find((x) => x.id === id); return t ? `${t.prenom} ${t.nom}` : ""; }).filter(Boolean).join(", ")}</span> : <span className="text-slate-500">Aucun</span> },
    { id: "conventions", titre: "Conventions", tri: (o) => conventionsEnAttente(o),
      rendu: (o) => conventionsEnAttente(o) ? <Badge tone="amber">{conventionsEnAttente(o)} à finaliser</Badge> : <Badge tone="emerald">À jour</Badge> },
    { id: "candidatures", titre: "Candidatures reçues", tri: (o) => o.candidatures, mobile: "masque", rendu: (o) => <span className="tabular text-slate-600">{o.candidatures}</span> },
  ];

  const org = orgs.find((o) => o.cle === fiche);
  const totalActives = orgs.filter((o) => actives(o) > 0).length;

  return (
    <div>
      <PageHeader icon={Building} eyebrow="Relations entreprises" title="Entreprises d'accueil"
        subtitle="Organisations qui accueillent ou ont accueilli vos étudiants, reconstituées à partir des stages, des tuteurs et des candidatures enregistrés. Cliquez sur une ligne pour ouvrir la fiche."
        actions={<Link href="/equipe/tuteurs"><Button variant="secondary" icon={Building2}>Tuteurs entreprise</Button></Link>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicateur label="Organisations" icon={Building} value={orgs.length} hint="Ayant accueilli au moins un stagiaire ou un tuteur" />
        <Indicateur label="Accueil en cours ou à venir" icon={Briefcase} tone="emerald" value={totalActives} hint="Organisations avec un stage actif" />
        <Indicateur label="Tuteurs entreprise" icon={Users} tone="sky" value={s.tuteurs.length} hint="Accès externe par lien sécurisé" href="/equipe/tuteurs" />
        <Indicateur label="Conventions à finaliser" icon={FileSignature} tone={orgs.some((o) => conventionsEnAttente(o)) ? "amber" : "emerald"} value={orgs.reduce((n, o) => n + conventionsEnAttente(o), 0)} hint="Non créées ou en cours de signature" href="/equipe/conventions" />
      </div>

      <Card className="mt-6" padded={false}>
        <TableDonnees lignes={lignes} colonnes={colonnes} cle={(o) => o.cle} libelleLigne="organisation" onLigne={(o) => setFiche(o.cle)}
          recherche={(o) => `${o.nom} ${o.villes.join(" ")} ${o.secteurs.join(" ")}`} placeholder="Organisation, ville, secteur…" triInitial={{ id: "nom", sens: "asc" }}
          vide="Aucune organisation pour ce filtre" videTexte="Une organisation apparaît dès qu'un stage ou un tuteur y est rattaché."
          filtres={<FilterChips value={f} onChange={setF} options={[
            { value: "toutes", label: "Toutes", count: orgs.length },
            { value: "accueil", label: "Accueil en cours ou à venir", count: totalActives },
            { value: "attente", label: "Convention à finaliser", count: orgs.filter((o) => conventionsEnAttente(o) > 0).length },
          ]} />}
          actions={(o) => <Button size="sm" variant="secondary" icon={ArrowRight} onClick={() => setFiche(o.cle)}>Fiche</Button>} />
      </Card>

      <Modal open={!!org} onClose={() => setFiche(null)} size="lg" title="Fiche entreprise">
        {org && <FicheEntreprise s={s} o={org} nomEtu={nomEtu} />}
      </Modal>
    </div>
  );
}

function FicheEntreprise({ s, o, nomEtu }: { s: AppState; o: Organisation; nomEtu: (id: string) => string }) {
  const stages = [...o.stages].sort((a, b) => b.dateDebut.localeCompare(a.dateDebut));
  const evenements: EvenementHistorique[] = [];
  for (const st of stages) {
    evenements.push({ date: st.dateDebut, texte: <>Début du {libelleStage(st).toLowerCase()} de <b>{nomEtu(st.etudiantId)}</b></> });
    if (stageTermine(st)) evenements.push({ date: st.dateFin, texte: <>Fin du stage de <b>{nomEtu(st.etudiantId)}</b></> });
    if (st.conventionDoc) evenements.push({ date: st.conventionDoc.dateCreation, texte: <>Convention {st.conventionDoc.reference} créée</> });
    for (const r of ORDRE_SIGNATURE) { const sg = st.conventionDoc?.signatures[r]; if (sg) evenements.push({ date: sg.date, ton: "succes", texte: <>Convention signée par {LIBELLE_SIGNATAIRE[r].toLowerCase()} ({sg.nom})</> }); }
    if (st.conventionManuelle) evenements.push({ date: st.conventionManuelle.valideLe, ton: "succes", texte: <>Convention signée à la main validée par {st.conventionManuelle.validePar}</> });
    if (st.attestation.dateSignature) evenements.push({ date: st.attestation.dateSignature, ton: "succes", texte: <>Attestation de stage signée ({nomEtu(st.etudiantId)})</> });
    if (st.evaluation) evenements.push({ date: st.evaluation.date, texte: <>Évaluation de fin de stage transmise ({nomEtu(st.etudiantId)})</> });
  }
  return (
    <div className="space-y-6">
      <EnTeteFiche icone={Building} titre={o.nom}
        sousTitre={<span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{o.villes.join(", ") || "Ville non renseignée"}</span>}
        badges={<>{o.secteurs.map((x) => <Badge key={x}>{x}</Badge>)}<Badge tone="indigo">{o.stages.length} stagiaire{o.stages.length > 1 ? "s" : ""}</Badge></>} />

      <div className="grid gap-6 md:grid-cols-2">
        <SectionFiche titre="Informations principales" icone={Briefcase}>
          <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 px-3">
            <Info libelle="Stages accueillis">{o.stages.length}</Info>
            <Info libelle="En cours ou à venir">{o.stages.filter((st) => enCours(st) || aVenir(st)).length}</Info>
            <Info libelle="Candidatures reçues">{o.candidatures}</Info>
            <Info libelle="Dernier accueil">{stages[0] ? formatDate(stages[0].dateDebut) : "—"}</Info>
          </dl>
        </SectionFiche>
        <SectionFiche titre="Tuteurs" icone={Users}>
          {o.tuteurIds.length === 0 ? <p className="text-sm text-slate-500">Aucun tuteur enregistré.</p> : (
            <ul className="space-y-2">
              {o.tuteurIds.map((id) => { const t = s.tuteurs.find((x) => x.id === id); if (!t) return null; return (
                <li key={id} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  <p className="font-medium text-slate-900">{t.prenom} {t.nom} <span className="font-normal text-slate-500">· {t.fonction}</span></p>
                  <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-500">
                    <a href={`mailto:${t.email}`} className="inline-flex items-center gap-1 hover:text-indigo-700"><Mail className="h-3 w-3" />{t.email}</a>
                    {t.telephone && <a href={`tel:${t.telephone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 hover:text-indigo-700"><Phone className="h-3 w-3" />{t.telephone}</a>}
                  </p>
                </li>); })}
            </ul>
          )}
        </SectionFiche>
      </div>

      <SectionFiche titre="Stages et conventions" icone={FileSignature} action={<Link href="/equipe/conventions" className="text-xs font-medium text-indigo-600 hover:underline">Gérer les conventions</Link>}>
        <ul className="space-y-2">
          {stages.map((st) => { const prochain = prochainSignataire(st); return (
            <li key={st.id} className="rounded-lg border border-slate-200 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm"><span className="font-medium text-slate-900">{nomEtu(st.etudiantId)}</span> <Badge tone="indigo">{promoLabel(st.niveau)}</Badge></p>
                <span className="text-xs text-slate-500">{formatDate(st.dateDebut)} → {formatDate(st.dateFin)} · {st.semaines} sem.</span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                {!st.contrat && <FriseEtapes compacte etapes={ORDRE_SIGNATURE.map((r) => ({ libelle: LIBELLE_SIGNATAIRE[r], fait: !!st.conventionDoc?.signatures[r] || !!st.conventionManuelle, actif: prochain === r }))} />}
                <BadgeConvention st={st} />
              </div>
            </li>); })}
        </ul>
      </SectionFiche>

      <SectionFiche titre="Historique" icone={History}><Historique evenements={evenements} /></SectionFiche>
      {o.candidatures > 0 && <p className="flex items-center gap-1.5 text-xs text-slate-500"><Send className="h-3.5 w-3.5" />{o.candidatures} candidature{o.candidatures > 1 ? "s" : ""} d&apos;étudiants adressée{o.candidatures > 1 ? "s" : ""} à cette organisation.</p>}
    </div>
  );
}
