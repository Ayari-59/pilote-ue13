// Soutenance en deux exercices (webinaire de l'inspection DCG, décembre 2026) : durées, grille 15 + 5 par familles de
// compétences, ancienne grille conservée, réglages et guide DCG 3 mis à jour, mobile.
// Site statique de démonstration (node preview/build.mjs, servi sur http://localhost:8080) — lancer : node soutenance-webinaire.js
const { chromium } = require('playwright');
const B = process.env.BASE_STATIQUE || 'http://localhost:8080/';
const SHOTS = process.env.SHOTS;
const CLE = 'ue13-suivi-dcg-v5';
let fails = 0; const ok = (l, c) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  p.on('dialog', (d) => d.accept());
  await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }); await p.reload(); await p.waitForTimeout(1000);
  await p.getByRole('button', { name: /Voir la démonstration/ }).click().catch(() => {});
  await p.getByRole('button', { name: 'Équipe', exact: true }).first().click(); await p.waitForTimeout(400);

  // État d'avant : réglages 15 + 45 min sans exercice 2, guide DCG 3 d'origine, une soutenance notée avec l'ancienne grille
  await p.evaluate((cle) => {
    const s = JSON.parse(localStorage.getItem(cle));
    s.parametres = s.parametres || {};
    s.parametres.soutenances = { dateDebut: '2026-11-24', dateFin: '2026-12-10', heureDebut: '09:00', heureFin: '17:00', salle: 'B204', dureeExposeMin: 15, dureeEntretienMin: 45, pauseMin: 0 };
    const g = s.guides.find((x) => x.id === 'DCG3'); const sec = g.sections.find((x) => x.id === 'g3-d');
    sec.contenu = [
      "Texte officiel (arrêté du 4 août 2025, art. 9 et 10) : épreuve orale d'1 heure maximum devant une commission composée d'un enseignant et d'un professionnel, qui peut interroger le candidat sur le programme de l'UE 13.",
      "Règle de l'établissement : 15 minutes d'exposé suivies de 45 minutes d'entretien.",
      sec.contenu[sec.contenu.length - 1],
    ];
    const so2 = s.soutenances.find((x) => x.id === 'so2');
    so2.grille = { criteres: { structure: 3, oral: 2, temps: 1, problematique: 3, analyse: 2, programme: 1, argumentation: 2, posture: 1 }, commentaire: 'Ancienne grille', date: '2026-12-01' };
    localStorage.setItem(cle, JSON.stringify(s));
  }, CLE);
  await p.reload(); await p.waitForTimeout(1000);

  // Page Soutenances
  await p.getByRole('link', { name: 'Soutenances blanches' }).first().click(); await p.waitForTimeout(500);
  const texte = await p.locator('main').innerText();
  ok('sous-titre : deux exercices 15 + 30 et 5 + 10', /deux exercices/.test(texte) && /15 min de présentation \+ 30 min de questions/.test(texte) && /5 min \+ 10 min/.test(texte));
  ok('encadré inspection : 15 points et 5 points', /15 points/.test(texte) && /5 points/.test(texte));
  ok('encadré : pas de questions types', /pas de questions décontextualisées ni de questions types/.test(texte));
  ok("plus de « l'ensemble du programme de l'UE 13 »", !/ensemble du programme de l.UE 13/.test(texte));
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/soutenances-page.png`, fullPage: true });

  // Grille d'une soutenance non notée : nouvelle grille
  const ligne = (nom) => p.locator('tbody tr').filter({ hasText: nom });
  const s0 = await p.evaluate((cle) => JSON.parse(localStorage.getItem(cle)), CLE);
  const etu = (id) => { const e = s0.etudiants.find((x) => x.id === id); return `${e.prenom} ${e.nom}`; };
  await ligne(etu('e16')).getByRole('button', { name: /Grille/ }).click(); await p.waitForTimeout(300);
  const modal = p.getByRole('dialog');
  const tm = await modal.innerText();
  ok('grille : exercice 1 — sujet sur 15', /Exercice 1 — Sujet\s*0 \/ 15/i.test(tm));
  ok('grille : exercice 2 — situation sur 5', /Exercice 2 — Situation de communication\s*0 \/ 5/i.test(tm));
  ok('grille : compétence démarche + IA', /dont l.usage de l.IA/.test(tm));
  ok('grille : familles Forme / Argumentation / Explicitation', ['Forme', 'Argumentation', 'Explicitation'].every((f) => tm.includes(f)));
  ok('grille : total sur 20', /Enregistrer \(0\/20\)/.test(tm));
  // notation : 2 points sur « Expliciter la démarche », 2 sur « Analyser la situation »
  for (const [lib, v] of [[/Expliciter la démarche/, '2'], [/Analyser la situation/, '2']]) {
    const row = modal.locator('div.flex.flex-wrap').filter({ hasText: lib }).first();
    await row.getByRole('button', { name: v, exact: true }).click();
  }
  ok('sous-totaux recalculés (2 / 15, 2 / 5)', /Sujet\s*2 \/ 15/i.test(await modal.innerText()) && /communication\s*2 \/ 5/i.test(await modal.innerText()));
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/soutenances-grille.png` });
  await modal.getByRole('button', { name: /Enregistrer \(4\/20\)/ }).click(); await p.waitForTimeout(300);
  const s1 = await p.evaluate((cle) => JSON.parse(localStorage.getItem(cle)), CLE);
  const g16 = s1.soutenances.find((x) => x.etudiantId === 'e16').grille;
  ok('grille enregistrée avec les nouvelles clés', g16 && g16.criteres['s-demarche'] === 2 && g16.criteres['c-analyser'] === 2);

  // Synthèse : sous-totaux par exercice
  await ligne(etu('e16')).getByRole('button', { name: 'Synthèse' }).click(); await p.waitForTimeout(300);
  const ts = await p.getByRole('dialog').innerText();
  ok('synthèse : 4 / 20 et sous-totaux 2 / 15 · 2 / 5', /4\s*\/ 20/.test(ts) && /Exercice 1 — Sujet : 2 \/ 15/.test(ts) && /Exercice 2 — Situation de communication : 2 \/ 5/.test(ts));
  ok('synthèse : colonnes Exercice et Compétence', /Exercice/.test(ts) && /Compétence/i.test(ts));
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/soutenances-synthese.png` });
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);

  // Ancienne grille conservée
  await ligne(etu('e14')).getByRole('button', { name: 'Synthèse' }).click(); await p.waitForTimeout(300);
  const tv = await p.getByRole('dialog').innerText();
  ok('ancienne grille : critères d\'origine et note 15 / 20', /Structure et clarté de l.exposé/.test(tv) && /15\s*\/ 20/.test(tv));
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await ligne(etu('e14')).getByRole('button', { name: /Grille/ }).click(); await p.waitForTimeout(300);
  ok('ancienne grille : modification avec ses critères + avertissement', /Soutenance notée avec l.ancienne grille/.test(await p.getByRole('dialog').innerText()) && /Enregistrer \(15\/20\)/.test(await p.getByRole('dialog').innerText()));
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);

  // Réglages : ancien défaut 15 + 45 converti en 15 + 30, + 5 + 10 ; créneau 60 min
  await p.getByRole('link', { name: /Calendrier/ }).first().click(); await p.waitForTimeout(500);
  const val = async (l) => p.getByLabel(l).inputValue();
  ok('réglages : sujet 15 + 30', (await val('Sujet : présentation (min)')) === '15' && (await val('Sujet : questions (min)')) === '30');
  ok('réglages : situation 5 + 10', (await val('Situation : présentation (min)')) === '5' && (await val('Situation : questions (min)')) === '10');
  ok('réglages : créneau de 60 min, sans alerte', /Créneau de 60 min/.test(await p.locator('main').innerText()) && !/au-delà de la durée maximale/.test(await p.locator('main').innerText()));
  await p.getByLabel('Situation : questions (min)').fill('20'); await p.getByLabel('Situation : questions (min)').blur(); await p.waitForTimeout(300);
  ok('réglages : alerte au-delà de 60 min', /Les deux exercices durent 70 min/.test(await p.locator('main').innerText()));
  await p.getByLabel('Situation : questions (min)').fill('10'); await p.getByLabel('Situation : questions (min)').blur(); await p.waitForTimeout(300);

  // Guide DCG 3 mis à jour (texte d'origine non modifié par l'équipe)
  const s2 = await p.evaluate((cle) => JSON.parse(localStorage.getItem(cle)), CLE);
  const g3d = s2.guides.find((x) => x.id === 'DCG3').sections.find((x) => x.id === 'g3-d').contenu;
  ok('guide DCG 3 : consignes de l\'inspection ajoutées', g3d.some((t) => /deux exercices distincts/.test(t)) && g3d.some((t) => /pas de questions décontextualisées/.test(t)));
  ok('guide DCG 3 : anciennes lignes retirées', !g3d.some((t) => /45 minutes d'entretien/.test(t) || /programme de l'UE 13/.test(t)));
  ok('guide DCG 3 : ligne soutenance blanche gardée', g3d.some((t) => /Soutenance blanche/.test(t)));

  // Mobile
  const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const pm = await m.newPage();
  await pm.goto(B); await pm.evaluate((st) => { localStorage.setItem('ue13-demo', '1'); localStorage.setItem('ue13-suivi-dcg-v5', st); }, JSON.stringify(s2));
  await pm.reload(); await pm.waitForTimeout(1000);
  await pm.getByRole('button', { name: /Voir la démonstration/ }).click().catch(() => {});
  await pm.getByRole('button', { name: 'Équipe', exact: true }).first().click().catch(() => {}); await pm.waitForTimeout(400);
  await pm.getByRole('button', { name: 'Menu' }).last().click(); await pm.waitForTimeout(300);
  await pm.getByRole('link', { name: 'Soutenances blanches' }).first().click(); await pm.waitForTimeout(800);
  ok('mobile : page Soutenances affichée', /deux exercices/.test(await pm.locator('main').innerText()));
  // (le tableau des créneaux défile déjà horizontalement sur mobile avant ce lot : non contrôlé ici)
  const encadre = await pm.getByText("Ce que dit l'inspection").evaluate((e) => e.closest('div').getBoundingClientRect().right);
  ok(`mobile : encadré de l'inspection dans l'écran (${Math.round(encadre)}px)`, encadre <= 392);
  if (SHOTS) await pm.screenshot({ path: `${SHOTS}/soutenances-mobile.png` });
  const lig = pm.locator('tbody tr').filter({ has: pm.getByRole('button', { name: /Grille/ }) }).first();
  await lig.getByRole('button', { name: /Grille/ }).click(); await pm.waitForTimeout(400);
  const lm = await pm.getByRole('dialog').evaluate((d) => Math.max(...[...d.querySelectorAll('*')].map((e) => e.getBoundingClientRect().right)));
  ok(`mobile : grille dans l'écran (${Math.round(lm)}px)`, lm <= 392 && /Exercice 1 — Sujet/i.test(await pm.getByRole('dialog').innerText()));
  if (SHOTS) await pm.screenshot({ path: `${SHOTS}/soutenances-grille-mobile.png` });

  ok('aucune erreur JavaScript', errs.length === 0); if (errs.length) console.log(errs);
  await b.close();
  console.log(fails ? `${fails} échec(s)` : 'Tous les contrôles passent');
  process.exit(fails ? 1 : 0);
})();
