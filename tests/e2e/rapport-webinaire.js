// Rapport aligné sur le webinaire de l'inspection DCG (décembre 2026) : plan suggéré et ordre au choix, contexte unique
// (fiche organisation, frise DCG 3), situation de communication recevable, guides enregistrés mis à jour, mobile.
// Site statique de démonstration (8080) pour « Mon parcours » ; application Next en démonstration (3013) pour « Mon rapport ».
// Lancer : node rapport-webinaire.js
const { chromium } = require('playwright');
const B = process.env.BASE_STATIQUE || 'http://localhost:8080/';
const N = process.env.APPLI || 'http://localhost:3013';
const SHOTS = process.env.SHOTS;
const CLE = 'ue13-suivi-dcg-v5';
let fails = 0; const ok = (l, c) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
const CHAMPS = ['formeJuridique', 'secteur', 'effectif', 'chiffreAffaires', 'clientele', 'sources', 'organigramme', 'environnement', 'service', 'interlocuteurs', 'outils', 'autonomie'];

(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const etat = () => p.evaluate((cle) => JSON.parse(localStorage.getItem(cle)), CLE);
  await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }); await p.reload(); await p.waitForTimeout(1000);
  await p.getByRole('button', { name: /Voir la démonstration/ }).click().catch(() => {});
  await p.getByRole('button', { name: 'Équipe', exact: true }).first().click().catch(() => {}); await p.waitForTimeout(400);

  // Préparation : un DCG 3 dont les deux stages ont eu lieu dans deux organisations ; fiche du 1er stage complète,
  // contexte pas encore choisi ; guides DCG 2 et DCG 3 remis dans leur texte d'avant le 09/12
  const prep = await p.evaluate(({ cle, champs }) => {
    const s = JSON.parse(localStorage.getItem(cle));
    const e = s.etudiants.find((x) => x.promo === 'DCG3');
    const st = s.stages.filter((x) => x.etudiantId === e.id);
    const s1 = st.find((x) => x.niveau === 'DCG1'), s2 = st.find((x) => x.niveau === 'DCG2');
    if (s1) s1.entreprise = 'Cabinet Alpha'; if (s2) s2.entreprise = 'Société Beta';
    e.ficheOrganisation = { missions: [], memeOrganisation: false, organisation2: {} };
    for (const c of champs) e.ficheOrganisation[c] = 'Renseigné';
    s.session.etudiantId = e.id;
    // ni version définitive ni Partie 3 validée : l'étape « Contexte » dépend alors seulement de la fiche
    e.rapport.versions = e.rapport.versions.filter((v) => v.label !== 'Définitive');
    if (e.rapport.partie3) e.rapport.partie3.statut = 'Déposé';
    const g2 = s.guides.find((x) => x.id === 'DCG2'), g3 = s.guides.find((x) => x.id === 'DCG3');
    const a = g2.sections.find((x) => x.id === 'g2-a'), bb = g2.sections.find((x) => x.id === 'g2-b'), c = g3.sections.find((x) => x.id === 'g3-a');
    a.contenu = [
      "Présenter chaque organisation d'accueil (activité, structure, environnement, organigramme simplifié) et le service d'accueil : les deux organisations si les stages ont eu lieu dans deux organisations différentes.",
      a.contenu[1],
      "En deux temps : l'organisation du stage de DCG 1 au printemps du DCG 2, puis celle du stage de DCG 2 (ou ce qui a changé, si c'est la même organisation) à la rentrée du DCG 3.",
    ];
    bb.contenu = ["S'appuyer sur la fiche d'observation validée en DCG 1 (rappel disponible dans votre portail) ou sur une nouvelle situation vécue ou observée.", ...bb.contenu.slice(2)];
    c.titre = "Structure du rapport (annexe 1 de l'arrêté du 4 août 2025)";
    c.contenu = [c.contenu[0], c.contenu[1], "Partie 1 : présentation de l'organisation et des missions — 6 pages maximum.", c.contenu[3], c.contenu[4]];
    g3.dates.find((d) => d.id === 'd3-0').libelle = "Partie 1, 2e temps : organisation du stage de DCG 2 ajoutée (≤ 6 p. au total)";
    localStorage.setItem(cle, JSON.stringify(s));
    return { id: e.id, nom: `${e.prenom} ${e.nom}`, deuxStages: !!(s1 && s2) };
  }, { cle: CLE, champs: CHAMPS });
  ok(`élève DCG 3 avec deux stages (${prep.nom})`, prep.deuxStages);
  await p.reload(); await p.waitForTimeout(1000);

  // Guides enregistrés : textes d'origine remplacés, une seule fois
  const s0 = await etat();
  const g2a = s0.guides.find((x) => x.id === 'DCG2').sections.find((x) => x.id === 'g2-a').contenu;
  const g2b = s0.guides.find((x) => x.id === 'DCG2').sections.find((x) => x.id === 'g2-b').contenu;
  const g3 = s0.guides.find((x) => x.id === 'DCG3'); const g3a = g3.sections.find((x) => x.id === 'g3-a');
  ok('guide DCG 2 : Partie 1 = un seul contexte', /un seul contexte/.test(g2a[0]) && /choisissez l'organisation présentée/.test(g2a[2]));
  ok('guide DCG 2 : situation recevable ajoutée une fois', g2b.filter((t) => /Situation recevable/.test(t)).length === 1 && /pas obligatoire/.test(g2b[0]));
  ok('guide DCG 3 : structure « présentation suggérée »', /non obligatoire/.test(g3a.titre) && g3a.contenu.some((t) => /Deux ordres sont possibles/.test(t)) && g3a.contenu.some((t) => /une seule organisation/.test(t)));
  ok('guide DCG 3 : échéance d3-0 « Contexte du rapport »', /Contexte du rapport/.test(g3.dates.find((d) => d.id === 'd3-0').libelle));
  await p.reload(); await p.waitForTimeout(800);
  const s0b = await etat();
  ok('migration idempotente', JSON.stringify(s0b.guides) === JSON.stringify(s0.guides));

  // Mon parcours : frise « Contexte » à faire, choix du contexte dans la fiche
  await p.goto(B + '#etudiant'); await p.reload(); await p.waitForTimeout(1200);
  const frise = () => p.locator('ol li').filter({ hasText: /organisation présentée dans le rapport|organisation du rapport à jour/ }).first().innerText();
  ok('frise DCG 3 : étape « Contexte » pas encore faite', /Contexte/.test(await frise()) && !/Fait ·/.test(await frise()));
  const carte = p.locator('#fiche-organisation');
  await carte.getByRole('button', { name: /Compléter la fiche|Remplir la fiche/ }).click(); await p.waitForTimeout(300);
  const choix = carte.getByTestId('choix-contexte');
  ok('fiche : choix « Organisation présentée dans mon rapport »', await choix.isVisible() && /Cabinet Alpha/.test(await choix.innerText()) && /Société Beta/.test(await choix.innerText()));
  ok('fiche : consigne « un seul contexte »', /qu.un seul contexte/.test(await carte.innerText()));
  await choix.getByLabel(/1er stage/).check();
  if (SHOTS) await carte.screenshot({ path: `${SHOTS}/fiche-contexte.png` });
  await carte.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(400);
  ok('contexte enregistré (1er stage)', (await etat()).etudiants.find((e) => e.id === prep.id).ficheOrganisation.contexte === 'stage1');
  ok('frise : « Contexte » fait (1er stage déjà décrit)', /Fait ·/.test(await frise()));
  // 2e stage retenu mais pas encore décrit : étape à refaire
  await choix.getByLabel(/2e stage/).check(); await carte.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(400);
  ok('frise : 2e stage choisi mais non décrit → à faire', !/Fait ·/.test(await frise()));
  await choix.getByLabel(/1er stage/).check(); await carte.getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(300);

  // Fiche d'observation : encadré de recevabilité (élève DCG 1)
  const dcg1 = await p.evaluate((cle) => { const s = JSON.parse(localStorage.getItem(cle)); const e = s.etudiants.find((x) => x.promo === 'DCG1' && x.ficheObservation.statut !== 'Validé' && x.ficheObservation.statut !== 'Déposé'); s.session.etudiantId = e.id; localStorage.setItem(cle, JSON.stringify(s)); return e.id; }, CLE);
  await p.reload(); await p.waitForTimeout(1000);
  await p.locator('#fiche').getByRole('button', { name: /Remplir la fiche|Reprendre la fiche/ }).click(); await p.waitForTimeout(300);
  const rec = await p.getByTestId('recevabilite-situation').innerText().catch(() => '');
  ok(`fiche d'observation : « Ma situation est-elle recevable ? » (${dcg1})`, /au moins deux personnes/.test(rec) && /agent conversationnel/.test(rec) && /thème comme support/.test(rec));
  const sEtat = JSON.stringify(await etat());

  // Mon rapport (application Next en démonstration)
  const pn = await ctx.newPage(); pn.on('pageerror', (e) => errs.push(e.message));
  await pn.goto(N + '/etudiant'); await pn.evaluate(({ cle, st, id }) => { const s = JSON.parse(st); s.session.etudiantId = id; localStorage.setItem('ue13-demo', '1'); localStorage.setItem(cle, JSON.stringify(s)); }, { cle: CLE, st: sEtat, id: prep.id });
  await pn.goto(N + '/etudiant/rapport'); await pn.waitForTimeout(1500);
  const corps = () => pn.locator('main').innerText();
  ok('Mon rapport : carte « Présentation de mon rapport »', /Présentation de mon rapport/.test(await corps()) && /pas obligatoire/.test(await corps()));
  ok('Mon rapport : contexte retenu rappelé (1er stage)', /retenu celle du 1er stage/.test(await corps()));
  ok('Mon rapport : nombre de pages évalué, repères', /nombre de pages est évalué/.test(await corps()) && /repères du référentiel/.test(await corps()));
  const radios = pn.getByRole('radio');
  ok('ordre par défaut : contexte → situation → thème', (await radios.nth(0).getAttribute('aria-checked')) === 'true');
  const ordreSommaire = async () => { const t = (await pn.getByRole('button', { name: /Partie [23]/ }).allInnerTexts()).join('|'); return [t.indexOf('Partie 2'), t.indexOf('Partie 3')]; };
  const [a2, a3] = await ordreSommaire();
  ok('sommaire : Partie 2 avant Partie 3', a2 >= 0 && a3 > a2);
  await radios.nth(1).click(); await pn.waitForTimeout(400);
  const ordre = await pn.evaluate(({ cle, id }) => JSON.parse(localStorage.getItem(cle)).etudiants.find((e) => e.id === id).rapport.ordre, { cle: CLE, id: prep.id });
  ok('ordre « thème puis situation » enregistré', ordre === 'theme-situation');
  const [b2, b3] = await ordreSommaire();
  ok('sommaire : Partie 3 (thème) avant Partie 2 (situation)', b3 >= 0 && b2 > b3);
  if (SHOTS) await pn.locator('main').screenshot({ path: `${SHOTS}/rapport-ordre.png` });
  // plan : Partie 1 = contexte unique ; Partie 2 = situation recevable
  await pn.getByRole('button', { name: /Partie 1/ }).first().click(); await pn.waitForTimeout(400);
  ok('Partie 1 : « une seule organisation »', /Présentation du contexte/.test(await corps()) && /une seule organisation/.test(await corps()));
  await pn.getByRole('button', { name: /Partie 2/ }).first().click(); await pn.waitForTimeout(400);
  const p2 = await corps();
  ok('Partie 2 : situation recevable, anonymisation, schéma', /au moins deux personnes/.test(p2) && /agent conversationnel/.test(p2) && /client et les tiers anonymisés/.test(p2) && /schéma est possible/.test(p2));
  ok('Partie 2 : repère de pages (présentation suggérée)', /Repère : 4 pages maximum/.test(p2));

  // Mobile
  const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const pm = await m.newPage(); pm.on('pageerror', (e) => errs.push(e.message));
  await pm.goto(N + '/etudiant'); await pm.evaluate(({ cle, st, id }) => { const s = JSON.parse(st); s.session.etudiantId = id; localStorage.setItem('ue13-demo', '1'); localStorage.setItem(cle, JSON.stringify(s)); }, { cle: CLE, st: sEtat, id: prep.id });
  await pm.goto(N + '/etudiant/rapport'); await pm.waitForTimeout(1500);
  const droite = await pm.getByRole('radiogroup', { name: 'Ordre du rapport' }).evaluate((el) => el.getBoundingClientRect().right);
  ok(`mobile : choix de l'ordre dans l'écran (${Math.round(droite)}px)`, droite <= 392);
  if (SHOTS) await pm.getByRole('radiogroup', { name: 'Ordre du rapport' }).screenshot({ path: `${SHOTS}/rapport-ordre-mobile.png` });

  ok('aucune erreur JavaScript', errs.length === 0); if (errs.length) console.log(errs);
  await b.close();
  console.log(fails ? `${fails} échec(s)` : 'Tous les contrôles passent');
  process.exit(fails ? 1 : 0);
})();
