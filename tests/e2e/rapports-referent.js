// Un seul enseignant (par exemple celui de l'UE 13) reçoit tous les rapports dans son Nuage, quel que
// soit le tuteur pédagogique de l'élève ; dossiers « Rapports de stage » créés dès la liaison du Nuage.
// Même serveur que dossiers-devoirs.js (faux Google / Microsoft / Nuage), base vierge.
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const { pool, connecter, B } = require('./reel');
const IMP = __dirname + '/fixtures';
const C = process.env.CAPTURES || '/var/tmp/e2e/';
const FAUX = process.env.FAUX_CLOUD_ETAT || '/var/tmp/e2e/faux-cloud.json';
const q = async (sql, p) => (await pool.query(sql, p)).rows;
let echecs = 0; const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
const nuage = () => JSON.parse(readFileSync(FAUX, 'utf8')).nuage;

async function session(browser, email) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  await connecter(ctx, email);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  return { ctx, p, errs };
}
const settle = (p) => p.waitForFunction(() => !document.body.innerText.includes('Enregistrement…'), null, { timeout: 8000 }).then(() => p.waitForTimeout(400));
const reglage = async () => (await q("select data->'parametres'->'rapports' as r from ue13_objets where collection = 'config' and id = 'general'"))[0]?.r ?? null;
const R3 = '/SupStage/DCG 3 — 2026-2027/Rapports de stage';

(async () => {
  const browser = await chromium.launch();
  const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(300 * 1024, 7)]);

  // 0. Élèves importés ; Hugo PETIT (DCG 3) suivi par un AUTRE enseignant, qui n'a rien relié
  const prof = await session(browser, 'ayamdi@gmail.com');
  const { p } = prof;
  await p.goto(B); await p.waitForSelector('h1:has-text("Utilisateurs")', { timeout: 15000 });
  await p.goto(B + 'admin/import'); await p.waitForSelector('input[type=file]', { state: 'attached' });
  await p.locator('input[type=file]').setInputFiles(IMP + '/eleves.csv'); await p.waitForTimeout(600);
  await p.getByRole('button', { name: /^Importer \d/ }).click(); await settle(p);
  await pool.query(`insert into ue13_objets (etablissement_id, collection, id, data) values ('principal', 'enseignants', 'ens2',
    '{"id":"ens2","prenom":"Claire","nom":"DURAND","email":"claire.durand@exemple.fr","fonction":"Enseignant technique","specialites":[],"heuresUE13":0,"capaciteTutorat":10}')`);
  await pool.query("update ue13_objets set data = jsonb_set(data, '{tuteurPedagogiqueId}', '\"ens2\"') where collection = 'etudiants' and data->>'email' = 'hugo.petit@etu.exemple.fr'");

  // 1. Réglage : un seul enseignant reçoit tous les rapports
  await p.goto(B + 'admin/reglages'); await p.waitForSelector('text=Destinataire des rapports de stage', { timeout: 15000 });
  const carte = p.locator('section, div').filter({ has: p.locator('text=Destinataire des rapports de stage') }).last();
  ok('par défaut : tuteur pédagogique de chaque élève', await p.getByRole('radio', { name: /tuteur pédagogique de chaque élève/ }).isChecked() && (await reglage()) === null);
  await p.getByRole('radio', { name: /Un seul enseignant reçoit tous les rapports/ }).check(); await settle(p);
  await p.getByLabel('Enseignant qui reçoit les rapports').selectOption('admin1'); await settle(p);
  const rg = await reglage();
  ok('réglage enregistré : référent = enseignant connecté (admin1)', rg?.destinataire === 'referent' && rg?.referentId === 'admin1');
  await p.getByRole('button', { name: 'Créer les dossiers maintenant' }).click();
  await p.waitForSelector('text=pas encore relié', { timeout: 10000 });
  ok('avant la liaison : création refusée avec une explication claire', true);
  await p.waitForTimeout(800); await p.getByText('Destinataire des rapports de stage').scrollIntoViewIfNeeded();
  await p.screenshot({ path: C + 'rapports-referent-1-reglage.png' });

  // 2. Le référent relie son Nuage : dossiers « Rapports de stage » créés aussitôt
  await p.goto(B + 'equipe/cours'); await p.waitForSelector('text=Relier mon Nuage', { timeout: 15000 });
  await p.getByRole('button', { name: 'Relier mon Nuage' }).click();
  const f = p.getByRole('form', { name: 'Relier mon Nuage' });
  await f.getByLabel('Adresse de votre Nuage').fill('https://nuage03.apps.education.fr');
  await f.getByLabel('Nom d\'utilisateur').fill('prof.nuage');
  await f.getByLabel(/Mot de passe/).fill('app-pass-123');
  await f.getByRole('button', { name: 'Relier mon Nuage' }).click();
  await p.waitForSelector('text=Dépôt des devoirs dans votre Nuage', { timeout: 15000 });
  const d = nuage().dossiers;
  ok('dès la liaison : « DCG 2 — 2026-2027 › Rapports de stage » créé', d.includes('/SupStage/DCG 2 — 2026-2027/Rapports de stage'));
  ok('dès la liaison : « DCG 3 — 2026-2027 › Rapports de stage » créé', d.includes(R3));

  // Bouton : recrée sans erreur (dossiers déjà là) et donne les liens
  await p.goto(B + 'admin/reglages'); await p.waitForSelector('text=Destinataire des rapports de stage', { timeout: 15000 });
  await p.getByRole('button', { name: 'Créer les dossiers maintenant' }).click();
  await p.waitForSelector('a:has-text("DCG 3 › Rapports de stage")', { timeout: 10000 });
  const href = await p.locator('a:has-text("DCG 3 › Rapports de stage")').getAttribute('href');
  ok('bouton : liens vers les dossiers du Nuage', href === 'https://nuage03.apps.education.fr/apps/files/?dir=' + encodeURIComponent(R3));
  await p.waitForTimeout(800); await p.getByText('Destinataire des rapports de stage').scrollIntoViewIfNeeded();
  await p.screenshot({ path: C + 'rapports-referent-2-dossiers.png' });

  // 3. Élève suivi par un autre tuteur : son rapport part quand même dans le Nuage du référent
  const eleve = await session(browser, 'hugo.petit@etu.exemple.fr');
  const pe = eleve.p;
  const cib = await (await eleve.ctx.request.get(B + 'api/rapports/cible?etab=principal')).json();
  ok('cible du rapport : Nuage du référent (pas le tuteur pédagogique)', cib.service === 'nuage' && /Administrateur/.test(cib.tuteur));
  await pe.goto(B + 'etudiant/rapport'); await pe.waitForSelector('#depot-rapport', { timeout: 15000 });
  await pe.waitForSelector('text=envoyé directement dans le', { timeout: 10000 });
  const c = pe.locator('#depot-rapport');
  ok('élève : envoi annoncé dans le Nuage du référent', (await c.innerText()).includes('Nuage de Administrateur'));
  await c.locator('select').first().selectOption('V1');
  await c.locator('input[type=file]').setInputFiles({ name: 'rapport.pdf', mimeType: 'application/pdf', buffer: pdf });
  await pe.waitForTimeout(400);
  await c.getByRole('button', { name: 'Déposer la version V1' }).click();
  await pe.waitForSelector('#depot-rapport table >> text=PETIT Hugo — V1.pdf', { timeout: 30000 }); await settle(pe);
  const n = nuage();
  ok('fichier dans le Nuage du référent : Rapports de stage › PETIT Hugo — V1.pdf', n.fichiers[R3 + '/PETIT Hugo — V1.pdf'] === pdf.length);
  const r = (await q('select * from ue13_rapports_cloud'))[0];
  ok('déposé au nom du référent', r?.proprietaire === 'ayamdi@gmail.com' && r?.service === 'nuage');
  await pe.waitForTimeout(1500); await c.screenshot({ path: C + 'rapports-referent-3-eleve.png' });
  ok('pas d\'erreur console (élève)', eleve.errs.length === 0); if (eleve.errs.length) console.log(eleve.errs);

  // 4. Le référent ouvre le rapport depuis SupStage
  const etu = (await q("select data from ue13_objets where collection = 'etudiants' and data->>'email' = 'hugo.petit@etu.exemple.fr'"))[0].data;
  const v1 = etu.rapport.versions.find((v) => v.label === 'V1');
  const lp = await prof.ctx.request.get(B + v1.lien.replace(/^\//, ''));
  ok('référent : rapport servi par SupStage depuis son Nuage', lp.ok() && (await lp.body()).length === pdf.length);

  // 5. Retour au réglage par défaut : le rapport suit de nouveau le tuteur pédagogique (rien relié → SupStage)
  await p.getByRole('radio', { name: /tuteur pédagogique de chaque élève/ }).check(); await settle(p);
  ok('réglage par défaut rétabli', (await reglage()) === null);
  const cib2 = await (await eleve.ctx.request.get(B + 'api/rapports/cible?etab=principal')).json();
  ok('sans référent : tuteur pédagogique sans Drive → dépôt dans SupStage', cib2.service === null);
  ok('pas d\'erreur console (enseignant)', prof.errs.length === 0); if (prof.errs.length) console.log(prof.errs);

  await browser.close(); await pool.end();
  console.log(echecs ? `${echecs} échec(s)` : 'Tous les contrôles passent'); process.exit(echecs ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
