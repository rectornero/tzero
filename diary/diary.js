// Mist's Diary: the ring notebook. The pages come from /api/book (what Mist publishes from the editor) or, before
// the first save, the seed /book.json. They stack oldest first: cover, the days, then Playing and Making behind
// their bookmarks, then the last page. It opens straight on the newest day.
// Turning back a page goes one day back; the calendar jumps to any written day.
// Text formatting: the same code as tzero.live assets/js/diary-fmt.js (kept equal by tools/tests/diary-fmt.test.mjs)
// DIARY-FMT START
const DiaryFmt = (() => {
  const MARKS = [['**', 'b'], ['++', 'u'], ['~~', 's'], ['==', 'm'], ['_', 'i']];
  const SIGNS = '\\*_~=+#-';
  const word = c => !!c && /[\p{L}\p{N}]/u.test(c);
  function close(s, k, from) {
    for (let j = from; j < s.length; j++) {
      if (s[j] === '\\') { j++; continue; }
      if (s.startsWith(k, j) && !/\s/.test(s[j - 1]) && !(k === '_' && word(s[j + 1]))) return j;
    }
    return -1;
  }
  function inline(s) {
    const out = []; let buf = '';
    const flush = () => { if (buf) out.push({ t: 'text', v: buf }); buf = ''; };
    for (let i = 0; i < s.length;) {
      if (s[i] === '\\' && SIGNS.includes(s[i + 1] || '')) { buf += s[i + 1]; i += 2; continue; }
      const m = MARKS.find(([k]) => s.startsWith(k, i));
      if (m && !/\s/.test(s[i + m[0].length] || ' ') && !(m[0] === '_' && word(s[i - 1]))) {
        const j = close(s, m[0], i + m[0].length);
        if (j > i + m[0].length) { flush(); out.push({ t: m[1], c: inline(s.slice(i + m[0].length, j)) }); i = j + m[0].length; continue; }
      }
      buf += s[i]; i++;
    }
    flush(); return out;
  }
  function blocks(text) {
    return String(text || '').replace(/\r/g, '').split(/\n[ \t]*\n/).map(t => t.replace(/^\s*\n|\s+$/g, '')).filter(t => t.trim()).map(t => {
      const lines = t.split('\n');
      if (lines.every(l => /^\s*- /.test(l))) return { k: 'list', lines: lines.map(l => inline(l.replace(/^\s*- /, '').trim())) };
      if (lines.length === 1 && /^\s*# /.test(t)) return { k: 'h', lines: [inline(t.replace(/^\s*# /, '').trim())] };
      return { k: 'p', lines: lines.map(l => inline(l.trim())) };
    });
  }
  const TAG = { b: 'strong', i: 'em', u: 'u', s: 's', m: 'mark' };
  function nodes(doc, list, into) {
    list.forEach(n => {
      if (n.t === 'text') into.appendChild(doc.createTextNode(n.v));
      else nodes(doc, n.c, into.appendChild(doc.createElement(TAG[n.t])));
    });
    return into;
  }
  // the diary's way: every paragraph is one <p> (readers' marks address them as p0, p1...)
  function paragraph(doc, b) {
    const p = doc.createElement('p');
    if (b.k === 'h') p.className = 'hd';
    if (b.k === 'list') { p.className = 'list'; b.lines.forEach(l => nodes(doc, l, p.appendChild(doc.createElement('span')))); return p; }
    b.lines.forEach((l, i) => { if (i) p.appendChild(doc.createElement('br')); nodes(doc, l, p); });
    return p;
  }
  const plain = list => list.map(n => n.t === 'text' ? n.v : plain(n.c)).join('');
  return { inline, blocks, nodes, paragraph, plain };
})();
// DIARY-FMT END
(async () => {
  const PICS = {
    'zenless-zone-zero': { name: 'Zenless Zone Zero', credit: '© HoYoverse · Steam store key art', href: 'https://store.steampowered.com/app/4162040/', src: '/img/games/zenless-zone-zero' },
    'pokemon-legends-z-a': { name: 'Pokémon Legends: Z-A', credit: '© Pokémon / Nintendo / Creatures / GAME FREAK · official site screenshot', href: 'https://legends.pokemon.com/en-us', src: '/img/games/pokemon-legends-z-a' },
    'pokemon-champions': { name: 'Pokémon Champions', credit: '© Pokémon / Nintendo / Creatures / GAME FREAK · official site key art', href: 'https://champions.pokemon.com/en-us/', src: '/img/games/pokemon-champions' },
    'stella-sora': { name: 'Stella Sora', credit: '© Yostar · Steam store screenshot', href: 'https://store.steampowered.com/app/4813850/', src: '/img/games/stella-sora' },
    'starchasers': { alt: 'A lantern-lit canal market on a musical planet', src: '/img/ours/starchasers' },
    'liminal-outliers': { alt: 'A girl in a red scarf holding a cup, in front of a white block of flats', src: '/img/ours/liminal-outliers' },
    'ai-ice': { alt: 'A girl with blue hair underwater, among glowing fish', src: '/img/ours/ai-ice' },
    'overgame': { alt: 'A hooded figure holding a lantern', src: '/img/ours/overgame' },
    'deadend': { alt: 'A girl with long pale hair at night', src: '/img/ours/deadend' },
  };
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="64" d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.9 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.6 3.4 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';

  // open at once from the copy kept on this device, then check for a newer one (Nero, 20 Dec 2026: the diary lagged
  // and showed an empty page while it loaded); a newer diary replaces the copy and the page opens again once
  const KEEP = 'md-book';
  // the reader's pencils and the marks load alongside the pages, not after them
  let meP = fetch('/api/me').catch(() => null), marksP = fetch('/api/marks').catch(() => null);
  let book = null, kept = null;
  try { kept = localStorage.getItem(KEEP); const k = kept && JSON.parse(kept); if (k && Array.isArray(k.days)) book = k; } catch {}
  const newer = (async () => {
    for (const u of ['/api/book', '/book.json']) {
      try { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) { const t = await r.text(), b = JSON.parse(t); if (b && Array.isArray(b.days)) return t; } } catch {}
    }
    return null;
  })();
  if (!book) { const t = await newer; if (!t) return; book = JSON.parse(t); try { localStorage.setItem(KEEP, t); } catch {} }
  else newer.then(t => {
    if (!t || t === kept) return;
    try { localStorage.setItem(KEEP, t); } catch {}
    if (!sessionStorage.getItem('md-reopened')) { sessionStorage.setItem('md-reopened', '1'); location.reload(); }
  });

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const paras = (page, text) => DiaryFmt.blocks(text).forEach(b => page.appendChild(DiaryFmt.paragraph(document, b)));
  const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const longDate = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const ideas = (page, list) => {
    list = (list || []).filter(Boolean); if (!list.length) return;
    page.appendChild(el('p', 'ideas-k', 'My guesses'));
    const ul = page.appendChild(el('ul', 'my-guesses'));
    list.forEach(t => { const li = ul.appendChild(el('li')); li.appendChild(el('span', '', t)); });
  };
  const photo = (page, key) => {
    const p = PICS[key]; if (!p || !p.name) return;
    const box = page.appendChild(el('div', 'pbox'));
    const b = box.appendChild(el('button', 'photo')); b.type = 'button';
    Object.assign(b.dataset, { big: p.src + '.webp', name: p.name, credit: p.credit, href: p.href || '' });
    const i = b.appendChild(el('img')); i.src = p.src + '-small.webp'; i.alt = ''; i.width = 150; i.height = 84;
    b.appendChild(el('span', 'sr', 'Open the picture: ' + p.name));
    // the publisher's credit and the official source, printed small under the photo (LIC-041)
    const c = box.appendChild(el('a', 'pcredit', p.credit)); c.href = p.href; c.target = '_blank'; c.rel = 'noopener';
  };
  // things Mist glued on the page (Nero, 16-17 Dec 2026; 20 Dec: photos are stickers too, cut to a shape: rounded,
  // circle, heart or star; no polaroid frame, no caption), glued flat (no shadow, no glue drips: she is exact). Placed
  // by dragging in the writing app: x = % of the page width, ly = ruled lines down from the top of the page (older ones
  // have y = % of the page height). A sticker stuck before the words around it were written ("wrap") has the words
  // flow round it, through invisible floats beside it, the same way the writing app lays them out.
  const SHAPES = ['rect', 'circle', 'heart', 'star'];
  const wrapFloats = page => {
    page.querySelectorAll(':scope > .wrapf').forEach(n => n.remove());
    const boxes = [...page.querySelectorAll(':scope > .polaroid.wrap')];
    if (!boxes.length) return;
    const before = page.firstElementChild, pr = page.getBoundingClientRect(), k = pr.width / (page.offsetWidth || 1) || 1;
    const cs = getComputedStyle(page), cl = parseFloat(cs.paddingLeft), cr = page.clientWidth - parseFloat(cs.paddingRight);
    const probe = page.insertBefore(el('div', 'wrapf'), before); probe.style.cssText = 'float:left;width:0;height:0';
    const y0 = (probe.getBoundingClientRect().top - pr.top) / k; probe.remove();
    const rects = boxes.map(b => { const r = b.getBoundingClientRect(); return { left: (r.left - pr.left) / k, right: (r.right - pr.left) / k, top: (r.top - pr.top) / k, bottom: (r.bottom - pr.top) / k }; });
    ['left', 'right'].forEach(side => {
      let cursor = y0;
      rects.filter(r => (side === 'right') === ((r.left + r.right) / 2 > (cl + cr) / 2)).sort((a, b) => a.top - b.top).forEach(r => {
        const gap = Math.max(0, r.top - 6 - cursor), h = r.bottom + 6 - Math.max(r.top - 6, cursor);
        if (h <= 0) return;
        const w = side === 'right' ? cr - r.left + 8 : r.right - cl + 8;
        const sp = page.insertBefore(el('div', 'wrapf'), before); sp.style.cssText = `float:${side};clear:${side};width:0;height:${gap}px`;
        const fl = page.insertBefore(el('div', 'wrapf'), before); fl.setAttribute('aria-hidden', 'true'); fl.style.cssText = `float:${side};clear:${side};width:${Math.max(0, w)}px;height:${h}px`;
        cursor = Math.max(cursor, r.top - 6) + h;
      });
    });
  };
  const wrapPages = new Set();
  addEventListener('resize', () => wrapPages.forEach(wrapFloats));
  const polaroids = (page, list) => {
    let low = 0, wraps = false;
    (list || []).forEach(p => {
      const sticker = p.src.startsWith('img/stickers/'), shape = SHAPES.includes(p.shape) ? p.shape : 'rect';
      const b = page.appendChild(el('button', (sticker ? 'polaroid sticker' : 'polaroid snap shape-' + shape) + (p.wrap ? ' wrap' : ''))); b.type = 'button';
      b.style.left = p.x + '%'; b.style.top = p.ly != null ? `calc(var(--lh) * ${p.ly})` : p.y + '%'; b.style.width = p.w + '%'; b.style.setProperty('--r', (p.r || 0) + 'deg');
      if (p.ly != null) low = Math.max(low, p.ly + (sticker ? 3 : 6));
      const img = sticker ? b.appendChild(el('img')) : b.appendChild(el('span', 'shot')).appendChild(el('img'));
      img.src = p.src.startsWith('d1:') ? '/api/photo/' + p.src.slice(3) : '/' + p.src; img.alt = p.cap || (sticker ? 'A sticker' : 'A photo');
      if (p.wrap) { wraps = true; img.addEventListener('load', () => wrapFloats(page)); } else img.loading = 'lazy';
      if (sticker) b.tabIndex = -1;
    });
    if (low) page.style.minHeight = `calc(var(--lh) * ${Math.ceil(low) + 2})`;
    if (wraps) { wrapPages.add(page); requestAnimationFrame(() => wrapFloats(page)); }
    // Licensing LIC-067 (18 Dec 2026): Mist's stickers are GPT Images, so a page with one says so once, at its foot
    if ((list || []).some(p => p.src.startsWith('img/stickers/'))) page.appendChild(el('p', 'ai-note', 'Stickers made with AI'));
  };
  // Mist's drawings: strokes drawn with her pens in the writing app, redrawn to the page's size
  const INKS = { ink: '#3f3d66', coral: '#f0706a', yellow: '#e9b63c', graphite: '#6d6a8f' };
  const drawings = (page, list) => {
    if (!list || !list.length) return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'drawn'); svg.setAttribute('aria-hidden', 'true');
    page.appendChild(svg);
    let low = 0; list.forEach(d => d.p.split(' ').forEach(t => { low = Math.max(low, +t.split(',')[1]); }));
    const lh = () => parseFloat(getComputedStyle(page).getPropertyValue('--lh')) || 30;
    const paint = () => {
      const W = page.clientWidth, L = lh(); svg.setAttribute('viewBox', `0 0 ${W} ${page.clientHeight}`); svg.textContent = '';
      list.forEach(d => {
        const pts = d.p.split(' ').map(t => t.split(',').map(Number)).map(([x, y]) => [x / 100 * W, y * L]);
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', pts.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(''));
        path.setAttribute('stroke', INKS[d.c] || INKS.ink); path.setAttribute('stroke-width', d.w);
        if (d.c === 'yellow') path.setAttribute('stroke-opacity', '.75');
        svg.appendChild(path);
      });
    };
    if (low) page.style.minHeight = `max(${page.style.minHeight || '0px'}, calc(var(--lh) * ${Math.ceil(low) + 3}))`;
    requestAnimationFrame(paint); new ResizeObserver(paint).observe(page);
  };
  const section = (sec, label) => { const s = el('section', 'page'); s.dataset.sec = sec; s.setAttribute('aria-label', label); return s; };

  const holder = document.getElementById('pages'), back = holder.querySelector('.page.back');
  { const ins = section('inside', 'Inside the cover'); ins.classList.add('inside');
    ins.appendChild(el('ul', 'signed')); holder.insertBefore(ins, holder.querySelector('.page.cover').nextSibling); }
  // only pages with something on them (Nero, 20 Dec 2026: "all unused pages" go)
  const days = [...book.days].filter(d => d.date && (d.title || d.text || d.pic || (d.stuck || []).length || (d.draw || []).length)).sort((a, b) => a.date.localeCompare(b.date));
  const today = localDay();
  days.forEach((d, i) => {
    const s = section('days', longDate(d.date)); s.dataset.day = d.date;
    const date = s.appendChild(el('p', 'date', longDate(d.date)));
    photo(s, d.pic);
    s.appendChild(el('h2', '', d.title || ''));
    paras(s, d.text); drawings(s, d.draw); polaroids(s, d.stuck);
    holder.insertBefore(s, back);
  });
  // "Making" (games as Mist's own) stays out unless the editor turns it on: Mist is not part of Artache (Nero, 17 Dec 2026)
  [['playing', 'Playing', book.playingIntro, book.playing, false], ['making', 'Making', book.makingIntro, book.makingShown ? book.making : null, true]]
    .filter(([sec, , intro, list]) => (sec !== 'making' || list) && ((list && list.length) || (intro && (intro.title || intro.text)))).forEach(([sec, label, intro, list, shy]) => {
    const dv = section(sec, label); dv.classList.add('divider');
    dv.appendChild(el('p', 'sec-k', label));
    dv.appendChild(el('h2', '', (intro && intro.title) || label));
    paras(dv, intro && intro.text);
    holder.insertBefore(dv, back);
    (list || []).forEach(g => {
      const s = section(sec, g.name || g.title || label);
      s.appendChild(el('p', 'date', g.name || ''));
      if (!shy) photo(s, g.pic);
      s.appendChild(el('h2', '', g.title || ''));
      paras(s, g.text); drawings(s, g.draw); polaroids(s, g.stuck);
      const p = PICS[g.pic];
      if (shy && p) {
        const f = s.appendChild(el('div', 'flap'));
        const i = f.appendChild(el('img')); i.src = p.src + '.webp'; i.alt = p.alt || ''; i.loading = 'lazy';
        const c = f.appendChild(el('button', 'flap-cover', 'Lift the flap?')); c.type = 'button'; c.setAttribute('aria-expanded', 'false');
      }
      holder.insertBefore(s, back);
    });
  });
  if (book.backTitle) document.getElementById('back-t').textContent = book.backTitle;
  if (book.backText) document.getElementById('back-p').textContent = book.backText;
  if (!book.backTitle && !book.backText) back.remove();   // an empty last page is an unused page

  // ---- the notebook ----
  const bookEl = document.getElementById('book');
  const pages = [...holder.querySelectorAll(':scope > .page')];
  // turn buttons drawn in pencil at the foot of every page (Nero, 20 Dec 2026: "add cute buttons that look like drawings on
  // every page", instead of swiping, which on Android is the system's back gesture)
  const ARROW = d => `<svg viewBox="0 0 64 28" aria-hidden="true"><path d="${d ? 'M6 15c10-2 26-3 46-1M41 6c5 3 9 6 12 8-4 2-8 5-12 9' : 'M58 13c-10 2-26 3-46 1M23 22c-5-3-9-6-12-8 4-2 8-5 12-9'}"/></svg>`;
  pages.forEach((p, k) => {
    if (k > 0) { const b = p.appendChild(el('button', 'turn turn-back')); b.type = 'button'; b.innerHTML = ARROW(false); b.append(el('span', '', p.dataset.day && k > 0 && pages[k - 1].dataset.day ? 'the day before' : 'back')); b.setAttribute('aria-label', 'Turn back a page'); }
    if (k < pages.length - 1) { const b = p.appendChild(el('button', 'turn turn-on')); b.type = 'button'; b.innerHTML = ARROW(true); b.prepend(el('span', '', p.classList.contains('cover') ? 'open' : pages[k + 1].dataset.day && p.dataset.day ? 'the next day' : 'next')); b.setAttribute('aria-label', 'Turn the page'); }
  });
  const prev = document.getElementById('prev'), next = document.getElementById('next');
  const pno = document.getElementById('pno'), lampsBox = document.getElementById('lamps');
  // no page-turn animation for anyone (Nero, 20 Dec 2026: "remove animations, if that is the problem")
  const still = true; bookEl.classList.add('still');
  const dayPages = pages.filter(p => p.dataset.day);
  const lastIdx = dayPages.length ? pages.indexOf(dayPages[dayPages.length - 1]) : 1;
  let cur = 0;
  let show;

  const SEEN = 'mist-diary-seen';
  let seen = []; try { seen = JSON.parse(localStorage.getItem(SEEN) || '[]'); } catch {}
  const lamps = dayPages.slice(-14).map(() => lampsBox.appendChild(document.createElement('i')));
  const lampDays = dayPages.slice(-14);

  show = function (i, fromUser = true) {
    cur = Math.max(0, Math.min(pages.length - 1, i));
    pages.forEach((p, k) => {
      p.classList.toggle('gone', k < cur);
      p.classList.toggle('under', k > cur);
      p.classList.toggle('deep', k > cur + 1);
      p.style.zIndex = pages.length - k;
      const here = k === cur;
      p.inert = !here; p.setAttribute('aria-hidden', String(!here));
    });
    const p = pages[cur];
    prev.disabled = cur === 0; next.disabled = cur === pages.length - 1;
    prev.setAttribute('aria-label', p.dataset.day && dayPages.indexOf(p) > 0 ? 'Turn back a page (a day earlier)' : 'Turn back a page');
    pno.textContent = p.getAttribute('aria-label');
    if (p.dataset.day && !seen.includes(p.dataset.day)) { seen.push(p.dataset.day); try { localStorage.setItem(SEEN, JSON.stringify(seen.slice(-400))); } catch {} }
    lamps.forEach((l, k) => { l.classList.toggle('lit', seen.includes(lampDays[k].dataset.day)); l.classList.toggle('here', lampDays[k] === p); });
    if (fromUser) {
      const h = p.dataset.day || (p.classList.contains('divider') ? p.dataset.sec : '');
      history.replaceState(null, '', h ? '#' + h : location.pathname);
    }
  }
  // land straight on the page, no opening animation (Nero, 17 Dec 2026: "it lags a bit! Maybe we skip the initial
  // animation?" from Discord's in-app browser); turning pages by hand still animates
  function leafTo(target) {
    bookEl.classList.add('landing'); show(target, false);
    requestAnimationFrame(() => requestAnimationFrame(() => bookEl.classList.remove('landing')));
  }
  const fromHash = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h) return lastIdx;
    const i = pages.findIndex(p => p.dataset.day === h || (p.classList.contains('divider') && p.dataset.sec === h));
    return i >= 0 ? i : lastIdx;
  };
  leafTo(fromHash());

  prev.addEventListener('click', () => show(cur - 1));
  next.addEventListener('click', () => show(cur + 1));
  document.addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || e.target.closest('input,textarea')) return;
    if (e.key === 'ArrowLeft') { show(cur - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { show(cur + 1); e.preventDefault(); }
  });
  // no swipe to turn on phones (Nero, 20 Dec 2026: on Android a side swipe is the system's back gesture): the page corners turn

  const peek = document.getElementById('peek');
  document.querySelectorAll('.photo').forEach(b => b.addEventListener('click', () => {
    b.classList.add('peeled'); peek.addEventListener('close', () => b.classList.remove('peeled'), { once: true });
    const img = document.getElementById('peek-img');
    img.src = b.dataset.big; img.alt = b.dataset.name;
    document.getElementById('peek-name').textContent = b.dataset.name;
    const pc = document.getElementById('peek-credit'); pc.textContent = b.dataset.credit; pc.href = b.dataset.href;
    peek.showModal();
  }));
  [peek].forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
  document.querySelectorAll('.flap-cover').forEach(c => c.addEventListener('click', () => {
    c.closest('.flap').classList.add('open'); c.setAttribute('aria-expanded', 'true');
  }));

  // ---- ink on the shared diary (Nero, 16 Dec 2026). Two pencils rest under the page, graphite and coral.
  // Touch a spot: the pencil comes close. Touch it again: a heart. Touch a phrase: the pencil comes to it; again: it
  // underlines it. Ink stays, and every mark carries the reader's name (written on the inside cover once).
  // three tools, each with its own mark (Nero, 17 Dec 2026): the ink pen writes (ink is the limit), the coral pencil
  // draws hearts, the yellow pencil draws stars and highlights; a tapped phrase gets the tool's line
  const PENS = { ink: '#3f3d66', coral: '#f0706a', yellow: '#f2c14e', graphite: '#6d6a8f' };
  let inkLeft = 2000, INK = 2000;   // the pen's ink for today (the server keeps the real count)
  let left = 20, CAP = 20;           // scribbles left today: the pencils wear down as they are used (Nero, 17 Dec 2026)
  let pen = 'coral', me = null, armed = null, inkOn = false;
  const keyOf = p => p.dataset.day || p.getAttribute('aria-label');
  const pencils = bookEl.appendChild(el('div', 'pencils'));
  const pencilSvg = c => c === 'ink'
    ? `<svg viewBox="0 0 120 20" aria-hidden="true"><rect x="24" y="4" width="70" height="12" rx="6" fill="#5b5a86"/><rect x="40" y="7" width="38" height="6" rx="3" fill="#ecebf6" opacity=".9"/><rect x="40" y="7" width="${(38 * Math.max(0, inkLeft) / INK).toFixed(1)}" height="6" rx="3" fill="${PENS.ink}"/><rect x="24" y="4" width="70" height="3.5" rx="1.8" fill="#fff" opacity=".22"/><rect x="88" y="3" width="26" height="14" rx="7" fill="#4c4b6d"/><rect x="92" y="1.5" width="20" height="3" rx="1.5" fill="#d9d6e8"/><rect x="20" y="4.5" width="6" height="11" rx="2" fill="#d9d6e8"/><path d="M20 5.5 C12 7.5 6 9 2 10 C6 11 12 12.5 20 14.5 Z" fill="#cfcbe0"/><path d="M2 10 C5 9.4 8 9.2 10 9.2 L10 10.8 C8 10.8 5 10.6 2 10 Z" fill="${PENS.ink}"/></svg>`
    : `<svg viewBox="0 0 120 20" aria-hidden="true"><rect x="22" y="3" width="80" height="14" rx="5" fill="${c === 'coral' ? '#f7a29d' : '#fdd891'}"/><rect x="22" y="3" width="80" height="4" rx="2" fill="#fff" opacity=".35"/><rect class="tape" x="44" y="2.5" width="30" height="15" rx="2" fill="#f4ecd9"/><rect x="96" y="3" width="16" height="14" rx="6" fill="${c === 'coral' ? '#f0706a' : '#f3b4ae'}"/><rect x="90" y="3" width="8" height="14" fill="#c8c6da"/>${pencilTip(c)}</svg>`;
  // the pencil's tip is how many marks are left today (Nero, 17 Dec 2026): long and sharp in the morning, a stub at the end
  function pencilTip(c) { const k = Math.max(0, Math.min(1, left / CAP)), t = 22 - (3 + 17 * k), lead = Math.max(1.5, (22 - t) * .3);
    return `<path d="M22 3 C${(t + 10).toFixed(1)} 6 ${(t + 4).toFixed(1)} 9 ${t.toFixed(1)} 10 C${(t + 4).toFixed(1)} 11 ${(t + 10).toFixed(1)} 14 22 17 Z" fill="#f6e3c7"/>` + (k > 0 ? `<path d="M${t.toFixed(1)} 10 L${(t + lead).toFixed(1)} 8.6 L${(t + lead).toFixed(1)} 11.4 Z" fill="${PENS[c]}"/>` : ''); }
  const penEls = {};
  ['ink', 'coral', 'yellow'].forEach(c => {
    const b = pencils.appendChild(el('button', 'pen pen-' + c)); b.type = 'button'; b.innerHTML = pencilSvg(c);
    b.appendChild(el('span', 'what', c === 'coral' ? '♥' : c === 'yellow' ? '★' : 'Aa')).setAttribute('aria-hidden', 'true');
    b.setAttribute('aria-label', c === 'coral' ? 'Coral pencil: hearts' : c === 'yellow' ? 'Yellow pencil: stars and highlighting' : 'Ink pen: writing'); b.setAttribute('aria-pressed', String(c === pen));
    b.addEventListener('click', e => { e.stopPropagation(); pen = c; bookEl.dataset.pen = c; if (!told.has(c)) { told.add(c); const r = b.getBoundingClientRect(); think(THOUGHTS[c], [r.left + 20, r.top]); } Object.entries(penEls).forEach(([k, x]) => x.setAttribute('aria-pressed', String(k === c))); disarm(); });
    penEls[c] = b;
  });
  // Mist's note under the tools (Nero, 17 Dec 2026: "a note under that explains the tools in an immersive way, like how
  // Mist uses each"): a paper slip in her hand; the line of the tool in hand stands out
  const note = bookEl.appendChild(el('div', 'pen-note'));
  [['ink', 'The ink pen is for words. It runs dry, so I choose them.'],
   ['coral', 'The coral pencil leaves a heart wherever something made me smile.'],
   ['yellow', 'The yellow one gives stars, and lights up a line I want to find again.'],
   ['', 'I touch the page and pick one. On a sentence, each marks the line.']].forEach(([c, t]) => { const l = note.appendChild(el('p', c ? 'for-' + c : '', t)); });
  // when the pencils are worn down for the day, Mist's note says so (Nero thought the ink had run out)
  note.appendChild(el('p', 'tired', 'My pencils are worn down for today. They grow back tomorrow.'));
  const dryLine = note.appendChild(el('p', 'tired dry-line', 'The pen is dry for today. It fills up again tomorrow.'));
  // the pen's little window shows how much ink is left
  const refreshPen = (left = inkLeft) => { const keep = inkLeft; inkLeft = left; penEls.ink.querySelector('svg').outerHTML = pencilSvg('ink'); if (pen === 'ink' && hand.classList.contains('on')) hand.innerHTML = pencilSvg('ink'); inkLeft = keep; };
  bookEl.dataset.pen = pen;
  // Mist's thoughts (Nero, 17 Dec 2026: "very little tooltips ... thoughts from Mist even if she's not there"): a small
  // handwritten bubble near where you touched, gone after a moment. Only when something needs saying.
  let lastXY = null, thinkT;
  bookEl.addEventListener('pointerdown', e => { lastXY = [e.clientX, e.clientY]; }, true);
  const bubble = bookEl.appendChild(el('p', 'thought')); bubble.setAttribute('role', 'status'); bubble.setAttribute('aria-live', 'polite');
  function think(text, at) {
    const br = bookEl.getBoundingClientRect(), [x, y] = at || lastXY || [br.left + br.width / 2, br.top + br.height / 2];
    bubble.textContent = text; bubble.classList.remove('on'); void bubble.offsetWidth;
    const w = Math.min(260, br.width - 20);
    bubble.style.left = Math.max(10, Math.min(br.width - w - 10, x - br.left - w / 2)) + 'px'; bubble.style.top = Math.max(4, y - br.top - 70) + 'px'; bubble.style.maxWidth = w + 'px';
    bubble.classList.add('on'); clearTimeout(thinkT); thinkT = setTimeout(() => bubble.classList.remove('on'), 2800);
  }
  const THOUGHTS = { ink: 'Tap where your words should go.', coral: 'A heart for whatever made you smile.', yellow: 'A star, or tap a line to make it shine.' };
  const told = new Set();

  // a faint mark of the tool in hand follows the pointer over the page (computers only; on a phone the lifted pencil shows it)
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    const ghost = bookEl.appendChild(el('span', 'ghost')); ghost.setAttribute('aria-hidden', 'true');
    bookEl.addEventListener('pointermove', e => {
      const pg = e.target.closest && e.target.closest('.page');
      const on = inkOn && pg && pg === pages[cur] && !pg.classList.contains('cover') && !e.target.closest('button,a,input,.polaroid,.pen-note,.pencils');
      ghost.classList.toggle('on', !!on); if (!on) return;
      const br = bookEl.getBoundingClientRect(); ghost.textContent = pen === 'coral' ? '♥' : pen === 'yellow' ? '★' : 'Aa';
      ghost.style.left = (e.clientX - br.left + 18) + 'px'; ghost.style.top = (e.clientY - br.top + 22) + 'px';
    });
    bookEl.addEventListener('pointerleave', () => ghost.classList.remove('on'));
  }
  const dry = () => { think('The pen ran dry. It fills up again tomorrow.'); note.classList.add('is-tired'); note.querySelector('.tired:not(.dry-line)').style.display = 'none'; dryLine.style.display = 'block'; const b = penEls.ink; b.classList.remove('dry'); void b.offsetWidth; b.classList.add('dry'); };
  const wear = () => ['coral', 'yellow'].forEach(c => { const b = penEls[c]; if (b) b.querySelector('svg').outerHTML = pencilSvg(c); if (pen === c && hand.classList.contains('on')) hand.innerHTML = pencilSvg(c); });
  const tired = () => { think('My pencils need a rest. Tomorrow they\'ll be sharp again.'); note.classList.add('is-tired'); dryLine.style.display = 'none'; Object.values(penEls).forEach(b => { b.classList.remove('dry'); void b.offsetWidth; b.classList.add('dry'); }); };
  const hand = bookEl.appendChild(el('div', 'hand')); hand.setAttribute('aria-hidden', 'true');
  const handAt = (x, y) => { const br = bookEl.getBoundingClientRect(); hand.innerHTML = pencilSvg(pen); hand.style.transform = `translate(${x - br.left}px, ${y - br.top}px) rotate(-40deg)`; hand.classList.add('on'); penEls[pen].classList.add('lifted'); };
  function disarm() { armed = null; hand.classList.remove('on'); Object.values(penEls).forEach(x => x.classList.remove('lifted')); }

  // the words a phrase can be: paragraphs and guesses, addressed as p<i> / g<i> on their page
  const units = page => [...page.querySelectorAll(':scope > p:not(.date):not(.ideas-k):not(.sec-k)')].map((e, i) => ['p' + i, e])
    .concat([...page.querySelectorAll('.my-guesses li > span')].map((e, i) => ['g' + i, e]));
  const texts = elm => { const w = document.createTreeWalker(elm, NodeFilter.SHOW_TEXT); const out = []; let n, at = 0; while ((n = w.nextNode())) { if (n.parentElement.closest('svg')) continue; out.push([n, at]); at += n.length; } return out; };
  function rangeOf(elm, s, e) {
    const ts = texts(elm), r = document.createRange(); let sOk = false;
    for (const [n, at] of ts) {
      if (!sOk && s <= at + n.length) { r.setStart(n, Math.max(0, s - at)); sOk = true; }
      if (sOk && e <= at + n.length) { r.setEnd(n, Math.max(0, e - at)); return r; }
    }
    return null;
  }
  function sentenceAt(elm, x, y) {
    let node, off;
    if (document.caretPositionFromPoint) { const c = document.caretPositionFromPoint(x, y); if (c) { node = c.offsetNode; off = c.offset; } }
    else if (document.caretRangeFromPoint) { const c = document.caretRangeFromPoint(x, y); if (c) { node = c.startContainer; off = c.startOffset; } }
    const ts = texts(elm), full = ts.map(t => t[0].data).join('');
    let pos = 0; const hit = ts.find(t => t[0] === node); if (hit) pos = hit[1] + off;
    let s = 0; const re = /[.!?…]+["”’)]*\s+/g; let m;
    while ((m = re.exec(full))) { if (m.index + m[0].length <= pos) s = m.index + m[0].length; else break; }
    re.lastIndex = s; const n2 = re.exec(full); let e = n2 ? n2.index + n2[0].trimEnd().length : full.length;
    while (e > s && /\s/.test(full[e - 1])) e--;
    return e > s ? { s, e } : null;
  }

  // drawing
  const layerOf = page => page.querySelector('.ink') || page.appendChild(el('div', 'ink'));
  const squiggle = () => { const s = el('span', 'who-wait'); s.setAttribute('aria-label', 'a name, soon'); s.innerHTML = '<svg viewBox="0 0 60 12" aria-hidden="true"><path d="M2 7 C6 2 9 11 13 6 S20 2 24 7 S31 11 35 6 S42 2 46 7 S53 10 58 5"/></svg>'; return s; };
  const label = m => { const n = m.name ? el('span', 'who', m.name) : squiggle(); return n; };
  function drawHeart(page, m, animate) {
    const w = el('div', 'mark mark-' + (m.type === 'star' ? 'star' : 'heart') + ' pen-' + m.pen); w.style.left = m.x + '%'; w.style.top = m.y + '%';
    w.style.setProperty('--r', ((Scribble.hash(m.id || 'x') % 17) - 8) + 'deg');
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 40 40'); s.setAttribute('class', 'line');
    w.appendChild(s); w.appendChild(label(m));
    if (animate) w.classList.add('drawing');
    layerOf(page).appendChild(w);
  }
  function drawUnderline(page, m, animate) {
    const u = units(page).find(([k]) => k === m.ref.el); if (!u) return;
    const r = rangeOf(u[1], m.ref.s, m.ref.e); if (!r) return;
    const pr = page.getBoundingClientRect(), rects = [...r.getClientRects()].filter(x => x.width > 4);
    const g = el('div', (m.type === 'shade' ? 'uline shade' : 'uline') + ' pen-' + m.pen); g.dataset.id = m.id || ''; g._m = m;
    rects.forEach((x, i) => {
      const seg = el('div', 'useg'); seg.style.left = (x.left - pr.left) + 'px'; seg.style.top = (x.bottom - pr.top - 3) + 'px'; seg.style.width = x.width + 'px';
      if (m.type === 'shade') { seg.style.top = (x.top - pr.top + x.height * .22) + 'px'; seg.style.height = (x.height * .62) + 'px'; g.appendChild(seg); if (i === rects.length - 1) { const n = label(m); n.style.left = (x.right - pr.left + 4) + 'px'; n.style.top = (x.bottom - pr.top - 12) + 'px'; g.appendChild(n); } return; }
      const w = Math.round(x.width), rnd = Scribble.rng(Scribble.hash((m.id || '') + i));
      let d = `M0 ${4 + rnd() * 2}`; for (let k = 1; k <= 4; k++) d += ` S${(w * k / 4 - w / 8).toFixed(1)} ${(3 + rnd() * 4).toFixed(1)} ${(w * k / 4).toFixed(1)} ${(3.5 + rnd() * 3).toFixed(1)}`;
      seg.innerHTML = `<svg viewBox="0 0 ${w} 10" preserveAspectRatio="none" aria-hidden="true"><path pathLength="100" d="${d}"/></svg>`;
      g.appendChild(seg);
      if (i === rects.length - 1) { const n = label(m); n.style.left = (x.right - pr.left + 4) + 'px'; n.style.top = (x.bottom - pr.top - 12) + 'px'; g.appendChild(n); }
    });
    if (animate) g.classList.add('drawing');
    layerOf(page).appendChild(g);
  }
  function drawWords(page, m, animate) {
    const w = el('div', 'mark mark-words pen-' + m.pen); w.style.left = m.x + '%'; w.style.top = m.y + '%';
    w.style.setProperty('--r', ((Scribble.hash(m.id || 'x') % 7) - 3) + 'deg');
    if (m.text) w.appendChild(el('span', 'words', m.text));
    else { const q = squiggle(); q.style.width = Math.min(260, 14 + m.len * 7) + 'px'; q.setAttribute('aria-label', 'words, soon'); w.appendChild(q); }
    w.appendChild(label(m)); if (animate) w.classList.add('drawing');
    layerOf(page).appendChild(w);
  }
  const drawMark = (page, m, animate) => m.type === 'words' ? drawWords(page, m, animate) : m.type === 'underline' || m.type === 'shade' ? drawUnderline(page, m, animate) : drawHeart(page, m, animate);
  let allMarks = [];
  addEventListener('resize', () => { document.querySelectorAll('.uline').forEach(u => u.remove()); allMarks.filter(m => m.type === 'underline' || m.type === 'shade').forEach(m => { const p = pages.find(x => keyOf(x) === m.page); if (p) drawUnderline(p, m); }); });

  // the inside cover: Mist's name, then everyone who signed, then one empty line with the pencil on it
  const inside = pages.find(p => p.dataset.sec === 'inside');
  function drawInside(names) {
    if (!inside) return;
    const list = inside.querySelector('.signed'); list.textContent = '';
    list.appendChild(el('li', 'mist', 'Mist'));
    names.forEach(n => { const li = list.appendChild(el('li', 'theirs', n)); if (fresh && n === me.name) li.classList.add('just'); });
    const blank = list.appendChild(el('li', 'blank'));
    if (me && !me.named) {
      const f = blank.appendChild(el('form', 'sign')); const inp = f.appendChild(el('input'));
      inp.maxLength = 20; inp.setAttribute('aria-label', 'Your name'); inp.autocomplete = 'nickname';
      const lay = blank.appendChild(el('span', 'lying')); lay.innerHTML = pencilSvg(pen); lay.setAttribute('aria-hidden', 'true');
      f.addEventListener('submit', async ev => { ev.preventDefault(); await signName(inp.value); });
    } else if (me && me.named) blank.remove();
  }
  async function signName(v) {
    const r = await fetch('/api/me', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: v }) }).catch(() => null);
    if (!r || !r.ok) return false;
    me = { ...me, ...(await r.json()), named: true };
    drawInside(names()); return true;
  }
  const names = () => { const s = new Set(); allMarks.forEach(m => { if (m.name) s.add(m.name); }); if (me && me.name) s.add(me.name); return [...s].slice(0, 40); };

  async function inkUp() {
    const r = await (meP || fetch('/api/me').catch(() => null)); meP = null;
    if (!r || !r.ok) { pencils.hidden = true; drawInside([]); return; }
    me = await r.json();
    if (typeof me.inkLeft === 'number') { inkLeft = me.inkLeft; INK = me.ink || INK; refreshPen(); }
    if (typeof me.left === 'number') { left = me.left; CAP = me.cap || CAP; wear(); if (left < 1 && me.named) note.classList.add('is-tired'); }
    if (me.view) { pencils.hidden = true; inkOn = false; }   // Mist's own look: no pencils
    else inkOn = true;
    const mr = await (marksP || fetch('/api/marks').catch(() => null)); marksP = null;
    allMarks = mr && mr.ok ? (await mr.json()).marks : [];
    allMarks.forEach(m => { const p = pages.find(x => keyOf(x) === m.page); if (p) drawMark(p, m); });
    drawInside(names());
  }

  // asking for a name without words: a gift tag hangs on what you were about to give, "from" printed on it, a blank line, the pencil on it.
  // Write your name: the tag goes to the inside cover (the diary turns there by itself and back), and from then on your marks carry it.
  let fresh = null, tagNow = null;
  function nameOnTag(page, m) {
    if (tagNow) tagNow.lift();   // only one tag at a time: a new try drops it again where you are
    return new Promise(res => {
      const br = bookEl.getBoundingClientRect(), pr = page.getBoundingClientRect(), hr = hand.getBoundingClientRect();
      const cx = m.type === 'heart' ? pr.left + m.x / 100 * pr.width : hr.left, cy = m.type === 'heart' ? pr.top + m.y / 100 * pr.height : hr.top;
      const tag = bookEl.appendChild(el('div', 'gift'));
      const left = cx + 230 > innerWidth - 8;
      tag.classList.toggle('left', left);
      // keep the tag where it can be reached (Nero, 17 Dec 2026: on PC it fell out of reach): inside the window
      const vx = Math.max(8, Math.min(innerWidth - 232, cx + (left ? -224 : 4))), vy = Math.max(8, Math.min(innerHeight - 90, cy + 14));
      tag.style.left = (vx - br.left) + 'px'; tag.style.top = (vy - br.top) + 'px';
      tag.innerHTML = '<svg class="string" viewBox="0 0 40 30" aria-hidden="true"><path d="M4 2 C10 18 24 8 36 26"/></svg>';
      const f = tag.appendChild(el('form', 'tag-card'));
      f.appendChild(el('span', 'from', 'from'));
      const inp = f.appendChild(el('input')); inp.maxLength = 20; inp.autocomplete = 'nickname'; inp.setAttribute('aria-label', 'From (your name)');
      requestAnimationFrame(() => { inp.focus({ preventScroll: true }); setTimeout(() => { const r = inp.getBoundingClientRect(); handAt(r.left + 6, r.bottom - 4); }, still ? 0 : 900); });
      let fin = false;
      const me2 = { lift: () => { if (fin) return; fin = true; tagNow = null; tag.classList.add('lift'); setTimeout(() => tag.remove(), still ? 0 : 400); res(false); } };
      tagNow = me2;
      const done = async () => {
        if (fin) return;
        const v = inp.value.trim(); if (!v) return;
        fin = true; tagNow = null; fresh = v;
        if (!(await signName(v))) { tag.remove(); return res(false); }
        inp.replaceWith(el('span', 'wrote', me.name)); tag.classList.add('fly');
        setTimeout(() => tag.remove(), still ? 0 : 700);
        res(true);
      };
      f.addEventListener('submit', ev => { ev.preventDefault(); done(); });
      inp.addEventListener('keydown', ev => { if (ev.key === 'Escape') me2.lift(); });
    });
  }
  // after the first signature: the diary turns to the inside cover by itself, the pencil writes your name there,
  // then it turns back and lets you go (nothing answers touches meanwhile)
  function visitInside() {
    const li = inside && inside.querySelector('.signed .just');
    if (!li) return;
    if (still) { li.classList.remove('just'); return; }
    const back = cur, to = pages.indexOf(inside);
    bookEl.inert = true; bookEl.classList.add('held');
    const free = () => { bookEl.inert = false; bookEl.classList.remove('held'); };
    setTimeout(() => {
      _show(to, false);
      setTimeout(() => {
        const dur = 500 + li.textContent.length * 160;
        li.style.setProperty('--dur', dur + 'ms'); li.classList.add('write');
        const t0 = performance.now();
        const step = now => {
          const k = Math.min(1, (now - t0) / dur), r = li.getBoundingClientRect(), w = Math.min(r.width, li.textContent.length * 13 + 8);
          handAt(r.left + 4 + (w - 8) * k, r.bottom - 8 - Math.sin(k * 40) * 3);
          if (k < 1) return requestAnimationFrame(step);
          setTimeout(() => { disarm(); li.classList.remove('just', 'write'); _show(back, false); setTimeout(free, 900); }, 600);
        };
        requestAnimationFrame(step);
      }, 900);
    }, 1200);
  }
  // the mark appears at once and is saved behind it (Nero, 17 Dec 2026: "Making hearts lags"); if the diary refuses
  // it (no more marks today, no ink, no connection) it fades away again
  async function ink(page, m, animate = true) {
    let first = false;
    if (!me.named) { if (!(await nameOnTag(page, m))) return disarm(); first = true; }
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const mark = { ...m, id, page: keyOf(page), name: me.name, mine: true, ...(m.type === 'words' ? { len: m.text.length } : {}) };
    const layer = layerOf(page), had = new Set(layer.children);
    drawMark(page, mark, animate); allMarks.push(mark);
    const drawn = [...layer.children].filter(x => !had.has(x));
    const cost = m.pen === 'ink' ? (m.type === 'words' ? m.text.length : 4) : 0;
    left = Math.max(0, left - 1); inkLeft -= cost; wear(); if (cost) refreshPen();
    if (first) visitInside();
    setTimeout(disarm, 500);
    const undo = () => { drawn.forEach(x => { x.classList.add('fading'); setTimeout(() => x.remove(), 600); }); allMarks = allMarks.filter(x => x !== mark); left += 1; inkLeft += cost; wear(); if (cost) refreshPen(); };
    const r = await fetch('/api/marks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...m, id, page: mark.page }) }).catch(() => null);
    if (r && r.status === 429) {
      undo(); const j = await r.json().catch(() => ({})); if (typeof j.inkLeft === 'number') { inkLeft = j.inkLeft; refreshPen(); }
      if (j.error === 'tired') { left = 0; wear(); tired(); } else dry(); return;
    }
    if (!r || !r.ok) return undo();
    const saved = await r.json();
    if (typeof saved.inkLeft === 'number') { inkLeft = saved.inkLeft; refreshPen(); }
    if (typeof saved.left === 'number') { left = saved.left; wear(); }
  }

  holder.addEventListener('click', e => {
    const page = e.target.closest('.page');
    if (!inkOn || !page || page !== pages[cur] || page.classList.contains('cover') || page === inside || holder.dataset.dragged) return;
    if (zoomed || e.target.closest('button,a,input,form,dialog,.flap,.photo,.polaroid')) return;
    const pr = page.getBoundingClientRect();
    if (held) { held = false; return; }
    // a tap opens the wheel (Nero, 17 Dec 2026: "you click on the diary, you have the wheel. Heart, star, or text"):
    // pick one and its pencil or pen does it. On a sentence: the heart underlines it, the star lights it up, the pen
    // underlines it in ink. Elsewhere: a heart, a star, or words where you tapped.
    const unit = units(page).find(([, u]) => u.contains(e.target));
    const sen = unit && sentenceAt(unit[1], e.clientX, e.clientY);
    openWheel(e.clientX, e.clientY, choice => {
      pen = choice; bookEl.dataset.pen = choice; Object.entries(penEls).forEach(([k, x]) => x.setAttribute('aria-pressed', String(k === choice)));
      if (me && me.named && left < 1) return tired();
      if (choice === 'ink' && inkLeft < 4) return dry();
      if (sen) {
        const rr = rangeOf(unit[1], sen.s, sen.e), rc = rr && [...rr.getClientRects()].pop();
        handAt(rc ? rc.right : e.clientX, rc ? rc.bottom : e.clientY);
        return ink(page, { type: choice === 'yellow' ? 'shade' : 'underline', ref: { el: unit[0], ...sen }, pen: choice, x: 0, y: 0 });
      }
      const x = ((e.clientX - pr.left) / pr.width) * 100, y = ((e.clientY - pr.top) / pr.height) * 100;
      handAt(e.clientX, e.clientY);
      if (choice === 'ink') return writeAt(page, e.clientX, e.clientY);
      ink(page, { type: choice === 'yellow' ? 'star' : 'heart', x: +x.toFixed(1), y: +y.toFixed(1), pen: choice });
    });
  });
  // the wheel: three round tokens around the tap, each in its tool's colour; the one in hand last time sits on top
  const wheel = bookEl.appendChild(el('div', 'wheel')); wheel.hidden = true;
  let wheelGo = null;
  [['coral', '♥', 'Heart'], ['yellow', '★', 'Star'], ['ink', 'Aa', 'Words']].forEach(([c, sym, name]) => {
    const b = wheel.appendChild(el('button', 'w-' + c, sym)); b.type = 'button'; b.setAttribute('aria-label', name); b.dataset.c = c;
    b.addEventListener('click', ev => { ev.stopPropagation(); const go = wheelGo; closeWheel(); if (go) go(c); });
  });
  function openWheel(cx, cy, go) {
    const br = bookEl.getBoundingClientRect(); wheelGo = go;
    wheel.style.left = Math.max(60, Math.min(br.width - 60, cx - br.left)) + 'px'; wheel.style.top = Math.max(60, cy - br.top) + 'px';
    wheel.hidden = false; wheel.classList.remove('on'); void wheel.offsetWidth; wheel.classList.add('on');
    wheel.querySelector('.w-' + pen).focus({ preventScroll: true });
  }
  function closeWheel() { wheel.hidden = true; wheel.classList.remove('on'); wheelGo = null; }
  document.addEventListener('pointerdown', e => { if (!wheel.hidden && !wheel.contains(e.target)) { closeWheel(); held = true; setTimeout(() => { held = false; }, 400); } }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !wheel.hidden) closeWheel(); });
  // the pen writes: tap the page where the words go (each letter uses ink)
  let held = false;
  async function writeAt(page, cx, cy) {
    if (inkLeft < 1) return dry();
    const pr = page.getBoundingClientRect(), x = +(((cx - pr.left) / pr.width) * 100).toFixed(1), y = +(((cy - pr.top) / pr.height) * 100).toFixed(1);
    handAt(cx, cy);
    if (!me.named) { if (!(await nameOnTag(page, { type: 'words', x, y }))) return disarm(); }
    const box = layerOf(page).appendChild(el('form', 'mark mark-words writing pen-ink')); box.style.left = x + '%'; box.style.top = y + '%';
    const inp = box.appendChild(el('input')); inp.maxLength = Math.min(120, inkLeft); inp.setAttribute('aria-label', 'Write with the pen'); inp.autocomplete = 'off';
    inp.focus({ preventScroll: true });
    const follow = () => { const r = inp.getBoundingClientRect(), w = Math.min(r.width - 8, inp.value.length * 9.5); handAt(r.left + 6 + w, r.bottom - 6); refreshPen(inkLeft - inp.value.length); };
    inp.addEventListener('input', follow); follow();
    let fin = false;
    const done = async keep => {
      if (fin) return; fin = true;
      const v = inp.value.trim(); box.remove(); refreshPen();
      if (!keep || !v) return disarm();
      await ink(page, { type: 'words', text: v, x, y, pen: 'ink' });
    };
    box.addEventListener('submit', ev => { ev.preventDefault(); done(true); });
    inp.addEventListener('keydown', ev => { if (ev.key === 'Escape') done(false); });
    inp.addEventListener('blur', () => setTimeout(() => done(true), 120));
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') disarm(); });
  const _show = show; show = (i, u) => { disarm(); if (tagNow) tagNow.lift(); _show(i, u); };
  inkUp();

  // a closer look: touch a polaroid and the view leans in on it; drag to look around; touch again (or Escape) to lean back
  let zoomed = null, zx = 0, zy = 0, zk = 1, drag = null, moved = false;
  const zset = () => { bookEl.style.transform = zoomed ? `translate(${zx}px, ${zy}px) scale(${zk})` : ''; };
  function zoomIn(b) {
    const br = bookEl.getBoundingClientRect(), r = b.getBoundingClientRect();
    zk = Math.min(3.4, Math.max(1.8, Math.min(innerWidth, innerHeight) * 0.82 / Math.max(r.width, r.height)));
    const cx = r.left + r.width / 2 - br.left, cy = r.top + r.height / 2 - br.top;
    zx = innerWidth / 2 - br.left - zk * cx; zy = innerHeight / 2 - br.top - zk * cy;
    zoomed = b; disarm(); document.body.classList.add('closer'); zset();
  }
  function zoomOut() { if (!zoomed) return; const b = zoomed; zoomed = null; document.body.classList.remove('closer'); zset(); b.focus({ preventScroll: true }); }
  holder.addEventListener('click', e => {
    const b = e.target.closest('.polaroid:not(.sticker)');
    if (moved) { moved = false; return; }
    if (zoomed) { e.stopPropagation(); zoomOut(); return; }
    if (b) { e.stopPropagation(); zoomIn(b); }
  }, true);
  addEventListener('pointerdown', e => { if (zoomed) { drag = [e.clientX, e.clientY, zx, zy]; moved = false; } });
  addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; if (Math.hypot(dx, dy) > 6) { moved = true; document.body.classList.add('panning'); } zx = drag[2] + dx; zy = drag[3] + dy; zset(); });
  addEventListener('pointerup', () => { drag = null; document.body.classList.remove('panning'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') zoomOut(); });
  addEventListener('resize', zoomOut);

  holder.addEventListener('click', e => { const t = e.target.closest('.turn'); if (!t) return; e.stopPropagation(); const on = t.classList.contains('turn-on'); show(cur + (on ? 1 : -1)); const f = pages[cur].querySelector(on ? '.turn-on' : '.turn-back') || pages[cur].querySelector('.turn'); if (f) f.focus({ preventScroll: true }); }, true);
  // page corners: touch the bottom corners to turn (the arrows stay for keyboards and screen readers only)
  const cNext = bookEl.appendChild(el('button', 'corner corner-next')); cNext.type = 'button'; cNext.setAttribute('aria-hidden', 'true'); cNext.tabIndex = -1;
  const cPrev = bookEl.appendChild(el('button', 'corner corner-prev')); cPrev.type = 'button'; cPrev.setAttribute('aria-hidden', 'true'); cPrev.tabIndex = -1;
  cNext.addEventListener('click', () => show(cur + 1)); cPrev.addEventListener('click', () => show(cur - 1));
  // mouse drag to turn, like a swipe
  let mx = null;
  holder.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !zoomed) mx = e.clientX; });
  holder.addEventListener('pointerup', e => { if (mx === null) return; const dx = e.clientX - mx; mx = null; if (Math.abs(dx) > 90) { e.preventDefault(); show(cur + (dx < 0 ? 1 : -1)); holder.dataset.dragged = '1'; setTimeout(() => delete holder.dataset.dragged, 0); } });
  window.diary = { pages, show: i => show(i), get cur() { return cur; } };
  document.dispatchEvent(new CustomEvent('diary:ready'));
})();
