const { chromium } = require('playwright');
const { handle, jwt, pool } = require('./mock');
const B = 'http://localhost:8080/';
const IMP = '/tmp/claude-0/-home-claude/8dfab707-b9d8-5487-a729-175246b0898e/scratchpad/imp';
const SHOTS = '/var/tmp/e2e';
const q = async (sql) => (await pool.query(sql)).rows;
const ok = (label, cond) => console.log((cond ? 'OK  ' : 'FAIL') + ' ' + label);

async function session(browser, email) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  await ctx.route('https://sjnegwbknrmcdmkpsjhu.supabase.co/**', handle);
  if (email) await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['sb-sjnegwbknrmcdmkpsjhu-auth-token', JSON.stringify({
    access_token: jwt(email), token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, refresh_token: 'r',
    user: { id: 'u', email, aud: 'authenticated', role: 'authenticated' } })]);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  return { ctx, p, errs };
}
const settle = (p) => p.waitForFunction(() => !document.body.innerText.includes('Enregistrement…'), null, { timeout: 8000 }).then(() => p.waitForTimeout(300));

(async () => {
  const browser = await chromium.launch();
  // 0. Visiteur non connecté
  { const { p, ctx, errs } = await session(browser, null);
    await p.goto(B); await p.waitForSelector('text=Recevoir mon lien et mon code');
    await p.fill('#email', 'Quelquun@Exemple.fr'); await p.click('text=Recevoir mon lien et mon code');
    await p.waitForSelector('text=E-mail envoyé'); ok('lien demandé pour quelquun@exemple.fr', (global.otp || []).includes('quelquun@exemple.fr'));
    await p.screenshot({ path: SHOTS + '/connexion.png' });
    await p.click('text=Voir la démonstration'); await p.waitForSelector('text=Réinitialiser la démo');
    ok('mode démo accessible', true); ok('pas d\'erreur console (visiteur)', errs.length === 0) || console.log(errs);
    await ctx.close(); }

  // 1. Administrateur
  { const { p, ctx, errs } = await session(browser, 'ayamdi@gmail.com');
    await p.goto(B); await p.waitForSelector('h1:has-text("Utilisateurs")', { timeout: 10000 });
    ok('admin arrive sur Administration', p.url().includes('#admin'));
    const nav = await p.locator('aside').first().innerText();
    ok('sélecteur limité à Admin + Équipe', nav.includes('Admin') && nav.includes('Équipe') && !nav.includes('Étudiant\n') && !nav.includes('Simuler'));
    ok('nom affiché', nav.includes('Administrateur UE 13 (admin)'));
    const g = await q("select count(*)::int n from ue13_objets where collection in ('guides','config')");
    ok('guides + paramètres installés en base (5)', g[0].n === 5);
    await p.goto(B + '#admin-import'); await p.waitForSelector('input[type=file]', { state: 'attached' });
    await p.locator('input[type=file]').setInputFiles(IMP + '/eleves.csv'); await p.waitForTimeout(600);
    await p.getByRole('button', { name: /^Importer \d/ }).click(); await settle(p);
    await p.getByRole('button', { name: /Entreprises & tuteurs/ }).click();
    await p.locator('input[type=file]').setInputFiles(IMP + '/entreprises.xlsx'); await p.waitForTimeout(600);
    await p.getByRole('button', { name: /^Importer \d/ }).click(); await settle(p);
    const c = await q("select type, count(*)::int n from ue13_comptes group by type order by type");
    console.log('     comptes :', JSON.stringify(c));
    const o = await q("select collection, count(*)::int n from ue13_objets group by collection order by collection");
    console.log('     objets  :', JSON.stringify(o));
    ok('élèves importés en base', (o.find((x) => x.collection === 'etudiants') || {}).n >= 2);
    ok('tuteurs importés en base', (o.find((x) => x.collection === 'tuteurs') || {}).n >= 1);
    ok('journal d\'import en base', (o.find((x) => x.collection === 'imports') || {}).n === 2);
    // désactiver puis réactiver un élève depuis l'admin
    await p.goto(B + '#admin'); await p.waitForSelector('h1:has-text("Utilisateurs")');
    await p.locator('tr', { hasText: 'Léa Martin' }).getByRole('button', { name: 'Désactiver' }).click(); await settle(p);
    ok('désactivation enregistrée', (await q("select actif from ue13_comptes where email='lea.martin@etu.exemple.fr'"))[0]?.actif === false);
    await p.locator('tr', { hasText: 'Léa Martin' }).getByRole('button', { name: 'Réactiver' }).click(); await settle(p);
    ok('réactivation enregistrée', (await q("select actif from ue13_comptes where email='lea.martin@etu.exemple.fr'"))[0]?.actif === true);
    await p.screenshot({ path: SHOTS + '/admin-connecte.png' });
    // Retirer ses propres droits admin (dernier admin) : bouton désactivé
    ok('dernier admin protégé (bouton grisé)', await p.locator('tr', { hasText: 'Administrateur UE 13' }).getByRole('button', { name: 'Retirer admin' }).isDisabled().catch(() => true));
    ok('pas d\'erreur console (admin)', errs.length === 0) || console.log(errs);
    await ctx.close(); }

  // Préparation : un stage reliant Léa à un tuteur (comme le ferait l'équipe)
  const eleve = (await q("select ref_id from ue13_comptes where email='lea.martin@etu.exemple.fr'"))[0].ref_id;
  const tut = (await q("select ref_id, email from ue13_comptes where type='tuteur' order by ref_id limit 1"))[0];
  const stage = { id: 'st-test', etudiantId: eleve, niveau: 'DCG1', entreprise: 'Cabinet Test', ville: 'Lyon', secteur: 'Expertise', missions: 'Saisie', tuteurId: tut.ref_id,
    dateDebut: '2026-06-01', dateFin: '2026-07-24', semaines: 8, convention: 'Validé', ficheSignaletique: 'Validé', attestation: { statut: 'Manquante' }, pointMiParcours: { fait: false }, visaConfidentialite: false };
  await pool.query("insert into ue13_objets(etablissement_id,collection,id,etudiant_ref,tuteur_ref,data) values ('principal','stages','st-test',$1,$2,$3)", [eleve, tut.ref_id, JSON.stringify(stage)]);

  // 2. Élève
  { const { p, ctx, errs } = await session(browser, 'lea.martin@etu.exemple.fr');
    await p.goto(B + '#equipe'); await p.waitForSelector('text=Mes candidatures', { timeout: 10000 });
    ok('élève redirigé vers son espace (pas d\'accès équipe)', p.url().includes('#etudiant'));
    const nav = await p.locator('aside').first().innerText();
    ok('pas de sélecteur d\'espace ni de simulation', !nav.includes('Admin') && !nav.includes('Simuler'));
    await p.locator('form', { hasText: 'Entreprise / organisation' }).locator('input').first().fill('Cabinet Durand');
    await p.locator('form', { hasText: 'Entreprise / organisation' }).getByRole('button', { name: 'Ajouter' }).click(); await settle(p);
    ok('candidature enregistrée en base', (await q("select count(*)::int n from ue13_objets where collection='candidatures' and data->>'entreprise'='Cabinet Durand'"))[0].n === 1);
    const vis = await p.evaluate(() => document.body.innerText);
    ok('voit son stage', vis.includes('Cabinet Test'));
    ok('ne voit pas les autres élèves', !vis.includes('Élise'));
    await p.screenshot({ path: SHOTS + '/eleve-connecte.png' });
    ok('pas d\'erreur console (élève)', errs.length === 0) || console.log(errs);
    await ctx.close(); }

  // 3. Tuteur
  { const { p, ctx, errs } = await session(browser, tut.email);
    await p.goto(B); await p.waitForSelector('text=Signer électroniquement', { timeout: 10000 });
    ok('tuteur arrive sur son espace', p.url().includes('#tuteur'));
    await p.locator('label', { hasText: 'Je certifie' }).click();
    await p.getByRole('button', { name: /Signer électroniquement l/ }).click(); await settle(p);
    const d = (await q("select data from ue13_objets where id='st-test'"))[0].data;
    ok('attestation signée en base', d.attestation.statut === 'Signée tuteur');
    ok('entreprise inchangée', d.entreprise === 'Cabinet Test');
    await p.screenshot({ path: SHOTS + '/tuteur-connecte.png' });
    ok('pas d\'erreur console (tuteur)', errs.length === 0) || console.log(errs);
    await ctx.close(); }

  // 4. Adresse inconnue
  { const { p, ctx } = await session(browser, 'inconnu@exemple.fr');
    await p.goto(B); await p.waitForSelector('text=Aucun accès pour cette adresse', { timeout: 10000 }); ok('adresse inconnue : aucun accès', true);
    await ctx.close(); }

  await browser.close(); await pool.end();
})().catch((e) => { console.error(e); process.exit(1); });
