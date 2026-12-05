// Espace tuteur : évaluation et confirmation de fin de stage verrouillées avant les dates (audit 05/12, U7)
// + grille de soutenance renommée « grille d'entraînement de l'établissement » (P6).
// Sur l'application Next en démonstration (next start -p 3013). Lancer depuis tests/e2e : node fin-stage-tuteur.js
const { chromium } = require('playwright');
const { chargerTs } = require('./reel');
const N = process.env.APPLI || 'http://localhost:3013';
const SORTIE = process.env.CAPTURES || '/var/tmp/e2e';
const CLE = 'ue13-suivi-dcg-v5';
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
const jour = (n) => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

(async () => {
  const R = chargerTs('src/lib/rules.ts');
  const o = R.ouvertureFinStage({ dateDebut: '2027-06-07', dateFin: '2027-07-09' });
  ok('stage : évaluation à partir de la dernière semaine, fin le dernier jour', o.evaluation === '2027-07-03' && o.confirmation === '2027-07-09');
  ok('stage court : jamais avant le début', R.ouvertureFinStage({ dateDebut: '2027-06-07', dateFin: '2027-06-09' }).evaluation === '2027-06-07');
  ok('alternance : évaluation dès le début du contrat', R.ouvertureFinStage({ dateDebut: '2026-09-01', dateFin: '2027-08-31', contrat: { type: 'Apprentissage' } }).evaluation === '2026-09-01');

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const etat = (f, arg) => p.evaluate(([k, f, arg]) => { const s = JSON.parse(localStorage.getItem(k)); new Function('s', 'arg', f)(s, arg); localStorage.setItem(k, JSON.stringify(s)); }, [CLE, f, arg]);
  const lire = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).stages.find((x) => x.id === 's7b'), CLE);
  await p.goto(N + '/tuteur'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await p.reload(); await p.waitForFunction((k) => !!localStorage.getItem(k), CLE, { timeout: 15000 }); await p.waitForTimeout(500);
  const ouvrir = async () => { await etat('s.session.role = "tuteur"; s.session.tuteurId = "ty3";'); await p.goto(N + '/tuteur'); await p.waitForTimeout(1500);
    const b = p.getByRole('button', { name: /Manon Girard/ }); if (await b.count()) { await b.first().click(); await p.waitForTimeout(400); } };

  // 1. Stage à venir (juin 2027)
  await ouvrir();
  const ev = p.locator('#tache-evaluation'), fin = p.locator('#tache-attestation');
  ok('stage à venir : évaluation « Disponible à partir du 03 … 2027 »', await ev.getByTestId('evaluation-verrouillee').count() === 1 && /Disponible à partir du/.test(await ev.innerText()));
  ok('stage à venir : pas d\'étoiles ni de bouton « Transmettre »', await ev.getByRole('button', { name: /Transmettre l'évaluation/ }).count() === 0);
  ok('stage à venir : confirmation de fin verrouillée', await fin.getByTestId('fin-verrouillee').count() === 1 && await fin.getByRole('button', { name: 'Confirmer la fin du stage' }).count() === 0);
  ok('stage à venir : modèle d\'attestation toujours téléchargeable', await fin.getByRole('button', { name: /Télécharger l'attestation/ }).count() === 1);
  ok('« À faire » : pas de tâche « Évaluer Manon »', !(await p.locator('main').innerText()).includes('Évaluer Manon Girard'));
  await p.addStyleTag({ content: '.sticky{position:static!important}' });
  await ev.scrollIntoViewIfNeeded(); await ev.screenshot({ path: SORTIE + '/1-evaluation-verrouillee.png' });
  await fin.screenshot({ path: SORTIE + '/2-fin-verrouillee.png' });

  // 2. Stage en cours, dernière semaine : évaluation ouverte, confirmation pas encore
  await etat('const st = s.stages.find((x) => x.id === "s7b"); st.dateDebut = arg[0]; st.dateFin = arg[1];', [jour(-30), jour(3)]);
  await ouvrir();
  ok('dernière semaine : évaluation ouverte', await ev.getByTestId('evaluation-verrouillee').count() === 0 && await ev.getByRole('button', { name: /Transmettre l'évaluation/ }).count() === 1);
  ok('dernière semaine : tâche « Évaluer Manon Girard »', (await p.locator('main').innerText()).includes('Évaluer Manon Girard'));
  ok('dernière semaine : confirmation de fin encore verrouillée', await fin.getByTestId('fin-verrouillee').count() === 1);

  // 3. Stage terminé : confirmation possible
  await etat('const st = s.stages.find((x) => x.id === "s7b"); st.dateDebut = arg[0]; st.dateFin = arg[1];', [jour(-40), jour(-1)]);
  await ouvrir();
  ok('stage terminé : « Confirmer la fin du stage » proposé', await fin.getByRole('button', { name: 'Confirmer la fin du stage' }).count() === 1);
  await fin.getByRole('checkbox').check(); await fin.getByRole('button', { name: 'Confirmer la fin du stage' }).click(); await p.waitForTimeout(400);
  ok('confirmation enregistrée', (await lire()).attestation.statut === 'Signée tuteur');

  // 4. Grille de soutenance (P6)
  await etat('s.session.role = "equipe";'); await p.goto(N + '/equipe/soutenances'); await p.waitForTimeout(1500);
  await p.getByRole('button', { name: 'Grille' }).first().click(); await p.waitForTimeout(400);
  const modal = p.getByRole('dialog');
  const tm = await modal.innerText();
  ok('grille : « Grille d\'entraînement de l\'établissement (soutenance blanche) »', tm.includes("Grille d'entraînement de l'établissement (soutenance blanche)"));
  ok('grille : rappel « pas une grille officielle », oral non découpé', tm.includes('pas une grille officielle') && /ne découpe pas l'oral/.test(tm));
  await modal.screenshot({ path: SORTIE + '/3-grille-entrainement.png' });

  ok('aucune erreur JS', errs.filter((x) => !/favicon|404/.test(x)).length === 0);
  if (errs.length) console.log(errs.slice(0, 5));
  await browser.close();
  console.log(echecs ? `${echecs} échec(s)` : 'Tout est OK');
  process.exit(echecs ? 1 : 0);
})();
