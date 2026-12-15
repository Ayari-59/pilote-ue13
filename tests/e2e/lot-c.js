// Lot C de l'audit du 05/12 : P3 (plan en 3 structures, titres à reformuler), P5 (compétences UE 13 du tuteur),
// P7 (fiche organisation allégée en DCG 1), P8 (journal étiqueté relié aux fiches), P9 (auto-positionnement).
// Sur l'application Next en démonstration (next start -p 3013). Lancer depuis tests/e2e : node lot-c.js
const { chromium } = require('playwright');
const { chargerTs } = require('./reel');
const N = process.env.APPLI || 'http://localhost:3013';
const SORTIE = process.env.CAPTURES || '/var/tmp/e2e';
const CLE = 'ue13-suivi-dcg-v5';
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
const jour = (n) => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

(async () => {
  // Règles pures
  const F = chargerTs('src/lib/ficheProblematique.ts');
  const O = chargerTs('src/lib/ficheOrganisation.ts');
  const R = chargerTs('src/lib/rules.ts');
  const fiche = { theme: 'Relances clients', constat: 'Retards de paiement', question: 'Comment réduire le délai de paiement des clients ?', uePrincipale: 'UE 6', perimetre: 'Service clients', enjeu: 'la trésorerie', donnees: 'Balance âgée', methode: 'Entretiens', sources: 'Manuel', plan: [] };
  const s1 = F.proposerPlan(fiche, (u) => u, 'diagnostic'), s2 = F.proposerPlan(fiche, (u) => u, 'comparative'), s3 = F.proposerPlan(fiche, (u) => u, 'evaluation');
  ok('P3 : trois structures différentes', F.STRUCTURES_PLAN.length === 3 && s2[1].titre.includes('Deux pratiques comparées') && s3[0].titre.includes('dispositif') && s1[1].titre.startsWith('3.2 Diagnostic'));
  ok('P3 : titres proposés = exemples, plan non déposable tel quel', s2.every((x) => x.exemple === x.titre) && !F.planDeposable({ ...fiche, plan: s2 }));
  ok('P3 : plan écrit par l\'élève (sans exemple) déposable', F.planDeposable({ ...fiche, plan: [1, 2, 3, 4].map((i) => ({ id: 'x' + i, titre: '3.' + i + ' Mon titre', contenu: '' })) }));
  const pleine = { missions: [1, 2, 3].map((i) => ({ id: 'm' + i, niveau: 'DCG1', mission: 'M', periode: 'juin', competence: 'C', ue: 'UE 9', difficulte: '' })) };
  for (const c of O.CHAMPS_IDENTITE) pleine[c] = 'x';
  ok('P7 : DCG 1 = 1.1 (6 champs) + missions : 7 / 7', O.avancementFicheOrganisation(pleine, false).total === 7 && O.avancementFicheOrganisation(pleine, false).remplis === 7);
  ok('P7 : DCG 2 inchangé (25 avec deux organisations)', O.avancementFicheOrganisation(pleine, true).total === 25);
  ok('P5 : 5 compétences UE 13 par défaut, 4 niveaux + « non observé »', R.COMPETENCES_UE13.length === 5 && R.NIVEAUX_UE13.length === 5 && R.libelleNiveauUE13(0) === 'Non observé');
  ok('P5 : évaluation UE 13 complète seulement si chaque compétence est située', !R.ue13Complet({ oral: 3 }) && R.ue13Complet({ oral: 3, ecrit: 0, information: 2, equipe: 4, confidentialite: 1 }));

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('dialog', (d) => d.accept());
  const etat = (f, arg) => p.evaluate(([k, f, arg]) => { const s = JSON.parse(localStorage.getItem(k)); new Function('s', 'arg', f)(s, arg); localStorage.setItem(k, JSON.stringify(s)); }, [CLE, f, arg]);
  const lire = (id) => p.evaluate(([k, id]) => JSON.parse(localStorage.getItem(k)).etudiants.find((x) => x.id === id), [CLE, id]);
  const role = (r, id) => etat('s.session.role = arg[0]; if (arg[0] === "tuteur") s.session.tuteurId = arg[1]; else if (arg[1]) s.session.etudiantId = arg[1];', [r, id]);
  await p.goto(N + '/etudiant'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await p.reload(); await p.waitForFunction((k) => !!localStorage.getItem(k), CLE, { timeout: 15000 }); await p.waitForTimeout(500);
  const sansCollant = () => p.addStyleTag({ content: '.sticky{position:static!important}' }).catch(() => {});

  // P7 : un élève de DCG 1
  const dcg1 = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).etudiants.find((x) => x.promo === 'DCG1').id, CLE);
  await role('etudiant', dcg1); await p.reload(); await p.waitForTimeout(1500); await sansCollant();
  const orga = p.locator('#fiche-organisation');
  ok('P7 : compteur DCG 1 sur 7', /\/ 7\b/.test(await orga.innerText()));
  await orga.getByRole('button', { name: /Remplir la fiche|Compléter la fiche/ }).click(); await p.waitForTimeout(300);
  let to = await orga.innerText();
  ok('P7 : 1.1 et 1.4 affichés, 1.2 et 1.3 masqués', /1\.1 L'organisation/i.test(to) && /1\.4 Missions/i.test(to) && !/1\.2 Structure/i.test(to) && !/1\.3 Le service/i.test(to));
  await orga.getByTestId('dcg1-allege').scrollIntoViewIfNeeded();
  await orga.screenshot({ path: SORTIE + '/1-dcg1-fiche-allegee.png' }).catch(() => {});
  await orga.getByRole('button', { name: /Remplir aussi 1\.2 et 1\.3/ }).click(); await p.waitForTimeout(200);
  to = await orga.innerText();
  ok('P7 : 1.2 et 1.3 accessibles en facultatif', /1\.2 Structure[^\n]*facultatif en DCG 1/i.test(to) && /1\.3 Le service[^\n]*facultatif/i.test(to));

  // P9 : pas d'auto-positionnement en DCG 1 (l'après-stage DCG 1 se fait en DCG 2)
  ok('P9 : pas de carte d\'auto-positionnement en DCG 1', await p.locator('#auto-positionnement').count() === 0);
  const R2 = R;
  ok('P9 : période = stage de DCG 1 en DCG 2, stage de DCG 2 en DCG 3', R2.periodeAutoPositionnement({ stages: [] }, { id: 'x', promo: 'DCG2' }) === 'DCG1'
    && R2.periodeAutoPositionnement({ stages: [] }, { id: 'x', promo: 'DCG3' }) === 'DCG2'
    && R2.periodeAutoPositionnement({ stages: [] }, { id: 'x', promo: 'DCG3', autoPositionnement: { DCG2: {} } }) === 'DCG3'
    && R2.periodeAutoPositionnement({ stages: [] }, { id: 'x', promo: 'DCG1' }) === null);

  // P8 : journal de Manon (DCG 2)
  await role('etudiant', 'e7'); await p.reload(); await p.waitForTimeout(1500); await sansCollant();
  const j = p.locator('#journal');
  ok('P8 : entrées étiquetées (badges)', (await j.innerText()).includes('Situation de communication') && (await j.innerText()).includes('Partie 1 · mission'));
  const avant = (await lire('e7')).ficheOrganisation.missions.length;
  await j.getByRole('button', { name: 'Ajouter aux missions (fiche organisation)' }).click(); await p.waitForTimeout(300);
  const m7 = await lire('e7');
  ok('P8 : entrée « Partie 1 » envoyée comme mission', m7.ficheOrganisation.missions.length === avant + 1 && m7.ficheOrganisation.missions.slice(-1)[0].mission.startsWith('Première semaine') && !!m7.journal.find((x) => x.id === 'j7a').envoyeLe);
  await j.getByRole('button', { name: 'Ajouter aux notes de la Partie 2' }).click(); await p.waitForTimeout(300);
  ok('P8 : situation de communication envoyée dans les notes de la Partie 2', /16\/06\/2026 : Appel d'un client/.test((await lire('e7')).suiviRapport?.partie2?.notes ?? ''));
  await j.getByRole('textbox', { name: 'Nouvelle entrée du journal' }).fill('La cheffe comptable trouve que les corrections manuelles retardent la clôture.');
  await j.getByRole('button', { name: 'Piste de problématique' }).click();
  await j.getByRole('button', { name: 'Ajouter', exact: true }).click(); await p.waitForTimeout(300);
  await j.getByRole('button', { name: 'Ajouter au constat (fiche problématique)' }).click(); await p.waitForTimeout(300);
  ok('P8 : piste envoyée dans le constat de la fiche problématique', /corrections manuelles retardent la clôture/.test((await lire('e7')).ficheProblematique.constat));
  await j.screenshot({ path: SORTIE + '/3-journal-etiquete.png' });
  const apAvant = await p.locator('#auto-positionnement').innerText();
  ok('P9 : Manon (DCG 2, stage de DCG 2 pas fait) : positionnement « Après le stage de DCG 1 » déjà fait', /Après le stage de DCG 1/.test(apAvant) && /Fait le/.test(apAvant));
  ok('P8 : mission envoyée rattachée au stage de DCG 1 (entrée de juin 2026)', (await lire('e7')).ficheOrganisation.missions.slice(-1)[0].niveau === 'DCG1');

  // P3 : plan de Lucas (fiche en brouillon) avec la structure « étude comparative »
  await role('etudiant', 'e8'); await p.reload(); await p.waitForTimeout(1500); await sansCollant();
  const fp = p.locator('#fiche-problematique');
  await fp.getByRole('button', { name: /Compléter la fiche|Remplir la fiche/ }).click(); await p.waitForTimeout(300);
  ok('P3 : choix de 3 structures', await fp.getByRole('radio').count() - await fp.getByTestId('lieu-theme').getByRole('radio').count() === 3);
  await fp.getByRole('radio', { name: /Étude comparative/ }).check();
  await fp.getByRole('button', { name: /Proposer un plan|Proposer à nouveau/ }).click(); await p.waitForTimeout(300);
  const titres = await fp.getByRole('textbox', { name: 'Titre' }).evaluateAll((els) => els.map((x) => x.value));
  ok('P3 : plan « étude comparative » proposé', titres.length === 4 && /Deux pratiques comparées/.test(titres[1]));
  ok('P3 : 4 titres signalés « exemple à reformuler »', await fp.getByTestId('titre-exemple').count() === 4);
  await fp.getByTestId('titre-exemple').first().scrollIntoViewIfNeeded();
  await fp.screenshot({ path: SORTIE + '/4-plan-structures-a-reformuler.png' });

  // P5 : évaluation du tuteur (stage de Manon terminé)
  await etat('const st = s.stages.find((x) => x.id === "s7b"); st.dateDebut = arg[0]; st.dateFin = arg[1];', [jour(-40), jour(-1)]);
  await role('tuteur', 'ty3'); await p.goto(N + '/tuteur'); await p.waitForTimeout(1500); await sansCollant();
  const b = p.getByRole('button', { name: /Manon Girard/ }); if (await b.count()) { await b.first().click(); await p.waitForTimeout(300); }
  const ev = p.locator('#tache-evaluation');
  ok('P5 : section « Communication professionnelle (UE 13) » avec 5 compétences', await ev.getByTestId('eval-ue13').count() === 1 && await ev.getByTestId('eval-ue13').locator('fieldset').count() === 5);
  ok('P5 : niveaux décrits (À travailler … Maîtrisé, Non observé)', /À travailler[\s\S]*En progrès[\s\S]*Acquis[\s\S]*Maîtrisé[\s\S]*Non observé/.test(await ev.getByTestId('eval-ue13').locator('fieldset').first().innerText()));
  const fs = ev.getByTestId('eval-ue13').locator('fieldset');
  for (let i = 0; i < 5; i++) await fs.nth(i).locator('label').nth(i === 4 ? 4 : 2).click();
  for (const lab of ['Compétences techniques', 'Posture professionnelle', 'Autonomie', 'Appréciation globale']) {
    const g = ev.locator('div, fieldset').filter({ hasText: lab }).last(); await g.getByRole('button').nth(3).click().catch(() => {});
  }
  const transmettre = ev.getByRole('button', { name: /Transmettre l'évaluation/ });
  if (await transmettre.isDisabled()) { // étoiles : repli sur les boutons radio éventuels
    const etoiles = ev.locator('[aria-label*="sur 5"], [aria-label*="étoile"]'); const n = await etoiles.count();
    for (let i = 0; i < n; i += 5) await etoiles.nth(i + 3).click().catch(() => {});
  }
  await ev.getByTestId('eval-ue13').screenshot({ path: SORTIE + '/5-tuteur-competences-ue13.png' });
  ok('P5 : évaluation transmissible une fois tout situé', !(await transmettre.isDisabled()));
  await transmettre.click(); await p.waitForTimeout(400);
  const s7b = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).stages.find((x) => x.id === 's7b'), CLE);
  ok('P5 : niveaux UE 13 enregistrés', s7b.evaluation?.ue13 && s7b.evaluation.ue13.oral === 3 && s7b.evaluation.ue13.confidentialite === 0);

  // P9 : Manon se positionne en fin de DCG 2 et voit le regard du tuteur
  await role('etudiant', 'e7'); await p.goto(N + '/etudiant'); await p.waitForTimeout(1500); await sansCollant();
  const ap7 = p.locator('#auto-positionnement');
  await ap7.getByRole('button', { name: 'Me positionner' }).click(); await p.waitForTimeout(200);
  const g7 = ap7.locator('fieldset'); for (let i = 0; i < 5; i++) await g7.nth(i).locator('label').nth(i === 0 ? 0 : 2).click();
  await ap7.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(300);
  const t7 = await ap7.innerText();
  if (!/au moins deux niveaux/.test(t7)) console.log(t7);
  ok('P9 : après le stage de DCG 2, nouveau positionnement, l\'ancien dans « précédents »', /Après le stage de DCG 2/.test(t7) && /Mes positionnements précédents \(après le stage de dcg 1\)/i.test(t7));
  ok('P9 : comparaison élève / tuteur affichée', /Tuteur \(Industries Mécaniques du Centre\)/i.test(t7) && /au moins deux niveaux d'écart/.test(t7));
  await ap7.screenshot({ path: SORTIE + '/6-auto-positionnement-comparaison.png' });

  // Équipe : dossier, réglages, module
  await role('admin'); await p.goto(N + '/admin/reglages'); await p.waitForTimeout(1500);
  const onglet = p.getByRole('tab', { name: 'Listes de référence', exact: true }); if (await onglet.count()) { await onglet.first().click(); await p.waitForTimeout(500); }
  ok('Réglages : liste « Compétences UE 13 observées en stage »', (await p.locator('main').innerText()).includes('Compétences UE 13 observées en stage'));
  const ongletE = p.getByRole('tab', { name: /Établissement/ }); if (await ongletE.count()) { await ongletE.first().click(); await p.waitForTimeout(500); }
  const sw = p.getByRole('switch', { name: 'Module Autopositionnement des étudiants' });
  ok('Réglages : module « Autopositionnement » désactivable', await sw.count() === 1);
  if (await sw.count()) {
    await sw.click(); await p.waitForTimeout(300);
    await role('etudiant', 'e7'); await p.goto(N + '/etudiant'); await p.waitForTimeout(1500);
    ok('module désactivé : carte masquée pour l\'élève', await p.locator('#auto-positionnement').count() === 0);
  }

  ok('aucune erreur JS', errs.filter((x) => !/favicon|404/.test(x)).length === 0);
  if (errs.length) console.log(errs.slice(0, 5));
  await browser.close();
  console.log(echecs ? `${echecs} échec(s)` : 'Tout est OK');
  process.exit(echecs ? 1 : 0);
})();
