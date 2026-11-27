// Mini PostgREST/GoTrue pour les tests : traduit les appels supabase-js en SQL sur la base locale,
// avec le rôle "authenticated" et les claims JWT -> les règles RLS réelles s'appliquent.
const { Pool } = require('pg');
const pool = new Pool({ host: '/var/tmp/pgtest', port: 5433, user: 'postgres', database: process.env.DB || 'e2e' });
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (email) => `${b64({ alg: 'HS256' })}.${b64({ sub: '00000000-0000-0000-0000-' + String(email.length).padStart(12, '0'), email, role: 'authenticated', exp: 4102444800 })}.sig`;
const claims = (auth) => { try { return JSON.parse(Buffer.from((auth || '').replace('Bearer ', '').split('.')[1], 'base64url').toString()); } catch { return {}; } };
const id = (s) => '"' + s.replace(/"/g, '') + '"';

async function run(c, sql, params) {
  const cl = await pool.connect();
  try {
    await cl.query('begin'); await cl.query('set local role authenticated');
    await cl.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(c)]);
    const r = await cl.query(sql, params); await cl.query('commit'); return r;
  } catch (e) { await cl.query('rollback'); throw e; } finally { cl.release(); }
}
function filtres(u, params) {
  const w = [];
  for (const [k, v] of u.searchParams) {
    if (['select', 'order', 'offset', 'limit', 'on_conflict', 'columns'].includes(k)) continue;
    const m = v.match(/^eq\.(.*)$/); if (m) { params.push(m[1]); w.push(`${id(k)} = $${params.length}`); }
  }
  return w.length ? ' where ' + w.join(' and ') : '';
}
async function handle(route) {
  const req = route.request(); const u = new URL(req.url()); const p = u.pathname;
  const c = claims(req.headers()['authorization']);
  const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: body === undefined ? '' : JSON.stringify(body) });
  try {
    if (p.startsWith('/auth/v1/')) {
      if (p.endsWith('/otp')) { global.otp = (global.otp || []).concat(JSON.parse(req.postData() || '{}').email); return json(200, {}); }
      if (p.endsWith('/user')) return json(200, { id: c.sub, email: c.email, aud: 'authenticated', role: 'authenticated' });
      if (p.endsWith('/logout')) return route.fulfill({ status: 204, body: '' });
      return json(200, {});
    }
    if (p.startsWith('/storage/v1/')) {
      const sm = p.match(/^\/storage\/v1\/object\/(sign\/)?([\w-]+)\/?(.*)$/); if (!sm) return json(404, { message: 'not found' });
      const [, sign, bucket, raw] = sm; const name = decodeURIComponent(raw);
      try {
        if (sign) {
          const r = await run(c, 'select name from storage.objects where bucket_id=$1 and name=$2', [bucket, name]);
          if (!r.rows.length) return json(400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
          return json(200, { signedURL: `/object/sign/${bucket}/${raw}?token=ok` });
        }
        if (req.method() === 'POST') {
          const size = (req.postDataBuffer() || Buffer.alloc(0)).length;
          if (size > 5242880 + 2000) return json(413, { statusCode: '413', error: 'Payload too large', message: 'The object exceeded the maximum allowed size' });
          await run(c, "insert into storage.objects(bucket_id,name,metadata) values ($1,$2,jsonb_build_object('size',$3::bigint))", [bucket, name, size]);
          global.uploads = (global.uploads || 0) + 1;
          return json(200, { Key: `${bucket}/${name}` });
        }
        if (req.method() === 'DELETE') {
          const prefixes = JSON.parse(req.postData() || '{}').prefixes || [];
          const r = await run(c, 'delete from storage.objects where bucket_id=$1 and name = any($2) returning name', [bucket, prefixes]);
          return json(200, r.rows);
        }
      } catch (e) { return json(400, { statusCode: '403', error: 'Unauthorized', message: e.message }); }
      return json(404, {});
    }
    const m = p.match(/^\/rest\/v1\/(rpc\/)?(\w+)$/); if (!m) return json(404, { message: 'not found' });
    const [, rpc, name] = m; const method = req.method();
    if (rpc) {
      const args = JSON.parse(req.postData() || '{}'); const ks = Object.keys(args);
      const r = await run(c, `select * from ${name}(${ks.map((k, i) => `${k} => $${i + 1}`).join(',')})`, ks.map((k) => args[k]));
      if (name === 'ue13_connexion') return json(200, null);
      if (name === 'ue13_est_superadmin') return json(200, r.rows[0].ue13_est_superadmin);
      return json(200, r.rows);
    }
    const params = [];
    if (method === 'GET') {
      let sql = `select * from ${name}` + filtres(u, params);
      const ord = u.searchParams.get('order'); if (ord) sql += ' order by ' + ord.split(',').map((o) => { const [col, dir] = o.split('.'); return `${id(col)} ${dir === 'desc' ? 'desc' : 'asc'}`; }).join(',');
      if (u.searchParams.get('limit')) sql += ` limit ${+u.searchParams.get('limit')} offset ${+(u.searchParams.get('offset') || 0)}`;
      const r = await run(c, sql, params); return json(200, r.rows);
    }
    if (method === 'POST') {
      const rows = [].concat(JSON.parse(req.postData()));
      const upsert = (req.headers()['prefer'] || '').includes('merge-duplicates');
      const pk = name === 'ue13_comptes' ? ['etablissement_id', 'type', 'ref_id'] : name === 'ue13_objets' ? ['etablissement_id', 'collection', 'id'] : ['id'];
      const cols = [...new Set(rows.flatMap(Object.keys))];
      const sql = `insert into ${name} (${cols.map(id).join(',')}) select ${cols.map((k) => `x.${id(k)}`).join(',')} from jsonb_populate_recordset(null::${name}, $1) x` +
        (upsert ? ` on conflict (${pk.join(',')}) do update set ${cols.filter((k) => !pk.includes(k)).map((k) => `${id(k)} = excluded.${id(k)}`).join(',')}` : '');
      await run(c, sql, [JSON.stringify(rows)]); return json(201, undefined);
    }
    if (method === 'PATCH') {
      const body = JSON.parse(req.postData()); const sets = Object.keys(body).map((k) => { params.push(typeof body[k] === 'object' && body[k] !== null ? JSON.stringify(body[k]) : body[k]); return `${id(k)} = $${params.length}`; });
      await run(c, `update ${name} set ${sets.join(',')}` + filtres(u, params), params); return json(204, undefined);
    }
    if (method === 'DELETE') { await run(c, `delete from ${name}` + filtres(u, params), params); return json(204, undefined); }
  } catch (e) { return json(e.code === '42501' ? 403 : 400, { message: e.message, code: e.code }); }
}
module.exports = { handle, jwt, pool };
