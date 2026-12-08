// Reprise en cours d'année : bouton « Fait et validé » du dossier élève (étapes faites avant SupStage ou sur papier).
// Site statique de démonstration (node preview/build.mjs, servi sur http://localhost:8080) : node fait-et-valide.js
const { chromium } = require('playwright');
const B = process.env.BASE_STATIQUE || 'http://localhost:8080/';
const CLE = 'ue13-suivi-dcg-v5';
let fails = 0; const ok = (l, c, d) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); if (!c && d) console.log('     ' + String(d).slice(0, 300)); };

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }); await p.reload(); await p.waitForTimeout(1000);
  const voir = async (role, id, route) => {
    for (let i = 0; i < 2; i++) {
      await p.evaluate(([k, r, id]) => { const s = JSON.parse(localStorage.getItem(k)); s.session.role = r; if (r === 'etudiant') s.session.etudiantId = id; if (r === 'tuteur') s.session.tuteurId = id; localStorage.setItem(k, JSON.stringify(s)); }, [CLE, role, id]);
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
  const faire = async (d, libelle) => { await d.locator('li', { hasText: libelle }).getByRole('button', { name: 'Fait et validé' }).click(); await p.waitForTimeout(200); };

  // Rubrique repliée par défaut, absente quand il n'y a rien à reprendre
  await voir('equipe', '', 'equipe-etudiants');
  await p.locator('tr', { hasText: 'Léa' }).getByRole('button', { name: 'Dossier' }).click(); await p.waitForTimeout(300);
  ok('Léa (DCG 1, rien à reprendre) : pas de rubrique', (await p.locator('[data-testid="reprise-annee"]').count()) === 0);
  await p.keyboard.press('Escape');

  // DCG 2 : plan P3, accord tuteur, V1, évaluation du stage DCG 1
  let d = await dossier('Théo');
  ok('Théo : rubrique « Reprise en cours d\'année »', /Reprise en cours d'année/i.test(await p.locator('[role="dialog"]').innerText()), await p.locator('[role="dialog"]').innerText());
  ok('Théo : lignes plan, accord, V1, V2, évaluation', /Plan de la Partie 3/.test(await d.innerText()) && /Accord du tuteur/.test(await d.innerText()) && /V1 · Partie 1/.test(await d.innerText()) && /Évaluation du tuteur/.test(await d.innerText()));
  await faire(d, 'Plan de la Partie 3'); await faire(d, 'Accord du tuteur'); await faire(d, 'V1 · Partie 1'); await faire(d, 'Évaluation du tuteur');
  let t = await d.innerText();
  ok('Théo : 4 étapes « Fait et validé le … par l\'équipe pédagogique »', (t.match(/Fait et validé le .+ par l'équipe pédagogique, hors SupStage/g) || []).length === 4, t);
  let s = await etat(); let e = s.etudiants.find((x) => x.id === 'e10');
  ok('Théo : plan validé, accord donné, V1 remise', e.ficheProblematique.statutPlan === 'Validé' && /fait et validé hors SupStage/.test(e.ficheProblematique.accordTuteurPar || '') && e.rapport.versions.some((v) => v.label === 'V1' && v.faitEtValide && v.fichier === 'Remise hors SupStage'));
  const stEval = s.stages.find((x) => x.etudiantId === 'e10' && x.evaluation?.faitEtValide);
  ok('Théo : évaluation marquée faite et validée', Boolean(stEval));
  ok('Théo : rien de « déposé à corriger » ajouté', ['partie1', 'partie2', 'partie3'].every((k) => e.rapport[k].statut !== 'Déposé'));
  await p.keyboard.press('Escape');

  t = await voir('equipe', '', 'equipe-evaluations');
  ok('Évaluations : « Hors SupStage » au lieu d\'une note', /Hors SupStage/.test(t), t.slice(0,1500));
  t = await voir('equipe', '', 'equipe-rapport');
  await p.getByRole('tab', { name: /^Rapports reçus/ }).click(); await p.waitForTimeout(200);
  await p.getByRole('button', { name: /^DCG 2/ }).or(p.getByRole('radio', { name: /^DCG 2/ })).first().click(); await p.waitForTimeout(200);
  ok('Rapports reçus : « Fait et validé hors SupStage » pour la V1 de Théo', /Fait et validé hors SupStage le/.test(await p.locator('main').innerText()), (await p.locator('main').innerText()).slice(0,1500));
  const dernier = stEval && s.stages.filter((x) => x.tuteurId === stEval.tuteurId).sort((a, b) => b.dateDebut.localeCompare(a.dateDebut))[0];
  if (dernier && dernier.id === stEval.id) {
    await voir('tuteur', stEval.tuteurId, 'tuteur');
    const tt = await p.locator('main').innerText();
    ok('Tuteur : « Évaluation déjà remise »', /Évaluation déjà remise/.test(tt));
  }
  t = await voir('etudiant', 'e10', 'etudiant');
  ok('Théo (élève) : plan P3 validé visible', /Plan de la Partie 3/.test(t) && !/Faire valider le plan/.test(t));

  // Annuler
  d = await dossier('Théo');
  await d.locator('li', { hasText: 'V1 · Partie 1' }).getByRole('button', { name: 'Annuler' }).click(); await p.waitForTimeout(200);
  e = (await etat()).etudiants.find((x) => x.id === 'e10');
  ok('Annuler retire la V1 remise hors SupStage', !e.rapport.versions.some((v) => v.label === 'V1' && v.faitEtValide));
  ok('Rubrique ouverte quand des étapes sont déjà faites', (await d.getAttribute('open')) !== null);
  await p.keyboard.press('Escape');

  // DCG 1 : candidatures envoyées avant SupStage
  d = await dossier('Chloé');
  await d.locator('li', { hasText: 'Candidatures' }).getByRole('spinbutton').fill('3');
  await faire(d, 'Candidatures');
  e = (await etat()).etudiants.find((x) => x.id === 'e5');
  ok('Chloé : 3 candidatures hors SupStage enregistrées', e.candidaturesFaitEtValide?.nombre === 3);
  await p.keyboard.press('Escape');
  t = await voir('etudiant', 'e5', 'etudiant');
  ok('Chloé (élève) : « dont 3 faite(s) et validée(s) hors SupStage »', /dont 3 faite\(s\) et validée\(s\) hors SupStage/.test(t));

  // DCG 2 : fiche d'observation rendue sur papier
  d = await dossier('Sarah');
  ok('Sarah : ligne fiche d\'observation', /Fiche d'observation/i.test(await d.innerText()), await d.innerText());
  if (/Fiche d'observation/i.test(await d.innerText())) {
    await faire(d, 'iche d');
    e = (await etat()).etudiants.find((x) => x.id === 'e9');
    ok('Sarah : fiche validée et marquée', e.ficheObservation.statut === 'Validé' && Boolean(e.ficheObservation.faitEtValide));
  }

  ok('Aucune erreur JavaScript', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(fails ? `\n${fails} échec(s)` : '\nTout est OK'); process.exit(fails ? 1 : 0);
})();
