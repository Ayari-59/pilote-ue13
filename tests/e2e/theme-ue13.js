// Le thème de la Partie 3 ne peut pas porter sur l'UE 13 (réponse de l'inspection, 17/12/2026 : « a priori, la partie 3 ne peut
// pas porter sur des situations de communication réalisées en cours d'UE 13 (contexte non professionnel) »).
// UE 13 retirée des UE de rattachement, consigne dans le plan du rapport, la fiche, le guide DCG 2, les pistes, alerte côté équipe.
// Sur l'application Next en démonstration (next build sans NEXT_PUBLIC_MODE_CONNECTE, next start -p 3013).
// Lancer depuis tests/e2e : node theme-ue13.js
const { chromium } = require('playwright');
const { chargerTs } = require('./reel');
const N = process.env.APPLI || 'http://localhost:3013';
const CLE = 'ue13-suivi-dcg-v5';
const SORTIE = process.env.CAPTURES || '/tmp/captures-theme-ue13';
require('node:fs').mkdirSync(SORTIE, { recursive: true });
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };

(async () => {
  // 1. Règles
  const R = chargerTs('src/lib/rules.ts');
  ok('UE 13 absente des UE de rattachement, même avec l\'ancien réglage', !R.uesProblematique({ parametres: { ue13EnPartie3: true } }).some((u) => u.code === 'UE 13') && R.uesProblematique({}).length > 5);
  ok('consigne : citation exacte de l\'inspection', /« a priori, la partie 3 ne peut pas porter sur des situations de communication réalisées en cours d'UE 13 \(contexte non professionnel\) »/.test(R.CONSIGNE_THEME_UE13));
  ok('détection : UE 13 en rattachement ou dans le texte', R.renvoieAUE13('UE 13') && R.renvoieAUE13('UE 11', 'Le débat mené en cours d\'UE13') && !R.renvoieAUE13('UE 11', 'Comment réduire les retards de facturation ?') && !R.renvoieAUE13('UE 11', 'UE 130'));
  const etu = (pistes, fiche) => ({ rapport: { problematiques: pistes }, ficheProblematique: fiche });
  ok('sujet sur l\'UE 13 : piste proposée rattachée à l\'UE 13', R.sujetSurUE13(etu([{ ue: 'UE 13', intitule: 'Comment…', statut: 'Proposée' }])));
  ok('piste « À revoir » : plus signalée', !R.sujetSurUE13(etu([{ ue: 'UE 13', intitule: 'Comment…', statut: 'À revoir' }])));
  ok('fiche : thème qui cite l\'UE 13 signalé', R.sujetSurUE13(etu([], { theme: 'Les exposés en UE 13', plan: [] })));

  // Plan du rapport
  const T = chargerTs('src/lib/rapport.ts');
  const p3 = T.trameRapportDefaut().parties.find((x) => x.id === 'partie3');
  ok('Partie 3 : attendu, erreur et auto-vérification', p3.attendus.includes(T.THEME_UE13.attendu) && p3.erreurs.includes(T.THEME_UE13.erreur) && p3.verifications.some((v) => v.id === 'p3-v7'));
  const ancien = T.trameRapportDefaut(); const a3 = ancien.parties.find((x) => x.id === 'partie3');
  a3.attendus = a3.attendus.filter((x) => x !== T.THEME_UE13.attendu); a3.erreurs = a3.erreurs.filter((x) => x !== T.THEME_UE13.erreur); a3.verifications = a3.verifications.filter((v) => v.id !== 'p3-v7');
  a3.objectif = 'Objectif du lycée';
  const corr = T.ajouterRegleThemeUE13(ancien).parties.find((x) => x.id === 'partie3');
  ok('plan d\'établissement : règle ajoutée une fois, texte de l\'équipe gardé', corr.verifications.filter((v) => v.id === 'p3-v7').length === 1 && corr.objectif === 'Objectif du lycée'
    && T.ajouterRegleThemeUE13(T.ajouterRegleThemeUE13(ancien)).parties.find((x) => x.id === 'partie3').attendus.filter((x) => x === T.THEME_UE13.attendu).length === 1);

  // Guide DCG 2 enregistré
  const M = chargerTs('src/lib/migrations.ts'); const G = chargerTs('src/lib/guides.ts');
  const vieux = JSON.parse(JSON.stringify(G.GUIDES_INITIAUX));
  const c = vieux.find((g) => g.id === 'DCG2').sections.find((s) => s.id === 'g2-c'); c.contenu = c.contenu.slice(0, 3);
  const mig = M.migrerGuidesFiche(vieux);
  const c2 = mig.guides.find((g) => g.id === 'DCG2').sections.find((s) => s.id === 'g2-c').contenu;
  ok('guide DCG 2 enregistré : consigne UE 13 ajoutée une fois', mig.modifies.includes('DCG2') && c2.filter((t) => /ne peut pas porter sur l'UE 13/.test(t)).length === 1 && c2.length === 4);
  ok('guides à jour : aucune modification', M.migrerGuidesFiche(G.GUIDES_INITIAUX).modifies.length === 0);

  // 2. Interface
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('dialog', (d) => d.accept());
  const role = (r, id) => p.evaluate(([k, r, id]) => { const s = JSON.parse(localStorage.getItem(k)); s.session.role = r; if (id) s.session.etudiantId = id; localStorage.setItem(k, JSON.stringify(s)); }, [CLE, r, id]);
  await p.goto(N + '/etudiant'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await p.reload(); await p.waitForTimeout(1500);
  // Lucas (DCG 2) : une piste sur l'UE 13 (données d'avant la règle), fiche non déposée
  const id = await p.evaluate((k) => {
    const s = JSON.parse(localStorage.getItem(k));
    const e = s.etudiants.find((x) => x.promo === 'DCG2' && !x.ficheProblematique?.statutPlan && !x.rapport.problematiques.some((p) => p.statut === 'Retenue'));
    e.rapport.problematiques = [{ id: 'pbx', intitule: 'En quoi les jeux de rôle menés en cours d\'UE 13 améliorent-ils la prise de parole ?', ue: 'UE 13', statut: 'Proposée' }];
    e.ficheProblematique = { theme: 'La prise de parole en cours d\'UE 13', question: 'En quoi les jeux de rôle menés en cours d\'UE 13 améliorent-ils la prise de parole ?', uePrincipale: 'UE 13', plan: [] };
    s.session.role = 'etudiant'; s.session.etudiantId = e.id; localStorage.setItem(k, JSON.stringify(s));
    return e.id;
  }, CLE);
  await p.reload(); await p.waitForTimeout(1500);
  ok('pistes : consigne affichée sous le formulaire', /ne peut pas porter sur l'UE 13/.test(await p.getByTestId('consigne-ue13-pistes').innerText()));
  ok('pistes : UE 13 absente de la liste des UE', !(await p.getByLabel('UE de la problématique').innerText()).includes('UE 13'));
  ok('pistes : piste UE 13 signalée à l\'élève', /Cette piste renvoie à l'UE 13/.test(await p.locator('main').innerText()));
  const fp = p.locator('#fiche-problematique');
  await fp.getByRole('button', { name: /fiche/ }).first().click(); await p.waitForTimeout(300);
  const cons = fp.getByTestId('consigne-ue13');
  ok('fiche : alerte « Votre thème renvoie à l\'UE 13 »', /Votre thème renvoie à l'UE 13/.test(await cons.innerText()));
  ok('fiche : aide du thème « ni de l\'UE 13 »', /ni de l'UE 13/.test(await fp.innerText()));
  await cons.screenshot({ path: SORTIE + '/1-eleve-fiche-alerte.png' });
  await fp.getByPlaceholder(/clôture des comptes/).fill('Les retards de facturation');
  await fp.getByPlaceholder(/Comment fiabiliser/).fill('Comment réduire les retards de facturation dans un cabinet de 14 salariés ?');
  await p.waitForTimeout(200);
  const selUE = fp.locator('select').filter({ has: p.locator('option', { hasText: 'UE 11' }) }).first();
  await selUE.selectOption('UE 11').catch(() => {});
  await p.waitForTimeout(200);
  ok('fiche corrigée : consigne neutre (« Thème hors UE 13 »)', /Thème hors UE 13/.test(await cons.innerText()));

  // Équipe
  await role('equipe'); await p.goto(N + '/equipe'); await p.waitForTimeout(1800);
  ok('tableau de bord : alerte pistes/plans à revoir', (await p.locator('main').innerText()).includes('Plans de la Partie 3 à valider ou à revoir'));
  await p.goto(N + '/equipe/dcg2?onglet=pb'); await p.waitForTimeout(1800);
  const carte = p.locator(`#pistes-${id}`);
  ok('équipe : piste UE 13 signalée', await carte.getByTestId('piste-ue13').count() === 1);
  await carte.locator('summary', { hasText: 'Thème et problématique' }).click().catch(() => {}); await p.waitForTimeout(300);
  ok('équipe : alerte sur la fiche (thème rattaché à l\'UE 13)', await carte.getByTestId('alerte-ue13').count() === 1);
  await carte.screenshot({ path: SORTIE + '/2-equipe-piste-et-fiche.png' });

  await p.goto(N + '/equipe/rapport'); await p.waitForTimeout(1500);
  await p.getByRole('tab', { name: /Modifier le plan/ }).click(); await p.waitForTimeout(500);
  ok('plan du rapport (équipe) : règle affichée, plus de case « Autoriser l\'UE 13 »', await p.getByTestId('regle-ue13').count() === 1 && !(await p.locator('main').innerText()).includes('Autoriser l\'UE 13'));

  // Mon rapport, Partie 3 : auto-vérification
  await role('etudiant', id); await p.goto(N + '/etudiant/rapport'); await p.waitForTimeout(1500);
  await p.getByRole('button', { name: /Partie 3/ }).first().click().catch(() => {}); await p.waitForTimeout(400);
  const txt = await p.locator('main').innerText();
  ok('Mon rapport, Partie 3 : attendu et vérification UE 13', /ne porte pas sur l'UE 13/.test(txt) && /Mon thème ne porte pas sur l'UE 13/.test(txt));

  // Mobile
  const m = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await m.goto(N + '/etudiant'); await m.evaluate(([k, s]) => localStorage.setItem(k, s), [CLE, JSON.stringify(await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), CLE))]);
  await m.reload(); await m.waitForTimeout(1500);
  const mf = m.locator('#fiche-problematique');
  await mf.getByRole('button', { name: /fiche/ }).first().click(); await m.waitForTimeout(300);
  ok('mobile : consigne lisible sans débordement', await m.evaluate(() => document.documentElement.scrollWidth <= 392));
  await mf.getByTestId('consigne-ue13').screenshot({ path: SORTIE + '/3-mobile-fiche.png' });

  ok('aucune erreur JavaScript', errs.length === 0);
  if (errs.length) console.log(errs.slice(0, 5));
  await browser.close();
  console.log(echecs ? `${echecs} échec(s)` : 'Tout est OK');
  process.exit(echecs ? 1 : 0);
})();
