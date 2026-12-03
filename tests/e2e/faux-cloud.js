// Faux Google Drive / OneDrive pour les tests : chargé dans le serveur Next.js avec
//   NODE_OPTIONS="--require ./tests/e2e/faux-cloud.js" next start -p 3013
// Il remplace fetch() pour les adresses de Google et Microsoft (jetons, dossiers, envoi en
// plusieurs morceaux, lecture, corbeille) et écrit son contenu dans FAUX_CLOUD_ETAT (JSON)
// pour que le test vérifie ce qui a été créé. Jamais utilisé en production.
const { writeFileSync } = require('node:fs');
const FICHIER = process.env.FAUX_CLOUD_ETAT || '/var/tmp/e2e/faux-cloud.json';
const vrai = globalThis.fetch;
const etat = { elements: {}, appels: [], jetons: 0 }; // id → { nom, parent, dossier, octets[], corbeille, service }
let n = 0, sessions = {};
const sauver = () => { try { writeFileSync(FICHIER, JSON.stringify({ ...etat, elements: Object.fromEntries(Object.entries(etat.elements).map(([k, v]) => [k, { ...v, octets: v.octets ? v.octets.length : undefined }])) })); } catch { /* ignore */ } };
const rep = (corps, status = 200, entetes = {}) => new Response(corps === null ? null : typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json', ...entetes } });
const idJeton = (email) => `e30.${Buffer.from(JSON.stringify({ email, preferred_username: email })).toString('base64url')}.sig`;
const autorise = (init) => /^Bearer at-/.test((init.headers || {}).authorization || '');
const corpsJson = (init) => { try { return JSON.parse(typeof init.body === 'string' ? init.body : Buffer.from(init.body).toString()); } catch { return {}; } };
const creer = (service, nom, parent, dossier) => { const id = `${service === 'google_drive' ? 'g' : 'm'}${++n}`; etat.elements[id] = { service, nom, parent, dossier, corbeille: false }; sauver(); return id; };
const enfant = (parent, nom) => Object.entries(etat.elements).find(([, v]) => v.parent === parent && v.nom === nom && !v.corbeille);
const lienG = (id) => `https://drive.google.com/drive/folders/${id}`, lienM = (id) => `https://onedrive.live.com/?id=${id}`;

async function morceau(url, init) {
  const s = sessions[url]; if (!s) return rep({ error: 'session inconnue' }, 404);
  if ((init.headers || {}).authorization) return rep({ error: 'jeton inattendu' }, 400);
  const m = /bytes (\d+)-(\d+)\/(\d+)/.exec((init.headers || {})['content-range'] || '');
  const octets = Buffer.from(init.body);
  if (!m || Number(m[1]) !== s.recu || octets.length !== Number(m[2]) - Number(m[1]) + 1) return rep({ error: 'plage invalide' }, 400);
  s.parts.push(octets); s.recu += octets.length;
  if (s.recu < s.total) return rep(null, s.service === 'google_drive' ? 308 : 202, s.service === 'google_drive' ? { range: `bytes=0-${s.recu - 1}` } : {});
  // OneDrive « replace » : même nom dans le même dossier → remplacé
  const existant = s.service === 'onedrive' ? enfant(s.parent, s.nom) : null;
  const id = existant ? existant[0] : creer(s.service, s.nom, s.parent, false);
  etat.elements[id].octets = [...Buffer.concat(s.parts)]; etat.elements[id].type = s.type; sauver();
  delete sessions[url];
  return rep({ id }, existant ? 200 : 201);
}

globalThis.fetch = async (entree, init = {}) => {
  const url = typeof entree === 'string' ? entree : entree.url;
  const u = new URL(url); const meth = (init.method || 'GET').toUpperCase();
  const h = u.hostname;
  if (!['oauth2.googleapis.com', 'www.googleapis.com', 'login.microsoftonline.com', 'graph.microsoft.com', 'envoi.faux'].includes(h)) return vrai(entree, init);
  etat.appels.push(`${meth} ${h}${u.pathname}`); sauver();
  // Jetons
  if (h === 'oauth2.googleapis.com' || h === 'login.microsoftonline.com') {
    const p = new URLSearchParams(init.body.toString());
    if (!p.get('client_secret')) return rep({ error: 'invalid_client' }, 401);
    if (p.get('grant_type') === 'authorization_code') return rep({ access_token: `at-${++etat.jetons}`, refresh_token: `rt-${etat.jetons}`, expires_in: 3600, id_token: idJeton(h.startsWith('oauth2') ? 'prof.drive@gmail.com' : 'prof@outlook.fr') });
    if (p.get('grant_type') === 'refresh_token') return /^rt-/.test(p.get('refresh_token')) ? rep({ access_token: `at-${++etat.jetons}`, expires_in: 3600, ...(h.startsWith('login') ? { refresh_token: `rt-${etat.jetons}` } : {}) }) : rep({ error: 'invalid_grant' }, 400);
  }
  if (h === 'envoi.faux') return morceau(url, init);
  if (!autorise(init)) return rep({ error: { message: 'non autorisé' } }, 401);
  // Google Drive
  if (h === 'www.googleapis.com') {
    if (u.pathname === '/drive/v3/files' && meth === 'GET') {
      const q = u.searchParams.get('q'); const nom = /name = '((?:[^'\\]|\\.)*)'/.exec(q)[1].replace(/\\(.)/g, '$1'); const parent = /'([^']+)' in parents/.exec(q)[1];
      const e = enfant(parent, nom);
      return rep({ files: e && e[1].dossier ? [{ id: e[0], webViewLink: lienG(e[0]) }] : [] });
    }
    if (u.pathname === '/drive/v3/files' && meth === 'POST') { const b = corpsJson(init); const id = creer('google_drive', b.name, b.parents[0], true); return rep({ id, webViewLink: lienG(id) }); }
    if (u.pathname === '/upload/drive/v3/files' && meth === 'POST') {
      const b = corpsJson(init); const s = `https://envoi.faux/g/${++n}`;
      sessions[s] = { service: 'google_drive', nom: b.name, parent: b.parents[0], total: Number(init.headers['x-upload-content-length']), type: init.headers['x-upload-content-type'], recu: 0, parts: [] };
      return rep(null, 200, { location: s });
    }
    const f = /^\/drive\/v3\/files\/([^/]+)$/.exec(u.pathname);
    if (f && meth === 'PATCH') { etat.elements[f[1]].corbeille = corpsJson(init).trashed === true; sauver(); return rep({ id: f[1] }); }
    if (f && meth === 'GET' && u.searchParams.get('alt') === 'media') { const e = etat.elements[f[1]]; return e?.octets ? new Response(Buffer.from(e.octets), { headers: { 'content-type': e.type } }) : rep({ error: { message: 'introuvable' } }, 404); }
  }
  // Microsoft Graph (dossier d'application)
  if (h === 'graph.microsoft.com') {
    const p = decodeURIComponent(u.pathname.replace('/v1.0/me/drive', ''));
    if (p === '/special/approot') { const e = enfant(null, 'Apps/SupStage'); return rep({ id: e ? e[0] : creer('onedrive', 'Apps/SupStage', null, true) }); }
    let m = /^\/items\/([^/:]+):\/(.+):\/createUploadSession$/.exec(p);
    if (m) { const s = `https://envoi.faux/m/${++n}`; sessions[s] = { service: 'onedrive', nom: m[2], parent: m[1], total: 0, recu: 0, parts: [] }; sessions[s].total = Infinity; return rep({ uploadUrl: s }); }
    m = /^\/items\/([^/:]+):\/(.+)$/.exec(p);
    if (m && meth === 'GET') { const e = enfant(m[1], m[2]); return e ? rep({ id: e[0], webUrl: lienM(e[0]), folder: e[1].dossier ? {} : undefined }) : rep({ error: { message: 'itemNotFound' } }, 404); }
    m = /^\/items\/([^/]+)\/children$/.exec(p);
    if (m && meth === 'POST') { const b = corpsJson(init); const id = creer('onedrive', b.name, m[1], true); return rep({ id, webUrl: lienM(id) }, 201); }
    m = /^\/items\/([^/]+)\/content$/.exec(p);
    if (m) { const e = etat.elements[m[1]]; return e?.octets ? new Response(Buffer.from(e.octets)) : rep({ error: { message: 'introuvable' } }, 404); }
    m = /^\/items\/([^/]+)$/.exec(p);
    if (m && meth === 'DELETE') { etat.elements[m[1]].corbeille = true; sauver(); return rep(null, 204); }
  }
  return rep({ error: { message: `faux-cloud : ${meth} ${url} non prévu` } }, 500);
};
// Morceau OneDrive : la taille totale est lue dans l'en-tête Content-Range du premier morceau
const origine = morceau;
morceau = async (url, init) => { const s = sessions[url]; const m = /\/(\d+)$/.exec((init.headers || {})['content-range'] || ''); if (s && s.total === Infinity && m) s.total = Number(m[1]); return origine(url, init); };
sauver();
