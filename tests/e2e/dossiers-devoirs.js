// Dossier Google Drive / OneDrive / Nuage par devoir : choix du service par l'enseignant parmi
// ceux autorisés par l'établissement, liaison du compte, création
// automatique du dossier, dépôt direct de l'élève (en plusieurs morceaux), consultation, droits.
// Pile réelle (Next.js + PostgreSQL) avec un faux Google / Microsoft chargé dans le serveur :
//   NODE_OPTIONS="--require tests/e2e/faux-cloud.js" GOOGLE_CLIENT_SECRET=gs ONEDRIVE_CLIENT_SECRET=ms next start -p 3013
// (construire avec NEXT_PUBLIC_MODE_CONNECTE=1, NEXT_PUBLIC_GOOGLE_CLIENT_ID=x, NEXT_PUBLIC_GOOGLE_API_KEY=test-key,
//  NEXT_PUBLIC_ONEDRIVE_CLIENT_ID=test-od), base vierge.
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

async function session(browser, email, mobile) {
  const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true } : { viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  await connecter(ctx, email);
  // Écrans d'autorisation Google / Microsoft simulés : retour immédiat vers SupStage avec un code
  // (Playwright n'intercepte pas la cible d'une redirection : on intercepte donc le départ)
  await ctx.route(/\/api\/cloud\/connexion/, async (r) => {
    const rep = await r.fetch({ maxRedirects: 0 });
    const u = new URL(rep.headers().location);
    if (!/google\.com|microsoftonline\.com/.test(u.hostname)) return r.fulfill({ response: rep });
    ok(`autorisation demandée avec le bon périmètre (${u.hostname})`, /drive\.file/.test(u.searchParams.get('scope')) || /Files\.ReadWrite\.AppFolder/.test(u.searchParams.get('scope')));
    ok('redirection vers /api/cloud/retour', u.searchParams.get('redirect_uri') === B + 'api/cloud/retour');
    r.fulfill({ status: 302, headers: { location: `${B}api/cloud/retour?code=code-test&state=${encodeURIComponent(u.searchParams.get('state'))}`, 'set-cookie': rep.headers()['set-cookie'] } });
  });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  return { ctx, p, errs };
}
const settle = (p) => p.waitForFunction(() => !document.body.innerText.includes('Enregistrement…'), null, { timeout: 8000 }).then(() => p.waitForTimeout(400));

async function nouvelleSeance(p, titre, consigne) {
  await p.getByRole('button', { name: 'Séance', exact: true }).first().click();
  const d = p.getByRole('dialog');
  await d.getByPlaceholder('ex. Le schéma de la communication').fill(titre);
  await d.locator('input[type=date]').first().fill('2027-01-12');
  await d.getByText('Demander un devoir pour cette séance').click();
  await d.getByLabel('Consigne du devoir').fill(consigne);
  await d.getByText('Visible par les élèves').click();
  return d;
}

(async () => {
  const browser = await chromium.launch();
  const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(5 * 1024 * 1024, 7)]); // 5 Mo : deux morceaux

  // 1. Administrateur (enseignant) : élèves, Google Drive choisi, liaison du compte
  const prof = await session(browser, 'ayamdi@gmail.com');
  let { p } = prof;
  await p.goto(B); await p.waitForSelector('h1:has-text("Utilisateurs")', { timeout: 15000 });
  await p.goto(B + 'admin/import'); await p.waitForSelector('input[type=file]', { state: 'attached' });
  await p.locator('input[type=file]').setInputFiles(IMP + '/eleves.csv'); await p.waitForTimeout(600);
  await p.getByRole('button', { name: /^Importer \d/ }).click(); await settle(p);
  await pool.query("update ue13_etablissements set stockage = 'google_drive' where id = 'principal'");
  await p.goto(B + 'equipe/cours'); await p.waitForSelector('text=Où voulez-vous recevoir les devoirs', { timeout: 10000 });
  ok('cours en ligne : plus de bandeau « Maquette »', !(await p.locator('main').innerText()).includes('Contenu d\'exemple'));
  const choixTxt = await p.locator('main').innerText();
  ok('choix proposé : Google Drive, OneDrive et Nuage (tous autorisés par défaut)', ['Relier mon Google Drive', 'Relier mon OneDrive', 'Relier mon Nuage'].every((x) => choixTxt.includes(x)));
  const cartes = p.getByRole('list', { name: 'Services de dépôt' }).locator('li');
  ok('Nuage apps.education.fr en premier, marqué « Recommandé » (même si les documents sont sur Google Drive)', (await cartes.first().innerText()).includes('Nuage') && (await cartes.first().innerText()).includes('Recommandé'));
  ok('Google Drive : pas de badge (le Nuage est le service recommandé)', !(await cartes.nth(1).innerText()).includes('Recommandé') && !(await cartes.nth(1).innerText()).includes('Conseillé'));
  await p.screenshot({ path: C + '1-choisir-service.png' });
  await p.getByRole('button', { name: 'Relier mon Google Drive' }).click();
  await p.waitForSelector('text=Dépôt des devoirs dans votre Google Drive', { timeout: 10000 });
  ok('compte Google relié et affiché', (await p.locator('main').innerText()).includes('prof.drive@gmail.com'));
  const li = await q("select compte, jeton from ue13_liaisons_cloud where email = 'ayamdi@gmail.com'");
  ok('liaison enregistrée, jeton chiffré (illisible en base)', li.length === 1 && !li[0].jeton.includes('rt-'));
  ok('liaison invisible pour le rôle applicatif', (await q("select has_table_privilege('ue13_app', 'ue13_liaisons_cloud', 'select') as d"))[0].d === false);

  // 2. Nouvelle séquence + séance avec devoir → dossier créé automatiquement
  await p.getByRole('button', { name: 'Nouvelle séquence' }).click();
  await p.getByRole('dialog').locator('input').fill('Communiquer à l\'écrit'); await p.getByRole('button', { name: 'Créer', exact: true }).click(); await settle(p);
  let d = await nouvelleSeance(p, 'Rédiger un mail professionnel', 'Rédigez un mail de relance à un cabinet (une page).');
  ok('éditeur : chemin du dossier annoncé', (await d.innerText()).includes('SupStage › DCG 1 — 2026-2027 › Rédiger un mail professionnel'));
  await d.locator('text=Demander un devoir').scrollIntoViewIfNeeded(); await p.screenshot({ path: C + '2-editeur-devoir.png' });
  await d.getByRole('button', { name: 'Enregistrer' }).click();
  await p.waitForSelector('a:has-text("Dossier Google Drive")', { timeout: 10000 }); await settle(p);
  const seq = (await q("select id, data from ue13_objets where collection = 'cours'"));
  ok('séquence enregistrée en base (collection « cours »)', seq.length === 1 && seq[0].data.seances.length === 1);
  const seance = seq[0]?.data.seances[0];
  ok('dossier enregistré sur le devoir', !!seance?.devoir?.dossier?.url);
  const dos = await q('select * from ue13_dossiers_devoirs');
  let els = cloud().elements;
  ok('dossier SupStage › DCG 1 — 2026-2027 › devoir créé dans le Drive', dos.length === 1 && chemin(els, dos[0].dossier_id) === 'SupStage › DCG 1 — 2026-2027 › Rédiger un mail professionnel');
  await p.screenshot({ path: C + '3-liste-avec-dossier.png' });
  await p.reload(); await p.waitForSelector('text=Rédiger un mail professionnel', { timeout: 10000 });
  ok('séance toujours là après rechargement', true);

  // 3. Élève de DCG 1 : dépôt direct (5 Mo, deux morceaux)
  const eleve = await session(browser, 'lea.martin@etu.exemple.fr');
  let pe = eleve.p;
  await pe.goto(B + 'etudiant/cours'); await pe.waitForSelector('text=Rédiger un mail professionnel', { timeout: 15000 });
  ok('élève : bouton « Déposer mon fichier »', await pe.getByRole('button', { name: 'Déposer mon fichier' }).count() >= 1);
  await pe.getByRole('button', { name: 'Déposer mon fichier' }).first().scrollIntoViewIfNeeded();
  await pe.screenshot({ path: C + '4-eleve-deposer.png' });
  await pe.locator('input[aria-label="Fichier du devoir"]').first().setInputFiles({ name: 'mon devoir.pdf', mimeType: 'application/pdf', buffer: pdf });
  await pe.waitForSelector('text=Devoir déposé dans le dossier de votre enseignant', { timeout: 20000 }); await settle(pe);
  const r1 = await q("select * from ue13_rendus_cloud");
  els = cloud().elements;
  const f1 = r1[0] && els[r1[0].fichier_id];
  ok('fichier « MARTIN Léa.pdf » dans le dossier du devoir', !!f1 && f1.nom === 'MARTIN Léa.pdf' && f1.parent === dos[0].dossier_id);
  ok('fichier complet (5 Mo, deux morceaux)', f1?.octets === pdf.length);
  ok('aucun jeton envoyé avec les morceaux (adresse de session seule)', cloud().appels.filter((x) => x.startsWith('PUT envoi.faux')).length === 2);
  const etu = (await q("select data from ue13_objets where collection = 'etudiants' and data->>'email' = 'lea.martin@etu.exemple.fr'"))[0].data;
  const rendu = etu.suiviCours?.rendus?.[seance.id];
  ok('rendu noté « Rendu » avec le nom du fichier', rendu?.statut === 'Rendu' && rendu?.fichier === 'MARTIN Léa.pdf');
  await pe.screenshot({ path: C + '5-eleve-rendu.png' });
  const lu = await eleve.ctx.request.get(B + rendu.lien.replace(/^\//, ''));
  ok('l\'élève rouvre son propre fichier', lu.ok() && (await lu.body()).length === pdf.length);
  // Nouveau dépôt : remplace l'ancien (mis à la corbeille)
  await pe.getByRole('button', { name: 'Modifier mon rendu' }).first().click();
  await pe.locator('input[aria-label="Fichier du devoir"]').first().setInputFiles({ name: 'v2.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Buffer.from('docx v2') });
  await pe.waitForSelector('text=Devoir déposé dans le dossier de votre enseignant', { timeout: 20000 }); await settle(pe);
  els = cloud().elements;
  const r2 = (await q('select * from ue13_rendus_cloud'))[0];
  ok('nouveau dépôt : « MARTIN Léa.docx », l\'ancien à la corbeille', els[r2.fichier_id]?.nom === 'MARTIN Léa.docx' && els[r1[0].fichier_id].corbeille === true);
  ok('format refusé (.exe)', (await eleve.ctx.request.post(B + 'api/devoirs/depot', { data: { etab: 'principal', seanceId: seance.id, nom: 'x.exe', taille: 10 } })).status() === 415);
  ok('fichier trop lourd (25 Mo)', (await eleve.ctx.request.post(B + 'api/devoirs/depot', { data: { etab: 'principal', seanceId: seance.id, nom: 'x.pdf', taille: 25 * 1024 * 1024 } })).status() === 413);
  ok('pas d\'erreur console (élève)', eleve.errs.length === 0); if (eleve.errs.length) console.log(eleve.errs);

  // 4. Autres élèves : promo différente, fichier d'un camarade
  const autre = await session(browser, 'hugo.petit@etu.exemple.fr');
  ok('élève de DCG 3 : dépôt refusé sur un devoir de DCG 1', (await autre.ctx.request.post(B + 'api/devoirs/depot', { data: { etab: 'principal', seanceId: seance.id, nom: 'x.pdf', taille: 100 } })).status() === 403);
  ok('élève : fichier d\'un camarade inaccessible', (await autre.ctx.request.get(B + rendu.lien.replace(/^\//, ''))).status() === 403);
  ok('élève : création de dossier refusée', (await autre.ctx.request.post(B + 'api/devoirs/dossier', { data: { etab: 'principal', seanceId: 'x1', chemin: ['a'] } })).status() === 403);
  ok('visiteur sans session : refusé', (await (await browser.newContext()).request.get(B + rendu.lien.replace(/^\//, ''))).status() === 401);
  await autre.ctx.close();

  // 5. Équipe : liste des rendus, ouverture du fichier via SupStage
  await p.reload(); await p.waitForSelector('text=Rédiger un mail professionnel', { timeout: 10000 });
  await p.getByRole('button', { name: /Devoir : 1\/1 rendu/ }).click();
  const m = p.getByRole('dialog');
  ok('équipe : « Ouvrir MARTIN Léa.docx » et lien vers le dossier', (await m.innerText()).includes('Ouvrir MARTIN Léa.docx') && (await m.innerText()).includes('Ouvrir le dossier du devoir'));
  await p.screenshot({ path: C + '6-equipe-rendus.png' });
  const lp = await prof.ctx.request.get(B + rendu.lien.replace(/^\//, ''));
  ok('équipe : fichier servi par SupStage', lp.ok() && (await lp.text()) === 'docx v2');
  await m.getByRole('button', { name: 'Fermer' }).last().click();

  // 6. L'enseignant change de service : OneDrive pour ses nouveaux devoirs
  await p.getByRole('button', { name: 'Changer de service' }).click();
  await p.waitForSelector('text=Changer de service pour les nouveaux devoirs');
  await p.getByRole('button', { name: 'Relier mon OneDrive' }).click();
  await p.waitForSelector('text=Dépôt des devoirs dans votre OneDrive', { timeout: 10000 });
  d = await nouvelleSeance(p, 'Préparer un entretien', 'Listez trois questions à poser au tuteur.');
  await d.getByRole('button', { name: 'Enregistrer' }).click();
  await p.waitForSelector('a:has-text("Dossier OneDrive")', { timeout: 10000 }); await settle(p);
  const dos2 = (await q("select * from ue13_dossiers_devoirs where service = 'onedrive'"))[0];
  els = cloud().elements;
  ok('OneDrive : dossier Apps/SupStage › DCG 1 — 2026-2027 › devoir', !!dos2 && chemin(els, dos2.dossier_id) === 'Apps/SupStage › DCG 1 — 2026-2027 › Préparer un entretien');
  await pe.reload(); await pe.waitForSelector('text=Préparer un entretien', { timeout: 10000 });
  const bloc = pe.locator('div.rounded-xl', { hasText: 'Préparer un entretien' }).last();
  await bloc.locator('input[aria-label="Fichier du devoir"]').setInputFiles({ name: 'questions.pdf', mimeType: 'application/pdf', buffer: pdf });
  await pe.waitForSelector('text=Devoir déposé dans le dossier de votre enseignant', { timeout: 20000 }); await settle(pe);
  const r3 = (await q('select * from ue13_rendus_cloud where seance_id = $1', [dos2.seance_id]))[0];
  els = cloud().elements;
  ok('OneDrive : « MARTIN Léa.pdf » complet dans le dossier', els[r3?.fichier_id]?.nom === 'MARTIN Léa.pdf' && els[r3.fichier_id].parent === dos2.dossier_id && els[r3.fichier_id].octets === pdf.length);
  ok('liaison Google gardée (inactive) : le rendu du 1er devoir s\'ouvre toujours', (await prof.ctx.request.get(B + rendu.lien.replace(/^\//, ''))).ok()
    && (await q("select service, actif from ue13_liaisons_cloud order by service")).map((x) => `${x.service}:${x.actif}`).join(',') === 'google_drive:false,onedrive:true');

  // 7. Nuage apps.education.fr : mot de passe d'application, WebDAV
  await p.getByRole('button', { name: 'Changer de service' }).click();
  await p.getByRole('button', { name: 'Relier mon Nuage' }).click();
  const f = p.getByRole('form', { name: 'Relier mon Nuage' });
  await f.getByLabel('Adresse de votre Nuage').fill('https://evil.exemple.com');
  await f.getByLabel('Nom d\'utilisateur').fill('prof.nuage');
  await f.getByLabel('Mot de passe d\'application').fill('mauvais');
  await f.getByRole('button', { name: 'Relier mon Nuage' }).click();
  await p.waitForSelector('text=seul le Nuage apps.education.fr est accepté');
  ok('Nuage : adresse hors apps.education.fr refusée', true);
  ok('Nuage (serveur) : adresse hors apps.education.fr refusée', (await prof.ctx.request.post(B + 'api/cloud/nuage', { data: { etab: 'principal', serveur: 'http://169.254.169.254', identifiant: 'a', motDePasse: 'b' } })).status() === 400);
  await f.getByLabel('Adresse de votre Nuage').fill('https://nuage03.apps.education.fr/apps/files/?dir=/');
  await f.getByRole('button', { name: 'Relier mon Nuage' }).click();
  await p.waitForSelector('text=mot de passe d\'application refusé');
  ok('Nuage : mauvais mot de passe d\'application refusé', true);
  await f.getByLabel('Mot de passe d\'application').fill('app-pass-123');
  await p.screenshot({ path: C + '8-relier-nuage.png' });
  await f.getByRole('button', { name: 'Relier mon Nuage' }).click();
  await p.waitForSelector('text=Dépôt des devoirs dans votre Nuage', { timeout: 10000 });
  const ln = (await q("select compte, jeton, serveur, utilisateur, actif from ue13_liaisons_cloud where service = 'nuage'"))[0];
  ok('Nuage relié : serveur normalisé, mot de passe chiffré', ln?.serveur === 'https://nuage03.apps.education.fr' && ln.utilisateur === 'uid-prof' && ln.actif && !ln.jeton.includes('app-pass'));
  d = await nouvelleSeance(p, 'Synthèse de documents', 'Rédigez une note de synthèse.');
  await d.getByRole('button', { name: 'Enregistrer' }).click();
  await p.waitForSelector('a:has-text("Dossier Nuage")', { timeout: 10000 }); await settle(p);
  await p.screenshot({ path: C + '9-nuage-actif.png' });
  const dos3 = (await q("select * from ue13_dossiers_devoirs where service = 'nuage'"))[0];
  ok('Nuage : dossier /SupStage/DCG 1 — 2026-2027/Synthèse de documents', dos3?.dossier_id === '/SupStage/DCG 1 — 2026-2027/Synthèse de documents' && cloud().nuage.dossiers.includes(dos3.dossier_id));
  ok('Nuage : lien vers le dossier dans le Nuage', dos3?.dossier_url.startsWith('https://nuage03.apps.education.fr/apps/files/?dir='));
  await pe.reload(); await pe.waitForSelector('text=Synthèse de documents', { timeout: 10000 });
  const bloc3 = pe.locator('div.rounded-xl', { hasText: 'Synthèse de documents' }).last();
  await bloc3.locator('input[aria-label="Fichier du devoir"]').setInputFiles({ name: 'synthese.pdf', mimeType: 'application/pdf', buffer: pdf });
  await pe.waitForSelector('text=Devoir déposé dans le dossier de votre enseignant', { timeout: 20000 }); await settle(pe);
  const cible = dos3.dossier_id + '/MARTIN Léa.pdf';
  ok('Nuage : « MARTIN Léa.pdf » complet (deux morceaux assemblés)', cloud().nuage.fichiers[cible] === pdf.length && cloud().appels.some((x) => x.startsWith('MOVE nuage03.apps.education.fr/remote.php/dav/uploads/uid-prof/')));
  const r4 = (await q('select * from ue13_rendus_cloud where seance_id = $1', [dos3.seance_id]))[0];
  const lien4 = `api/devoirs/fichier?etab=principal&seance=${dos3.seance_id}&eleve=${r4.eleve_ref}`;
  const l4 = await prof.ctx.request.get(B + lien4);
  ok('Nuage : équipe ouvre le fichier via SupStage', l4.ok() && (await l4.body()).length === pdf.length);
  ok('Nuage : camarade refusé', (await (await session(browser, 'hugo.petit@etu.exemple.fr')).ctx.request.get(B + lien4)).status() === 403);

  // 8. Revenir à un service déjà relié (sans nouvelle autorisation)
  await p.getByRole('button', { name: 'Changer de service' }).click();
  await p.getByRole('button', { name: 'Utiliser Google Drive' }).click();
  await p.waitForSelector('text=Dépôt des devoirs dans votre Google Drive', { timeout: 10000 });
  ok('retour à Google Drive sans nouvelle autorisation', (await q("select service from ue13_liaisons_cloud where actif"))[0]?.service === 'google_drive');

  // 9. Administrateur : services autorisés
  await p.goto(B + 'admin/reglages'); await p.waitForSelector('text=Dossiers des devoirs', { timeout: 10000 });
  await p.getByRole('checkbox', { name: 'Google Drive' }).scrollIntoViewIfNeeded();
  await p.getByRole('checkbox', { name: 'Google Drive' }).uncheck(); await settle(p);
  await p.getByRole('checkbox', { name: 'OneDrive' }).uncheck(); await settle(p);
  ok('réglage : dernier service non décochable', await p.getByRole('checkbox', { name: 'Nuage apps.education.fr' }).isDisabled());
  await p.screenshot({ path: C + '10-admin-services.png' });
  const cfg = (await q("select data->'parametres'->'devoirs' d from ue13_objets where collection = 'config'"))[0]?.d;
  ok('réglage enregistré en base : Nuage seul, conseillé', cfg?.services?.join() === 'nuage' && cfg?.defaut === 'nuage');
  ok('connexion Google refusée (service non autorisé)', (await prof.ctx.request.get(B + 'api/cloud/connexion?etab=principal&service=google_drive', { maxRedirects: 0 })).headers().location.includes('cloud=erreur'));
  await p.goto(B + 'equipe/cours'); await p.waitForSelector('text=Où voulez-vous recevoir les devoirs', { timeout: 10000 });
  const t9 = await p.locator('main').innerText();
  ok('enseignant : seul le Nuage proposé, Google Drive (non autorisé) n\'est plus actif', t9.includes('Utiliser Nuage') && (await p.getByRole('list', { name: 'Services de dépôt' }).locator('li').count()) === 1);
  await p.getByRole('button', { name: 'Utiliser Nuage' }).click();
  await p.waitForSelector('text=Dépôt des devoirs dans votre Nuage', { timeout: 10000 });
  await p.goto(B + 'admin/reglages'); await p.waitForSelector('text=Dossiers des devoirs');
  await p.getByRole('checkbox', { name: 'Google Drive' }).check(); await p.getByRole('checkbox', { name: 'OneDrive' }).check(); await settle(p);
  await p.goto(B + 'equipe/cours'); await p.waitForSelector('text=Dépôt des devoirs dans votre Nuage', { timeout: 10000 });
  // Téléphone (élève)
  const mob = await session(browser, 'lea.martin@etu.exemple.fr', true);
  await mob.p.goto(B + 'etudiant/cours'); await mob.p.waitForSelector('text=Rédiger un mail professionnel', { timeout: 15000 });
  await mob.p.locator('text=Votre fichier arrive directement').first().scrollIntoViewIfNeeded().catch(() => {});
  await mob.p.screenshot({ path: C + '7-eleve-mobile.png' });
  await mob.ctx.close();

  // 10. Délier le Nuage
  await p.getByRole('button', { name: 'Délier' }).click();
  await p.waitForSelector('text=Où voulez-vous recevoir les devoirs', { timeout: 10000 });
  ok('Nuage délié : liaison supprimée, les autres restent', (await q("select string_agg(service, ',' order by service) s from ue13_liaisons_cloud"))[0].s === 'google_drive,onedrive');
  ok('pas d\'erreur console (équipe)', prof.errs.length === 0); if (prof.errs.length) console.log(prof.errs);

  await browser.close(); await pool.end();
  console.log(echecs ? `\n${echecs} échec(s)` : '\nTout est vert');
  process.exit(echecs ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
