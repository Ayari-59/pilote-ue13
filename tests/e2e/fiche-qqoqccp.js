// Fiche d'observation DCG 1 en QQOQCCP (7 questions « Décrire » + 2 rubriques « Analyser »),
// sur le site statique de démonstration (node preview/build.mjs, servi sur http://localhost:8080).
const { chromium } = require('playwright');
const { chargerTs } = require('./reel');
const B = process.env.DEMO || 'http://localhost:8080/';
const SORTIE = process.env.CAPTURES || '/var/tmp/e2e';
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
const TEXTE = 'Texte de test suffisamment long pour compter.';
const CLES = ['qui', 'quoi', 'ou', 'quand', 'comment', 'combien', 'pourquoi', 'leviersFreins', 'bilanReflexif'];

(async () => {
  // 1. Règles pures
  const R = chargerTs('src/lib/rules.ts');
  ok('9 rubriques : 7 QQOQCCP + 2 analyse', R.RUBRIQUES_FICHE.length === 9 && R.RUBRIQUES_FICHE.filter((r) => r.bloc === 'decrire').map((r) => r.lettre).join('') === 'QQOQCCP');
  ok('contenuFiche : champ absent = vide', R.contenuFiche({ statut: 'Non déposé', leviersFreins: 'x', bilanReflexif: '' }).qui === '');
  const ancienne = { statut: 'Validé', cadreActeurs: 'a'.repeat(30), canalSupport: 'b'.repeat(30), natureSituation: 'c'.repeat(30), leviersFreins: 'd'.repeat(30), bilanReflexif: 'e'.repeat(30) };
  const av = R.avancementFiche(ancienne, 20);
  ok('ancienne fiche : comptée 5 / 5', av.ancienFormat && av.remplies === 5 && av.total === 5);
  ok('nouvelle fiche : comptée sur 9', R.avancementFiche({ qui: TEXTE, leviersFreins: '', bilanReflexif: '' }, 20).total === 9);
  R.synchroniserRegles({ listes: { rubriques: { valeurs: [{ key: 'combien', titre: 'Combien ? (chiffres)', aide: '' }, { key: 'cadreActeurs', titre: 'ancien', aide: '' }] } } });
  ok('Réglages : titre adapté, clé ancienne ignorée, lettre conservée', R.RUBRIQUES_FICHE.find((r) => r.key === 'combien').titre === 'Combien ? (chiffres)' && R.RUBRIQUES_FICHE.find((r) => r.key === 'combien').lettre === 'C' && R.RUBRIQUES_FICHE.length === 9);

  // 2. Interface : l'étudiant DCG 1 remplit et dépose
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const etat = () => p.evaluate(() => JSON.parse(localStorage.getItem('ue13-suivi-dcg-v5')));
  const ecrire = (f) => p.evaluate((f) => { localStorage.setItem('ue13-suivi-dcg-v5', JSON.stringify(f)); }, f);
  await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await p.goto(B + '#etudiant'); await p.waitForTimeout(1200);
  const fiche = p.locator('#fiche');
  await fiche.getByRole('button', { name: /Remplir la fiche|Reprendre la fiche/ }).click(); await p.waitForTimeout(300);
  const t = await fiche.innerText();
  ok('blocs A « Décrire : QQOQCCP » et B « Analyser » affichés', /Décrire la situation : QQOQCCP/i.test(t) && /Analyser/i.test(t));
  ok('9 zones de saisie', (await fiche.locator('textarea').count()) === 9);
  for (const q of ['Qui ?', 'Quoi ?', 'Où ?', 'Quand ?', 'Comment ?', 'Combien ?', 'Pourquoi ?']) ok(`question « ${q} »`, t.includes(q));
  const deposer = fiche.getByRole('button', { name: 'Déposer la fiche' });
  await fiche.screenshot({ path: SORTIE + '/1-etudiant-fiche-vide.png' });
  for (let i = 0; i < 8; i++) await fiche.locator('textarea').nth(i).fill(TEXTE);
  ok('dépôt bloqué à 8 / 9', await deposer.isDisabled() && (await fiche.innerText()).includes('8 / 9'));
  await fiche.locator('textarea').nth(8).fill(TEXTE);
  ok('champ « Intitulé de la situation observée » présent', (await fiche.getByLabel('Intitulé de la situation observée').count()) === 1);
  ok('dépôt bloqué sans intitulé', await deposer.isDisabled());
  await fiche.getByLabel('Intitulé de la situation observée').fill('Réclamation d\'un client au téléphone');
  await fiche.getByRole('button', { name: 'Enregistrer le brouillon' }).click(); await p.waitForTimeout(200);
  await fiche.screenshot({ path: SORTIE + '/2-etudiant-fiche-remplie.png' });
  await deposer.click(); await p.waitForTimeout(400);
  let s = await etat();
  const lea = s.etudiants.find((e) => e.ficheObservation.statut === 'Déposé' && e.ficheObservation.qui === TEXTE);
  ok('fiche déposée avec les 9 champs et l\'intitulé', !!lea && CLES.every((k) => lea.ficheObservation[k] === TEXTE) && lea.ficheObservation.intitule === 'Réclamation d\'un client au téléphone');

  // 3. Ancienne fiche (5 rubriques) renvoyée « À revoir » : textes rappelés pour la reprise
  s.etudiants.find((e) => e.id === lea.id).ficheObservation = { ...ancienne, statut: 'À revoir', commentaire: 'Précisez le contexte.' };
  await ecrire(s); await p.goto(B + '#etudiant'); await p.reload(); await p.waitForTimeout(1200);
  const t2 = await p.locator('#fiche').innerText();
  ok('ancienne fiche : encadré « Votre fiche a changé de forme » avec les anciens textes', t2.includes('Votre fiche a changé de forme') && t2.includes('Cadre & acteurs') && t2.includes('a'.repeat(30)));
  ok('ancienne fiche : analyse reprise dans le bloc B', (await p.locator('#fiche textarea').nth(7).inputValue()) === 'd'.repeat(30));
  await p.locator('#fiche').screenshot({ path: SORTIE + '/3-etudiant-ancienne-fiche.png' });

  // 4. Équipe : compteur et consultation (nouvelle fiche + ancienne fiche validée)
  s = await etat();
  s.etudiants.find((e) => e.id === lea.id).ficheObservation = { ...ancienne };
  await ecrire(s);
  await p.goto(B + '#equipe-dcg1'); await p.reload(); await p.waitForTimeout(1200);
  await p.getByRole('tab', { name: /Fiches d'observation/ }).or(p.getByRole('button', { name: /Fiches d'observation/ })).first().click(); await p.waitForTimeout(400);
  const tab = await p.locator('main table').innerText();
  ok('équipe : compteur « / 9 » pour une fiche QQOQCCP', tab.includes('9 / 9'));
  ok('équipe : ancienne fiche comptée « 5 / 5 »', tab.includes('5 / 5'));
  await p.screenshot({ path: SORTIE + '/4-equipe-liste.png', fullPage: true });
  const ligne = p.locator('main tbody tr').filter({ hasText: '9 / 9' }).first();
  await ligne.getByRole('button', { name: 'Consulter' }).click(); await p.waitForTimeout(400);
  const modal = await p.getByRole('dialog').innerText();
  ok('équipe : intitulé affiché en tête', /Intitulé de la situation/i.test(modal) && modal.includes('Répartition des dossiers de clôture'));
  ok('équipe : la fiche s\'affiche en QQOQCCP', /Décrire la situation : QQOQCCP/i.test(modal) && modal.includes('Combien ?') && modal.includes('Bilan réflexif'));
  await p.getByRole('dialog').screenshot({ path: SORTIE + '/5-equipe-consultation.png' });
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  const ligneAnc = p.locator('main tbody tr').filter({ hasText: '5 / 5' }).first();
  await ligneAnc.getByRole('button', { name: 'Consulter' }).click(); await p.waitForTimeout(400);
  const modal2 = await p.getByRole('dialog').innerText();
  ok('équipe : ancienne fiche lisible (Cadre & acteurs, Canal & support)', modal2.includes('Cadre & acteurs') && modal2.includes('Canal & support') && modal2.includes('a'.repeat(30)));
  await p.keyboard.press('Escape');

  // 5. Mobile
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const pm = await m.newPage(); await pm.goto(B); await pm.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await pm.goto(B + '#etudiant'); await pm.waitForTimeout(1200);
  await pm.locator('#fiche').getByRole('button', { name: /Remplir la fiche|Reprendre la fiche/ }).click(); await pm.waitForTimeout(300);
  ok('mobile : pas de débordement horizontal', await pm.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await pm.locator('#fiche').screenshot({ path: SORTIE + '/6-etudiant-mobile.png' });

  ok("pas d'erreur console", errs.length === 0); if (errs.length) console.log(errs);
  await browser.close();
  console.log(echecs ? `${echecs} échec(s)` : 'Tous les contrôles passent');
  process.exit(echecs ? 1 : 0);
})();
