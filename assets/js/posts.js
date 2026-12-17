/* Post listings: /posts, /posts/categories/<slug> and /posts/tags/<slug> are served by posts.html
   (same paths as the Wix blog, so old links keep working). The lists come from the site's own data (WIX.list in
   wix.js: post-data, search.json, games.json); only tag pages still ask Wix for their archive posts. */
(() => {
  const m = /^\/posts(?:\/(categories|tags|worlds)\/([^/]+))?\/?$/.exec(location.pathname) || [];
  const kind = m[1]; let slug = m[2] && decodeURIComponent(m[2]);
  const grid = document.getElementById('shelf-grid');
  const status = document.getElementById('status');
  const btn = document.getElementById('more-btn');
  const $ = id => document.getElementById(id);
  const BLURBS = {
    devlog: 'How the games get made: scenes, drafts, decisions.',
    studio: 'News and choices from Artache Creative Studio.',
    archive: "TZERØ's early issues, 2017 to 2026: guides, reviews and essays.",
    games: 'Every article about a game we play, newest first.',
  };
  const EMPTY = {
    devlog: 'No devlogs yet. The first one is being written: the tape is still rewinding.',
  };
  const PAGE = 24;
  let filter = {}, offset = 0, total = 0;

  // An address with no shelf behind it is not a page for search engines
  function noindex() {
    if (document.querySelector('meta[name="robots"]')) return;
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m);
  }
  function fail(msg) {
    grid.removeAttribute('aria-busy');
    status.hidden = false;
    status.textContent = msg;
    // (no links out to the old Wix journal any more: Nero, Nov 2026) the game rooms list every article from static data
    const a = document.createElement('a'); a.textContent = ' Find it in the game rooms →'; a.href = '/games';
    status.appendChild(a);
  }

  // A game world's shelf: the site's own articles that live in it (assets/worlds.json)
  function worldPage() {
    return WIX.ownPosts().then(all => {
      const posts = all.filter(p => TZW.of(p) === slug);
      grid.append(...posts.map(p => WIX.card(p)));
      grid.removeAttribute('aria-busy');
      window.TZ && TZ.bindTilt(grid);
      status.hidden = posts.length > 0;
      if (!posts.length) {
        status.textContent = 'No articles from this world yet. The gate is open, the first one is on its way. ';
        const a = document.createElement('a'); a.href = '/lab'; a.textContent = 'Meanwhile, try its toy in the Idea Lab →'; status.append(a);
      }
      btn.hidden = true;
    });
  }


  // The six (Nero, 17 Dec 2026, the Games page's "party of six"): one article per kind, the newest of each, numbered 1-6,
  // then the full list runs on below, open: the six feel complete and the rest is there to read
  const KINDS = [['anime', 'Anime'], ['essay', 'Essay'], ['patch', 'Banners & patches'], ['devlog', 'Devlog'], ['review', 'Review'], ['guide', 'Guide']];
  function six() {
    const sec = document.createElement('section'); sec.className = 'art-six'; sec.setAttribute('aria-labelledby', 'six-h');
    const h = document.createElement('h2'); h.id = 'six-h'; h.textContent = 'Six to read';
    const sub = document.createElement('p'); sub.textContent = 'The newest of each kind of article, numbered 1 to 6.';
    const g = document.createElement('div'); g.className = 'grid art-six-grid';
    sec.append(h, sub, g);
    const head = document.querySelector('.shelf-head'); head.after(sec);
    const list = document.createElement('h2'); list.className = 'art-all-h'; list.textContent = 'All articles'; sec.after(list);
    Promise.all([WIX.allPosts(), fetch('/assets/games.json').then(r => r.json())]).then(([all, G]) => {
      const kind = {}, anime = new Set(((G.rooms.anime || {}).posts || []).map(p => p.s));
      Object.values(G.rooms).forEach(r => { if (!G.shelves.includes(r.key)) (r.posts || []).forEach(p => { kind[p.s] = kind[p.s] || p.k }) });
      const DEV = Object.keys(WIX.CATEGORIES).find(id => WIX.CATEGORIES[id].key === 'devlog');
      const of = p => (p.categoryIds || []).includes(DEV) ? 'devlog' : anime.has(p.slug) ? 'anime' : kind[p.slug] || '';
      const picks = KINDS.map(([k, label]) => { const p = all.find(x => of(x) === k); return p && [p, label] }).filter(Boolean)
        .sort((a, b) => String(b[0].firstPublishedDate || '').localeCompare(String(a[0].firstPublishedDate || '')));
      picks.forEach(([p, label], i) => {
        const c = WIX.card(p), box = document.createElement('div'); box.className = 'art-six-card';
        const tags = document.createElement('div'); tags.className = 'art-six-tags';
        const n = document.createElement('span'); n.className = 'gm-rank'; n.textContent = i + 1; n.setAttribute('aria-label', 'Number ' + (i + 1));
        const t = document.createElement('span'); t.className = 'art-kind'; t.textContent = label;
        tags.append(n, t); box.append(tags, c); g.append(box);
      });
      window.TZ && TZ.bindTilt(g);
      if (!picks.length) { sec.remove(); list.remove() }
    }).catch(() => { sec.remove(); list.remove() });
  }

  function page() {
    if (kind === 'worlds') return worldPage();
    btn.disabled = true;
    return WIX.list({ ...filter, offset, limit: PAGE }).then(({ posts, total: t }) => {
      total = t; offset += posts.length;
      grid.append(...posts.map(p => WIX.card(p)));
      grid.removeAttribute('aria-busy');
      window.TZ && TZ.bindTilt(grid);
      status.hidden = offset > 0;
      if (!offset) status.textContent = EMPTY[slug] || 'Nothing here yet.';
      btn.hidden = !posts.length || offset >= total;
      btn.disabled = false;
      btn.textContent = 'Load more (' + (total - offset) + ' left)';
    });
  }

  function show(label, kicker, sub, active) {
    $('shelf-title').textContent = label;
    $('shelf-kicker').textContent = kicker;
    $('shelf-sub').textContent = sub;
    document.title = label + ' · TZERØ';
    document.querySelectorAll('.shelf-tabs a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === active));
    const canon = document.createElement('link'); canon.rel = 'canonical'; canon.href = 'https://tzero.live' + location.pathname.replace(/\/$/, '');
    document.head.appendChild(canon);
    if (kind) {
      const nav = $('crumbs'), s = document.createElement('span'), b = document.createElement('span');
      s.textContent = '/'; b.textContent = label; nav.append(s, b);
    }
  }

  btn.onclick = () => page().catch(() => { btn.disabled = false; btn.textContent = 'Try again' });

  const find = kind === 'categories' && slug === 'games' ? Promise.resolve({ games: true, label: 'Games' })
    : kind === 'categories' ? WIX.categoryBySlug(slug) : kind === 'tags' ? WIX.tagBySlug(slug)
    : kind === 'worlds' ? (window.TZW ? TZW.ready.then(reg => { // a renamed world keeps its key in the code and lives at its home address (DeadenD -> LimOut: Lost Memories, 12 Dec 2026)
        if (!reg[slug]) slug = Object.keys(reg).find(k => reg[k].home === '/posts/worlds/' + slug) || slug; return reg }).then(reg => reg[slug] && !reg[slug].hidden ? { label: reg[slug].name, world: reg[slug] } : null) : Promise.resolve(null))
    : Promise.resolve(null);
  // Article counts on the tabs (underline + counts, Nero 17 Dec 2026)
  document.querySelectorAll('.shelf-tabs a').forEach(a => {
    const h = a.getAttribute('href'), k = (/\/posts\/categories\/([^/]+)$/.exec(h) || [])[1];
    const q = !k ? Promise.resolve({}) : k === 'games' ? Promise.resolve({ games: true }) : WIX.categoryBySlug(k).then(c => c ? { category: c.id } : null);
    q.then(f => f && WIX.list({ ...f, limit: 0 })).then(r => { if (r && r.total) { const s = document.createElement('sup'); s.textContent = r.total; a.append(s) } }).catch(() => {});
  });
  find.then(found => {
    if (kind && !found) throw new Error('missing');
    if (found && found.games) { filter = { games: true }; show('Games', 'Section', BLURBS.games, '/posts/categories/games') }
    else if (kind === 'categories') { filter = { category: found.id }; show(found.label, 'Section', BLURBS[slug] || 'Posts in ' + found.label + '.', '/posts/categories/' + slug) }
    else if (kind === 'worlds') { TZW.enter(slug); show(found.label, 'World · ' + found.world.code, found.world.tagline, '') }
    else if (kind === 'tags') { filter = { tag: found.id }; show('#' + found.label, 'Tag', 'Posts tagged ' + found.label + '.', '') }
    else { show('Articles', 'The journal', 'Everything in TZERØ, newest first.', '/posts'); six() }
    return page();
  }).catch(e => {
    if (e && e.message === 'missing') { noindex(); document.title = 'Not here · TZERØ'; return fail('There is no shelf by that name.') }
    fail(kind ? "This shelf didn't load. Try again in a minute." : "The articles didn't load. Try again in a minute.");
  });
})();
