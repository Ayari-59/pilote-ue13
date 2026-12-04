// Accessibilité : contrôle automatique axe-core (WCAG 2.1 AA) sur les écrans principaux, ordinateur et téléphone.
// Site statique de démonstration (node preview/build.mjs, servi sur http://localhost:8080) : node accessibilite.js
// Toute nouvelle violation fait échouer le test. Seule exception : le mot « Stage » du logo (logotype, exempté par le WCAG).
const { chromium } = require('playwright');
const fs = require('fs');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const B = process.env.BASE_STATIQUE || 'http://localhost:8080/';
const ECRANS = ['equipe', 'equipe-statistiques', 'equipe-calendrier', 'equipe-etudiants', 'equipe-dcg1', 'equipe-dcg2', 'equipe-dcg3', 'equipe-entreprises',
  'equipe-tuteurs', 'equipe-conventions', 'equipe-visites', 'equipe-tutorats', 'equipe-soutenances', 'equipe-evaluations', 'equipe-cours',
  'equipe-guides', 'etudiant', 'etudiant-cours', 'etudiant-guides', 'tuteur', 'tuteur-livret', 'admin', 'admin-import', 'admin-reglages'];
const MOBILE = ['equipe', 'equipe-etudiants', 'equipe-conventions', 'etudiant', 'tuteur', 'equipe-statistiques'];
let fails = 0; const ok = (l, c, d) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); if (!c && d) console.log('     ' + d); };
const logo = (n) => /text-jalon-500/.test(n.html) && />Stage</.test(n.html);

async function controler(ctx, ecran, libelle) {
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B + '#' + ecran); await p.waitForTimeout(900);
  await p.addScriptTag({ content: AXE });
  const v = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'best-practice'] }))
    .violations.map((x) => ({ id: x.id, nodes: x.nodes.map((n) => ({ html: n.html.slice(0, 160), cible: n.target.join(' ') })) })));
  const restantes = v.map((x) => ({ ...x, nodes: x.nodes.filter((n) => !(x.id === 'color-contrast' && logo(n))) })).filter((x) => x.nodes.length);
  ok(`${libelle} ${ecran} : aucune violation WCAG`, restantes.length === 0, restantes.map((x) => `${x.id} (${x.nodes.length}) : ${x.nodes[0].cible}`).join(' | '));
  ok(`${libelle} ${ecran} : pas d'erreur JavaScript`, errs.length === 0, errs.join(' | '));
  await p.close();
}

(async () => {
  const b = await chromium.launch();
  const d = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p0 = await d.newPage(); await p0.goto(B); await p0.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }); await p0.close();
  for (const e of ECRANS) await controler(d, e, 'ordinateur');
  const m = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const p1 = await m.newPage(); await p1.goto(B); await p1.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }); await p1.close();
  for (const e of MOBILE) await controler(m, e, 'téléphone');
  // Clavier : le premier Tab propose « Aller au contenu », qui place le focus sur la zone principale
  const k = await d.newPage(); await k.goto(B + '#equipe'); await k.waitForTimeout(800);
  await k.keyboard.press('Tab');
  ok('premier Tab : lien « Aller au contenu »', (await k.evaluate(() => document.activeElement?.textContent?.trim())) === 'Aller au contenu');
  await k.keyboard.press('Enter');
  ok('« Aller au contenu » : focus sur la zone principale', await k.evaluate(() => document.activeElement?.id === 'contenu'));
  ok("titre d'onglet propre à la page", (await k.title()) === 'Tableau de bord · SupStage');
  await b.close(); console.log(fails ? `${fails} échec(s)` : 'TOUT EST OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
