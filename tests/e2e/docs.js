process.env.DB = 'mt';
const { chromium } = require('playwright');
const { handle, jwt, pool } = require('./mock');
const B = 'http://localhost:8080/';
const q = async (sql, p) => (await pool.query(sql, p)).rows;
const ok = (l, c) => console.log((c ? 'OK  ' : 'FAIL') + ' ' + l);
const pdf = (n) => Buffer.concat([Buffer.from('%PDF-1.4\n1 0 obj << /Type /Page >> endobj\n'), Buffer.alloc(n, 32), Buffer.from('\n%%EOF')]);

async function session(browser, email, etab) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  await ctx.route('https://sjnegwbknrmcdmkpsjhu.supabase.co/**', handle);
  await ctx.route('http://localhost:8080/object/**', (r) => r.fulfill({ status: 200, contentType: 'application/pdf', body: '%PDF ok' }));
  await ctx.addInitScript(([k, v, e]) => { localStorage.setItem(k, v); if (e) localStorage.setItem('ue13-etablissement', e); }, ['sb-sjnegwbknrmcdmkpsjhu-auth-token', JSON.stringify({
    access_token: jwt(email), token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, refresh_token: 'r', user: { id: 'u', email } }), etab]);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  p.on('dialog', (d) => d.accept());
  return { ctx, p, errs };
}
const settle = (p) => p.waitForFunction(() => !document.body.innerText.includes('Enregistrement…'), null, { timeout: 8000 }).then(() => p.waitForTimeout(500));

(async () => {
  await pool.query("update ue13_etablissements set actif=true, stockage='supabase', quota_mo=200");
  await pool.query("delete from storage.objects");
  const lycee = (await q("select id from ue13_etablissements where nom='Lycée Test'"))[0].id;
  const lea = (await q("select ref_id from ue13_comptes where etablissement_id=$1 and email='lea.martin@etu.exemple.fr'", [lycee]))[0].ref_id;
  const browser = await chromium.launch();

  // 1. Élève : CV en PDF, ouverture, fichier trop lourd, rapport V1 remplacé
  { const { p, ctx, errs } = await session(browser, 'lea.martin@etu.exemple.fr', lycee);
    await p.goto(B); await p.waitForSelector('text=CV & lettre de motivation', { timeout: 10000 });
    const carteCV = p.locator('div.rounded-lg', { hasText: 'Curriculum vitae' }).first();
    await carteCV.locator('input[type=file]').setInputFiles({ name: 'CV Léa.pdf', mimeType: 'application/pdf', buffer: pdf(20000) }); await settle(p);
    const objs = await q("select name from storage.objects");
    ok('CV téléversé dans le dossier de l\'élève', objs.length === 1 && objs[0].name.startsWith(`${lycee}/${lea}/cv/`));
    const d = (await q("select data from ue13_objets where etablissement_id=$1 and id=$2", [lycee, lea]))[0].data;
    ok('fiche élève : chemin du CV enregistré', d.cv.chemin === objs[0].name && d.cv.statut === 'Déposé');
    const [popup] = await Promise.all([ctx.waitForEvent('page'), carteCV.getByRole('button', { name: /CV Léa\.pdf/ }).click()]);
    await popup.waitForURL(/object\/sign/, { timeout: 5000 }).catch(() => {}); console.log('     popup:', popup.url()); ok('ouverture du CV par lien signé', popup.url().includes('/object/sign/ue13-documents/')); await popup.close();
    await carteCV.locator('input[type=file]').setInputFiles({ name: 'gros.pdf', mimeType: 'application/pdf', buffer: pdf(6 * 1024 * 1024) }); await p.waitForTimeout(500);
    ok('fichier > 5 Mo refusé avant envoi', (await p.locator('text=5 Mo maximum').count()) > 0 && (await q("select count(*)::int n from storage.objects"))[0].n === 1);
    await carteCV.locator('input[type=file]').setInputFiles({ name: 'CV v2.pdf', mimeType: 'application/pdf', buffer: pdf(1000) }); await settle(p); await p.waitForTimeout(500);
    const cvs = await q("select name from storage.objects where name like '%/cv/%'");
    ok('nouveau CV : l\'ancien fichier est supprimé', cvs.length === 1 && cvs[0].name.endsWith('CV_v2.pdf'));
    await p.screenshot({ path: '/var/tmp/e2e/depot-cv.png' });
    ok('pas d\'erreur console (élève)', errs.length === 0); if (errs.length) console.log(errs);
    await ctx.close(); }

  // 2. Administrateur : jauge, passage en « liens uniquement », ressource de cours
  { const { p, ctx, errs } = await session(browser, 'admin2@x.fr');
    await p.goto(B + '#admin'); await p.waitForSelector('text=Documents de l\'établissement', { timeout: 10000 });
    await p.waitForTimeout(500);
    ok('jauge du quota affichée', /Mo \/ 200 Mo/.test(await p.locator('main').innerText()));
    await p.screenshot({ path: '/var/tmp/e2e/reglages-documents.png' });
    await p.getByRole('button', { name: /Liens de partage uniquement/ }).click(); await p.waitForTimeout(500);
    ok('mode « liens uniquement » enregistré', (await q("select stockage from ue13_etablissements where id=$1", [lycee]))[0].stockage === 'lien');
    await p.goto(B + '#equipe-guides'); await p.waitForSelector('text=Mode édition');
    await p.getByRole('button', { name: 'Mode édition' }).click();
    await p.getByPlaceholder('Titre (ex. Cours 3').fill('Cours 1 : méthodologie'); await p.getByPlaceholder('Lien https://').fill('https://drive.example.com/cours1');
    await p.getByPlaceholder('Lien https://').press('Enter'); await settle(p); console.log('     guides:', JSON.stringify((await q("select id, data->'ressources' r from ue13_objets where collection='guides' and etablissement_id=$1", [lycee])).map(x=>[x.id,x.r])));
    const g = (await q("select data from ue13_objets where etablissement_id=$1 and collection='guides' and id='DCG1'", [lycee]))[0].data;
    ok('ressource de cours enregistrée dans le guide', (g.ressources || []).some((r) => r.url === 'https://drive.example.com/cours1'));
    ok('pas d\'erreur console (admin)', errs.length === 0); if (errs.length) console.log(errs);
    await ctx.close(); }

  // 3. Élève en mode « liens uniquement » : dépôt par lien, plus de téléversement possible
  { const { p, ctx, errs } = await session(browser, 'lea.martin@etu.exemple.fr', lycee);
    await p.goto(B); await p.waitForSelector('text=CV & lettre de motivation', { timeout: 10000 });
    const carteLM = p.locator('div.rounded-lg.border', { has: p.locator('p:text-is("Lettre de motivation")') });
    ok('pas de bouton de téléversement en mode liens', await carteLM.locator('button:has-text("ou un lien")').count() === 0);
    console.log('     carteLM', await carteLM.count(), JSON.stringify(await carteLM.locator('button').allTextContents()));
    await carteLM.getByRole('button', { name: /Déposer|Mettre à jour/ }).click();
    await p.getByPlaceholder('https://').fill('https://drive.example.com/lm'); await p.getByPlaceholder('ex. CV_Dupont.pdf').fill('LM Léa');
    await p.getByRole('button', { name: 'Enregistrer le lien' }).click(); await settle(p);
    const d = (await q("select data from ue13_objets where etablissement_id=$1 and id=$2", [lycee, lea]))[0].data;
    ok('lettre déposée par lien', d.lm.lien === 'https://drive.example.com/lm' && d.lm.fichier === 'LM Léa');
    await p.goto(B + '#etudiant-guides'); await p.waitForTimeout(800);
    ok('l\'élève voit la ressource de cours', await p.locator('a:has-text("Cours 1 : méthodologie")').count() >= 1);
    ok('pas d\'erreur console (élève, liens)', errs.length === 0); if (errs.length) console.log(errs);
    await ctx.close(); }

  // 4. Autre établissement : aucun accès aux fichiers du lycée
  const r = await pool.connect();
  await r.query('begin'); await r.query('set local role authenticated'); await r.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ email: 'ayamdi@gmail.com' })]);
  const vus = (await r.query('select count(*)::int n from storage.objects')).rows[0].n; await r.query('rollback'); r.release();
  ok('l\'établissement principal ne voit aucun fichier du lycée', vus === 0);
  await pool.query("update ue13_etablissements set stockage='supabase'");
  await browser.close(); await pool.end();
})().catch((e) => { console.error(e); process.exit(1); });
