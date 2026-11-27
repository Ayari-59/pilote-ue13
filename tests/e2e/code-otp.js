// Connexion par code à 6 chiffres (en plus du lien e-mail). Autonome : imite GoTrue, sans base.
// Lancer avec le site servi sur http://localhost:8080 : node code-otp.js
const { chromium } = require('playwright');
const B = process.env.BASE || 'http://localhost:8080/';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (email) => `${b64({ alg: 'HS256' })}.${b64({ sub: '00000000-0000-0000-0000-000000000001', email, role: 'authenticated', exp: 4102444800 })}.sig`;
let n = 0, ko = 0; const ok = (m, c) => { n++; if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m); return c; };
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext(); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const appels = [];
  await ctx.route(/supabase\.co/, (route) => {
    const req = route.request(); const u = new URL(req.url()); const body = JSON.parse(req.postData() || '{}');
    const json = (s, b) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(b) });
    if (u.pathname.endsWith('/auth/v1/otp')) { appels.push(['otp', body, req.url()]); return json(200, {}); }
    if (u.pathname.endsWith('/auth/v1/verify')) {
      appels.push(['verify', body]);
      if (body.token !== '123456') return json(403, { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' });
      const user = { id: '00000000-0000-0000-0000-000000000001', email: body.email, aud: 'authenticated', role: 'authenticated' };
      return json(200, { access_token: jwt(body.email), refresh_token: 'r', expires_in: 3600, expires_at: 4102444800, token_type: 'bearer', user });
    }
    if (u.pathname.endsWith('/auth/v1/user')) return json(200, { id: '00000000-0000-0000-0000-000000000001', email: 'eleve@exemple.fr', aud: 'authenticated' });
    if (u.pathname.startsWith('/rest/v1/rpc/')) return json(200, []);
    if (u.pathname.startsWith('/rest/v1/')) return json(200, []);
    return json(200, {});
  });
  await p.goto(B); await p.waitForSelector('text=Recevoir mon lien et mon code');
  await p.fill('#email', 'Eleve@Exemple.fr'); await p.click('text=Recevoir mon lien et mon code');
  await p.waitForSelector('#code');
  const otp = appels.find((a) => a[0] === 'otp');
  ok('e-mail demandé (lien + code) pour eleve@exemple.fr', otp && otp[1].email === 'eleve@exemple.fr');
  ok('le lien e-mail reste actif (redirection prévue)', otp && /redirect_to=http%3A%2F%2Flocalhost%3A8080/.test(otp[2]));
  ok('bouton désactivé tant que le code est incomplet', await p.isDisabled('text=Se connecter avec le code'));
  await p.fill('#code', '12a34'); ok('seuls les chiffres sont gardés', (await p.inputValue('#code')) === '1234');
  await p.screenshot({ path: process.env.SHOTS ? process.env.SHOTS + '/connexion-code.png' : '/tmp/connexion-code.png' });
  await p.fill('#code', '999999'); await p.click('text=Se connecter avec le code');
  await p.waitForSelector('text=Code incorrect ou expiré'); ok('mauvais code refusé avec message clair', true);
  await p.fill('#code', '123456'); await p.click('text=Se connecter avec le code');
  const v = appels.filter((a) => a[0] === 'verify').pop();
  ok('vérification envoyée (type email)', v && v[1].type === 'email' && v[1].email === 'eleve@exemple.fr');
  await p.waitForSelector('text=Aucun accès pour cette adresse', { timeout: 10000 });
  ok('session ouverte après le bon code (compte inconnu en base -> écran attendu)', true);
  ok('pas d\'erreur console', errs.length === 0) || console.log(errs);
  console.log(`${n - ko}/${n} contrôles OK`); await browser.close(); process.exit(ko ? 1 : 0);
})();
