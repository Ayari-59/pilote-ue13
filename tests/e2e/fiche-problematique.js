// Fiche « Thème et problématique » (préparation de la Partie 3) et validation du plan par l'équipe,
// sur l'application Next en démonstration (next build sans NEXT_PUBLIC_MODE_CONNECTE, next start -p 3013).
// Lancer depuis tests/e2e : node fiche-problematique.js
const { chromium } = require('playwright');
const { chargerTs } = require('./reel');
const N = process.env.APPLI || 'http://localhost:3013';
const SORTIE = process.env.CAPTURES || '/var/tmp/e2e';
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
const CLE = 'ue13-suivi-dcg-v5';

(async () => {
  // 1. Règles pures
  const F = chargerTs('src/lib/ficheProblematique.ts');
  const R = chargerTs('src/lib/rapport.ts');
  ok('thème sans question : refusé', !F.controleQuestion('La facturation dans les cabinets comptables').ok);
  ok('question fermée : signalée', F.controleQuestion('Est-ce que la clôture mensuelle peut être réduite à 5 jours ?').fermee
    && !F.controleQuestion('Est-ce que la clôture mensuelle peut être réduite à 5 jours ?').ok);
  ok('question ouverte et précise : acceptée', F.controleQuestion('Dans quelle mesure la relance client réduit-elle le BFR d\'une PME ?').ok);
  const fiche = { theme: 'La relance client', constat: 'Le délai client moyen est de 68 jours', enjeu: 'la trésorerie', question: 'Comment réduire le délai de paiement des clients d\'une PME de négoce ?',
    uePrincipale: 'UE 6', ueSecondaire: 'UE 11', perimetre: 'Service crédit client, 2027', donnees: 'Balance âgée', methode: 'Entretiens', sources: 'Manuel UE 6', accordTuteur: true, plan: [] };
  const RG = chargerTs('src/lib/rules.ts');
  const plan = F.proposerPlan(fiche, RG.libelleUE);
  const blocsP3 = R.trameRapportDefaut().parties.find((p) => p.id === 'partie3').blocs.map((b) => b.id);
  ok('plan proposé : 3.1 à 3.4, reliés aux blocs du plan balisé de la Partie 3', plan.length === 4 && plan.every((p) => blocsP3.includes(p.id)) && plan[0].titre.startsWith('3.1'));
  ok('plan proposé : reprend UE, constat, enjeu et question', plan[0].titre.includes('Finance d') && plan[0].titre.includes('Contrôle de gestion')
    && plan[1].titre.includes('le délai client moyen') && plan[2].titre.includes('la trésorerie') && plan[3].contenu.includes(fiche.question));
  ok('fiche vide : 0 / 11', F.avancementFicheProblematique(undefined).remplis === 0 && F.avancementFicheProblematique(undefined).total === 11);
  // Audit P3 : les titres proposés sont des exemples à reformuler avant dépôt
  const reformule = plan.map((x, i) => ({ ...x, titre: `3.${i + 1} Titre reformulé par l'élève` }));
  ok('fiche complète avec plan proposé tel quel : 11 / 11 mais non déposable (titres d\'exemple)', F.avancementFicheProblematique({ ...fiche, plan }).remplis === 11 && !F.planDeposable({ ...fiche, plan }) && F.titresNonReformules({ ...fiche, plan }).length === 4);
  ok('titres reformulés : plan déposable', F.planDeposable({ ...fiche, plan: reformule }));
  ok('sans UE principale : plan non déposable', !F.planDeposable({ ...fiche, uePrincipale: undefined, plan: reformule }));
  const e = { rapport: { problematiques: [{ id: 'a', intitule: 'Le tableau de bord', ue: 'UE 11', statut: 'Validée' }, { id: 'b', intitule: 'Comment fiabiliser la clôture mensuelle ?', ue: 'UE 10', statut: 'Retenue' }] } };
  ok('pré-remplissage depuis la piste retenue (question + UE)', F.ficheProblematiqueVide(e).question === 'Comment fiabiliser la clôture mensuelle ?' && F.ficheProblematiqueVide(e).uePrincipale === 'UE 10');

  // 2. Interface
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  let invite = null; p.on('dialog', (d) => d.accept(d.type() === 'prompt' ? invite ?? '' : undefined));
  const etat = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), CLE);
  const session = (id) => p.evaluate(([k, id]) => { const s = JSON.parse(localStorage.getItem(k)); s.session.etudiantId = id; localStorage.setItem(k, JSON.stringify(s)); }, [CLE, id]);
  const sansCollant = () => p.addStyleTag({ content: '.sticky{position:static!important}' });
  await p.goto(N + '/etudiant'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await p.reload(); await p.waitForTimeout(1500);

  // DCG 1 : pas de fiche
  ok('DCG 1 (Léa) : pas de fiche « Thème et problématique »', await p.locator('#fiche-problematique').count() === 0);

  // DCG 2 (Lucas) : remplir la fiche
  await session('e8'); await p.reload(); await p.waitForTimeout(1500);
  const carte = p.locator('#fiche-problematique');
  ok('DCG 2 : carte présente, plan en brouillon, UE reprise de la piste validée (1 / 11)', await carte.count() === 1 && (await carte.innerText()).includes('1 / 11') && /plan en brouillon/i.test(await carte.innerText()));
  await carte.getByRole('button', { name: 'Compléter la fiche' }).click(); await p.waitForTimeout(300);
  const champ = (debut) => carte.getByRole('textbox', { name: new RegExp('^' + debut) });
  await champ('Thème').fill('La relance des clients dans une PME de négoce');
  await champ('Constat de terrain').fill('Le délai moyen de paiement des clients est passé de 45 à 68 jours en un an.');
  await champ('Enjeu pour').fill('Limiter le recours au découvert bancaire');
  await champ('Question problématique').fill('Est-ce que la relance réduit les retards ?');
  ok('question fermée : avertissement affiché', /question fermée/i.test(await carte.innerText()));
  await champ('Question problématique').fill('Comment réduire durablement les retards de paiement des clients d\'une PME de négoce ?');
  ok('question ouverte : 3 contrôles verts', await carte.getByRole('list', { name: 'Contrôle de la question' }).locator('.text-emerald-700').count() === 3);
  ok('UE principale pré-remplie (UE 11)', await carte.getByRole('combobox', { name: /^UE principale/ }).inputValue() === 'UE 11');
  await carte.getByRole('combobox', { name: /^UE principale/ }).selectOption('UE 6');
  await champ('Périmètre').fill('Service crédit client, janvier à juin 2027');
  await champ('Données disponibles').fill('Balance âgée, relevés de relances, conditions générales de vente');
  await champ('Méthode').fill('Entretiens avec la comptable clients et le directeur commercial');
  await champ('Sources théoriques').fill('Manuel UE 6 Finance d\'entreprise ; loi LME sur les délais de paiement');
  // Audit P4 : l'accord du tuteur n'est plus coché par l'élève (il le donne dans son espace)
  ok('accord du tuteur : en attente, sans case à cocher', await carte.getByRole('checkbox').count() === 0 && /En attente/.test(await carte.getByTestId('accord-tuteur').innerText()));
  const deposer = carte.getByRole('button', { name: 'Déposer le plan' });
  ok('sans plan : dépôt impossible', await deposer.isDisabled());
  await carte.getByRole('button', { name: 'Proposer un plan' }).click(); await p.waitForTimeout(200);
  const titres = await carte.getByRole('textbox', { name: 'Titre' }).evaluateAll((els) => els.map((x) => x.value));
  ok('plan proposé : 4 sous-parties pré-remplies depuis la fiche', titres.length === 4 && titres[0].includes('Finance d') && titres[1].includes('le délai moyen de paiement') && titres[3].startsWith('3.4'));
  ok('titres d\'exemple signalés « à reformuler »', await carte.getByTestId('titre-exemple').count() === 4);
  await carte.getByRole('textbox', { name: 'Titre' }).nth(0).fill('3.1 Les délais de paiement : ce que disent la finance d\'entreprise et la loi LME');
  await carte.getByRole('textbox', { name: 'Titre' }).nth(1).fill('3.2 Un délai moyen de 72 jours : diagnostic du service crédit client');
  await carte.getByRole('textbox', { name: 'Titre' }).nth(2).fill('3.3 Propositions : une procédure de relance graduée et des acomptes pour les gros clients');
  ok('dépôt encore bloqué tant qu\'un titre d\'exemple reste', await deposer.isDisabled());
  await carte.getByRole('textbox', { name: 'Titre' }).nth(3).fill('3.4 Conclusion : peut-on réduire les retards de moitié ?');
  ok('10 / 11 (accord du tuteur attendu) et dépôt possible', (await carte.innerText()).includes('10 / 11') && !(await deposer.isDisabled()));
  await sansCollant();
  await carte.screenshot({ path: SORTIE + '/1-eleve-fiche-problematique.png' });
  await deposer.click(); await p.waitForTimeout(400);
  let lucas = (await etat()).etudiants.find((x) => x.id === 'e8');
  ok('plan déposé (statut, date, titre modifié conservé)', lucas.ficheProblematique.statutPlan === 'Déposé' && !!lucas.ficheProblematique.deposeLe && lucas.ficheProblematique.plan[2].titre.includes('relance graduée'));

  // Équipe : validation du plan (Lucas), renvoi à revoir (Manon)
  await p.goto(N + '/equipe/dcg2'); await p.waitForTimeout(1500);
  await p.getByRole('tab', { name: /problématiques/i }).click(); await p.waitForTimeout(500);
  const carteLucas = p.locator('#pistes-e8');
  ok('équipe : plan déposé visible et ouvert', /comment réduire durablement/i.test(await carteLucas.innerText()));
  await carteLucas.getByRole('button', { name: 'Valider le plan' }).click(); await p.waitForTimeout(300);
  lucas = (await etat()).etudiants.find((x) => x.id === 'e8');
  ok('équipe : plan validé (statut + date)', lucas.ficheProblematique.statutPlan === 'Validé' && !!lucas.ficheProblematique.valideLe);
  const carteManon = p.locator('#pistes-e7');
  await sansCollant();
  await carteManon.screenshot({ path: SORTIE + '/2-equipe-validation-plan.png' }).catch(() => {});
  invite = 'Le 3.3 doit annoncer les propositions : précisez-les.';
  await carteManon.getByRole('button', { name: 'Plan à revoir' }).click(); await p.waitForTimeout(300);
  const manon = (await etat()).etudiants.find((x) => x.id === 'e7');
  ok('équipe : plan à revoir avec commentaire', manon.ficheProblematique.statutPlan === 'À revoir' && manon.ficheProblematique.commentairePlan.startsWith('Le 3.3'));

  // Élève : plan validé, puis modifié → redevient un brouillon à redéposer
  await p.goto(N + '/etudiant'); await p.waitForTimeout(1500);
  ok('élève : « Plan validé » affiché', /plan validé/i.test(await carte.innerText()));
  await carte.getByRole('button', { name: 'Compléter la fiche' }).click(); await p.waitForTimeout(200);
  await carte.getByRole('textbox', { name: 'Titre' }).nth(3).fill('3.4 Conclusion : des retards réduits de moitié ?');
  ok('élève : avertissement « plan à redéposer »', /il faudra le déposer à nouveau/i.test(await carte.innerText()));
  await carte.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(300);
  lucas = (await etat()).etudiants.find((x) => x.id === 'e8');
  ok('plan modifié après validation : retour en brouillon', !lucas.ficheProblematique.statutPlan && !lucas.ficheProblematique.valideLe);
  await session('e7'); await p.reload(); await p.waitForTimeout(1500);
  ok('élève (Manon) : commentaire « à revoir » affiché', (await carte.innerText()).includes('Le 3.3 doit annoncer'));

  // Mon rapport, Partie 3 : rappel de la fiche
  await p.goto(N + '/etudiant/rapport'); await p.waitForTimeout(1500);
  await p.getByRole('button', { name: /Partie 3/ }).first().click().catch(() => {}); await p.waitForTimeout(500);
  const tr = await p.locator('body').innerText();
  ok('Mon rapport, Partie 3 : rappel de la fiche et du plan', /rappel : thème, problématique et plan/i.test(tr) && tr.includes('Comment fiabiliser et accélérer') && tr.includes('3.2 Diagnostic'));
  await sansCollant();
  await p.locator('#rappel-problematique').screenshot({ path: SORTIE + '/3-rapport-rappel-partie3.png' }).catch(() => {});

  // Dossier étudiant (équipe)
  await p.goto(N + '/equipe/etudiants'); await p.waitForTimeout(1500);
  await p.getByRole('row').filter({ hasText: 'Manon Girard' }).getByRole('button', { name: 'Dossier' }).click(); await p.waitForTimeout(800);
  const dlg = await p.getByRole('dialog').innerText().catch(() => '');
  ok('équipe : fiche dans le dossier étudiant', /thème, problématique et plan/i.test(dlg) && dlg.includes('Comment fiabiliser et accélérer'));

  // Mobile
  const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const pm = await mob.newPage(); await pm.goto(N + '/etudiant');
  await pm.evaluate((k) => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }, CLE); await pm.reload(); await pm.waitForTimeout(1500);
  await pm.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.session.etudiantId = 'e7'; localStorage.setItem(k, JSON.stringify(s)); }, CLE);
  await pm.reload(); await pm.waitForTimeout(1500);
  await pm.locator('#fiche-problematique').getByRole('button', { name: 'Compléter la fiche' }).click(); await pm.waitForTimeout(300);
  ok('mobile : pas de débordement horizontal', await pm.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));

  ok("pas d'erreur console", errs.length === 0); if (errs.length) console.log(errs);
  await browser.close();
  console.log(echecs ? `${echecs} échec(s)` : 'Tous les contrôles passent');
  process.exit(echecs ? 1 : 0);
})();
