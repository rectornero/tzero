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
    a.href = r.home && !r.home.startsWith('/posts/worlds/') ? r.home : '/games/' + encodeURIComponent(r.key);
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
    return a;
  }

  function video(p, room) {
    const a = el('a', 'ch-vid'); a.href = '/post/' + encodeURIComponent(p.s);
    const fig = el('span', 'ch-thumb'), img = el('img'), id = vidId(p);
    img.src = 'https://i.ytimg.com/vi/' + id + '/maxresdefault.jpg'; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
    // older uploads have no full-size thumbnail: YouTube then serves a 120 px grey picture or an error
    img.onload = () => { if (img.naturalWidth && img.naturalWidth < 200) img.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' };
    img.onerror = () => { img.onerror = null; img.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' };
    fig.append(img);
    const body = el('span', 'ch-body');
    body.append(el('span', 'ch-name', p.t), el('span', 'ch-maker', (room ? room.name + ' · ' : '') + fmt(p.d)));
    a.append(fig, body);
    return a;
  }

  function draw(G) {
    const rooms = Object.values(G.rooms).filter(r => !r.ours && r.genre && r.art && r.art.src);
    const vidsOf = r => r.posts.filter(isVideo).length;
    const now = rooms.filter(r => r.status === 'playing' || r.status === 'upcoming')
      .sort((a, b) => (a.status === 'upcoming') - (b.status === 'upcoming') || vidsOf(b) - vidsOf(a) || b.count - a.count || a.name.localeCompare(b.name));
    const past = rooms.filter(r => r.status === 'left')
      .sort((a, b) => vidsOf(b) - vidsOf(a) || b.count - a.count || a.name.localeCompare(b.name));
    const ng = $('ch-now-grid'); ng.replaceChildren(...now.map(r => card(r, 'now'))); ng.removeAttribute('aria-busy');
    $('ch-past-grid').replaceChildren(...past.map(r => card(r, 'past')));
    // every video article, newest first, with the room it belongs to
    const all = [];
    Object.values(G.rooms).forEach(r => r.posts.forEach(p => { if (isVideo(p)) all.push([p, r.genre ? r : null]) }));
    const seen = new Set(), vids = all.sort((a, b) => b[0].d.localeCompare(a[0].d)).filter(([p]) => !seen.has(p.s) && seen.add(p.s));
    $('ch-vids').replaceChildren(...vids.slice(0, 4).map(([p, r]) => video(p, r)));
    // the past's years and size, from the data
    const old = vids.filter(([p]) => year(p.d) < 2026);
    if (old.length) {
      const ys = old.map(([p]) => year(p.d)), lo = Math.min(...ys), hi = Math.max(...ys);
      $('ch-stamp').textContent = (lo === hi ? lo : lo + ' to ' + hi) + ' · ' + old.length + ' videos';
    }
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

  fetch('/assets/games.json').then(r => r.ok ? r.json() : null).catch(() => null).then(G => {
    if (G && G.rooms) return draw(G);
    $('ch-now-grid').replaceChildren(el('p', 'post-status', "The game rooms didn't load. Try again in a moment, or open "));
    const p = $('ch-now-grid').firstChild, l = el('a', '', 'Games'); l.href = '/games'; p.append(l, '.');
  });
})();
