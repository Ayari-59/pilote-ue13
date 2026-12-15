// Module « Cours UE 13 » : progression par promotion (séquences → séances), supports en lien
// (aucun fichier stocké), livrable préparé par chaque séance et auto-évaluation par QCM.
// Le contenu ci-dessous est un EXEMPLE de démonstration, à remplacer par la progression de l'équipe.
import type { AppState, Etudiant, LivrableLie, Promo, Seance, SequenceCours } from "./types";

export const LIVRABLES: Record<LivrableLie, { libelle: string; ancre: string }> = {
  "cv-lm": { libelle: "CV et lettre de motivation", ancre: "CV et lettre de motivation" },
  candidatures: { libelle: "Mes candidatures (5 minimum)", ancre: "Mes candidatures" },
  observation: { libelle: "Fiche d'observation (communication professionnelle)", ancre: "Ma fiche d'observation" },
  problematiques: { libelle: "Pistes de problématique", ancre: "Mes pistes de problématique" },
  rapport: { libelle: "Rapport de stage (dépôt versionné)", ancre: "Dépôt versionné du rapport" },
  "charte-ia": { libelle: "Annexe n° 1 : Usage de l'IA (début du rapport)", ancre: "Dépôt versionné du rapport" },
  soutenance: { libelle: "Soutenance (blanche puis officielle)", ancre: "Mes livrables" },
};

/** Programme officiel de l'UE 13 (arrêté du 4 août 2025, annexe 1) : 60 heures, répartition indicative par partie */
export const PROGRAMME_UE13: { id: string; partie: 1 | 2; titre: string; competences: string }[] = [
  { id: "1.1", partie: 1, titre: "Rechercher des informations", competences: "Besoins d'information, sources, qualité d'un document, outils de recherche (y compris IA), démarche d'enquête, outils collaboratifs." },
  { id: "1.2", partie: 1, titre: "Assurer une veille informationnelle", competences: "Mettre en œuvre une veille avec un ou plusieurs outils numériques." },
  { id: "2.1", partie: 2, titre: "Comprendre les enjeux de la communication professionnelle", competences: "Composantes et objectifs de la communication ; présenter et analyser une situation de communication (grille d'analyse)." },
  { id: "2.2.1", partie: 2, titre: "La communication écrite professionnelle", competences: "Lettre et courriel de candidature, CV, rapport de stage, diaporama, traitement de texte, bibliographie et sitographie, réseau social professionnel, outils collaboratifs." },
  { id: "2.2.2", partie: 2, titre: "La communication orale professionnelle", competences: "Qualité et bruits, argumentation, présentation avec support numérique, se présenter, gestion du temps de parole, soutenance." },
];
export const HEURES_PARTIE: Record<1 | 2, number> = { 1: 20, 2: 40 };

/** Heures de séances rattachées à chaque item et à chaque partie du programme (une séance sur plusieurs items est répartie à parts égales) */
export function couvertureProgramme(seqs: SequenceCours[]) {
  const heures: Record<string, number> = Object.fromEntries(PROGRAMME_UE13.map((x) => [x.id, 0]));
  let nonRattachees = 0;
  for (const se of seqs.flatMap((q) => q.seances)) {
    const items = (se.programme ?? []).filter((id) => id in heures);
    if (!items.length) { nonRattachees++; continue; }
    for (const id of items) heures[id] += se.dureeMin / 60 / items.length;
  }
  const partie = (n: 1 | 2) => PROGRAMME_UE13.filter((x) => x.partie === n).reduce((a, x) => a + heures[x.id], 0);
  return { heures, parties: { 1: partie(1), 2: partie(2) } as Record<1 | 2, number>, nonRattachees, nonCouverts: PROGRAMME_UE13.filter((x) => heures[x.id] === 0) };
}

const s = (id: string, titre: string, date: string, objectifs: string[], notions: string[], extra: Partial<Seance> = {}): Seance => ({
  id, titre, date, dureeMin: 120, objectifs, notions, supports: [], publiee: true, ...extra,
});
const sup = (id: string, titre: string, type: Seance["supports"][number]["type"], url = "https://drive.example.com/ue13/" + id) => ({ id, titre, type, url });

export const COURS_DEMO: SequenceCours[] = [
  {
    id: "sq1-1", promo: "DCG1", titre: "Se présenter et candidater", objectif: "Construire des outils de candidature professionnels et mener une prospection active.",
    seances: [
      s("se1-1", "Le CV qui se lit en 30 secondes", "2026-09-22", ["Hiérarchiser l'information", "Adapter le CV à une cible"], ["Lisibilité", "Mots-clés", "Accroche"], { programme: ["2.2.1"], livrable: "cv-lm", supports: [sup("cv-diapo", "Diaporama : le CV efficace", "Diaporama"), sup("cv-ex", "Exercice : réécrire un CV", "Exercice")], aFaire: "Déposer la V1 de votre CV sur le portail." , devoir: { consigne: "Réécrivez l'accroche de votre CV pour une offre de stage réelle (collez l'annonce et votre accroche).", dateLimite: "2026-10-06", format: "texte" } }),
      s("se1-2", "La lettre de motivation « vous / moi / nous »", "2026-09-29", ["Structurer une lettre en trois temps", "Personnaliser selon l'organisation ciblée"], ["Structure vous / moi / nous", "Registre de langue"], { programme: ["2.2.1"], livrable: "cv-lm", supports: [sup("lm-trame", "Trame de lettre", "Document")] }),
      s("se1-3", "Prospecter, relancer, tracer ses démarches", "2026-10-13", ["Identifier des organisations d'accueil", "Relancer sans insister"], ["Candidature spontanée", "Relance", "Réseau"], { programme: ["2.2.1"], livrable: "candidatures", aFaire: "Enregistrer au moins 2 candidatures dans « Mes candidatures »." }),
      s("se1-4", "Simulation d'entretien de stage", "2026-12-01", ["Se présenter en 2 minutes", "Répondre aux questions classiques"], ["Communication verbale et non verbale", "Questions-pièges"], { programme: ["2.2.2"], devoir: { consigne: "Enregistrez votre présentation de 2 minutes (vidéo sur votre Drive ou OneDrive) et partagez le lien.", dateLimite: "2026-12-08", format: "lien" }, supports: [sup("ent-video", "Vidéo : entretien commenté", "Vidéo")] }),
    ],
    qcm: [
      { id: "q1", enonce: "Combien de candidatures minimum doivent être tracées en DCG 1 ?", choix: ["3", "5", "8", "10"], bonne: 1, explication: "L'objectif fixé est de 5 candidatures enregistrées dans « Mes candidatures ».", notion: "Relance" },
      { id: "q2", enonce: "Dans la structure « vous / moi / nous », que contient la partie « vous » ?", choix: ["Votre parcours", "Ce que vous savez de l'organisation et de ses besoins", "La demande d'entretien", "Vos loisirs"], bonne: 1, explication: "On commence par montrer qu'on connaît l'organisation ciblée.", notion: "Structure vous / moi / nous" },
      { id: "q3", enonce: "Combien de semaines de stage minimum faut-il cumuler sur le cursus DCG ?", choix: ["4", "6", "8", "12"], bonne: 2, explication: "8 semaines cumulées, justifiées par attestation, avant la clôture des inscriptions en DCG 3." },
    ],
  },
  {
    id: "sq1-2", promo: "DCG1", titre: "Observer une situation de communication professionnelle", objectif: "Préparer l'observation menée en stage : décrire, analyser, préconiser.",
    seances: [
      s("se1-5", "Le schéma de la communication et les bruits", "2027-01-12", ["Identifier émetteur, récepteur, message, canal", "Repérer les bruits"], ["Bruits techniques, sémantiques, psychologiques, culturels", "Rétroaction"], { programme: ["2.1", "2.2.2"], livrable: "observation", supports: [sup("schema", "Diaporama : schéma de la communication", "Diaporama")] }),
      s("se1-6", "Canaux, supports et situations", "2027-01-26", ["Choisir un canal adapté à une situation", "Distinguer : informer, convaincre, négocier"], ["Oral, écrit, numérique", "Situations de communication"], { programme: ["2.1"], livrable: "observation" }),
      s("se1-7", "La fiche d'observation : décrire, analyser, préconiser", "2027-03-09", ["Décrire une situation avec le QQOQCCP", "L'analyser avec le schéma de la communication", "Formuler des préconisations argumentées", "Anonymiser ses observations"], ["QQOQCCP : Qui, Quoi, Où, Quand, Comment, Combien, Pourquoi", "Acteurs, message, canal, freins et bruits, résultats", "Préconisations", "Secret professionnel"], { programme: ["2.1"], livrable: "observation", aFaire: "Lire la grille et préparer vos questions pour le tuteur.", publiee: false }),
    ],
    qcm: [
      { id: "q4", enonce: "Dans la fiche d'observation, dans quel temps explique-t-on pourquoi le message a été mal compris ?", choix: ["Décrire (QQOQCCP)", "Analyser", "Préconiser", "Intitulé"], bonne: 1, explication: "Le QQOQCCP constate les faits ; l'analyse les explique avec les notions du cours (message, canal, bruits…).", notion: "Grille d'observation" },
      { id: "q5", enonce: "Un malentendu dû à un terme technique mal compris est un bruit…", choix: ["technique", "sémantique", "psychologique", "culturel"], bonne: 1, explication: "Le bruit sémantique porte sur le sens des mots.", notion: "Bruits techniques, sémantiques, psychologiques, culturels" },
    ],
  },
  {
    id: "sq2-1", promo: "DCG2", titre: "De l'observation à la problématique", objectif: "Transformer une situation observée en problématique reliée à une UE du DCG.",
    seances: [
      s("se2-1", "Qu'est-ce qu'une problématique ?", "2026-09-24", ["Distinguer sujet, question et problématique"], ["Problématique", "Hypothèses"], { programme: ["1.1"], livrable: "problematiques", supports: [sup("pb-diapo", "Diaporama : formuler une problématique", "Diaporama")] }),
      s("se2-2", "Relier sa problématique à une UE du DCG", "2026-10-08", ["Mobiliser une UE technique pour l'analyse"], ["Transversalité", "Cadre théorique"], { programme: ["1.1"], livrable: "problematiques", aFaire: "Proposer 3 pistes de problématique sur le portail.", devoir: { consigne: "Rédigez en 10 lignes la situation observée qui fonde votre meilleure piste.", dateLimite: "2026-10-22", format: "lien-ou-texte" } }),
      s("se2-3", "Le plan de la Partie 2", "2026-12-03", ["Construire un plan d'analyse"], ["Plan analytique", "Transitions"], { programme: ["2.2.1"], livrable: "rapport" }),
    ],
    qcm: [
      { id: "q6", enonce: "Combien de pistes de problématique propose-t-on avant d'en retenir une ?", choix: ["1", "2", "3", "5"], bonne: 2, notion: "Problématique" },
      { id: "q7", enonce: "Une problématique doit être reliée…", choix: ["à au moins une UE du DCG", "uniquement à l'UE 13", "à aucune UE", "à l'entreprise seulement"], bonne: 0, notion: "Transversalité" },
    ],
  },
  {
    id: "sq2-0", promo: "DCG2", titre: "Rechercher l'information et assurer une veille", objectif: "Partie 1 du programme : trouver, évaluer et suivre l'information utile au rapport et à l'activité professionnelle.",
    seances: [
      s("se2-0a", "Besoins d'information et qualité des sources", "2026-09-17", ["Identifier ses besoins d'information", "Évaluer la fiabilité d'une source"], ["Sources internes et externes", "Critères de qualité d'une source"], { programme: ["1.1"], supports: [sup("sources", "Grille d'évaluation d'une source", "Document")] }),
      s("se2-0b", "Rechercher avec méthode, y compris avec une IA", "2026-10-01", ["Utiliser mots-clés, filtres et moteurs", "Prendre du recul sur un résultat produit par une IA"], ["Outils de recherche", "Usage responsable de l'IA"], { programme: ["1.1"] }),
      s("se2-0c", "Préparer une petite enquête de terrain", "2026-10-15", ["Construire un questionnaire ou une grille d'entretien simple"], ["Démarche d'enquête", "Outils collaboratifs"], { programme: ["1.1"] }),
      s("se2-0d", "Mettre en place une veille informationnelle", "2026-11-05", ["Choisir un outil de veille", "Organiser la diffusion de la veille"], ["Veille informationnelle", "Outils numériques de veille"], { programme: ["1.2"], devoir: { consigne: "Mettez en place une veille sur le thème de votre problématique et partagez le lien de votre tableau de veille.", dateLimite: "2026-11-26", format: "lien" } }),
      s("se2-0e", "Bibliographie et sitographie", "2026-11-19", ["Présenter une référence de façon homogène"], ["Normes de bibliographie", "Plagiat"], { programme: ["2.2.1", "1.1"], livrable: "rapport" }),
    ],
    qcm: [
      { id: "q10", enonce: "Lequel de ces critères sert à juger la qualité d'une source ?", choix: ["Sa longueur", "Sa fiabilité et sa traçabilité", "Sa présence en première page d'un moteur", "Le nombre d'images"], bonne: 1, notion: "Critères de qualité d'une source" },
      { id: "q11", enonce: "Une réponse produite par une IA générative peut être reprise dans le rapport…", choix: ["telle quelle, sans le signaler", "après vérification, appropriation et déclaration dans l'Annexe n° 1", "jamais, l'IA est interdite", "seulement en annexe"], bonne: 1, explication: "Un usage sans appropriation personnelle est une fraude (arrêté, art. 9).", notion: "Usage responsable de l'IA" },
    ],
  },
  {
    id: "sq2-2", promo: "DCG2", titre: "Rédiger le rapport : règles et conformité", objectif: "Respecter la structure, l'anonymisation et la charte des usages de l'IA.",
    seances: [
      s("se2-4", "Partie 1 : présenter l'organisation et les missions", "2027-01-14", ["Présenter sans paraphraser le site web"], ["Organigramme", "Missions confiées"], { programme: ["2.2.1"], livrable: "rapport" }),
      s("se2-5", "Anonymisation et charte des usages de l'IA", "2027-02-04", ["Anonymiser l'établissement et les personnes", "Remplir l'Annexe n° 1 « Usage de l'IA » (types A à D)", "Déclarer un plan construit avec l'IA (type B, pages du sommaire) et un schéma (type A), sans fournir les prompts"], ["Anonymisation", "Annexe IA"], { programme: ["2.2.1"], livrable: "charte-ia", supports: [sup("charte", "Annexe n° 1 « Usage de l'IA » (modèle SIEC)", "Document")] }),
    ],
    qcm: [
      { id: "q8", enonce: "Où place-t-on l'Annexe n° 1 « Usage de l'IA » ?", choix: ["Après la bibliographie, en fin de rapport", "Au début du rapport, même sans usage de l'IA", "Seulement si l'on a utilisé une IA", "Elle est facultative"], bonne: 1, notion: "Annexe IA" },
    ],
  },
  {
    id: "sq3-1", promo: "DCG3", titre: "Préparer la soutenance", objectif: "Réussir les deux exercices de l'oral : le sujet (45 min, sur 15 points) puis la situation de communication (15 min, sur 5 points).",
    seances: [
      s("se3-1", "Exercice 1 : présenter son sujet en 15 minutes", "2026-10-06", ["Tenir 15 minutes de présentation", "Mettre en valeur la problématique et les observations du stage"], ["Structure de la présentation", "Supports visuels"], { programme: ["2.2.2"], livrable: "soutenance" }),
      s("se3-4", "Exercice 2 : la situation de communication (5 + 10 min)", "2026-10-20", ["Présenter la situation vécue ou observée en 5 minutes", "Justifier son analyse et ses préconisations pendant 10 minutes de questions"], ["Grille d'analyse d'une situation", "Justification des choix"], { programme: ["2.1", "2.2.2"], livrable: "soutenance" }),
      s("se3-2", "Exercice 1 : les 30 minutes de questions", "2026-11-17", ["Répondre à des questions qui partent du rapport, sans questions types", "Expliciter sa démarche et ses outils, dont l'usage de l'IA déclaré dans l'annexe n° 1"], ["Argumentation", "Explicitation de la démarche"], { programme: ["2.2.2"], livrable: "soutenance" }),
      s("se3-3", "Soutenance blanche : retours et ajustements", "2026-12-08", ["Enchaîner les deux exercices en 1 heure au plus", "Exploiter la grille d'évaluation (15 + 5 points)"], ["Auto-évaluation"], { programme: ["2.2.2"], livrable: "soutenance", aFaire: "Relire la grille d'évaluation avant votre passage." }),
    ],
    qcm: [
      { id: "q9", enonce: "Qui compose la commission de l'épreuve officielle de l'UE 13 ?", choix: ["Un enseignant seul", "Un enseignant et un professionnel", "Deux enseignants", "Le tuteur et un enseignant"], bonne: 1, explication: "Arrêté du 4 août 2025, art. 9. L'oral dure une heure au plus.", notion: "Posture" },
      { id: "q12", enonce: "Combien de temps dure la présentation de la situation de communication (exercice 2) ?", choix: ["5 minutes", "10 minutes", "15 minutes", "30 minutes"], bonne: 0, explication: "Exercice 2 : 5 minutes de présentation puis 10 minutes de questions, sur 5 points (webinaire de l'inspection, décembre 2026).", notion: "Grille d'analyse d'une situation" },
      { id: "q13", enonce: "À l'oral, le jury vous interroge sur votre usage de l'IA…", choix: ["jamais, l'annexe n° 1 suffit", "toujours : expliciter sa démarche et ses outils, dont l'IA, fait partie des compétences évaluées", "seulement en cas de soupçon de fraude", "pour pénaliser tout usage déclaré"], bonne: 1, explication: "Un usage déclaré et approprié peut être valorisé à l'oral (webinaire de l'inspection, décembre 2026).", notion: "Explicitation de la démarche" },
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
      // Rendus de démonstration cohérents avec la consigne de chaque devoir
      const exemples: Record<string, [string, string, string]> = {
        "se2-2": ["Pendant mon stage, un client a contesté une relance : la collaboratrice a reformulé sa demande et proposé un échéancier. Cette situation pose la question du suivi des créances clients (UE 10).", "Je veux parler de la communication dans l'entreprise.", "Situation précise, lien avec l'UE bien posé."],
        "se2-0d": ["Alertes sur « facturation électronique » et « clôture comptable », 3 sources (Ordre, presse spécialisée, site officiel), synthèse partagée chaque vendredi.", "J'ai fait une recherche sur Google.", "Outils et sources variés, diffusion organisée."],
        "se1-4": ["Lien vers ma présentation de 2 minutes : parcours, deux expériences, projet de stage en cabinet.", "Je me présente : j'ai 19 ans et je suis en DCG.", "Présentation structurée et dynamique."],
      };
      const [bon, faible, retour] = exemples[x.id] ?? ["« Étudiante en DCG, rigoureuse et à l'aise avec les chiffres, je recherche un stage en cabinet pour découvrir la révision. »", "Je suis motivé et sérieux, je cherche un stage.", "Accroche claire et ciblée."];
      rendus[x.id] = i % 3 === 0
        ? { texte: bon, date: "2026-10-04T18:00:00.000Z", statut: "Validé", commentaire: retour, corrigeLe: "2026-10-07T10:00:00.000Z" }
        : { texte: faible, date: "2026-10-05T20:00:00.000Z", statut: "Rendu" };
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
