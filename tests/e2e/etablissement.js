// Identité de l'établissement et modules activables (lot 3), sur le site statique de démonstration
// (node preview/build.mjs, servi sur http://localhost:8080).
const { chromium } = require('playwright');
const { chargerTs } = require('./reel');
const B = process.env.DEMO || 'http://localhost:8080/';
const SORTIE = process.env.CAPTURES || '/var/tmp/e2e';
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const etat = () => p.evaluate(() => JSON.parse(localStorage.getItem('ue13-suivi-dcg-v5')));
  const remplir = async (label, v) => { const c = p.getByLabel(label, { exact: true }); await c.fill(v); await c.press('Enter'); await p.waitForTimeout(150); };
  await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await p.goto(B + '#admin-reglages'); await p.waitForTimeout(900);
  ok('onglet Établissement ouvert par défaut', (await p.locator('main').innerText()).includes("Identité de l'établissement"));

  // identité
  await remplir("Nom de l'établissement", 'Lycée Jean Monnet');
  await remplir('Adresse', '12 avenue de la République');
  await remplir('Code postal', '59000');
  await remplir('Ville', 'Lille');
  await remplir('Code UAI (RNE)', '0590000X');
  await remplir('Signataire des conventions', 'Mme Sophie Lambert');
  await remplir('Fonction du signataire', 'Proviseure');
  await p.getByLabel("Logo de l'établissement").setInputFiles(__dirname + '/fixtures/logo-test.png'); await p.waitForTimeout(700);
  const st = await etat(); const id = st.parametres.etablissement;
  ok('identité enregistrée', id.nom === 'Lycée Jean Monnet' && id.ville === 'Lille' && id.representantNom === 'Mme Sophie Lambert');
  ok('logo réduit à 320 px et enregistré en PNG', id.logo?.startsWith('data:image/png;base64,') && id.logo.length < 300000);
  const dims = await p.evaluate((src) => new Promise((r) => { const i = new Image(); i.onload = () => r([i.naturalWidth, i.naturalHeight]); i.src = src; }), id.logo);
  ok('logo : 320 × 160', dims[0] === 320 && dims[1] === 160);
  const aside = await p.locator('aside').first().innerText();
  ok('menu : nom de l\'établissement', aside.includes('Lycée Jean Monnet'));
  ok('menu : logo affiché', (await p.locator('aside img').count()) >= 1);
  await p.screenshot({ path: SORTIE + '/reglages-etablissement.png', fullPage: true });

  // convention : texte repris (rendu par la fonction utilisée pour figer le texte)
  const S = chargerTs('src/lib/signature.ts');
  const stage = st.stages.find((x) => x.conventionDoc && !x.conventionDoc.contenuFige) ?? st.stages.find((x) => x.conventionDoc);
  const texte = S.texteConvention(st, stage, { ...stage.conventionDoc });
  ok("convention : établissement, adresse et signataire nommés", texte.includes("Entre l'établissement de formation Lycée Jean Monnet (12 avenue de la République, 59000 Lille), représenté par Mme Sophie Lambert, Proviseure ;"));

  // modules
  await p.getByRole('switch', { name: 'Module Cours UE 13' }).click();
  await p.getByRole('switch', { name: 'Module Visites de stage' }).click(); await p.waitForTimeout(300);
  ok('modules désactivés enregistrés', JSON.stringify((await etat()).parametres.modules) === '{"cours":false,"visites":false}');
  ok('interrupteur à l\'état « désactivé »', (await p.getByRole('switch', { name: 'Module Cours UE 13' }).getAttribute('aria-checked')) === 'false');
  await p.goto(B + '#equipe'); await p.waitForTimeout(900);
  const navEq = await p.locator('aside nav').first().innerText();
  ok('équipe : Cours et Visites absents du menu', !navEq.includes('Cours UE 13') && !navEq.includes('Visites de stage'));
  ok('équipe : intitulé « Suivi des stages » conservé', navEq.toLowerCase().includes('suivi des stages') && navEq.includes('Répartition des tutorats'));
  await p.goto(B + '#equipe-cours'); await p.waitForTimeout(900);
  ok('accès direct : « Module désactivé »', (await p.locator('main').innerText()).includes('Module désactivé'));
  await p.goto(B + '#etudiant'); await p.waitForTimeout(900);
  ok('étudiant : « Mes cours UE 13 » absent', !(await p.locator('aside nav').first().innerText()).includes('Mes cours'));
  await p.goto(B + '#admin-reglages'); await p.waitForTimeout(900);
  await p.getByRole('switch', { name: 'Module Cours UE 13' }).click(); await p.waitForTimeout(300);
  ok('module réactivé', JSON.stringify((await etat()).parametres.modules) === '{"visites":false}');
  await p.getByLabel("Logo de l'établissement").setInputFiles({ name: 'faux.txt', mimeType: 'text/plain', buffer: Buffer.from('x') }); await p.waitForTimeout(400);
  ok('fichier non image refusé', (await p.locator('body').innerText()).includes('Format attendu'));

  ok("pas d'erreur console", errs.length === 0); if (errs.length) console.log(errs);
  await browser.close();
  console.log(echecs ? `${echecs} échec(s)` : 'Tous les contrôles passent');
  process.exit(echecs ? 1 : 0);
})();
