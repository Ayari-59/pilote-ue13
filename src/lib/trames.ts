"use client";
// Génération côté client des trames modèles (format Word compatible .doc, ouvrable dans Word/LibreOffice)
import { TRAMES } from "./guides";
import { RUBRIQUES_FICHE, BLOCS_FICHE, REGLES } from "./rules";
import { typographieHtml } from "./typographie";

const wrap = (titre: string, body: string) => typographieHtml(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${titre}</title>
<style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.4;margin:2cm}h1{font-size:18pt;color:#3730a3}h2{font-size:13pt;color:#334155;border-bottom:1px solid #cbd5e1;padding-bottom:2pt;margin-top:16pt}h3{font-size:11pt;color:#1D4F91;margin:10pt 0 2pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #94a3b8;padding:6pt;vertical-align:top}th{background:#eef2ff;text-align:left}.zone{min-height:60pt}.note{color:#64748b;font-size:9pt}.consigne{color:#1D4F91;font-style:italic;font-size:10pt}</style></head><body>
<h1>${titre}</h1><p class="note">UE 13 — Communication professionnelle · DCG · Référentiel session 2027 · Trame modèle</p>${body}</body></html>`);

const lignes = (labels: string[]) => `<table>${labels.map((l) => `<tr><th style="width:35%">${l}</th><td class="zone">&nbsp;</td></tr>`).join("")}</table>`;

const CONTENUS: Record<string, () => string> = {
  "cv-lm": () => `<h2>CV (1 page)</h2>${lignes(["Identité et coordonnées", "Titre / objectif (ex. Stage DCG 1 – 3 semaines)", "Formation", "Expériences professionnelles", "Compétences (logiciels, langues)", "Centres d'intérêt"])}
<h2>Lettre de motivation</h2>${lignes(["Accroche personnalisée (VOUS : l'organisation)", "MOI : ce que j'apporte (formation, qualités)", "NOUS : ce que nous ferons ensemble (missions, dates du stage)", "Formule de politesse et demande d'entretien"])}`,
  "fiche-signaletique": () => `${lignes(["Raison sociale", "Adresse", "Secteur / activité", "Effectif", "Service d'accueil", "Tuteur entreprise (nom, fonction, mail, téléphone)", "Dates du stage", "Durée (semaines)", "Missions prévues", "Horaires", "Gratification éventuelle"])}`,
  "grille-observation": () => `<h2>Intitulé de la situation observée</h2><table><tr><td class="zone" style="height:24pt">&nbsp;</td></tr></table>${BLOCS_FICHE.map((b) => `<h2>${b.lettre}. ${b.titre}</h2>${RUBRIQUES_FICHE.filter((r) => r.bloc === b.key).map((r) => `<h3>${r.titre}</h3><p class="note">${r.aide}</p><table><tr><td class="zone" style="height:${b.key === "decrire" ? 30 : b.key === "preconiser" ? 120 : 80}pt">&nbsp;</td></tr></table>`).join("")}`).join("")}<p class="note">Respect du secret professionnel : anonymisez les personnes et les données sensibles.</p>`,
  "trame-p1-p2": () => `<h2>Partie 1 — Présentation de l'organisation et des missions (≤ ${REGLES.pagesMaxP1} pages)</h2>
<ol><li>Identité et activité de l'organisation</li><li>Structure, organigramme simplifié, environnement</li><li>Le service d'accueil</li><li>Missions réalisées (DCG 1, DCG 2) et compétences mobilisées</li></ol>
<h2>Partie 2 — Analyse d'une situation de communication professionnelle (≤ ${REGLES.pagesMaxP2} pages)</h2>
<ol><li>Présentation de la situation (à partir de la fiche d'observation DCG 1)</li><li>Analyse : acteurs, canal, nature, leviers et freins (outils de l'UE 13)</li><li>Préconisations argumentées</li></ol>
<h2>Partie 3 — Problématique (${REGLES.pagesMinP3} à ${REGLES.pagesMaxP3} pages)</h2><p>Problématique reliée à l'UE : ______ · Introduction · Développement structuré · Conclusion</p>
<p class="note">Développement de ${REGLES.pagesMaxTotal} pages maximum en trois parties, hors annexes et bibliographie ; introduction et conclusion comprises (consigne de l'établissement). Au début du rapport : Annexe n° 1 « Usage de l'IA » (modèle officiel du SIEC).</p>`,
  // Reprend l'Annexe n° 1 officielle du SIEC (« Usage de l'Intelligence Artificielle pour la rédaction du rapport de stage
  // ou du mémoire », docuthèque DCG > Documentation UE 13). En cas d'écart, le document du SIEC fait foi.
  "charte-ia": () => `<p><b>ANNEXE N° 1 — Usage de l'Intelligence Artificielle pour la rédaction du rapport de stage</b></p>
<p>Ce document constitue la première annexe du rapport et se place au début du rapport. Il recense de manière exhaustive les parties du rapport ayant bénéficié de l'appui d'une intelligence artificielle (IA).</p>
<h2>Typologie des usages de l'IA</h2>
<ul><li><b>Type A — Assistance linguistique et mise en forme</b> : correction orthographique, amélioration syntaxique, reformulation de passages rédigés par le candidat, traduction, aide à la mise en page.</li>
<li><b>Type B — Idéation et structuration</b> : génération de pistes de réflexion, aide à l'élaboration du plan, échanges d'idées.</li>
<li><b>Type C — Recherche et synthèse documentaire</b> : aide à la synthèse de documents longs, assistance à la recherche d'informations (sources vérifiées par le candidat).</li>
<li><b>Type D — Analyse technique et simulation</b> : aide à l'interprétation de données, simulation de calculs ou programmation, sur des données anonymisées ou fictives.</li></ul>
<h2>Tableau récapitulatif des usages</h2>
<table><tr><th style="width:18%">Type d'usage (A, B, C ou D)</th><th>Bref descriptif de l'usage spécifique</th><th style="width:22%">Pages concernées du rapport</th></tr>${Array.from({ length: 6 }).map(() => "<tr><td>&nbsp;</td><td></td><td></td></tr>").join("")}</table>
<h2>Engagement du candidat</h2>
<p>Je certifie avoir pris connaissance et respecter tous les termes de la charte d'usage de l'Intelligence Artificielle dans le cadre des diplômes comptables supérieurs (DCG – DSCG – DEC).</p>
<p>Je certifie que les informations du tableau récapitulatif ci-dessus sont exactes et que les sections non mentionnées sont le fruit de mon travail personnel sans assistance d'une IA.</p>
<p>Date : ____ / ____ / ______ &nbsp;&nbsp; Nom – prénom : ______________________ &nbsp;&nbsp; Signature :</p>
<p class="note">Pour remplir le tableau (consignes de l'inspection, webinaire DCG, décembre 2026) : un plan construit avec l'IA se déclare en type B, avec les pages du sommaire ; un schéma réalisé avec l'IA se déclare en type A ; les prompts ne sont pas exigés. Cette annexe n'est pas évaluée en elle-même : un usage déclaré et approprié peut être valorisé à l'oral, où le jury interroge la démarche et les outils mobilisés.</p>
<p class="note">Rappel : l'usage d'une IA générative sans travail personnel d'appropriation constitue une fraude (arrêté du 4 août 2025, art. 9). Un usage frauduleux ou non déclaré expose à une note éliminatoire et à une commission disciplinaire (charte du SIEC). Modèle officiel : siec.education.fr, docuthèque DCG, « Documentation UE 13 ».</p>`,
  attestation: () => `<p class="note">À établir sur papier à en-tête de l'organisme, avec son logo et/ou son cachet. Le SIEC exige les mentions ci-dessous.</p>
<p>Je soussigné(e) ______________________, agissant en qualité de ______________________ (employeur ou dirigeant) de l'organisation ______________________ (raison sociale, adresse),</p>
<p>atteste que <b>______________________</b> (nom, prénom, date de naissance), étudiant(e) en diplôme de comptabilité et de gestion, a effectué un stage au sein de notre organisation</p>
<p>du ____ / ____ / ______ (date d'entrée) au ____ / ____ / ______ (date de sortie), soit une durée effective de ______ semaines,</p>
<p>en qualité de ______________________ (fonction occupée), au sein du service ______________________.</p>
<h2>Missions effectuées</h2><table><tr><td class="zone" style="height:90pt">&nbsp;</td></tr></table>
<p>Fait à ______________, le ______________ (date d'édition, postérieure à la fin du stage)</p><p>Nom, signature de l'employeur ou du dirigeant, et cachet de l'organisation :</p>`,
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

const esc = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const dateFr = (iso?: string) => (iso ? iso.split("-").reverse().join("/") : "____ / ____ / ______");

/** Attestation officielle pré-remplie depuis la fiche du stage, à imprimer, signer et tamponner par l'employeur ou le dirigeant */
export function telechargerAttestation(p: {
  etudiant: string; organisme: string; ville: string; service?: string; fonction?: string; missions: string;
  dateDebut: string; dateFin: string; semaines: number; alternance?: string;
}) {
  const nature = p.alternance ? `a été employé(e) en ${esc(p.alternance)}` : "a effectué un stage au sein de notre organisation";
  const body = `<p class="note">À imprimer sur papier à en-tête de l'organisme (logo et/ou cachet), à dater et à signer par l'employeur ou le dirigeant après la fin de la période. Mentions exigées par le SIEC pour l'UE 13.</p>
<p>Je soussigné(e) ______________________, agissant en qualité de ______________________ (employeur ou dirigeant) de <b>${esc(p.organisme)}</b> (${esc(p.ville)}),</p>
<p>atteste que <b>${esc(p.etudiant)}</b>, né(e) le ____ / ____ / ______, étudiant(e) en diplôme de comptabilité et de gestion, ${nature}</p>
<p>du <b>${dateFr(p.dateDebut)}</b> au <b>${dateFr(p.dateFin)}</b>, soit une durée effective de <b>${p.semaines} semaines</b>${p.alternance ? " de présence en entreprise" : ""},</p>
<p>en qualité de <b>${p.fonction ? esc(p.fonction) : "______________________"}</b>${p.service ? `, au sein du service ${esc(p.service)}` : ""}.</p>
<h2>Missions effectuées</h2><p>${esc(p.missions || "______________________")}</p>
<p>Fait à ______________, le ______________</p><p>Nom, signature de l'employeur ou du dirigeant, et cachet de l'organisation :</p>`;
  telechargerDoc(`attestation-${p.etudiant.toLowerCase().replace(/[^a-z0-9]+/gi, "-")}.doc`, "Attestation de stage", body);
}
