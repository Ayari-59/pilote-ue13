// Discours sur l'IA et préparation de l'oral alignés sur le webinaire de l'inspection DCG (décembre 2026) :
// guide DCG 3 (annexe n° 1 non évaluée, type B / type A, prompts non exigés), séquence DCG 3 en deux exercices,
// mise à jour des guides et cours enregistrés sans toucher aux textes modifiés par l'équipe, vue élève.
// Site statique de démonstration (8080). Lancer : node ia-oral-webinaire.js
const { chromium } = require('playwright');
const B = process.env.BASE_STATIQUE || 'http://localhost:8080/';
const CLE = 'ue13-suivi-dcg-v5';
let fails = 0; const ok = (l, c) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };

(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const etat = () => p.evaluate((cle) => JSON.parse(localStorage.getItem(cle)), CLE);
  await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }); await p.reload(); await p.waitForTimeout(1000);
  await p.getByRole('button', { name: /Voir la démonstration/ }).click().catch(() => {});
  await p.getByRole('button', { name: 'Équipe', exact: true }).first().click().catch(() => {}); await p.waitForTimeout(400);

  // 1. Contenus livrés
  const s0 = await etat();
  const g3b = s0.guides.find((x) => x.id === 'DCG3').sections.find((x) => x.id === 'g3-b').contenu;
  ok('guide DCG 3 : annexe n° 1 non évaluée, IA valorisée à l\'oral', g3b.some((t) => /n'est pas évaluée/.test(t) && /valorisé à l'oral/.test(t)));
  ok('guide DCG 3 : plan → type B + pages du sommaire, schéma → type A, prompts non exigés', g3b.some((t) => /type B, avec les pages du sommaire/.test(t) && /schéma .* type A/.test(t) && /prompts .* ne sont pas exigés/.test(t)));
  const sq3 = s0.cours.find((q) => q.id === 'sq3-1');
  ok('séquence DCG 3 : 4 séances dans l\'ordre des deux exercices', JSON.stringify(sq3.seances.map((x) => x.id)) === JSON.stringify(['se3-1', 'se3-4', 'se3-2', 'se3-3']));
  ok('séquence DCG 3 : exercice 2 en 5 + 10 minutes', /Exercice 2 : la situation de communication \(5 \+ 10 min\)/.test(sq3.seances[1].titre));
  ok('séquence DCG 3 : expliciter la démarche, dont l\'IA', sq3.seances[2].objectifs.some((t) => /dont l'usage de l'IA/.test(t)));
  ok('séquence DCG 3 : QCM q12 et q13', ['q12', 'q13'].every((id) => sq3.qcm.some((x) => x.id === id)));
  const se25 = s0.cours.find((q) => q.id === 'sq2-2').seances.find((x) => x.id === 'se2-5');
  ok('séance DCG 2 « charte IA » : déclarer plan et schéma', se25.objectifs.some((t) => /type B, pages du sommaire/.test(t)));

  // 2. Données enregistrées avant le 09/12 : remises dans leur texte d'origine, avec une séance modifiée par l'équipe
  await p.evaluate((cle) => {
    const s = JSON.parse(localStorage.getItem(cle));
    const g = s.guides.find((x) => x.id === 'DCG3').sections.find((x) => x.id === 'g3-b');
    g.contenu = g.contenu.filter((t) => !/Consignes de l'inspection|Remplir l'annexe/.test(t));
    const q = s.cours.find((x) => x.id === 'sq3-1');
    q.objectif = "Construire un exposé clair et réussir l'entretien avec le jury.";
    q.seances = [
      { ...q.seances.find((x) => x.id === 'se3-1'), titre: "Construire l'exposé", objectifs: ["Tenir le temps imparti", "Mettre en valeur la problématique"], notions: ["Structure de l'exposé", "Supports visuels"], date: '2026-10-07' },
      { ...q.seances.find((x) => x.id === 'se3-2'), titre: 'Entretien : notre version', objectifs: ['Objectif maison'], notions: ['Posture'] },
      { ...q.seances.find((x) => x.id === 'se3-3'), titre: 'Soutenance blanche : retours et ajustements', objectifs: ["Exploiter la grille d'évaluation"], notions: ['Auto-évaluation'] },
    ];
    q.qcm = q.qcm.filter((x) => x.id === 'q9');
    const se = s.cours.find((x) => x.id === 'sq2-2').seances.find((x) => x.id === 'se2-5');
    se.objectifs = ["Anonymiser l'établissement et les personnes", "Remplir l'Annexe n° 1 « Usage de l'IA » (types A à D)"];
    localStorage.setItem(cle, JSON.stringify(s));
  }, CLE);
  await p.reload(); await p.waitForTimeout(1000);
  const s1 = await etat();
  const g3b1 = s1.guides.find((x) => x.id === 'DCG3').sections.find((x) => x.id === 'g3-b').contenu;
  const iFraude = g3b1.findIndex((t) => /art\. 9\)/.test(t));
  ok('migration guide : 2 lignes ajoutées juste après la ligne sur la fraude', /Consignes de l'inspection/.test(g3b1[iFraude + 1]) && /Remplir l'annexe/.test(g3b1[iFraude + 2]));
  const q1 = s1.cours.find((x) => x.id === 'sq3-1');
  ok('migration cours : objectif de la séquence mis à jour', /deux exercices/.test(q1.objectif));
  const se31 = q1.seances.find((x) => x.id === 'se3-1');
  ok('migration cours : séance se3-1 mise à jour, date de l\'équipe conservée', /Exercice 1 : présenter son sujet/.test(se31.titre) && se31.date === '2026-10-07');
  ok('migration cours : séance modifiée par l\'équipe non touchée', q1.seances.find((x) => x.id === 'se3-2').titre === 'Entretien : notre version');
  ok('migration cours : se3-3 mise à jour (15 + 5 points)', q1.seances.find((x) => x.id === 'se3-3').objectifs.some((t) => /15 \+ 5 points/.test(t)));
  const se34 = q1.seances.find((x) => x.id === 'se3-4');
  ok('migration cours : séance « Exercice 2 » ajoutée après se3-1, non publiée', !!se34 && se34.publiee === false && q1.seances.indexOf(se34) === 1);
  ok('migration cours : q12 et q13 ajoutées', ['q12', 'q13'].every((id) => q1.qcm.some((x) => x.id === id)));
  ok('migration cours : se2-5 mise à jour', s1.cours.find((x) => x.id === 'sq2-2').seances.find((x) => x.id === 'se2-5').objectifs.length === 3);
  await p.reload(); await p.waitForTimeout(800);
  const s2 = await etat();
  const q2 = s2.cours.find((x) => x.id === 'sq3-1');
  const g3b2 = s2.guides.find((x) => x.id === 'DCG3').sections.find((x) => x.id === 'g3-b').contenu;
  ok('migration rejouée : rien en double', q2.seances.length === 4 && q2.qcm.length === 3 && g3b2.length === g3b1.length);

  // 3. Vue élève DCG 3 (données livrées)
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }); await p.reload(); await p.waitForTimeout(1000);
  await p.getByRole('button', { name: /Voir la démonstration/ }).click().catch(() => {});
  await p.evaluate((cle) => { const s = JSON.parse(localStorage.getItem(cle)); s.session.etudiantId = s.etudiants.find((x) => x.promo === 'DCG3').id; localStorage.setItem(cle, JSON.stringify(s)); }, CLE);
  await p.reload(); await p.waitForTimeout(1000);
  await p.getByRole('button', { name: 'Étudiant', exact: true }).first().click().catch(() => {}); await p.waitForTimeout(300);
  await p.evaluate(() => { location.hash = 'etudiant-cours'; }); await p.waitForTimeout(700);
  const tc = await p.locator('main').innerText();
  ok('élève DCG 3 : séances des deux exercices visibles', /Exercice 1 : présenter son sujet en 15 minutes/.test(tc) && /Exercice 2 : la situation de communication/.test(tc));
  await p.evaluate(() => { location.hash = 'etudiant-guides'; }); await p.waitForTimeout(700);
  const tg = await p.locator('main').innerText();
  ok('élève DCG 3 : guide « Usage de l\'IA » avec les consignes de l\'inspection', /n'est pas évaluée/.test(tg) && /prompts/.test(tg));

  ok('aucune erreur JavaScript', errs.length === 0); if (errs.length) console.log(errs);
  await b.close();
  console.log(fails ? `\n${fails} échec(s)` : '\nTout est OK'); process.exit(fails ? 1 : 0);
})();
