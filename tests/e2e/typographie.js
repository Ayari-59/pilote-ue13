// Audit de la langue du 15/12/2026 (lots 1 et 2) : typographie française et corrections de langue.
// Site statique de démonstration (node preview/build.mjs, servi sur http://localhost:8080) : node typographie.js
// À lancer SANS espaces-normaux.js (ce test vérifie justement les espaces insécables).
const { chromium } = require('playwright');
const path = require('path');
const { buildSync } = require('esbuild');
const B = process.env.BASE_STATIQUE || 'http://localhost:8080/';
const CLE = 'ue13-suivi-dcg-v5';
let fails = 0; const ok = (l, c, d) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); if (!c && d) console.log('     ' + String(d).slice(0, 400)); };

// Fonctions pures (lib/typographie.ts), compilées à la volée
const code = buildSync({ entryPoints: [path.join(__dirname, '../../src/lib/typographie.ts')], bundle: true, write: false, format: 'cjs', platform: 'node' }).outputFiles[0].text;
const M = { exports: {} }; new Function('module', 'exports', code)(M, M.exports); const T = M.exports;
const N = ' ';

(async () => {
  // 1. Règles
  ok('« : » précédé d\'une insécable', T.typographie('Prochaines échéances : demain') === `Prochaines échéances${N}: demain`);
  ok('« ; ? ! » précédés d\'une insécable', T.typographie('a ; b ? c !') === `a${N}; b${N}? c${N}!`);
  ok('Guillemets : insécables à l\'intérieur', T.typographie('« Relue et vérifiée »') === `«${N}Relue et vérifiée${N}»`);
  ok('Nombre + unité', T.typographie('20 Mo, 80 %, 15 min, 6 p.') === `20${N}Mo, 80${N}%, 15${N}min, 6${N}p.`);
  ok('DCG 1, UE 13, Partie 3, n° 1 insécables', T.typographie('DCG 1 UE 13 Partie 3 Annexe n° 1') === `DCG${N}1 UE${N}13 Partie${N}3 Annexe n°${N}1`);
  ok('Pluriel : 3 jour(s) → 3 jours', T.typographie('Il reste 3 jour(s).') === `Il reste 3${N}jours.`);
  ok('Pluriel : 1 jour(s) → 1 jour', T.typographie('Il reste 1 jour(s).') === `Il reste 1${N}jour.`);
  ok('Pluriel : 0 élève(s) → 0 élève', T.typographie('0 élève(s)') === '0 élève');
  ok('Pluriel : accord en chaîne', T.typographie('2 tuteur(s) attribué(s)') === '2 tuteurs attribués');
  ok('Pluriel : nombre dans le nœud précédent (React)', T.accorderPluriels(' élève(s)', '1') === ' élève');
  ok('Pluriel sans nombre : laissé tel quel', T.typographie('Classe(s)') === 'Classe(s)');
  ok('Heure et URL intactes', T.typographie('https://supstage.fr 10:30') === 'https://supstage.fr 10:30');
  ok('HTML : attributs intacts', T.typographieHtml('<p style="margin:0">Code : 123</p>') === `<p style="margin:0">Code${N}: 123</p>`);

  // 1 bis. Guides et cours déjà enregistrés par les établissements : textes livrés corrigés, textes modifiés conservés
  const mig = (() => { const c = buildSync({ stdin: { contents: "export * from './src/lib/migrations'; export { GUIDES_INITIAUX } from './src/lib/guides'; export { COURS_DEMO } from './src/lib/cours';", resolveDir: path.join(__dirname, '../..'), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', tsconfig: path.join(__dirname, '../../tsconfig.json') }).outputFiles[0].text;
    const m = { exports: {} }; new Function('module', 'exports', 'require', c)(m, m.exports, require); return m.exports; })();
  const inverse = Object.fromEntries(Object.entries(mig.LANGUE_AVANT).map(([a, n]) => [n, a]));
  const vieillir = (o) => JSON.parse(JSON.stringify(o), (k, v) => (typeof v === 'string' && inverse[v] ? inverse[v] : v));
  const anciens = vieillir(mig.GUIDES_INITIAUX);
  anciens[0].sections[0].contenu.push("Texte ajouté par l'équipe : DCG 1 & observation");
  const r = mig.migrerGuidesFiche(anciens);
  const texte = JSON.stringify(r.guides);
  ok('Guides enregistrés : « d\'1 heure » corrigé', !/d'1 heure/.test(JSON.stringify(r.guides)) && /d'une heure maximum/.test(texte));
  ok('Guides enregistrés : plus de « Com. Pro » ni de « Magic Link »', !/Com\. Pro|Magic Link/.test(texte));
  ok('Guides enregistrés : ligne ajoutée par l\'équipe conservée', texte.includes("Texte ajouté par l'équipe : DCG 1 & observation"));
  ok('Guides enregistrés : signalés modifiés', r.modifies.includes('DCG1') && r.modifies.includes('DCG3'), r.modifies.join(','));
  const rc = mig.migrerCoursFiche(vieillir(mig.COURS_DEMO));
  ok('Cours enregistrés : « Distinguer : informer, convaincre, négocier »', /Distinguer : informer/.test(JSON.stringify(rc.cours)) && !/Distinguer informer/.test(JSON.stringify(rc.cours)));

  // 2. Pages réelles (démonstration)
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }); await p.reload(); await p.waitForTimeout(800);
  const voir = async (role, id, route) => {
    await p.evaluate(([k, r, id]) => { const s = JSON.parse(localStorage.getItem(k)); s.session.role = r; if (r === 'etudiant') s.session.etudiantId = id; localStorage.setItem(k, JSON.stringify(s)); }, [CLE, role, id]);
    await p.goto(B + '#' + route); await p.reload(); await p.waitForTimeout(900);
  };
  // Défauts typographiques restants dans le texte visible (hors champs de saisie)
  const defauts = () => p.evaluate(() => {
    const res = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const el = n.parentElement; if (!el || el.closest('textarea,input,code,pre,script,style,[data-sans-typo]')) continue;
      const v = n.nodeValue;
      if (/ [:;?!»]|« |\d (Mo|%|min)\b|\b(DCG|UE) \d|\d [^\s(]*\(s\)/.test(v)) res.push(v.trim().slice(0, 90));
    }
    return res;
  });
  const pages = [
    ['equipe', '', 'equipe'], ['equipe', '', 'equipe-calendrier'], ['equipe', '', 'equipe-statistiques'], ['equipe', '', 'equipe-etudiants'],
    ['equipe', '', 'equipe-dcg1'], ['equipe', '', 'equipe-dcg2'], ['equipe', '', 'equipe-dcg3'], ['equipe', '', 'equipe-alternance'],
    ['equipe', '', 'equipe-conventions'], ['equipe', '', 'equipe-visites'], ['equipe', '', 'equipe-tutorats'], ['equipe', '', 'equipe-tuteurs'],
    ['equipe', '', 'equipe-rapport'], ['equipe', '', 'equipe-soutenances'], ['equipe', '', 'equipe-evaluations'], ['equipe', '', 'equipe-cours'], ['equipe', '', 'equipe-guides'],
    ['admin', '', 'admin'], ['admin', '', 'admin-reglages'], ['admin', '', 'admin-import'],
    ['etudiant', 'e1', 'etudiant'], ['etudiant', 'e7', 'etudiant'], ['etudiant', 'e7', 'etudiant-rapport'], ['etudiant', 'e13', 'etudiant'], ['etudiant', 'e13', 'etudiant-rapport'],
    ['etudiant', 'e7', 'etudiant-cours'], ['etudiant', 'e7', 'etudiant-guides'], ['etudiant', 'e6', 'etudiant'],
    ['tuteur', '', 'tuteur'], ['tuteur', '', 'tuteur-livret'],
  ];
  for (const [r, id, route] of pages) {
    await voir(r, id, route);
    const d = await defauts();
    ok(`${route}${id ? ' (' + id + ')' : ''} : aucune espace ordinaire devant la ponctuation, dans les guillemets ou les sigles`, d.length === 0, d.slice(0, 5).join(' | '));
  }

  // 3. Corrections de langue visibles
  await voir('equipe', '', 'equipe');
  const nav = await p.locator('nav').first().innerText();
  ok('Menu : « Calendrier et échéances », plus d\'esperluette', /Calendrier et échéances/.test(nav) && !/&/.test(nav), nav);
  ok('Menu : « Rapports et plan », « Guides et circulaires »', /Rapports et plan/.test(nav) && /Guides et circulaires/.test(nav));
  await voir('equipe', '', 'equipe-tuteurs');
  let t = await p.locator('main').innerText();
  ok('Tuteurs : « lien de connexion », plus de « Magic Link »', /lien de connexion/.test(t) && !/Magic Link/.test(t));
  await voir('tuteur', '', 'tuteur');
  t = await p.locator('main').innerText();
  ok('Tuteur : plus de « dossier pluriannuel » ni de « Synchronisée »', !/pluriannuel|Synchronisée/.test(t));
  await voir('etudiant', 'e1', 'etudiant');
  t = await p.locator('main').innerText();
  ok('Étudiant DCG 1 : plus de « Com. Pro »', !/Com\. Pro/.test(t));
  await voir('etudiant', 'e13', 'etudiant-rapport');
  t = await p.locator('main').innerText();
  ok('Mon rapport : « Vérifications avant dépôt », plus de « checklist »', !/checklist/i.test(t));
  // Aide : durée du lien de connexion = celle du serveur (15 minutes)
  const aide = require('fs').readFileSync(path.join(__dirname, '../../src/lib/aide.ts'), 'utf8');
  ok('Aide : plus de lien « valable une heure »', !/valable une heure/.test(aide) && /15 minutes/.test(aide));

  // 4. Téléphone : le deux-points ne passe jamais seul à la ligne (texte réellement insécable)
  await p.setViewportSize({ width: 390, height: 844 });
  await voir('etudiant', 'e7', 'etudiant');
  const d = await defauts();
  ok('Mobile, Mon parcours DCG 2 : aucun défaut', d.length === 0, d.join(' | '));

  ok('Aucune erreur JavaScript', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(fails ? `\n${fails} échec(s)` : '\nTout est conforme');
  process.exit(fails ? 1 : 0);
})();
