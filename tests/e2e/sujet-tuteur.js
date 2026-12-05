// Accord du tuteur sur le sujet donné par le tuteur lui-même (audit 05/12, P4) et visa de confidentialité détaillé (U8).
// Sur l'application Next en démonstration (next start -p 3013). Lancer depuis tests/e2e : node sujet-tuteur.js
const { chromium } = require('playwright');
const { chargerTs } = require('./reel');
const N = process.env.APPLI || 'http://localhost:3013';
const SORTIE = process.env.CAPTURES || '/var/tmp/e2e';
const CLE = 'ue13-suivi-dcg-v5';
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };

(async () => {
  const F = chargerTs('src/lib/ficheProblematique.ts');
  const base = { question: 'Comment réduire les délais ?', perimetre: 'Service clients', donnees: 'Balance âgée', uePrincipale: 'UE 10', methode: 'Entretiens' };
  ok('accord gardé si seule la méthode change', !F.accordTuteurAModifier(base, { ...base, methode: 'Questionnaire' }));
  ok('accord à redemander si la question change', F.accordTuteurAModifier(base, { ...base, question: 'Dans quelle mesure… ?' }));
  ok('accord à redemander si le périmètre ou les données changent', F.accordTuteurAModifier(base, { ...base, perimetre: 'Tout le groupe' }) && F.accordTuteurAModifier(base, { ...base, donnees: 'Fichier paie' }));

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const etat = (f, arg) => p.evaluate(([k, f, arg]) => { const s = JSON.parse(localStorage.getItem(k)); new Function('s', 'arg', f)(s, arg); localStorage.setItem(k, JSON.stringify(s)); }, [CLE, f, arg]);
  const lire = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).etudiants.find((x) => x.id === 'e7').ficheProblematique, CLE);
  const role = (r, id) => etat('s.session.role = arg[0]; if (arg[0] === "tuteur") s.session.tuteurId = arg[1]; else if (arg[1]) s.session.etudiantId = arg[1];', [r, id]);
  await p.goto(N + '/etudiant'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await p.reload(); await p.waitForFunction((k) => !!localStorage.getItem(k), CLE, { timeout: 15000 }); await p.waitForTimeout(500);
  await etat('const f = s.etudiants.find((x) => x.id === "e7").ficheProblematique; delete f.accordTuteur; delete f.accordTuteurPar; delete f.accordTuteurLe;');

  // Élève : plus de case à cocher, accord en attente
  await role('etudiant', 'e7'); await p.reload(); await p.waitForTimeout(1500);
  const fiche = p.locator('#fiche-problematique');
  await fiche.getByRole('button', { name: /Compléter la fiche|Remplir la fiche/ }).click(); await p.waitForTimeout(300);
  ok('élève : plus de case « Mon tuteur est d\'accord »', await p.getByLabel(/Mon tuteur en entreprise est d'accord/).count() === 0);
  ok('élève : accord « En attente », donné par le tuteur dans son espace', /En attente\. Votre tuteur donne son accord lui-même/.test(await fiche.getByTestId('accord-tuteur').innerText()));
  await p.addStyleTag({ content: '.sticky{position:static!important}' });
  await fiche.getByTestId('accord-tuteur').scrollIntoViewIfNeeded();
  await p.screenshot({ path: SORTIE + '/1-eleve-accord-en-attente.png' });

  // Tuteur du 1er stage (ty1) : pas de sujet à valider pour Manon
  await role('tuteur', 'ty1'); await p.goto(N + '/tuteur'); await p.waitForTimeout(1500);
  ok('tuteur du stage DCG 1 : pas de demande d\'accord pour Manon', !(await p.locator('main').innerText()).includes('Donner votre accord sur le sujet de Manon'));

  // Tuteur du dernier stage (ty3)
  await role('tuteur', 'ty3'); await p.goto(N + '/tuteur'); await p.waitForTimeout(1500);
  ok('tuteur : tâche « Donner votre accord sur le sujet de Manon Girard »', (await p.locator('main').innerText()).includes('Donner votre accord sur le sujet de Manon Girard'));
  await p.getByRole('button', { name: 'Lire le sujet' }).first().click(); await p.waitForTimeout(600);
  const sujet = p.locator('#tache-sujet');
  const ts = await sujet.innerText();
  ok('carte « Sujet du rapport » : question, UE, périmètre, données', ts.includes('Comment fiabiliser et accélérer la clôture mensuelle') && /Périmètre/.test(ts) && /Données utilisées/.test(ts) && /UE mobilisée/.test(ts));
  const tv = await p.locator('#tache-visa').innerText();
  ok('visa de confidentialité : question, périmètre et données affichés (U8)', tv.includes('Comment fiabiliser') && /Périmètre/.test(tv) && /Données utilisées/.test(tv));
  await sujet.screenshot({ path: SORTIE + '/2-tuteur-sujet-a-lire.png' });
  await sujet.getByRole('button', { name: 'Je donne mon accord sur ce sujet' }).click(); await p.waitForTimeout(500);
  ok('accord enregistré : badge « Accord donné »', (await sujet.innerText()).includes('Accord donné'));
  const f1 = await lire();
  ok('accord horodaté, au nom du tuteur', f1.accordTuteur === true && /Thomas Royer/.test(f1.accordTuteurPar) && !!f1.accordTuteurLe);
  ok('tâche retirée de « À faire »', !(await p.locator('main').innerText()).includes('Donner votre accord sur le sujet de Manon Girard'));
  await sujet.screenshot({ path: SORTIE + '/3-tuteur-accord-donne.png' });
  await p.locator('#tache-visa').screenshot({ path: SORTIE + '/4-visa-detaille.png' });

  // Élève : accord affiché ; s'il change la question, l'accord tombe
  await role('etudiant', 'e7'); await p.goto(N + '/etudiant'); await p.waitForTimeout(1500);
  await fiche.getByRole('button', { name: /Compléter la fiche|Remplir la fiche/ }).click(); await p.waitForTimeout(300);
  ok('élève : « Donné par Thomas Royer »', /Donné par Thomas Royer/.test(await fiche.getByTestId('accord-tuteur').innerText()));
  const champQ = await fiche.locator('input, textarea').evaluateAll((els) => els.findIndex((x) => /Comment fiabiliser/.test(x.value)));
  await fiche.locator('input, textarea').nth(champQ).fill('Dans quelle mesure la clôture mensuelle peut-elle passer à 5 jours ?');
  ok('élève : message « votre tuteur devra redonner son accord »', /devra redonner son accord/.test(await fiche.getByTestId('accord-tuteur').innerText()));
  await fiche.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(500);
  const f2 = await lire();
  ok('question modifiée : accord retiré', !f2.accordTuteur && !f2.accordTuteurPar);

  ok('aucune erreur JS', errs.filter((x) => !/favicon|404/.test(x)).length === 0);
  if (errs.length) console.log(errs.slice(0, 5));
  await browser.close();
  console.log(echecs ? `${echecs} échec(s)` : 'Tout est OK');
  process.exit(echecs ? 1 : 0);
})();
