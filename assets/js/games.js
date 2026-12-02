/* Games (/games and /games/<key>): one room per game, sorted by genre (Nero's desk answers, 29 Nov 2026).
   Data: /assets/games.json (tools/build-games.mjs) and, when it exists, /assets/nextgen.json from the next-gen
   reorg (notes, Freedom meter readings, calmer titles, kinds and version stamps; its values win).
   Static files only: no function, no database. Built with createElement/textContent. */
(() => {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
  const a = (href, cls, text) => { const e = el('a', cls, text); e.href = href; return e };
  const root = $('games');
  const get = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = d => d ? MONTHS[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4) : '';
  const STATUS = { playing: 'Playing', paused: 'Paused', left: 'Left', ended: 'Service ended', making: 'In the works' };
  const KINDS = [['review', 'Reviews'], ['essay', 'Essays'], ['news', 'News'], ['guide', 'Guides']];
  const years = y => !y ? 'No articles yet' : y[0] === y[1] ? String(y[0]) : y[0] + '–' + y[1];
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

  Promise.all([get('/assets/games.json'), get('/assets/nextgen.json')]).then(([G, N]) => {
    if (!G) { root.replaceChildren(el('p', 'post-status', "The Games shelf didn't load. Try again in a moment.")); return }
    N = N || {};
    const NG = N.games || {}, NP = N.posts || {};
    const post = p => { const x = NP[p.s] || {}; return { ...p, t: x.title || p.t, o: x.origTitle || '', k: x.kind || p.k, v: x.version || p.v } };
    const key = decodeURIComponent((location.pathname.match(/^\/games\/([^/]+)/) || [])[1] || '');
    const room = key && G.rooms[key];
    root.removeAttribute('aria-busy');
    if (room) drawRoom(G, room, NG[key] || {}, post, N); else drawIndex(G, NG, key);
  });

  // a picture: our own art, the publisher's official key art (credited, linked to its source), or a cover from our own articles
  function art(r, big) {
    const f = el('figure', 'gm-art' + (big ? ' big' : ''));
    if (r.art && r.art.src) {
      const i = el('img'); i.src = r.art.src; i.alt = r.name; i.loading = 'lazy'; if (r.art.fit) i.style.objectFit = r.art.fit; if (r.art.bg) f.style.background = r.art.bg; f.append(i);
      if (big && r.art.credit) { const c = el('figcaption', '', 'Art: '); if (r.art.href) { const l = a(r.art.href, '', r.art.credit); l.target = '_blank'; l.rel = 'noopener'; c.append(l) } else c.append(r.art.credit); f.append(c) }
      else if (big && r.art.from) { const c = el('figcaption', '', 'From our article '); c.append(a('/post/' + r.art.from, '', r.art.fromTitle || 'on this game')); f.append(c) }
    } else {
      f.classList.add('gpt-slot'); f.dataset.slot = 'keyart-' + r.key;
      const b = el('div', 'slot-box'); b.append(el('span', 'slot-tag', 'Picture slot'), el('span', 'slot-what', 'Picture coming with the next GPT Images pass'));
      f.append(b);
    }
    return f;
  }
  // Genre look (Nero, 2 Dec 2026): each genre has a colour and a GPT-drawn emblem (games.json genres, /assets/img/genres/)
  const emblem = (g, cls) => { const i = el('img', cls || 'gm-emblem'); i.src = '/assets/img/genres/' + g.key + '.webp'; i.alt = ''; i.decoding = 'async'; i.onerror = () => i.remove(); return i };
  // The Freedom meter's nine criteria as a radar next to the score (Nero, 2 Dec 2026: "a little round chart"; stars are for fun,
  // not freedom, and the method itself is being reworked in its own thread)
  const SHORT = { F1: 'Paid randomness', F2: 'Open odds', F3: 'Cost', F4: 'Free path', F5: 'No clock', F6: 'Power creep', F7: 'Dailies', F8: 'Your control', F9: 'Safeguards' };
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e };
  function radar(crit, big) {
    const n = crit.length, R = big ? 92 : 30, pad = big ? 74 : 3, W = (R + pad) * 2, c = W / 2;
    const pt = (i, v) => { const ang = -Math.PI / 2 + i * 2 * Math.PI / n, rr = R * v / 5; return [c + rr * Math.cos(ang), c + rr * Math.sin(ang)] };
    const svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + W, class: 'gm-radar' + (big ? ' big' : ''), role: 'img' });
    svg.setAttribute('aria-label', 'Freedom meter by criterion: ' + crit.map(k => (SHORT[k.id] || k.name) + ' ' + k.score + ' of 5').join(', '));
    [5, 2.5].forEach(v => svg.append(sv('polygon', { class: 'ring', points: crit.map((_, i) => pt(i, v).join(',')).join(' ') })));
    crit.forEach((_, i) => { const [x, y] = pt(i, 5); svg.append(sv('line', { class: 'spoke', x1: c, y1: c, x2: x, y2: y })) });
    svg.append(sv('polygon', { class: 'shape', points: crit.map((k, i) => pt(i, Math.max(.25, k.score)).join(',')).join(' ') }));
    if (big) crit.forEach((k, i) => {
      const [x, y] = pt(i, Math.max(.25, k.score)), d = sv('circle', { class: 'dot', cx: x, cy: y, r: 4.5 });
      const t = sv('title', {}); t.textContent = (SHORT[k.id] || k.name) + ': ' + k.score + ' of 5'; d.append(t); svg.append(d);
      const [lx, ly] = pt(i, 6.15), lab = sv('text', { class: 'lab', x: lx, y: ly + 4, 'text-anchor': Math.abs(lx - c) < 8 ? 'middle' : lx < c ? 'end' : 'start' });
      lab.textContent = SHORT[k.id] || k.name; svg.append(lab);
    });
    return svg;
  }
  function meter(r, ng, big) {
    const m = ng.meter, box = el('div', 'gm-meter' + (big ? ' big' : ''));
    if (big) box.id = 'meter'; // "Then and now" notes on old articles link to /games/<key>#meter
    box.append(el('span', 'gm-label', 'Freedom meter' + (big && m && m.asOf ? ' · ' + month(m.asOf) : '')));
    if (m && m.score != null) {
      const sc = el('span', 'gm-score'); sc.append(el('b', '', String(m.score)), el('small', '', '/100'));
      if (m.criteria && m.criteria.length > 2) box.append(radar(m.criteria, big));
      box.append(sc);
      if (big) {
        if (m.version) box.append(el('p', 'gm-ver', 'Read on version ' + m.version));
        if (m.good) { const p = el('p', 'gm-good'); p.append(el('b', '', 'What it does right. '), m.good); box.append(p) }
        if (m.gap) { const p = el('p', 'gm-gap'); p.append(el('b', '', 'What keeps it from next-gen. '), m.gap); box.append(p) }
        // the nine criteria, each with its score out of 5 and the numbers behind it
        if (m.criteria && m.criteria.length) {
          const ol = el('ol', 'gm-crit');
          m.criteria.forEach(c => {
            const li = el('li'), head = el('div', 'gm-crit-h');
            const dots = el('span', 'gm-dots'); dots.setAttribute('aria-label', c.score + ' out of 5');
            for (let i = 1; i <= 5; i++) dots.append(el('i', i <= c.score ? 'on' : ''));
            head.append(el('span', 'gm-crit-n', c.name), dots, el('small', '', c.score + '/5' + (c.weight ? ' · weight ' + c.weight : '')));
            li.append(head);
            if (c.data) { const d = el('details'); d.append(el('summary', '', 'The numbers'), el('p', '', c.data + (c.src && c.src.length ? ' [' + c.src.join(', ') + ']' : ''))); li.append(d) }
            ol.append(li);
          });
          box.append(ol);
        }
        if (m.method) box.append(el('p', 'gm-method', m.method));
        const foot = el('p', 'gm-mfoot');
        if (m.confidenceText) foot.append(el('span', '', m.confidenceText + ' '));
        if (m.methodHref) foot.append(a(m.methodHref, '', 'How we read games →'));
        if (foot.childNodes.length) box.append(foot);
        if (m.sources && m.sources.length) {
          const d = el('details', 'gm-sources'); d.append(el('summary', '', 'Sources (' + m.sources.length + ')'));
          const ul = el('ol'); m.sources.forEach(s => { const li = el('li'); if (s.id) li.value = s.id; const t = (s.title || s.url || String(s)) + (s.publisher ? ' · ' + s.publisher : '') + (s.date ? ', ' + s.date : ''); if (s.url && /^https:\/\//.test(s.url)) li.append(a(s.url, '', t)); else li.textContent = t; ul.append(li) });
          d.append(ul); box.append(d);
        }
        if (m.draft) box.append(el('p', 'gm-draft', 'Draft reading: Nero confirms it before it counts.'));
      }
    } else box.append(el('span', 'gm-pending', r.ours ? 'We measure our own games by the same rules' : '2026 reading in progress'));
    return box;
  }

  function card(r, ng, g) {
    // our own games are the highlighted ones: inverted, on a quiet blue (Nero, 2 Dec 2026, as on the old Wix shelf)
    const c = a('/games/' + r.key, 'gm-card' + (r.ours ? ' ours hl' : '')); c.style.setProperty('--acc', r.accent || 'var(--red)'); c.dataset.say = 'world';
    if (g && g.color) c.style.setProperty('--gc', g.color);
    c.append(art(r));
    const body = el('div', 'gm-body');
    const top = el('div', 'gm-top');
    if (r.ours) top.append(el('span', 'gm-ours', '★ Artache'));
    top.append(el('span', 'gm-status s-' + r.status, STATUS[r.status] || r.status));
    body.append(top, el('h3', '', r.name), el('p', 'gm-maker', r.maker || ''));
    const st = el('p', 'gm-stats'); st.append(el('span', '', plural(r.count, 'article')), el('span', '', years(r.years))); body.append(st);
    body.append(meter(r, ng));
    if (r.take) body.append(el('p', 'gm-take', r.take));
    c.append(body);
    return c;
  }

  function drawIndex(G, NG, missing) {
    document.title = 'Games | TZERØ';
    // The heading is in games.html (so it can be edited in /admin/pages); the genre chips join it here
    const head = document.getElementById('gm-head');
    head.parentNode.hidden = false;
    head.querySelectorAll('.gm-jump').forEach(x => x.remove());
    const jump = el('div', 'gm-jump'); jump.setAttribute('role', 'navigation'); jump.setAttribute('aria-label', 'Genres');
    G.genres.forEach(g => { const j = a('#' + g.key, '', ''); if (g.color) j.style.setProperty('--gc', g.color); j.append(emblem(g, 'gm-jemb'), g.name); jump.append(j) });
    jump.append(a('#shelves', 'gm-more', 'Beyond one game'));
    head.append(jump);
    const parts = [];
    if (missing) parts.push(el('p', 'post-status', 'No room called "' + missing + '" yet. Here are all the games.'));
    G.genres.forEach(g => {
      const rooms = Object.values(G.rooms).filter(r => r.genre === g.key).sort((x, y) => (y.count - x.count) || x.name.localeCompare(y.name));
      if (!rooms.length) return;
      const s = el('section', 'gm-genre'); s.id = g.key; if (g.color) s.style.setProperty('--gc', g.color);
      // the genre stripe: its colour and emblem, then the name, the line and the count
      const h = el('div', 'gm-gh'), tx = el('div', 'gm-ght'); tx.append(el('h2', '', g.name), el('p', '', g.blurb));
      h.append(emblem(g), tx, el('span', 'gm-n', plural(rooms.length, 'game')));
      const grid = el('div', 'gm-grid'), n = rooms.length; grid.style.setProperty('--cols', n <= 4 ? n : (n % 4 === 0 || n % 4 === 3) ? 4 : 3); rooms.forEach(r => grid.append(card(r, NG[r.key] || {}, g)));
      s.append(h, grid); parts.push(s);
    });
    const sh = el('section', 'gm-shelves'); sh.id = 'shelves';
    sh.append(el('h2', '', 'Beyond one game'));
    const row = el('div', 'gm-shelf-row');
    G.shelves.forEach(k => {
      const r = G.rooms[k]; const b = el('div', 'gm-shelf');
      b.append(el('h3', '', r.name), el('p', '', r.blurb));
      const ul = el('ul'); r.posts.slice(0, 5).forEach(p => { const li = el('li'); li.append(a('/post/' + p.s, '', p.t), el('small', '', month(p.d))); ul.append(li) });
      b.append(ul, a('/games/' + k, 'gm-all', 'All ' + plural(r.count, 'article') + ' →'));
      row.append(b);
    });
    sh.append(row, el('p', 'gm-foot')); sh.lastChild.append('Looking for the plain list, oldest to newest? ', a('/posts/categories/archive', '', 'The full archive'), '.');
    parts.push(sh);
    root.replaceChildren(...parts);
  }

  function list(posts, stamp) {
    const ul = el('ul', 'gm-list');
    posts.forEach(p => {
      const li = el('li'); const l = a('/post/' + p.s, '', p.t); li.append(l);
      if (p.o && p.o !== p.t) li.append(el('span', 'gm-orig', 'Originally: ' + p.o));
      const m = el('small', 'gm-when', stamp ? (p.v ? 'Written for version ' + p.v + ', ' + month(p.d) : 'Written in ' + month(p.d)) : month(p.d) + (p.m ? ' · ' + p.m + ' min' : ''));
      li.append(m); ul.append(li);
    });
    return ul;
  }

  function drawRoom(G, r, ng, post, N) {
    document.title = r.name + ' | Games | TZERØ';
    const gmTop = document.querySelector('.gm-intro'); if (gmTop) gmTop.hidden = true;
    const posts = r.posts.map(post);
    const g = G.genres.find(x => x.key === r.genre);
    const wrap = el('div', 'gm-room' + (r.ours ? ' ours' : '')); wrap.style.setProperty('--acc', r.accent || 'var(--red)');
    if (g && g.color) wrap.style.setProperty('--gc', g.color);
    const crumbs = el('nav', 'crumbs'); crumbs.setAttribute('aria-label', 'Breadcrumb');
    crumbs.append(a('/', '', 'TZERØ'), el('span', '', '/'), a('/games', '', 'Games'), el('span', '', '/'), el('span', '', r.name));
    const head = el('div', 'gm-roomhead');
    const info = el('div', 'gm-info');
    const top = el('div', 'gm-top');
    if (r.ours) top.append(el('span', 'gm-ours', '★ Artache'));
    if (r.status) top.append(el('span', 'gm-status s-' + r.status, STATUS[r.status] || r.status));
    if (g) { const gl = a('/games#' + g.key, 'gm-genre-link', ''); gl.append(emblem(g, 'gm-jemb'), g.name); top.append(gl) }
    info.append(top, el('h1', '', r.name));
    if (r.maker) info.append(el('p', 'gm-maker', r.maker));
    const st = el('p', 'gm-stats'); st.append(el('span', '', plural(r.count, 'article')), el('span', '', years(r.years))); info.append(st);
    if (r.take) info.append(el('p', 'gm-take big', r.take));
    if (r.home) info.append(a(r.home, 'btn gm-enter', 'Enter the world →'));
    head.append(info);
    if (!G.shelves.includes(r.key)) head.append(art(r, true));
    wrap.append(crumbs, head);
    if (!G.shelves.includes(r.key)) {
      const side = el('div', 'gm-panels');
      side.append(meter(r, ng, true));
      if (ng.note) { const n = el('aside', 'gm-note'); n.append(el('span', 'gm-label', ng.noteTitle || 'Then and now')); String(ng.note).split(/\n\n+/).forEach(t => n.append(el('p', '', t))); side.append(n) }
      if (N.pages && N.pages.road) { const p = el('p', 'gm-road'); p.append(a(N.pages.road, '', 'Nero\'s road to next-gen gacha →')); side.append(p) }
      wrap.append(side);
    }
    if (!posts.length) {
      wrap.append(el('p', 'post-status', r.ours ? 'No articles about this one yet. The first is on its way.' : 'No articles yet.'));
    } else {
      // Start here: the room's chosen piece; when everything else is older than 2025, the 2026 state-of-the-game piece
      const state = posts.find(p => /^state-of-/.test(p.s) || /^The state of the game in 2026/i.test(p.t));
      const older = posts.filter(p => p !== state).every(p => (p.d || '') < '2025');
      const start = (state && older ? state : null) || posts.find(p => p.s === r.start) || posts.find(p => p.k === 'review' || p.k === 'essay') || posts[0];
      const st = el('section', 'gm-start'); st.append(el('span', 'gm-label', 'Start here'));
      const sa = a('/post/' + start.s, 'gm-start-card'); sa.append(el('h2', '', start.t), el('p', '', start.e || ''), el('small', '', month(start.d) + (start.m ? ' · ' + start.m + ' min read' : '')));
      st.append(sa); wrap.append(st);
      const rest = posts.filter(p => p !== start);
      KINDS.forEach(([k, name]) => {
        const these = rest.filter(p => p.k === k); if (!these.length) return;
        const s = el('section', 'gm-sec'); s.append(el('h2', '', name + ' '), list(these)); s.firstChild.append(el('small', '', String(these.length))); wrap.append(s);
      });
      const patch = rest.filter(p => p.k === 'patch');
      if (patch.length) {
        const d = el('details', 'gm-sec gm-patch'); const sm = el('summary'); sm.append(el('h2', '', 'Patch history '), el('span', 'gm-hint', plural(patch.length, 'dated piece') + ': tier lists, banners and patches, each stamped with the version it was written for'));
        sm.firstChild.append(el('small', '', String(patch.length)));
        d.append(sm, list(patch, true)); wrap.append(d);
      }
    }
    const back = el('p', 'gm-foot'); back.append(a('/games', '', '← All games'), ' · ', a('/posts/categories/archive', '', 'The full archive'));
    wrap.append(back);
    root.replaceChildren(wrap);
  }
})();
