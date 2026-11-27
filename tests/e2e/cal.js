const { chromium } = require('playwright'); const { handle, jwt, pool } = require('./mock');
const B = 'http://localhost:8080/'; const ok = (l, c) => console.log((c ? 'OK  ' : 'FAIL') + ' ' + l);
const q = async (sql) => (await pool.query(sql)).rows;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.route('https://sjnegwbknrmcdmkpsjhu.supabase.co/**', handle);
  await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['sb-sjnegwbknrmcdmkpsjhu-auth-token', JSON.stringify({ access_token: jwt('ayamdi@gmail.com'), token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, refresh_token: 'r', user: { id: 'u', email: 'ayamdi@gmail.com' } })]);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  p.on('dialog', d => d.accept());
  const settle = () => p.waitForFunction(() => !document.body.innerText.includes('Enregistrement…'), null, { timeout: 8000 }).then(() => p.waitForTimeout(300));
  await p.goto(B + '#equipe-calendrier'); await p.waitForSelector('h1:has-text("Calendrier")', { timeout: 10000 });
  ok('lien dans le menu admin', (await p.locator('aside').first().innerText()).includes('Calendrier & échéances'));
  // délai convention
  const conv = p.getByLabel('Alerte convention non signée');
  await conv.fill('21'); await conv.press('Enter'); await settle();
  let cfg = (await q("select data from ue13_objets where id='general'"))[0].data;
  ok('délai alerte convention 21 enregistré', cfg.parametres?.delaiAlerteConvention === 21);
  // clôture DCG3
  await p.getByLabel('Clôture des inscriptions DCG 3').fill('2027-01-15'); await settle();
  cfg = (await q("select data from ue13_objets where id='general'"))[0].data;
  const g3 = (await q("select data from ue13_objets where collection='guides' and id='DCG3'"))[0].data;
  ok('clôture DCG3 en base + échéance guide liée', cfg.dateClotureInscriptionsDCG3 === '2027-01-15' && g3.dates.find(d => d.id === 'd3-1').date === '2027-01-15');
  // ajout échéance
  await p.locator('form select[aria-label=Public]').selectOption('DCG2');
  await p.getByPlaceholder('Nouvelle échéance').fill('Remise fiche signalétique'); await p.locator('form input[aria-label=Date]').fill('2027-01-04');
  await p.locator('form').getByRole('button', { name: 'Ajouter' }).click(); await settle();
  const g2 = (await q("select data from ue13_objets where collection='guides' and id='DCG2'"))[0].data;
  ok('échéance ajoutée au guide DCG 2', g2.dates.some(d => d.libelle === 'Remise fiche signalétique' && d.date === '2027-01-04'));
  // soutenances durée
  const expo = p.getByLabel('Exposé (min)'); await expo.fill('20'); await expo.press('Enter'); await settle();
  cfg = (await q("select data from ue13_objets where id='general'"))[0].data;
  ok('durée exposé 20 min enregistrée', cfg.parametres.soutenances.dureeExposeMin === 20);
  await p.screenshot({ path: '/var/tmp/e2e/calendrier.png', fullPage: true });
  // année suivante
  await p.getByRole('button', { name: /Passer à l.année suivante/ }).click(); await settle();
  cfg = (await q("select data from ue13_objets where id='general'"))[0].data;
  ok('année suivante : 2027-2028 et clôture 2028-01-15', cfg.anneeUniversitaire === '2027-2028' && cfg.dateClotureInscriptionsDCG3 === '2028-01-15');
  ok('périodes de stage décalées', cfg.parametres.periodesStage.DCG1.debut === '2028-05-10');
  // rechargement : valeurs relues depuis la base
  await p.reload(); await p.waitForSelector('h1:has-text("Calendrier")');
  ok('après rechargement, délai 21 relu', await conv.inputValue() === '21');
  // élève : voit les prochaines échéances de sa promo
  await ctx.close();
  const c2 = await b.newContext({ viewport: { width: 1440, height: 1000 } }); await c2.route('https://sjnegwbknrmcdmkpsjhu.supabase.co/**', handle);
  await c2.addInitScript(([k, v]) => localStorage.setItem(k, v), ['sb-sjnegwbknrmcdmkpsjhu-auth-token', JSON.stringify({ access_token: jwt('lea.martin@etu.exemple.fr'), token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, refresh_token: 'r', user: { id: 'u', email: 'lea.martin@etu.exemple.fr' } })]);
  const p2 = await c2.newPage(); await p2.goto(B); await p2.waitForSelector('text=Mes candidatures', { timeout: 10000 });
  ok('élève : bandeau Prochaines échéances', await p2.locator('text=Prochaines échéances').count() === 1);
  await p2.screenshot({ path: '/var/tmp/e2e/eleve-echeances.png' });
  ok('pas d\'erreur console', errs.length === 0); if (errs.length) console.log(errs);
  await b.close(); await pool.end();
})().catch(e => { console.error(e); process.exit(1); });
