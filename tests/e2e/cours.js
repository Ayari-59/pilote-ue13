// Maquette « Cours UE 13 » : vue équipe, édition, vue élève, QCM (démo)
const { chromium } = require('playwright');
const B = process.env.BASE_STATIQUE || 'http://localhost:8080/'; const C = process.env.CAPTURES || '/var/tmp/e2e/'; // site statique de démonstration (preview/build.mjs)
let fails = 0; const ok = (l, c) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }); await p.reload(); await p.waitForTimeout(900);
  await p.getByRole('button', { name: /Voir la démonstration/ }).click().catch(() => {});
  await p.getByRole('button', { name: 'Équipe', exact: true }).first().click(); await p.waitForTimeout(300);
  ok('menu équipe : « Cours UE 13 »', (await p.locator('aside').first().innerText()).includes('Cours UE 13'));
  await p.evaluate(() => { location.hash = 'equipe-cours'; }); await p.waitForTimeout(600);
  const t = await p.locator('main').innerText();
  ok('équipe : 2 séquences DCG 1 et statistiques', t.includes('Séquence 1 — Se présenter et candidater') && t.includes('Séquence 2') && /Réussite aux QCM/i.test(t));
  await p.screenshot({ path: C + 'equipe-progression.png' });
  // nouvelle séance
  await p.getByRole('button', { name: 'Séance', exact: true }).first().click();
  const d = p.getByRole('dialog');
  await d.getByPlaceholder('ex. Le schéma de la communication').fill('Négocier un premier contrat de stage');
  await d.locator('input[type=date]').fill('2027-02-02');
  await d.getByLabel('Titre du support').fill('Diaporama négociation'); await d.getByLabel('Lien du support').fill('https://drive.example.com/nego');
  await d.getByRole('button', { name: 'Ajouter', exact: true }).click();
  await d.locator('select').nth(0).selectOption('candidatures');
  await d.getByText('Visible par les élèves').click();
  await p.screenshot({ path: C + 'equipe-seance.png' });
  await d.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(300);
  ok('équipe : séance ajoutée, triée par date et publiée', (await p.locator('main').innerText()).includes('Négocier un premier contrat de stage'));
  // élève
  await p.getByRole('button', { name: 'Étudiant', exact: true }).first().click(); await p.waitForTimeout(300);
  await p.evaluate(() => { location.hash = 'etudiant-cours'; }); await p.waitForTimeout(600);
  const te = await p.locator('main').innerText();
  ok('élève : prochaine séance + avancement', te.includes('Prochaine séance') && /séances revues/.test(te));
  ok('élève : la séance publiée par l\'équipe apparaît', te.includes('Négocier un premier contrat de stage'));
  ok("élève : les brouillons n'apparaissent pas", !te.includes('La fiche d\'observation : décrire, analyser, préconiser'));
  await p.screenshot({ path: C + 'eleve-cours.png' });
  await p.getByRole('button', { name: /Faire le QCM|Refaire le QCM/ }).first().click();
  const q = p.getByRole('dialog');
  for (const txt of ['5', "Ce que vous savez de l'organisation et de ses besoins", '6']) await q.getByRole('button', { name: txt, exact: true }).first().click();
  await q.getByRole('button', { name: 'Valider mes réponses' }).click(); await p.waitForTimeout(300);
  ok('QCM : score 2 / 3 affiché avec explications', (await q.innerText()).includes('2 / 3') && (await q.innerText()).includes('8 semaines cumulées'));
  await p.screenshot({ path: C + 'eleve-qcm.png' });
  await q.getByText('Fermer', { exact: true }).click();
  ok('avancement : QCM 2/3 enregistré', (await p.locator('main').innerText()).includes('QCM 2/3'));
  // remédiation : une seule bonne réponse sur 3
  await p.getByRole('button', { name: /Refaire le QCM/ }).first().click();
  const q2 = p.getByRole('dialog');
  for (const [k, txt] of [[0, '3'], [1, 'Votre parcours'], [2, '8']]) await q2.locator('ol > li').nth(k).getByRole('button', { name: txt, exact: true }).click();
  await q2.getByRole('button', { name: 'Valider mes réponses' }).click(); await p.waitForTimeout(300);
  const tq = await q2.innerText();
  ok('remédiation : moins de 50 % -> séances à revoir ciblées par notion', tq.includes('Moins de la moitié') && tq.includes('La lettre de motivation') && tq.includes('Prospecter, relancer'));
  await q2.getByText('Fermer', { exact: true }).click();
  ok('remédiation : rappel dans la séquence', (await p.locator('main').innerText()).includes('Moins de la moitié'));
  // devoir élève
  await p.evaluate(() => { location.hash = 'etudiant-cours'; });
  const bloc = p.locator('div.rounded-xl', { hasText: 'Simulation d\'entretien de stage' }).first();
  await bloc.getByLabel('Lien de mon devoir').fill('https://drive.google.com/file/d/presentation/view');
  await bloc.getByRole('button', { name: 'Rendre le devoir' }).click(); await p.waitForTimeout(300);
  ok('devoir : rendu enregistré', (await bloc.innerText()).includes('Rendu, en attente de correction'));
  await p.screenshot({ path: C + 'eleve-devoir-remediation.png' });
  // correction équipe
  await p.getByRole('button', { name: 'Équipe', exact: true }).first().click(); await p.waitForTimeout(300);
  await p.evaluate(() => { location.hash = 'equipe-cours'; }); await p.waitForTimeout(500);
  ok('équipe : carte « Notions les moins maîtrisées »', (await p.locator('main').innerText()).includes('Notions les moins maîtrisées'));
  await p.getByRole('button', { name: /Devoir : .*Simulation|Devoir : 1\/6/ }).first().click().catch(async () => { await p.locator('li', { hasText: "Simulation d'entretien" }).getByText(/Devoir :/).click(); });
  const dr = p.getByRole('dialog');
  await dr.getByLabel('Commentaire pour Léa Martin').fill('Présentation fluide, regardez davantage la caméra.');
  await dr.locator('li', { hasText: 'Léa Martin' }).getByRole('button', { name: 'Valider' }).click(); await p.waitForTimeout(300);
  await p.screenshot({ path: C + 'equipe-rendus.png' });
  ok('équipe : devoir validé avec commentaire', (await dr.innerText()).includes('Validé'));
  await dr.getByText('Fermer', { exact: true }).last().click();
  // reconduction
  await p.evaluate(() => { location.hash = 'equipe-calendrier'; }); await p.waitForTimeout(500);
  p.once('dialog', (dl) => dl.accept());
  await p.getByRole('button', { name: /Passer à l.année suivante/ }).click(); await p.waitForTimeout(400);
  await p.evaluate(() => { location.hash = 'equipe-cours'; }); await p.waitForTimeout(500);
  ok('reconduction : séances décalées d\'un an (22 sept. 2027)', (await p.locator('main').innerText()).includes('22 sept. 2027'));
  ok("pas d'erreur JavaScript", errs.length === 0); if (errs.length) console.log(errs);
  await b.close(); console.log(fails ? `${fails} échec(s)` : 'TOUT EST OK');
})().catch((e) => { console.error(e); process.exit(1); });
