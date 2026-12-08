// Statistiques : chiffres recalculés indépendamment depuis l'état de démonstration, filtres, export CSV, mobile
// Site statique de démonstration (node preview/build.mjs, servi sur http://localhost:8080) — lancer : node statistiques.js
const { chromium } = require('playwright');
const B = process.env.BASE_STATIQUE || 'http://localhost:8080/';
const SHOTS = process.env.SHOTS;
let fails = 0; const ok = (l, c) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }); await p.reload(); await p.waitForTimeout(1000);
  await p.getByRole('button', { name: /Voir la démonstration/ }).click().catch(() => {});
  await p.getByRole('button', { name: 'Équipe', exact: true }).first().click(); await p.waitForTimeout(400);
  ok('lien « Statistiques » dans le menu', await p.getByRole('link', { name: 'Statistiques' }).first().isVisible());
  await p.getByRole('link', { name: 'Statistiques' }).first().click(); await p.waitForTimeout(500);
  ok('page Statistiques', await p.getByRole('heading', { name: 'Statistiques' }).isVisible());

  // Recalcul indépendant à partir de l'état stocké
  const s = await p.evaluate(() => JSON.parse(localStorage.getItem('ue13-suivi-dcg-v5')));
  const stages = s.stages.filter((st) => st.entreprise);
  const signe = (st) => st.contrat ? !!st.conventionManuelle : !!st.conventionManuelle || (!!st.conventionDoc && ['etudiant', 'tuteur', 'etablissement'].every((r) => st.conventionDoc.signatures[r]));
  const nSignes = stages.filter(signe).length;
  const pc = (v, b) => `${Math.round(v / b * 100)} %`;
  const carte = (label) => p.locator('div.flex-col.rounded-2xl').filter({ hasText: label }).first();
  const tEff = await carte('Effectif').innerText();
  ok(`effectif = ${s.etudiants.length}`, tEff.includes(String(s.etudiants.length)));
  const tConv = await carte('Conventions et contrats signés').innerText();
  ok(`conventions ou contrats signés = ${pc(nSignes, stages.length)} (${nSignes}/${stages.length})`, tConv.includes(pc(nSignes, stages.length)) && tConv.includes(`${nSignes} sur ${stages.length}`));
  const dcg3 = s.etudiants.filter((e) => e.promo === 'DCG3');
  const def = dcg3.filter((e) => e.rapport.versions.some((v) => v.label === 'Définitive')).length;
  ok(`rapports définitifs = ${def}/${dcg3.length}`, (await carte('Rapports définitifs déposés').innerText()).includes(`${def} sur ${dcg3.length}`));
  const notes = s.soutenances.filter((x) => x.grille).map((x) => Object.values(x.grille.criteres).reduce((a, c) => a + c, 0));
  const moy = notes.length ? (notes.reduce((a, c) => a + c, 0) / notes.length).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : '—';
  // moins de 5 notes : nombre de notes au lieu d'une moyenne non significative (audit 07/12)
  const attendu = notes.length && notes.length < 5 ? `${notes.length} note` : moy;
  ok(`moyenne des soutenances = ${attendu}`, (await carte('Moyenne des soutenances blanches').innerText()).includes(attendu));
  for (const t of ['Conventions et documents', 'Stages par secteur', "Entreprises d'accueil", 'Rapport de stage', 'Soutenances blanches'])
    ok(`bloc « ${t} »`, await p.getByRole('heading', { name: t }).isVisible());
  const alternants = s.etudiants.filter((e) => e.alternance).length;
  ok('comparaison scolaires / alternants affichée', !alternants || await p.getByRole('heading', { name: 'Scolaires et alternants' }).isVisible());
  // secteurs : somme = nombre de stages
  const lignesSect = await p.locator('section', { has: p.getByRole('heading', { name: 'Stages par secteur' }) }).locator('tbody tr').allInnerTexts();
  const somme = lignesSect.reduce((a, l) => a + Number((l.match(/\t(\d+)\s*\/\s*\d+/) || [0, 0])[1]), 0);
  ok(`secteurs : total ${somme} = ${stages.length} stages`, somme === stages.length);
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/statistiques.png`, fullPage: true });

  // Filtres
  await p.getByRole('button', { name: /^DCG 1/ }).click(); await p.waitForTimeout(300);
  const n1 = s.etudiants.filter((e) => e.promo === 'DCG1').length;
  ok(`filtre DCG 1 : effectif ${n1}`, (await carte('Effectif').innerText()).includes(String(n1)));
  ok('filtre DCG 1 : pas de DCG 3', (await carte('Rapports définitifs déposés').innerText()).includes('Aucun élève de DCG 3'));
  await p.getByRole('button', { name: /^Toutes promos/ }).click();
  await p.getByRole('button', { name: 'Alternants', exact: true }).click(); await p.waitForTimeout(300);
  ok(`filtre Alternants : effectif ${alternants}`, (await carte('Effectif').innerText()).includes(String(alternants)));
  ok('filtre Alternants : pas de comparaison', !(await p.getByRole('heading', { name: 'Scolaires et alternants' }).isVisible()));
  await p.getByRole('button', { name: 'Tous', exact: true }).click(); await p.waitForTimeout(300);

  // Export CSV
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /Exporter/ }).click()]);
  const csv = require('fs').readFileSync(await dl.path(), 'utf8');
  ok(`export : ${dl.suggestedFilename()}`, /^statistiques_ue13_.*\.csv$/.test(dl.suggestedFilename()));
  ok('export : blocs et séparateur « ; »', csv.includes('Conventions et documents') && csv.includes('Soutenances blanches') && csv.includes('Indicateur;Valeur;Sur;Part'));

  // Aide
  await p.getByRole('button', { name: 'Aide sur cet écran' }).click();
  ok('aide « Statistiques » avec pas à pas', (await p.getByRole('dialog', { name: 'Aide' }).innerText()).includes('PAS À PAS'));
  await p.keyboard.press('Escape');

  // Mobile : pas de débordement horizontal
  const m = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await m.goto(B); await m.evaluate((st) => { localStorage.setItem('ue13-demo', '1'); localStorage.setItem('ue13-suivi-dcg-v5', JSON.stringify(st)); }, s);
  await m.evaluate(() => { location.hash = 'equipe-statistiques'; }); await m.reload(); await m.waitForTimeout(1000);
  const deborde = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  ok('mobile : aucun débordement horizontal', !deborde);
  if (SHOTS) await m.screenshot({ path: `${SHOTS}/statistiques-mobile.png`, fullPage: true });

  ok('aucune erreur JavaScript', errs.length === 0); if (errs.length) console.log(errs);
  await b.close(); console.log(fails ? `${fails} échec(s)` : 'Tout est OK'); process.exit(fails ? 1 : 0);
})();
