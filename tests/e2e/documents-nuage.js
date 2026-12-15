// Documents de l'établissement dans le Nuage apps.education.fr (mode « nuage », recommandé) : réglage,
// dépôt du CV par l'étudiant (rangé dans le Nuage de l'enseignant référent), ouverture, droits, remplacement.
// Même serveur que dossiers-devoirs.js (faux Google / Microsoft / Nuage), base vierge.
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const { pool, connecter, B } = require('./reel');
const IMP = __dirname + '/fixtures';
const C = process.env.CAPTURES || '/var/tmp/e2e/';
const FAUX = process.env.FAUX_CLOUD_ETAT || '/var/tmp/e2e/faux-cloud.json';
const q = async (sql, p) => (await pool.query(sql, p)).rows;
let echecs = 0; const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
const nuage = () => JSON.parse(readFileSync(FAUX, 'utf8')).nuage;
async function session(browser, email) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  await connecter(ctx, email);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  return { ctx, p, errs };
}
const settle = (p) => p.waitForFunction(() => !document.body.innerText.includes('Enregistrement…'), null, { timeout: 8000 }).then(() => p.waitForTimeout(400));
const DOSSIER = '/SupStage/DCG 1 — 2026-2027/Documents/MARTIN Léa';

(async () => {
  const browser = await chromium.launch();
  const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(6 * 1024 * 1024, 7)]); // 6 Mo : plus que le stockage intégré, deux morceaux
  const prof = await session(browser, 'ayamdi@gmail.com');
  const { p } = prof;
  await p.goto(B); await p.waitForSelector('h1:has-text("Utilisateurs")', { timeout: 15000 });
  await p.goto(B + 'admin/import'); await p.waitForSelector('input[type=file]', { state: 'attached' });
  await p.locator('input[type=file]').setInputFiles(IMP + '/eleves.csv'); await p.waitForTimeout(600);
  await p.getByRole('button', { name: /^Importer \d/ }).click(); await settle(p);

  // 1. Réglage : Nuage en premier, « Recommandé » ; choisi sans référent → avertissement
  await p.goto(B + 'admin/reglages'); await p.waitForSelector('text=Documents de l\'établissement', { timeout: 15000 });
  const bNuage = p.getByRole('button', { name: /^Nuage apps\.education\.fr/ });
  const bInt = p.getByRole('button', { name: /^Stockage intégré/ });
  const [yN, yI] = [(await bNuage.boundingBox()).y, (await bInt.boundingBox()).y];
  const xN = (await bNuage.boundingBox()).x, xI = (await bInt.boundingBox()).x;
  ok('Documents : le Nuage est la première option, marquée « Recommandé »', (yN < yI || (yN === yI && xN < xI)) && /Recommandé/.test(await bNuage.innerText()));
  await bNuage.click(); await p.waitForTimeout(800);
  ok('mode « nuage » enregistré pour l\'établissement', (await q("select stockage from ue13_etablissements where id = 'principal'"))[0].stockage === 'nuage');
  await p.waitForSelector('text=l\'enseignant qui reçoit tous les rapports', { timeout: 5000 });
  ok('sans référent : avertissement clair', true);
  await p.getByRole('radio', { name: /Un seul enseignant reçoit tous les rapports/ }).check(); await settle(p);
  await p.getByLabel('Enseignant qui reçoit les rapports').selectOption('admin1'); await settle(p);
  await p.waitForSelector('text=Les documents arrivent dans le Nuage de', { timeout: 5000 });
  ok('avec référent : « Les documents arrivent dans le Nuage de … »', true);
  await p.getByText('Documents de l\'établissement', { exact: true }).scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
  await p.screenshot({ path: C + 'documents-nuage-1-reglage.png' });

  // Étudiante : référent pas encore relié → refus explicite
  const eleve = await session(browser, 'lea.martin@etu.exemple.fr');
  const lea = (await q("select id from ue13_objets where collection = 'etudiants' and data->>'email' = 'lea.martin@etu.exemple.fr'"))[0].id;
  const r0 = await eleve.ctx.request.post(B + 'api/documents/depot', { data: { etab: 'principal', eleve: lea, categorie: 'cv', nom: 'cv.pdf', taille: 100 } });
  ok('référent sans Nuage relié : dépôt refusé (409, message clair)', r0.status() === 409 && /pas encore relié son Nuage/.test((await r0.json()).error));

  // 2. Le référent relie son Nuage
  await p.goto(B + 'equipe/cours'); await p.waitForSelector('text=Relier mon Nuage', { timeout: 15000 });
  await p.getByRole('button', { name: 'Relier mon Nuage' }).click();
  const f = p.getByRole('form', { name: 'Relier mon Nuage' });
  await f.getByLabel('Adresse de votre Nuage').fill('https://nuage03.apps.education.fr');
  await f.getByLabel('Nom d\'utilisateur').fill('prof.nuage');
  await f.getByLabel(/Mot de passe/).fill('app-pass-123');
  await f.getByRole('button', { name: 'Relier mon Nuage' }).click();
  await p.waitForSelector('text=Dépôt des devoirs dans votre Nuage', { timeout: 15000 });

  // 3. L'étudiante dépose son CV depuis son espace (6 Mo, PDF)
  const pe = eleve.p;
  await pe.goto(B + 'etudiant'); await pe.waitForSelector('#cv-lm', { timeout: 15000 });
  const cv = pe.locator('#cv-lm');
  await cv.locator('input[type=file]').first().setInputFiles({ name: 'mon cv.pdf', mimeType: 'application/pdf', buffer: pdf });
  await pe.waitForSelector('text=CV déposé', { timeout: 30000 }); await settle(pe);
  const n1 = nuage();
  const f1 = Object.keys(n1.fichiers).find((k) => k.startsWith(DOSSIER + '/CV '));
  ok('CV rangé dans le Nuage du référent : Documents › MARTIN Léa › « CV … — mon cv.pdf »', !!f1 && f1.endsWith('— mon cv.pdf'));
  ok('fichier complet (6 Mo, au-delà de la limite du stockage intégré)', n1.fichiers[f1] === pdf.length);
  ok('rien dans le stockage SupStage', (await q('select count(*)::int as n from ue13_fichiers'))[0].n === 0);
  const doc = (await q("select data->'cv' as cv from ue13_objets where collection = 'etudiants' and id = $1", [lea]))[0].cv;
  ok('fiche de l\'étudiante : référence signée « cloud:… »', /^cloud:/.test(doc.chemin || ''));
  await cv.screenshot({ path: C + 'documents-nuage-2-etudiant.png' });

  // 4. Ouverture et droits
  const url = B + 'api/documents/fichier?ref=' + encodeURIComponent(doc.chemin);
  const lu = await eleve.ctx.request.get(url);
  ok('l\'étudiante rouvre son CV', lu.ok() && (await lu.body()).length === pdf.length);
  ok('l\'équipe ouvre le CV', (await prof.ctx.request.get(url)).ok());
  const autre = await session(browser, 'elise.leroy@exemple.fr');
  ok('un autre étudiant : refusé', (await autre.ctx.request.get(url)).status() === 403);
  ok('visiteur sans session : refusé', (await (await browser.newContext()).request.get(url)).status() === 401);
  const [pl, sg] = doc.chemin.slice(6).split('.');
  const faux = 'cloud:' + Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(pl, 'base64url')), eleve: 'autre' })).toString('base64url') + '.' + sg;
  ok('référence falsifiée : refusée', (await eleve.ctx.request.get(B + 'api/documents/fichier?ref=' + encodeURIComponent(faux))).status() === 404);
  ok('format refusé (.exe)', (await eleve.ctx.request.post(B + 'api/documents/depot', { data: { etab: 'principal', eleve: lea, categorie: 'cv', nom: 'x.exe', taille: 10 } })).status() === 415);
  ok('Word refusé pour un CV', (await eleve.ctx.request.post(B + 'api/documents/depot', { data: { etab: 'principal', eleve: lea, categorie: 'cv', nom: 'x.docx', taille: 10 } })).status() === 415);
  ok('trop lourd (25 Mo)', (await eleve.ctx.request.post(B + 'api/documents/depot', { data: { etab: 'principal', eleve: lea, categorie: 'cv', nom: 'x.pdf', taille: 25 * 1024 * 1024 } })).status() === 413);
  ok('déposer pour un autre étudiant : refusé', (await autre.ctx.request.post(B + 'api/documents/depot', { data: { etab: 'principal', eleve: lea, categorie: 'cv', nom: 'x.pdf', taille: 10 } })).status() === 403);
  ok('suppression par un autre étudiant : refusée', (await autre.ctx.request.delete(url)).status() === 403);
  await autre.ctx.close();

  // 5. Mise à jour du CV : l'ancien part dans la corbeille du Nuage
  await pe.waitForTimeout(1500);
  await cv.locator('input[type=file]').first().setInputFiles({ name: 'cv-v2.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\nv2') });
  await pe.waitForSelector('text=CV déposé : cv-v2.pdf', { timeout: 30000 }); await settle(pe); await pe.waitForTimeout(800);
  const n2 = nuage();
  ok('nouveau CV dans le Nuage, l\'ancien à la corbeille', Object.keys(n2.fichiers).some((k) => k.startsWith(DOSSIER + '/CV ') && k.endsWith('— cv-v2.pdf')) && n2.corbeille.includes(f1));
  ok('pas d\'erreur console (étudiante)', eleve.errs.length === 0); if (eleve.errs.length) console.log(eleve.errs);
  ok('pas d\'erreur console (enseignant)', prof.errs.length === 0); if (prof.errs.length) console.log(prof.errs);

  await browser.close(); await pool.end();
  console.log(echecs ? `${echecs} échec(s)` : 'Tous les contrôles passent'); process.exit(echecs ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
