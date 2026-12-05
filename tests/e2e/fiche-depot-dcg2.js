// Fiche d'observation du stage DCG 1 déposée à la rentrée de DCG 2 (décision du 05/12/2026) :
// guides (échéance début octobre de DCG 2, migration des guides copiés), formulaire élève en DCG 2,
// validation depuis Parcours DCG 2, alertes. Sur l'application Next en démonstration (next start -p 3013).
// Lancer depuis tests/e2e : node fiche-depot-dcg2.js
const { chromium } = require('playwright');
const { chargerTs } = require('./reel');
const N = process.env.APPLI || 'http://localhost:3013';
const SORTIE = process.env.CAPTURES || '/var/tmp/e2e';
const CLE = 'ue13-suivi-dcg-v5';
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };

(async () => {
  const G = chargerTs('src/lib/guides.ts');
  const M = chargerTs('src/lib/migrations.ts');
  const R = chargerTs('src/lib/rules.ts');
  const neufs = G.GUIDES_INITIAUX;
  const g1 = neufs.find((g) => g.id === 'DCG1'), g2 = neufs.find((g) => g.id === 'DCG2');
  ok('Guide DCG 1 : le 2 juillet ne porte plus que l\'attestation', !/fiche d.observation Com\. Pro$/.test(g1.dates.find((d) => d.id === 'd1-5').libelle) && /attestation/.test(g1.dates.find((d) => d.id === 'd1-5').libelle));
  ok('Guide DCG 1 : checklist « commencée pendant le stage »', /commencé/.test(g1.checklist.find((c) => c.id === 'c1-6').libelle));
  const d20 = g2.dates.find((d) => d.id === 'd2-0');
  ok('Guide DCG 2 : dépôt de la fiche début octobre', !!d20 && d20.date.slice(5, 7) === '10' && d20.date.slice(8) <= '15');
  ok('Guide DCG 2 : checklist « fiche déposée »', g2.checklist.some((c) => c.id === 'c2-0'));

  // Migration : guides copiés dans l'état livré avant ce changement
  const ancien1 = structuredClone(g1);
  ancien1.dates.find((d) => d.id === 'd1-5').libelle = M.DEPOT_FICHE_AVANT.d15;
  ancien1.checklist.find((c) => c.id === 'c1-6').libelle = M.DEPOT_FICHE_AVANT.c16;
  const sd = ancien1.sections.find((s) => s.id === 'g1-d'); sd.contenu = sd.contenu.filter((t) => !t.startsWith('Calendrier :'));
  const ancien2 = structuredClone(g2); ancien2.dates = ancien2.dates.filter((d) => d.id !== 'd2-0'); ancien2.checklist = ancien2.checklist.filter((c) => c.id !== 'c2-0');
  const m = M.migrerGuidesFiche([ancien1, ancien2]);
  ok('Migration : guides DCG 1 et DCG 2 mis à jour', m.modifies.includes('DCG1') && m.modifies.includes('DCG2'));
  ok('Migration : guide DCG 1 identique au nouveau', JSON.stringify(m.guides[0]) === JSON.stringify(g1));
  ok('Migration : guide DCG 2 identique au nouveau', JSON.stringify(m.guides[1]) === JSON.stringify(g2));
  ok('Migration : rien à refaire au second passage', M.migrerGuidesFiche(m.guides).modifies.length === 0);
  const perso = structuredClone(ancien1); perso.checklist.find((c) => c.id === 'c1-6').libelle = 'Texte de l\'équipe';
  const m2 = M.migrerGuidesFiche([perso]);
  ok('Migration : texte modifié par l\'équipe conservé', m2.guides[0].checklist.find((c) => c.id === 'c1-6').libelle === 'Texte de l\'équipe');
  ok('Échéance lue dans le guide DCG 2', R.echeanceFicheObservation({ guides: neufs }).date === d20.date);

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('dialog', (d) => d.accept());
  const etat = (f, arg) => p.evaluate(([k, f, arg]) => { const s = JSON.parse(localStorage.getItem(k)); new Function('s', 'arg', f)(s, arg); localStorage.setItem(k, JSON.stringify(s)); }, [CLE, f, arg]);
  const lire = (id) => p.evaluate(([k, id]) => JSON.parse(localStorage.getItem(k)).etudiants.find((x) => x.id === id), [CLE, id]);
  const role = (r, id) => etat('s.session.role = arg[0]; if (arg[1]) s.session.etudiantId = arg[1];', [r, id]);
  await p.goto(N + '/etudiant'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await p.reload(); await p.waitForFunction((k) => !!localStorage.getItem(k), CLE, { timeout: 15000 }); await p.waitForTimeout(500);
  const sansCollant = () => p.addStyleTag({ content: '.sticky{position:static!important}' }).catch(() => {});

  // DCG 1 : la fiche se commence pendant le stage
  await role('etudiant', 'e1'); await p.reload(); await p.waitForTimeout(1500); await sansCollant();
  const f1 = await p.locator('#fiche').innerText();
  ok('DCG 1 : fiche « commencée pendant le stage, déposée à la rentrée de DCG 2 »', /pendant le stage/.test(f1) && /rentrée de DCG 2/.test(f1));
  ok('DCG 1 : frise « déposée en DCG 2 »', /déposée en DCG 2/.test(await p.locator('main').innerText()));
  await p.locator('#fiche').screenshot({ path: SORTIE + '/1-dcg1-fiche.png' }).catch(() => {});

  // DCG 2 : Sarah (e9) reprend sa fiche et la dépose
  await etat('const e = s.etudiants.find((x) => x.id === "e9"); e.ficheObservation.statut = "Non déposé"; delete e.ficheObservation.dateDepot;');
  await role('etudiant', 'e9'); await p.reload(); await p.waitForTimeout(1500); await sansCollant();
  const fiche = p.locator('#fiche');
  ok('DCG 2 : fiche modifiable dans Mon parcours', await fiche.count() === 1 && /début octobre/.test(await fiche.innerText()));
  ok('DCG 2 : frise « Fiche Com. Pro du stage de DCG 1 »', /du stage de DCG 1, déposée début octobre/.test(await p.locator('main').innerText()));
  await fiche.getByRole('button', { name: /Reprendre la fiche|Remplir la fiche/ }).click(); await p.waitForTimeout(300);
  await fiche.screenshot({ path: SORTIE + '/2-dcg2-fiche-a-deposer.png' }).catch(() => {});
  await fiche.getByRole('button', { name: 'Déposer la fiche' }).click(); await p.waitForTimeout(500);
  ok('DCG 2 : fiche déposée', (await lire('e9')).ficheObservation.statut === 'Déposé');

  // Alerte de l'équipe : à valider
  const st = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), CLE);
  const al = R.calculerAlertes(st).find((a) => a.id === 'fiche-e9');
  ok('Alerte : fiche déposée, à valider (attention, pas bloquante)', !!al && al.gravite === 'attention' && /à valider/.test(al.message));
  ok('Alerte : plus d\'alerte DCG 1 sur la fiche', !R.calculerAlertes(st).some((a) => a.type === 'fiche' && st.etudiants.find((e) => e.id === a.etudiantId).promo === 'DCG1'));
  const st2 = structuredClone(st); const e9 = st2.etudiants.find((x) => x.id === 'e9'); e9.ficheObservation.statut = 'Non déposé';
  st2.guides.find((g) => g.id === 'DCG2').dates.find((d) => d.id === 'd2-0').date = '2020-10-09';
  const al2 = R.calculerAlertes(st2).find((a) => a.id === 'fiche-e9');
  ok('Alerte : date dépassée sans dépôt = bloquante « en retard »', !!al2 && al2.gravite === 'bloquant' && /en retard/.test(al2.message));

  // Équipe : validation depuis Parcours DCG 2
  await role('equipe'); await p.goto(N + '/equipe/dcg2'); await p.waitForTimeout(1500); await sansCollant();
  await p.getByTestId('fiche-e9').click(); await p.waitForTimeout(400);
  const modal = p.getByRole('dialog');
  ok('Parcours DCG 2 : la fiche s\'ouvre', /Fiche d'observation Com\. Pro/.test(await modal.innerText()) && /rentrée de DCG 2/.test(await modal.innerText()));
  await modal.screenshot({ path: SORTIE + '/3-equipe-dcg2-validation.png' }).catch(() => {});
  await modal.getByRole('button', { name: 'Valider', exact: true }).click(); await p.waitForTimeout(500);
  ok('Parcours DCG 2 : fiche validée', (await lire('e9')).ficheObservation.statut === 'Validé');

  ok('Aucune erreur dans la console', errs.length === 0);
  if (errs.length) console.log(errs.slice(0, 5));
  await browser.close();
  console.log(echecs ? `${echecs} échec(s)` : 'Tous les contrôles passent');
  process.exit(echecs ? 1 : 0);
})();
