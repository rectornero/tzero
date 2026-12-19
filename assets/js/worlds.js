/* Worlds: the journal travels from game to game. Each article can belong to one of Artache's game worlds
   ("world": "<key>" in its post data; the list is assets/worlds.json). Entering a world swaps the page's
   colours and type (assets/css/worlds.css) and the living scene behind it (scene.js draws the scene for
   <html data-world>). Crossing from one world to another plays the travel pass BEFORE the page changes
   (Nero, 29 Nov 2026: it used to play after the new page loaded, the wrong order); the new page then just opens
   in its world. Hovering things never changes the page's look any more (Nero, 29 Nov: it flickered).
   The header chip opens the Atlas: every destination, with a passport stamp for each one visited.
   Pages that know their world up front say so with <html data-world="...">; articles and listings call
   TZW.enter() once their post is known. Everything is colour, type and scenery: no character art. */
window.TZW = (() => {
  const root = document.documentElement;
  const ARCHIVE_CAT = '6fecd53b-e26c-46ca-a508-d8b36cda3c3b';
  const OWN = /^(\/post\/|\/p\/|\/posts\/worlds\/)/.test(location.pathname); // the page script decides the world there
  let REG = {}, current = root.dataset.world || '';
  // The screen's form: phones and portrait screens get each world's tall composition, wide screens the wide one
  function form() {
    const f = innerWidth < 640 ? 'phone' : innerWidth < 1024 ? 'tablet' : 'desk';
    root.dataset.form = f; root.dataset.shape = innerHeight > innerWidth * 1.1 ? 'tall' : 'wide';
  }
  form(); addEventListener('resize', form);
  const ready = fetch('/assets/worlds.json').then(r => r.ok ? r.json() : {}).catch(() => ({})).then(j => {
    for (const k in j) if (k[0] !== '_') REG[k] = j[k];
    return REG;
  });

  const store = {
    get(k) { try { return localStorage.getItem(k) } catch (e) { return null } },
    set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} },
    sget(k) { try { return sessionStorage.getItem(k) } catch (e) { return null } },
    sset(k, v) { try { sessionStorage.setItem(k, v) } catch (e) {} },
  };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.dataset.motion === '2';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };

  // Which world a post belongs to: its own field, else the old archive (frozen early issues), else the hub
  function of(post) {
    if (!post) return '';
    const w = String(post.world || '').toLowerCase();
    if (w && (REG[w] || !Object.keys(REG).length) && /^[a-z0-9-]{1,40}$/.test(w)) return w === 'tzero' ? '' : w;
    if (!post.own && (post.categoryIds || []).includes(ARCHIVE_CAT)) return 'archive';
    return '';
  }
  const info = k => k === 'game' ? gameInfo() : REG[k || 'tzero'] || REG.tzero || { name: 'TZERØ', code: 'TZ0', genre: '', tagline: '' };

  // Games from other studios (Nero, 3 Dec 2026): an article about one wears that game (its key art, blurred, behind the
  // page; its colour; its name on the strip), not the Archive. The Archive look stays for old studio notes and
  // pieces that belong to no one game. assets/game-of.json comes from tools/build-games.mjs.
  let GAMES = null, GAME = null;
  const games = () => GAMES || (GAMES = fetch('/assets/game-of.json').then(r => r.ok ? r.json() : {}).catch(() => ({})));
  // known up front (12 Dec 2026, Nero: pages flashed the Archive look before a game's own): an article that wears a
  // game never travels through the Archive's gates
  let GOF = null; games().then(j => { GOF = j });
  // Every other article wears a look (Nero, 19 Dec 2026: the Archive is gone): a game without a room, studio notes,
  // on screen (anime and film) or essays. assets/looks.json lists them; looks.css paints the paper and its touches.
  let LOOKS = null;
  const looks = () => LOOKS || (LOOKS = fetch('/assets/looks.json').then(r => r.ok ? r.json() : {}).catch(() => ({})));
  const motifOf = (j, g) => (g && g.motif) || (g && j.motifs && j.motifs[g.code]) || '';
  const gameOf = slug => games().then(j => { const k = j.of && j.of[slug]; return k && j.rooms && j.rooms[k] ? { key: k, ...j.rooms[k] } : null });
  // The look of an article: its room, else its entry in looks.json (which may name a room), else own posts are studio
  // notes and the rest essays. Always answers, so no article falls back to the old Archive.
  const lookOf = (slug, own) => Promise.all([games(), looks()]).then(([G, L]) => {
    const room = k => k && G.rooms && G.rooms[k] ? { key: k, ...G.rooms[k], room: true } : null;
    let g = room(G.of && G.of[slug]);
    if (!g) { const k = (L.of && L.of[slug]) || (own ? 'studio' : 'essays'); g = room(k) || (L.looks && L.looks[k] ? { key: k, ...L.looks[k] } : null) }
    if (g) g.motif = motifOf(L, g);
    return g;
  });
  const worldMotif = k => looks().then(L => (L.worlds && L.worlds[k]) || '');
  function gameInfo() {
    const g = GAME || {};
    return { name: g.n || 'Games', code: g.code || 'GAME', genre: g.g || '', home: g.home || (g.key ? '/games/' + g.key : '/games'),
      dark: g.dark !== false, fonts: 'family=Bricolage+Grotesque:opsz,wght@12..96,500..800' };
  }
  function wear(g) {
    GAME = g;
    root.dataset.game = g.key;
    if (g.motif) root.dataset.motif = g.motif; else delete root.dataset.motif;
    root.dataset.look = g.home ? g.key : 'game';
    root.style.setProperty('--look-code', JSON.stringify(String(g.code || 'TZ0').slice(0, 6)));
    root.style.setProperty('--look-name', JSON.stringify(String(g.n || '').slice(0, 40)));
    root.style.setProperty('--game-acc', g.a || '#7a8ce0');
    if (g.art && /^(\/assets\/|https:\/\/static\.wixstatic\.com\/)/.test(g.art)) root.style.setProperty('--game-art', 'url("' + g.art.replace(/["\\]/g, '') + '")');
    if (g.pos) root.style.setProperty('--game-pos', g.pos);
    // pages without the article's backdrop (a game's room on /games) get one
    if (!document.querySelector('.post-sea,.game-bg')) { const bg = el('div', 'game-bg'); bg.setAttribute('aria-hidden', 'true'); document.body.prepend(bg) }
  }
  function enterGame(g) { wear(g); return enter('game') }

  // Fonts load only for the worlds a reader actually visits
  const fontsDone = new Set();
  function fonts(k) {
    const f = info(k).fonts;
    if (!f || fontsDone.has(f)) return;
    fontsDone.add(f);
    const l = el('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?' + f + '&display=swap';
    document.head.appendChild(l);
  }

  function paint(k) {
    if (k) root.dataset.world = k; else delete root.dataset.world;
    root.toggleAttribute('data-dark', !!(k && info(k).dark));
    fonts(k);
    chip();
    document.dispatchEvent(new CustomEvent('tz-world', { detail: k }));
  }

  // Passport: which worlds this reader has visited (kept in the reader's browser, inside the save file when there is one)
  function stamps() {
    if (window.TZSAVE && TZSAVE.get) { const s = TZSAVE.get('worlds'); return (s && s.stamps) || {} }
    try { return JSON.parse(store.get('tz-passport')) || {} } catch (e) { return {} }
  }
  function stamp(k) {
    const key = k || 'tzero', s = stamps();
    if (s[key]) return false;
    s[key] = new Date().toISOString().slice(0, 10);
    if (window.TZSAVE && TZSAVE.set) TZSAVE.set('worlds', { stamps: s }); else store.set('tz-passport', JSON.stringify(s));
    return true;
  }

  // The departure: the gates close, a boarding pass drops in and gets stamped; then the browser goes to the new page
  function depart(from, to, fresh) {
    const box = el('div', 'arrival'); box.setAttribute('aria-hidden', 'true');
    box.dataset.to = to || 'tzero';
    const A = info(to), F = info(from);
    const pass = el('div', 'pass');
    const top = el('div', 'pass-top');
    top.append(el('span', '', 'TZERØ · travel log'), el('span', '', new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })));
    const route = el('div', 'pass-route');
    const a = el('div', 'pass-end'); a.append(el('small', '', 'from'), el('b', '', F.code), el('span', '', F.name));
    const b = el('div', 'pass-end'); b.append(el('small', '', 'to'), el('b', '', A.code), el('span', '', A.name));
    route.append(a, el('i', 'pass-plane', '✦'), b);
    const foot = el('div', 'pass-foot', to ? A.genre : 'welcome back to the journal');
    const st = el('div', 'pass-stamp'); st.append(el('span', '', fresh ? 'first visit' : 'arrived'), el('b', '', A.code));
    pass.append(top, route, foot, st);
    box.append(el('div', 'gate gate-l'), el('div', 'gate gate-r'), pass);
    document.body.appendChild(box);
    // the pass lands, the stamp hits (0.5 s + 0.22 s in worlds.css), a beat, then we go; a click skips the wait
    return new Promise(r => { const go = () => { clearTimeout(t); r(box) }, t = setTimeout(go, 860); box.addEventListener('click', go) });
  }

  // Follow a link into another world: play the departure here, then navigate. The next page reads tz-travel so it
  // opens straight in its world (no second animation, no flash of the hub's colours while the article loads).
  function travel(href, to) {
    to = to && to !== 'tzero' ? to : '';
    const from = current;
    const fresh = !stamps()[to || 'tzero'];
    store.sset('tz-travel', JSON.stringify({ to: to || 'tzero', href, at: Date.now() }));
    store.sset('tz-world-last', to || 'tzero');
    if (window.TZSFX) TZSFX.travel(); // the gates, the pass and the stamp, when sound is on (sfx.js)
    if (calm()) { location.href = href; return }
    depart(from, to, fresh).then(() => { location.href = href });
  }
  // Back/forward can restore this page from the cache with the pass still on screen: clear it
  addEventListener('pageshow', e => { if (e.persisted) document.querySelectorAll('.arrival').forEach(b => b.remove()) });

  // Enter a world for real (articles, listings, game pages): stamp the passport and paint. No animation here:
  // the travel pass already played on the page the reader left (travel() above).
  function enter(k) {
    k = k && k !== 'tzero' ? k : '';
    if (k !== 'game') stamp(k);
    store.sset('tz-world-last', k || 'tzero');
    current = k;
    paint(k);
    return Promise.resolve();
  }

  // Arriving from a travel link: open in the destination's colours at once, before the article has loaded
  try {
    const t = JSON.parse(store.sget('tz-travel') || 'null');
    store.sset('tz-travel', '');
    if (t && Date.now() - t.at < 15000 && t.href && new URL(t.href, location.href).pathname === location.pathname) {
      const k = t.to === 'tzero' ? '' : t.to;
      // a page that declares its own world (a game's article or room) keeps it: no Archive colours first
      const own = root.dataset.world;
      if (!own && k && /^[a-z0-9-]{1,40}$/.test(k)) { root.dataset.world = k; current = k }
      if (!calm()) arrive(own || t.to);
    }
  } catch (e) {}
  // The arrival (Nero, 3 Dec 2026: the doors shut on departure but never opened): the new page starts behind the same
  // closed gates, in the destination's colours, and they slide apart. Reduced motion or Motion: Still skips it.
  function arrive(to) {
    const box = el('div', 'arrival arrive'); box.setAttribute('aria-hidden', 'true'); box.dataset.to = /^[a-z0-9-]{1,40}$/.test(to || '') ? to : 'tzero';
    box.append(el('div', 'gate gate-l'), el('div', 'gate gate-r'));
    (document.body || root).appendChild(box);
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => box.classList.add('open'), 120)));
    setTimeout(() => box.remove(), 1100);
  }

  // Which world a link leads to, when the page knows: data-w / data-world on the link or its card, or a world's home
  function destination(a) {
    const box = a.closest('[data-w],[data-world]');
    if (box && box !== root) return box.dataset.w || box.dataset.world || '';
    const path = a.pathname.replace(/\/$/, '') || '/';
    // pages of our own games travel too, each with its own colours (Nero, 17 Dec 2026: Contrary Garden green, Our Place pink)
    for (const k in REG) if (!REG[k].hidden && (REG[k].home || '/posts/worlds/' + k) === path) return k;
    const m = path.match(/^\/posts\/worlds\/([a-z0-9-]+)$/); if (m) return m[1];
    return null;
  }
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target && a.target !== '_self' || a.hasAttribute('download') || a.origin !== location.origin) return;
    if (a.pathname === location.pathname && a.hash) return; // a jump inside this page
    if (!Object.keys(REG).length) return;
    const gp = a.pathname.match(/^\/(?:post|p)\/([^/]+)/); if (gp && GOF && GOF.of && GOF.of[decodeURIComponent(gp[1])]) return;
    let to = destination(a); if (to === null) return;
    to = to === 'tzero' ? '' : to;
    if (to === (root.dataset.world || '')) return;
    e.preventDefault(); travel(a.href, to);
  });

  // Hover previews are off since 29 Nov 2026 (Nero: the interface switching on hover flickers and isn't needed).
  // Kept as no-ops so older callers don't break.
  function preview() {}
  function unpreview() {}

  // Header chip: where the reader is now; opens the Atlas
  let atlas = null;
  function chip() {
    const c = document.getElementById('world-chip'); if (!c) return;
    const k = root.dataset.world || '';
    c.querySelector('.wc-name').textContent = k ? info(k).name : 'Travel';
    c.title = k ? 'You are in ' + info(k).name + '. Open the atlas' : 'Open the atlas: every game world in the journal';
  }

  function counts() {
    return (window.WIX && WIX.ownPosts ? WIX.ownPosts() : Promise.resolve([])).then(ps => {
      const n = {}; ps.forEach(p => { const k = of(p) || 'tzero'; n[k] = (n[k] || 0) + 1 }); return n;
    }).catch(() => ({}));
  }

  // Keyboard (review fix 14, 7 Dec 2026): opening the atlas moves focus to its first world; Tab and Shift+Tab stay
  // inside, the arrow keys (and Home/End) walk the list, Escape closes it and gives focus back to what opened it.
  let opener = null;
  function openAtlas() {
    const c = document.getElementById('world-chip');
    if (atlas) { closeAtlas(true); return }
    const a0 = document.activeElement; opener = a0 && a0 !== document.body && (a0.id === 'portal' || a0 === c) ? a0 : c;
    atlas = el('div', 'atlas'); atlas.setAttribute('role', 'dialog'); atlas.setAttribute('aria-label', 'Atlas of game worlds'); atlas.setAttribute('aria-modal', 'true');
    // Nero, 17 Dec 2026: the home port first (it is not a game), then our games in his ranking; no passport stamps here;
    // worlds marked "atlas": false (the old archive, games folded into a series) stay off the list
    const keys = Object.keys(REG).filter(k => !REG[k].hidden && REG[k].atlas !== false)
      .sort((x, y) => (x === 'tzero' ? -1 : y === 'tzero' ? 1 : (REG[x].rank || 99) - (REG[y].rank || 99)));
    const head = el('div', 'atlas-head');
    head.append(el('b', '', 'Atlas'), el('span', '', 'Our games, ranked by Nero'));
    const list = el('ol', 'atlas-list');
    const here = root.dataset.world || 'tzero';
    keys.forEach(k => {
      const W = REG[k], li = el('li'), a = el('a', 'atlas-row');
      a.href = W.home || '/posts/worlds/' + k; a.dataset.w = k;
      if (k === here) a.setAttribute('aria-current', 'true');
      const code = el('span', 'atlas-code', W.code);
      const txt = el('span', 'atlas-txt'); txt.append(el('b', '', W.name), el('small', '', W.genre));
      if (k === 'tzero') a.classList.add('atlas-home');
      else if (W.rank) code.textContent = W.rank;
      a.append(code, txt); li.append(a); list.append(li);
    });
    atlas.append(head, list, el('p', 'atlas-note', 'Every article lives in a game world. Read one and the page travels there.'));
    document.body.appendChild(atlas);
    const r = c.getBoundingClientRect();
    atlas.style.top = (r.bottom + 10) + 'px';
    // Keep the whole atlas on screen (Nero, 17 Dec 2026: half of it hid past the left edge on his phone)
    atlas.style.right = Math.max(8, Math.min(innerWidth - r.right, innerWidth - atlas.offsetWidth - 8)) + 'px';
    atlas.style.maxHeight = Math.max(200, innerHeight - r.bottom - 22) + 'px';
    c.setAttribute('aria-expanded', 'true');
    setTimeout(() => addEventListener('pointerdown', outside), 0);
    addEventListener('keydown', esc);
    const first = atlas.querySelector('.atlas-row[aria-current]') || atlas.querySelector('.atlas-row');
    if (first) first.focus({ preventScroll: true });
  }
  function outside(e) { if (atlas && !atlas.contains(e.target) && !e.target.closest('#world-chip, #portal')) closeAtlas() }
  function esc(e) {
    if (!atlas) return;
    if (e.key === 'Escape') { e.preventDefault(); closeAtlas(true); return }
    const rows = [...atlas.querySelectorAll('.atlas-row')]; if (!rows.length) return;
    const i = rows.indexOf(document.activeElement);
    const to = k => { e.preventDefault(); rows[(k + rows.length) % rows.length].focus() };
    if (e.key === 'Tab') to(i < 0 ? 0 : i + (e.shiftKey ? -1 : 1));
    else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') to(i + 1);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') to(i - 1);
    else if (e.key === 'Home') to(0);
    else if (e.key === 'End') to(rows.length - 1);
  }
  function closeAtlas(refocus) {
    if (!atlas) return;
    atlas.remove(); atlas = null;
    removeEventListener('pointerdown', outside); removeEventListener('keydown', esc);
    const c = document.getElementById('world-chip'); if (c) c.setAttribute('aria-expanded', 'false');
    if (refocus && (opener || c)) (opener && opener.isConnected ? opener : c).focus({ preventScroll: true });
    opener = null;
  }

  // The header's settings popover (skin, sound, motion) closes when the reader taps elsewhere
  addEventListener('pointerdown', e => document.querySelectorAll('details.tweaks[open]').forEach(d => { if (!d.contains(e.target)) d.open = false }));

  // A card in a world wears its colours and a small destination label
  function decorate(card, post) {
    const k = of(post); if (!k) return;
    card.dataset.world = k;
    if (card.querySelector('.card-world')) return;
    const tag = el('span', 'card-world'); tag.append(el('i', '', info(k).code), document.createTextNode(info(k).name));
    const t = card.querySelector('.tag'); t ? t.after(tag) : card.prepend(tag);
  }

  // Strip on top of an article: which world the reader is in, and the way to the rest of it
  function strip(k) {
    const W = info(k), s = el('a', 'world-strip'); s.href = W.home || '/posts/worlds/' + k;
    s.dataset.world = k;
    s.append(el('span', 'ws-code', W.code), el('span', 'ws-name', W.name), el('span', 'ws-genre', k === 'game' && GAME && GAME.m ? GAME.m : W.genre), el('span', 'ws-go', k === 'game' ? (GAME && GAME.go) || 'Everything on this game →' : 'More from this world →'));
    return s;
  }

  // Departures board: every world as a destination (no hover preview since 29 Nov 2026)
  const FLAP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-';
  function flap(node, text, delay) {
    if (calm()) { node.textContent = text; return }
    let i = 0; const n = 8 + Math.floor(Math.random() * 6);
    setTimeout(function tick() {
      node.textContent = text.split('').map((ch, j) => ch === ' ' || i >= n - Math.max(0, (text.length - j) / 3) ? ch : FLAP[Math.floor(Math.random() * FLAP.length)]).join('');
      if (++i <= n + text.length / 3) setTimeout(tick, 45); else node.textContent = text;
    }, delay);
  }
  function departures(box) {
    Promise.all([ready, counts()]).then(([, n]) => {
      const rows = Object.keys(REG);
      const list = el('ol', 'dep-list');
      const head = el('li', 'dep-row dep-head'); head.setAttribute('aria-hidden', 'true');
      ['Code', 'Destination', 'Kind of game', 'Status'].forEach(t => head.append(el('span', '', t)));
      list.append(head);
      rows.forEach((k, i) => {
        const W = REG[k], li = el('li');
        const row = el(W.hidden ? 'div' : 'a', 'dep-row' + (W.hidden ? ' dep-wip' : ''));
        if (!W.hidden) row.href = W.home || '/posts/worlds/' + k;
        row.dataset.w = k;
        const code = el('span', 'dep-code'), name = el('span', 'dep-name'), genre = el('span', 'dep-genre', W.genre);
        const c = n[k] || 0;
        const status = el('span', 'dep-status', W.hidden ? 'Delayed' : k === 'archive' ? 'Open · 2017 to 2026' : c ? 'Boarding · ' + c + (c > 1 ? ' articles' : ' article') : 'Gate open');
        row.append(code, name, genre, status);
        li.append(row); list.append(li);
        flap(code, W.code, 120 + i * 90); flap(name, W.name.toUpperCase(), 160 + i * 90);
      });
      box.replaceChildren(list);
    });
  }

  ready.then(() => {
    chip();
    const c = document.getElementById('world-chip');
    if (c) c.addEventListener('click', openAtlas);
    // pages that know their world (or are the hub) enter it now; articles and world listings decide themselves
    if (!OWN) enter(root.dataset.world || '');
    else if (root.dataset.world === 'game' && root.dataset.game) gameOf(decodeURIComponent(location.pathname.replace(/^\/(post|p)\//, '').replace(/\/$/, ''))).then(g => { if (g && root.dataset.world === 'game') { wear(g); paint('game') } });
    else if (root.dataset.world) paint(root.dataset.world);
    const dep = document.getElementById('departures-board'); if (dep) departures(dep);
    // Hero: one pill per world; tapping travels
    const hw = document.getElementById('hero-worlds');
    if (hw) Object.keys(REG).filter(k => k !== 'tzero' && !REG[k].hidden).forEach(k => {
      const a = el('a', 'hw-pill'); a.href = REG[k].home || '/posts/worlds/' + k; a.dataset.w = k;
      a.append(el('i', '', REG[k].code), document.createTextNode(REG[k].name));
      hw.append(a);
    });
  });

  return { ready, of, info, enter, gameOf, lookOf, worldMotif, enterGame, get game() { return GAME }, get games() { return GAMES }, travel, preview, unpreview, decorate, strip, departures, stamps, get list() { return REG } };
})();
