import { DatabaseSync } from 'node:sqlite';
// Mist's Diary functions against an in-memory D1 (node:sqlite): always open, names, caps, archive. Run: node tools/tests/diary-functions.test.mjs
const D = new URL('../../diary/functions/', import.meta.url).href;
const { onRequest } = await import(D + '_middleware.js');
const me = await import(D + 'api/me.js'), marks = await import(D + 'api/marks.js');
const sq = new DatabaseSync(':memory:'); sq.exec('CREATE TABLE blobs(store TEXT, key TEXT, data BLOB, meta TEXT, etag TEXT, PRIMARY KEY(store,key))');
const DB = { prepare: q => { const st = sq.prepare(q); let a = []; const o = { bind: (...x) => { a = x.map(v => v instanceof Uint8Array ? Buffer.from(v) : v); return o; }, first: async () => st.get(...a) || null, run: async () => st.run(...a), all: async () => ({ results: st.all(...a) }) }; return o; } };
const put = (store, key, v) => sq.prepare('INSERT OR REPLACE INTO blobs VALUES (?,?,?,?,?)').run(store, key, Buffer.from(JSON.stringify(v)), '{}', 'e');
put('mist-diary', 'links', [{ id: 'g1', token: 'grouptok', label: 'g', name: '', expires: Date.now() + 864e5 }, { id: 'p1', token: 'ptok', label: 'p', name: 'Sara', expires: Date.now() + 864e5 }, { id: 'v1', token: 'vtok', label: 'me', name: '', view: true, expires: Date.now() + 864e5 }, { id: 'x', token: 'oldtok', name: '', expires: Date.now() - 1 }]);
globalThis.DIARY_CLEAN_BEFORE = 0;   // the 17 Dec clean-up cut-off (_lib.js CLEAN_BEFORE) is tested at the end
let ok = 0, bad = 0, j0; const t = (c, m) => { c ? ok++ : (bad++, console.log('FAIL', m)); };
const call = async (path, { cookie, method = 'GET', body, ip = '1.1.1.1' } = {}) => {
  const request = new Request('https://mistsdiary.pages.dev' + path, { method, headers: { cookie: cookie || '', 'content-type': 'application/json', 'cf-connecting-ip': ip }, body });
  const ctx = { request, env: { DB }, data: {}, next: async () => {
    const p = new URL(request.url).pathname;
    const mod = p === '/api/me' ? me : p === '/api/marks' ? marks : null;
    if (!mod) return new Response('page', { status: 200 });
    const fn = mod['onRequest' + method[0] + method.slice(1).toLowerCase()] || mod.onRequest;
    return fn({ ...ctx, request });
  } };
  return onRequest(ctx);
};
const ck = r => (r.headers.get('set-cookie') || '').split(';')[0];
const open = await call('/'); t(open.status === 200 && /md_r=/.test(open.headers.get('set-cookie') || ''), 'always open: page + a cookie');
const oc = ck(open);
j0 = await (await call('/api/me', { cookie: oc })).json(); t(j0.named === false && j0.left === 20 && j0.view === false, 'open reader unnamed, 20 left: ' + JSON.stringify(j0));
t((await call('/?k=oldtok')).status === 200, 'ended link still opens the diary');
t((await call('/diary.css')).status === 200, 'css open');
const g = await call('/?k=grouptok'); t(g.status === 302, 'group link redirects'); const gc = ck(g);
t((await call('/', { cookie: gc })).status === 200, 'reader sees page');
let j = await (await call('/api/me', { cookie: gc })).json(); t(j.named === false, 'group unnamed');
t((await call('/api/marks', { cookie: gc, method: 'POST', body: JSON.stringify({ page: '2026-12-16', type: 'heart', x: 10, y: 10, pen: 'coral' }) })).status >= 400, 'no ink without name');
j = await (await call('/api/me', { cookie: gc, method: 'POST', body: JSON.stringify({ name: 'Luca <b>' }) })).json(); t(j.name === 'Luca b', 'name cleaned: ' + j.name);
let r = await call('/api/marks', { cookie: gc, method: 'POST', body: JSON.stringify({ page: '2026-12-16', type: 'heart', x: 10, y: 10, pen: 'coral' }) }); t(r.status === 200, 'ink ok ' + r.status);
r = await call('/api/marks', { cookie: gc, method: 'POST', body: JSON.stringify({ page: '2026-12-16', type: 'words', text: 'Robin <will> sing', x: 5, y: 5, pen: 'ink' }) }); j = await r.json(); t(r.status === 200 && j.text === 'Robin will sing' && j.inkLeft === 2000 - 15, 'words cost ink ' + JSON.stringify(j));
t((await call('/api/marks', { cookie: gc, method: 'POST', body: JSON.stringify({ page: '2026-12-16', type: 'star', x: 5, y: 5, pen: 'ink' }) })).status === 400, 'stars are the pen\'s');
const p = await call('/?k=ptok'); const pc = ck(p);
j = await (await call('/api/marks', { cookie: pc })).json(); t(j.marks.length === 2 && j.marks[0].name === 'Luca b' && !j.marks[0].mine && j.marks.find(m => m.type === 'words').text === 'Robin will sing', 'others see names and words at once (auto-approved): ' + JSON.stringify(j.marks));
j = await (await call('/api/marks', { cookie: gc })).json(); t(j.marks[0].name === 'Luca b' && j.marks[0].mine && j.marks.find(m => m.type === 'words').text === 'Robin will sing', 'writer sees own name and words');
j = await (await call('/api/me', { cookie: pc })).json(); t(j.name === 'Sara' && j.named, 'personal link named');
const vc = ck(await call('/?k=vtok')); j = await (await call('/api/me', { cookie: vc })).json(); t(j.view === true, 'owner look-only');
t((await call('/api/marks', { cookie: vc, method: 'POST', body: JSON.stringify({ page: '2026-12-16', type: 'heart', x: 1, y: 1, pen: 'coral' }) })).status === 403, 'owner cannot ink');
t((await call('/', { cookie: vc })).status === 200, 'owner sees diary');
// the same reader keeps their id: a later timed link doesn't change it
const g2 = ck(await call('/?k=grouptok', { cookie: gc })); j = await (await call('/api/me', { cookie: g2 })).json(); t(j.name === 'Luca b', 'link keeps the reader');
// a personal link's name stays after the link ends
put('mist-diary', 'links', [{ id: 'p1', token: 'ptok', label: 'p', name: 'Sara', expires: Date.now() - 1 }]);
j = await (await call('/api/me', { cookie: pc })).json(); t(j.name === 'Sara', 'personal name outlives its link');
t((await call('/', { cookie: 'md_r=abc.def' })).status === 200, 'forged cookie: a fresh reader');
// daily cap: 20 marks once named (2 used above)
let last; for (let i = 0; i < 18; i++) last = await call('/api/marks', { cookie: gc, method: 'POST', body: JSON.stringify({ page: 'p' + i, type: 'heart', x: 1, y: 1, pen: 'coral' }) });
j = await last.json(); t(last.status === 200 && j.left === 0, 'twentieth mark ok, 0 left: ' + JSON.stringify(j));
r = await call('/api/marks', { cookie: gc, method: 'POST', body: JSON.stringify({ page: 'x', type: 'heart', x: 1, y: 1, pen: 'coral' }) }); j = await r.json(); t(r.status === 429 && j.error === 'tired', 'twenty-first refused');
// cleared cookies: one address can add at most 4 new names a day
let named = 0; for (let i = 0; i < 6; i++) { const c = ck(await call('/', { ip: '9.9.9.9' })); const rr = await call('/api/me', { cookie: c, method: 'POST', body: JSON.stringify({ name: 'n' + i }), ip: '9.9.9.9' }); if (rr.status === 200) named++; }
t(named === 4, 'four new names per address a day: ' + named);
// crowded page: only the newest 60 show, the rest stay stored
for (let i = 0; i < 70; i++) put('mist-diary-marks', 'old' + String(i).padStart(3, '0'), { page: 'crowd', type: 'heart', x: 1, y: 1, pen: 'coral', uid: 'f'.repeat(16), lid: 'open', at: 1000 + i });
j = await (await call('/api/marks', { cookie: gc })).json(); const crowd = j.marks.filter(m => m.page === 'crowd');
t(crowd.length === 60 && !crowd.some(m => m.id < 'old010'), 'crowded page shows newest 60');
t(sq.prepare("SELECT count(*) n FROM blobs WHERE store='mist-diary-marks' AND key LIKE 'old%'").get().n === 70, 'nothing lost');
// a retired link (Rain's, 17 Dec 2026): its marks leave the pages but stay stored, and its reader loses the name
put('mist-diary', 'links', [{ id: '2c1842ef', token: 'raintok', label: 'Rain', name: 'Rain', expires: Date.now() + 864e5 }]);
put('mist-diary-marks', 'rain1', { page: 'r', type: 'heart', x: 1, y: 1, pen: 'coral', uid: 'e'.repeat(16), lid: '2c1842ef', at: 5 });
j = await (await call('/api/marks', { cookie: gc })).json(); t(!j.marks.some(m => m.id === 'rain1' || m.name === 'Rain'), 'retired marks off the pages');
const rc = ck(await call('/?k=raintok')); j = await (await call('/api/me', { cookie: rc })).json(); t(j.named === false && !j.personal, 'retired link signs no name');
t(sq.prepare("SELECT count(*) n FROM blobs WHERE key='rain1'").get().n === 1, 'retired mark still stored');
globalThis.DIARY_CLEAN_BEFORE = Date.now() + 1;   // clean-up: every mark so far leaves the pages, still stored
j = await (await call('/api/marks', { cookie: gc })).json(); t(j.marks.length === 0, 'cleaned marks off the pages');
t(sq.prepare("SELECT count(*) n FROM blobs WHERE store='mist-diary-marks'").get().n > 2, 'cleaned marks still stored');
console.log(ok, 'ok', bad, 'bad');
