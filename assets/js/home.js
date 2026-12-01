/* The front page, polished 29 Nov 2026 (Nero: the studio page, studio games and games we play matter most; news
   shouldn't be central; nothing should switch the interface on hover). The headings, texts and our five games are
   static HTML in index.html. This file only adds: the opening (T-3 countdown once per visit), the masthead lean,
   the search button, the Ø (opens the atlas), the "Games we play" shelf from /assets/games.json, "What's new" as a
   small dated changelog (WIX.latest, Nero's pick from /admin/site first), continue reading and the sticker count.
   Nothing here previews a world or loops on its own. */
(() => {
  const $ = id => document.getElementById(id);
  const root = document.documentElement, body = document.body;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.dataset.motion === '2';
  const W = window.TZW, open = $('open');

  /* ---------- the opening: T-3, T-2, T-1, zero (once per visit, skippable) ---------- */
  let seen = false; try { seen = sessionStorage.getItem('tz-intro') === '1'; sessionStorage.setItem('tz-intro', '1') } catch (e) {}
  if (!seen && !calm() && !location.hash) {
    const cd = $('countdown'), b = cd && cd.querySelector('b');
    let i = 3, timer;
    const land = () => {
      clearTimeout(timer); removeEventListener('keydown', land); open.removeEventListener('pointerdown', land);
      body.classList.remove('intro'); body.classList.add('landing');
      setTimeout(() => body.classList.remove('landing'), 1700);
    };
    const tick = () => {
      if (!b || i === 0) return land();
      b.textContent = 'T-' + i; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
      i--; timer = setTimeout(tick, 380);
    };
    body.classList.add('intro'); tick();
    addEventListener('keydown', land); open.addEventListener('pointerdown', land);
  }

  /* ---------- the masthead leans a little toward the cursor (one rAF per move, off when calm) ---------- */
  const mark = document.querySelector('.mark');
  if (mark && matchMedia('(pointer:fine)').matches) {
    let raf = 0, px = 0, py = 0;
    open.addEventListener('pointermove', e => {
      if (calm()) return;
      px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5;
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; mark.style.setProperty('--px', px.toFixed(3)); mark.style.setProperty('--py', py.toFixed(3)) });
    });
    open.addEventListener('pointerleave', () => { mark.style.setProperty('--px', 0); mark.style.setProperty('--py', 0) });
  }

  /* ---------- search and the Ø ---------- */
  const os = $('open-search');
  if (os) os.addEventListener('click', () => window.TZTOOLS ? TZTOOLS.palette() : ($('search-btn') && $('search-btn').click()));
  const portal = $('portal');
  if (portal) portal.addEventListener('click', e => { e.stopPropagation(); const c = $('world-chip'); c && c.click() });
  const index = fetch('/assets/search.json').then(r => r.ok ? r.json() : []).catch(() => []).then(rows => {
    const b = document.querySelector('.os-ph b'); if (b && rows && rows.length) b.textContent = rows.length;
    return rows || [];
  });

  /* ---------- 03 games we play: a shelf of spines, the ones we're playing first, then the most written about ---------- */
  const wp = $('wp-grid');
  const NOW = { playing: 1, paused: 1 };
  const games = fetch('/assets/games.json').then(r => r.ok ? r.json() : null).catch(() => null);
  // A picture on every entry (Nero, 30 Nov 2026): never a video thumbnail; a marked slot when there is none yet
  const noVideo = u => u && !/ytimg\.com|youtube\.com|img\.youtube/.test(u) ? u : '';
  const slotBox = (cls, id) => { const s = el('span', cls + ' pic-slot', 'picture soon'); s.dataset.slot = id; s.setAttribute('aria-hidden', 'true'); return s };
  const img = (cls, src, alt, title) => {
    const i = el('img', cls); i.src = src; i.alt = alt || ''; i.loading = 'lazy'; i.decoding = 'async'; if (title) i.title = title;
    i.onerror = () => i.replaceWith(slotBox(cls, 'missing'));
    return i;
  };
  if (wp) games.then(G => {
    wp.removeAttribute('aria-busy');
    if (!G || !G.rooms) { const a = el('a', 'spine'); a.href = '/games'; a.append(el('b', '', 'Open the Games shelf →')); wp.replaceChildren(a); return }
    const all = Object.values(G.rooms).filter(r => r.genre && !r.ours);
    const byCount = (a, b) => b.count - a.count;
    const now = all.filter(r => NOW[r.status] && r.count).sort((a, b) => (a.status === 'playing' ? 0 : 1) - (b.status === 'playing' ? 0 : 1) || byCount(a, b));
    const before = all.filter(r => !NOW[r.status] && r.count).sort(byCount).slice(0, Math.max(4, 10 - now.length));
    const spine = r => {
      const a = el('a', 'spine' + (r.status === 'playing' ? ' now' : '')); a.href = '/games/' + r.key; a.dataset.say = 'world';
      if (r.accent) a.style.setProperty('--acc', r.accent);
      const src = r.art && noVideo(r.art.src);
      a.append(src ? img('sp-pic', src, '', r.name + ' key art' + (r.art.credit ? ' · ' + r.art.credit : '')) : slotBox('sp-pic', 'keyart-' + r.key));
      a.append(el('b', '', r.name), el('span', 'sp-n', r.count + (r.count === 1 ? ' article' : ' articles')));
      if (r.take) a.append(el('small', '', r.take));
      return a;
    };
    const out = [];
    if (now.length) out.push(el('p', 'shelf-h', 'Playing now'), ...now.map(spine));
    if (before.length) out.push(el('p', 'shelf-h', 'Played and written about'), ...before.map(spine));
    out.push(el('p', 'shelf-credit', "Key art belongs to each game's publisher; every game's room credits it and links the source."));
    wp.replaceChildren(...out);
    const link = document.querySelector('#we-play .band-h > a'); if (link && all.length) link.textContent = 'All ' + all.length + ' games →';
  });

  /* ---------- what's new: the newest articles as a small dated changelog ---------- */
  const rows = $('latest-rows');
  const worldOf = p => (W ? W.of(p) : '') || 'tzero';
  const code = k => (W ? W.info(k).code : '') || 'TZ0';
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = d => { const t = d && new Date(d); return t && !isNaN(t) ? t.getDate() + ' ' + MON[t.getMonth()] : '' };
  const say = (a, p) => { try { if (window.WIX && p.categoryIds) a.dataset.say = WIX.lineKey(p) } catch (e) {} };
  // Which picture an article gets: its own cover, else its game's key art (games.json rooms; the mixed shelves "across",
  // "anime" and "journal" don't count, their picture belongs to another article), else its world's game art, else a slot
  const SLOTS = { 'beyond-not-against': 'letter-beyond-not-against', 'sakurai-doesnt-use-ai-and-still-says-dont-ignore-it': 'news-tools-ai', 'steam-is-filling-up-with-clones-nero-isnt-worried': 'news-noise-full', 'starchasers-five-hundred-decisions': 'd500-lead' };
  let G = null;
  function picOf(p) {
    if (p.pinned) return p.img ? { src: p.img } : null;
    const c = window.WIX && p.media ? WIX.cover(p) : null; if (c && noVideo(c.url)) return { src: c.url };
    if (G && G.rooms) {
      const rooms = Object.values(G.rooms).filter(r => r.genre && r.art && noVideo(r.art.src));
      const room = rooms.find(r => (r.posts || []).some(x => x.s === p.slug)) || rooms.find(r => r.ours && r.world === worldOf(p));
      if (room) return { src: room.art.src, title: room.name + (room.art.credit ? ' · ' + room.art.credit : ''), contain: room.art.fit === 'contain' };
    }
    return null;
  }
  const fit = (url, w, h) => url.startsWith('https://static.wixstatic.com/media/') ? url.split('/v1/')[0] + '/v1/fill/w_' + w + ',h_' + h + ',al_c,q_80/pic.jpg' : url;
  function entry(p) {
    const li = el('li', p.pinned ? 'pick' : ''), a = el('a'), k = worldOf(p);
    a.href = p.href || '/post/' + p.slug; if (!p.pinned) { a.dataset.w = k; say(a, p) }
    const d = p.firstPublishedDate || p.d || '', t = el('time', '', p.pinned ? 'pick' : day(d)); if (d) t.dateTime = String(d).slice(0, 10);
    const cat = p.c || (window.WIX && p.categoryIds ? WIX.category(p).label : '');
    const pc = picOf(p), pic = pc ? img('lg-pic', fit(pc.src, 112, 80), '', pc.title) : slotBox('lg-pic', SLOTS[p.slug] || 'cover-' + (p.slug || 'pick'));
    if (pc && pc.contain) pic.style.objectFit = 'contain';
    a.append(t, pic, el('b', '', p.title), el('small', '', p.pinned ? (p.kick || "Nero's pick") : [code(k), cat].filter(Boolean).join(' · ')));
    li.append(a); return li;
  }
  let list = [];
  const draw = () => { if (!rows) return; rows.replaceChildren(...list.slice(0, 6).map(entry)); rows.removeAttribute('aria-busy') };
  // "Nero's pick": set on the site desk (/admin/site, window.TZSITE from scene.js); it goes first in the log
  function pinPick() {
    if (!window.TZSITE) return;
    Promise.resolve(window.TZSITE).then(s => {
      const k = s && s.home && s.home.pick; if (!k || !k.href || list.some(p => p.pinned)) return;
      list.unshift({ pinned: true, href: k.href, img: k.img || '', title: k.cap || k.linkText || 'Read it', kick: k.kick, slug: '' });
      draw();
    }).catch(() => {});
  }
  const fill = posts => games.then(g => { G = g; list = posts.slice(); draw(); pinPick() });
  const fallback = () => index.then(idx => {
    // the nightly build didn't answer: the newest articles from the site's own index
    const l = idx.filter(r => r.w !== 'archive').sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 6)
      .map(r => ({ slug: r.s, title: r.t, c: r.c, d: r.d, world: r.w || undefined }));
    if (!l.length) { if (rows) { const li = el('li'), a = el('a'); a.href = '/posts'; a.append(el('b', '', 'The newest articles are on the journal →')); li.append(a); rows.replaceChildren(li); rows.removeAttribute('aria-busy') } return }
    fill(l);
  });
  if (window.WIX) WIX.latest(6).then(posts => { if (!posts.length) throw new Error('empty'); fill(posts) }).catch(fallback);
  else fallback();

  /* ---------- continue reading, and the sticker count ---------- */
  try {
    const r = JSON.parse(localStorage.getItem('tz-resume') || 'null'), c = $('continue');
    if (r && r.slug && c) {
      c.href = '/post/' + r.slug + '#resume'; c.removeAttribute('data-say'); c.classList.add('resume');
      c.querySelector('.tk').textContent = 'Continue reading';
      c.querySelector('b').textContent = r.title || 'Where you left off';
      c.querySelector('b + span').textContent = Math.round((r.p || 0) * 100) + '% read. Your place is saved in this browser, nowhere else.';
      c.querySelector('.go').textContent = 'Pick up where you stopped →';
      c.style.setProperty('--done', Math.round((r.p || 0) * 100) + '%');
    }
  } catch (e) {}
  const stickers = () => {
    const s = $('stickers-n'); if (!s || !window.TZSAVE) return;
    const n = TZSAVE.count(), all = TZSAVE.STICKERS.length;
    s.textContent = n ? n + ' of ' + all + ' stickers found' : all + ' stickers hidden';
  };
  if (window.TZSAVE) stickers(); else addEventListener('tz:save-ready', stickers, { once: true });
})();
