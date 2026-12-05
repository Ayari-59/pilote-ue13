// Dépôt du rapport rattaché à l'année (audit 05/12, U1) et statut de l'équipe prioritaire (U2).
// Sur l'application Next en démonstration (next start -p 3013). Lancer depuis tests/e2e : node depot-annee.js
const { chromium } = require('playwright');
const { chargerTs } = require('./reel');
const N = process.env.APPLI || 'http://localhost:3013';
const SORTIE = process.env.CAPTURES || '/var/tmp/e2e';
const CLE = 'ue13-suivi-dcg-v5';
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };

(async () => {
  // 1. Règles pures
  const R = chargerTs('src/lib/rules.ts');
  const v = (label, annee) => ({ id: label + annee, label, annee, pagesP1: 6, pagesP2: 4, pagesP3: 0 });
  const e3 = { promo: 'DCG3', rapport: { versions: [v('V1', 'DCG2'), v('V2', 'DCG2'), v('V1', 'DCG3')] } };
  ok('versionsAnnee : seules les versions de DCG 3', R.versionsAnnee(e3).length === 1 && R.versionsAnnee(e3)[0].annee === 'DCG3');
  ok('version sans année = année en cours', R.versionsAnnee({ promo: 'DCG3', rapport: { versions: [v('V1')] } }).length === 1);
  ok('libellés DCG 2 : « V1 · Partie 1 », « V2 · Partie 2 »', R.libelleVersion('V1', 'DCG2') === 'V1 · Partie 1' && R.libelleVersion('V2', 'DCG2') === 'V2 · Partie 2' && R.libelleVersion('V1', 'DCG3') === 'V1');
  ok('parties attendues : 2 en DCG 2, 3 en DCG 3', R.partiesAttendues('DCG2').length === 2 && R.partiesAttendues('DCG3').length === 3);
  ok('DCG 2 : pas d\'erreur « Partie 3 » à 0 p.', R.controlePagination(6, 4, 0, true).every((x) => !/Partie 3/.test(x)) && R.controlePagination(6, 4, 0).some((x) => /Partie 3/.test(x)));

  // 2. Interface
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('dialog', (d) => d.accept());
  const etat = (f, arg) => p.evaluate(([k, f, arg]) => { const s = JSON.parse(localStorage.getItem(k)); new Function('s', 'arg', f)(s, arg); localStorage.setItem(k, JSON.stringify(s)); }, [CLE, f, arg]);
  const role = (r, id) => etat('s.session.role = arg[0]; if (arg[1]) s.session.etudiantId = arg[1];', [r, id]);
  await p.goto(N + '/etudiant'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await p.reload(); await p.waitForFunction((k) => !!localStorage.getItem(k), CLE, { timeout: 15000 }); await p.waitForTimeout(500);
  await p.addStyleTag({ content: '.sticky{position:static!important}' }).catch(() => {});

  // U2 : Manon (DCG 2), Partie 1 validée par l'équipe
  await role('etudiant', 'e7'); await p.goto(N + '/etudiant/rapport'); await p.waitForTimeout(1500);
  const som = p.locator('ol button').filter({ hasText: /Partie 1/ }).first();
  ok('sommaire : Partie 1 « Validée par l\'équipe »', /Validée par l'équipe/.test(await som.innerText()));
  await som.click(); await p.waitForTimeout(400);
  ok('Partie 1 : « Validée par l\'équipe », plus de sélecteur', await p.getByTestId('partie-validee').count() === 1 && await p.locator('#etat-p1, [id^="etat-"]').count() === 0);
  await p.getByTestId('partie-validee').scrollIntoViewIfNeeded();
  await p.screenshot({ path: SORTIE + '/1-partie-validee-equipe.png' });

  // U1 : dépôt DCG 2
  await p.goto(N + '/etudiant/rapport'); await p.waitForTimeout(1500);
  const depot = p.locator('section, div').filter({ has: p.getByText('Fichier du rapport', { exact: true }) }).last();
  const opts = await p.locator('select').filter({ has: p.locator('option', { hasText: 'V1 · Partie 1' }) }).first().locator('option').allInnerTexts();
  ok('DCG 2 : versions « V1 · Partie 1 », « V2 · Partie 2 », sans « Définitive »', opts.join('|') === 'V1 · Partie 1|V2 · Partie 2');
  ok('DCG 2 : pas de champ « Partie 3 »', await p.getByLabel('Partie 3', { exact: true }).count() === 0);
  const main = await p.locator('main').innerText();
  ok('DCG 2 : sous-titre « Partie 1 (V1) puis Partie 2 (V2) »', main.includes('DCG 2 : Partie 1 (V1) puis Partie 2 (V2)'));
  await p.locator('select').filter({ has: p.locator('option', { hasText: 'V1 · Partie 1' }) }).first().scrollIntoViewIfNeeded();
  await p.screenshot({ path: SORTIE + '/2-depot-dcg2.png' });

  // U1 : Zoé (DCG 3) avec une V1 et une V2 déposées en DCG 2
  await etat(`const z = s.etudiants.find((x) => x.id === 'e17');
    const mk = (id, label, date) => ({ id, label, date, annee: 'DCG2', pagesP1: 6, pagesP2: 4, pagesP3: 0, pagesAnnexes: 0, checklist: { attestations: true, anonymisation: true, charteIA: true }, fichier: label + '-dcg2.pdf' });
    z.rapport.versions = [mk('z1', 'V1', '2026-03-20'), mk('z2', 'V2', '2026-05-15')];`);
  await role('etudiant', 'e17'); await p.goto(N + '/etudiant/rapport'); await p.waitForTimeout(1500);
  const tz = await p.locator('main').innerText();
  ok('Zoé : versions DCG 2 listées avec l\'année', tz.includes('DCG 2 · V1 · Partie 1') && tz.includes('DCG 2 · V2 · Partie 2'));
  const sel = p.locator('select').filter({ has: p.locator('option', { hasText: 'Définitive' }) }).first();
  ok('Zoé : prochaine version proposée = V1 (DCG 3)', await sel.inputValue() === 'V1');
  ok('Zoé : pas d\'avertissement « existe déjà »', !/Une version V1 existe déjà/.test(tz));
  ok('Zoé : champ « Partie 3 » présent', await p.getByLabel('Partie 3', { exact: true }).count() === 1);
  await p.getByRole('region', { name: 'Versions déposées' }).scrollIntoViewIfNeeded();
  await p.screenshot({ path: SORTIE + '/3-depot-dcg3-historique.png' });

  // Équipe : Rapports reçus
  await role('equipe'); await p.goto(N + '/equipe/rapport'); await p.waitForTimeout(1500);
  const onglet = p.getByRole('tab', { name: /Rapports reçus/ });
  if (await onglet.count()) { await onglet.click(); await p.waitForTimeout(600); }
  const tr = await p.locator('main').innerText();
  const ligneZoe = p.locator('tr', { hasText: 'Zoé Laurent' }).first();
  ok('Rapports reçus : Zoé sans V1 DCG 3 (les versions DCG 2 ne comptent pas)', await ligneZoe.count() === 1 && !/V1-dcg2\.pdf/.test(await ligneZoe.innerText()));
  const promo2 = p.getByRole('button', { name: /^DCG 2/ }).or(p.getByRole('tab', { name: /^DCG 2/ })).first();
  if (await promo2.count()) {
    await promo2.click(); await p.waitForTimeout(600);
    const entetes = (await p.locator('thead th').allTextContents()).join('|');
    ok('Rapports reçus DCG 2 : colonnes « V1 · Partie 1 », « V2 · Partie 2 », sans « Définitive »', /V1 · Partie 1/.test(entetes) && /V2 · Partie 2/.test(entetes) && !/Définitive/.test(entetes));
    if (!/V1 · Partie 1/.test(entetes)) console.log(entetes);
    await p.screenshot({ path: SORTIE + '/4-rapports-recus-dcg2.png' });
  } else ok('Rapports reçus : sélecteur DCG 2 trouvé', false);

  // Équipe : suivi du plan, statut équipe prioritaire
  const suivi = p.getByRole('tab', { name: /Suivi/ });
  if (await suivi.count()) { await suivi.click(); await p.waitForTimeout(600); }
  ok('suivi du plan : « Validée (équipe) » affiché', (await p.locator('main').innerText()).includes('Validée (équipe)'));

  ok('aucune erreur JS', errs.filter((x) => !/favicon|404/.test(x)).length === 0);
  if (errs.length) console.log(errs.slice(0, 5));
  await browser.close();
  console.log(echecs ? `${echecs} échec(s)` : 'Tout est OK');
  process.exit(echecs ? 1 : 0);
})();
