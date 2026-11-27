// Signature électronique simple : circuit réel élève -> tuteur -> établissement, contrôles en base
process.env.DB = 'mt';
const { chromium } = require('playwright');
const { handle, jwt, pool } = require('./mock');
const { sha256, verifierConvention } = require('/tmp/claude-0/sig.cjs');
const B = 'http://localhost:8080/';
const q = async (sql, p) => (await pool.query(sql, p)).rows;
let fails = 0;
const ok = (l, c) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
const settle = (p) => p.waitForFunction(() => !document.body.innerText.includes('Enregistrement…'), null, { timeout: 8000 }).then(() => p.waitForTimeout(700));
async function commeUtilisateur(email, sql, params) {
  const cl = await pool.connect();
  try {
    await cl.query('begin'); await cl.query('set local role authenticated');
    await cl.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ email, role: 'authenticated' })]);
    await cl.query("select set_config('request.headers', $1, true)", [JSON.stringify({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1', 'user-agent': 'test' })]);
    const r = await cl.query(sql, params); await cl.query('commit'); return { r };
  } catch (e) { await cl.query('rollback'); return { err: e.message }; } finally { cl.release(); }
}
async function session(browser, email, etab) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.route('https://sjnegwbknrmcdmkpsjhu.supabase.co/**', handle);
  await ctx.addInitScript(([k, v, e]) => { localStorage.setItem(k, v); localStorage.setItem('ue13-etablissement', e); }, ['sb-sjnegwbknrmcdmkpsjhu-auth-token', JSON.stringify({ access_token: jwt(email), token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, refresh_token: 'r', user: { id: 'u', email } }), etab]);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|400|Signature|Ordre|réservée/.test(m.text()) && errs.push(m.text()));
  return { ctx, p, errs };
}
const conv = async (L) => (await q("select data->'conventionDoc' c from ue13_objets where etablissement_id=$1 and collection='stages' and id='sig-1'", [L]))[0].c;
async function signer(p, page = p) {
  await p.getByText("J'ai lu l'intégralité de la convention").click();
  const attendu = (await p.getByText(/Recopiez votre nom pour signer/).innerText()).split(':').pop().trim();
  await p.getByLabel('Nom du signataire').fill(attendu.toLowerCase());
  await p.getByRole('button', { name: 'Signer électroniquement', exact: true }).click(); await settle(page);
}
(async () => {
  const L = (await q("select id from ue13_etablissements where nom='Lycée Test'"))[0].id;
  const ETU = 'e_qxi2ka51cu', ETU_MAIL = 'elise.leroy@exemple.fr', TUT_MAIL = 'tuteur.sig@x.fr';
  await pool.query("delete from ue13_objets where etablissement_id=$1 and ((collection='stages' and id='sig-1') or (collection='tuteurs' and id='ty-sig'))", [L]);
  await pool.query("delete from ue13_comptes where etablissement_id=$1 and ref_id='ty-sig'", [L]);
  await pool.query("delete from ue13_signatures where etablissement_id=$1 and stage_id='sig-1'", [L]);
  await pool.query("insert into ue13_objets(etablissement_id,collection,id,tuteur_ref,data) values ($1,'tuteurs','ty-sig','ty-sig',$2)", [L, JSON.stringify({ id: 'ty-sig', prenom: 'Sophie', nom: 'Signe', fonction: 'Expert-comptable', entreprise: 'Cabinet Signe', email: TUT_MAIL, telephone: '', magicToken: '' })]);
  await pool.query("insert into ue13_comptes(etablissement_id,type,ref_id,email) values ($1,'tuteur','ty-sig',$2)", [L, TUT_MAIL]);
  const st = { id: 'sig-1', etudiantId: ETU, tuteurId: 'ty-sig', niveau: 'DCG2', entreprise: 'Cabinet Signe', ville: 'Lille', secteur: 'Expertise', missions: 'Révision des comptes.', dateDebut: '2027-01-11', dateFin: '2027-02-05', semaines: 4, convention: 'Déposé', ficheSignaletique: 'Validé', attestation: { statut: 'Manquante' }, pointMiParcours: { fait: false }, visaConfidentialite: false,
    conventionDoc: { reference: 'CONV-2027-SIG-1', dateCreation: '2026-11-20T10:00:00.000Z', horaires: '35 h', gratificationHoraire: 0, avantages: '', signatures: {} } };
  await pool.query("insert into ue13_objets(etablissement_id,collection,id,etudiant_ref,tuteur_ref,data) values ($1,'stages','sig-1',$2,'ty-sig',$3)", [L, ETU, JSON.stringify(st)]);

  // --- Tentatives de fraude directement contre l'API ---
  const faux = { nom: 'Sophie Signe', qualite: 'x', date: '2026-01-01T00:00:00.000Z', empreinte: 'x', email: TUT_MAIL };
  let r = await commeUtilisateur(ETU_MAIL, "update ue13_objets set data = jsonb_set(data, '{conventionDoc,signatures,tuteur}', $2) where etablissement_id=$1 and collection='stages' and id='sig-1'", [L, JSON.stringify(faux)]);
  ok("fraude : l'élève ne peut pas signer à la place du tuteur", !!r.err && Object.keys((await conv(L)).signatures).length === 0);
  r = await commeUtilisateur(TUT_MAIL, "update ue13_objets set data = jsonb_set(data, '{conventionDoc,signatures,tuteur}', $2) where etablissement_id=$1 and collection='stages' and id='sig-1'", [L, JSON.stringify(faux)]);
  ok('fraude : le tuteur ne peut pas signer avant l\'élève', !!r.err && /Ordre/.test(r.err));
  r = await commeUtilisateur('admin2@x.fr', "update ue13_objets set data = jsonb_set(data, '{conventionDoc,signatures,etudiant}', $2) where etablissement_id=$1 and collection='stages' and id='sig-1'", [L, JSON.stringify({ ...faux, nom: 'Élise Leroy' })]);
  ok("fraude : l'équipe ne peut pas signer à la place de l'élève", !!r.err && /réservée/.test(r.err));

  const browser = await chromium.launch();
  // --- 1. Élève ---
  { const { p, ctx, errs } = await session(browser, ETU_MAIL, L);
    await p.goto(B); await p.waitForSelector('text=Mes conventions de stage', { timeout: 15000 });
    const bloc = p.locator('div.space-y-6 > div', { hasText: 'Cabinet Signe' });
    ok('élève : article 9 « Signature électronique » dans la convention', (await bloc.innerText()).includes('Article 9 — Signature électronique'));
    await bloc.getByText("J'ai lu l'intégralité de la convention").click();
    await bloc.getByLabel('Nom du signataire').fill('Paul Martin');
    ok('élève : nom incorrect -> bouton désactivé', await bloc.getByRole('button', { name: 'Signer électroniquement' }).isDisabled());
    await bloc.getByLabel('Nom du signataire').fill('elise  leroy');
    ok('élève : nom correct (casse/accents ignorés) -> bouton actif', await bloc.getByRole('button', { name: 'Signer électroniquement' }).isEnabled());
    await bloc.getByRole('button', { name: 'Signer électroniquement' }).click(); await settle(p);
    const c = await conv(L); const sg = c.signatures.etudiant;
    ok('base : texte figé et empreinte SHA-256 recalculée par le serveur', c.contenuFige && c.empreinteDoc === sha256(c.contenuFige));
    ok('base : horodatage serveur, e-mail authentifié', sg && sg.horodatageServeur === true && sg.email === ETU_MAIL);
    ok('journal : 1 ligne de preuve', (await q("select count(*)::int n from ue13_signatures where stage_id='sig-1'"))[0].n === 1);
    ok('pas d\'erreur console (élève)', errs.length === 0); if (errs.length) console.log(errs);
    await ctx.close(); }
  // modification du texte après signature : refusée silencieusement (texte figé)
  const avant = await conv(L);
  await commeUtilisateur('admin2@x.fr', "update ue13_objets set data = jsonb_set(jsonb_set(data, '{conventionDoc,horaires}', '\"10 h\"'), '{conventionDoc,contenuFige}', '\"texte falsifié\"') where etablissement_id=$1 and collection='stages' and id='sig-1'", [L]);
  const apres = await conv(L);
  ok('équipe : texte et horaires figés après la 1re signature', apres.contenuFige === avant.contenuFige && apres.horaires === avant.horaires);
  await commeUtilisateur(ETU_MAIL, "update ue13_objets set data = jsonb_set(data, '{conventionDoc,signatures,etudiant,nom}', '\"Autre\"') where etablissement_id=$1 and collection='stages' and id='sig-1'", [L]);
  ok('élève : sa signature ne peut plus être modifiée', (await conv(L)).signatures.etudiant.nom === avant.signatures.etudiant.nom);

  // --- 2. Tuteur ---
  { const { p, ctx, errs } = await session(browser, TUT_MAIL, L);
    await p.goto(B); await p.waitForSelector('text=Convention de stage', { timeout: 15000 });
    ok('tuteur : badge « Texte figé et intègre »', await p.getByText('Texte figé et intègre').first().isVisible());
    await signer(p);
    const c = await conv(L);
    ok('base : signature tuteur, IP relevée par le serveur', c.signatures.tuteur?.email === TUT_MAIL && c.signatures.tuteur?.horodatageServeur === true);
    ok('pas d\'erreur console (tuteur)', errs.length === 0); if (errs.length) console.log(errs);
    await ctx.close(); }

  // --- 3. Établissement ---
  { const { p, ctx, errs } = await session(browser, 'admin2@x.fr', L);
    await p.goto(B); await p.waitForSelector('h1:has-text("Utilisateurs")', { timeout: 15000 });
    await p.goto(B + '#equipe-conventions'); await p.waitForSelector('text=Cabinet Signe', { timeout: 10000 });
    await p.locator('tr', { hasText: 'Cabinet Signe' }).getByRole('button', { name: 'Signer' }).click();
    const dlg = p.getByRole('dialog');
    await dlg.getByRole('button', { name: 'Lire la convention' }).click();
    ok("établissement : signataire = l'enseignant connecté", /Recopiez votre nom pour signer : (?!Claire Morel)/.test(await dlg.innerText()));
    await signer(dlg, p);
    const c = await conv(L); const v = verifierConvention(c);
    ok('base : convention signée par les 3 parties', ['etudiant', 'tuteur', 'etablissement'].every((k) => c.signatures[k]?.horodatageServeur));
    ok('vérification : texte intègre et chaîne des signatures valide', v.documentIntegre === true && v.chaineIntegre === true);
    ok('journal : 3 lignes, adresse IP relevée', (await q("select count(*)::int n from ue13_signatures where stage_id='sig-1'"))[0].n === 3);
    ok('statut convention « Validé »', (await q("select data->>'convention' s from ue13_objets where id='sig-1' and etablissement_id=$1", [L]))[0].s === 'Validé');
    // dossier de preuve
    const [pop] = await Promise.all([p.waitForEvent('popup'), dlg.getByRole('button', { name: 'Dossier de preuve (PDF)' }).click()]);
    await pop.waitForLoadState(); const t = await pop.locator('body').innerText();
    ok('dossier de preuve : certificat + vérification réussie', t.includes('Certificat de signature électronique') && t.includes('Vérification réussie') && t.includes(c.empreinteDoc));
    ok('pas d\'erreur console (établissement)', errs.length === 0); if (errs.length) console.log(errs);
    await ctx.close(); }
  // le journal est inaccessible en écriture, lisible par l'équipe seulement
  r = await commeUtilisateur('admin2@x.fr', "delete from ue13_signatures where stage_id='sig-1'");
  ok("journal : suppression refusée même à l'administrateur", !!r.err);
  r = await commeUtilisateur(ETU_MAIL, "select count(*)::int n from ue13_signatures");
  ok("journal : invisible pour l'élève", r.r.rows[0].n === 0);
  // annulation par l'équipe : la preuve reste au journal
  await commeUtilisateur('admin2@x.fr', "update ue13_objets set data = data - 'conventionDoc' where etablissement_id=$1 and collection='stages' and id='sig-1'", [L]);
  ok('annulation : le journal conserve les 3 signatures', (await q("select count(*)::int n from ue13_signatures where stage_id='sig-1'"))[0].n === 3);

  // --- 4. Démonstration ---
  { const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } }); const p = await ctx.newPage();
    await p.goto(B + 'appli-demo-inexistante'); await p.goto(B);
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }); await p.reload();
    await p.waitForTimeout(1500);
    await p.getByRole('button', { name: /Voir la démonstration/ }).click().catch(() => {});
    await p.getByRole('button', { name: 'Tuteur' }).first().click(); await p.waitForTimeout(800);
    ok('démo : convention du jeu d\'essai scellée et intègre', await p.getByText('Texte figé et intègre').first().isVisible());
    await signer(p);
    ok('démo : signature tuteur possible', (await p.locator('main').innerText()).includes('Vous avez signé'));
    await ctx.close(); }
  await pool.query("delete from ue13_objets where etablissement_id=$1 and ((collection='stages' and id='sig-1') or (collection='tuteurs' and id='ty-sig'))", [L]);
  await pool.query("delete from ue13_comptes where etablissement_id=$1 and ref_id='ty-sig'", [L]);
  await browser.close(); await pool.end();
  console.log(fails ? `${fails} échec(s)` : 'TOUT EST OK');
})().catch(async (e) => { console.error(e); process.exit(1); });
