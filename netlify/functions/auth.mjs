/* Sign in to /admin with GitHub (Nero picked it, 2026-10-27). Nero (ADMIN_ID) and the people he invited get a
   session; anyone else is turned away.
   GET  /api/auth/login     -> to GitHub's sign-in page
   GET  /api/auth/callback  -> back from GitHub: check who it is, set the session cookie, go to /admin
   GET  /api/auth/me        -> { login } or 401
   POST /api/auth/logout    -> clears this browser's session
   POST /api/auth/everywhere -> Nero only: signs out every browser of everyone (new generation)
   Name + password sign-in (17 Dec 2026), for anyone who may sign in (any role); they set it up once while signed in:
   POST   /api/auth/password -> { name, password }: signs in (5 wrong tries lock that name for 15 minutes)
   GET    /api/auth/password -> { name } my sign-in name, or null when I have none yet
   PUT    /api/auth/password -> { name, password }: sets or changes mine
   DELETE /api/auth/password -> removes mine (GitHub sign-in keeps working)
   Needs TZ_GITHUB_CLIENT_ID and TZ_GITHUB_CLIENT_SECRET (a GitHub App's user sign-in). The GitHub token is
   used once to read who signed in, then dropped; nothing from GitHub is stored. */
import { getStore } from '@netlify/blobs';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { ADMIN_ID, json, cookies, issue, clear, who, sameSite, secrets, people, editPeople, roleOf, slugify } from '../lib/admin.mjs';
import { hashPassword, checkPassword, problem, ITERATIONS } from '../lib/passwords.mjs';

const TRIES = 5, LOCK = 15 * 60e3;
const WRONG = 'Wrong name or password';
// The sign-in names: { [name]: { id, salt, iter, hash, set } } in admin-auth/logins
const logins = async auth => (await auth.get('logins', { type: 'json', consistency: 'strong' })) || {};
async function editLogins(auth, fn) {
  for (let i = 0; i < 6; i++) {
    const cur = await auth.getWithMetadata('logins', { type: 'json', consistency: 'strong' });
    const next = fn((cur && cur.data) || {});
    const res = cur ? await auth.setJSON('logins', next, { onlyIfMatch: cur.etag }) : await auth.setJSON('logins', next, { onlyIfNew: true });
    if (res.modified !== false) return next;
  }
  throw new Error('logins busy');
}
const nameOf = (all, id) => Object.keys(all).find(n => String(all[n].id) === String(id)) || null;

async function password(req, auth) {
  if (req.method !== 'GET' && !sameSite(req)) return json({ error: 'origin' }, 403);
  const body = req.method === 'GET' || req.method === 'DELETE' ? {} : await req.json().catch(() => ({}));
  const name = String(body.name || '').trim().toLowerCase(), pass = typeof body.password === 'string' ? body.password : '';

  if (req.method === 'POST') {
    if (!name || !pass || pass.length > 200) return json({ error: WRONG }, 401);
    const all = await logins(auth), rec = all[name];
    const failKey = 'fail/' + name, fail = rec ? (await auth.get(failKey, { type: 'json', consistency: 'strong' })) : null;
    if (fail && fail.until > Date.now()) return json({ error: 'Too many wrong tries. Wait 15 minutes, or sign in with GitHub.' }, 429);
    const good = await checkPassword(pass, rec || { salt: 'AAAAAAAAAAAAAAAAAAAAAA', hash: 'x', iter: ITERATIONS }); // same work either way
    const team = await people(auth);
    if (!good || !roleOf(rec.id, team)) {
      if (rec) {
        const fresh = fail && Date.now() - fail.first < LOCK ? fail : { n: 0, first: Date.now() };
        const n = fresh.n + 1;
        await auth.setJSON(failKey, { n, first: fresh.first, until: n >= TRIES ? Date.now() + LOCK : 0 });
      }
      return json({ error: WRONG }, 401);
    }
    if (fail) await auth.delete(failKey);
    if ((rec.iter || 0) < ITERATIONS) { const h = await hashPassword(pass); await editLogins(auth, a => { if (a[name]) a[name] = { ...a[name], ...h }; return a }) }
    const p = team[rec.id] || {};
    await editPeople(auth, t => { if (t[rec.id]) t[rec.id] = { ...t[rec.id], lastSeen: new Date().toISOString() }; return t });
    return json({ ok: true, login: p.login || name }, 200, { 'Set-Cookie': await issue(auth, { id: rec.id, login: p.login || name }) });
  }

  const me = await who(req, auth);
  if (!me) return json({ error: 'signed out' }, 401);
  if (req.method === 'GET') return json({ name: nameOf(await logins(auth), me.id) });
  if (req.method === 'DELETE') {
    await editLogins(auth, a => { const n = nameOf(a, me.id); if (n) delete a[n]; return a });
    return json({ ok: true, name: null });
  }
  if (req.method !== 'PUT') return json({ error: 'method' }, 405);
  const why = problem(name, pass);
  if (why) return json({ error: why }, 400);
  const h = await hashPassword(pass);
  let taken = false;
  await editLogins(auth, a => {
    if (a[name] && String(a[name].id) !== String(me.id)) { taken = true; return a }
    for (const n of Object.keys(a)) if (String(a[n].id) === String(me.id)) delete a[n]; // one name per person
    a[name] = { id: me.id, ...h, set: new Date().toISOString() };
    return a;
  });
  if (taken) return json({ error: 'That name is taken' }, 409);
  await auth.delete('fail/' + name);
  return json({ ok: true, name });
}

const STATE = '__Host-tz_state';
const BACK = '__Host-tz_back';
const go = (to, cookie) => new Response(null, { status: 302, headers: { Location: to, 'Cache-Control': 'no-store', ...(cookie ? { 'Set-Cookie': cookie } : {}) } });

export async function handle(req, auth, gh = fetch) {
  const url = new URL(req.url);
  const step = url.pathname.replace(/^\/api\/auth\/?/, '');
  const id = process.env.TZ_GITHUB_CLIENT_ID, secret = process.env.TZ_GITHUB_CLIENT_SECRET;
  const back = url.origin + '/api/auth/callback';

  if (step === 'login') {
    if (!id) return json({ error: 'GitHub sign-in is not set up yet' }, 503);
    const state = randomBytes(18).toString('base64url');
    const to = 'https://github.com/login/oauth/authorize?' + new URLSearchParams({ client_id: id, redirect_uri: back, state, allow_signup: 'false' });
    // ?to=write: come back to the diary writing app afterwards (17 Dec 2026); any other value goes to /admin
    const res = go(to, `${STATE}=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
    res.headers.append('Set-Cookie', `${BACK}=${url.searchParams.get('to') === 'write' ? 'write' : ''}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
    return res;
  }

  if (step === 'callback') {
    const state = url.searchParams.get('state') || '', code = url.searchParams.get('code');
    const want = Buffer.from(cookies(req)[STATE] || ''), got = Buffer.from(state);
    if (!code || !want.length || want.length !== got.length || !timingSafeEqual(want, got)) return go('/admin?signin=state');
    const t = await gh('https://github.com/login/oauth/access_token', {
      method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: id, client_secret: secret, code, redirect_uri: back }),
    }).then(r => r.json()).catch(() => ({}));
    if (!t.access_token) return go('/admin?signin=github');
    const user = await gh('https://api.github.com/user', { headers: { Authorization: 'Bearer ' + t.access_token, Accept: 'application/vnd.github+json', 'User-Agent': 'tzero-admin' } })
      .then(r => r.ok ? r.json() : null).catch(() => null);
    if (!user || !roleOf(user.id, await people(auth))) return go('/admin?signin=denied');
    // Keep their GitHub name and picture fresh; Nero gets a profile the first time
    await editPeople(auth, team => {
      const owner = user.id === ADMIN_ID;
      const p = team[user.id] || { id: user.id, role: 'owner', active: true, name: owner ? 'Nero' : user.name || user.login, slug: owner ? 'nero' : slugify(user.login), bio: '', links: [] };
      team[user.id] = { ...p, login: user.login, avatar: p.avatarCustom ? p.avatar : user.avatar_url, lastSeen: new Date().toISOString() };
      return team;
    });
    const res = go(cookies(req)[BACK] === 'write' ? '/write' : '/admin');
    res.headers.append('Set-Cookie', await issue(auth, user));
    res.headers.append('Set-Cookie', `${STATE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
    return res;
  }

  if (step === 'password') return password(req, auth);

  if (step === 'me') {
    const me = await who(req, auth);
    return me ? json(me) : json({ error: 'signed out', ready: Boolean(id) }, 401);
  }

  if (req.method === 'POST' && sameSite(req) && step === 'logout') return json({ ok: true }, 200, { 'Set-Cookie': clear() });

  if (req.method === 'POST' && sameSite(req) && step === 'everywhere') {
    const me = await who(req, auth);
    if (!me || me.role !== 'owner') return json({ error: 'only Nero' }, 403);
    const { raw } = await secrets(auth);
    await auth.setJSON('secret', { ...raw, gen: (raw.gen || 1) + 1 });
    return json({ ok: true }, 200, { 'Set-Cookie': clear() });
  }
  return json({ error: 'not found' }, 404);
}

export default req => handle(req, getStore('admin-auth'));

export const config = {
  path: '/api/auth/*',
  // Blocked at Netlify's edge before the function runs
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
