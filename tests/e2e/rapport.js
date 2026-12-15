// Plan balisé du rapport et guidage de la rédaction (mode démonstration : next build sans NEXT_PUBLIC_MODE_CONNECTE, next start -p 3013)
// Lancer depuis tests/e2e : node rapport.js
const { chromium } = require('playwright');
let fails = 0;
const ok = (l, c) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
const SHOTS = process.env.SHOTS; // dossier facultatif pour les captures
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));

  // --- Côté étudiant (DCG 2) ---
  await p.goto('http://localhost:3013/etudiant/rapport'); await p.waitForTimeout(1200);
  const sel = p.locator('aside select').first();
  const dcg2 = await sel.locator('optgroup[label*="2"] option').first().getAttribute('value').catch(() => null);
  if (dcg2) { await sel.selectOption(dcg2); await p.waitForTimeout(500); }
  ok('page Mon rapport de stage', await p.getByRole('heading', { name: 'Mon rapport de stage' }).isVisible());
  ok('message DCG 2', await p.getByText('En DCG 2, vous rédigez les Parties 1 et 2').isVisible());
  ok('plan : 8 parties', (await p.locator('ol button[aria-current], ol li > button').filter({ hasText: /Partie|Liminaires|Introduction|Conclusion|Bibliographie|Annexes/ }).count()) >= 8);
  ok('Partie 1 ouverte par défaut', await p.getByRole('heading', { name: "Présentation de l'organisation et des missions" }).isVisible());
  ok('consigne + exemple visibles (1er bloc ouvert)', await p.getByText('Exemple', { exact: true }).first().isVisible());
  await p.getByRole('button', { name: 'Tout déplier' }).click();
  ok('à éviter visible après dépliage', (await p.getByText('À éviter', { exact: true }).count()) >= 2);
  // auto-vérification
  const cb = p.getByLabel('Chaque information chiffrée a une source');
  await cb.check(); await p.waitForTimeout(200);
  ok('case cochée', await cb.isChecked());
  // Audit U2 : si l'équipe a validé la partie, son statut remplace le sélecteur « Où j'en suis »
  if (await p.getByTestId('partie-validee').count()) ok('Partie 1 validée par l\'équipe : statut affiché à la place du sélecteur', await p.locator('select[id^=etat-]').count() === 0);
  else ok('état passé à En cours', (await p.locator('select[id^=etat-]').inputValue()) === 'en-cours');
  await p.locator('textarea[id^=notes-]').fill('Demander le CA 2026 au tuteur');
  await p.getByRole('heading', { name: 'Mon rapport de stage' }).click(); await p.waitForTimeout(300);
  // Partie 2
  await p.locator('ol li > button', { hasText: 'Partie 2' }).click(); await p.waitForTimeout(200);
  ok('Partie 2 affichée', await p.getByRole('heading', { name: "Analyse d'une situation de communication professionnelle" }).isVisible());
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/etudiant-partie2.png`, fullPage: true });
  // persistance
  await p.reload(); await p.waitForTimeout(1200);
  ok('case cochée persiste', await p.getByLabel('Chaque information chiffrée a une source').isChecked());
  ok('notes persistent', (await p.locator('textarea[id^=notes-]').inputValue()) === 'Demander le CA 2026 au tuteur');
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/etudiant-partie1.png`, fullPage: true });
  // téléchargement de la trame
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Trame balisée (.doc)' }).click()]);
  const contenu = require('fs').readFileSync(await dl.path(), 'utf8');
  ok('trame .doc contient les parties et consignes', dl.suggestedFilename() === 'trame-rapport-balisee.doc' && /Partie[ \u00a0]3/.test(contenu) && /Avant de déposer/.test(contenu));

  // --- Côté équipe ---
  await p.goto('http://localhost:3013/equipe/rapport'); await p.waitForTimeout(1200);
  ok('page équipe', await p.getByRole('heading', { name: /plan du rapport/i }).isVisible());
  await p.getByRole('tab', { name: 'Suivi de la rédaction' }).click(); await p.waitForTimeout(300);
  ok('suivi : 1/5 pour l\'étudiant', (await p.getByText('1/5').count()) >= 1);
  ok('bouton Notes', await p.getByRole('button', { name: 'Notes' }).first().isVisible());
  await p.getByRole('button', { name: 'Notes' }).first().click();
  ok('notes lisibles par l\'équipe', await p.getByText('Demander le CA 2026 au tuteur').isVisible());
  await p.keyboard.press('Escape');
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/equipe-suivi.png`, fullPage: true });
  // modification du plan
  await p.getByRole('tab', { name: 'Modifier le plan' }).click();
  const ligneP1 = p.locator('li', { hasText: 'Partie 1' }).filter({ has: p.getByRole('button', { name: 'Modifier' }) }).first();
  await ligneP1.getByRole('button', { name: 'Modifier' }).click();
  await p.getByLabel('Titre de la partie').first().fill("L'organisation d'accueil et mes missions");
  const verifs = p.locator('textarea').filter({ hasText: 'Chaque information chiffrée a une source' });
  await verifs.fill('Chaque chiffre a une source citée\nLes missions sont reliées aux UE\nLa partie tient en 6 pages');
  await verifs.blur();
  await p.getByRole('button', { name: 'Ajouter une sous-partie' }).first().click();
  await p.getByLabel('Titre de la sous-partie').last().fill('1.5 Bilan personnel du stage');
  await p.getByLabel('Consigne').last().fill('Ce que le stage vous a apporté, en 10 lignes.');
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/equipe-editeur.png`, fullPage: false });
  await p.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(400);
  ok('enregistré', await p.getByText("Plan de l'établissement enregistré").isVisible());

  // l'étudiant voit la nouvelle version, sa case cochée est conservée (même identifiant)
  await p.goto('http://localhost:3013/etudiant/rapport'); await p.waitForTimeout(1200);
  ok('nouveau titre visible', await p.getByRole('heading', { name: "L'organisation d'accueil et mes missions" }).isVisible());
  ok('nouvelle sous-partie', await p.getByText('1.5 Bilan personnel du stage').isVisible());
  ok('case conservée après renommage', await p.getByLabel('Chaque chiffre a une source citée').isChecked());
  ok('3 points de vérification', (await p.getByText(/1 \/ 3 points vérifiés/).count()) === 1);

  // rétablir le plan par défaut
  await p.goto('http://localhost:3013/equipe/rapport'); await p.waitForTimeout(1000);
  await p.getByRole('tab', { name: 'Modifier le plan' }).click();
  await p.getByRole('button', { name: 'Revenir au plan par défaut' }).click();
  await p.getByRole('button', { name: 'Rétablir' }).click(); await p.waitForTimeout(300);
  ok('plan par défaut', await p.getByText('Plan par défaut SupStage').isVisible());
  await p.getByRole('tab', { name: 'Aperçu étudiant' }).click();
  ok('aperçu : titre d\'origine', (await p.getByText("Présentation de l'organisation et des missions").count()) >= 1);

  // mobile
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto('http://localhost:3013/etudiant/rapport'); await p.waitForTimeout(1000);
  const largeur = await p.evaluate(() => document.documentElement.scrollWidth);
  ok('pas de défilement horizontal sur mobile', largeur <= 392);
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/etudiant-mobile.png`, fullPage: false });

  console.log('ERRS', errs);
  await b.close();
  process.exit(fails || errs.length ? 1 : 0);
})();
