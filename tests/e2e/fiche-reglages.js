// Titres et aides des fiches « Mon organisation et mes missions » et « Thème et problématique » réglables
// par l'établissement (Réglages › Listes de référence), sur le site statique de démonstration
// (node preview/build.mjs, servi sur http://localhost:8080).
const { chromium } = require('playwright');
const { chargerTs } = require('./reel');
const B = process.env.DEMO || 'http://localhost:8080/';
const SORTIE = process.env.CAPTURES || '/var/tmp/e2e';
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
const CLE = 'ue13-suivi-dcg-v5';

(async () => {
  // 1. Règles pures
  const R = chargerTs('src/lib/rules.ts');
  const O = chargerTs('src/lib/ficheOrganisation.ts');
  const P = chargerTs('src/lib/ficheProblematique.ts');
  const ref = R.listesValides();
  ok('références : 16 éléments (organisation), 11 (problématique)', ref.organisation.length === 16 && ref.problematique.length === 11);
  const l = R.listesValides({ organisation: { valeurs: [{ key: 's:identite', titre: '1.1 Notre cabinet', aide: '' }, { key: 'effectif', titre: '', aide: 'Au 1er juin' }, { key: 'inconnu', titre: 'X', aide: '' }] } });
  ok('titre vide : titre de référence gardé ; aide modifiée', l.organisation.find((x) => x.key === 'effectif').titre === 'Effectif' && l.organisation.find((x) => x.key === 'effectif').aide === 'Au 1er juin');
  ok('clé inconnue ignorée, structure fixe', l.organisation.length === 16 && !l.organisation.some((x) => x.key === 'inconnu'));
  const so = O.sectionsOrganisation(l.organisation);
  ok('sections : titre et aide (vide) appliqués, champs et blocs inchangés', so.sections[0].titre === '1.1 Notre cabinet' && so.sections[0].aide === '' && so.sections[0].bloc === 'p1-org' && so.sections[0].champs.length === 6);
  const sp = P.sectionsProblematique(R.listesValides({ problematique: { valeurs: [{ key: 'question', titre: 'Ma question de recherche', aide: 'Commencez par « Comment ».' }, { key: 's:C', titre: 'C. Mon plan', aide: '' }] } }).problematique);
  ok('problématique : champ et section du plan renommés', sp.sections[0].champs.find((c) => c.key === 'question').libelle === 'Ma question de recherche' && sp.plan.titre === 'C. Mon plan');
  ok('listes modifiées détectées', JSON.stringify(R.listesModifiees({ organisation: { valeurs: [{ key: 'effectif', titre: 'Effectif', aide: 'Au 1er juin' }] } })) === '["organisation"]');

  // 2. Interface
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('dialog', (d) => d.accept());
  const etat = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), CLE);
  const carte = (titre) => p.locator('section').filter({ has: p.getByRole('heading', { name: titre, exact: true }) });
  await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  const ouvrir = async () => { await p.goto(B + '#admin-reglages'); await p.reload(); await p.waitForTimeout(900); await p.getByRole('tab', { name: 'Listes de référence', exact: true }).click(); await p.waitForTimeout(300); };
  await ouvrir();
  const orga = carte('Fiche « Mon organisation et mes missions » (Partie 1)');
  ok('Réglages : carte « organisation », 16 éléments, référence', await orga.count() === 1 && await orga.getByRole('listitem').count() === 16 && (await orga.innerText()).includes('Référence'));
  ok('structure fixe : ni ajout ni suppression', await orga.getByRole('button', { name: 'Ajouter' }).count() === 0 && await orga.getByRole('button', { name: /^Supprimer/ }).count() === 0);
  await orga.getByLabel("Titre de l'élément 1 (fiche organisation)").fill('1.1 Notre organisation en chiffres');
  await orga.getByLabel("Aide de l'élément 4 (fiche organisation)").fill('Au 1er juin, d\'après le registre du personnel.');
  await orga.getByLabel("Titre de l'élément 2 (fiche organisation)").fill('');
  ok('titre vide : enregistrement bloqué', (await orga.innerText()).includes('Chaque élément doit avoir un titre') && await orga.getByRole('button', { name: 'Enregistrer' }).isDisabled());
  await orga.getByLabel("Titre de l'élément 2 (fiche organisation)").fill('Statut juridique');
  await orga.getByLabel("Titre de l'élément 1 (fiche organisation)").scrollIntoViewIfNeeded();
  await p.addStyleTag({ content: '.sticky{position:static!important}' }); await p.waitForTimeout(200);
  await orga.screenshot({ path: SORTIE + '/1-reglages-fiche-organisation.png', clip: undefined }).catch(() => {});
  await orga.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(300);
  let lo = (await etat()).parametres.listes.organisation;
  ok('organisation : liste de l\'établissement enregistrée', lo.valeurs.find((x) => x.key === 's:identite').titre === '1.1 Notre organisation en chiffres' && lo.valeurs.find((x) => x.key === 'formeJuridique').titre === 'Statut juridique' && !!lo.majPar);
  ok('badge « Propre à l\'établissement »', (await orga.innerText()).includes("Propre à l'établissement"));

  const pb = carte('Fiche « Thème et problématique » (Partie 3)');
  ok('Réglages : carte « problématique », 11 éléments', await pb.count() === 1 && await pb.getByRole('listitem').count() === 11);
  await pb.getByLabel("Titre de l'élément 5 (fiche problématique)").fill('Ma question de recherche');
  await pb.getByLabel("Aide de l'élément 5 (fiche problématique)").fill('');
  await pb.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(300);
  ok('problématique : titre enregistré, aide vidée', (await etat()).parametres.listes.problematique.valeurs[4].titre === 'Ma question de recherche' && (await etat()).parametres.listes.problematique.valeurs[4].aide === '');

  // Espace étudiant : Léa (DCG 1) voit la fiche organisation renommée
  await p.goto(B + '#etudiant'); await p.waitForTimeout(1200);
  const fo = p.locator('#fiche-organisation');
  await fo.getByRole('button', { name: /fiche/ }).first().click(); await p.waitForTimeout(300);
  const t1 = await fo.innerText();
  ok('élève : section et champ renommés, aide modifiée', /1\.1 notre organisation en chiffres/i.test(t1) && t1.includes('Statut juridique') && t1.includes('registre du personnel') && !t1.includes('Forme juridique'));
  await p.addStyleTag({ content: '.sticky{position:static!important}' });
  await p.waitForTimeout(5000);
  await fo.locator('section').first().screenshot({ path: SORTIE + '/2-eleve-fiche-renommee.png' }).catch(() => {});
  // Manon (DCG 2) : fiche problématique renommée
  await p.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.session.etudiantId = 'e7'; localStorage.setItem(k, JSON.stringify(s)); }, CLE);
  await p.reload(); await p.waitForTimeout(1200);
  const fp = p.locator('#fiche-problematique');
  await fp.getByRole('button', { name: 'Compléter la fiche' }).click(); await p.waitForTimeout(300);
  const t2 = await fp.innerText();
  ok('élève : « Ma question de recherche », aide masquée, contrôle de la question conservé', t2.includes('Ma question de recherche') && !t2.includes('Une vraie question ouverte') && t2.includes("Se termine par un point d'interrogation"));
  const t3 = await p.locator('#fiche-organisation').innerText();
  ok('fiche déjà remplie conservée (Manon 13 / 25 : 1er stage complet, 2e à remplir)', t3.includes('13 / 25'));

  // Retour à la référence
  await ouvrir();
  await carte('Fiche « Mon organisation et mes missions » (Partie 1)').getByRole('button', { name: 'Revenir à la référence' }).click(); await p.waitForTimeout(300);
  ok('retour à la référence (organisation)', !(await etat()).parametres.listes?.organisation);

  // Mobile
  const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const pm = await mob.newPage(); await pm.goto(B); await pm.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await pm.goto(B + '#admin-reglages'); await pm.waitForTimeout(900); await pm.locator('main select').first().selectOption('listes'); await pm.waitForTimeout(300);
  ok('mobile : listes des fiches affichées', await pm.getByRole('heading', { name: 'Fiche « Thème et problématique » (Partie 3)' }).count() === 1);
  ok('mobile : pas de débordement horizontal', await pm.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));

  ok("pas d'erreur console", errs.length === 0); if (errs.length) console.log(errs);
  await browser.close();
  console.log(echecs ? `${echecs} échec(s)` : 'Tous les contrôles passent');
  process.exit(echecs ? 1 : 0);
})();
