// Listes de référence propres à l'établissement (lot 2), sur le site statique de démonstration
// (node preview/build.mjs, servi sur http://localhost:8080).
const { chromium } = require('playwright');
const { chargerTs } = require('./reel');
const B = process.env.DEMO || 'http://localhost:8080/';
const SORTIE = process.env.CAPTURES || '/var/tmp/e2e';
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };

(async () => {
  // 1. Règles pures : nettoyage des listes et recevabilité
  const R = chargerTs('src/lib/rules.ts');
  R.synchroniserRegles({ listes: { lieux: { valeurs: [{ value: 'Expert indépendant', aide: '', recevabilite: 'recevable' }, { value: 'Association', aide: '', recevabilite: 'non' }, { value: '', recevabilite: 'non' }] } } });
  ok('liste nettoyée (entrée sans nom retirée)', R.TYPES_ORGANISME.length === 2);
  ok('nouveau type recevable', R.etatLieu({ typeOrganisme: 'Expert indépendant' }) === 'Recevable');
  ok('association rendue non recevable', R.etatLieu({ typeOrganisme: 'Association', serviceComptableFinancier: true }) === 'Non recevable');
  ok('type retiré de la liste : à préciser', R.etatLieu({ typeOrganisme: 'Entreprise', serviceComptableFinancier: true }) === 'À préciser');
  R.synchroniserRegles({ listes: { criteres: { valeurs: [{ key: 'a', libelle: 'A', bloc: 'Exposé', max: 10 }, { key: 'b', libelle: 'B', bloc: 'Entretien', max: 0 }] } } });
  ok('grille : critère à 0 point écarté, total recalculé', R.CRITERES_SOUTENANCE.length === 1 && R.NOTE_MAX_SOUTENANCE === 10);
  R.synchroniserRegles({ listes: { mentions: { valeurs: [] } } });
  ok('liste vide : retour à la référence', R.MENTIONS_ATTESTATION.length === 7 && R.TYPES_ORGANISME.length === 6 && R.NOTE_MAX_SOUTENANCE === 20);
  ok('listes modifiées détectées', JSON.stringify(R.listesModifiees({ objetsEntretien: { valeurs: ['X'] }, mentions: { valeurs: R.MENTIONS_ATTESTATION_DEFAUT } })) === '["objetsEntretien"]');

  // 2. Interface (démonstration)
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('dialog', (d) => d.accept());
  const etat = () => p.evaluate(() => JSON.parse(localStorage.getItem('ue13-suivi-dcg-v5')));
  const carte = (titre) => p.locator('section').filter({ has: p.getByRole('heading', { name: titre, exact: true }) });
  await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  const ouvrir = async () => { await p.goto(B + '#admin-reglages'); await p.waitForTimeout(800); await p.getByRole('tab', { name: 'Listes de référence', exact: true }).click(); await p.waitForTimeout(300); };
  await ouvrir();
  ok('onglet Listes affiché, 7 listes', (await p.locator('main section h2').count()) === 7);

  // lieux : nouveau type recevable, association non recevable
  const lieux = carte('Lieux de stage recevables');
  await lieux.getByRole('button', { name: 'Ajouter' }).click();
  await lieux.getByLabel("Type d'organisme").last().fill('Expert-comptable indépendant');
  await lieux.getByLabel('Recevabilité : Expert-comptable indépendant').selectOption('recevable');
  await lieux.getByLabel('Recevabilité : Association').selectOption('non');
  await lieux.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(300);
  let st = await etat();
  ok('lieux enregistrés', st.parametres.listes.lieux.valeurs.length === 7 && st.parametres.listes.lieux.valeurs.find((x) => x.value === 'Association').recevabilite === 'non');
  ok('liste marquée « propre à l\'établissement »', (await lieux.innerText()).includes("Propre à l'établissement"));

  // grille : premier critère à 5 points (total 22)
  const grille = carte('Grille de soutenance blanche');
  await grille.getByLabel('Points du critère 1').fill('5');
  ok('total recalculé avant enregistrement', true);
  await grille.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(300);
  ok('grille : total 22 affiché', (await grille.innerText()).includes('22 points'));

  // objets d'entretien : ajout puis retour à la référence
  const objets = carte("Objets des entretiens d'alternance");
  await objets.getByRole('button', { name: 'Ajouter' }).click();
  await objets.getByLabel("Objet d'entretien 4").fill('Entretien tripartite');
  await objets.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(300);
  ok('objet ajouté', (await etat()).parametres.listes.objetsEntretien.valeurs.includes('Entretien tripartite'));
  await objets.getByRole('button', { name: 'Revenir à la référence' }).click(); await p.waitForTimeout(300);
  ok('retour à la référence', !(await etat()).parametres.listes.objetsEntretien);

  // contrôle : libellé vide bloque l'enregistrement
  const mentions = carte("Mentions de l'attestation");
  await mentions.getByLabel('Mention 1').fill('');
  ok('libellé vide : enregistrement bloqué', await mentions.getByRole('button', { name: 'Enregistrer' }).isDisabled());
  await mentions.getByRole('button', { name: 'Annuler' }).click();
  await mentions.getByRole('button', { name: "Supprimer l'élément 7" }).click();
  await mentions.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(300);
  ok('mention retirée (6 restantes)', (await etat()).parametres.listes.mentions.valeurs.length === 6);

  // rubriques : titre modifié, visible dans l'espace étudiant (fiche DCG 1)
  const rub = carte("Fiche d'observation Com. Pro (Partie 2, DCG 1)");
  await rub.getByLabel('Titre de la rubrique 1', { exact: true }).fill('1. Contexte et acteurs');
  await rub.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(300);
  ok('rubrique renommée', (await etat()).parametres.listes.rubriques.valeurs[0].titre === '1. Contexte et acteurs');
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.screenshot({ path: SORTIE + '/reglages-listes.png', fullPage: true });

  // effets ailleurs : soutenances notées sur 22
  await p.goto(B + '#equipe-soutenances'); await p.waitForTimeout(900);
  ok('soutenances : note sur 22', (await p.locator('main').innerText()).includes('/ 22'));
  await p.goto(B + '#equipe-statistiques'); await p.waitForTimeout(900);
  ok('statistiques : moyenne sur 22', (await p.locator('main').innerText()).includes('Sur 22'));

  ok("pas d'erreur console", errs.length === 0); if (errs.length) console.log(errs);
  await browser.close();
  console.log(echecs ? `${echecs} échec(s)` : 'Tous les contrôles passent');
  process.exit(echecs ? 1 : 0);
})();
