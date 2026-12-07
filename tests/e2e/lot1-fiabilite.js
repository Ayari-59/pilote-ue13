// Lot 1 de l'audit du 07/12/2026 : fiabilité de l'information affichée à l'élève (échéances, date de clôture, statuts).
// Site statique de démonstration (node preview/build.mjs, servi sur http://localhost:8080) : node lot1-fiabilite.js
const { chromium } = require('playwright');
const B = process.env.BASE_STATIQUE || 'http://localhost:8080/';
const CLE = 'ue13-suivi-dcg-v5';
let fails = 0; const ok = (l, c, d) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); if (!c && d) console.log('     ' + d); };

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }); await p.reload(); await p.waitForTimeout(800);
  const voir = async (role, id, route) => {
    await p.evaluate(([k, r, id]) => { const s = JSON.parse(localStorage.getItem(k)); s.session.role = r; if (r === 'etudiant') s.session.etudiantId = id; localStorage.setItem(k, JSON.stringify(s)); }, [CLE, role, id]);
    await p.goto(B + '#' + route); await p.reload(); await p.waitForTimeout(1000);
    return p.locator('main').innerText();
  };
  const echeances = async () => { const l = p.locator('section', { has: p.getByText('Prochaines échéances') }); return (await l.count()) ? l.first().innerText() : ''; };

  // DCG 1 : date de clôture de SA promotion, objectif de l'année, échéance « 5 candidatures » remplie
  let t = await voir('etudiant', 'e1', 'etudiant');
  ok('Léa (DCG 1) : clôture des inscriptions en DCG 3 en 2028', /clôture des inscriptions en DCG 3 \([^)]*2028\)/.test(t), t.match(/clôture[^\n]*/)?.[0]);
  ok('Léa : pas de « 18 déc. 2026 »', !/18 déc\. 2026/.test(t));
  ok('Léa : objectif de l\'année (3 semaines)', /Cette année : stage de 3 semaines/.test(t));
  let e = await echeances();
  ok('Léa : « 5 candidatures » n\'est plus une échéance à venir', !/5 candidatures minimum/.test(e), e);
  ok('Léa : « déjà faite » signalé', /déjà faite/.test(e));

  // DCG 2 : clôture 2027 ; pistes déposées -> échéance retirée ; fiche validée sans consigne contradictoire
  t = await voir('etudiant', 'e7', 'etudiant');
  ok('Manon (DCG 2) : clôture en 2027', /clôture des inscriptions en DCG 3 \([^)]*2027\)/.test(t));
  e = await echeances();
  ok('Manon : « Dépôt des 3 pistes » retiré', !/3 pistes de problématique/.test(e), e);
  ok('Manon : « Dépôt Partie 1 » retiré', !/Dépôt Partie 1/.test(e), e);
  ok('Manon : fiche d\'observation validée sans « Finissez l\'analyse »', /Fiche validée par l'équipe\./.test(t) && !/Finissez l'analyse/.test(t));
  ok('Manon : dépôt du rapport cohérent (V2 déposée)', /Dernière version déposée : V2/.test(t));

  // DCG 3 terminé : plus d'échéance « version définitive », fiche problématique cohérente avec la Partie 3 validée
  t = await voir('etudiant', 'e13', 'etudiant');
  e = await echeances();
  ok('Emma (DCG 3) : « Dépôt version définitive » retiré', !/version définitive/i.test(e), e);
  ok('Emma : « Justification des 8 semaines » retirée', !/8 semaines de stage/.test(e), e);
  ok('Emma : fiche « Thème et problématique » = Partie 3 rédigée', /Partie 3 rédigée/.test(t) && !/Plan en brouillon/.test(t));
  ok('Emma : pas d\'invitation à déposer le plan', !/déposez votre plan/.test(t));
  t = await voir('etudiant', 'e13', 'etudiant-rapport');
  ok('Emma, Mon rapport : version définitive « déposée le », pas « il reste N jours »', /Version Définitive déposée le/.test(t) && !/Il reste \d+ jour/.test(t));

  // Alternant DCG 1 : pas d'échéance convention / stage / candidatures
  await voir('etudiant', 'e6', 'etudiant'); e = await echeances();
  ok('Adam (alternant) : ni convention, ni stage, ni candidatures dans les échéances', !/convention de stage signée|Stage DCG 1|5 candidatures/.test(e), e);

  // Statistiques : l'anneau dit clairement qu'il exclut les contrats
  t = await voir('equipe', '', 'equipe-statistiques');
  ok('Statistiques : anneau « conventions de stage »', /conventions de stage/.test(t));
  t = await voir('equipe', '', 'equipe');
  ok('Tableau de bord : carte « Conventions et contrats »', /Conventions et contrats/.test(t));

  // Démo : tuteur de l'apprenti, identité de l'établissement, soutenance dans la période
  t = await voir('equipe', '', 'equipe-tuteurs');
  ok('Tuteurs : l\'apprentissage n\'est plus affiché « Stage DCG 2 »', /Nathan Blanc\s*Apprentissage/.test(t));
  t = await voir('equipe', '', 'admin-reglages');
  ok('Réglages : identité de l\'établissement renseignée', await p.locator('input[value="Lycée Jean-Moulin"]').count() > 0);

  ok('aucune erreur JavaScript', errs.length === 0, errs.join(' | '));
  await b.close(); console.log(fails ? `${fails} échec(s)` : 'TOUT EST OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
