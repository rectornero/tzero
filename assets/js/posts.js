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
    gacha: 'Gacha games: guides, reviews, news and long reads.',
    rpg: 'Traditional RPGs: reviews and long reads.',
    anime: 'Anime where the story matters: reviews and long reads.',
  };
  // Sections drawn from the site's own data (Nero, 30 Dec 2026): /posts/categories/<key>
  const SECTIONS = { gacha: 'Gacha', rpg: 'RPGs', anime: 'Anime' };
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


  // Nero's twelve (17 Dec 2026, ranked by him on a call, like the Games page): six on the front, numbered 1-6; on computers
  // one button flips them to 7-12, on phones the second six are their own swipe row. The full list runs on below, open.
  const TOP = ['mawaru-penguindrum-review', 'quitting-gacha', 'how-striving-for-beauty-led-me-astray', 'madoka-walpurgisnacht-rising-worst-film-best-ending',
    '10-reasons-why-zzz-is-now-my-favorite-gacha', 'from-zerø'];
  const MORE = ['the-endless-endgame-paradox', 'consulting-firms-identity-persona-5', 'suzume-closes-every-door',
    'pokemon-champions-didnt-kill-the-gamble-it-killed-the-wait', 'starchasers-studio-notes-the-art-wave', 'petit-planet-banners-what-an-outfit-costs'];
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
  function six() {
    const sec = mk('section', 'art-six'); sec.setAttribute('aria-labelledby', 'six-h');
    const head = mk('div', 'art-six-head'), h = mk('h2', '', 'Nero\'s six'); h.id = 'six-h';
    const sub = mk('p', '', 'His favourite articles, ranked.');
    head.append(h, sub);
    const g = mk('div', 'grid art-six-grid'), row = mk('div', 'grid art-six-grid art-more-row');
    const moreH = mk('h3', 'art-more-h', 'And six more, 7 to 12');
    sec.append(head, g, moreH, row);
    document.querySelector('.shelf-head').after(sec);
    const list = mk('h2', 'art-all-h', 'All articles'); sec.after(list);
    WIX.allPosts().then(all => {
      const by = Object.fromEntries(all.map(p => [p.slug, p]));
      const ranked = (p, n) => { const box = mk('div', 'art-six-card'), tags = mk('div', 'art-six-tags'), r = mk('span', 'art-rank rk'); r.dataset.rk = n; r.innerHTML = '<i aria-hidden="true"></i>' + n;
        r.setAttribute('aria-label', 'Number ' + n); tags.append(r); box.append(tags, WIX.card(p)); return box };
      const fronts = TOP.map(s => by[s]), backs = MORE.map(s => by[s]);
      const pairs = [];
      fronts.forEach((p, i) => { if (!p) return;
        const slot = mk('div', 'art-flip'), inner = mk('div', 'art-flip-in'), f = mk('div', 'art-face art-front'); f.append(ranked(p, i + 1)); inner.append(f);
        if (backs[i]) { const b = mk('div', 'art-face art-back'); b.append(ranked(backs[i], i + 7)); b.inert = true; inner.append(b); pairs.push([f, b]) }
        slot.append(inner); g.append(slot) });
      backs.forEach((p, i) => p && row.append(ranked(p, i + 7)));
      if (pairs.length) {
        const btn = mk('button', 'art-flipbtn', '↻ Runner-ups'); btn.type = 'button'; btn.setAttribute('aria-pressed', 'false');
        btn.addEventListener('click', () => { const on = !g.classList.contains('is-flipped'); g.classList.toggle('is-flipped', on); btn.setAttribute('aria-pressed', String(on));
          btn.textContent = on ? '↻ Leading spots' : '↻ Runner-ups'; pairs.forEach(([f, b]) => { f.inert = on; b.inert = !on }) });
        // right beside the heading, where it is seen (Nero, 17 Dec 2026 19:35)
        (head.querySelector('h2') || head.firstChild).after(btn);
      }
      window.TZ && TZ.bindTilt(sec);
      if (!g.children.length) { sec.remove(); list.remove() }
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
    : kind === 'categories' && SECTIONS[slug] ? Promise.resolve({ section: slug, label: SECTIONS[slug] })
    : kind === 'categories' ? WIX.categoryBySlug(slug) : kind === 'tags' ? WIX.tagBySlug(slug)
    : kind === 'worlds' ? (window.TZW ? TZW.ready.then(reg => { // a renamed world keeps its key in the code and lives at its home address (DeadenD -> LimOut: Lost Memories, 12 Dec 2026)
        if (!reg[slug]) slug = Object.keys(reg).find(k => reg[k].home === '/posts/worlds/' + slug) || slug; return reg }).then(reg => reg[slug] && !reg[slug].hidden ? { label: reg[slug].name, world: reg[slug] } : null) : Promise.resolve(null))
    : Promise.resolve(null);
  // Article counts on the tabs (underline + counts, Nero 17 Dec 2026)
  document.querySelectorAll('.shelf-tabs a').forEach(a => {
    const h = a.getAttribute('href'), k = (/\/posts\/categories\/([^/]+)$/.exec(h) || [])[1];
    const q = !k ? Promise.resolve({}) : k === 'games' ? Promise.resolve({ games: true }) : SECTIONS[k] ? Promise.resolve({ section: k }) : WIX.categoryBySlug(k).then(c => c ? { category: c.id } : null);
    q.then(f => f && WIX.list({ ...f, limit: 0 })).then(r => { if (r && r.total) { const s = document.createElement('sup'); s.textContent = r.total; a.append(s) } }).catch(() => {});
  });
  find.then(found => {
    if (kind && !found) throw new Error('missing');
    if (found && found.games) { filter = { games: true }; show('Games', 'Section', BLURBS.games, '/posts/categories/games') }
    else if (found && found.section) { filter = { section: found.section }; show(found.label, 'Section', BLURBS[found.section], '/posts/categories/' + found.section) }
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
