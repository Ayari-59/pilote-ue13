// Paramétrage des règles du diplôme (référentiel plateforme + dérogations de l'établissement), sur la vraie pile.
// Base vierge (installation-complete.sql, qui inclut neon/30-parametrage.sql), serveur en mode connecté.
const { chromium } = require('playwright');
const { pool, connecter, B } = require('./reel');
const q = async (sql, p) => (await pool.query(sql, p)).rows;
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
const SORTIE = process.env.CAPTURES || '/var/tmp/e2e';

async function session(browser, email, vp = { width: 1440, height: 950 }) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2 });
  await connecter(ctx, email);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('dialog', (d) => d.accept());
  return { ctx, p, errs };
}
const settle = (p) => p.waitForFunction(() => !document.body.innerText.includes('Enregistrement…'), null, { timeout: 8000 }).then(() => p.waitForTimeout(500));
/** Un utilisateur connecté (rôle applicatif + identité), comme le fait /api/db */
async function commeUtilisateur(email, sql, params) {
  const c = await pool.connect();
  try {
    await c.query('begin'); await c.query('set local role ue13_app');
    await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ email })]);
    const r = await c.query(sql, params); await c.query('commit'); return r.rowCount;
  } catch (e) { await c.query('rollback'); return 'refus: ' + e.message; } finally { c.release(); }
}

(async () => {
  const browser = await chromium.launch();

  // 1. La plateforme met à jour le référentiel (gratification 2027)
  { const { p, ctx, errs } = await session(browser, 'ayamdi@gmail.com');
    await p.goto(B + 'plateforme'); await p.waitForSelector('text=Référentiel des règles du diplôme', { timeout: 15000 });
    await p.getByRole('button', { name: 'Afficher et modifier' }).click();
    await p.getByLabel('Gratification minimale').fill('4.62');
    await p.getByLabel('Année du montant').fill('2027');
    await p.getByRole('button', { name: 'Enregistrer le référentiel' }).click(); await p.waitForTimeout(800);
    const r = (await q("select regles, maj_par from ue13_referentiel where id='national'"))[0];
    ok('référentiel enregistré (seulement les valeurs modifiées)', r.regles.gratificationHoraireMin === 4.62 && r.regles.gratificationAnnee === 2027 && Object.keys(r.regles).length === 2);
    ok('référentiel horodaté avec son auteur', r.maj_par === 'ayamdi@gmail.com');
    await p.screenshot({ path: SORTIE + '/plateforme-referentiel.png', fullPage: true });
    ok('pas d\'erreur console (plateforme)', errs.length === 0); if (errs.length) console.log(errs);
    await ctx.close(); }

  // 2. L'administrateur de l'établissement adapte une règle, avec un motif
  { const { p, ctx, errs } = await session(browser, 'ayamdi@gmail.com');
    await p.goto(B + 'admin/reglages'); await p.waitForSelector('h1:has-text("Réglages de l\'établissement")', { timeout: 15000 });
    await p.getByRole('button', { name: 'Règles du diplôme', exact: true }).click(); await p.waitForTimeout(300);
    const grat = p.getByLabel('Gratification minimale (€ par heure)');
    ok('gratification : valeur du référentiel de la plateforme', (await grat.inputValue()) === '4.62');
    ok('gratification : non modifiable par l\'établissement', await grat.isDisabled());
    const total = p.getByLabel('Développement (trois parties) (pages max.)');
    await total.fill('45'); await total.press('Enter'); await settle(p);
    await p.getByLabel('Motif de l\'écart : Développement (trois parties)').fill('Expérimentation validée en conseil pédagogique');
    await p.getByLabel('Motif de l\'écart : Développement (trois parties)').press('Enter'); await settle(p);
    const dcg1 = p.getByLabel('Stage de DCG 1 (semaines)');
    await dcg1.fill('4'); await dcg1.press('Enter'); await settle(p);
    const body = await p.locator('main').innerText();
    ok('écart au texte officiel signalé', body.includes('Écart au texte officiel'));
    ok('choix local signalé', body.includes("Choix de l'établissement"));
    ok('2 règles propres comptées', body.includes('2 règle(s) propres'));
    await p.screenshot({ path: SORTIE + '/reglages-regles.png', fullPage: true });

    const conf = (await q("select data from ue13_objets where etablissement_id='principal' and collection='config'"))[0].data;
    ok('dérogation enregistrée dans les paramètres', conf.parametres.derogations.pagesMaxTotal.valeur === 45 && conf.parametres.derogations.pagesMaxTotal.motif.startsWith('Expérimentation'));
    const der = (await q("select derogations from ue13_etablissements where id='principal'"))[0].derogations;
    ok('écarts recopiés pour la plateforme', der.pagesMaxTotal?.valeur === 45 && der.pagesMaxTotal?.reference === 40 && der.semainesDCG1?.valeur === 4);

    // la règle s'applique partout : plan du rapport, périodes de stage
    await p.goto(B + 'equipe/rapport'); await p.waitForTimeout(800);
    await p.getByRole('button', { name: 'Modifier le plan' }).click();
    await p.waitForTimeout(400);
    ok('plan du rapport : 45 pages appliquées', (await p.locator('main').innerText()).includes('45 p. maximum'));
    await p.goto(B + 'admin/reglages#calendrier'); await p.waitForTimeout(800);
    ok('périodes de stage : DCG 1 sur 4 semaines', (await p.locator('main').innerText()).includes('Stage DCG 1 · 4 semaines'));

    // incohérence : Partie 3 minimum > maximum
    await p.goto(B + 'admin/reglages'); await p.waitForTimeout(600);
    await p.getByRole('button', { name: 'Règles du diplôme', exact: true }).click(); await p.waitForTimeout(300);
    const p3 = p.getByLabel('Partie 3, minimum (pages)'); await p3.fill('35'); await p3.press('Enter'); await settle(p);
    ok('incohérence détectée', (await p.locator('main').innerText()).includes('minimum supérieur à son maximum'));
    await p.getByRole('button', { name: 'Revenir au référentiel : Partie 3, minimum' }).click(); await settle(p);
    ok('retour au référentiel', !(await p.locator('main').innerText()).includes('minimum supérieur à son maximum'));
    const der2 = (await q("select derogations from ue13_etablissements where id='principal'"))[0].derogations;
    ok('retour au référentiel recopié', !der2.pagesMinP3 && der2.pagesMaxTotal?.valeur === 45);
    ok('pas d\'erreur console (réglages)', errs.length === 0); if (errs.length) console.log(errs);
    await ctx.close(); }

  // 3. La console plateforme affiche les écarts de l'établissement
  { const { p, ctx, errs } = await session(browser, 'ayamdi@gmail.com');
    await p.goto(B + 'plateforme'); await p.waitForSelector('text=propres à l\'établissement', { timeout: 15000 });
    const t = await p.locator('main').innerText();
    ok('plateforme : écart et motif visibles', t.includes('45 pages max. (référentiel : 40)') && t.includes('Expérimentation validée'));
    await p.locator('text=propres à l\'établissement').scrollIntoViewIfNeeded();
    await p.screenshot({ path: SORTIE + '/plateforme-ecarts.png', fullPage: true });
    ok('pas d\'erreur console (plateforme, écarts)', errs.length === 0); if (errs.length) console.log(errs);
    await ctx.close(); }

  // 4. Droits : seul l'administrateur de la plateforme modifie le référentiel
  await q("insert into ue13_comptes (etablissement_id, type, ref_id, email, actif, admin) values ('principal','enseignant','t_prof','prof@x.fr',true,false) on conflict do nothing");
  const r1 = await commeUtilisateur('prof@x.fr', "update ue13_referentiel set regles='{\"semainesMinimum\":2}' where id='national'");
  ok('enseignant : référentiel non modifiable', r1 === 0);
  const r2 = await commeUtilisateur('prof@x.fr', "select 1 from ue13_referentiel");
  ok('enseignant : référentiel lisible', r2 === 1);
  const r3 = await commeUtilisateur('prof@x.fr', "update ue13_etablissements set derogations='{}' where id='principal'");
  ok('enseignant non administrateur : écarts non modifiables', r3 === 0);

  await browser.close(); await pool.end();
  console.log(echecs ? `${echecs} échec(s)` : 'Tous les contrôles passent');
  process.exit(echecs ? 1 : 0);
})();
