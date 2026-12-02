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
      const i = el('img'); i.src = r.art.src; i.alt = r.name; i.loading = 'lazy'; if (r.art.fit) i.style.objectFit = r.art.fit; if (r.art.pos) i.style.objectPosition = r.art.pos; if (r.art.bg) f.style.background = r.art.bg; f.append(i);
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
  // The Freedom meter shows its score alone: the radar was pretty but hard to read (Nero, round 5), and stars are for fun,
  // not freedom; the method itself is being reworked in its own thread. The game's page lists the nine criteria.
  function meter(r, ng, big) {
    const m = ng.meter, box = el('div', 'gm-meter' + (big ? ' big' : ''));
    if (big) box.id = 'meter'; // "Then and now" notes on old articles link to /games/<key>#meter
    box.append(el('span', 'gm-label', 'Freedom meter' + (big && m && m.asOf ? ' · ' + month(m.asOf) : '')));
    if (m && m.score != null) {
      const sc = el('span', 'gm-score'); sc.append(el('b', '', String(m.score)), el('small', '', '/100'));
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
    // our own games are the highlighted ones: inverted, on a deep blue (Nero, 2 Dec 2026, as on the old Wix shelf; deep blue in round 5)
    const c = a('/games/' + r.key, 'gm-card' + (r.ours ? ' ours hl' : '')); c.style.setProperty('--acc', r.accent || 'var(--red)'); c.dataset.say = 'world';
    if (g && g.color) c.style.setProperty('--gc', g.color);
    // the title sits over the bottom of the card's art on a dark band (rounds 5-6); our highlighted cards also carry their
    // own art, blurred and dark, under the body (style check: a flat navy read as "bad")
    if (r.ours && r.art && r.art.src) c.style.setProperty('--art', 'url("' + r.art.src + '")');
    // round 7: the title and the developer sit inside the picture's own bottom edge, so the band meets the white body exactly
    const fig = art(r), cap = el('div', 'gm-cap');
    cap.append(el('h3', 'gm-title', r.name)); if (r.maker) cap.append(el('p', 'gm-dev', r.maker));
    fig.append(cap); c.append(fig);
    const body = el('div', 'gm-body');
    const top = el('div', 'gm-top');
    if (r.ours) top.append(el('span', 'gm-ours', '★ Artache'));
    top.append(el('span', 'gm-status s-' + r.status, STATUS[r.status] || r.status));
    body.append(top);
    // three stats on the card (Nero, 2 Dec 2026: "a list of three stats"); the full readings go to the game's Analysis section
    // once the new rating model lands. Fun stars join only when Nero has rated a game: no empty stars.
    const st = el('dl', 'gm-stat3'), stat = (k, v, small) => { const d = el('div'); const dd = el('dd'); dd.append(v); if (small) dd.append(el('small', '', small)); d.append(el('dt', '', k), dd); st.append(d) };
    const m = ng.meter;
    if (m && m.score != null) stat('Freedom', String(m.score), '/100'); else stat('Freedom', r.ours ? 'ours' : 'soon');
    stat('Articles', String(r.count || 0));
    stat('Years', !r.years ? 'new' : r.years[0] === r.years[1] ? String(r.years[0]) : r.years[0] + '–' + String(r.years[1]).slice(2));
    body.append(st);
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
    // the owner part of a key-art credit ("© HoYoverse · Steam store key art" -> "© HoYoverse"); our own art needs none
    const owner = r => r.art && r.art.credit && !r.ours && /^©/.test(r.art.credit) ? r.art.credit.split(' · ')[0] : '';
    const allOwners = new Set();
    G.genres.forEach(g => {
      const rooms = Object.values(G.rooms).filter(r => r.genre === g.key).sort((x, y) => (y.count - x.count) || x.name.localeCompare(y.name));
      if (!rooms.length) return;
      const s = el('section', 'gm-genre'); s.id = g.key; if (g.color) s.style.setProperty('--gc', g.color);
      // the genre stripe: its colour and emblem, then the name, the line and the count
      const h = el('div', 'gm-gh'), tx = el('div', 'gm-ght'); tx.append(el('h2', '', g.name), el('p', '', g.blurb));
      // round 6: the stripe carries the genre's own key art behind a tinted veil (flat bands read bland or loud in the style check)
      const pics = rooms.filter(r => r.art && r.art.src && r.art.fit !== 'contain' && r.art.strip !== false).slice(0, 3); // strip:false = art with a big logo block
      if (pics.length) { const strip = el('div', 'gm-gh-art'); strip.setAttribute('aria-hidden', 'true'); pics.forEach(r => { const i = el('img'); i.src = r.art.src; i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; if (r.art.pos) i.style.objectPosition = r.art.pos; strip.append(i) }); h.append(strip) }
      const kick = el('span', 'gm-kick', (g.tag || '') + ' · ' + plural(rooms.length, 'game'));
      tx.prepend(kick);
      h.append(emblem(g), tx);
      const grid = el('div', 'gm-grid'), n = rooms.length; grid.style.setProperty('--cols', n <= 4 ? n : (n % 4 === 0 || n % 4 === 3) ? 4 : 3); rooms.forEach(r => grid.append(card(r, NG[r.key] || {}, g)));
      // the stripe's pictures are publishers' key art: credit them right under it (Licensing, LIC-039/041)
      const owners = [...new Set(pics.map(r => owner(r)).filter(Boolean))];
      const cr = owners.length ? el('p', 'gm-gh-credit', 'Stripe art: ' + owners.join(' · ')) : null;
      s.append(...[h, cr, grid].filter(Boolean)); parts.push(s);
      rooms.forEach(r => { const o = owner(r); if (o) allOwners.add(o) });
    });
    // every publisher whose key art appears on this page, at its foot (Licensing): each room credits and links its source
    if (allOwners.size) { const f = el('p', 'gm-credits'); f.append(el('b', '', 'Art credits. '), [...allOwners].join(' · ') + '. Key art belongs to each game\'s publisher; every game\'s room names its source.'); parts.push(f) }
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
