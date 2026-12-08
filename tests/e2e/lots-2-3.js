// Lots 2 et 3 de l'audit du 07/12/2026 : parcours adaptés (alternants, pages raccourcies, référent unique, professionnel
// au jury, compétences UE 13) et finitions (espace tuteur, bandeaux, visites sur téléphone, libellés).
// Site statique de démonstration (node preview/build.mjs, servi sur http://localhost:8080) : node lots-2-3.js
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
  const hauteur = () => p.evaluate(() => document.documentElement.scrollHeight);

  // T4 : alternant de DCG 1
  let t = await voir('etudiant', 'e6', 'etudiant');
  ok('Adam : bandeau « Contrat d\'alternance · À remettre »', /Contrat d'alternance\s*À remettre/.test(t));
  ok('Adam : frise contrat + entretiens, sans convention ni stage', /Entretiens de suivi/.test(t) && !/signée par tous/.test(t) && !/semaines en juin/.test(t));
  ok('Adam : ni candidatures ni objectif de 5', !/Mes candidatures/.test(t) && !/objectif minimum/.test(t));
  ok('Adam : échéance « Remettre mon contrat »', /Dès que possible[\s\S]*Remettre mon contrat d'alternance/.test(t));

  // T6 / U3 : pages raccourcies
  t = await voir('etudiant', 'e13', 'etudiant');
  ok('Emma : « Mes années précédentes » replié', /Mes années précédentes/.test(t) && !(await p.locator('details[open]').count()));
  ok('Emma : conventions signées repliées (« Relire la convention »)', (await p.getByText('Relire la convention').count()) === 2);
  let h = await hauteur(); ok(`Emma : page sous 3 000 px (${h})`, h < 3000);
  ok('Emma : « Plan de la Partie 3 » dans Mes livrables', /Plan de la Partie 3/.test(t));
  await p.getByText('Relire la fiche').click(); await p.waitForTimeout(200);
  ok('Emma : la fiche de DCG 1 se déplie à la demande', /QQOQCCP|Qui \?|Intitulé/i.test(await p.locator('details[open]').first().innerText()));
  t = await voir('etudiant', 'e7', 'etudiant');
  h = await hauteur(); ok(`Manon : page sous 3 600 px (${h}, 4 564 avant)`, h < 3600);
  ok('Manon : convention en attente du tuteur repliée', (await p.getByText('Relire la convention').count()) >= 1);
  t = await voir('etudiant', 'e13', 'etudiant-rapport');
  const ordre = await p.evaluate(() => { const d = document.getElementById('depot-rapport'); const plan = [...document.querySelectorAll('h2,h3')].find((x) => /Plan du rapport/.test(x.textContent)); return d && plan ? (plan.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING ? 'apres' : 'avant') : 'absent'; });
  ok('Emma, Mon rapport : dépôt après le plan (rien à déposer)', ordre === 'apres', ordre);

  // Pédagogie : référent unique, professionnel invité, compétences UE 13
  t = await voir('equipe', '', 'equipe-visites');
  ok('Visites : tuteur pédagogique proposé (« Confier à … (tuteur pédagogique) »)', /Confier à .+ \(tuteur pédagogique\)/.test(t));
  ok('Visites : « Sans limite » au lieu de « 0 = sans limite »', /Sans limite/.test(t) && !/0 = sans limite/.test(t));
  await p.getByRole('button', { name: /Confier à .+ \(tuteur pédagogique\)/ }).first().click(); await p.waitForTimeout(300);
  ok('Visites : un clic confie la visite au tuteur pédagogique', /Visite confiée à/.test(await p.locator('body').innerText()));
  t = await voir('equipe', '', 'equipe-soutenances');
  ok('Soutenances : colonne « Professionnel invité » + « À inviter »', /Professionnel invité/i.test(t) && /À inviter/.test(t));
  ok('Soutenances : alerte douce sans professionnel', /sans professionnel invité/.test(t));
  t = await voir('equipe', '', 'equipe-evaluations');
  ok('Évaluations : compétences UE 13 affichées', /Compétences UE 13 observées par le tuteur/.test(t) && /Confidentialité/.test(t) && /Acquis|Maîtrisé|En progrès/.test(t));
  await p.getByRole('tab', { name: 'Appréciation générale' }).click(); await p.waitForTimeout(200);
  ok('Évaluations : bascule vers l\'appréciation générale', /Autonomie/i.test(await p.locator('main').innerText()));
  t = await voir('equipe', '', 'equipe-tutorats');
  ok('Tutorats : légende de l\'étoile', /★ : l'enseignant enseigne l'UE/.test(t));

  // Lot 3 : espace tuteur
  t = await voir('tuteur', 'ty1', 'tuteur');
  ok('Tuteur : plus de compteur de semaines de l\'élève', !/Semaines de stage justifiées/.test(t) && !/semaines justifiées/.test(t));
  ok('Tuteur : plus d\'échéance commune « 25 juin »', !/DCG 1 : 25 juin, DCG 2 : 9 juillet/.test(t));
  ok('Tuteur : échéances propres au stage', /Évaluation de .+ : ouverte jusqu'au|Fin du stage de/.test(t) || /Rien à faire|Tout ce qui était prévu/.test(t));
  const sujet = await p.locator('#tache-visa').innerText().catch(() => '');
  ok('Tuteur : sujet et visa dans un seul bloc (quand le sujet existe)', /Sujet du rapport et confidentialité/.test(sujet) ? /1\. Accord sur le sujet/.test(sujet) && /2\. Visa de confidentialité/.test(sujet) : /Visa de confidentialité/.test(sujet), sujet.slice(0, 200));

  // Lot 3 : signature, libellés, statistiques
  t = await voir('equipe', '', 'equipe-conventions');
  ok('Conventions : « dans N j » au lieu de « J-N »', !/\bJ-\d+/.test(t));
  t = await voir('equipe', '', 'equipe-statistiques');
  ok('Statistiques : pas de moyenne sur moins de 5 notes', /5 notes minimum|Aucune grille/.test(t));
  t = await voir('equipe', '', 'equipe-tuteurs');
  ok('Tuteurs : titre aligné sur le menu', /Tuteurs entreprise/.test(await p.locator('h1').innerText()));

  // Téléphone : visites en cartes, sans débordement horizontal
  const m = await b.newPage({ viewport: { width: 390, height: 844 } });
  await m.goto(B); await m.evaluate((k) => { localStorage.setItem('ue13-demo', '1'); }, CLE); await m.reload(); await m.waitForTimeout(800);
  await m.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.session.role = 'equipe'; localStorage.setItem(k, JSON.stringify(s)); }, CLE);
  await m.goto(B + '#equipe-visites'); await m.reload(); await m.waitForTimeout(900);
  const deborde = await m.evaluate(() => [...document.querySelectorAll('[aria-label="Liste des visites"]')].some((x) => x.scrollWidth > x.clientWidth + 2));
  ok('Téléphone : liste des visites sans défilement horizontal', !deborde);
  const thead = await m.evaluate(() => { const t = document.querySelector('[aria-label="Liste des visites"] thead'); return t ? getComputedStyle(t).display : 'absent'; });
  ok('Téléphone : en-tête de tableau masqué (cartes)', thead === 'none', thead);

  ok('aucune erreur JavaScript', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(fails ? `${fails} échec(s)` : 'Tous les contrôles passent');
  process.exit(fails ? 1 : 0);
})();
