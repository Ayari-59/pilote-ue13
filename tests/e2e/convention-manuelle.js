// Signature manuscrite des conventions (mode démonstration : next build sans NEXT_PUBLIC_MODE_CONNECTE, next start -p 3013)
// Lancer depuis tests/e2e : node convention-manuelle.js
const { chromium } = require('playwright');
let fails = 0;
const ok = (l, c) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:3013/equipe/conventions'); await p.waitForTimeout(1200);
  // 1) convention en attente de signature électronique
  const row = p.locator('tr', { hasText: 'Attente' }).first();
  const nom = (await row.locator('td').first().innerText()).trim();
  await row.getByRole('button', { name: /Ouvrir|Signer/ }).click();
  await p.getByText('Convention signée manuellement').click();
  await p.locator('input[type=date]').fill('2026-11-28');
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.getByText('Joindre la convention scannée').click()]);
  await fc.setFiles(require('path').join(__dirname, 'fixtures', 'convention-scannee.pdf'));
  await p.waitForTimeout(300);
  ok('scan joint affiché', await p.getByText('convention-scannee.pdf').isVisible());
  await p.getByRole('button', { name: 'Valider la convention' }).click(); await p.waitForTimeout(400);
  ok('encart signée à la main', await p.getByText('Convention signée à la main').first().isVisible());
  ok('trace qui/quand', /validée par Claire Morel le/.test(await p.locator('[role=dialog], body').first().innerText()));
  ok('circuit clos (signé à la main)', (await p.getByText('Signé à la main (convention papier)').count()) > 0);
  await p.getByText(/Historique/).click();
  await p.getByRole('button', { name: 'Fermer', exact: true }).last().click();
  const r2 = p.locator('tr', { hasText: nom }).first();
  ok('badge Signée (manuscrite) dans la liste', await r2.getByText('Signée (manuscrite)').isVisible());
  // persistance
  await p.reload(); await p.waitForTimeout(1200);
  ok('persiste après rechargement', await p.locator('tr', { hasText: nom }).first().getByText('Signée (manuscrite)').isVisible());
  // 2) retrait
  await p.locator('tr', { hasText: nom }).first().getByRole('button', { name: /Ouvrir|Signer/ }).click();
  await p.getByRole('button', { name: 'Retirer la validation' }).click();
  await p.getByRole('button', { name: 'Oui, retirer' }).click(); await p.waitForTimeout(300);
  ok('case de nouveau proposée', await p.getByText('Convention signée manuellement').isVisible());
  await p.getByText(/Historique/).click();
  const hist = await p.locator('details').innerText();
  ok('historique garde validation + retrait', /validée/.test(hist) && /retirée/.test(hist));
  // revalider sans scan, puis ajouter le scan ensuite
  await p.getByText('Convention signée manuellement').click();
  await p.getByRole('button', { name: 'Valider la convention' }).click(); await p.waitForTimeout(300);
  ok('sans copie : mention', await p.getByText('Copie numérisée non déposée.').isVisible());
  const [fc2] = await Promise.all([p.waitForEvent('filechooser'), p.getByText('Ajouter la copie numérisée').click()]);
  await fc2.setFiles(require('path').join(__dirname, 'fixtures', 'convention-scannee.pdf')); await p.waitForTimeout(300);
  ok('copie ajoutée après coup', !(await p.getByText('Copie numérisée non déposée.').isVisible()));
  await p.getByRole('button', { name: 'Fermer', exact: true }).last().click();
  // 3) convention non créée -> signée à la main
  const nc = p.locator('tr', { hasText: 'Convention non créée' }).first();
  if (await nc.count()) {
    const nom2 = (await nc.locator('td').first().innerText()).trim();
    await nc.getByRole('button', { name: 'Signée à la main' }).click();
    await p.getByText('Convention signée manuellement').click();
    await p.getByRole('button', { name: 'Valider la convention' }).click(); await p.waitForTimeout(300);
    await p.getByRole('button', { name: 'Fermer', exact: true }).last().click();
    ok('non créée -> signée (manuscrite)', await p.locator('tr', { hasText: nom2 }).first().getByText('Signée (manuscrite)').isVisible());
  } else console.log('pas de convention non créée dans la démo');
  console.log('ERRS', errs);
  await b.close();
  process.exit(fails || errs.length ? 1 : 0);
})();
