// Fiche « Mon organisation et mes missions » (préparation de la Partie 1), sur le site statique de démonstration
// (node preview/build.mjs, servi sur http://localhost:8080) et sur l'application Next en démonstration (localhost:3013).
const { chromium } = require('playwright');
const { chargerTs } = require('./reel');
const B = process.env.DEMO || 'http://localhost:8080/';
const SORTIE = process.env.CAPTURES || '/var/tmp/e2e';
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };

(async () => {
  // 1. Règles pures
  const F = chargerTs('src/lib/ficheOrganisation.ts');
  const R = chargerTs('src/lib/rapport.ts');
  ok('sections 1.1 à 1.3 reliées aux blocs du plan de la Partie 1', F.SECTIONS_FICHE_ORGANISATION.map((s) => s.bloc).join() === 'p1-org,p1-structure,p1-service'
    && F.SECTIONS_FICHE_ORGANISATION.every((s) => R.trameRapportDefaut().parties.find((p) => p.id === 'partie1').blocs.some((b) => b.id === s.bloc)));
  ok('fiche vide en DCG 1 : 0 / 7 (audit P7 : 1.1 + missions)', F.avancementFicheOrganisation(undefined).remplis === 0 && F.avancementFicheOrganisation(undefined).total === 7 && F.avancementFicheOrganisation(undefined).vide);
  const m = (i, ue) => ({ id: 'm' + i, niveau: 'DCG2', mission: 'Mission ' + i, periode: 'S1', ue, competence: 'Rigueur', difficulte: '' });
  ok('mission sans UE : incomplète', !F.missionComplete(m(1)));
  ok('3 missions complètes : le critère « missions » est atteint', F.avancementFicheOrganisation({ missions: [m(1, 'UE 9'), m(2, 'UE 10'), m(3, 'UE 11')] }).remplis === 1);

  // 2. Interface
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (msg) => msg.type() === 'error' && errs.push(msg.text()));
  p.on('dialog', (d) => d.accept());
  const etat = () => p.evaluate(() => JSON.parse(localStorage.getItem('ue13-suivi-dcg-v5')));
  const etudiant = async (id) => { await p.evaluate((id) => { const s = JSON.parse(localStorage.getItem('ue13-suivi-dcg-v5')); s.session.etudiantId = id; localStorage.setItem('ue13-suivi-dcg-v5', JSON.stringify(s)); }, id); };
  await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await p.goto(B + '#etudiant'); await p.waitForTimeout(1200);

  // DCG 1 (Léa) : fiche vide, remplissage
  const carte = p.locator('#fiche-organisation');
  ok('DCG 1 : carte « Mon organisation et mes missions » présente', await carte.count() === 1 && (await carte.innerText()).includes('0 / 7'));
  await carte.getByRole('button', { name: 'Remplir la fiche' }).click(); await p.waitForTimeout(300);
  const t = await carte.innerText();
  ok('DCG 1 : sections 1.1 et 1.4 affichées, 1.2 et 1.3 en facultatif', ['1.1 L\'organisation', '1.4 Missions'].every((x) => t.toLowerCase().includes(x.toLowerCase())) && !t.toLowerCase().includes('1.2 structure'));
  await carte.getByRole('button', { name: /Remplir aussi 1\.2 et 1\.3/ }).click(); await p.waitForTimeout(200);
  const t2 = (await carte.innerText()).toLowerCase();
  ok('sections 1.1 à 1.4 affichées après « Remplir aussi »', ['1.1 L\'organisation', '1.2 Structure', '1.3 Le service', '1.4 Missions'].every((x) => t2.includes(x.toLowerCase())));
  await carte.getByLabel('Forme juridique').fill('SAS');
  await carte.getByLabel('Effectif').fill('25 salariés');
  await carte.getByLabel('Sources').fill('Entretien avec la tutrice, 4 juin');
  for (let i = 0; i < 3; i++) {
    await carte.getByRole('button', { name: 'Ajouter une mission' }).click();
    const bloc = carte.locator('div.rounded-lg.border.p-3').filter({ hasText: `Mission ${i + 1}` }).last();
    await bloc.getByRole('textbox', { name: 'Mission', exact: true }).fill(`Mission test ${i + 1}`);
    await bloc.getByLabel('Période').fill('semaine ' + (i + 1));
    await bloc.getByLabel('UE du DCG mobilisée').selectOption('UE 9');
    await bloc.getByLabel('Compétence développée').fill('Rigueur');
  }
  // en-tête collant masqué le temps de la capture (sinon il recouvre la carte)
  await p.addStyleTag({ content: '.sticky{position:static!important}' });
  await carte.screenshot({ path: SORTIE + '/1-eleve-fiche-organisation.png' });
  await carte.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(300);
  let s = await etat();
  const lea = s.etudiants.find((e) => e.id === s.session.etudiantId);
  ok('enregistrée : 3 champs + 3 missions (stage DCG 1 par défaut)', lea.ficheOrganisation.formeJuridique === 'SAS' && lea.ficheOrganisation.missions.length === 3
    && lea.ficheOrganisation.missions.every((x) => x.niveau === 'DCG1' && x.ue === 'UE 9') && !!lea.ficheOrganisation.majLe);
  ok('compteur : 4 / 7 (3 informations + missions)', (await carte.innerText()).includes('4 / 7'));
  // suppression d'une mission
  await carte.getByRole('button', { name: 'Supprimer la mission 3' }).click();
  await carte.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(300);
  ok('mission supprimée', (await etat()).etudiants.find((e) => e.id === lea.id).ficheOrganisation.missions.length === 2);

  // DCG 2 (Manon, fiche d'exemple) : rappel dans « Mon rapport » Partie 1
  await etudiant('e7'); await p.goto(B + '#etudiant'); await p.reload(); await p.waitForTimeout(1200);
  ok('DCG 2 : carte présente dans Mon parcours', (await p.locator('#fiche-organisation').innerText()).includes('13 / 25'));
  // « Mon rapport » et l'équipe ne sont pas dans le site statique : application Next en démonstration
  // (next build sans NEXT_PUBLIC_MODE_CONNECTE, next start -p 3013)
  const N = process.env.APPLI || 'http://localhost:3013';
  const pn = await ctx.newPage(); pn.on('pageerror', (e) => errs.push(e.message));
  await pn.goto(N + '/etudiant'); await pn.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await pn.reload(); await pn.waitForTimeout(1500);
  await pn.evaluate(() => { const s = JSON.parse(localStorage.getItem('ue13-suivi-dcg-v5')); s.session.etudiantId = 'e7'; localStorage.setItem('ue13-suivi-dcg-v5', JSON.stringify(s)); });
  await pn.goto(N + '/etudiant/rapport'); await pn.waitForTimeout(1500);
  await pn.getByRole('button', { name: /Partie 1/ }).first().click().catch(() => {}); await pn.waitForTimeout(500);
  const tr = await pn.locator('body').innerText();
  ok('Mon rapport, Partie 1 : rappel de la fiche', /rappel : mon organisation et mes missions/i.test(tr) && tr.includes('1,6 M€') && tr.includes('Lettrage des comptes clients'));
  await pn.addStyleTag({ content: '.sticky{position:static!important}' });
  await pn.locator('#rappel-organisation').screenshot({ path: SORTIE + '/2-rapport-rappel-partie1.png' }).catch(() => {});

  // Équipe : dossier étudiant
  await pn.goto(N + '/equipe/etudiants'); await pn.waitForTimeout(1500);
  await pn.getByRole('row').filter({ hasText: 'Manon Girard' }).getByRole('button', { name: 'Dossier' }).click(); await pn.waitForTimeout(800);
  const dlg = await pn.getByRole('dialog').innerText().catch(() => '');
  ok('équipe : fiche visible dans le dossier étudiant', /mon organisation et mes missions/i.test(dlg) && dlg.includes("SARL d'expertise comptable"));
  await pn.getByRole('heading', { name: /préparation de la Partie 1/i }).evaluate((h) => h.scrollIntoView({ block: 'start' })); await pn.waitForTimeout(300);
  await pn.getByRole('dialog').screenshot({ path: SORTIE + '/3-equipe-dossier.png' }).catch(() => {});

  // Mobile
  const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const pm = await mob.newPage(); await pm.goto(B); await pm.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await pm.goto(B + '#etudiant'); await pm.waitForTimeout(1200);
  await pm.locator('#fiche-organisation').getByRole('button', { name: 'Remplir la fiche' }).click();
  await pm.locator('#fiche-organisation').getByRole('button', { name: 'Ajouter une mission' }).click(); await pm.waitForTimeout(300);
  ok('mobile : pas de débordement horizontal', await pm.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));

  ok("pas d'erreur console", errs.length === 0); if (errs.length) console.log(errs);
  await browser.close();
  console.log(echecs ? `${echecs} échec(s)` : 'Tous les contrôles passent');
  process.exit(echecs ? 1 : 0);
})();
