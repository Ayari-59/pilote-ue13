// Outils communs des tests de bout en bout sur la VRAIE pile : serveur Next.js (API + Better Auth)
// et base PostgreSQL locale qui imite Neon (propriétaire non super-utilisateur, rôle ue13_app).
// Lancer le serveur avec UE13_JOURNAL_CODES=<fichier> : les codes de connexion y sont écrits
// au lieu d'être envoyés par e-mail (jamais en production).
const { readFileSync, existsSync } = require('node:fs');
const { Pool } = require('pg');

const B = process.env.BASE || 'http://localhost:3013/';
const JOURNAL = process.env.UE13_JOURNAL_CODES || '/tmp/claude-0/codes.jsonl';
// Accès « propriétaire » pour préparer les données de test (comme l'éditeur SQL de Neon)
const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgres://neondb_owner:x@localhost/neondb?host=/var/tmp/pg&port=5433' });

// Adresse IP fictive différente à chaque connexion de test : la limite anti-abus (5 demandes de code
// par adresse IP et par 5 minutes) reste active sans gêner les tests.
const ipTest = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`;

const lignesJournal = () => (existsSync(JOURNAL) ? readFileSync(JOURNAL, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

/** Demande un code pour email ; renvoie { code, lien } ou null si aucun e-mail n'est parti */
async function demanderCode(request, email, attente = 2500, ip = ipTest()) {
  const avant = lignesJournal().length;
  const r = await request.post(B + 'api/auth/email-otp/send-verification-otp', { data: { email, type: 'sign-in' }, headers: { origin: B.replace(/\/$/, ''), 'x-real-ip': ip } });
  if (!r.ok()) throw new Error(`envoi du code refusé (${r.status()}) : ${await r.text()}`);
  const fin = Date.now() + attente;
  while (Date.now() < fin) {
    const n = lignesJournal().slice(avant).reverse().find((l) => l.email === email.toLowerCase());
    if (n) return n;
    await new Promise((s) => setTimeout(s, 100));
  }
  return null;
}

/** Ouvre une vraie session dans le contexte navigateur (cookie httpOnly de Better Auth) */
async function connecter(ctx, email, etab) {
  if (etab) await ctx.addInitScript((e) => localStorage.setItem('ue13-etablissement', e), etab);
  if (!email) return false;
  const c = await demanderCode(ctx.request, email);
  if (!c) return false;
  const r = await ctx.request.post(B + 'api/auth/sign-in/email-otp', { data: { email, otp: c.code }, headers: { origin: B.replace(/\/$/, ''), 'x-real-ip': ipTest() } });
  if (!r.ok()) throw new Error(`connexion refusée pour ${email} (${r.status()})`);
  return true;
}

/** '#equipe-visites' (ancien site statique) → 'equipe/visites' */
const chemin = (h) => h.replace(/^#/, '').replace(/-/g, '/');

/** Charge un module TypeScript de l'application (ex. src/lib/signature.ts) pour les vérifications */
function chargerTs(relatif) {
  const { buildSync } = require('esbuild');
  const sortie = require('node:path').join(require('node:os').tmpdir(), 'ue13-' + relatif.replace(/\W/g, '_') + '.cjs');
  buildSync({ entryPoints: [require('node:path').join(__dirname, '../..', relatif)], bundle: true, platform: 'node', format: 'cjs', outfile: sortie, logLevel: 'silent' });
  return require(sortie);
}

module.exports = { B, pool, connecter, demanderCode, chemin, lignesJournal, chargerTs };
