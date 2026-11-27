// Module « Cours UE 13 » : progression par promotion (séquences → séances), supports en lien
// (aucun fichier stocké), livrable préparé par chaque séance et auto-évaluation par QCM.
// Le contenu ci-dessous est un EXEMPLE de démonstration, à remplacer par la progression de l'équipe.
import type { AppState, Etudiant, LivrableLie, Promo, Seance, SequenceCours } from "./types";

export const LIVRABLES: Record<LivrableLie, { libelle: string; ancre: string }> = {
  "cv-lm": { libelle: "CV & lettre de motivation", ancre: "CV & lettre de motivation" },
  candidatures: { libelle: "Mes candidatures (5 minimum)", ancre: "Mes candidatures" },
  observation: { libelle: "Fiche d'observation Com. Pro", ancre: "Ma fiche d'observation" },
  problematiques: { libelle: "Pistes de problématique", ancre: "Mes pistes de problématique" },
  rapport: { libelle: "Rapport de stage (dépôt versionné)", ancre: "Dépôt versionné du rapport" },
  "charte-ia": { libelle: "Annexe 1 : Charte des usages de l'IA", ancre: "Dépôt versionné du rapport" },
  soutenance: { libelle: "Soutenance (blanche puis officielle)", ancre: "Mes livrables" },
};

const s = (id: string, titre: string, date: string, objectifs: string[], notions: string[], extra: Partial<Seance> = {}): Seance => ({
  id, titre, date, dureeMin: 120, objectifs, notions, supports: [], publiee: true, ...extra,
});
const sup = (id: string, titre: string, type: Seance["supports"][number]["type"], url = "https://drive.example.com/ue13/" + id) => ({ id, titre, type, url });

export const COURS_DEMO: SequenceCours[] = [
  {
    id: "sq1-1", promo: "DCG1", titre: "Se présenter et candidater", objectif: "Construire des outils de candidature professionnels et mener une prospection active.",
    seances: [
      s("se1-1", "Le CV qui se lit en 30 secondes", "2026-09-22", ["Hiérarchiser l'information", "Adapter le CV à une cible"], ["Lisibilité", "Mots-clés", "Accroche"], { livrable: "cv-lm", supports: [sup("cv-diapo", "Diaporama : le CV efficace", "Diaporama"), sup("cv-ex", "Exercice : réécrire un CV", "Exercice")], aFaire: "Déposer la V1 de votre CV sur le portail." , devoir: { consigne: "Réécrivez l'accroche de votre CV pour une offre de stage réelle (collez l'annonce et votre accroche).", dateLimite: "2026-10-06", format: "texte" } }),
      s("se1-2", "La lettre de motivation « vous / moi / nous »", "2026-09-29", ["Structurer une lettre en trois temps", "Personnaliser selon l'organisation ciblée"], ["Structure vous / moi / nous", "Registre de langue"], { livrable: "cv-lm", supports: [sup("lm-trame", "Trame de lettre", "Document")] }),
      s("se1-3", "Prospecter, relancer, tracer ses démarches", "2026-10-13", ["Identifier des organisations d'accueil", "Relancer sans insister"], ["Candidature spontanée", "Relance", "Réseau"], { livrable: "candidatures", aFaire: "Enregistrer au moins 2 candidatures dans « Mes candidatures »." }),
      s("se1-4", "Simulation d'entretien de stage", "2026-12-01", ["Se présenter en 2 minutes", "Répondre aux questions classiques"], ["Communication verbale et non verbale", "Questions-pièges"], { devoir: { consigne: "Enregistrez votre présentation de 2 minutes (vidéo sur votre Drive ou OneDrive) et partagez le lien.", dateLimite: "2026-12-08", format: "lien" }, supports: [sup("ent-video", "Vidéo : entretien commenté", "Vidéo")] }),
    ],
    qcm: [
      { id: "q1", enonce: "Combien de candidatures minimum doivent être tracées en DCG 1 ?", choix: ["3", "5", "8", "10"], bonne: 1, explication: "L'objectif fixé est de 5 candidatures enregistrées dans « Mes candidatures ».", notion: "Relance" },
      { id: "q2", enonce: "Dans la structure « vous / moi / nous », que contient la partie « vous » ?", choix: ["Votre parcours", "Ce que vous savez de l'organisation et de ses besoins", "La demande d'entretien", "Vos loisirs"], bonne: 1, explication: "On commence par montrer qu'on connaît l'organisation ciblée.", notion: "Structure vous / moi / nous" },
      { id: "q3", enonce: "Combien de semaines de stage minimum faut-il cumuler sur le cursus DCG ?", choix: ["4", "6", "8", "12"], bonne: 2, explication: "8 semaines cumulées, justifiées par attestation, avant la clôture des inscriptions en DCG 3." },
    ],
  },
  {
    id: "sq1-2", promo: "DCG1", titre: "Observer une situation de communication professionnelle", objectif: "Préparer l'observation menée en stage avec la grille en 5 rubriques.",
    seances: [
      s("se1-5", "Le schéma de la communication et les bruits", "2027-01-12", ["Identifier émetteur, récepteur, message, canal", "Repérer les bruits"], ["Bruits techniques, sémantiques, psychologiques, culturels", "Rétroaction"], { livrable: "observation", supports: [sup("schema", "Diaporama : schéma de la communication", "Diaporama")] }),
      s("se1-6", "Canaux, supports et situations", "2027-01-26", ["Choisir un canal adapté à une situation", "Distinguer informer, convaincre, négocier"], ["Oral, écrit, numérique", "Situations de communication"], { livrable: "observation" }),
      s("se1-7", "La grille d'observation en 5 rubriques", "2027-03-09", ["S'approprier les 5 rubriques", "Anonymiser ses observations"], ["Cadre & acteurs", "Canal & support", "Leviers & freins", "Bilan réflexif", "Secret professionnel"], { livrable: "observation", aFaire: "Lire la grille et préparer vos questions pour le tuteur.", publiee: false }),
    ],
    qcm: [
      { id: "q4", enonce: "Combien de rubriques compte la fiche d'observation Com. Pro ?", choix: ["3", "4", "5", "6"], bonne: 2, notion: "Grille d'observation" },
      { id: "q5", enonce: "Un malentendu dû à un terme technique mal compris est un bruit…", choix: ["technique", "sémantique", "psychologique", "culturel"], bonne: 1, explication: "Le bruit sémantique porte sur le sens des mots.", notion: "Bruits techniques, sémantiques, psychologiques, culturels" },
    ],
  },
  {
    id: "sq2-1", promo: "DCG2", titre: "De l'observation à la problématique", objectif: "Transformer une situation observée en problématique reliée à une UE du DCG.",
    seances: [
      s("se2-1", "Qu'est-ce qu'une problématique ?", "2026-09-24", ["Distinguer sujet, question et problématique"], ["Problématique", "Hypothèses"], { livrable: "problematiques", supports: [sup("pb-diapo", "Diaporama : formuler une problématique", "Diaporama")] }),
      s("se2-2", "Relier sa problématique à une UE du DCG", "2026-10-08", ["Mobiliser une UE technique pour l'analyse"], ["Transversalité", "Cadre théorique"], { livrable: "problematiques", aFaire: "Proposer 3 pistes de problématique sur le portail.", devoir: { consigne: "Rédigez en 10 lignes la situation observée qui fonde votre meilleure piste.", dateLimite: "2026-10-22", format: "lien-ou-texte" } }),
      s("se2-3", "Le plan de la Partie 2", "2026-12-03", ["Construire un plan d'analyse"], ["Plan analytique", "Transitions"], { livrable: "rapport" }),
    ],
    qcm: [
      { id: "q6", enonce: "Combien de pistes de problématique propose-t-on avant d'en retenir une ?", choix: ["1", "2", "3", "5"], bonne: 2, notion: "Problématique" },
      { id: "q7", enonce: "Une problématique doit être reliée…", choix: ["à au moins une UE du DCG", "uniquement à l'UE 13", "à aucune UE", "à l'entreprise seulement"], bonne: 0, notion: "Transversalité" },
    ],
  },
  {
    id: "sq2-2", promo: "DCG2", titre: "Rédiger le rapport : règles et conformité", objectif: "Respecter la structure, l'anonymisation et la charte des usages de l'IA.",
    seances: [
      s("se2-4", "Partie 1 : présenter l'organisation et les missions", "2027-01-14", ["Présenter sans paraphraser le site web"], ["Organigramme", "Missions confiées"], { livrable: "rapport" }),
      s("se2-5", "Anonymisation et charte des usages de l'IA", "2027-02-04", ["Anonymiser l'établissement et les personnes", "Remplir le tableau de traçabilité IA"], ["Anonymisation", "Annexe 1 : Charte IA"], { livrable: "charte-ia", supports: [sup("charte", "Tableau Charte IA (annexe 1)", "Document")] }),
    ],
    qcm: [
      { id: "q8", enonce: "Où doit figurer le tableau de la Charte des usages de l'IA ?", choix: ["En introduction", "En annexe 1", "En conclusion", "Il est facultatif"], bonne: 1, notion: "Annexe 1 : Charte IA" },
    ],
  },
  {
    id: "sq3-1", promo: "DCG3", titre: "Préparer la soutenance", objectif: "Construire un exposé clair et réussir l'entretien avec le jury.",
    seances: [
      s("se3-1", "Construire l'exposé", "2026-10-06", ["Tenir le temps imparti", "Mettre en valeur la problématique"], ["Structure de l'exposé", "Supports visuels"], { livrable: "soutenance" }),
      s("se3-2", "L'entretien avec le jury", "2026-11-17", ["Anticiper les questions", "Argumenter"], ["Posture", "Argumentation"], { livrable: "soutenance" }),
      s("se3-3", "Soutenance blanche : retours et ajustements", "2026-12-08", ["Exploiter la grille d'évaluation"], ["Auto-évaluation"], { livrable: "soutenance", aFaire: "Relire la grille d'évaluation avant votre passage." }),
    ],
    qcm: [
      { id: "q9", enonce: "Combien de membres compte le jury de la soutenance blanche ?", choix: ["1", "2", "3", "4"], bonne: 1, explication: "Un enseignant UE 13 et un enseignant d'une UE technique.", notion: "Posture" },
    ],
  },
];

export const coursDe = (s: AppState, promo?: Promo) => (s.cours ?? []).filter((q) => !promo || q.promo === promo);

/** Prochaine séance publiée (aujourd'hui ou plus tard) d'une promotion */
export function prochaineSeance(s: AppState, promo: Promo, aujourdHui: string): { seq: SequenceCours; seance: Seance } | null {
  const toutes = coursDe(s, promo).flatMap((seq) => seq.seances.filter((x) => x.publiee && x.date && x.date >= aujourdHui).map((seance) => ({ seq, seance })));
  toutes.sort((a, b) => a.seance.date!.localeCompare(b.seance.date!));
  return toutes[0] ?? null;
}

/** Avancement d'un élève : séances vues / séances publiées passées */
export function avancement(s: AppState, e: Etudiant) {
  const pub = coursDe(s, e.promo).flatMap((q) => q.seances.filter((x) => x.publiee));
  const vues = pub.filter((x) => e.suiviCours?.vues.includes(x.id)).length;
  return { vues, total: pub.length };
}

/** Statistiques équipe d'une séquence : taux de séances vues et réussite moyenne au QCM */
export function statsSequence(s: AppState, seq: SequenceCours) {
  const eleves = s.etudiants.filter((e) => e.promo === seq.promo);
  const pub = seq.seances.filter((x) => x.publiee);
  const vues = eleves.reduce((n, e) => n + pub.filter((x) => e.suiviCours?.vues.includes(x.id)).length, 0);
  const res = eleves.map((e) => e.suiviCours?.qcm[seq.id]).filter(Boolean) as { score: number; total: number }[];
  return {
    eleves: eleves.length,
    tauxVues: eleves.length && pub.length ? Math.round((100 * vues) / (eleves.length * pub.length)) : 0,
    qcmFaits: res.length,
    reussite: res.length ? Math.round((100 * res.reduce((n, r) => n + r.score / r.total, 0)) / res.length) : null,
  };
}

/** Démonstration : séances passées vues par la plupart des élèves, quelques QCM déjà faits. */
export function progressionDemo(s: AppState, aujourdHui: string): AppState {
  s.etudiants.forEach((e, i) => {
    const seqs = coursDe(s, e.promo);
    const vues = seqs.flatMap((q) => q.seances.filter((x) => x.publiee && x.date && x.date < aujourdHui).map((x) => x.id)).filter((_, j) => (i + j) % 4 !== 0);
    const qcm: NonNullable<Etudiant["suiviCours"]>["qcm"] = {};
    seqs.forEach((q, j) => {
      if ((i + j) % 3 === 0 || !q.seances.some((x) => x.date && x.date < aujourdHui)) return;
      const total = q.qcm.length;
      const manque = (i + j) % 2 === 1 && total > 0 ? [q.qcm[(i + j) % total].id] : [];
      qcm[q.id] = { score: total - manque.length, total, date: "2026-11-20", ratees: manque };
    });
    const rendus: NonNullable<NonNullable<Etudiant["suiviCours"]>["rendus"]> = {};
    seqs.forEach((q) => q.seances.forEach((x) => {
      if (!x.devoir || !x.date || x.date >= aujourdHui || i % 3 === 2) return;
      rendus[x.id] = i % 3 === 0
        ? { texte: "« Étudiante en DCG, rigoureuse et à l'aise avec les chiffres, je recherche un stage en cabinet pour découvrir la révision. »", date: "2026-10-04T18:00:00.000Z", statut: "Validé", commentaire: "Accroche claire et ciblée.", corrigeLe: "2026-10-07T10:00:00.000Z" }
        : { texte: "Je suis motivé et sérieux, je cherche un stage.", date: "2026-10-05T20:00:00.000Z", statut: "Rendu" };
    }));
    e.suiviCours = { vues, qcm, rendus };
  });
  return s;
}

/** Remédiation : séances à revoir d'après les questions manquées (notion de la question, sinon toute la séquence). */
export function aRevoir(seq: SequenceCours, ratees: string[] = []): Seance[] {
  const notions = seq.qcm.filter((q) => ratees.includes(q.id)).map((q) => q.notion).filter(Boolean) as string[];
  const pub = seq.seances.filter((x) => x.publiee);
  if (!ratees.length) return [];
  const cibles = notions.length ? pub.filter((x) => x.notions.some((n) => notions.includes(n))) : [];
  return cibles.length ? cibles : pub;
}

/** Notions les moins maîtrisées d'une promotion : taux d'échec par notion sur les QCM réalisés. */
export function notionsFragiles(s: AppState, promo: Promo) {
  const stats = new Map<string, { echecs: number; essais: number; seq: string }>();
  for (const seq of coursDe(s, promo)) {
    for (const e of s.etudiants.filter((x) => x.promo === promo)) {
      const r = e.suiviCours?.qcm[seq.id];
      if (!r) continue;
      for (const q of seq.qcm) {
        const n = q.notion ?? "(sans notion)";
        const st = stats.get(n) ?? { echecs: 0, essais: 0, seq: seq.titre };
        st.essais++; if (r.ratees?.includes(q.id)) st.echecs++;
        stats.set(n, st);
      }
    }
  }
  return [...stats.entries()].map(([notion, v]) => ({ notion, ...v, taux: Math.round((100 * v.echecs) / v.essais) }))
    .filter((x) => x.echecs > 0).sort((a, b) => b.taux - a.taux || b.echecs - a.echecs);
}

/** Devoirs d'une séance : rendus, à corriger, validés. */
export function etatDevoir(s: AppState, promo: Promo, seanceId: string) {
  const eleves = s.etudiants.filter((e) => e.promo === promo);
  const rendus = eleves.map((e) => ({ e, r: e.suiviCours?.rendus?.[seanceId] })).filter((x) => x.r);
  return { eleves: eleves.length, rendus: rendus.length, aCorriger: rendus.filter((x) => x.r!.statut === "Rendu").length };
}
