// Reprise en cours d'année (suite) : élève inscrit directement en DCG 2 / DCG 3, CV et LM validés avant SupStage.
// Site statique de démonstration (node preview/build.mjs, servi sur http://localhost:8080) : node annee-anterieure.js
const { chromium } = require('playwright');
const B = process.env.BASE_STATIQUE || 'http://localhost:8080/';
const CLE = 'ue13-suivi-dcg-v5';
const CAP = process.env.CAPTURES;
let fails = 0; const ok = (l, c, d) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); if (!c && d) console.log('     ' + String(d).slice(0, 400)); };

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }); await p.reload(); await p.waitForTimeout(1000);
  // Deux nouveaux élèves sans rien dans SupStage : Nina (DCG 2) et Paul (DCG 3)
  await p.evaluate((k) => {
    const s = JSON.parse(localStorage.getItem(k)); const base = s.etudiants.find((x) => x.id === 'e5');
    s.etudiants.push({ ...JSON.parse(JSON.stringify(base)), id: 'n1', prenom: 'Nina', nom: 'Nouvelle', email: 'nina@x.fr', promo: 'DCG2', statutInscription: 'Inscrit cursus complet', tuteurPedagogiqueId: undefined });
    s.etudiants.push({ ...JSON.parse(JSON.stringify(base)), id: 'n2', prenom: 'Paul', nom: 'Nouveau', email: 'paul@x.fr', promo: 'DCG3', statutInscription: 'Inscrit cursus complet', tuteurPedagogiqueId: undefined });
    localStorage.setItem(k, JSON.stringify(s));
  }, CLE);
  const voir = async (role, id, route) => {
    for (let i = 0; i < 2; i++) {
      await p.evaluate(([k, r, id]) => { const s = JSON.parse(localStorage.getItem(k)); s.session.role = r; if (r === 'etudiant') s.session.etudiantId = id; localStorage.setItem(k, JSON.stringify(s)); }, [CLE, role, id]);
      await p.goto(B + '#' + route); await p.reload(); await p.waitForTimeout(900);
    }
    return p.locator('main').innerText();
  };
  const etat = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), CLE);
  const dossier = async (nom) => {
    await voir('equipe', '', 'equipe-etudiants');
    await p.locator('tr', { hasText: nom }).getByRole('button', { name: 'Dossier' }).click(); await p.waitForTimeout(300);
    const d = p.locator('[data-testid="reprise-annee"]');
    if ((await d.getAttribute('open')) === null) await d.locator('summary').click();
    await p.waitForTimeout(100);
    return d;
  };
  const faire = async (d, libelle) => { await d.locator('li', { hasText: libelle }).getByRole('button', { name: 'Fait et validé' }).first().click(); await p.waitForTimeout(250); };

  // DCG 2 : « Année DCG 1 déjà validée » en un clic
  let d = await dossier('Nina');
  let t = await d.innerText();
  ok('Nina : lignes « Année DCG 1 déjà validée », CV, Lettre de motivation', /Année DCG 1 déjà validée/.test(t) && /\nCV\n/.test('\n' + t) && /Lettre de motivation/.test(t), t);
  ok('Nina : pas de ligne « Année DCG 2 »', !/Année DCG 2/.test(t));
  if (CAP) await p.locator('[role="dialog"]').screenshot({ path: `${CAP}/1-dossier-dcg2-avant.png` });
  await faire(d, 'Année DCG 1');
  t = await d.innerText();
  ok('Nina : « Année DCG 1 validée : stage de 3 semaines crédité »', /Année DCG 1 validée : stage de 3 semaines crédité/.test(t), t);
  let s = await etat(); let e = s.etudiants.find((x) => x.id === 'n1');
  const st = s.stages.find((x) => x.etudiantId === 'n1');
  ok('Nina : stage DCG 1 crédité (attestation vérifiée, hors SupStage)', st && st.niveau === 'DCG1' && st.semaines === 3 && st.attestation.statut === 'Validée équipe' && st.horsSupStage, JSON.stringify(st));
  ok('Nina : CV, LM et fiche d\'observation validés hors SupStage', e.cv.statut === 'Validé' && e.cv.faitEtValide && e.lm.statut === 'Validé' && e.lm.faitEtValide && e.ficheObservation.statut === 'Validé' && !e.cv.fichier);
  ok('Nina : stage passé, aucune alerte (« Dossier à jour »)', /Dossier à jour/.test(await p.locator('[role="dialog"]').innerText()));
  ok('Nina : pas de ligne évaluation/visa pour ce stage', !/Évaluation du tuteur \(Stage DCG 1/.test(t) && !/Visa de confidentialité \(Stage DCG 1/.test(t), t);
  if (CAP) await p.locator('[role="dialog"]').screenshot({ path: `${CAP}/2-dossier-dcg2-apres.png` });
  // Annuler : le stage disparaît, CV/LM/fiche restent annulables à part
  await d.locator('li', { hasText: 'Année DCG 1' }).getByRole('button', { name: 'Annuler' }).click(); await p.waitForTimeout(250);
  s = await etat();
  ok('Nina : annuler retire le stage hors SupStage', !s.stages.some((x) => x.etudiantId === 'n1'));
  await d.locator('li', { hasText: 'Lettre de motivation' }).getByRole('button', { name: 'Annuler' }).click(); await p.waitForTimeout(250);
  s = await etat(); e = s.etudiants.find((x) => x.id === 'n1');
  ok('Nina : annuler la LM la remet « Non déposé »', e.lm.statut === 'Non déposé' && !e.lm.faitEtValide && e.cv.statut === 'Validé');
  await p.keyboard.press('Escape');

  // DCG 3 : deux années antérieures
  d = await dossier('Paul');
  t = await d.innerText();
  ok('Paul (DCG 3) : lignes Année DCG 1 et Année DCG 2', /Année DCG 1 déjà validée/.test(t) && /Année DCG 2 déjà validée/.test(t), t);
  await faire(d, 'Année DCG 2');
  s = await etat();
  const st2 = s.stages.find((x) => x.etudiantId === 'n2' && x.niveau === 'DCG2');
  ok('Paul : stage DCG 2 de 5 semaines crédité', st2 && st2.semaines === 5 && st2.horsSupStage);
  await p.keyboard.press('Escape');

  // Page Parcours DCG 1 : bouton « Fait et validé » à côté de « En attente du dépôt » (CV/LM non déposés)
  t = await voir('equipe', '', 'equipe-dcg1');
  const carte = p.locator('section').filter({ hasText: 'Chloé Lambert' }).filter({ hasText: 'Curriculum vitae' });
  ok('Parcours DCG 1 : bouton « Fait et validé » pour le CV de Chloé', (await carte.getByRole('button', { name: 'Fait et validé' }).count()) === 2);
  await carte.getByRole('button', { name: 'Fait et validé' }).first().click(); await p.waitForTimeout(250);
  ok('Parcours DCG 1 : « Fait et validé le … hors SupStage » affiché', /Fait et validé le .+ hors SupStage/.test(await carte.innerText()), await carte.innerText());
  if (CAP) await carte.screenshot({ path: `${CAP}/3-parcours-dcg1-cv.png` });
  s = await etat(); e = s.etudiants.find((x) => x.id === 'e5');
  ok('Chloé : CV validé hors SupStage', e.cv.statut === 'Validé' && e.cv.faitEtValide);
  await carte.getByRole('button', { name: 'Annuler la validation' }).click(); await p.waitForTimeout(250);
  s = await etat(); e = s.etudiants.find((x) => x.id === 'e5');
  ok('Chloé : « Annuler la validation » remet « Non déposé »', e.cv.statut === 'Non déposé' && !e.cv.faitEtValide);

  // Côté élève
  await p.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); const e = s.etudiants.find((x) => x.id === 'n1'); e.lm = { statut: 'Validé', valideLe: '2026-12-09', faitEtValide: { le: '2026-12-09', par: "l'équipe pédagogique" } }; localStorage.setItem(k, JSON.stringify(s)); }, CLE);
  ok('Élève : aucune erreur JS', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(fails ? `\n${fails} échec(s)` : '\nTout est OK'); process.exit(fails ? 1 : 0);
})();
