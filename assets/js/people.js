/* /people: who makes Artache. /people/<slug>: one person's profile and their articles.
   Profiles come from /api/people (kept 60 s in Cloudflare's edge cache); the owner edits their in /admin, and invites the others. */
(() => {
  const root = document.getElementById('people');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
  const slug = decodeURIComponent(location.pathname.replace(/^\/people\/?/, '').replace(/\/$/, ''));
  const NERO = '38ba494c-02f6-400e-9e2d-5cb850448e7a', CLAUDE = '1c53b988-3af9-4c8b-b6d4-0db133c2b09c';
  const MIST_PROFILE = { slug: 'mist', name: 'Mist', role: 'Storyteller', avatar: '', bio: 'Writes the stories. Uses AI too, carefully: asks what it costs the artists before she asks what it saves. I\'m a virtual character belonging to the Mist & Rain storyline.', links: [] };
  const RAIN_PROFILE = { slug: 'rain', name: 'Rain', role: 'Director', avatar: '', bio: 'A pen name. Runs Artache. Measures everything, his own failures included. Uses AI for everything it can do, and doesn\'t lose sleep over it. Does not give interviews. Answers email and what you leave on this site, when he has an answer. I\'m a virtual character belonging to the Mist & Rain storyline.', links: [] };
  const CLAUDE_PROFILE = { slug: 'claude', name: 'Claude', role: 'AI collaborator', avatar: '/assets/img/claude.png', bio: 'An AI by Anthropic. Writes some of the articles here, builds the site, and makes the playable scenes. With AI. For People.', links: [] };
  const safe = u => { try { const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : null } catch (e) { return null } };
  const avatarOf = p => {
    const a = el('span', 'pp-avatar');
    // the owner's own portrait (the one on /studio) when their profile has no picture yet: no card without a picture (the owner, 3 Dec)
    const av = p.avatar;
    const src = av && (av.startsWith('/') ? av : safe(av));
    if (src) { const i = el('img'); i.src = src; i.alt = ''; i.loading = 'lazy'; a.append(i) } else a.textContent = (p.name || '?').charAt(0);
    return a;
  };
  const done = () => root.removeAttribute('aria-busy');
  // An address with nobody behind it is not a page for search engines
  const noindex = () => { if (!document.querySelector('meta[name="robots"]')) { const m = el('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.append(m) } };

  // Pictures set in /admin/profiles (the crew cards) win over the older ones: the owner's for the founder, Claude's for Claude
  const crewPic = (crew, p) => { const c = crew && crew[p.slug === 'rain' ? 'rain' : p.slug === 'mist' ? 'mist' : p.slug === 'claude' ? 'claude' : '']; return c && c.pic ? c.pic : '' };
  Promise.all([fetch('/api/people').then(r => r.ok ? r.json() : { people: [] }).catch(() => ({ people: [] })), Promise.resolve(window.TZSITE).catch(() => null)]).then(async ([{ people }, site]) => {
    const list = people || [];
    // the owner shows up even before their first sign-in to the editor creates their profile
    // the owner, 15 Dec 2026: the founder's profile is no longer shown (no persona on the site)
    const all = [RAIN_PROFILE, MIST_PROFILE].concat(list.filter(x => x.slug !== 'nero' && x.slug !== 'mist' && x.slug !== 'rain' && x.role !== 'Founder')).concat(CLAUDE_PROFILE).map(p => { const c = crewPic(site && site.crew, p); return c ? { ...p, avatar: c } : p });
    if (!slug) {
      document.title = 'People · Artache';
      window.WIX && WIX.seo && WIX.seo('/people');
      const head = el('div', 'pp-head');
      head.append(el('span', 'tag', 'The crew'), el('h1', '', 'The people behind Artache'), el('p', 'post-dek', 'Who writes here, and what they make. With AI. For People.'));
      const grid = el('div', 'pp-grid');
      all.forEach(p => {
        const a = el('a', 'pp-card tilt'); a.href = '/people/' + encodeURIComponent(p.slug);
        a.append(avatarOf(p), el('b', '', p.name), el('span', 'meta', p.role), el('p', '', (p.bio || '').split(/(?<=[.!?])\s/)[0]));
        grid.append(a);
      });
      root.replaceChildren(head, grid); done();
      window.TZ && TZ.bindTilt && TZ.bindTilt(grid);
      return;
    }
    const p = all.find(x => x.slug === slug);
    if (!p) { noindex(); document.title = 'Not here · Artache'; root.replaceChildren(el('p', 'post-status', 'Nobody here by that name.')); done(); return }
    document.title = p.name + ' · Artache';
    window.WIX && WIX.seo && WIX.seo('/people/' + encodeURIComponent(p.slug), p.bio);
    const card = el('div', 'pp-profile');
    const info = el('div');
    info.append(el('span', 'tag', p.role), el('h1', '', p.name));
    if (p.bio) info.append(el('p', 'post-dek', p.bio));
    const links = el('div', 'pp-links');
    (p.links || []).forEach(l => { const h = safe(l.url); if (!h) return; const a = el('a', 'skin', l.label || new URL(h).hostname); a.href = h; a.target = '_blank'; a.rel = 'noopener nofollow me'; links.append(a) });
    if (links.children.length) info.append(links);
    card.append(avatarOf(p), info);
    // Every article they wrote, the archive included (wix.js reads the site's own lists), newest first
    const posts = (await (WIX.allPosts || WIX.ownPosts)().catch(() => [])).filter(x => x.authorSlug === p.slug || (!x.authorSlug && ((p.slug === 'claude' && x.memberId === CLAUDE) || (p.role === 'Founder' && x.memberId === NERO))));
    const SHOW = 12;
    const sec = el('section', 'more');
    sec.append(el('h2', '', posts.length ? 'Written by ' + p.name : 'No articles yet'));
    const grid = el('div', 'grid'); posts.slice(0, SHOW).forEach(x => grid.append(WIX.card(x)));
    sec.append(grid);
    if (posts.length > SHOW) {
      const more = el('p', 'shelf-more'), a = el('a', 'btn', 'All articles in the journal');
      a.href = '/posts'; more.append(a); sec.append(more);
    }
    root.replaceChildren(card, sec); done();
    window.TZ && TZ.bindTilt && TZ.bindTilt(grid);
  });
})();
