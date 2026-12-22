/* The front page, polished 29 Nov 2026 (Nero: the studio page, studio games and games we play matter most; news
   shouldn't be central; nothing should switch the interface on hover). The headings, texts and our five games are
   static HTML in index.html. This file only adds: the masthead lean,
   the search button, the Ø (opens the atlas), the "Games we play" shelf from /assets/games.json, the moving
   "Latest" stripe (WIX.latest, Nero's pick from /admin/site first; on phones a still list of the three newest),
   continue reading, the sticker count, and Caveat (Ache's handwriting) once Ache first says something.
   Nothing here previews a world; the only loop is the stripe's CSS animation. */
(() => {
  const $ = id => document.getElementById(id);
  const root = document.documentElement, body = document.body;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.dataset.motion === '2';
  const W = window.TZW, open = $('open');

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
  // the article count is written into the page; search.json (57 KB) loads only when someone searches, or below when
  // the Latest stripe has nothing else to show (7 Dec 2026, page weight)
  let idx = null;
  const index = () => idx || (idx = fetch('/assets/search.json').then(r => r.ok ? r.json() : []).catch(() => []).then(rows => {
    if (rows && rows.length) document.querySelectorAll('.os-ph b, #n-articles').forEach(b => { b.textContent = rows.length });
    return rows || [];
  }));

  /* ---------- Caveat, Ache's handwriting, loads the first time it is needed (his bubble, his chat, a sticker card) ---------- */
  const handwriting = () => {
    if (document.querySelector('link[href*="family=Caveat"]')) return;
    const l = el('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap'; document.head.append(l);
  };
  // (not for the little "z" over Ache's bed: it shows on every visit and a fallback cursive does for one letter)
  const wantsHand = () => document.querySelector('.say.on, .chat:not([hidden]), .stk-pop, .memory');
  if (wantsHand()) handwriting();
  else { const mo = new MutationObserver(() => { if (wantsHand()) { mo.disconnect(); handwriting() } }); mo.observe(body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] }) }

  /* ---------- 03 games we play: a shelf of spines, the ones we're playing first, then the most written about ---------- */
  const wp = $('wp-grid');
  const NOW = { playing: 1, paused: 1 };
  const games = fetch('/assets/games.json').then(r => r.ok ? r.json() : null).catch(() => null);
  const compass = fetch('/assets/compass.json').then(r => r.ok ? r.json() : null).catch(() => null);
  // A picture on every entry (Nero, 30 Nov 2026): never a video thumbnail; a marked slot when there is none yet
  const noVideo = u => u && !/ytimg\.com|youtube\.com|img\.youtube/.test(u) ? u : '';
  const slotBox = (cls, id) => { const s = el('span', cls + ' pic-slot', 'picture soon'); s.dataset.slot = id; s.setAttribute('aria-hidden', 'true'); return s };
  // the smaller twins made for the homepage (assets/img/t/<width>/, same path as the original): 240 px for thumbnails,
  // 480 px for cards. Every key art and article cover has one; a missing twin falls back to the original.
  const twin = (src, w) => /^\/assets\/img\/(games\/press|posts)\//.test(src || '') ? src.replace(/^\/assets\/img\//, '/assets/img/t/' + w + '/').replace(/\.(jpe?g|png)$/i, '.webp') : '';
  const img = (cls, src, alt, title, sizes) => {
    const i = el('img', cls), small = sizes && twin(src, 480); i.alt = alt || ''; i.loading = 'lazy'; i.decoding = 'async'; if (title) i.title = title;
    if (small) { i.srcset = small + ' 480w, ' + src + ' 800w'; i.sizes = sizes }
    i.src = small || src;
    i.onerror = () => { if (i.srcset) { i.removeAttribute('srcset'); i.src = src; return } i.replaceWith(slotBox(cls, 'missing')) };
    return i;
  };
  // Picture cards (Nero, 2 Dec 2026; bigger for readability, round 3): what's playing now as wide posters, the
  // eight most written about as tiles, a "new" mark on a game
  // whose newest article is under three weeks old. Games we play now show even before their first article.
  const fresh = r => { const d = r.posts && r.posts[0] && r.posts[0].d; return d && (Date.now() - new Date(d)) < 21 * 864e5 };
  // the genre frame and tab (Nero, round 4): colour, emblem and short name from games.json genres
  // Short codes on the tabs (Nero, round 5: TRPG, VN, SIM, LCG, ARPG, ADV, RHY...), the full words in title and for screen readers
  let GEN = {}, CODES = {};
  const tab = (r) => {
    const g = GEN[r.genre]; if (!g || !g.color) return null;
    const code = r.tag || g.tag || g.name, full = CODES[code] || g.name;
    const t = el('span', 'gtab'); t.title = full; const i = el('img'); i.src = '/assets/img/t/56/genres/' + g.key + '.webp'; i.alt = ''; i.width = i.height = 22; i.loading = 'lazy'; i.decoding = 'async';
    i.onerror = () => { if (/\/t\/56\//.test(i.src)) { i.src = '/assets/img/genres/' + g.key + '.webp'; return } i.remove() };
    const c = el('span', '', code); c.setAttribute('aria-hidden', 'true'); const sr = el('span', 'sr', full);
    t.append(i, c, sr); return t;
  };
  // The Compass on every shelf card (7 Dec 2026, review fix 5): one small chip with the Fun number (and "one source" when
  // only one source rates it) or, without a Fun number, the Freedom word. Always words, never a colour alone. It is its
  // own link, next to the card (a link can't sit inside a link), to the room's Compass panel (#meter).
  let CP = {};
  const TINT = { hi: 'a lot of room', good: 'good room', mid: 'some room', lo: 'little room' };
  const tint = v => v >= 80 ? 'hi' : v >= 60 ? 'good' : v >= 40 ? 'mid' : 'lo';
  function chip(r) {
    // Travel, not a dashboard (Nero, 12 Dec 2026): the shelf card's chip is a small postage stamp with the price, the
    // hard number he loves; Fun and Freedom live in each game's room
    const cg = CP[r.key]; if (!cg || !cg.price) return null;
    const unit = cg.price.unit || '';
    // free play in days, on average, in place of the price on free-to-play games (Nero, 22 Dec 2026; same as /games)
    if (cg.price.days && !r.ours && !r.solo && !cg.solo) {
      const per = /^per /.test(unit) ? unit : 'per ' + (unit || 'wanted unit'), p = cg.price;
      const say = 'On average, ' + per + ': about ' + p.days + ' days of free play' + (p.daysPass ? ', about ' + p.daysPass + ' days with the monthly pass' : '');
      const a = el('a', 'cmp-chip cmp-stamp'); a.href = '/games/' + r.key + '#meter'; a.title = say + ' (our estimate from the free income)';
      a.append(el('span', 'sr', 'Free play in ' + r.name + ': '), el('b', '', '~' + p.days + ' days'), document.createTextNode(unit ? ' ' + unit : ''));
      return a;
    }
    const fg = cg.price.fig || cg.price.big;
    const a = el('a', 'cmp-chip cmp-stamp'); a.href = '/games/' + r.key + '#meter'; a.title = 'Price: ' + cg.price.big + (cg.price.small ? ' · ' + cg.price.small : '');
    a.append(el('span', 'sr', 'Price of ' + r.name + ': '), el('b', '', fg), document.createTextNode(unit ? ' ' + unit : ''));
    return a;
  }
  // a card and its Compass chip, side by side in one box
  const withChip = (card, r) => { const c = chip(r); if (!c) return card; const box = el('div', 'cmp-box'); box.append(card, c); return box };
  const card = (r, big) => {
    const a = el('a', 'pc' + (r.art && noVideo(r.art.src) ? '' : ' no-art')); a.href = (r.home && !r.home.startsWith('/posts/worlds/') ? r.home : '/games/' + r.key); a.dataset.say = 'world';
    if (r.accent) a.style.setProperty('--acc', r.accent);
    const t = tab(r); if (t) { a.classList.add('gframe'); a.style.setProperty('--gc', GEN[r.genre].color); a.append(t) }
    // the picture is decoration (the link already names the game): no alt text, the credit stays in its title and in
    // the publisher line under the shelf (review fix 14: links were read out with the licence line)
    const src = r.art && noVideo(r.art.src), credit = r.name + ' key art' + (r.art && r.art.credit ? ' · ' + r.art.credit : '');
    if (src) { const i = img('pc-bg', src, '', credit, big ? '(max-width: 640px) calc(100vw - 32px), 360px' : '(max-width: 640px) 50vw, 270px'); if (r.art.pos) i.style.objectPosition = r.art.pos; const fb = i.onerror; i.onerror = () => { if (i.srcset) return fb(); i.remove(); a.classList.add('no-art') }; a.append(i) }
    const inn = el('span', 'pc-in');
    if (big) inn.append(el('span', 'playing', 'playing'));
    const b = el('b', '', r.name); if (fresh(r)) b.append(el('span', 'new', 'NEW'));
    const v = videos(r);
    inn.append(b, el('span', 'n', r.count ? r.count + (r.count === 1 ? ' article' : ' articles') : v ? v + (v === 1 ? ' video' : ' videos') + ' · first article soon' : 'first article soon'));
    a.append(inn); return withChip(a, r);
  };
  const videos = r => (r.yt && r.yt.videos && r.yt.videos.length) || 0;
  // "Also on the console": games we play that have no article or video yet, small, each with its picture
  const mini = r => {
    const a = el('a', 'cr-item'); a.href = (r.home && !r.home.startsWith('/posts/worlds/') ? r.home : '/games/' + r.key); a.dataset.say = 'world';
    const src = r.art && noVideo(r.art.src), credit = r.name + ' key art' + (r.art && r.art.credit ? ' · ' + r.art.credit : '');
    if (src) { const tw = twin(src, 240), i = img('cr-pic', tw || src, '', credit); if (tw) i.onerror = () => { i.onerror = () => i.replaceWith(slotBox('cr-pic', 'missing')); i.src = src }; if (r.art.pos) i.style.objectPosition = r.art.pos; a.append(i) }
    else a.append(slotBox('cr-pic', r.key));
    a.append(el('b', '', r.name));
    return a;
  };
  if (wp) Promise.all([games, compass]).then(([G, C]) => {
    wp.removeAttribute('aria-busy');
    CP = (C && C.games) || {};
    if (!G || !G.rooms) { const a = el('a', 'go'); a.href = '/games'; a.textContent = 'Open the Games shelf →'; wp.replaceChildren(a); return }
    (G.genres || []).forEach(g => { GEN[g.key] = g }); CODES = G.codes || {};
    const all = Object.values(G.rooms).filter(r => r.genre && !r.ours);
    const byCount = (a, b) => b.count - a.count;
    // single-player games bought once have their own showcase (Nero, 3 Dec 2026): the shelf shows the games we keep playing,
    // the eight we've written most about first; the rest are one click away on /games
    const ongoing = all.filter(r => !r.solo), solo = all.filter(r => r.solo);
    // the big posters only for games we play that already have an article or a video (review fix 4, 7 Dec 2026);
    // the others sit small in "Also on the console", each with its picture
    const playing = ongoing.filter(r => NOW[r.status]).sort((a, b) => (a.status === 'playing' ? 0 : 1) - (b.status === 'playing' ? 0 : 1) || byCount(a, b) || videos(b) - videos(a));
    const now = playing.filter(r => r.count || videos(r)).slice(0, 6), also = playing.filter(r => !now.includes(r)).slice(0, 12);
    const before = ongoing.filter(r => !NOW[r.status] && r.count).sort(byCount).slice(0, 8);
    const out = [];
    if (now.length) { const p = el('div', 'posters' + (now.length <= 4 ? ' n' + now.length : '')); p.append(...now.map(r => card(r, true))); out.push(el('p', 'shelf-h', 'Playing now'), p) }
    if (also.length) { const row = el('div', 'cr-row'); row.append(...also.map(mini)); out.push(el('p', 'shelf-h', 'Also on the console'), row) }
    if (before.length) { const t = el('div', 'tiles'); t.append(...before.map(r => card(r, false))); out.push(el('p', 'shelf-h', 'Played and written about'), t) }
    // single-player games we picked (Nero, 3 Dec 2026: "make it look like an awesome shelf"): a dark showcase band, the
    // games standing like boxes on a shelf, the band lit by the first game's own art, blurred
    if (solo.length) {
      const pick = solo.slice().sort((a, b) => ((a.status === 'playing' ? 0 : 1) - (b.status === 'playing' ? 0 : 1)) || byCount(a, b)).filter(r => r.art && noVideo(r.art.src));
      const band = el('section', 'solo-shelf'); band.setAttribute('aria-label', 'Single-player games we picked');
      if (pick[0]) band.style.setProperty('--glow', 'url("' + pick[0].art.src + '")');
      const head = el('div', 'ss-head'), ht = el('div');
      ht.append(el('span', 'ss-kick', 'Bought once, played through'), el('b', 'ss-title', 'Single-player games we picked'));
      const all = el('a', 'ss-all', 'See all ' + solo.length + ' →'); all.href = '/games/single-player';
      head.append(ht, all);
      const row = el('div', 'ss-row');
      pick.slice(0, 6).forEach(r => {
        const a = el('a', 'ss-box'); a.href = (r.home && !r.home.startsWith('/posts/worlds/') ? r.home : '/games/' + r.key); a.dataset.say = 'world'; if (r.accent) a.style.setProperty('--acc', r.accent);
        const credit = r.name + ' key art' + (r.art.credit ? ' · ' + r.art.credit : '');
        const i = img('ss-art', r.art.src, '', credit, '(max-width: 560px) 42vw, (max-width: 900px) 30vw, 170px'); if (r.art.pos) i.style.objectPosition = r.art.pos;
        const cap = el('span', 'ss-cap'); cap.append(el('b', '', r.name));
        if (r.maker) cap.append(el('i', '', r.maker));
        if (r.status === 'playing') a.append(el('span', 'playing', 'playing'));
        a.append(i, cap); row.append(withChip(a, r));
      });
      band.append(head, row); out.push(band);
    }
    // name every publisher whose key art is on the shelf (Licensing, LIC-039/041)
    const owners = [...new Set([...now, ...also, ...before, ...solo].filter(r => r.art && /^©/.test(r.art.credit || '') && noVideo(r.art.src)).map(r => r.art.credit.split(' · ')[0]))];
    out.push(el('p', 'shelf-credit', 'Key art: ' + (owners.length ? owners.join(' · ') + '. ' : '') + "It belongs to each game's publisher; every game's room credits it and links the source."));
    wp.replaceChildren(...out);
    const link = document.querySelector('#we-play .band-h > a'); if (link && all.length) link.textContent = 'All ' + all.length + ' games →';
  });

  /* ---------- latest: the newest articles on a moving stripe (Nero, 2 Dec 2026: "bring back the stripe that moves") ----------
     A CSS transform loop on one track, written once; it pauses on hover and keyboard focus, and stands still (a row you
     can scroll) for reduced motion or Motion: Still. The copy that makes the loop seamless is hidden from readers. */
  const rows = $('latest-rows');
  const worldOf = p => (W ? W.of(p) : '') || 'tzero';
  const code = k => (W ? W.info(k).code : '') || 'TZ0';
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = d => { const t = d && new Date(d); return t && !isNaN(t) ? t.getDate() + ' ' + MON[t.getMonth()] : '' };
  const say = (a, p) => { try { if (window.WIX && p.categoryIds) a.dataset.say = WIX.lineKey(p) } catch (e) {} };
  function entry(p) {
    const a = el('a', 'tk-item' + (p.pinned ? ' pick' : '')); a.href = p.href || '/post/' + p.slug;
    if (p.pinned) a.append(el('i', 'tk-code', '★ Pick'));
    else { const w = worldOf(p); a.dataset.w = w; say(a, p); a.append(el('i', 'tk-code', code(w))) }
    a.append(el('span', 'tk-t', p.title));
    const d = day(p.firstPublishedDate || p.d); if (d) a.append(el('time', 'tk-d', d));
    return a;
  }
  // phones (640 px and under) get a still list of the three newest instead of the moving stripe (review fix 8): picture,
  // title and date. The picture is the article's cover as a 240 px twin; a marked slot when there is none.
  const still = $('latest-list');
  const coverOf = p => {
    if (p.img) return Promise.resolve(p.img);
    const c = window.WIX && WIX.cover && p.media ? WIX.cover(p) : null; if (c && c.url) return Promise.resolve(c.url);
    if (!p.slug || !window.WIX || !WIX.ownPosts) return Promise.resolve('');
    return WIX.ownPosts().then(ps => { const o = ps.find(x => x.slug === p.slug), oc = o && o.media ? WIX.cover(o) : null; return (oc && oc.url) || '' }).catch(() => '');
  };
  const small = u => twin(u, 240) || (window.WIX && WIX.thumb ? WIX.thumb(u) : u);
  function row(p) {
    const li = el('li'), a = el('a', 'tk-row'); a.href = p.href || '/post/' + p.slug;
    const fig = el('span', 'tk-pic'); fig.setAttribute('aria-hidden', 'true');
    coverOf(p).then(u => {
      u = noVideo(u); if (!u) { fig.append(slotBox('tk-slot', 'latest')); return }
      const s = small(u), i = el('img'); i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; i.width = 96; i.height = 54; i.src = s;
      i.onerror = () => { if (i.src.endsWith(s) && s !== u) { i.src = u; return } i.remove(); fig.append(slotBox('tk-slot', 'latest')) };
      fig.append(i);
    });
    const txt = el('span', 'tk-rt');
    if (p.pinned) txt.append(el('i', 'tk-code', '★ Pick'));
    txt.append(el('span', 'tk-t', p.title));
    const d = day(p.firstPublishedDate || p.d); if (d) txt.append(el('time', 'tk-d', d));
    a.append(fig, txt); li.append(a); return li;
  }
  let list = [];
  const draw = () => {
    if (still) still.replaceChildren(...list.slice(0, 3).map(row));
    if (!rows) return;
    const items = list.slice(0, 8).map(entry);
    const copy = items.map(a => { const c = a.cloneNode(true); c.tabIndex = -1; c.setAttribute('aria-hidden', 'true'); c.classList.add('tk-copy'); return c });
    rows.replaceChildren(...items, ...copy); rows.removeAttribute('aria-busy');
    // about 55 px a second, whatever the number of articles
    requestAnimationFrame(() => rows.style.setProperty('--tk-dur', Math.max(24, Math.round(rows.scrollWidth / 2 / 38)) + 's'));
  };
  // "Nero's pick": set on the site desk (/admin/site, window.TZSITE from scene.js); it goes first in the log
  function pinPick() {
    if (!window.TZSITE) return;
    Promise.resolve(window.TZSITE).then(s => {
      const k = s && s.home && s.home.pick; if (!k || !k.href || list.some(p => p.pinned)) return;
      list.unshift({ pinned: true, href: k.href, img: k.img || '', title: k.cap || k.linkText || 'Read it', kick: k.kick, slug: '' });
      draw();
    }).catch(() => {});
  }
  const fill = posts => { list = posts.slice(); draw(); pinPick() };
  const fallback = () => index().then(idx => {
    // the nightly build didn't answer: the newest articles from the site's own index
    const l = idx.filter(r => r.w !== 'archive').sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 8)
      .map(r => ({ slug: r.s, title: r.t, c: r.c, d: r.d, world: r.w || undefined }));
    if (!l.length) { if (rows) { const a = el('a', 'tk-item', 'The newest articles are on the journal'); a.href = '/posts'; rows.replaceChildren(a); rows.removeAttribute('aria-busy') } if (still) still.remove(); return }
    fill(l);
  });
  if (window.WIX) WIX.latest(8).then(posts => { if (!posts.length) throw new Error('empty'); fill(posts) }).catch(fallback);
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
    s.textContent = n ? n + ' of ' + all + ' earned so far, by reading and exploring.' : 'Earned by reading and exploring.';
    const bar = $('stickers-bar'); if (bar) bar.style.setProperty('--got', Math.round(n / all * 100) + '%');
  };
  if (window.TZSAVE) stickers(); else addEventListener('tz:save-ready', stickers, { once: true });
})();
