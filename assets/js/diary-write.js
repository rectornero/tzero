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
  const current = date => store.edits[date] || published(date) || { title: '', text: '', stuck: [], draw: [] };
  const sameExtras = (a, b) => JSON.stringify(a.stuck || []) === JSON.stringify(b.stuck || []) && JSON.stringify(a.draw || []) === JSON.stringify(b.draw || []);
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
    drawGlued(); paintDrawn();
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
    const date = store.day, was = published(date) || { title: '', text: '', stuck: [], draw: [] }, cur = store.edits[date] || was;
    const now = { title: plainTitle(), text: fromEditor(), stuck: cur.stuck || [], draw: cur.draw || [] };
    const same = now.title === (was.title || '') && now.text === (was.text || '') && sameExtras(now, was);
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
    if (cmd === 'draw') return drawMode(true);
    if (cmd === 'sticker') return openSheet(true);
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

  // ---- things glued on the page: photos and stickers, dragged anywhere (Nero, 17 Dec 2026: "I want to be able to
  // move them around"), glued flat and straight ("she would glue it in a very tidy manner"). Position: x = % of the
  // page width, ly = ruled lines down from the page top, so they stay by the same words in the diary.
  const pageEl = document.querySelector('.page'), thingsEl = $('things');
  const LH = () => parseFloat(getComputedStyle(pageEl).getPropertyValue('--lh')) || 30;
  const src = s => s.startsWith('d1:') ? '/api/diary/photos/' + s.slice(3) : 'https://mistsdiary.pages.dev/' + s;
  function extras() { const d = current(store.day); return { stuck: (d.stuck || []).map(x => ({ ...x })), draw: (d.draw || []).slice() }; }
  function setExtras(patch) {
    const d = current(store.day);
    store.edits[store.day] = { title: plainTitle(), text: fromEditor(), stuck: d.stuck || [], draw: d.draw || [], ...patch, at: Date.now() };
    clearTimeout(saveT); save();
  }
  const setStuck = list => { setExtras({ stuck: list }); drawGlued(); };
  // where a new thing goes: the middle of what is on screen, on the page
  function spotNow() {
    const r = pageEl.getBoundingClientRect(), mid = Math.min(Math.max(innerHeight / 2 - r.top, 0), r.height - 40);
    return { x: 62, ly: +(mid / LH()).toFixed(2) };
  }
  let selected = -1;
  function drawGlued(uploading = 0) {
    thingsEl.textContent = '';
    const list = extras().stuck;
    let low = 0;
    list.forEach((p, i) => {
      const sticker = p.src.startsWith('img/stickers/');
      const f = thingsEl.appendChild(document.createElement('div'));
      f.className = 'thing ' + (sticker ? 'sticker' : 'photo') + (i === selected ? ' sel' : '');
      const top = p.ly != null ? p.ly : (p.y || 0) / 100 * pageEl.clientHeight / LH();
      low = Math.max(low, top + (sticker ? 3 : 8));
      f.style.left = p.x + '%'; f.style.top = `calc(var(--lh) * ${top})`; f.style.width = p.w + '%';
      const img = f.appendChild(document.createElement('img')); img.src = src(p.src); img.alt = p.cap || (sticker ? 'A sticker' : 'A photo'); img.draggable = false;
      const x = f.appendChild(document.createElement('button')); x.type = 'button'; x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', 'Take it off the page');
      x.addEventListener('pointerdown', e => e.stopPropagation());
      x.addEventListener('click', e => { e.stopPropagation(); const l = extras().stuck; l.splice(i, 1); selected = -1; setStuck(l); });
      const sz = f.appendChild(document.createElement('button')); sz.type = 'button'; sz.className = 'sz'; sz.textContent = '⤡'; sz.setAttribute('aria-label', 'Drag to make it bigger or smaller');
      // resize: drag the corner
      sz.addEventListener('pointerdown', e => {
        e.stopPropagation(); e.preventDefault(); sz.setPointerCapture(e.pointerId);
        const W = pageEl.clientWidth, x0 = e.clientX, w0 = p.w;
        const mv = ev => { p.w = Math.max(sticker ? 8 : 18, Math.min(60, w0 + (ev.clientX - x0) / W * 200)); f.style.width = p.w + '%'; };
        const up = () => { sz.removeEventListener('pointermove', mv); const l = extras().stuck; l[i] = { ...l[i], w: +p.w.toFixed(1) }; setStuck(l); };
        sz.addEventListener('pointermove', mv); sz.addEventListener('pointerup', up, { once: true });
      });
      // move: drag the thing itself; a tap without moving selects it (shows × and the size corner)
      f.addEventListener('pointerdown', e => {
        if (document.body.classList.contains('drawing')) return;
        e.preventDefault(); f.setPointerCapture(e.pointerId);
        const pr = pageEl.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, px = p.x, py = top; let moved = false;
        const mv = ev => {
          const dx = ev.clientX - x0, dy = ev.clientY - y0;
          if (!moved && Math.hypot(dx, dy) < 6) return;
          moved = true; f.classList.add('dragging');
          p.x = Math.max(0, Math.min(100, px + dx / pr.width * 100)); p.ly = Math.max(0, py + dy / LH());
          f.style.left = p.x + '%'; f.style.top = `calc(var(--lh) * ${p.ly})`;
        };
        const up = () => {
          f.removeEventListener('pointermove', mv); f.classList.remove('dragging');
          if (!moved) { selected = selected === i ? -1 : i; return drawGlued(); }
          const l = extras().stuck; l[i] = { ...l[i], x: +p.x.toFixed(1), ly: +p.ly.toFixed(2), y: 0, r: 0 }; selected = i; setStuck(l);
        };
        f.addEventListener('pointermove', mv); f.addEventListener('pointerup', up, { once: true }); f.addEventListener('pointercancel', up, { once: true });
      });
    });
    for (let i = 0; i < uploading; i++) { const f = thingsEl.appendChild(document.createElement('div')); f.className = 'thing photo up'; const s0 = spotNow(); f.style.left = s0.x + '%'; f.style.top = `calc(var(--lh) * ${s0.ly})`; f.style.width = '34%'; f.appendChild(document.createElement('img')); }
    pageEl.style.minHeight = low ? `max(calc(100dvh - 200px), calc(var(--lh) * ${Math.ceil(low) + 3}))` : '';
  }
  document.addEventListener('pointerdown', e => { if (selected >= 0 && !e.target.closest('.thing')) { selected = -1; drawGlued(); } });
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
    let list = extras().stuck;
    const room = 24 - list.length;
    if (room < 1) return toast('This page is full.');
    const todo = files.slice(0, room);
    drawGlued(todo.length);
    for (const file of todo) {
      try {
        const pic = await shrink(file);
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        const r = await api('/api/diary/photos/' + id, { method: 'PUT', body: JSON.stringify(pic) });
        if (!r.ok) throw new Error(r.status === 401 ? 'signed out' : 'not saved');
        const s0 = spotNow();
        list = [...extras().stuck, { src: 'd1:' + id, x: s0.x, y: 0, ly: s0.ly + list.length * .6, w: pic.w >= pic.h ? 40 : 32, r: 0, cap: '' }];
        selected = list.length - 1; setStuck(list);
      } catch (err) { toast(navigator.onLine ? 'A photo did not go up: ' + err.message : 'Photos need a connection.'); }
    }
    drawGlued();
  });

  // ---- stickers (Nero, 17 Dec 2026): Mist's own set, listed in mistsdiary.pages.dev/img/stickers/stickers.json ----
  let stickers = [];
  fetch('https://mistsdiary.pages.dev/img/stickers/stickers.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).then(l => {
    stickers = (Array.isArray(l) ? l : []).filter(x => /^[a-z0-9-]{1,60}\.(webp|png)$/.test(x.file || ''));
    $('stk-btn').hidden = !stickers.length;
    const box = $('picks'); box.textContent = '';
    stickers.forEach(x => {
      const b = box.appendChild(document.createElement('button')); b.type = 'button'; b.setAttribute('aria-label', x.name || 'A sticker');
      const i = b.appendChild(document.createElement('img')); i.src = 'https://mistsdiary.pages.dev/img/stickers/' + x.file; i.alt = '';
      b.addEventListener('click', () => {
        const s0 = spotNow(), list = [...extras().stuck, { src: 'img/stickers/' + x.file, x: s0.x, y: 0, ly: s0.ly, w: 16, r: 0, cap: x.name || '' }];
        selected = list.length - 1; setStuck(list); openSheet(false);
      });
    });
  }).catch(() => {});
  const sheet = $('stickers');
  const openSheet = on => { sheet.classList.toggle('open', on); sheet.setAttribute('aria-hidden', String(!on)); };
  sheet.addEventListener('click', e => { if (e.target.closest('[data-close]')) openSheet(false); });

  // ---- drawing (Nero, 17 Dec 2026: "I need to be able to draw"): the page takes the pen; strokes are kept as
  // points (x in % of the width, ly in ruled lines), the same way the diary draws them ----
  const svg = $('drawn'), INKS = { ink: '#3f3d66', coral: '#f0706a', yellow: '#e9b63c', graphite: '#6d6a8f' }, WIDTH = { ink: 2.4, coral: 3, yellow: 9, graphite: 2 };
  let drawPen = 'ink', live = null;
  const pathOf = (pts, W, L) => pts.map((q, i) => (i ? 'L' : 'M') + (q[0] / 100 * W).toFixed(1) + ' ' + (q[1] * L).toFixed(1)).join('');
  function paintDrawn() {
    const W = pageEl.clientWidth, L = LH(); svg.setAttribute('viewBox', `0 0 ${W} ${pageEl.clientHeight}`); svg.textContent = '';
    extras().draw.forEach(d => {
      const p = svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path'));
      p.setAttribute('d', pathOf(d.p.split(' ').map(t => t.split(',').map(Number)), W, L)); p.setAttribute('stroke', INKS[d.c] || INKS.ink); p.setAttribute('stroke-width', d.w);
      if (d.c === 'yellow') p.setAttribute('stroke-opacity', '.75');
    });
  }
  new ResizeObserver(() => { paintDrawn(); }).observe(pageEl);
  function drawMode(on) {
    document.body.classList.toggle('drawing', on);
    [titleEl, bodyEl].forEach(x => x.contentEditable = String(!on));
    if (on) { selected = -1; drawGlued(); getSelection().removeAllRanges(); document.activeElement && document.activeElement.blur(); }
  }
  svg.addEventListener('pointerdown', e => {
    if (!document.body.classList.contains('drawing')) return;
    e.preventDefault(); svg.setPointerCapture(e.pointerId);
    const r = pageEl.getBoundingClientRect(), W = r.width, L = LH();
    const at = ev => [+((ev.clientX - r.left) / W * 100).toFixed(2), +((ev.clientY - r.top) / L).toFixed(2)];
    live = { pts: [at(e)], el: svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path')) };
    live.el.setAttribute('stroke', INKS[drawPen]); live.el.setAttribute('stroke-width', WIDTH[drawPen]); if (drawPen === 'yellow') live.el.setAttribute('stroke-opacity', '.75');
    const mv = ev => { (ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev]).forEach(c => { const q = at(c), l = live.pts[live.pts.length - 1]; if (Math.hypot((q[0] - l[0]) * W / 100, (q[1] - l[1]) * L) > 1.5) live.pts.push(q); }); live.el.setAttribute('d', pathOf(live.pts, W, L)); };
    const up = () => {
      svg.removeEventListener('pointermove', mv);
      if (live.pts.length === 1) live.pts.push([live.pts[0][0] + .2, live.pts[0][1] + .01]);   // a dot
      const pts = live.pts.slice(0, 600).map(q => [Math.max(0, Math.min(100, q[0])), Math.max(0, q[1])]);
      live = null;
      setExtras({ draw: [...extras().draw, { c: drawPen, w: WIDTH[drawPen], p: pts.map(q => q[0].toFixed(2).replace(/\.?0+$/, '') + ',' + q[1].toFixed(2).replace(/\.?0+$/, '')).join(' ') }] });
      paintDrawn();
    };
    svg.addEventListener('pointermove', mv); svg.addEventListener('pointerup', up, { once: true }); svg.addEventListener('pointercancel', up, { once: true });
  });
  document.querySelectorAll('[data-pen]').forEach(b => b.addEventListener('click', () => { drawPen = b.dataset.pen; document.querySelectorAll('[data-pen]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }));
  $('unstroke').addEventListener('click', () => { const d = extras().draw; d.pop(); setExtras({ draw: d }); paintDrawn(); });
  $('draw-done').addEventListener('click', () => drawMode(false));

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
        const empty = !e.title && !e.text && !(e.stuck || []).length && !(e.draw || []).length;
        if (i >= 0) book.days[i] = { ...book.days[i], title: e.title, text: e.text, stuck: e.stuck || [], draw: e.draw || [] };
        else if (!empty) book.days.push({ date, title: e.title, text: e.text, ideas: [], pic: '', stuck: e.stuck || [], draw: e.draw || [] });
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
      Object.keys(store.edits).forEach(date => { const p = published(date), e = store.edits[date]; if (p && p.title === e.title && p.text === e.text && sameExtras(p, e)) delete store.edits[date]; });
      keep();
    } else if (!store.book) { store.book = { days: [] }; toast('Offline: starting with an empty page.'); }
    if (!store.day || (!store.edits[store.day] && store.day < localDay() && !published(store.day))) store.day = localDay();
    open();
  })();
})();
