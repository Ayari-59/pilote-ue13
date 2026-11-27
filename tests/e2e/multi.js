process.env.DB = process.env.DB || 'mt';
const { chromium } = require('playwright');
const { handle, jwt, pool } = require('./mock');
const B = 'http://localhost:8080/';
const IMP = '/tmp/claude-0/-home-claude/8dfab707-b9d8-5487-a729-175246b0898e/scratchpad/imp';
const q = async (sql, p) => (await pool.query(sql, p)).rows;
const ok = (l, c) => console.log((c ? 'OK  ' : 'FAIL') + ' ' + l);

async function session(browser, email) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  await ctx.route('https://sjnegwbknrmcdmkpsjhu.supabase.co/**', handle);
  await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['sb-sjnegwbknrmcdmkpsjhu-auth-token', JSON.stringify({
    access_token: jwt(email), token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, refresh_token: 'r', user: { id: 'u', email } })]);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('dialog', (d) => d.accept());
  return { ctx, p, errs };
}
const settle = (p) => p.waitForFunction(() => !document.body.innerText.includes('Enregistrement…'), null, { timeout: 8000 }).then(() => p.waitForTimeout(400));

(async () => {
  const browser = await chromium.launch();
  // 1. Hamdi : administrateur de « principal » + plateforme
  { const { p, ctx, errs } = await session(browser, 'ayamdi@gmail.com');
    await p.goto(B); await p.waitForSelector('h1:has-text("Utilisateurs")', { timeout: 10000 });
    const side = await p.locator('aside').first().innerText();
    ok('nom de l\'établissement affiché', side.includes('Mon établissement'));
    ok('espace Plateforme proposé', side.includes('Plateforme'));
    await p.goto(B + '#plateforme'); await p.waitForSelector('h1:has-text("Console plateforme")');
    await p.getByRole('button', { name: 'Nouvel établissement' }).click();
    await p.getByLabel("Nom de l'établissement").fill('Lycée Test'); await p.getByLabel('Ville').fill('Lyon');
    await p.getByLabel('Prénom').fill('Alice'); await p.getByLabel('Nom', { exact: true }).fill('Durand'); await p.getByLabel('E-mail').fill('admin2@x.fr');
    await p.getByRole('button', { name: 'Créer et inviter' }).click(); await p.waitForSelector('text=Lycée Test');
    const e2 = await q("select id from ue13_etablissements where nom='Lycée Test'");
    ok('établissement créé en base', e2.length === 1);
    ok('administrateur créé', (await q("select admin from ue13_comptes where email='admin2@x.fr'"))[0]?.admin === true);
    await p.screenshot({ path: '/var/tmp/e2e/plateforme.png', fullPage: true });
    ok('pas d\'erreur console (plateforme)', errs.length === 0); if (errs.length) console.log(errs);
    await ctx.close(); }
  const lycee = (await q("select id from ue13_etablissements where nom='Lycée Test'"))[0].id;

  // 2. Admin du lycée : import de ses élèves
  { const { p, ctx, errs } = await session(browser, 'admin2@x.fr');
    await p.goto(B); await p.waitForSelector('h1:has-text("Utilisateurs")', { timeout: 10000 });
    const side = await p.locator('aside').first().innerText();
    ok('admin lycée : bandeau « Lycée Test »', side.includes('Lycée Test'));
    ok('admin lycée : pas d\'espace Plateforme', !side.includes('Plateforme'));
    await p.goto(B + '#admin-import'); await p.waitForSelector('input[type=file]', { state: 'attached' });
    await p.locator('input[type=file]').setInputFiles(IMP + '/eleves.csv'); await p.waitForTimeout(600);
    await p.getByRole('button', { name: /^Importer \d/ }).click(); await settle(p);
    const n = await q("select etablissement_id, count(*)::int n from ue13_objets where collection='etudiants' group by 1");
    ok('élèves rattachés au lycée uniquement', n.length === 1 && n[0].etablissement_id === lycee && n[0].n >= 2);
    ok('guides installés pour le lycée', (await q("select count(*)::int n from ue13_objets where etablissement_id=$1 and collection='guides'", [lycee]))[0].n === 4);
    ok('pas d\'erreur console (admin lycée)', errs.length === 0); if (errs.length) console.log(errs);
    await ctx.close(); }

  // 3. Hamdi dans « principal » ne voit pas les élèves du lycée
  { const { p, ctx } = await session(browser, 'ayamdi@gmail.com');
    await p.goto(B + '#admin'); await p.waitForSelector('h1:has-text("Utilisateurs")', { timeout: 10000 });
    await p.waitForTimeout(500);
    ok('établissement principal : élèves du lycée invisibles', !(await p.locator('main').innerText()).includes('Léa Martin'));
    await ctx.close(); }

  // 4. Élève inscrit dans deux établissements : choix à la connexion
  const lea = (await q("select ref_id from ue13_comptes where email='lea.martin@etu.exemple.fr'"))[0].ref_id;
  await pool.query("insert into ue13_comptes(etablissement_id,type,ref_id,email) values ('principal','etudiant','lp1','lea.martin@etu.exemple.fr')");
  await pool.query(`insert into ue13_objets(etablissement_id,collection,id,etudiant_ref,data) select 'principal','etudiants','lp1','lp1', jsonb_set(data,'{id}','"lp1"') from ue13_objets where etablissement_id=$1 and id=$2`, [lycee, lea]);
  { const { p, ctx, errs } = await session(browser, 'lea.martin@etu.exemple.fr');
    await p.goto(B); await p.waitForSelector('text=Choisissez votre établissement', { timeout: 10000 });
    ok('choix de l\'établissement proposé', await p.locator('button:has-text("Lycée Test")').count() === 1);
    await p.screenshot({ path: '/var/tmp/e2e/choix-etab.png' });
    await p.locator('button:has-text("Lycée Test")').click(); await p.waitForSelector('text=Mes candidatures', { timeout: 10000 });
    ok('portail élève ouvert dans le lycée', (await p.locator('aside').first().innerText()).includes('Lycée Test'));
    await p.locator('form', { hasText: 'Entreprise / organisation' }).locator('input').first().fill('Cabinet Multi');
    await p.locator('form', { hasText: 'Entreprise / organisation' }).getByRole('button', { name: 'Ajouter' }).click(); await settle(p);
    const c = await q("select etablissement_id from ue13_objets where collection='candidatures' and data->>'entreprise'='Cabinet Multi'");
    ok('candidature enregistrée dans le bon établissement', c.length === 1 && c[0].etablissement_id === lycee);
    ok('pas d\'erreur console (élève)', errs.length === 0); if (errs.length) console.log(errs);
    await ctx.close(); }

  // 5. Suspension du lycée par la plateforme
  await pool.query("update ue13_etablissements set actif=false where id=$1", [lycee]);
  { const { p, ctx } = await session(browser, 'admin2@x.fr');
    await p.goto(B); await p.waitForSelector('text=Aucun accès pour cette adresse', { timeout: 10000 });
    ok('établissement suspendu : accès bloqué', true); await ctx.close(); }

  await browser.close(); await pool.end();
})().catch((e) => { console.error(e); process.exit(1); });
