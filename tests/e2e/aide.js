// Aide contextuelle : présente sur chaque écran, au-dessus des fenêtres, recherche
const { chromium } = require('playwright');
const B = process.env.BASE_STATIQUE || 'http://localhost:8080/'; // site statique de démonstration (preview/build.mjs)
let fails = 0; const ok = (l, c) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }); await p.reload(); await p.waitForTimeout(1000);
  await p.getByRole('button', { name: /Voir la démonstration/ }).click().catch(() => {});
  const ecrans = [['Admin', '/admin', 'Utilisateurs et accès'], ['Admin', '/admin/import', 'Import École Directe'],
    ['Équipe', '/equipe', "Vue d'ensemble et alertes"], ['Équipe', '/equipe/dcg1', 'Parcours DCG 1'], ['Équipe', '/equipe/conventions', 'Conventions de stage'],
    ['Équipe', '/equipe/dcg2', 'Parcours DCG 2'], ['Équipe', '/equipe/dcg3', 'Parcours DCG 3'], ['Équipe', '/equipe/soutenances', 'Soutenances blanches'], ['Équipe', '/equipe/tutorats', 'Répartition des tutorats'],
    ['Équipe', '/equipe/visites', 'Visites de stage'], ['Équipe', '/equipe/tuteurs', 'Tuteurs entreprise'], ['Équipe', '/equipe/guides', 'Guides et circulaires'],
    ['Équipe', '/equipe/calendrier', 'Calendrier et échéances'], ['Étudiant', '/etudiant', 'Mon parcours'], ['Étudiant', '/etudiant/guides', 'Guides de ma promotion'],
    ['Tuteur', '/tuteur', 'Mon stagiaire'], ['Tuteur', '/tuteur/livret', "Livret d'accueil tuteur"]];
  let role = '';
  for (const [r, chemin, titre] of ecrans) {
    if (r !== role) { await p.getByRole('button', { name: r, exact: true }).first().click(); await p.waitForTimeout(400); role = r; }
    await p.evaluate((h) => { location.hash = h; }, chemin.slice(1).replace(/\//g, '-')); await p.waitForTimeout(350);
    await p.getByRole('button', { name: 'Aide sur cet écran' }).click();
    const d = p.getByRole('dialog', { name: 'Aide' });
    const t = await d.innerText();
    ok(`${chemin} : aide « ${titre} » avec pas à pas`, t.includes(titre) && t.includes('PAS À PAS'));
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  }
  // au-dessus d'une fenêtre ouverte
  await p.getByRole('button', { name: 'Équipe', exact: true }).first().click(); await p.waitForTimeout(300);
  await p.evaluate(() => { location.hash = 'equipe-visites'; }); await p.waitForTimeout(500);
  await p.getByRole('button', { name: /Consignes du visiteur/ }).first().click(); await p.waitForTimeout(300);
  await p.keyboard.press('?'); await p.waitForTimeout(300);
  ok('touche « ? » : aide ouverte au-dessus de la fenêtre', await p.getByRole('dialog', { name: 'Aide' }).isVisible());
  ok("l'aide décrit la fenêtre ouverte", (await p.getByRole('dialog', { name: 'Aide' }).innerText()).includes('LES FENÊTRES DE CET ÉCRAN'));
  await p.screenshot({ path: '/mnt/project-files/appli-ue13/captures/aide/aide-visites.png' });
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  ok("Échap ferme l'aide sans fermer la fenêtre", !(await p.getByRole('dialog', { name: 'Aide' }).isVisible()) && (await p.getByRole('dialog').count()) === 1);
  await p.keyboard.press('Escape');
  // recherche
  await p.getByRole('button', { name: 'Aide sur cet écran' }).click();
  await p.getByLabel("Rechercher dans l'aide").fill('signer convention');
  const res = await p.getByRole('dialog', { name: 'Aide' }).innerText();
  ok('recherche « signer convention » : trouve Conventions, Mon parcours, Mon stagiaire', ['Conventions de stage', 'Mon parcours', 'Mon stagiaire'].every((x) => res.includes(x)));
  await p.getByRole('button', { name: /Conventions de stage/ }).click();
  ok("clic sur un résultat : affiche l'aide de cet écran-là", (await p.getByRole('dialog', { name: 'Aide' }).innerText()).includes('Revenir à l'));
  ok("pas d'erreur JavaScript", errs.length === 0); if (errs.length) console.log(errs);
  // mobile
  const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const pm = await m.newPage();
  await pm.goto(B); await pm.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }); await pm.reload(); await pm.waitForTimeout(1000);
  await pm.getByRole('button', { name: /Voir la démonstration/ }).click().catch(() => {});
  await pm.evaluate(() => { location.hash = 'equipe'; }); await pm.waitForTimeout(500);
  await pm.getByRole('button', { name: 'Aide sur cet écran' }).click(); await pm.waitForTimeout(300);
  await pm.screenshot({ path: '/mnt/project-files/appli-ue13/captures/aide/aide-mobile.png' });
  ok('mobile : panneau pleine largeur', (await pm.getByRole('dialog', { name: 'Aide' }).boundingBox()).width >= 380);
  await b.close(); console.log(fails ? `${fails} échec(s)` : 'TOUT EST OK');
})().catch((e) => { console.error(e); process.exit(1); });
