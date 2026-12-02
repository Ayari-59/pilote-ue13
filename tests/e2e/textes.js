// Textes propres à l'établissement (lot 4) : e-mail d'invitation, dispositions de la convention,
// messages d'accueil. Site statique de démonstration (node preview/build.mjs, servi sur :8080).
const { chromium } = require('playwright');
const { chargerTs } = require('./reel');
const B = process.env.DEMO || 'http://localhost:8080/';
const SORTIE = process.env.CAPTURES || '/var/tmp/e2e';
let echecs = 0;
const ok = (l, c) => { if (!c) echecs++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };

(async () => {
  // 1. Modèles : variables et texte par défaut
  const R = chargerTs('src/lib/rules.ts');
  const corps = R.remplirModele(R.TEXTES_DEFAUT.invitationCorps, { site: 'https://supstage.fr', etablissement: 'Lycée Jean Monnet' });
  ok('défaut : site et établissement insérés', corps.includes('Rendez-vous sur https://supstage.fr') && corps.endsWith("L'équipe pédagogique\nLycée Jean Monnet"));
  ok('défaut sans établissement : pas de ligne vide', R.remplirModele(R.TEXTES_DEFAUT.invitationCorps, { site: 'x' }).endsWith("L'équipe pédagogique"));
  ok('variable {etablissement} remplacée', R.remplirModele('Bienvenue au {etablissement} ({site})', { site: 's', etablissement: 'E' }) === 'Bienvenue au E (s)');
  ok('texte vide : retour au défaut', R.texteDe({ parametres: { textes: { invitationObjet: '  ' } } }, 'invitationObjet') === R.TEXTES_DEFAUT.invitationObjet);

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('dialog', (d) => d.accept());
  const etat = () => p.evaluate(() => JSON.parse(localStorage.getItem('ue13-suivi-dcg-v5')));
  const bloc = (cle) => p.locator(`[data-texte="${cle}"]`);
  await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); });
  await p.goto(B + '#admin-reglages'); await p.waitForTimeout(800);
  await p.getByRole('button', { name: 'Textes', exact: true }).click(); await p.waitForTimeout(300);
  ok('onglet Textes : 5 textes', (await p.locator('[data-texte]').count()) === 5);
  ok('objet : texte par défaut affiché', (await p.getByLabel("Objet de l'e-mail").inputValue()) === R.TEXTES_DEFAUT.invitationObjet);

  // 2. E-mail d'invitation
  await p.getByLabel("Objet de l'e-mail").fill('Votre espace de suivi des stages – {etablissement}');
  await bloc('invitationObjet').getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(300);
  let st = await etat();
  ok('objet enregistré', st.parametres.textes.invitationObjet === 'Votre espace de suivi des stages – {etablissement}');
  ok('objet marqué « propre à l\'établissement »', (await bloc('invitationObjet').innerText()).includes("Propre à l'établissement"));
  ok('e-mail préparé avec le modèle de l\'établissement', R.remplirModele(R.texteDe(st, 'invitationObjet'), { site: 's', etablissement: 'Lycée Jean Monnet' }) === 'Votre espace de suivi des stages – Lycée Jean Monnet');
  // remettre exactement le texte par défaut : rien n'est stocké
  await p.getByLabel("Corps de l'e-mail").fill(R.TEXTES_DEFAUT.invitationCorps + ' ');
  await bloc('invitationCorps').getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(300);
  ok('texte identique au défaut : non stocké', !(await etat()).parametres.textes.invitationCorps);

  // 3. Dispositions de la convention
  await p.getByLabel("Dispositions propres à l'établissement").fill("Le stagiaire respecte le règlement intérieur de l'organisme.\n\nToute absence est signalée le jour même au professeur référent.");
  await bloc('clausesConvention').getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(300);
  st = await etat();
  const S = chargerTs('src/lib/signature.ts');
  const stage = st.stages.find((x) => x.conventionDoc);
  const texte = S.texteConvention(st, stage, { ...stage.conventionDoc });
  const i8 = texte.indexOf("Article 8 ter — Dispositions propres à l'établissement"), i9 = texte.indexOf('Article 9 — Signature électronique');
  ok('convention : article 8 ter avant l\'article 9', i8 > 0 && i9 > i8);
  ok('convention : dispositions reprises, lignes vides retirées', texte.slice(i8, i9).split('\n').filter(Boolean).length === 3);
  const sans = S.texteConvention({ ...st, parametres: { ...st.parametres, textes: {} } }, stage, { ...stage.conventionDoc });
  ok('sans disposition : pas d\'article 8 ter', !sans.includes('8 ter'));

  // 4. Messages d'accueil
  await p.getByLabel('Message aux étudiants').fill('Dépôt du rapport : au plus tard le 15 mai.\nContact : secrétariat BTS-DCG.');
  await bloc('accueilEtudiant').getByRole('button', { name: 'Enregistrer' }).click();
  await p.getByLabel('Message aux tuteurs').fill('Merci d\'accueillir nos étudiants.');
  await bloc('accueilTuteur').getByRole('button', { name: 'Enregistrer' }).click(); await p.waitForTimeout(300);
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.screenshot({ path: SORTIE + '/reglages-textes.png', fullPage: true });
  await p.goto(B + '#etudiant'); await p.waitForTimeout(900);
  let m = p.locator('[data-message-accueil]');
  ok('espace étudiant : message affiché', (await m.count()) === 1 && (await m.innerText()).includes('au plus tard le 15 mai'));
  await p.screenshot({ path: SORTIE + '/etudiant-message.png' });
  await p.goto(B + '#tuteur'); await p.waitForTimeout(900);
  m = p.locator('[data-message-accueil]');
  ok('espace tuteur : message affiché', (await m.count()) === 1 && (await m.innerText()).includes("Merci d'accueillir"));

  // 5. Effacer le message étudiant : plus rien n'est affiché
  await p.goto(B + '#admin-reglages'); await p.waitForTimeout(800);
  await p.getByRole('button', { name: 'Textes', exact: true }).click(); await p.waitForTimeout(300);
  await bloc('accueilEtudiant').getByRole('button', { name: 'Effacer' }).click(); await p.waitForTimeout(300);
  ok('message étudiant effacé', !(await etat()).parametres.textes.accueilEtudiant);
  await p.goto(B + '#etudiant'); await p.waitForTimeout(900);
  ok('espace étudiant : plus de message', (await p.locator('[data-message-accueil]').count()) === 0);

  ok("pas d'erreur console", errs.length === 0); if (errs.length) console.log(errs);
  await browser.close();
  console.log(echecs ? `${echecs} échec(s)` : 'Tous les contrôles passent');
  process.exit(echecs ? 1 : 0);
})();
