// Parcours DCG 2 et DCG 3 sur deux pages séparées (mode démonstration : next build sans NEXT_PUBLIC_MODE_CONNECTE, next start -p 3013)
const { chromium } = require('playwright');
let fails = 0;
const ok = (l, c) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
const SHOTS = process.env.SHOTS;
const URL = 'http://localhost:3013';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`${URL}/equipe`); await p.waitForTimeout(1200);
  const nav = p.locator('nav, aside').first();
  ok('menu : « Parcours DCG 2 » et « Parcours DCG 3 »', await p.getByRole('link', { name: 'Parcours DCG 2', exact: true }).first().isVisible() && await p.getByRole('link', { name: 'Parcours DCG 3', exact: true }).first().isVisible());
  ok('menu : plus de « Parcours DCG 2 & 3 »', (await p.getByRole('link', { name: 'Parcours DCG 2 & 3' }).count()) === 0);

  await p.goto(`${URL}/equipe/dcg2`); await p.waitForTimeout(1000);
  ok('DCG 2 : titre', await p.getByRole('heading', { name: 'Parcours DCG 2', exact: true }).isVisible());
  const tabs2 = await p.getByRole('tab').allInnerTexts().catch(() => []);
  const txt2 = await p.locator('main').innerText();
  ok('DCG 2 : onglets Parties 1 et 2 + pistes, sans contrôle pré-SIEC', txt2.includes('Suivi Parties 1 et 2') && txt2.includes('Pistes de problématiques') && !txt2.includes('Contrôle pré-SIEC') && !txt2.includes("Statuts d'inscription"));
  ok('DCG 2 : pas de colonne Partie 3', (await p.locator('thead').getByText(/Partie 3/).count()) === 0);
  ok('DCG 2 : seulement des élèves de DCG 2 (Nathan Blanc présent)', txt2.includes('Nathan Blanc'));
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/parcours-dcg2.png` });

  await p.goto(`${URL}/equipe/dcg3`); await p.waitForTimeout(1000);
  const txt3 = await p.locator('main').innerText();
  ok('DCG 3 : titre', await p.getByRole('heading', { name: 'Parcours DCG 3', exact: true }).isVisible());
  ok('DCG 3 : onglets Parties 1/2/3, problématiques, pré-SIEC, statuts', ['Suivi Parties 1 / 2 / 3', 'Problématiques', 'Contrôle pré-SIEC', "Statuts d'inscription"].every((x) => txt3.includes(x)));
  ok('DCG 3 : colonne Partie 3', (await p.locator('thead').getByText(/Partie 3/).count()) === 1);
  ok('DCG 3 : Nathan Blanc (DCG 2) absent', !txt3.includes('Nathan Blanc'));
  await p.getByRole('tab', { name: /Contrôle pré-SIEC/ }).click(); await p.waitForTimeout(300);
  ok('DCG 3 : contrôle pré-SIEC sans message « Sélectionnez la promotion »', !(await p.locator('main').innerText()).includes('Sélectionnez la promotion'));
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/parcours-dcg3.png` });

  await p.goto(`${URL}/equipe/dcg23`); await p.waitForTimeout(1000);
  ok('ancienne adresse : affiche le parcours DCG 3', await p.getByRole('heading', { name: 'Parcours DCG 3', exact: true }).isVisible());
  ok('aucune erreur JavaScript', errs.length === 0); if (errs.length) console.log(errs);
  await b.close();
  console.log(fails ? `${fails} échec(s)` : 'Tous les contrôles passent'); process.exit(fails ? 1 : 0);
})();
