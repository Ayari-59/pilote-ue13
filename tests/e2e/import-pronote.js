// Import Pronote (données fictives) : lecture CSV Windows-1252, colonne « Élève » (NOM Prénom),
// e-mail de l'élève distingué de celui des responsables, liste collée, logiciel mémorisé.
// Mode démonstration : `next build` SANS NEXT_PUBLIC_MODE_CONNECTE, puis `next start -p 3013`.
const { chromium } = require('playwright');
const B = process.env.BASE || 'http://localhost:3013/';
const FICHIER = __dirname + '/fixtures/liste-pronote-fictive.csv';
const ok = (l, c) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); if (!c) process.exitCode = 1; };
(async () => {
  const browser = await chromium.launch();
  const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B + 'admin/import'); await p.waitForSelector('input[type=file]', { state: 'attached', timeout: 10000 });
  await p.getByRole('radio', { name: 'Pronote' }).click();
  ok('consignes Pronote affichées', (await p.locator('main').innerText()).includes('Comment exporter depuis Pronote'));
  await p.locator('input[type=file]').setInputFiles(FICHIER); await p.waitForTimeout(800);
  const main = await p.locator('main').innerText();
  ok('3 élèves à importer', /Importer 3 élève/.test(main));
  // listes déroulantes de l'étape 3, dans l'ordre : Nom, Prénom, E-mail, Classe, Promotion par défaut
  const [nom, prenom, email, classe] = await p.locator('main select').evaluateAll((l) => l.map((x) => x.value));
  ok('Nom = colonne « Élève », prénom déduit', nom === 'Élève' && prenom === '__nom_prenom__');
  ok('e-mail de l\'élève, pas du responsable', email === 'Adresse e-mail');
  ok('classe « Classe(s) » (accents Windows-1252)', classe === 'Classe(s)');
  const corps = await p.locator('tbody').innerText();
  ok('nom composé et promos', corps.includes('LE GALL') && corps.includes('Anne-Sophie') && corps.includes('DCG 3'));
  ok('aucune adresse de parent', !corps.includes('parent-fictif'));
  ok('invitation cochée (e-mails présents)', await p.getByLabel(/Envoyer une invitation/).isChecked());
  await p.getByRole('button', { name: 'Changer de fichier' }).click();
  await p.locator('#liste-collee').fill('NOM\tPrénom\tClasse\tE-mail responsable\nZORRO\tInès\t1DCG\tparent@x.fr\n');
  await p.getByRole('button', { name: 'Lire la liste collée' }).click(); await p.waitForTimeout(500);
  ok('liste collée lue, e-mail responsable ignoré', /Importer 1 élève/.test(await p.locator('main').innerText()) && !(await p.getByLabel(/Envoyer une invitation/).isChecked()));
  await p.getByRole('button', { name: /^Importer 1/ }).click(); await p.waitForTimeout(500);
  await p.reload(); await p.waitForSelector('input[type=file]', { state: 'attached' });
  await p.waitForTimeout(500);
  ok('logiciel Pronote mémorisé', await p.getByRole('radio', { name: 'Pronote' }).getAttribute('aria-checked') === 'true');
  ok('pas d\'erreur console', errs.length === 0); if (errs.length) console.log(errs);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
