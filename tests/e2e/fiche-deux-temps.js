// Partie 1 en deux temps : la fiche « Mon organisation et mes missions » décrit l'organisation du 1er stage puis celle
// du 2e stage, ou la même organisation (seul le 1.3 est repris). Calendrier des guides DCG 2 / DCG 3 mis à jour.
// Sur l'application Next en démonstration (next build sans NEXT_PUBLIC_MODE_CONNECTE, next start -p 3013).
// Lancer depuis tests/e2e : node fiche-deux-temps.js
const { chromium } = require('playwright');
const fs = require('fs');
const { chargerTs } = require('./reel');
const N = process.env.APPLI || 'http://localhost:3013';
const SORTIE = process.env.CAPTURES || '/var/tmp/e2e';
const CLE = 'ue13-suivi-dcg-v5';
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };

(async () => {
  // 1. Règles pures
  const F = chargerTs('src/lib/ficheOrganisation.ts');
  const plein = Object.fromEntries(F.CHAMPS_ORGANISATION.map((c) => [c.key, 'x']));
  ok('DCG 1 : une seule organisation, allégée (7 éléments, audit P7)', F.avancementFicheOrganisation({ missions: [] }, false).total === 7);
  ok('DCG 2, autre organisation : 12 + 12 + missions = 25', F.avancementFicheOrganisation({ missions: [] }, true).total === 25);
  ok('DCG 2, même organisation : seul le 1.3 est repris (12 + 4 + 1 = 17)', F.avancementFicheOrganisation({ missions: [], memeOrganisation: true }, true).total === 17);
  ok('1er stage complet, 2e vide : 12 / 25', F.avancementFicheOrganisation({ ...plein, missions: [] }, true).remplis === 12);
  ok('fiche avec seulement le 2e stage rempli : pas vide', !F.avancementFicheOrganisation({ missions: [], organisation2: { secteur: 'Industrie' } }).vide);
  ok('même organisation détectée malgré accents et casse', F.organisationsDesStages([{ niveau: 'DCG1', entreprise: 'Mairie de Villeurbanne – Service RH' }, { niveau: 'DCG2', entreprise: 'mairie de villeurbanne - service rh' }]).identiques);
  ok('organisations différentes : non identiques', !F.organisationsDesStages([{ niveau: 'DCG1', entreprise: 'Cabinet Durand' }, { niveau: 'DCG2', entreprise: 'Industries Mécaniques' }]).identiques);

  // Migration des guides enregistrés (textes restés identiques à la version livrée)
  const M = chargerTs('src/lib/migrations.ts');
  const G = chargerTs('src/lib/guides.ts');
  const ancien = JSON.parse(JSON.stringify(G.GUIDES_INITIAUX));
  const d2 = ancien.find((g) => g.id === 'DCG2'); const d3 = ancien.find((g) => g.id === 'DCG3');
  d2.dates.find((d) => d.id === 'd2-3').libelle = M.PARTIE1_AVANT.d23;
  const a = d2.sections.find((s) => s.id === 'g2-a'); a.contenu = [M.PARTIE1_AVANT.g2a[0], a.contenu[1], M.PARTIE1_AVANT.g2a[1]];
  d3.dates = JSON.parse(JSON.stringify(M.PARTIE1_AVANT.datesDCG3));
  const mig = M.migrerGuidesFiche(ancien);
  const n2 = mig.guides.find((g) => g.id === 'DCG2'); const n3 = mig.guides.find((g) => g.id === 'DCG3');
  ok('migration : guide DCG 2 mis à jour (1er temps)', n2.dates.find((d) => d.id === 'd2-3').libelle.includes('1er temps') && n2.sections.find((s) => s.id === 'g2-a').contenu.some((t) => t.startsWith('En deux temps')));
  ok('migration : échéances « Partie 1, 2e temps » et « plan P3 validé » ajoutées au guide DCG 3', n3.dates[0].id === 'd3-0' && n3.dates[1].id === 'd3-p' && mig.modifies.includes('DCG2') && mig.modifies.includes('DCG3'));
  const perso = JSON.parse(JSON.stringify(ancien)); perso.find((g) => g.id === 'DCG2').dates.find((d) => d.id === 'd2-3').libelle = 'Partie 1 (date du lycée)';
  perso.find((g) => g.id === 'DCG3').dates[0].date = '2026-12-11';
  const mp = M.migrerGuidesFiche(perso);
  ok('migration : libellé et calendrier modifiés par l\'équipe non touchés', mp.guides.find((g) => g.id === 'DCG2').dates.find((d) => d.id === 'd2-3').libelle === 'Partie 1 (date du lycée)' && !mp.guides.find((g) => g.id === 'DCG3').dates.some((d) => d.id === 'd3-0'));
  ok('migration : sans effet sur les guides déjà à jour', M.migrerGuidesFiche(G.GUIDES_INITIAUX).modifies.length === 0);

  // 2. Interface
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('dialog', (d) => d.accept());
  const etat = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), CLE);
  const session = (id) => p.evaluate(([k, id]) => { const s = JSON.parse(localStorage.getItem(k)); s.session.role = 'etudiant'; s.session.etudiantId = id; localStorage.setItem(k, JSON.stringify(s)); }, [CLE, id]);
  const sansCollant = () => p.addStyleTag({ content: '.sticky{position:static!important}' });
  await p.goto(N + '/etudiant'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await p.reload(); await p.waitForTimeout(1500);

  // DCG 1 : une seule organisation
  await session('e1'); await p.reload(); await p.waitForTimeout(1500);
  let carte = p.locator('#fiche-organisation');
  await carte.getByRole('button', { name: 'Remplir la fiche' }).click(); await p.waitForTimeout(300);
  ok('DCG 1 (Léa) : pas de choix 1er / 2e stage, compteur sur 7', await carte.getByRole('button', { name: /2e stage/ }).count() === 0 && (await carte.innerText()).includes('0 / 7'));

  // DCG 2, deux organisations différentes (Manon)
  await session('e7'); await p.reload(); await p.waitForTimeout(1500);
  carte = p.locator('#fiche-organisation');
  ok('Manon (DCG 2) : carte repliée, résumé par stage', /1er stage : 12 \/ 12 informations · 2e stage : 0 \/ 12/.test(await carte.innerText()));
  await carte.getByRole('button', { name: 'Compléter la fiche' }).click(); await p.waitForTimeout(300);
  const b2 = carte.getByRole('button', { name: /2e stage \(DCG 2\)/ });
  ok('deux boutons : Cabinet Durand (1er) et Industries Mécaniques (2e)', (await carte.getByRole('button', { name: /1er stage \(DCG 1\)/ }).innerText()).includes('Cabinet Durand') && (await b2.innerText()).includes('Industries Mécaniques du Centre'));
  ok('1er stage affiché par défaut, données conservées', await carte.getByRole('button', { name: /1er stage/ }).getAttribute('aria-pressed') === 'true' && await carte.getByRole('textbox', { name: /^Forme juridique/ }).inputValue() === "SARL d'expertise comptable");
  await sansCollant(); await carte.screenshot({ path: SORTIE + '/1-manon-1er-stage.png' });
  await b2.click(); await p.waitForTimeout(300);
  ok('2e stage : case « même organisation » décochée, 1.1 à 1.3 vides', !(await carte.getByRole('checkbox').isChecked()) && await carte.getByRole('textbox', { name: /^Forme juridique/ }).inputValue() === '' && await carte.getByRole('textbox', { name: /^Organigramme/ }).count() === 1);
  await carte.getByRole('textbox', { name: /^Forme juridique/ }).fill('SAS, filiale d\'un groupe industriel');
  await carte.getByRole('textbox', { name: /^Secteur/ }).fill('Usinage de pièces mécaniques');
  await carte.getByRole('textbox', { name: /^Rôle du service/ }).fill('Direction administrative et financière du site');
  ok('compteur du 2e stage mis à jour (3 / 12)', (await b2.innerText()).includes('3 / 12'));
  await carte.screenshot({ path: SORTIE + '/2-manon-2e-stage.png' });
  await carte.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(400);
  let f = (await etat()).etudiants.find((e) => e.id === 'e7').ficheOrganisation;
  ok('enregistré : 2e organisation à part, 1re intacte', f.organisation2.formeJuridique.startsWith('SAS') && f.formeJuridique === "SARL d'expertise comptable" && f.organisation2.service.includes('Direction'));
  await carte.getByRole('button', { name: /1er stage/ }).click(); await p.waitForTimeout(200);
  ok('retour au 1er stage : rien n\'a été écrasé', await carte.getByRole('textbox', { name: /^Forme juridique/ }).inputValue() === "SARL d'expertise comptable");

  // Rappel dans « Mon rapport de stage » (Partie 1)
  await p.goto(N + '/etudiant/rapport'); await p.waitForTimeout(1500);
  await p.getByRole('button', { name: /Partie 1/ }).first().click().catch(() => {}); await p.waitForTimeout(400);
  const rappel = p.locator('#rappel-organisation');
  const tr = await rappel.innerText().catch(() => '');
  ok('« Mon rapport » : rappel des deux organisations', /1er stage \(DCG 1\) · Cabinet Durand/.test(tr) && /2e stage \(DCG 2\) · Industries Mécaniques du Centre/.test(tr) && tr.includes("SAS, filiale d'un groupe industriel"));
  ok('consigne de la Partie 1 : chaque organisation d\'accueil', (await p.locator('main').innerText()).includes("chaque organisation d'accueil"));
  await sansCollant(); await rappel.screenshot({ path: SORTIE + '/3-rapport-rappel-deux-organisations.png' }).catch(() => {});

  // DCG 2, même organisation (Camille, Mairie de Villeurbanne aux deux stages)
  await p.goto(N + '/etudiant'); await session('e11'); await p.reload(); await p.waitForTimeout(1500);
  carte = p.locator('#fiche-organisation');
  await carte.getByRole('button', { name: /Remplir la fiche|Compléter la fiche/ }).click(); await p.waitForTimeout(300);
  await carte.getByRole('button', { name: /2e stage \(DCG 2\)/ }).click(); await p.waitForTimeout(300);
  ok('Camille : même organisation détectée et cochée d\'office', await carte.getByRole('checkbox').isChecked() && /c'est ce qu'indiquent vos stages/.test(await carte.innerText()));
  ok('même organisation : seul le 1.3 est demandé, compteur sur 17', await carte.getByRole('textbox', { name: /^Forme juridique/ }).count() === 0 && await carte.getByRole('textbox', { name: /^Rôle du service/ }).count() === 1 && (await carte.innerText()).includes('/ 17'));
  await carte.getByRole('textbox', { name: /^Mon degré d'autonomie/ }).fill('Plus autonome : paie de 40 agents préparée seule, contrôlée en fin de mois');
  await carte.screenshot({ path: SORTIE + '/4-camille-meme-organisation.png' });
  await carte.getByRole('checkbox').uncheck(); await p.waitForTimeout(200);
  ok('case décochée : les 1.1 à 1.3 réapparaissent (sur 25)', await carte.getByRole('textbox', { name: /^Forme juridique/ }).count() === 1 && (await carte.innerText()).includes('/ 25'));
  await carte.getByRole('checkbox').check(); await carte.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(400);
  f = (await etat()).etudiants.find((e) => e.id === 'e11').ficheOrganisation;
  ok('enregistré : même organisation + autonomie au 2e stage', f.memeOrganisation === true && f.organisation2.autonomie.startsWith('Plus autonome'));

  // Équipe : dossier étudiant
  await p.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.session.role = 'equipe'; localStorage.setItem(k, JSON.stringify(s)); }, CLE);
  await p.goto(N + '/equipe/etudiants'); await p.waitForTimeout(1500);
  await p.getByRole('row').filter({ hasText: 'Camille Roux' }).getByRole('button', { name: 'Dossier' }).click(); await p.waitForTimeout(800);
  const dlg = await p.getByRole('dialog').innerText().catch(() => '');
  ok('dossier équipe : 2e stage « même organisation » et son 1.3', /2e stage \(DCG 2\) · même organisation qu'au 1er stage/.test(dlg) && dlg.includes('Plus autonome'));
  await p.keyboard.press('Escape');

  // Guides : calendrier en deux temps
  await p.goto(N + '/equipe/guides'); await p.waitForTimeout(1500);
  await p.getByRole('tab', { name: 'DCG 2' }).click(); await p.waitForTimeout(400);
  ok('guide DCG 2 : « Dépôt Partie 1, 1er temps »', (await p.locator('main').innerText()).includes('Dépôt Partie 1, 1er temps'));
  await p.getByRole('tab', { name: 'DCG 3' }).click(); await p.waitForTimeout(400);
  ok('guide DCG 3 : échéance « Partie 1, 2e temps »', (await p.locator('main').innerText()).includes('Partie 1, 2e temps'));

  // Accessibilité et mobile
  await p.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.session.role = 'etudiant'; s.session.etudiantId = 'e7'; localStorage.setItem(k, JSON.stringify(s)); }, CLE);
  await p.goto(N + '/etudiant'); await p.waitForTimeout(1500);
  await p.locator('#fiche-organisation').getByRole('button', { name: 'Compléter la fiche' }).click();
  await p.locator('#fiche-organisation').getByRole('button', { name: /2e stage/ }).click(); await p.waitForTimeout(300);
  await p.addScriptTag({ content: fs.readFileSync(require.resolve('axe-core/axe.min.js', { paths: [__dirname + '/../..'] }), 'utf8') });
  const v = await p.evaluate(async () => (await axe.run(document.querySelector('#fiche-organisation'), { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((x) => x.id));
  ok('axe (WCAG 2.1 AA) : aucun défaut dans la fiche', v.length === 0); if (v.length) console.log(v);
  const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const pm = await mob.newPage();
  await pm.goto(N + '/etudiant'); await pm.evaluate(([k]) => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }, [CLE]); await pm.reload(); await pm.waitForTimeout(1200);
  await pm.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.session.role = 'etudiant'; s.session.etudiantId = 'e7'; localStorage.setItem(k, JSON.stringify(s)); }, CLE);
  await pm.reload(); await pm.waitForTimeout(1500);
  await pm.locator('#fiche-organisation').getByRole('button', { name: 'Compléter la fiche' }).click();
  await pm.locator('#fiche-organisation').getByRole('button', { name: /2e stage/ }).click(); await pm.waitForTimeout(300);
  ok('mobile : pas de débordement horizontal', await pm.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await pm.addStyleTag({ content: '.sticky{position:static!important}' });
  await pm.locator('#fiche-organisation').screenshot({ path: SORTIE + '/5-mobile-2e-stage.png' });

  ok("pas d'erreur console", errs.length === 0); if (errs.length) console.log(errs);
  await browser.close();
  console.log(echecs ? `${echecs} échec(s)` : 'Tous les contrôles passent');
  process.exit(echecs ? 1 : 0);
})();
