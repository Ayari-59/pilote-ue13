// Thème et missions rattachés à un seul lieu de stage (webinaire de l'inspection DCG, diapositive « lieu de stage ») :
// missions de l'autre stage marquées « pour l'oral », lieu du thème dans la fiche « Thème et problématique », alerte si
// le lieu du thème diffère du contexte du rapport, rappel « pas d'expérience personnelle », guide DCG 2 mis à jour.
// Sur l'application Next en démonstration (next build sans NEXT_PUBLIC_MODE_CONNECTE, next start -p 3013).
// Lancer depuis tests/e2e : node lieu-unique.js
const { chromium } = require('playwright');
const { chargerTs } = require('./reel');
const N = process.env.APPLI || 'http://localhost:3013';
const CLE = 'ue13-suivi-dcg-v5';
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };

(async () => {
  // 1. Règles pures
  const F = chargerTs('src/lib/ficheOrganisation.ts');
  const ms = [{ id: 'a', niveau: 'DCG1' }, { id: 'b', niveau: 'DCG2' }, { id: 'c', niveau: 'DCG2' }, { id: 'd', niveau: 'DCG3' }];
  let r = F.missionsDuRapport({ missions: ms });
  ok('contexte non choisi : toutes les missions vont au rapport', r.rapport.length === 4 && r.oral.length === 0);
  r = F.missionsDuRapport({ missions: ms, contexte: 'stage1' });
  ok('contexte 1er stage : 1 mission au rapport, 3 pour l\'oral', r.rapport.length === 1 && r.oral.length === 3 && r.lieu === 'stage1');
  r = F.missionsDuRapport({ missions: ms, contexte: 'stage2' });
  ok('contexte 2e stage : missions DCG 2 et DCG 3 au rapport', r.rapport.map((m) => m.id).join() === 'b,c,d' && r.oral.length === 1);
  r = F.missionsDuRapport({ missions: ms, contexte: 'stage1', memeOrganisation: true });
  ok('même organisation : toutes les missions au rapport', r.rapport.length === 4 && r.oral.length === 0);
  ok('lieu du thème différent du contexte : détecté', F.lieuThemeDifferent({ missions: [], contexte: 'stage1' }, 'stage2'));
  ok('lieu du thème identique, ou contexte non choisi : pas d\'alerte', !F.lieuThemeDifferent({ missions: [], contexte: 'stage2' }, 'stage2') && !F.lieuThemeDifferent({ missions: [] }, 'stage2') && !F.lieuThemeDifferent({ missions: [], contexte: 'stage1', memeOrganisation: true }, 'stage2'));

  // Migration du guide DCG 2 enregistré
  const M = chargerTs('src/lib/migrations.ts');
  const G = chargerTs('src/lib/guides.ts');
  const ancien = JSON.parse(JSON.stringify(G.GUIDES_INITIAUX));
  const d2 = ancien.find((g) => g.id === 'DCG2');
  const a = d2.sections.find((s) => s.id === 'g2-a'); a.contenu[1] = M.LIEU_UNIQUE_AVANT.g2a1;
  const c = d2.sections.find((s) => s.id === 'g2-c'); c.contenu = c.contenu.slice(0, 2);
  const mig = M.migrerGuidesFiche(ancien);
  const n2 = mig.guides.find((g) => g.id === 'DCG2');
  ok('migration : missions du guide DCG 2 = un seul lieu de stage', /un seul lieu de stage/.test(n2.sections.find((s) => s.id === 'g2-a').contenu[1]) && mig.modifies.includes('DCG2'));
  const c2 = n2.sections.find((s) => s.id === 'g2-c').contenu;
  ok('migration : consigne « expérience personnelle » ajoutée une fois au choix de la problématique', c2.filter((t) => /expérience personnelle/.test(t)).length === 1 && c2.length === 4);
  ok('migration : sans effet sur les guides déjà à jour', M.migrerGuidesFiche(G.GUIDES_INITIAUX).modifies.length === 0);
  const perso = JSON.parse(JSON.stringify(ancien)); perso.find((g) => g.id === 'DCG2').sections.find((s) => s.id === 'g2-a').contenu[1] = 'Missions : consigne du lycée.';
  ok('migration : texte modifié par l\'équipe non touché', M.migrerGuidesFiche(perso).guides.find((g) => g.id === 'DCG2').sections.find((s) => s.id === 'g2-a').contenu[1] === 'Missions : consigne du lycée.');
  const P = chargerTs('src/lib/ficheProblematique.ts');
  ok('aide du thème : pas d\'expérience personnelle', /expérience personnelle/.test(P.CHAMPS_PROBLEMATIQUE.find((x) => x.key === 'theme').aide));

  // Plan du rapport : plus de « deux stages » en Partie 1 ; plan d'établissement corrigé à la lecture
  const R = chargerTs('src/lib/rapport.ts');
  const t = R.trameRapportDefaut(); const txt = JSON.stringify(t);
  ok('plan par défaut : aucune mention des « deux stages » ni de « DCG 1 et en DCG 2 »', !/deux stages|DCG 1 et en DCG 2/.test(txt));
  const p1 = t.parties.find((x) => x.id === 'partie1');
  ok('1.4 : missions du seul lieu retenu, l\'autre pour l\'oral', /un seul lieu de stage/.test(p1.blocs.find((b) => b.id === 'p1-missions').consigne) && /oral/.test(p1.blocs.find((b) => b.id === 'p1-missions').consigne));
  ok('auto-vérification p1-v3 : lieu de stage retenu', /lieu de stage retenu/.test(p1.verifications.find((v) => v.id === 'p1-v3').libelle));
  ok('Partie 3 : thème pas tiré de l\'expérience personnelle', t.parties.find((x) => x.id === 'partie3').attendus.some((a) => /expérience personnelle/.test(a)));
  const vieux = JSON.parse(R.LIEU_UNIQUE_TRAME.reduce((acc, [a, b]) => acc.split(JSON.stringify(b).slice(1, -1)).join(JSON.stringify(a).slice(1, -1)), txt));
  ok('plan d\'établissement à l\'ancien texte : corrigé à la lecture', /deux stages/.test(JSON.stringify(vieux)) && !/deux stages/.test(JSON.stringify(R.corrigerTrameLieuUnique(vieux))));
  const persoT = JSON.parse(JSON.stringify(vieux)); persoT.parties.find((x) => x.id === 'partie1').verifications.find((v) => v.id === 'p1-v3').libelle = 'Règle du lycée';
  ok('plan d\'établissement modifié : texte de l\'équipe gardé', R.corrigerTrameLieuUnique(persoT).parties.find((x) => x.id === 'partie1').verifications.find((v) => v.id === 'p1-v3').libelle === 'Règle du lycée');

  // 2. Interface : élève DCG 2 avec deux organisations
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('dialog', (d) => d.accept());
  const etat = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), CLE);
  await p.goto(N + '/etudiant'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await p.reload(); await p.waitForTimeout(1500);
  const prep = await p.evaluate((k) => {
    const s = JSON.parse(localStorage.getItem(k));
    const e = s.etudiants.find((x) => x.id === 'e7');
    const st = s.stages.filter((x) => x.etudiantId === e.id);
    const s1 = st.find((x) => x.niveau === 'DCG1'), s2 = st.find((x) => x.niveau === 'DCG2');
    if (s1) s1.entreprise = 'Cabinet Alpha'; if (s2) s2.entreprise = 'Société Beta';
    const m = (id, niveau, mission) => ({ id, niveau, mission, periode: 'S1', competence: 'Rigueur', difficulte: '', ue: 'UE9' });
    e.ficheOrganisation = { ...(e.ficheOrganisation || {}), memeOrganisation: false, contexte: undefined,
      missions: [m('m1', 'DCG1', 'Saisie des factures fournisseurs'), m('m2', 'DCG2', 'Rapprochement bancaire'), m('m3', 'DCG2', 'Préparation de la TVA')] };
    if (e.ficheProblematique) delete e.ficheProblematique.lieu;
    s.session.role = 'etudiant'; s.session.etudiantId = e.id;
    localStorage.setItem(k, JSON.stringify(s));
    return { deuxStages: !!(s1 && s2), fp: !!e.ficheProblematique };
  }, CLE);
  ok('Manon (DCG 2) : deux stages dans deux organisations', prep.deuxStages);
  await p.reload(); await p.waitForTimeout(1500);

  // Fiche « Thème et problématique » : lieu du thème
  let fp = p.locator('#fiche-problematique');
  await fp.getByRole('button', { name: /fiche/ }).first().click(); await p.waitForTimeout(300);
  const lieu = fp.getByTestId('lieu-theme');
  ok('fiche thème : choix du lieu de stage proposé, avec les noms des organisations', await lieu.count() === 1 && /Cabinet Alpha/.test(await lieu.innerText()) && /Société Beta/.test(await lieu.innerText()));
  ok('fiche thème : aide « pas de votre expérience personnelle »', /pas de votre expérience personnelle/.test(await fp.innerText()));
  await lieu.getByLabel(/2e stage/).check();
  ok('pas d\'alerte tant que le contexte n\'est pas choisi', await fp.getByTestId('lieu-incoherent').count() === 0);
  await fp.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(400);
  ok('lieu du thème enregistré (2e stage)', (await etat()).etudiants.find((x) => x.id === 'e7').ficheProblematique.lieu === 'stage2');

  // Fiche organisation : suggestion, puis choix d'un autre contexte → alerte + missions « pour l'oral »
  let fo = p.locator('#fiche-organisation');
  await fo.getByRole('button', { name: /fiche/ }).first().click(); await p.waitForTimeout(300);
  ok('fiche organisation : lieu du thème rappelé', /situe le thème au 2e stage \(Société Beta\)/.test(await fo.getByTestId('contexte-suggere').innerText()));
  await fo.getByTestId('choix-contexte').getByLabel(/1er stage/).check(); await p.waitForTimeout(200);
  ok('contexte 1er stage ≠ lieu du thème : alerte', await fo.getByTestId('lieu-incoherent').count() === 1);
  ok('missions du 2e stage marquées « pour l\'oral » (2)', await fo.getByTestId('mission-oral').count() === 2);
  await fo.getByTestId('choix-contexte').getByLabel(/2e stage/).check(); await p.waitForTimeout(200);
  ok('contexte = lieu du thème : plus d\'alerte, 1 mission pour l\'oral', await fo.getByTestId('lieu-incoherent').count() === 0 && await fo.getByTestId('mission-oral').count() === 1);
  await fo.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(400);
  ok('contexte enregistré (2e stage)', (await etat()).etudiants.find((x) => x.id === 'e7').ficheOrganisation.contexte === 'stage2');

  // Fiche thème : contexte maintenant fixé, changer le lieu du thème → alerte
  await p.reload(); await p.waitForTimeout(1500);
  fp = p.locator('#fiche-problematique');
  await fp.getByRole('button', { name: /fiche/ }).first().click(); await p.waitForTimeout(300);
  await fp.getByTestId('lieu-theme').getByLabel(/1er stage/).check(); await p.waitForTimeout(200);
  ok('fiche thème : lieu ≠ contexte du rapport → alerte', /retient le 2e stage \(Société Beta\)/.test(await fp.getByTestId('lieu-incoherent').innerText()));

  // Mon rapport, Partie 1 : rappel des missions
  await p.goto(N + '/etudiant/rapport'); await p.waitForTimeout(1500);
  await p.getByRole('button', { name: /Partie 1/ }).first().click().catch(() => {}); await p.waitForTimeout(400);
  const rappel = p.locator('#rappel-organisation');
  const tr = await rappel.innerText().catch(() => '');
  ok('Mon rapport : « Dans le rapport : les 2 missions du 2e stage »', /Dans le rapport : les 2 missions du 2e stage \(Société Beta\)/.test(tr));
  ok('Mon rapport : la mission du 1er stage est « pour l\'oral »', /L'autre mission \(autre lieu de stage\) ne va pas dans le rapport/.test(tr) && /pour l'oral/.test(tr));
  const rapport = await rappel.locator('tbody tr').allInnerTexts();
  ok('Mon rapport : missions du rapport en premier', /Rapprochement/.test(rapport[0]) && /Saisie des factures/.test(rapport[2]));

  const page = await p.locator('main').innerText();
  ok('Mon rapport, Partie 1 : plus de « missions des deux stages »', !/deux stages/.test(page.replace(/Vos deux stages ont eu lieu/g, '')));
  ok('Mon rapport : rappel « un seul lieu de stage » et « expérience personnelle » en haut de page', /Un seul lieu de stage à l'écrit/.test(page) && /expérience personnelle/.test(page));

  // Partie 3 : lieu du thème dans le rappel
  await p.getByRole('button', { name: /Partie 3/ }).first().click().catch(() => {}); await p.waitForTimeout(400);
  const vue = p.locator('#rappel-problematique').getByTestId('lieu-theme-vue');
  ok('Mon rapport, Partie 3 : lieu du thème affiché', await vue.count() === 1 && /2e stage/.test(await vue.innerText()));

  // Élève DCG 1 : pas de choix de lieu
  await p.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.session.etudiantId = 'e1'; localStorage.setItem(k, JSON.stringify(s)); }, CLE);
  await p.goto(N + '/etudiant'); await p.waitForTimeout(1500);
  ok('DCG 1 : pas de choix du lieu du thème', await p.getByTestId('lieu-theme').count() === 0);

  ok('aucune erreur JavaScript', errs.length === 0);
  if (errs.length) console.log(errs.slice(0, 5));
  await browser.close();
  console.log(echecs ? `${echecs} ÉCHEC(S)` : 'TOUT EST OK');
  process.exit(echecs ? 1 : 0);
})();
