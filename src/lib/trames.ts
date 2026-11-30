"use client";
// Génération côté client des trames modèles (format Word compatible .doc, ouvrable dans Word/LibreOffice)
import { TRAMES } from "./guides";
import { RUBRIQUES_FICHE, REGLES } from "./rules";

const wrap = (titre: string, body: string) => `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${titre}</title>
<style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.4;margin:2cm}h1{font-size:18pt;color:#3730a3}h2{font-size:13pt;color:#334155;border-bottom:1px solid #cbd5e1;padding-bottom:2pt;margin-top:16pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #94a3b8;padding:6pt;vertical-align:top}th{background:#eef2ff;text-align:left}.zone{min-height:60pt}.note{color:#64748b;font-size:9pt}.consigne{color:#1D4F91;font-style:italic;font-size:10pt}</style></head><body>
<h1>${titre}</h1><p class="note">UE 13 — Communication professionnelle · DCG · Référentiel session 2027 · Trame modèle</p>${body}</body></html>`;

const lignes = (labels: string[]) => `<table>${labels.map((l) => `<tr><th style="width:35%">${l}</th><td class="zone">&nbsp;</td></tr>`).join("")}</table>`;

const CONTENUS: Record<string, () => string> = {
  "cv-lm": () => `<h2>CV (1 page)</h2>${lignes(["Identité & coordonnées", "Titre / objectif (ex. Stage DCG 1 – 3 semaines)", "Formation", "Expériences professionnelles", "Compétences (logiciels, langues)", "Centres d'intérêt"])}
<h2>Lettre de motivation</h2>${lignes(["Accroche personnalisée (VOUS : l'organisation)", "MOI : ce que j'apporte (formation, qualités)", "NOUS : ce que nous ferons ensemble (missions, dates du stage)", "Formule de politesse et demande d'entretien"])}`,
  "fiche-signaletique": () => `${lignes(["Raison sociale", "Adresse", "Secteur / activité", "Effectif", "Service d'accueil", "Tuteur entreprise (nom, fonction, mail, téléphone)", "Dates du stage", "Durée (semaines)", "Missions prévues", "Horaires", "Gratification éventuelle"])}`,
  "grille-observation": () => `<p>Situation observée le : ________ · Lieu : ________ · Durée : ________</p>${RUBRIQUES_FICHE.map((r) => `<h2>${r.titre}</h2><p class="note">${r.aide}</p><table><tr><td class="zone" style="height:90pt">&nbsp;</td></tr></table>`).join("")}<p class="note">Respect du secret professionnel : anonymisez les personnes et les données sensibles.</p>`,
  "trame-p1-p2": () => `<h2>Partie 1 — Présentation de l'organisation et des missions (≤ ${REGLES.pagesMaxP1} pages)</h2>
<ol><li>Identité et activité de l'organisation</li><li>Structure, organigramme simplifié, environnement</li><li>Le service d'accueil</li><li>Missions réalisées (DCG 1, DCG 2) et compétences mobilisées</li></ol>
<h2>Partie 2 — Analyse d'une situation de communication professionnelle (≤ ${REGLES.pagesMaxP2} pages)</h2>
<ol><li>Présentation de la situation (à partir de la fiche d'observation DCG 1)</li><li>Analyse : acteurs, canal, nature, leviers et freins (outils de l'UE 13)</li><li>Préconisations argumentées</li></ol>
<h2>Partie 3 — Problématique (${REGLES.pagesMinP3} à ${REGLES.pagesMaxP3} pages)</h2><p>Problématique reliée à l'UE : ______ · Introduction · Développement structuré · Conclusion</p>
<p class="note">Total ${REGLES.pagesMaxTotal} pages maximum hors annexes et bibliographie. Annexe 1 : tableau Charte des usages de l'IA.</p>`,
  "charte-ia": () => `<p>Annexe 1 — Tableau de traçabilité des usages de l'intelligence artificielle générative (à compléter même en l'absence d'usage).</p>
<table><tr><th>Outil utilisé</th><th>Partie concernée</th><th>Finalité (recherche, reformulation, traduction…)</th><th>Prompt / requête (résumé)</th><th>Utilisation faite du résultat</th><th>Vérification réalisée</th></tr>${Array.from({ length: 6 }).map(() => "<tr><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td></tr>").join("")}</table>
<p>☐ Je certifie n'avoir utilisé aucun outil d'IA générative &nbsp;&nbsp; ☐ Je certifie l'exhaustivité de ce tableau</p><p>Date et signature : ________</p>
<p class="note">Format du tableau à aligner sur le modèle officiel de la Charte (hypothèse de mise en forme).</p>`,
  attestation: () => `<p>Je soussigné(e) ______________________, agissant en qualité de ______________________ de l'organisation ______________________,</p>
<p>atteste que <b>______________________</b>, étudiant(e) en DCG ___, a effectué un stage au sein de notre organisation</p><p>du ____ / ____ / ______ au ____ / ____ / ______, soit une durée effective de ______ semaines.</p>
<p>Fait à ______________, le ______________</p><p>Signature et cachet de l'organisation :</p>`,
  "evaluation-tuteur": () => `<table><tr><th>Critère</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th></tr>${["Compétences techniques", "Posture et communication professionnelle", "Autonomie et initiative", "Appréciation globale"].map((c) => `<tr><td>${c}</td><td>☐</td><td>☐</td><td>☐</td><td>☐</td><td>☐</td></tr>`).join("")}</table><h2>Commentaire</h2><table><tr><td class="zone" style="height:90pt">&nbsp;</td></tr></table>`,
};

export function telechargerTrame(id: string) {
  const t = TRAMES[id];
  if (!t) return;
  const html = wrap(t.titre, (CONTENUS[id] ?? (() => `<p>${t.description}</p>`))());
  const blob = new Blob(["﻿", html], { type: "application/msword" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${id}.doc`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Télécharge un document Word (.doc) construit à partir d'un contenu HTML */
export function telechargerDoc(nomFichier: string, titre: string, body: string) {
  const blob = new Blob(["\ufeff", wrap(titre, body)], { type: "application/msword" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nomFichier;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
