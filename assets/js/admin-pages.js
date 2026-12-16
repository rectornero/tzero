/* /admin/pages: the hand-written pages (home, studio, starchasers…) edited in place, for the owner and the admins.
   The real page opens below in a frame (?tz-edit=1, same site); every piece of it that is in the deployed file
   (text blocks, pictures, picture slots) can be rewritten, swapped or hidden. Edits are saved through
   /api/settings/page/<page> (netlify/functions/site.mjs, checked in netlify/lib/pages.mjs) and reach readers in the
   /api/site/<page> request each page view already makes (assets/js/site.js puts them on the page). No deploy. */
(() => {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
  const status = (t, bad) => { const s = $('status'); s.textContent = t; s.classList.toggle('bad', Boolean(bad)) };
  async function api(path, opts = {}) {
    const r = await fetch(path, { credentials: 'same-origin', ...opts, headers: { 'x-tz': '1', ...(typeof opts.body === 'string' ? { 'Content-Type': 'application/json' } : {}), ...(opts.headers || {}) } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error((j.details || [j.error || r.status]).join(', ')); e.status = r.status; throw e }
    return j;
  }
  const NAMES = { home: 'Front page', studio: 'Artache studio', starchasers: 'Starchasers', characters: 'Characters', games: 'Games', lab: 'Idea Lab', story: 'The story so far', redache: 'Redache', atlas: 'Atlas of inspirations', scrapbook: 'Scrapbook', people: 'People', posts: 'Articles', channel: 'Channel', 'next-gen': 'Next-gen', partners: 'Work with us', timeline: 'Timeline', 'road-to-next-gen': 'Road to next-gen', 'design-studies': 'Design studies', compass: 'The Compass' };
  const KIND = { text: 'Text', img: 'Picture', slot: 'Picture slot' };

  let pages = [], key = '', path = '', F = null, pieces = new Map(), originals = new Map(), edits = new Map(), sel = null, dirty = false, live = false;

  // ---- The page list ----
  async function loadPages(want) {
    pages = (await api('/api/settings/pages')).pages;
    // the game rooms and the single-player shelf (drawn by games.js from /assets/games.json): one page each
    const G = await fetch('/assets/games.json').then(r => r.ok ? r.json() : null).catch(() => null);
    const rooms = Object.entries((G && G.rooms) || {}).map(([k, r]) => [k, r.name || k]).sort((x, y) => x[1].localeCompare(y[1]));
    for (const [k, name] of [['single-player', 'Single-player games'], ...rooms]) {
      if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(k)) continue;
      NAMES['game-' + k] = 'Games · ' + name; pages.push({ key: 'game-' + k, path: '/games/' + k });
    }
    const s = $('page');
    s.replaceChildren(...pages.map(p => {
      const o = el('option', '', (NAMES[p.key] || p.key) + ' · ' + p.path + (p.pubEdits ? ' · ' + p.pubEdits + ' live' : '') + (p.draftAt && (!p.pubAt || p.draftAt > p.pubAt) ? ' · draft' : ''));
      o.value = p.key; return o;
    }));
    s.value = want && pages.some(p => p.key === want) ? want : (pages[0] && pages[0].key);
  }
  $('page').onchange = e => {
    if (dirty && !confirm('Leave this page? Its unsaved changes are lost.')) { e.target.value = key; return }
    open(e.target.value);
  };

  // ---- Open one page in the frame ----
  async function open(k) {
    key = k; sel = null; dirty = false; pieces = new Map(); originals = new Map();
    const p = pages.find(x => x.key === k); path = p.path;
    history.replaceState(null, '', '/admin/pages#' + k);
    status('Opening ' + (NAMES[k] || k) + '…');
    const [mine, html] = await Promise.all([api('/api/settings/page/' + k), fetch(path === '/' ? '/index.html' : path + '.html', { cache: 'no-store' }).then(r => r.text())]);
    live = Boolean(mine.published);
    const start = (mine.draft && mine.draft.edits) || (mine.published && mine.published.edits) || [];
    edits = new Map(start.map(e => [e.k, { ...e }]));
    const frame = $('frame');
    frame.onload = () => wire(new DOMParser().parseFromString(html, 'text/html')).catch(e => status('The page did not open: ' + e.message, true));
    frame.src = path + (path.includes('?') ? '&' : '?') + 'tz-edit=1';
    versions();
  }

  // Wait for the page's own scripts (site.js brings TZPAGES), then mark what can be edited
  async function wire(staticDoc) {
    const w = $('frame').contentWindow;
    for (let i = 0; i < 100 && !(w.TZPAGES && w.document.body); i++) await new Promise(r => setTimeout(r, 50));
    if (!w.TZPAGES) throw new Error('its scripts did not load');
    F = w;
    // a page drawn from data (/games and its rooms) is edited once it is drawn, every piece of it
    const drawnPage = w.document.documentElement.dataset.drawn != null;
    for (let i = 0; i < 200 && w.document.documentElement.dataset.drawn === 'wait'; i++) await new Promise(r => setTimeout(r, 50));
    const doc = w.document, inFile = new Set(F.TZPAGES.scan(staticDoc).map(p => p.k));
    for (const p of F.TZPAGES.pieces()) {
      if (!drawnPage && !inFile.has(p.k)) continue; // drawn by a script, not in the page file: not editable here
      pieces.set(p.k, p);
      originals.set(p.k, { raw: p.el.innerHTML, html: cleanHtml(p.el.innerHTML), src: p.el.getAttribute && p.el.getAttribute('src'), alt: p.el.getAttribute && (p.el.getAttribute('alt') || '') });
    }
    F.TZPAGES.put([...edits.values()], { editing: true });
    const st = doc.createElement('style');
    st.textContent = '[data-tz-ed]{outline:1px dashed rgba(215,24,42,.35);outline-offset:3px;cursor:text}[data-tz-ed]:hover{outline-color:#d7182a}'
      + '[data-tz-ed].tz-ed-on{outline:2px solid #d7182a;outline-offset:3px}[data-tz-ed="img"],[data-tz-ed="slot"]{cursor:pointer}'
      + '.tz-ed-hid{opacity:.28!important;filter:grayscale(1)}[data-tz-ed]:focus{outline:2px solid #d7182a}';
    doc.head.append(st);
    for (const [k, p] of pieces) {
      p.el.dataset.tzEd = p.kind;
      if (p.kind === 'text') {
        p.el.contentEditable = 'true'; p.el.spellcheck = true;
        p.el.addEventListener('input', () => record(k));
        p.el.addEventListener('focus', () => select(k));
        p.el.addEventListener('paste', e => { e.preventDefault(); const t = (e.clipboardData && e.clipboardData.getData('text/plain')) || ''; doc.execCommand('insertText', false, t.replace(/\s+/g, ' ')) });
        p.el.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault() });
      }
    }
    // Nothing on the page navigates or runs while editing; a click picks what it lands on
    doc.addEventListener('click', e => {
      const a = e.target.closest('a,button'); if (a) { e.preventDefault(); e.stopPropagation() }
      // a picture under a frame or an overlay (polaroids, tilted cards) is found under the pointer
      const t = e.target.closest('[data-tz-ed]') || [...pieces.values()].map(p => p.el).find(x => x.dataset.tzEd !== 'text' && (r => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom)(x.getBoundingClientRect()));
      if (t) { const k = [...pieces].find(([, p]) => p.el === t); if (k) select(k[0]) }
    }, true);
    doc.addEventListener('submit', e => e.preventDefault(), true);
    draw(); status(live ? 'Published edits are live on this page.' : 'Editing ' + (NAMES[key] || key) + '. Nothing changes for readers until you publish.');
  }

  // ---- Edits ----
  const holder = document.createElement('div');
  function cleanHtml(html) { holder.replaceChildren(F.TZPAGES.clean(html)); return holder.innerHTML.replace(/ /g, ' ').trim() }
  function record(k) {
    const p = pieces.get(k), now = cleanHtml(p.el.innerHTML), e = edits.get(k) || { k };
    if (now === originals.get(k).html) delete e.t; else e.t = now;
    keep(k, e);
  }
  function keep(k, e) {
    if (e.t == null && !e.hide && e.src == null && e.alt == null) edits.delete(k); else edits.set(k, e);
    dirty = true; draw();
  }
  function select(k) {
    sel = k;
    for (const p of pieces.values()) p.el.classList.toggle('tz-ed-on', p === pieces.get(k));
    draw();
  }
  const short = (s, n = 90) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s };
  function draw() {
    $('count').textContent = edits.size ? edits.size + (edits.size === 1 ? ' change' : ' changes') + (dirty ? ' · unsaved' : '') : 'No changes';
    $('unpublish').hidden = !live;
    const p = sel && pieces.get(sel), e = sel && edits.get(sel);
    $('side-empty').hidden = Boolean(p); $('side-piece').hidden = !p;
    if (p) {
      $('piece-kind').textContent = KIND[p.kind] + (e ? ' · changed' : '');
      $('piece-what').textContent = p.kind === 'text' ? short(p.el.textContent, 160) : p.kind === 'slot' ? 'Waiting for a picture: ' + short(p.el.textContent, 140) : short(p.el.alt || p.el.getAttribute('src'), 140);
      $('pic-tools').hidden = p.kind === 'text';
      if (p.kind !== 'text') {
        const o = originals.get(sel);
        $('pic-now').src = (e && e.src) || o.src || ''; $('pic-now').hidden = !((e && e.src) || o.src);
        $('pic-url').value = (e && e.src) || '';
        $('pic-alt').value = e && e.alt != null ? e.alt : o.alt || '';
      }
      $('hide').textContent = e && e.hide ? 'Show it again' : 'Hide on the page';
      $('restore').disabled = !e;
    }
    $('list').replaceChildren(...[...edits.values()].map(x => {
      const pc = pieces.get(x.k), li = el('li');
      const what = x.hide ? 'Hidden' : x.src ? 'New picture' : x.t != null ? 'Text' : 'Alt text';
      const b = el('button', '', what + ': ' + short(pc ? (pc.kind === 'text' ? pc.el.textContent : pc.el.alt || x.alt || x.k) : x.k + ' (no longer on the page)', 70));
      b.type = 'button'; b.onclick = () => { if (pc) { select(x.k); pc.el.scrollIntoView({ block: 'center', behavior: 'smooth' }) } };
      li.append(b); return li;
    }));
  }
  // Lay the edits on the page again from the original pieces (text typed in place is in the edits already)
  const reput = () => {
    F.TZPAGES.put([], { editing: true });
    for (const [k, p] of pieces) if (p.kind === 'text') p.el.innerHTML = originals.get(k).raw;
    F.TZPAGES.put([...edits.values()], { editing: true });
    for (const p of pieces.values()) p.el.dataset.tzEd = p.kind;
    select(sel);
  };
  $('hide').onclick = () => { if (!sel) return; const e = edits.get(sel) || { k: sel }; if (e.hide) delete e.hide; else e.hide = true; keep(sel, e); reput() };
  $('restore').onclick = () => { if (!sel) return; edits.delete(sel); dirty = true; reput(); draw() };
  const setPic = (src, alt) => {
    const e = edits.get(sel) || { k: sel };
    if (src !== undefined) { if (src) e.src = src; else delete e.src }
    if (alt !== undefined) { if (alt !== originals.get(sel).alt) e.alt = alt; else delete e.alt }
    keep(sel, e); reput();
  };
  $('pic-url').onchange = e => { const u = e.target.value.trim(); if (u && !/^(\/(api\/media|assets)\/[\w./-]+|https:\/\/\S+)$/.test(u)) return status('Use a picture from this site (/api/media/…, /assets/…) or an https:// address', true); setPic(u) };
  $('pic-alt').onchange = e => setPic(undefined, e.target.value.trim());
  $('pic-file').onchange = async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f || !sel) return;
    if (f.size > 2e6) return status('Pictures must be under 2 MB', true);
    status('Uploading…');
    try { const r = await api('/api/admin/media', { method: 'POST', headers: { 'Content-Type': f.type }, body: f }); setPic(r.url); status('Picture in. Publish when you are happy.') }
    catch (err) { status('Upload failed: ' + err.message, true) }
  };

  // ---- Save, publish, history ----
  async function save(publish) {
    $('save').disabled = $('publish').disabled = true; status(publish ? 'Publishing…' : 'Saving…');
    try {
      await api('/api/settings/page/' + key, { method: 'PUT', body: JSON.stringify({ edits: [...edits.values()], publish }) });
      dirty = false; if (publish) live = true;
      status(publish ? 'Live. Readers see it on their next visit to ' + path + ' (within seconds).' : 'Draft saved. Publish when you are happy.');
      await loadPages(key); versions(); draw();
    } catch (e) { status('Not saved: ' + e.message, true) }
    $('save').disabled = $('publish').disabled = false;
  }
  $('save').onclick = () => save(false);
  $('publish').onclick = () => save(true);
  $('unpublish').onclick = async () => {
    if (!confirm('Show readers the deployed ' + path + ' again? Your edits stay here as a draft.')) return;
    try { await api('/api/settings/page/' + key + '/unpublish', { method: 'POST' }); live = false; status('Readers see the deployed page again.'); await loadPages(key); draw() } catch (e) { status(e.message, true) }
  };
  async function versions() {
    const h = $('history');
    try {
      const { versions: v } = await api('/api/settings/page/' + key + '/versions');
      h.replaceChildren(el('option', '', v.length ? 'History…' : 'No history yet'), ...v.map(at => { const o = el('option', '', new Date(at).toLocaleString()); o.value = at; return o }));
      h.firstChild.value = '';
    } catch (e) {}
  }
  $('history').onchange = async e => {
    const at = e.target.value; e.target.value = '';
    if (!at || (dirty && !confirm('Replace your unsaved changes with the version from ' + new Date(at).toLocaleString() + '?'))) return;
    const v = await api('/api/settings/page/' + key + '/version/' + encodeURIComponent(at));
    edits = new Map(v.edits.map(x => [x.k, { ...x }]));
    reput(); dirty = true; draw(); status('Restored the version from ' + new Date(at).toLocaleString() + '. Save or publish to keep it.');
  };

  // ---- Screen size ----
  const size = phone => { $('stage').classList.toggle('phone', phone); $('sz-phone').setAttribute('aria-pressed', phone); $('sz-desk').setAttribute('aria-pressed', !phone) };
  $('sz-desk').onclick = () => size(false); $('sz-phone').onclick = () => size(true);
  addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = '' } });

  // ---- Start ----
  const gate = msg => { $('app').hidden = true; $('gate').hidden = false; $('gate-msg').textContent = msg };
  (async () => {
    try { await loadPages(decodeURIComponent(location.hash.slice(1))) }
    catch (e) { return gate(e.status === 401 ? 'Sign in with GitHub first, then come back here.' : e.status === 403 ? 'Site pages are for the owner and the admins.' : 'The editor\'s server is not reachable: ' + e.message) }
    $('gate').hidden = true; $('app').hidden = false;
    open($('page').value).catch(e => status('The page did not open: ' + e.message, true));
  })();
})();
