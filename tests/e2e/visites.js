process.env.DB = 'mt';
const { chromium } = require('playwright');
const { handle, jwt, pool } = require('./mock');
const B = 'http://localhost:8080/';
const q = async (sql, p) => (await pool.query(sql, p)).rows;
const ok = (l, c) => console.log((c ? 'OK  ' : 'FAIL') + ' ' + l);
const settle = (p) => p.waitForFunction(() => !document.body.innerText.includes('Enregistrement…'), null, { timeout: 8000 }).then(() => p.waitForTimeout(500));
async function session(browser, email, etab) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.route('https://sjnegwbknrmcdmkpsjhu.supabase.co/**', handle);
  await ctx.addInitScript(([k, v, e]) => { localStorage.setItem(k, v); localStorage.setItem('ue13-etablissement', e); }, ['sb-sjnegwbknrmcdmkpsjhu-auth-token', JSON.stringify({ access_token: jwt(email), token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, refresh_token: 'r', user: { id: 'u', email } }), etab]);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  return { ctx, p, errs };
}
(async () => {
  const L = (await q("select id from ue13_etablissements where nom='Lycée Test'"))[0].id;
  await pool.query("delete from ue13_objets where etablissement_id=$1 and collection in ('stages') and id like 'vst-%'", [L]);
  await pool.query("delete from ue13_objets where etablissement_id=$1 and collection='enseignants' and id like 'ens-v%'", [L]);
  await pool.query("delete from ue13_comptes where etablissement_id=$1 and ref_id like 'ens-v%'", [L]);
  const admin = (await q("select ref_id from ue13_comptes where etablissement_id=$1 and email='admin2@x.fr'", [L]))[0].ref_id;
  for (const [id, prenom, nom, email] of [['ens-v1', 'Paul', 'Visiteur', 'paul.v@x.fr'], ['ens-v2', 'Rita', 'Route', 'rita.r@x.fr']]) {
    await pool.query("insert into ue13_objets(etablissement_id,collection,id,data) values ($1,'enseignants',$2,$3)", [L, id, JSON.stringify({ id, prenom, nom, email, fonction: 'Enseignant technique', specialites: ['UE 9'], heuresUE13: 0, capaciteTutorat: 4 })]);
    await pool.query("insert into ue13_comptes(etablissement_id,type,ref_id,email) values ($1,'enseignant',$2,$3)", [L, id, email]);
  }
  const eleves = (await q("select id, data from ue13_objets where etablissement_id=$1 and collection='etudiants' order by id limit 4", [L]));
  await pool.query("update ue13_objets set data = data - 'tuteurPedagogiqueId' where etablissement_id=$1 and collection='etudiants' and data->>'tuteurPedagogiqueId' like 'ens-v%'", [L]);
  // l'élève 0 a Rita comme tuteur pédagogique
  await pool.query("update ue13_objets set data = jsonb_set(data,'{tuteurPedagogiqueId}','\"ens-v2\"') where etablissement_id=$1 and id=$2", [L, eleves[0].id]);
  const villes = ['Lille', 'Roubaix', 'Roubaix', 'Arras'];
  for (let i = 0; i < 4; i++) {
    const st = { id: `vst-${i}`, etudiantId: eleves[i].id, niveau: i < 2 ? 'DCG1' : 'DCG2', entreprise: `Cabinet V${i}`, ville: villes[i], secteur: 'Expertise', missions: 'Révision', dateDebut: `2027-0${i + 1}-11`, dateFin: `2027-0${i + 2}-05`, semaines: 4, convention: 'Validé', ficheSignaletique: 'Validé', attestation: { statut: 'Manquante' }, pointMiParcours: { fait: false }, visaConfidentialite: false };
    await pool.query("insert into ue13_objets(etablissement_id,collection,id,etudiant_ref,data) values ($1,'stages',$2,$3,$4)", [L, st.id, eleves[i].id, JSON.stringify(st)]);
  }
  const browser = await chromium.launch();
  { const { p, ctx, errs } = await session(browser, 'admin2@x.fr', L);
    await p.goto(B); await p.waitForSelector('h1:has-text("Utilisateurs")', { timeout: 10000 });
    await p.goto(B + '#equipe-visites'); await p.waitForSelector('h1:has-text("Visites de stage")', { timeout: 10000 });
    ok('menu « Visites de stage » présent', (await p.locator('aside').first().innerText()).includes('Visites de stage'));
    ok('4 stages à visiter (DCG 1 et DCG 2)', /Stages à visiter\s*4/i.test(await p.locator('main').innerText()));
    await p.getByRole('button', { name: /Répartition automatique \(4\)/ }).click();
    const ap = await p.getByRole('dialog').innerText();
    ok('aperçu : tuteur pédagogique prioritaire', ap.includes("Tuteur pédagogique de l'élève") || ap.includes("Tuteur pédagogique de l'étudiant"));
    ok('aperçu : déplacements regroupés par ville', ap.includes('Roubaix (déplacement regroupé)'));
    await p.getByRole('button', { name: /Appliquer 4/ }).click(); await settle(p);
    const v = await q("select id, data->'visite'->>'enseignantId' e from ue13_objets where etablissement_id=$1 and id like 'vst-%' order by id", [L]);
    ok('4 visites attribuées en base', v.every((x) => x.e));
    ok('élève avec tuteur pédagogique : visite confiée à son tuteur', v[0].e === 'ens-v2');
    ok('deux stages à Roubaix : même professeur', v[1].e === v[2].e);
    const charges = ['ens-v1', 'ens-v2', admin].map((id) => v.filter((x) => x.e === id).length);
    ok('répartition équilibrée (écart ≤ 1)', Math.max(...charges) - Math.min(...charges) <= 1);
    // planification
    const ligne = p.locator('tr', { hasText: 'Cabinet V3' });
    await ligne.getByLabel('Date de visite').fill('2027-04-20'); await settle(p);
    ok('date saisie : visite « Planifiée »', (await q("select data->'visite'->>'statut' s from ue13_objets where etablissement_id=$1 and id='vst-3'", [L]))[0].s === 'Planifiée');
    // consignes modifiées
    await p.getByRole('button', { name: 'Modifier' }).click();
    await p.getByLabel('Titre de la consigne 1').fill('Préparer la visite (lycée)'); await p.getByRole('button', { name: 'Enregistrer' }).click(); await settle(p);
    const cfg = await q("select data from ue13_objets where etablissement_id=$1 and collection='config'", [L]);
    ok('consignes personnalisées enregistrées', JSON.stringify(cfg).includes('Préparer la visite (lycée)'));
    // compte rendu
    await ligne.getByRole('button', { name: 'Fiche de visite' }).click();
    const modale = p.getByRole('dialog');
    ok('fiche : consignes affichées', (await modale.innerText()).includes('Préparer la visite (lycée)'));
    await modale.getByLabel('Personnes rencontrées *').fill('M. Tuteur, expert-comptable');
    await modale.getByPlaceholder("Tâches réellement confiées").fill('Révision des comptes fournisseurs, autonomie correcte');
    await modale.getByLabel(/Alerte : situation/).click();
    await p.screenshot({ path: '/var/tmp/e2e/visite-fiche.png' });
    await modale.getByRole('button', { name: 'Enregistrer le compte rendu' }).click(); await settle(p);
    const d = (await q("select data->'visite' v from ue13_objets where etablissement_id=$1 and id='vst-3'", [L]))[0].v;
    ok('compte rendu enregistré, visite « Effectuée »', d.statut === 'Effectuée' && d.compteRendu.missionsObservees.includes('fournisseurs') && d.compteRendu.alerte === true);
    await p.keyboard.press('Escape');
    ok('alerte visible dans le tableau', /Alertes\s*1/i.test(await p.locator('main').innerText()));
    await p.screenshot({ path: '/var/tmp/e2e/visites.png', fullPage: true });
    ok('pas d\'erreur console (équipe)', errs.length === 0); if (errs.length) console.log(errs);
    await ctx.close(); }
  // élève : voit la visite, ne peut pas modifier le compte rendu
  const em = (await q("select email from ue13_comptes where etablissement_id=$1 and ref_id=$2", [L, eleves[3].id]))[0]?.email;
  if (em && !em.endsWith('a-completer.fr')) {
    const { p, ctx } = await session(browser, em, L);
    await p.goto(B + '#etudiant'); await p.waitForSelector('text=Mes stages', { timeout: 10000 });
    ok('élève : visite affichée', (await p.locator('main').innerText()).includes("Visite de l'établissement"));
    await ctx.close();
  } else console.log('     (élève 3 sans e-mail réel : vérification portail élève ignorée)');
  const r = await pool.connect(); await r.query('begin'); await r.query('set local role authenticated');
  await r.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ email: em || 'x' })]);
  try { await r.query(`update ue13_objets set data = jsonb_set(data,'{visite,compteRendu,alerte}','false') where etablissement_id=$1 and id='vst-3'`, [L]); } catch (e) {}
  await r.query('commit'); r.release();
  ok('élève : compte rendu non modifiable (protection en base)', (await q("select data->'visite'->'compteRendu'->>'alerte' a from ue13_objets where etablissement_id=$1 and id='vst-3'", [L]))[0].a === 'true');
  await browser.close(); await pool.end();
})().catch((e) => { console.error(e); process.exit(1); });
