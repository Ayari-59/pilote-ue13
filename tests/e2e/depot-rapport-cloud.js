// Rapport de stage déposé dans le Google Drive du tuteur pédagogique, au nom de celui-ci (comme les devoirs).
// Pile réelle (Next.js + PostgreSQL) avec le faux Google / Microsoft / Nuage, lancée comme pour
// dossiers-devoirs.js (NODE_OPTIONS="--require tests/e2e/faux-cloud.js", GOOGLE_CLIENT_SECRET=gs,
// ONEDRIVE_CLIENT_SECRET=ms, construit avec NEXT_PUBLIC_MODE_CONNECTE=1 et les identifiants publics de test), base vierge.
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const { pool, connecter, B } = require('./reel');
const IMP = __dirname + '/fixtures';
const C = process.env.CAPTURES || '/var/tmp/e2e/';
const FAUX = process.env.FAUX_CLOUD_ETAT || '/var/tmp/e2e/faux-cloud.json';
const q = async (sql, p) => (await pool.query(sql, p)).rows;
let echecs = 0; const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
const cloud = () => JSON.parse(readFileSync(FAUX, 'utf8'));
const chemin = (els, id) => { const r = []; for (let x = els[id]; x; x = els[x.parent]) r.unshift(x.nom); return r.join(' › '); };

async function session(browser, email) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  await connecter(ctx, email);
  await ctx.route(/\/api\/cloud\/connexion/, async (r) => {
    const rep = await r.fetch({ maxRedirects: 0 });
    const u = new URL(rep.headers().location);
    if (!/google\.com|microsoftonline\.com/.test(u.hostname)) return r.fulfill({ response: rep });
    r.fulfill({ status: 302, headers: { location: `${B}api/cloud/retour?code=code-test&state=${encodeURIComponent(u.searchParams.get('state'))}`, 'set-cookie': rep.headers()['set-cookie'] } });
  });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  return { ctx, p, errs };
}
const settle = (p) => p.waitForFunction(() => !document.body.innerText.includes('Enregistrement…'), null, { timeout: 8000 }).then(() => p.waitForTimeout(400));

(async () => {
  const browser = await chromium.launch();
  const docx = Buffer.concat([readFileSync(IMP + '/rapport-fictif.docx'), Buffer.alloc(5 * 1024 * 1024, 7)]); // > 5 Mo : deux morceaux
  const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(200 * 1024, 7)]);

  // 1. Enseignant : import des élèves, Drive relié depuis « Rapports reçus »
  const prof = await session(browser, 'ayamdi@gmail.com');
  const { p } = prof;
  await p.goto(B); await p.waitForSelector('h1:has-text("Utilisateurs")', { timeout: 15000 });
  await p.goto(B + 'admin/import'); await p.waitForSelector('input[type=file]', { state: 'attached' });
  await p.locator('input[type=file]').setInputFiles(IMP + '/eleves.csv'); await p.waitForTimeout(600);
  await p.getByRole('button', { name: /^Importer \d/ }).click(); await settle(p);
  await pool.query("update ue13_etablissements set stockage = 'google_drive' where id = 'principal'");
  // Hugo PETIT (DCG 3) a pour tuteur pédagogique l'enseignant connecté (admin1)
  await pool.query("update ue13_objets set data = jsonb_set(data, '{tuteurPedagogiqueId}', '\"admin1\"') where collection = 'etudiants' and data->>'email' = 'hugo.petit@etu.exemple.fr'");
  await p.goto(B + 'equipe/rapport'); await p.waitForSelector('text=Recevoir aussi les rapports de vos tutorés dans votre Drive ?', { timeout: 15000 });
  ok('Rapports reçus : proposition de relier un Drive', true);
  await p.getByRole('button', { name: 'Relier mon Google Drive' }).click();
  await p.waitForSelector('text=Rapports de vos tutorés dans votre Google Drive', { timeout: 15000 });
  ok('retour sur Rapports reçus, Google Drive relié', p.url().includes('/equipe/rapport'));

  // 2. Élève : le rapport part dans le Drive du tuteur
  const eleve = await session(browser, 'hugo.petit@etu.exemple.fr');
  const pe = eleve.p;
  await pe.goto(B + 'etudiant/rapport'); await pe.waitForSelector('#depot-rapport', { timeout: 15000 });
  await pe.waitForSelector('text=envoyé directement dans le', { timeout: 10000 });
  const c = pe.locator('#depot-rapport');
  ok('élève : envoi annoncé dans le Google Drive de son tuteur', (await c.innerText()).includes('Google Drive de Administrateur UE 13'));
  ok('élève : pas de champ « lien de partage » (inutile)', (await c.getByPlaceholder('https://').count()) === 0);
  await c.locator('select').first().selectOption('V1');
  await c.locator('input[type=file]').setInputFiles({ name: 'mon rapport.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: docx });
  await pe.waitForTimeout(500);
  await c.getByRole('button', { name: 'Déposer la version V1' }).click();
  await pe.waitForSelector('#depot-rapport table >> text=PETIT Hugo — V1.docx', { timeout: 30000 }); await settle(pe);
  const r1 = (await q('select * from ue13_rapports_cloud'))[0];
  let els = cloud().elements;
  const f1 = r1 && els[r1.fichier_id];
  ok('fichier « PETIT Hugo — V1.docx » dans SupStage › DCG 3 — 2026-2027 › Rapports de stage', !!f1 && f1.nom === 'PETIT Hugo — V1.docx' && chemin(els, f1.parent) === 'SupStage › DCG 3 — 2026-2027 › Rapports de stage');
  ok('fichier complet (plus de 5 Mo, deux morceaux)', f1?.octets === docx.length);
  ok('déposé au nom du tuteur (propriétaire = son adresse SupStage)', r1?.proprietaire === 'ayamdi@gmail.com' && r1?.service === 'google_drive');
  const etu = (await q("select data from ue13_objets where collection = 'etudiants' and data->>'email' = 'hugo.petit@etu.exemple.fr'"))[0].data;
  const v1 = etu.rapport.versions.find((v) => v.label === 'V1');
  ok('version V1 enregistrée avec le lien SupStage vers le fichier', !!v1 && /\/api\/rapports\/fichier\?/.test(v1.lien || '') && !v1.chemin);
  await pe.waitForTimeout(4000); await c.screenshot({ path: C + '8-etudiant-drive-tuteur.png' });
  const lu = await eleve.ctx.request.get(B + v1.lien.replace(/^\//, ''));
  ok('l\'élève rouvre son rapport', lu.ok() && (await lu.body()).length === docx.length);

  // Nouvelle V1 en PDF : remplace l'ancienne, mise à la corbeille
  await c.locator('select').first().selectOption('V1');
  await c.locator('input[type=file]').setInputFiles({ name: 'rapport.pdf', mimeType: 'application/pdf', buffer: pdf });
  await pe.waitForTimeout(400);
  await c.getByRole('button', { name: 'Déposer la version V1' }).click();
  await pe.waitForSelector('#depot-rapport table >> text=PETIT Hugo — V1.pdf', { timeout: 30000 }); await settle(pe);
  els = cloud().elements;
  const r2 = (await q('select * from ue13_rapports_cloud'))[0];
  ok('nouvelle V1 : « PETIT Hugo — V1.pdf », l\'ancienne à la corbeille', els[r2.fichier_id]?.nom === 'PETIT Hugo — V1.pdf' && els[r1.fichier_id].corbeille === true);
  ok('définitive en Word refusée par le serveur', (await eleve.ctx.request.post(B + 'api/rapports/depot', { data: { etab: 'principal', version: 'Définitive', nom: 'x.docx', taille: 10 } })).status() === 415);
  ok('format refusé (.exe)', (await eleve.ctx.request.post(B + 'api/rapports/depot', { data: { etab: 'principal', version: 'V2', nom: 'x.exe', taille: 10 } })).status() === 415);
  ok('fichier trop lourd (25 Mo)', (await eleve.ctx.request.post(B + 'api/rapports/depot', { data: { etab: 'principal', version: 'V2', nom: 'x.pdf', taille: 25 * 1024 * 1024 } })).status() === 413);
  ok('pas d\'erreur console (élève)', eleve.errs.length === 0); if (eleve.errs.length) console.log(eleve.errs);

  // 3. Autre élève (tuteur sans Drive relié) : dépôt dans SupStage comme avant
  const autre = await session(browser, 'elise.leroy@exemple.fr');
  const cib = await (await autre.ctx.request.get(B + 'api/rapports/cible?etab=principal')).json();
  ok('élève dont le tuteur n\'a rien relié : pas de Drive (dépôt SupStage)', cib.service === null);
  ok('cet élève ne peut pas déposer dans un Drive', (await autre.ctx.request.post(B + 'api/rapports/depot', { data: { etab: 'principal', version: 'V1', nom: 'x.pdf', taille: 10 } })).status() === 409);
  ok('rapport d\'un camarade inaccessible', (await autre.ctx.request.get(B + v1.lien.replace(/^\//, ''))).status() === 403);
  ok('visiteur sans session : refusé', (await (await browser.newContext()).request.get(B + v1.lien.replace(/^\//, ''))).status() === 401);
  await autre.ctx.close();

  // 4. Enseignant : la version apparaît dans « Rapports reçus » et s'ouvre via SupStage
  await p.goto(B + 'equipe/rapport'); await p.waitForSelector('text=PETIT Hugo — V1.pdf', { timeout: 15000 });
  ok('Rapports reçus : V1 listée', true);
  const lp = await prof.ctx.request.get(B + v1.lien.replace(/^\//, ''));
  ok('enseignant : fichier servi par SupStage depuis son Drive', lp.ok() && (await lp.body()).length === pdf.length);
  await p.waitForTimeout(3000); await p.screenshot({ path: C + '7-enseignant-drive-relie.png' });
  ok('pas d\'erreur console (enseignant)', prof.errs.length === 0); if (prof.errs.length) console.log(prof.errs);

  await browser.close(); await pool.end();
  console.log(echecs ? `${echecs} échec(s)` : 'Tous les contrôles passent'); process.exit(echecs ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
