/* /channel: Nero's YouTube channel (Nero, 5 Dec 2026).
   "Now": the games the journal's rooms mark as playing or coming soon, and the newest video articles.
   "Switch to the past": the games we used to cover (rooms marked left), with a time-travel transition, and why coverage changed.
   Data: /assets/games.json only (tools/build-games.mjs). A video article is a post whose card picture is its YouTube
   thumbnail (Nero's own videos, Licensing LIC-052); game pictures are publisher key art from the rooms (LIC-041).
   The headings and the "why" text are static HTML in channel.html, so they stay readable and editable in /admin/pages. */
(() => {
  const $ = id => document.getElementById(id);
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e };
  const STATUS = { playing: 'Playing', upcoming: 'Coming soon', left: 'Left' };
  const isVideo = p => /ytimg\.com\/vi\//.test(p.i || '');
  const vidId = p => ((p.i || '').match(/\/vi\/([\w-]{11})\//) || [])[1];
  const year = d => +(d || '').slice(0, 4);
  const fmt = d => { try { return new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) } catch (e) { return d } };

  function card(r, era) {
    const vids = r.posts.filter(isVideo), a = el('a', 'ch-card');
    a.href = '/games/' + encodeURIComponent(r.key);
    if (r.accent) a.style.setProperty('--acc', r.accent);
    const fig = el('span', 'ch-art'), img = el('img');
    img.src = r.art && r.art.src || ''; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
    fig.append(img);
    const body = el('span', 'ch-body');
    body.append(el('span', 'ch-name', r.name));
    if (r.maker) body.append(el('span', 'ch-maker', r.maker));
    const meta = el('span', 'ch-meta');
    if (era === 'now') meta.append(el('span', 'ch-chip s-' + r.status, STATUS[r.status] || r.status));
    if (vids.length) meta.append(el('span', 'ch-count', vids.length + (vids.length === 1 ? ' video' : ' videos')));
    else if (r.count) meta.append(el('span', 'ch-count', r.count + (r.count === 1 ? ' article' : ' articles')));
    // in the past, the years of the videos (or of the articles when there were no videos)
    const ys = (vids.length ? vids : r.posts).map(p => year(p.d)).filter(Boolean);
    if (era === 'past' && ys.length) { const lo = Math.min(...ys), hi = Math.max(...ys); meta.append(el('span', 'ch-count', lo === hi ? String(lo) : lo + '–' + hi)) }
    body.append(meta);
    a.append(fig, body);
    const q = era === 'now' && ASKS[r.key];
    if (!q) return a;
    const cell = el('div', 'ch-cell'); cell.append(a, ask(q, 'ch-ask ch-ask-sm'));
    return cell;
  }

  // an add-on question for one game (Nero, 7 Dec 2026: questions per game, not one per season)
  let ASKS = {};
  function ask(q, cls) {
    const box = el('div', cls), t = el('p', 'ch-ask-q');
    t.append(el('span', 'ch-ask-k', 'We ask'), document.createTextNode(q.q)); box.append(t);
    if (q.article) { const l = el('a', 'ch-ask-go', 'Read our take →'); l.href = '/post/' + encodeURIComponent(q.article); l.setAttribute('aria-label', 'Read our take: ' + q.q); box.append(l) }
    return box;
  }

  const fmtLong = d => { try { return new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) } catch (e) { return d } };
  const fmtMonth = m => { try { return new Date(m + '-15T12:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) } catch (e) { return m } };
  const thumbUrl = id => 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';
  const postPic = (G, slug) => { for (const r of Object.values(G.rooms)) { const p = r.posts.find(x => x.s === slug); if (p) return [p, r] } return [null, null] };

  // the slice on top: the game in focus, with its add-on question when it has one (Nero, 7 Dec 2026)
  function slice(G, C) {
    const box = $('ch-slice'), r = G.rooms[C.hero.room]; if (!r) { box.hidden = true; return }
    const pl = C.playlists.find(p => p.room === r.key);
    // one card: the game on its art, and under it (same card) the question we are asking this season
    const card = el('div', 'ch-hero-card'); if (r.accent) card.style.setProperty('--acc', r.accent);
    const h = el('div', 'ch-hero');
    const bg = el('img', 'ch-hero-bg'); bg.src = r.art.src; bg.alt = ''; bg.decoding = 'async';
    const tx = el('div', 'ch-hero-in');
    const name = el('a', 'ch-hero-name', r.name); name.href = '/games/' + encodeURIComponent(r.key);
    tx.append(el('span', 'ch-kick', 'Our focus right now'), name, el('span', 'ch-hero-line', C.hero.line || r.take || ''));
    const meta = el('span', 'ch-hero-meta'); if (r.maker) meta.append(el('span', '', r.maker));
    if (pl) meta.append(el('span', '', pl.videos.length + (pl.videos.length === 1 ? ' video' : ' videos') + ' · playlist updated ' + fmtLong(pl.updated)));
    const go = el('a', 'ch-go', 'Open its room →'); go.href = name.href; go.setAttribute('aria-label', 'Open the ' + r.name + ' room');
    const links = el('span', 'ch-hero-links'); links.append(go);
    if (pl && pl.id) { const y = el('a', 'ch-go', 'Watch the playlist ↗'); y.href = 'https://www.youtube.com/playlist?list=' + encodeURIComponent(pl.id); y.target = '_blank'; y.rel = 'noopener'; y.setAttribute('aria-label', 'Watch the ' + r.name + ' playlist on YouTube (opens a new tab)'); links.append(y) }
    tx.append(meta, links);
    h.append(bg, tx); card.append(h);
    if (ASKS[r.key]) card.append(ask(ASKS[r.key], 'ch-ask'));
    box.append(card); box.classList.add('solo');
  }

  // one playlist as a shelf that scrolls sideways; arrow buttons for those who don't swipe
  function shelf(p, G, first) {
    const sec = el('section', 'ch-shelf' + (first ? ' fresh' : '')), hid = 'pl-' + Math.random().toString(36).slice(2, 8);
    sec.setAttribute('aria-labelledby', hid);
    const head = el('div', 'ch-shelf-h'), h = el('h4', '', p.name); h.id = hid;
    head.append(h);
    if (first) head.append(el('span', 'ch-fresh', 'Just updated'));
    head.append(el('span', 'ch-shelf-meta', p.videos.length + (p.videos.length === 1 ? ' video' : ' videos') + ' · updated ' + fmtLong(p.updated)));
    if (p.room && G.rooms[p.room]) { const l = el('a', 'ch-shelf-room', 'Game room →'); l.href = '/games/' + encodeURIComponent(p.room); head.append(l) }
    if (p.id || p.uploads) { const y = el('a', 'ch-shelf-room', (p.id ? 'Playlist' : 'All videos') + ' on YouTube ↗'); y.href = p.id ? 'https://www.youtube.com/playlist?list=' + encodeURIComponent(p.id) : 'https://www.youtube.com/channel/UCbpaVOsE4ORCj_NWuNYx7mg/videos'; y.target = '_blank'; y.rel = 'noopener'; y.setAttribute('aria-label', p.name + (p.id ? ' playlist' : '') + ' on YouTube (opens a new tab)'); head.append(y) }
    const row = el('ul', 'ch-row');
    p.videos.forEach(v => {
      const li = el('li'), a = el('a', 'ch-vid');
      if (v.a) a.href = '/post/' + encodeURIComponent(v.a); else { a.href = 'https://www.youtube.com/watch?v=' + v.id; a.rel = 'noopener'; a.target = '_blank' }
      const fig = el('span', 'ch-thumb'), img = el('img'); img.src = thumbUrl(v.id); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; fig.append(img);
      const b = el('span', 'ch-body');
      if (v.fresh) b.append(el('span', 'ch-new', 'New'));
      if (p.mixed) b.append(el('span', 'ch-pl', v.list));
      b.append(el('span', 'ch-name', v.t), el('span', 'ch-maker', (v.d ? fmt(v.d) : v.about ? 'around ' + fmtMonth(v.about) : '') + (v.a ? ' · article' : ' · on YouTube ↗')));
      if (!v.a) a.setAttribute('aria-label', v.t + ' (opens YouTube in a new tab)');
      a.append(fig, b); li.append(a); row.append(li);
    });
    const nav = el('div', 'ch-arrows');
    [['‹', -1, 'Earlier videos in ' + p.name], ['›', 1, 'More videos in ' + p.name]].forEach(([s, dir, label]) => {
      const bt = el('button', 'ch-arrow', s); bt.type = 'button'; bt.setAttribute('aria-label', label);
      bt.onclick = () => row.scrollBy({ left: dir * row.clientWidth * .85, behavior: calm() ? 'auto' : 'smooth' }); nav.append(bt) });
    head.append(nav);
    sec.append(head, row);
    return sec;
  }

  // playlists with 3 or more videos get a shelf each, newest-updated first; small ones share one shelf at the end, each
  // card naming its playlist; a video already shown higher up is not repeated
  function shelves(list, G, fresh) {
    const seen = new Set(), out = [], small = [];
    list.forEach(p => {
      const vids = p.videos.filter(v => !seen.has(v.id)); if (!vids.length) return;
      vids.forEach(v => seen.add(v.id));
      if (vids.length >= 3 || p.uploads) out.push(shelf({ ...p, videos: vids }, G, fresh && !out.length));
      else vids.forEach(v => small.push({ ...v, list: p.name }));
    });
    if (small.length) out.push(shelf({ name: 'More playlists', updated: list.map(p => p.updated).sort().pop(), videos: small, mixed: true }, G, false));
    return out;
  }

  function draw(G, C) {
    ASKS = (C && C.asks) || {};
    const rooms = Object.values(G.rooms).filter(r => !r.ours && r.genre && r.art && r.art.src);
    const vidsOf = r => r.posts.filter(isVideo).length;
    const past = rooms.filter(r => r.status === 'left').sort((a, b) => vidsOf(b) - vidsOf(a) || b.count - a.count || a.name.localeCompare(b.name));
    if (C) {
      slice(G, C);
      const six = C.featured.map(k => G.rooms[k]).filter(Boolean);
      const ng = $('ch-now-grid'); ng.replaceChildren(...six.map(r => card(r, 'now'))); ng.removeAttribute('aria-busy');
      $('ch-shelves').replaceChildren(...shelves(C.playlists.filter(p => p.era === 'now'), G, true));
      $('ch-past-shelves').replaceChildren(...shelves(C.playlists.filter(p => p.era === 'past'), G, false));
    }
    $('ch-past-grid').replaceChildren(...past.map(r => card(r, 'past')));
    const all = [];
    Object.values(G.rooms).forEach(r => r.posts.forEach(p => { if (isVideo(p)) all.push(p) }));
    const old = all.filter(p => year(p.d) < 2026);
    if (old.length) { const ys = old.map(p => year(p.d)), lo = Math.min(...ys), hi = Math.max(...ys); $('ch-stamp').textContent = (lo === hi ? lo : lo + ' to ' + hi) + ' · ' + old.length + ' videos' }
  }

  // ---------- the switch: a short trip through time ----------
  const root = document.documentElement, main = $('ch'), btn = $('ch-switch');
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.dataset.motion === '2';
  let busy = false;
  function set(era, focus) {
    main.dataset.era = era;
    $('ch-now').hidden = era !== 'now'; $('ch-past').hidden = era !== 'past';
    btn.setAttribute('aria-pressed', String(era === 'past'));
    btn.querySelector('.ch-switch-txt').textContent = era === 'past' ? 'Back to now' : 'Switch to the past';
    $('ch-live').textContent = era === 'past' ? 'Showing the past: the games we used to cover.' : 'Showing now: the games we cover today.';
    if (focus) $(era === 'past' ? 'ch-past-h' : 'ch-now-h').focus({ preventScroll: true });
  }
  function travel(to) {
    if (busy) return;
    const from = main.dataset.era; if (from === to) return;
    const push = () => { try { history.replaceState(null, '', to === 'past' ? '#past' : location.pathname) } catch (e) {} };
    if (calm()) { set(to, true); push(); return }
    busy = true;
    const stamp = $('ch-stamp').textContent.match(/\d{4}/), target = to === 'past' ? (stamp ? +stamp[0] : 2024) : new Date().getFullYear();
    const start = to === 'past' ? new Date().getFullYear() : (stamp ? +stamp[0] : 2024);
    const ov = el('div', 'ch-warp ' + (to === 'past' ? 'to-past' : 'to-now')); ov.setAttribute('aria-hidden', 'true');
    const yr = el('span', 'ch-warp-year', String(start)), lab = el('span', 'ch-warp-label', to === 'past' ? 'Rewinding' : 'Back to now');
    ov.append(el('span', 'ch-warp-rings'), lab, yr);
    document.body.append(ov);
    requestAnimationFrame(() => ov.classList.add('on'));
    const t0 = performance.now(), dur = 700;
    const tick = t => { const k = Math.min(1, (t - t0) / dur); yr.textContent = String(Math.round(start + (target - start) * k)); if (k < 1) requestAnimationFrame(tick) };
    requestAnimationFrame(tick);
    setTimeout(() => { set(to, false); window.scrollTo({ top: 0 }); ov.classList.add('out') }, 800);
    setTimeout(() => { ov.remove(); busy = false; $(to === 'past' ? 'ch-past-h' : 'ch-now-h').focus({ preventScroll: true }); push() }, 1250);
  }
  btn.addEventListener('click', () => travel(main.dataset.era === 'past' ? 'now' : 'past'));
  if (location.hash === '#past') set('past', false);

  const get = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
  // the daily check (/api/channel): videos newer than the last build join their playlists, and a playlist that got a new
  // video moves up (it is sorted by its newest video's date); a new video has no article yet, so it opens on YouTube
  function merge(C, F) {
    if (!C || !F || !Array.isArray(F.playlists)) return C;
    F.playlists.forEach(f => {
      const p = C.playlists.find(x => x.id === f.id || x.name === f.name); if (!p) return;
      const have = new Set(p.videos.map(v => v.id));
      const add = f.videos.filter(v => !have.has(v.id)).map(v => ({ id: v.id, t: v.t, d: v.d, about: null, a: null, fresh: true }));
      // dates from the feed are exact: they replace the build's month guesses
      p.videos.forEach(v => { const x = f.videos.find(y => y.id === v.id); if (x && !v.d) { v.d = x.d; v.about = null } });
      p.videos = add.concat(p.videos).sort((a, b) => (b.d || b.about || '').localeCompare(a.d || a.about || ''));
      if (add.length) { const newest = add.map(v => v.d).sort().pop(); if (newest > p.updated) p.updated = newest }
    });
    // uploads that sit in no playlist get their own shelf, so no new video is missed
    if (Array.isArray(F.uploads)) {
      const inAny = new Set(C.playlists.flatMap(p => p.videos.map(v => v.id)));
      const loose = F.uploads.filter(v => v && v.id && !inAny.has(v.id)).map(v => ({ id: v.id, t: v.t, d: v.d, about: null, a: null, fresh: true }));
      if (loose.length) C.playlists.push({ name: 'New on the channel', id: null, room: null, era: 'now', updated: loose.map(v => v.d).sort().pop(), videos: loose, uploads: true });
    }
    C.playlists.sort((a, b) => b.updated.localeCompare(a.updated));
    C.checked = F.checked;
    return C;
  }
  Promise.all([get('/assets/games.json'), get('/assets/channel.json'), get('/api/channel')]).then(([G, C, F]) => {
    if (G && G.rooms) return draw(G, merge(C, F));
    $('ch-now-grid').replaceChildren(el('p', 'post-status', "The game rooms didn't load. Try again in a moment, or open "));
    const p = $('ch-now-grid').firstChild, l = el('a', '', 'Games'); l.href = '/games'; p.append(l, '.');
  });
})();
