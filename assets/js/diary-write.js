// The diary writing app (tzero.live/write, Nero, 17 Dec 2026). What you see is the diary's page: same paper, handwriting
// and formatting. Words are kept on this phone as you type (offline too); Publish puts the changed days in the diary
// through /api/diary (the same store /admin/diary edits). Photos go to the polaroid collection and are glued on the page
// where the app decides. The text is stored as diary text (see diary-fmt.js), so the old editor and readers' marks keep working.
(() => {
  const F = DiaryFmt;   // from diary-fmt.js (a top-level const, so not on window)
  const $ = id => document.getElementById(id);
  const LOCAL = 'mist-write';   // { book: last published book, edits: { 'YYYY-MM-DD': { title, text, stuck, at } }, day }
  const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const longDate = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const shortDate = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const titleEl = $('title'), bodyEl = $('body'), pub = $('pub');
  let store = { book: null, edits: {}, day: localDay() };
  try { store = { ...store, ...JSON.parse(localStorage.getItem(LOCAL) || '{}') }; } catch {}
  store.edits = store.edits || {};
  const keep = () => { try { localStorage.setItem(LOCAL, JSON.stringify(store)); } catch (e) { toast('This phone is full: publish soon.'); } };

  let toastT;
  function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
  const api = (path, opt = {}) => fetch(path, { ...opt, headers: { 'Content-Type': 'application/json', 'X-TZ': '1' } });

  // ---- text <-> page ----
  // diary text -> editable page (lists become real lists so the phone's keyboard handles them)
  function toEditor(text) {
    bodyEl.textContent = '';
    F.blocks(text).forEach(b => {
      if (b.k === 'list') { const ul = bodyEl.appendChild(document.createElement('ul')); b.lines.forEach(l => F.nodes(document, l, ul.appendChild(document.createElement('li')))); return; }
      const p = bodyEl.appendChild(document.createElement(b.k === 'h' ? 'h3' : 'p'));
      b.lines.forEach((l, i) => { if (i) p.appendChild(document.createElement('br')); F.nodes(document, l, p); });
    });
    if (!bodyEl.firstChild) bodyEl.appendChild(document.createElement('p')).appendChild(document.createElement('br'));
  }
  // editable page -> diary text
  const esc = t => t.replace(/\u00a0/g, ' ').replace(/\\/g, '\\\\').replace(/\*/g, '\\*').replace(/([~=+])(?=\1)/g, '\\$1')
    .replace(/_/g, (m, at, all) => word(all[at - 1]) && word(all[at + 1]) ? '_' : '\\_');
  const word = c => !!c && /[\p{L}\p{N}]/u.test(c);
  const MARK = { B: '**', STRONG: '**', I: '_', EM: '_', U: '++', S: '~~', STRIKE: '~~', DEL: '~~', MARK: '==' };
  function wrap(k, inner) {
    return inner.split('\n').map(part => {
      const m = part.match(/^(\s*)([\s\S]*?)(\s*)$/);
      return m[2] ? m[1] + k + m[2] + k + m[3] : part;
    }).join('\n');
  }
  function inl(n) {
    if (n.nodeType === 3) return esc(n.data);
    if (n.nodeType !== 1) return '';
    if (n.nodeName === 'BR') return '\n';
    let s = [...n.childNodes].map(inl).join('');
    const st = n.style || {};
    const marks = [];
    if (MARK[n.nodeName]) marks.push(MARK[n.nodeName]);
    if (/^(bold|[6-9]00)$/.test(st.fontWeight || '') && !marks.includes('**')) marks.push('**');
    if (st.fontStyle === 'italic' && !marks.includes('_')) marks.push('_');
    if (/underline/.test(st.textDecoration || st.textDecorationLine || '') && !marks.includes('++')) marks.push('++');
    if (/line-through/.test(st.textDecoration || st.textDecorationLine || '') && !marks.includes('~~')) marks.push('~~');
    const bg = st.backgroundColor || '';
    if (bg && !/transparent|rgba\(0, 0, 0, 0\)|initial|inherit/.test(bg) && !marks.includes('==')) marks.push('==');
    marks.forEach(k => { s = wrap(k, s); });
    return s;
  }
  const lineFix = l => /^\s*(# |- )/.test(l) ? l.replace(/^(\s*)([#-])/, '$1\\$2') : l;
  // blocks can end up inside blocks after the phone's editing (a list inside a paragraph): walk them all in order
  const BLOCK = /^(P|DIV|H\d|UL|OL|BLOCKQUOTE)$/;
  const HAS_BLOCK = 'p,div,h1,h2,h3,h4,h5,h6,ul,ol,blockquote';
  function collect(node, out) {
    let run = [];
    const para = nodes => { const t = nodes.map(inl).join('').replace(/^\n+|\n+$/g, '').replace(/\n{2,}/g, '\n'); if (t.trim()) out.push(t.split('\n').map(lineFix).join('\n')); };
    const flush = () => { para(run); run = []; };
    [...node.childNodes].forEach(n => {
      const tag = n.nodeName;
      if (n.nodeType !== 1 || !BLOCK.test(tag)) { run.push(n); return; }
      flush();
      if (tag === 'UL' || tag === 'OL') {
        const lines = [...n.querySelectorAll('li')].map(li => [...li.childNodes].filter(c => !/^(UL|OL)$/.test(c.nodeName)).map(inl).join('').replace(/\n+/g, ' ').trim()).filter(Boolean);
        if (lines.length) out.push(lines.map(l => '- ' + l).join('\n'));
      } else if (/^H\d$/.test(tag)) {
        const t = [...n.childNodes].map(inl).join('').replace(/\n+/g, ' ').trim(); if (t) out.push('# ' + t);
      } else if (n.querySelector(HAS_BLOCK)) collect(n, out);
      else para([...n.childNodes]);
    });
    flush();
  }
  function fromEditor() { const out = []; collect(bodyEl, out); return out.join('\n\n'); }
  const plainTitle = () => titleEl.textContent.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

  // ---- the day on the page ----
  const published = date => ((store.book && store.book.days) || []).find(d => d.date === date);
  const current = date => store.edits[date] || published(date) || { title: '', text: '', stuck: [] };
  function placeholder() {
    titleEl.classList.toggle('empty', !titleEl.textContent.trim());
    bodyEl.classList.toggle('empty', !bodyEl.textContent.trim() && !bodyEl.querySelector('li'));
  }
  function show(date) {
    store.day = date; keep();
    const d = current(date);
    $('date').textContent = longDate(date);
    $('day-t').textContent = date === localDay() ? 'Today' : shortDate(date);
    titleEl.textContent = d.title || '';
    toEditor(d.text || '');
    drawGlued();
    placeholder(); state(); drawList();
  }
  function state() {
    const n = Object.keys(store.edits).length, here = store.edits[store.day];
    const s = $('state');
    s.textContent = !navigator.onLine ? 'Offline · kept on this phone' : here ? 'Kept on this phone · not published' : n ? n + ' day' + (n > 1 ? 's' : '') + ' to publish' : published(store.day) ? 'In the diary' : 'New page';
    s.classList.toggle('wait', !!n);
    pub.disabled = !n || !navigator.onLine;
  }
  let saveT;
  function changed() {
    placeholder();
    clearTimeout(saveT);
    saveT = setTimeout(save, 350);
  }
  function save() {
    const date = store.day, was = published(date) || { title: '', text: '', stuck: [] };
    const now = { title: plainTitle(), text: fromEditor(), stuck: (store.edits[date] || was).stuck || [] };
    const same = now.title === (was.title || '') && now.text === (was.text || '') && JSON.stringify(now.stuck) === JSON.stringify(was.stuck || []);
    if (same) delete store.edits[date]; else store.edits[date] = { ...now, at: Date.now() };
    keep(); state(); drawList();
  }

  // ---- formatting ----
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch {}
  const inside = name => { const s = getSelection(); let n = s.anchorNode; while (n && n !== bodyEl) { if (n.nodeName === name) return n; n = n.parentNode; } return null; };
  const marked = () => { const s = getSelection(); let n = s.anchorNode; while (n && n !== bodyEl) { if (n.nodeName === 'MARK' || (n.style && n.style.backgroundColor && !/transparent|rgba\(0, 0, 0, 0\)/.test(n.style.backgroundColor))) return true; n = n.parentNode; } return false; };
  const inBody = () => { const s = getSelection(); return s.rangeCount && bodyEl.contains(s.anchorNode); };
  function run(cmd) {
    if (cmd === 'photo') return $('file').click();
    if (cmd === 'undo' || cmd === 'redo') { document.execCommand(cmd); return changed(); }
    if (!inBody()) { bodyEl.focus(); const r = document.createRange(); r.selectNodeContents(bodyEl); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    if (cmd === 'heading') document.execCommand('formatBlock', false, inside('H3') ? 'p' : 'h3');
    else if (cmd === 'list') document.execCommand('insertUnorderedList');
    else if (cmd === 'mark') { document.execCommand('styleWithCSS', false, true); document.execCommand('hiliteColor', false, marked() ? 'transparent' : '#fdd891'); document.execCommand('styleWithCSS', false, false); }
    else document.execCommand(cmd);
    changed(); pressed();
  }
  function pressed() {
    if (!inBody()) return;
    document.querySelectorAll('.t[data-cmd]').forEach(b => {
      const c = b.dataset.cmd; let on = null;
      try {
        if (['bold', 'italic', 'underline', 'strikeThrough'].includes(c)) on = document.queryCommandState(c);
        if (c === 'mark') on = marked();
        if (c === 'heading') on = !!inside('H3');
        if (c === 'list') on = !!inside('UL');
      } catch {}
      if (on !== null) b.setAttribute('aria-pressed', String(!!on));
    });
  }
  document.querySelectorAll('.t[data-cmd]').forEach(b => {
    b.addEventListener('pointerdown', e => e.preventDefault());   // keep the words selected and the keyboard up
    b.addEventListener('click', () => run(b.dataset.cmd));
  });
  document.addEventListener('selectionchange', pressed);
  bodyEl.addEventListener('input', changed);
  titleEl.addEventListener('input', changed);
  titleEl.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); bodyEl.focus(); } });
  // pasted words come in plain, so the page keeps Mist's handwriting
  [titleEl, bodyEl].forEach(x => x.addEventListener('paste', e => {
    e.preventDefault();
    const t = (e.clipboardData || window.clipboardData).getData('text/plain') || '';
    document.execCommand('insertText', false, x === titleEl ? t.replace(/\s+/g, ' ') : t);
  }));
  bodyEl.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const k = { b: 'bold', i: 'italic', u: 'underline' }[e.key.toLowerCase()];
    if (k) { e.preventDefault(); run(k); }
  });

  // ---- photos: glued where the app decides (Nero: "I am fine with images going where the app decides") ----
  const SPOTS = [{ x: 70, y: 16, r: 4 }, { x: 30, y: 58, r: -3 }, { x: 72, y: 66, r: 3 }, { x: 28, y: 22, r: -4 }, { x: 70, y: 42, r: 2 }, { x: 32, y: 84, r: -2 }];
  const src = s => s.startsWith('d1:') ? '/api/diary/photos/' + s.slice(3) : 'https://mistsdiary.pages.dev/' + s;
  function stuckNow() { const d = current(store.day); return (d.stuck || []).slice(); }
  function setStuck(list) {
    store.edits[store.day] = { title: plainTitle(), text: fromEditor(), stuck: list, at: Date.now() };
    keep(); state(); drawGlued(); drawList();
  }
  function drawGlued(uploading = 0) {
    const box = $('glued'); box.textContent = '';
    const list = stuckNow();
    list.forEach((p, i) => {
      const f = box.appendChild(document.createElement('figure')); f.className = 'pola'; f.style.setProperty('--r', (p.r || 0) + 'deg'); f.style.margin = '0';
      const img = f.appendChild(document.createElement('img')); img.src = src(p.src); img.alt = p.cap || 'A photo'; img.loading = 'lazy';
      const x = f.appendChild(document.createElement('button')); x.type = 'button'; x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', 'Take this photo off the page');
      x.addEventListener('click', () => { const l = stuckNow(); l.splice(i, 1); setStuck(l); toast('Photo taken off (it stays in your collection).'); });
    });
    for (let i = 0; i < uploading; i++) { const f = box.appendChild(document.createElement('figure')); f.className = 'pola up'; f.style.margin = '0'; f.appendChild(document.createElement('img')); }
    $('glue-k').hidden = !(list.length + uploading);
  }
  async function shrink(file) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    let type = 'image/webp', url = c.toDataURL(type, .86);
    if (!url.startsWith('data:image/webp')) { type = 'image/jpeg'; url = c.toDataURL(type, .86); }
    return { data: url.split(',')[1], type, w: c.width, h: c.height };
  }
  $('file').addEventListener('change', async e => {
    const files = [...e.target.files]; e.target.value = '';
    let list = stuckNow();
    const room = 6 - list.length;
    if (room < 1) return toast('Six photos on one page is the most.');
    if (files.length > room) toast('Only ' + room + ' more fit on this page.');
    const todo = files.slice(0, room);
    drawGlued(todo.length);
    for (const file of todo) {
      try {
        const pic = await shrink(file);
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        const r = await api('/api/diary/photos/' + id, { method: 'PUT', body: JSON.stringify(pic) });
        if (!r.ok) throw new Error(r.status === 401 ? 'signed out' : 'not saved');
        const spot = SPOTS[list.length % SPOTS.length];
        list = [...list, { src: 'd1:' + id, x: spot.x, y: spot.y, w: pic.w >= pic.h ? 38 : 30, r: spot.r, cap: '' }];
        setStuck(list);
      } catch (err) { toast(navigator.onLine ? 'A photo did not go up: ' + err.message : 'Photos need a connection.'); }
    }
    drawGlued();
  });

  // ---- publish: fetch the newest diary, put the changed days in, save ----
  pub.addEventListener('click', async () => {
    clearTimeout(saveT); save();
    const dates = Object.keys(store.edits); if (!dates.length) return;
    pub.disabled = true; pub.textContent = 'Publishing…';
    try {
      const r = await api('/api/diary');
      if (r.status === 401) { gate(); throw new Error('signed out'); }
      const j = await r.json();
      const book = j.book || store.book || (await (await fetch('/assets/diary-seed.json')).json());
      book.days = book.days || [];
      dates.forEach(date => {
        const e = store.edits[date], i = book.days.findIndex(d => d.date === date);
        const empty = !e.title && !e.text && !(e.stuck || []).length;
        if (i >= 0) book.days[i] = { ...book.days[i], title: e.title, text: e.text, stuck: e.stuck || [] };
        else if (!empty) book.days.push({ date, title: e.title, text: e.text, ideas: [], pic: '', stuck: e.stuck || [] });
      });
      book.days.sort((a, b) => a.date.localeCompare(b.date));
      const w = await api('/api/diary', { method: 'PUT', body: JSON.stringify({ book }) });
      const wj = await w.json().catch(() => ({}));
      if (!w.ok) throw new Error(wj.error || w.status);
      store.book = book; store.edits = {}; keep();
      toast('In the diary. Readers see it within a minute.');
    } catch (e) { toast('Not published: ' + e.message + '. Your words are safe here.'); }
    pub.textContent = 'Publish'; state(); drawList();
  });

  // ---- all pages ----
  const drawer = $('drawer');
  const openDrawer = on => { drawer.classList.toggle('open', on); drawer.setAttribute('aria-hidden', String(!on)); $('menu').setAttribute('aria-expanded', String(on)); if (on) drawList(); };
  $('menu').addEventListener('click', () => openDrawer(true));
  $('day').addEventListener('click', () => openDrawer(true));
  $('shade').addEventListener('click', () => openDrawer(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') openDrawer(false); });
  $('today').addEventListener('click', () => { openDrawer(false); show(localDay()); bodyEl.focus(); });
  $('pick-day').addEventListener('change', e => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) { openDrawer(false); show(e.target.value); } });
  function drawList() {
    const ul = $('list'); ul.textContent = '';
    const dates = new Set([...((store.book && store.book.days) || []).map(d => d.date), ...Object.keys(store.edits)]);
    [...dates].sort().reverse().forEach(date => {
      const d = current(date);
      const b = document.createElement('button'); b.type = 'button';
      b.append(d.title || '(no title)');
      if (store.edits[date]) { const dot = document.createElement('span'); dot.className = 'dot'; dot.setAttribute('aria-label', 'not published'); b.append(dot); }
      const sm = document.createElement('small'); sm.textContent = shortDate(date); b.append(sm);
      b.setAttribute('aria-current', String(date === store.day));
      b.addEventListener('click', () => { openDrawer(false); show(date); });
      const li = document.createElement('li'); li.append(b); ul.append(li);
    });
  }

  // ---- put it on the home screen ----
  let installEv = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; $('install').hidden = false; });
  $('install').addEventListener('click', async () => { if (!installEv) return; installEv.prompt(); await installEv.userChoice.catch(() => {}); installEv = null; $('install').hidden = true; });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/write-sw.js', { scope: '/write' }).catch(() => {});
  addEventListener('online', state); addEventListener('offline', state);
  addEventListener('pagehide', () => { clearTimeout(saveT); save(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(saveT); save(); } });

  function gate() { $('gate').hidden = false; $('app').hidden = true; $('tools').hidden = true; $('top').hidden = true; }
  function open() { $('gate').hidden = true; $('app').hidden = false; $('tools').hidden = false; $('top').hidden = false; show(store.day || localDay()); }
  document.querySelector('#gate a').href = '/api/auth/login?to=write';

  // start: the newest published diary, or what this phone kept when offline
  (async () => {
    let r = null; try { r = await api('/api/diary'); } catch {}
    if (r && r.status === 401) return gate();
    if (r && r.ok) {
      const j = await r.json();
      store.book = j.book || store.book || await fetch('/assets/diary-seed.json').then(x => x.json()).catch(() => ({ days: [] }));
      // a day published elsewhere since: drop this phone's copy only if it is unchanged from what was published
      Object.keys(store.edits).forEach(date => { const p = published(date), e = store.edits[date]; if (p && p.title === e.title && p.text === e.text && JSON.stringify(p.stuck || []) === JSON.stringify(e.stuck || [])) delete store.edits[date]; });
      keep();
    } else if (!store.book) { store.book = { days: [] }; toast('Offline: starting with an empty page.'); }
    if (!store.day || (!store.edits[store.day] && store.day < localDay() && !published(store.day))) store.day = localDay();
    open();
  })();
})();
