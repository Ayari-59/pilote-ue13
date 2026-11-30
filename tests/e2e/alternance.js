// Alternants : contrat à la place de la convention, entretiens de suivi, maître d'apprentissage, consignes du rapport
// (mode démonstration : next build sans NEXT_PUBLIC_MODE_CONNECTE, next start -p 3013)
// Lancer depuis tests/e2e : node alternance.js
const { chromium } = require('playwright');
let fails = 0;
const ok = (l, c) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
const SHOTS = process.env.SHOTS; // dossier facultatif pour les captures
const URL = 'http://localhost:3013';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const etat = () => p.evaluate(() => JSON.parse(localStorage.getItem('ue13-suivi-dcg-v5')));
  const session = (patch) => p.evaluate((pt) => { const s = JSON.parse(localStorage.getItem('ue13-suivi-dcg-v5')); Object.assign(s.session, pt); localStorage.setItem('ue13-suivi-dcg-v5', JSON.stringify(s)); }, patch);

  // --- Équipe : page Alternants ---
  await p.goto(URL + '/equipe/alternance'); await p.waitForTimeout(1200);
  ok('page Alternants', await p.getByRole('heading', { name: 'Alternants' }).isVisible());
  const rowN = p.locator('tr', { hasText: 'Nathan Blanc' });
  ok('alternant de démo listé (apprentissage, rythme)', await rowN.isVisible() && /Apprentissage/.test(await rowN.innerText()) && /2 jours à l'école/.test(await rowN.innerText()));
  ok('contrat déjà validé', await rowN.getByText('Contrat signé').isVisible());
  ok('1 entretien compté', /1 entretien/.test(await rowN.innerText()));
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/equipe-alternants.png` });

  // ajout d'un point d'étape
  await rowN.getByRole('button', { name: 'Suivi' }).click(); await p.waitForTimeout(300);
  ok('fiche : maître d\'apprentissage', await p.getByText("Maître d'apprentissage", { exact: true }).first().isVisible());
  ok('entretien de démarrage affiché', await p.getByText('Entretien de démarrage').first().isVisible());
  await p.getByRole('button', { name: 'Nouvel entretien' }).click();
  ok('objet proposé : point d\'étape', (await p.locator('[role=dialog] select').nth(0).inputValue()) === "Point d'étape");
  await p.getByPlaceholder("Tâches réalisées en entreprise").fill('Révision de deux bilans, première relance client par écrit.');
  await p.getByRole('button', { name: "Enregistrer l'entretien" }).click(); await p.waitForTimeout(300);
  ok('point d\'étape enregistré', (await p.getByText("Point d'étape").count()) >= 1 && await p.getByText('Révision de deux bilans').isVisible());
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/equipe-suivi-alternant.png` });
  await p.getByRole('button', { name: 'Fermer', exact: true }).last().click();
  ok('2 entretiens comptés', /2 entretien/.test(await rowN.innerText()));

  // nouveau contrat (contrat de professionnalisation) pour une élève de DCG 1
  await p.getByRole('button', { name: 'Enregistrer un contrat' }).click();
  await p.locator('[role=dialog] select').selectOption({ label: 'Chloé Lambert' });
  await p.getByRole('button', { name: 'Continuer' }).click(); await p.waitForTimeout(300);
  const dlg = p.locator('[role=dialog]').last();
  await dlg.locator('select').first().selectOption('Contrat de professionnalisation');
  ok('formulaire : rythme et CFA', await dlg.getByText("Rythme de l'alternance").isVisible() && await dlg.getByText('CFA ou organisme').isVisible());
  ok('libellé « Tuteur en entreprise »', await dlg.getByText('Tuteur en entreprise').isVisible());
  await dlg.locator('input').first().fill('Groupe Alimentaire Rhône SA');
  await dlg.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(400);
  const rowC = p.locator('tr', { hasText: 'Chloé Lambert' });
  ok('contrat créé, à valider', await rowC.getByText('Contrat à valider').isVisible());
  const st = (await etat()).stages.find((x) => x.etudiantId === 'e5' && x.contrat);
  ok('données : contrat + semaines en entreprise estimées', st && st.contrat.type === 'Contrat de professionnalisation' && st.semaines > 20 && st.convention === 'Non déposé');
  // validation du contrat (case + date)
  await rowC.getByRole('button', { name: 'Valider et suivre' }).click(); await p.waitForTimeout(300);
  await p.locator('[role=dialog]').last().getByText(/par l'alternant et l'employeur \(/).click();
  await p.getByRole('button', { name: 'Valider le contrat' }).click(); await p.waitForTimeout(300);
  ok('encart contrat signé', await p.getByText('Contrat de professionnalisation signé').isVisible());
  await p.getByText(/Historique/).click();
  ok('historique : contrat validé', /Contrat validé/.test(await p.locator('details').last().innerText()));
  await p.getByRole('button', { name: 'Fermer', exact: true }).last().click();
  ok('badge Contrat signé dans la liste', await rowC.getByText('Contrat signé').isVisible());

  // --- Vue d'ensemble : alerte entretien de démarrage pour un contrat commencé sans entretien ---
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('ue13-suivi-dcg-v5')); const c = s.stages.find((x) => x.etudiantId === 'e5' && x.contrat); c.dateDebut = '2026-01-05'; localStorage.setItem('ue13-suivi-dcg-v5', JSON.stringify(s)); });
  await p.goto(URL + '/equipe'); await p.waitForTimeout(1200);
  ok('alerte entretien en retard', (await p.getByText(/Chloé Lambert : entretien de suivi d'alternance en retard/).count()) > 0);

  // --- Conventions : contrats listés avec le bon libellé, sans « Créer la convention » ---
  await p.goto(URL + '/equipe/conventions'); await p.waitForTimeout(1200);
  const rowConv = p.locator('tr', { hasText: 'Nathan Blanc' }).filter({ hasText: 'Alternance' });
  ok('conventions : contrat d\'apprentissage listé', await rowConv.getByText('Apprentissage').first().isVisible());
  ok('conventions : pas de « Créer la convention » pour un contrat', (await rowConv.getByRole('button', { name: 'Créer la convention' }).count()) === 0);
  ok('conventions : stage classique inchangé', (await p.getByRole('button', { name: 'Créer la convention' }).count()) >= 1);

  // --- Visites : les contrats sont suivis par entretiens, pas par visite ---
  await p.goto(URL + '/equipe/visites'); await p.waitForTimeout(1200);
  ok('visites : contrat d\'apprentissage absent', (await p.locator('tr', { hasText: 'Nathan Blanc' }).count()) === 0);

  // --- Fiche élève : badge « Apprenti » ---
  await p.goto(URL + '/equipe/dcg23'); await p.waitForTimeout(1200);
  ok('badge Apprenti sur la liste DCG 2 & 3', await p.locator('tr', { hasText: 'Nathan Blanc' }).first().getByText('Apprenti').isVisible());

  // --- Élève alternant ---
  await session({ role: 'etudiant', etudiantId: 'e12' });
  await p.goto(URL + '/etudiant'); await p.waitForTimeout(1200);
  ok('élève : statut alternant dans l\'en-tête', await p.getByText(/Alternant \(apprentissage\)/).isVisible());
  ok('élève : carte Mon contrat d\'alternance', await p.getByText("Mon contrat d'alternance").isVisible());
  ok('élève : entretiens visibles', await p.getByText('Révision de deux bilans').isVisible());
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/etudiant-alternant.png`, fullPage: true });
  await p.goto(URL + '/etudiant/rapport'); await p.waitForTimeout(1200);
  ok('rapport : message alternance', await p.getByText(/Vous êtes en alternance/).isVisible());
  ok('rapport : consignes alternants dans la partie', await p.getByText('Si vous êtes en alternance').isVisible() && await p.getByText(/toute la durée du contrat : regroupez-les par période/).isVisible());
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/rapport-alternant.png` });

  // --- Élève en stage classique : rien ne change ---
  await session({ etudiantId: 'e7' });
  await p.goto(URL + '/etudiant/rapport'); await p.waitForTimeout(1200);
  ok('stage classique : pas de consignes alternants', (await p.getByText('Si vous êtes en alternance').count()) === 0);
  await p.goto(URL + '/etudiant'); await p.waitForTimeout(1200);
  ok('stage classique : conventions de stage inchangées', await p.getByText('Mes conventions de stage').isVisible() && (await p.getByText("Mon contrat d'alternance").count()) === 0);

  // --- Maître d'apprentissage ---
  await session({ role: 'tuteur', tuteurId: 'ty1' });
  await p.goto(URL + '/tuteur'); await p.waitForTimeout(1200);
  await p.getByRole('button', { name: /Nathan Blanc Apprentissage/ }).click(); await p.waitForTimeout(300);
  ok('tuteur : fiche de l\'alternant', await p.getByText("Fiche de l'alternant").isVisible());
  ok('tuteur : contrat et entretiens', await p.getByText("Contrat d'alternance et entretiens de suivi").isVisible() && await p.getByText('Entretien de démarrage').first().isVisible());
  ok('tuteur : attestation de fin de contrat', await p.getByText('Attestation employeur de fin de contrat').isVisible());
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/tuteur-alternant.png`, fullPage: true });

  // --- Équipe : éditeur du plan (consignes alternants modifiables) ---
  await session({ role: 'equipe' });
  await p.goto(URL + '/equipe/rapport'); await p.waitForTimeout(1200);
  await p.getByText('Aperçu étudiant', { exact: true }).click(); await p.waitForTimeout(300);
  await p.locator('ol button').filter({ hasText: 'Partie 1' }).first().click(); await p.waitForTimeout(300);
  ok('plan du rapport : aperçu avec consignes alternants', (await p.getByText('Si vous êtes en alternance').count()) >= 1);
  await p.getByText('Modifier le plan', { exact: true }).click(); await p.waitForTimeout(300);
  await p.locator('ol button, button').filter({ hasText: 'Partie 1' }).first().click(); await p.waitForTimeout(300);
  ok('plan du rapport : champ consignes alternants', (await p.getByText('Consignes pour les alternants').count()) >= 1);

  ok('aucune erreur JavaScript', errs.length === 0); if (errs.length) console.log(errs);
  await b.close();
  console.log(fails ? `${fails} échec(s)` : 'Tous les contrôles sont passés');
  process.exit(fails ? 1 : 0);
})();
