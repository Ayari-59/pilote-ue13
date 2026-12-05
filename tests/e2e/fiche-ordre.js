// Fiches rangées dans l'ordre des parties du rapport (1 organisation, 2 observation, 3 thème et problématique)
// dans Réglages, Mon parcours et le dossier étudiant. Site statique (8080) et application Next en démonstration (3013).
const { chromium } = require('playwright');
const B = process.env.DEMO || 'http://localhost:8080/';
const N = process.env.APPLI || 'http://localhost:3013';
const SORTIE = process.env.CAPTURES || '/var/tmp/e2e';
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
const CLE = 'ue13-suivi-dcg-v5';
const croissant = (t) => t.every((x) => x >= 0) && t.every((x, i) => i === 0 || x > t[i - 1]);

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const session = (id) => p.evaluate(([k, id]) => { const s = JSON.parse(localStorage.getItem(k)); s.session.etudiantId = id; localStorage.setItem(k, JSON.stringify(s)); }, [CLE, id]);
  const positions = (sel) => p.evaluate((sel) => sel.map((x) => { const el = document.querySelector(x); return el ? el.getBoundingClientRect().top + window.scrollY : -1; }), sel);
  await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });

  // Réglages › Listes de référence
  await p.goto(B + '#admin-reglages'); await p.reload(); await p.waitForTimeout(900);
  await p.getByRole('tab', { name: 'Listes de référence', exact: true }).click(); await p.waitForTimeout(300);
  const titres = await p.locator('main section h2').allInnerTexts();
  const i = (t) => titres.findIndex((x) => x.includes(t));
  ok('Réglages : fiches Partie 1, Partie 2, Partie 3 dans cet ordre', croissant([i('(Partie 1)'), i('(Partie 2, DCG 1)'), i('(Partie 3)')]));
  ok('Réglages : les trois fiches se suivent', i('(Partie 2, DCG 1)') === i('(Partie 1)') + 1 && i('(Partie 3)') === i('(Partie 2, DCG 1)') + 1);

  // Mon parcours DCG 1 (Léa) : organisation puis observation
  await p.goto(B + '#etudiant'); await p.waitForTimeout(1200);
  ok('DCG 1 : « Mon organisation » avant la fiche d\'observation', croissant(await positions(['#fiche-organisation', '#fiche'])));
  // DCG 2 (Manon) : organisation, observation, thème et problématique
  await session('e7'); await p.reload(); await p.waitForTimeout(1200);
  const obs = await p.evaluate(() => { const h = [...document.querySelectorAll('main h2, main h3, main p')].find((x) => /ma fiche d'observation com\. pro/i.test(x.textContent)); return h ? h.getBoundingClientRect().top + window.scrollY : -1; });
  const [o, pb] = await positions(['#fiche-organisation', '#fiche-problematique']);
  ok('DCG 2 : organisation, observation, thème et problématique', croissant([o, obs, pb]));
  await p.addStyleTag({ content: '.sticky{position:static!important}' });
  await p.screenshot({ path: SORTIE + '/1-parcours-dcg2-ordre.png', clip: { x: 0, y: o - 20, width: 1440, height: Math.min(pb - o + 260, 3000) }, fullPage: true }).catch((e) => console.log(e.message));

  // Dossier étudiant (équipe), application Next
  const pn = await ctx.newPage(); pn.on('pageerror', (e) => errs.push(e.message));
  await pn.goto(N + '/equipe/etudiants'); await pn.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }); await pn.reload(); await pn.waitForTimeout(1500);
  await pn.getByRole('row').filter({ hasText: 'Manon Girard' }).getByRole('button', { name: 'Dossier' }).click(); await pn.waitForTimeout(800);
  const dlg = await pn.getByRole('dialog').innerText();
  const j = (re) => dlg.search(re);
  ok('dossier : fiches Partie 1, 2, 3 dans cet ordre', croissant([j(/préparation de la Partie 1/i), j(/préparation de la Partie 2/i), j(/préparation de la Partie 3/i)]));
  ok('dossier : fiche d\'observation affichée (QQOQCCP)', /fiche d'observation com\. pro \(préparation de la partie 2\)/i.test(dlg));
  await pn.getByRole('heading', { name: /préparation de la Partie 2/i }).evaluate((h) => h.scrollIntoView({ block: 'start' })); await pn.waitForTimeout(300);
  await pn.getByRole('dialog').screenshot({ path: SORTIE + '/2-dossier-ordre.png' }).catch(() => {});
  // Élève dispensé (pas de fiche d'observation requise) : pas de section Partie 2
  await pn.getByRole('button', { name: 'Fermer' }).last().click(); await pn.waitForTimeout(300);

  ok("pas d'erreur console", errs.length === 0); if (errs.length) console.log(errs);
  await browser.close();
  console.log(echecs ? `${echecs} échec(s)` : 'Tous les contrôles passent');
  process.exit(echecs ? 1 : 0);
})();
