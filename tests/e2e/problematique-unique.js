// Une seule progression pour la problématique (audit 05/12, P2) : pistes → piste retenue → plan déposé → plan validé.
// Sur l'application Next en démonstration (next build sans NEXT_PUBLIC_MODE_CONNECTE, next start -p 3013).
// Lancer depuis tests/e2e : node problematique-unique.js
const { chromium } = require('playwright');
const { chargerTs } = require('./reel');
const N = process.env.APPLI || 'http://localhost:3013';
const SORTIE = process.env.CAPTURES || '/var/tmp/e2e';
const CLE = 'ue13-suivi-dcg-v5';
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };

(async () => {
  // 1. Règles pures
  const R = chargerTs('src/lib/rules.ts');
  const pb = (statut) => ({ id: 'p' + statut, intitule: 'Piste ' + statut, ue: 'UE 10', statut });
  const etu = (pbs, fiche) => ({ rapport: { problematiques: pbs }, ficheProblematique: fiche });
  const plan = [{ id: 'a', titre: '3.1', contenu: '' }];
  ok('aucune piste : « Pistes à proposer »', R.etapeProblematique(etu([])) === 'Pistes à proposer');
  ok('pistes proposées', R.etapeProblematique(etu([pb('Proposée')])) === 'Pistes proposées');
  ok('piste retenue', R.etapeProblematique(etu([pb('Proposée'), pb('Retenue')])) === 'Piste retenue' && R.pisteChoisie(etu([pb('Retenue')])));
  const depose = etu([pb('Retenue')], { question: 'Comment réduire les délais ?', uePrincipale: 'UE 11', plan, statutPlan: 'Déposé' });
  ok('plan déposé : étape « Plan déposé », sujet = question de la fiche', R.etapeProblematique(depose) === 'Plan déposé' && R.problematiqueRetenue(depose).intitule === 'Comment réduire les délais ?' && R.problematiqueRetenue(depose).ue === 'UE 11');
  ok('plan déposé non validé : sujet non validé', !R.sujetValide(depose));
  ok('plan validé : sujet validé', R.sujetValide({ ...depose, ficheProblematique: { ...depose.ficheProblematique, statutPlan: 'Validé' } }));
  ok('dossier antérieur sans plan : la piste retenue suffit', R.sujetValide(etu([pb('Retenue')])));
  ok('fiche en brouillon : le sujet reste la piste', R.problematiqueRetenue(etu([pb('Retenue')], { question: 'Brouillon ?', uePrincipale: 'UE 6', plan })).intitule === 'Piste Retenue');

  // 2. Interface
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('dialog', (d) => d.accept(d.type() === 'prompt' ? '' : undefined));
  const role = (r, id) => p.evaluate(([k, r, id]) => { const s = JSON.parse(localStorage.getItem(k)); s.session.role = r; if (id) { if (r === 'tuteur') s.session.tuteurId = id; else s.session.etudiantId = id; } localStorage.setItem(k, JSON.stringify(s)); }, [CLE, r, id]);
  await p.goto(N + '/etudiant'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await p.reload(); await p.waitForFunction((k) => !!localStorage.getItem(k), CLE, { timeout: 15000 }); await p.waitForTimeout(500);

  // Élève : Manon (plan déposé)
  await role('etudiant', 'e7'); await p.reload(); await p.waitForTimeout(1500);
  const carte = p.locator('section, div').filter({ has: p.getByRole('heading', { name: 'Mes pistes de problématique' }) }).last();
  const tc = await p.locator('main').innerText();
  ok('Manon : pistes figées, sujet = question de la fiche', /Vos pistes sont figées/.test(tc) && tc.includes('Comment fiabiliser et accélérer la clôture mensuelle'));
  ok('Manon : plus de formulaire « Proposer »', await p.getByRole('button', { name: 'Proposer' }).count() === 0);
  ok('fiche « Thème et problématique » : « Étape 2 »', tc.includes('Étape 2 : de la piste retenue au plan'));
  await p.getByRole('heading', { name: 'Mes pistes de problématique' }).scrollIntoViewIfNeeded();
  await p.addStyleTag({ content: '.sticky{position:static!important}' });
  await p.screenshot({ path: SORTIE + '/1-eleve-pistes-figees.png', clip: await p.getByRole('heading', { name: 'Mes pistes de problématique' }).evaluate((h) => { const c = h.closest('[class*="rounded"]'); const r = (c ?? h).getBoundingClientRect(); return { x: r.x, y: r.y + window.scrollY, width: r.width, height: Math.min(r.height, 600) }; }) }).catch(() => {});

  // Élève : Lucas (piste retenue ? sinon pistes proposées)
  await role('etudiant', 'e8'); await p.reload(); await p.waitForTimeout(1500);
  const tl = await p.locator('main').innerText();
  ok('Lucas : frise « Problématique · piste retenue par l\'équipe »', /piste retenue par l'équipe/.test(tl));

  // « Mon rapport » : sujet et étape
  await role('etudiant', 'e7'); await p.goto(N + '/etudiant/rapport'); await p.waitForTimeout(1500);
  ok('« Mon rapport » : sujet = question de la fiche, « plan déposé »', /Problématique : « Comment fiabiliser et accélérer[^»]*» \([^)]*\) · plan déposé/.test(await p.locator('main').innerText()));

  // Équipe : tableau de bord
  await role('equipe'); await p.goto(N + '/equipe'); await p.waitForTimeout(1800);
  const td = await p.locator('main').innerText();
  ok('tableau de bord : ligne « Plans de la Partie 3 à valider »', td.includes('Plans de la Partie 3 à valider'));
  ok('avancement DCG 2 : « Piste de problématique retenue »', td.includes('Piste de problématique retenue'));
  const lien = p.getByRole('link', { name: /Ouvrir plans/i }).first();
  ok('lien direct vers l\'onglet des plans', /onglet=pb/.test(await lien.getAttribute('href') ?? ''));
  await lien.click(); await p.waitForTimeout(1800);
  ok('onglet « Pistes de problématiques » ouvert d\'office', await p.getByRole('tab', { name: /Pistes/ }).getAttribute('aria-selected') === 'true');
  const tp = await p.locator('main').innerText();
  ok('légende de la progression unique', tp.includes('Pistes proposées → Piste retenue → Plan déposé → Plan à revoir → Plan validé'));
  const premiere = p.locator('[id^="pistes-"]').first();
  ok('élève avec un plan déposé en tête (Manon)', (await premiere.innerText()).includes('Manon Girard') && (await premiere.innerText()).includes('Plan déposé'));
  ok('Manon : pistes figées (pas de boutons sur les pistes)', await premiere.getByRole('button', { name: 'Retenir comme sujet' }).count() === 0 && /Pistes figées depuis le dépôt du plan/.test(await premiere.innerText()));
  ok('autres élèves : « Retenir comme sujet », « Recevable », « À revoir »', await p.getByRole('button', { name: 'Retenir comme sujet' }).count() > 0 && await p.getByRole('button', { name: 'Recevable' }).count() > 0);
  ok('ancien statut « Validée » affiché « Recevable »', !/\bValidée\b/.test(tp.replace(/Validée équipe/g, '')));
  await premiere.screenshot({ path: SORTIE + '/2-equipe-plan-depose-en-tete.png' });
  await premiere.getByRole('button', { name: 'Valider le plan' }).click(); await p.waitForTimeout(500);
  ok('plan validé : étape « Plan validé »', (await p.locator('#pistes-e7').innerText()).includes('Plan validé'));
  await p.goto(N + '/equipe'); await p.waitForTimeout(1500);
  const alertes = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), CLE);
  ok('alerte du plan de Manon retirée', !(await p.locator('main').innerText()).includes('Manon Girard : plan de la Partie 3'));

  // Tuteur : visa sur la question de la fiche
  await role('tuteur', 'ty3'); await p.goto(N + '/tuteur'); await p.waitForTimeout(1800);
  ok('visa du tuteur : question de la fiche affichée', (await p.locator('#tache-visa').innerText()).includes('Comment fiabiliser et accélérer la clôture mensuelle'));

  ok("pas d'erreur console", errs.length === 0); if (errs.length) console.log(errs);
  await browser.close();
  console.log(echecs ? `${echecs} échec(s)` : 'Tous les contrôles passent');
  process.exit(echecs ? 1 : 0);
})();
