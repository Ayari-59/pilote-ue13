// Sélecteurs Google Drive / OneDrive (scripts Google et Microsoft simulés)
process.env.DB = 'mt';
const { chromium } = require('playwright');
const { handle, jwt, pool } = require('./mock');
const B = 'http://localhost:8080/';
let fails = 0; const ok = (l, c) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l); };
const FAUX_GAPI = `window.gapi={load:(n,o)=>setTimeout(o.callback||o,0)};`;
const FAUX_GSI = `window.__jetons=0;window.google=window.google||{};google.accounts={oauth2:{initTokenClient:(c)=>({requestAccessToken:()=>{window.__jetons++;setTimeout(()=>c.callback({access_token:'tok',expires_in:3600}),10)}})}};
google.picker={ViewId:{DOCS:'docs'},Response:{ACTION:'action',DOCUMENTS:'docs'},Action:{PICKED:'picked',CANCEL:'cancel'},Document:{URL:'url',NAME:'name'},
DocsView:function(){this.setIncludeFolders=()=>this;this.setSelectFolderEnabled=()=>this;},
PickerBuilder:function(){const b=this;let cb;b.addView=()=>b;b.setOAuthToken=(t)=>{window.__tok=t;return b};b.setDeveloperKey=(k)=>{window.__cle=k;return b};b.setLocale=()=>b;b.setTitle=()=>b;b.setAppId=(a)=>{window.__app=a;return b};b.setCallback=(f)=>{cb=f;return b};
b.build=()=>({setVisible:()=>setTimeout(()=>cb({action:'picked',docs:[{url:'https://drive.google.com/file/d/ABC/view',name:'Rapport_V2.pdf'}]}),20)});}};`;
const FAUX_OD = `window.OneDrive={open:(o)=>{window.__od=o;setTimeout(()=>o.success({value:[{name:'CV_Lea.pdf',webUrl:'https://x-my.sharepoint.com/brut',permissions:[{link:{webUrl:'https://1drv.ms/b/s!PARTAGE'}}]}]}),20)}};`;
async function routes(ctx) {
  await ctx.route('https://apis.google.com/js/api.js', (r) => r.fulfill({ contentType: 'text/javascript', body: FAUX_GAPI }));
  await ctx.route('https://accounts.google.com/gsi/client', (r) => r.fulfill({ contentType: 'text/javascript', body: FAUX_GSI }));
  await ctx.route('https://js.live.net/v7.2/OneDrive.js', (r) => r.fulfill({ contentType: 'text/javascript', body: FAUX_OD }));
  await ctx.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ contentType: 'text/css', body: '' }));
}
(async () => {
  const b = await chromium.launch();
  // 1. Équipe (démo) : ressource de cours depuis Drive
  { const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 } }); await routes(ctx); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(B); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ue13-demo', '1'); }); await p.reload(); await p.waitForTimeout(800);
    await p.getByRole('button', { name: /Voir la démonstration/ }).click().catch(() => {});
    await p.getByRole('button', { name: 'Équipe', exact: true }).first().click();
    await p.evaluate(() => { location.hash = 'equipe-guides'; }); await p.waitForTimeout(500);
    const modif = p.getByRole('button', { name: 'Mode édition' }).first();
    if (await modif.count()) await modif.click().catch(() => {});
    await p.waitForTimeout(300);
    const btnG = p.getByRole('button', { name: 'Choisir dans Google Drive' }).first();
    ok('équipe : bouton « Choisir dans Google Drive » affiché', await btnG.isVisible().catch(() => false));
    if (await btnG.isVisible().catch(() => false)) {
      await btnG.click(); await p.waitForTimeout(400);
      ok('équipe : lien et titre remplis depuis Drive', (await p.getByPlaceholder('Lien https://…').inputValue()) === 'https://drive.google.com/file/d/ABC/view' && (await p.getByPlaceholder(/Titre/).inputValue()) === 'Rapport_V2');
      ok('Google : clé API et numéro de projet transmis au sélecteur', await p.evaluate(() => window.__cle === 'test-key' && window.__app === '123' && window.__tok === 'tok'));
      await btnG.click(); await p.waitForTimeout(300);
      ok('Google : autorisation demandée une seule fois (jeton réutilisé)', await p.evaluate(() => window.__jetons === 1));
    }
    ok("pas d'erreur JavaScript (équipe)", errs.length === 0); if (errs.length) console.log(errs);
    await ctx.close(); }
  // 2. Élève connecté : dépôt par lien depuis OneDrive
  { const L = (await pool.query("select id from ue13_etablissements where nom='Lycée Test'")).rows[0].id;
    const email = 'lea.martin@etu.exemple.fr';
    const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 } }); await routes(ctx);
    await ctx.route('https://sjnegwbknrmcdmkpsjhu.supabase.co/**', handle);
    await ctx.addInitScript(([k, v, e]) => { localStorage.setItem(k, v); localStorage.setItem('ue13-etablissement', e); }, ['sb-sjnegwbknrmcdmkpsjhu-auth-token', JSON.stringify({ access_token: jwt(email), token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, refresh_token: 'r', user: { id: 'u', email } }), L]);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(B); await p.waitForSelector('text=CV & lettre de motivation', { timeout: 15000 });
    await p.getByRole('button', { name: /ou un lien|Déposer|lien/ }).first().click();
    const dlg = p.getByRole('dialog');
    ok('élève : boutons Drive et OneDrive dans la fenêtre de dépôt par lien', await dlg.getByRole('button', { name: 'Choisir dans OneDrive' }).isVisible() && await dlg.getByRole('button', { name: 'Choisir dans Google Drive' }).isVisible());
    await dlg.getByRole('button', { name: 'Choisir dans OneDrive' }).click(); await p.waitForTimeout(400);
    ok('OneDrive : lien de partage (et non le lien brut) récupéré', (await dlg.getByPlaceholder('https://').inputValue()) === 'https://1drv.ms/b/s!PARTAGE');
    ok('OneDrive : nom du document repris', (await dlg.getByPlaceholder(/CV_Dupont/).inputValue()) === 'CV_Lea.pdf');
    ok('OneDrive : action « share », adresse de retour ?onedrive=1', await p.evaluate(() => window.__od.action === 'share' && window.__od.advanced.redirectUri.endsWith('/?onedrive=1') && window.__od.clientId === 'test-od'));
    ok("pas d'erreur JavaScript (élève)", errs.length === 0); if (errs.length) console.log(errs);
    await ctx.close(); }
  // 3. Page de retour OneDrive : l'application ne démarre pas
  { const ctx = await b.newContext(); await routes(ctx); const p = await ctx.newPage();
    await p.goto(B + '?onedrive=1#access_token=abc'); await p.waitForTimeout(500);
    ok("page de retour OneDrive : l'application ne s'exécute pas et garde le jeton dans l'adresse", (await p.locator('#root').innerHTML()) === '' && p.url().includes('access_token=abc'));
    await ctx.close(); }
  await b.close(); await pool.end(); console.log(fails ? `${fails} échec(s)` : 'TOUT EST OK');
})().catch((e) => { console.error(e); process.exit(1); });
