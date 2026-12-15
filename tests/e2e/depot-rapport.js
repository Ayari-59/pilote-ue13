// Dépôt du rapport de stage : étudiant (Word/PDF, échéances) → enseignant (Rapports reçus, retour) → jury (soutenances blanches)
// Mode démonstration : next build sans NEXT_PUBLIC_MODE_CONNECTE, puis next start -p 3013. Lancer depuis tests/e2e : node depot-rapport.js
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (l, c) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
const SHOTS = process.env.SHOTS;
const URL = 'http://localhost:3013';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));

  // --- Étudiant DCG 3 ---
  await p.goto(`${URL}/etudiant/rapport`); await p.waitForTimeout(1200);
  const sel = p.locator('aside select').first();
  const dcg3 = await sel.locator('optgroup[label*="3"] option').first().getAttribute('value');
  const nomEtu = (await sel.locator(`option[value="${dcg3}"]`).textContent()).trim();
  await sel.selectOption(dcg3); await p.waitForTimeout(600);
  const carte = p.locator('#depot-rapport');
  ok('bloc « Déposer mon rapport » dans Mon rapport de stage', await carte.getByRole('heading', { name: 'Déposer mon rapport' }).isVisible());
  // audit 07/12 : le bloc passe au-dessus du plan seulement quand une version est attendue dans les 30 jours
  const yDepot = (await carte.boundingBox()).y, yPlan = (await p.getByText('Ce que vous faites cette année').boundingBox()).y;
  const mDate = (await carte.innerText()).match(/(\d{2})\/(\d{2})\/(\d{4})|au plus tard le (\d{1,2}) (\S+) (\d{4})/);
  const moisFr = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'];
  const dateLimite = mDate ? (mDate[1] ? new Date(`${mDate[3]}-${mDate[2]}-${mDate[1]}T12:00:00`) : new Date(Number(mDate[6]), moisFr.findIndex((x) => mDate[5].startsWith(x)), Number(mDate[4]), 12)) : null;
  const due = dateLimite && !/déposée le/.test(await carte.innerText()) && (dateLimite - new Date()) / 86400000 <= 30;
  ok(`bloc placé ${due ? 'en haut (version attendue sous 30 jours)' : 'après le plan (rien de dû dans les 30 jours)'}`, due ? yDepot < yPlan : yDepot > yPlan);
  ok('date limite de la version affichée (ou version déjà déposée, avec sa date limite)', await carte.getByText(/à déposer au plus tard le|date limite :/).first().isVisible());
  await carte.locator('select').first().selectOption('V1');
  ok('accepte PDF et Word pour V1/V2', (await carte.locator('input[type=file]').getAttribute('accept')).includes('.docx'));
  await carte.locator('input[type=file]').setInputFiles(path.join(__dirname, 'fixtures/rapport-fictif.docx'));
  await p.waitForTimeout(500);
  ok('pages lues dans le fichier Word (34)', await carte.getByText('34 pages').isVisible());
  await carte.getByRole('button', { name: 'Déposer la version V1' }).click(); await p.waitForTimeout(500);
  ok('V1 listée avec le fichier Word', await carte.locator('table').getByText('rapport-fictif.docx').isVisible());
  ok('badge de délai affiché', (await carte.locator('table').getByText(/À temps|En retard/).count()) >= 1);
  // définitive : PDF obligatoire
  await carte.locator('select').first().selectOption('Définitive');
  ok('définitive : sélecteur limité au PDF', (await carte.locator('input[type=file]').getAttribute('accept')) === '.pdf');
  await carte.locator('input[type=file]').setInputFiles(path.join(__dirname, 'fixtures/rapport-fictif.docx'));
  await p.waitForTimeout(400);
  ok('définitive en Word refusée', await carte.getByText('La version définitive se dépose en PDF').isVisible());
  ok('bouton définitive bloqué', await carte.getByRole('button', { name: 'Déposer la version Définitive' }).isDisabled());
  if (SHOTS) { await p.waitForTimeout(5000); await carte.screenshot({ path: `${SHOTS}/1-etudiant-depot.png` }); }

  // Mon parcours : renvoi vers le dépôt
  await p.goto(`${URL}/etudiant`); await p.waitForTimeout(1000);
  ok('Mon parcours renvoie vers le dépôt', await p.getByRole('link', { name: /Déposer mon rapport/ }).isVisible());
  ok('ancien bloc retiré de Mon parcours', (await p.getByText('Dépôt versionné du rapport').count()) === 0);

  // --- Enseignant : Rapports reçus ---
  await p.goto(`${URL}/equipe/rapport`); await p.waitForTimeout(1200);
  ok('menu « Rapports et plan »', await p.getByRole('link', { name: 'Rapports et plan' }).first().isVisible());
  ok('onglet Rapports reçus ouvert par défaut', await p.getByRole('heading', { name: 'Rapports reçus', exact: true }).isVisible());
  const ligne = p.locator('tr', { hasText: nomEtu });
  ok('version V1 de l\'étudiant visible', await ligne.getByText('rapport-fictif.docx').isVisible());
  ok('date limite en en-tête de colonne', (await p.locator('thead').getByText(/limite/).count()) >= 1);
  await ligne.getByRole('button', { name: 'Donner un retour' }).first().click(); await p.waitForTimeout(300);
  await p.getByLabel("Commentaire pour l'étudiant").fill('Partie 3 : problématique à resserrer, p. 12-14.');
  ok('joindre un fichier annoté possible', await p.getByRole('button', { name: /Joindre le fichier annoté/ }).isVisible());
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/3-enseignant-retour.png` });
  await p.getByRole('button', { name: 'Envoyer le retour' }).click(); await p.waitForTimeout(400);
  ok('retour marqué envoyé', await ligne.getByText('Retour envoyé').isVisible());
  if (SHOTS) { await p.waitForTimeout(5000); await p.screenshot({ path: `${SHOTS}/2-enseignant-rapports-recus.png` }); }

  // --- L'étudiant voit le retour ---
  await p.goto(`${URL}/etudiant/rapport`); await p.waitForTimeout(1000);
  await p.locator('aside select').first().selectOption(dcg3); await p.waitForTimeout(500);
  ok('retour visible par l\'étudiant', await p.locator('#depot-rapport').getByText('problématique à resserrer').isVisible());
  if (SHOTS) await p.locator('#depot-rapport').screenshot({ path: `${SHOTS}/4-etudiant-retour.png` });

  // --- Envoi dans le Drive du tuteur pédagogique ---
  await p.goto(`${URL}/equipe/rapport`); await p.waitForTimeout(1200);
  ok('proposition de relier un Drive pour les rapports', await p.getByText('Recevoir aussi les rapports de vos tutorés dans votre Drive ?').isVisible());
  await p.getByRole('button', { name: 'Relier mon Google Drive' }).click(); await p.waitForTimeout(500);
  ok('Drive relié : rapports reçus dans Google Drive', await p.getByText('Rapports de vos tutorés dans votre Google Drive').isVisible());
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/7-enseignant-drive-relie.png` });
  await p.goto(`${URL}/etudiant/rapport`); await p.waitForTimeout(1000);
  await p.locator('aside select').first().selectOption(dcg3); await p.waitForTimeout(800);
  const c2 = p.locator('#depot-rapport');
  ok('étudiant : envoi annoncé dans le Google Drive du tuteur', await c2.getByText(/envoyé directement dans le/).isVisible());
  await c2.locator('select').first().selectOption('V2');
  await c2.locator('input[type=file]').setInputFiles(path.join(__dirname, 'fixtures/rapport-fictif.docx'));
  await p.waitForTimeout(400);
  await c2.getByRole('button', { name: 'Déposer la version V2' }).click(); await p.waitForTimeout(1200);
  ok('V2 déposée dans le Drive, nommée avec la version', await c2.locator('table').getByText('rapport-fictif — V2.docx').isVisible());
  if (SHOTS) { await p.waitForTimeout(4500); await c2.screenshot({ path: `${SHOTS}/8-etudiant-drive-tuteur.png` }); }

  // --- Jury : soutenances blanches ---
  await p.goto(`${URL}/equipe/soutenances`); await p.waitForTimeout(1200);
  ok('bouton Rapport sur les créneaux', (await p.getByRole('button', { name: /^Rapport/ }).count()) >= 1);
  const ligneSout = p.locator('tr', { hasText: nomEtu });
  if (await ligneSout.count()) ok('une version du rapport proposée au jury', await ligneSout.getByRole('button', { name: /^Rapport V|^Rapport Déf/ }).first().isEnabled());
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/5-soutenances.png` });

  // --- Téléphone ---
  const m = p; await m.setViewportSize({ width: 390, height: 844 });
  await m.goto(`${URL}/etudiant/rapport`); await m.waitForTimeout(1200);
  ok('bloc de dépôt visible sur téléphone', await m.locator('#depot-rapport').isVisible());
  const largeur = await m.evaluate(() => document.documentElement.scrollWidth);
  ok('pas de débordement horizontal sur téléphone', largeur <= 392);
  if (SHOTS) await m.screenshot({ path: `${SHOTS}/6-etudiant-mobile.png` });
  await m.setViewportSize({ width: 1400, height: 1000 });

  ok('aucune erreur JavaScript', errs.length === 0); if (errs.length) console.log(errs);
  await b.close();
  console.log(fails ? `${fails} échec(s)` : 'Tous les contrôles passent'); process.exit(fails ? 1 : 0);
})();
