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

  // All videos (Nero, 17 Dec 2026): the channel page works like Articles: his best twelve, then every video together,
  // newest first (assets/videos.json); each opens its article on the journal when there is one, else YouTube
  function draw(G) {
    const art = {};
    if (G && G.rooms) Object.values(G.rooms).forEach(r => (r.posts || []).forEach(p => { const v = vidId(p); if (v) art[v] = '/post/' + p.s }));
    return fetch('/assets/videos.json').then(r => r.json()).then(V => {
      const grid = $('ch-all-grid');
      grid.replaceChildren(...V.videos.map(([id, t]) => {
        const a = el('a', 'ch-avid'); a.href = art[id] || 'https://www.youtube.com/watch?v=' + id; if (!art[id]) { a.target = '_blank'; a.rel = 'noopener' }
        const fig = el('span', 'ch-thumb'), img = el('img'); img.src = 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg'; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; fig.append(img);
        const [name, game] = t.split(' | ');
        const body = el('span', 'ch-body'); body.append(el('span', 'ch-name', name)); if (game) body.append(el('span', 'ch-maker', game));
        a.append(fig, body); return a;
      }));
      grid.removeAttribute('aria-busy');
    }).catch(() => { $('ch-all-grid').replaceChildren(el('p', 'post-status', "The videos didn't load. Try again in a moment.")) });
  }

  // Nero's best videos (17 Dec 2026): his twelve, ranked on a call from the channel's view counts; 1-6 in front, a button flips
  // to 7-12 on computers, two swipe rows on phones. Views read from the public channel page that day (a snapshot, not live).
  const BEST = [['9acFZJDnVJo', 'My Greatest Mistake', 'Honkai: Star Rail', '2.1K'], ['KHZ1a6fMPqA', 'Herta E2 Powercreep: The Future', 'Honkai: Star Rail', '4.3K'],
    ['2K4cewBClbI', 'Meowchamp EX', 'Pokémon TCG Pocket', '1.9K'], ['PCKsqw65Nx8', 'Ultimate Guide: Nexus', 'Ash Echoes', '1.3K'],
    ['BqSZgwZKMVk', 'March 2024 Meta Account Building', 'Honkai: Star Rail', '3.7K'], ['7Y1Us0OBfcc', 'Overexplained Guide: Momo', 'Sword of Convallaria', '5.7K'],
    ['NRrSHRXC6mc', 'First Impressions & Early Review', 'Zenless Zone Zero', '2.1K'], ['gTxdnr56zI0', '1.0 Metagame Analysis', 'Zenless Zone Zero', '1.8K'],
    ['-286Ih2IeJk', 'Eidolon 1 & 2 Tierlist', 'Honkai: Star Rail', '2.5K'], ['nMd2-XN8s1o', '5.0 Changes Discussion', 'Genshin Impact', '1.4K'],
    ['TxVK_MiHfTk', 'The End of the Journey', 'Honkai: Star Rail', '332'], ['zx3-n_Zjg9E', 'What Brought Me Back to...', 'Genshin Impact', '702']];
  function best(G) {
    const art = {};
    if (G && G.rooms) Object.values(G.rooms).forEach(r => (r.posts || []).forEach(p => { const v = vidId(p); if (v) art[v] = '/post/' + p.s }));
    const vcard = ([id, t, game, views], n) => {
      const a = el('a', 'ch-vcard'); a.href = art[id] || 'https://www.youtube.com/watch?v=' + id; if (!art[id]) { a.target = '_blank'; a.rel = 'noopener' }
      const fig = el('span', 'ch-vthumb'), img = el('img'); img.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; fig.append(img);
      const r = el('span', 'ch-rank rk'); r.dataset.rk = n; r.innerHTML = '<i aria-hidden="true"></i>' + n; r.setAttribute('aria-label', 'Number ' + n); fig.append(r);
      const body = el('span', 'ch-vbody'); body.append(el('span', 'ch-vtitle', t), el('span', 'ch-vmeta', game + ' · ' + views + ' views'));
      a.append(fig, body); return a;
    };
    const g = $('ch-best-grid'), more = $('ch-best-more'), pairs = [];
    BEST.slice(0, 6).forEach((v, i) => {
      const slot = el('div', 'ch-flip'), inner = el('div', 'ch-flip-in'), f = el('div', 'ch-face ch-front'); f.append(vcard(v, i + 1)); inner.append(f);
      const b = el('div', 'ch-face ch-back'); b.append(vcard(BEST[i + 6], i + 7)); b.inert = true; inner.append(b); pairs.push([f, b]);
      slot.append(inner); g.append(slot);
    });
    BEST.slice(6).forEach((v, i) => more.append(vcard(v, i + 7)));
    const btn = el('button', 'ch-flipbtn', '↻ Runner-ups'); btn.type = 'button'; btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => { const on = !g.classList.contains('is-flipped'); g.classList.toggle('is-flipped', on); btn.setAttribute('aria-pressed', String(on));
      btn.textContent = on ? '↻ Leading spots' : '↻ Runner-ups'; pairs.forEach(([f, b]) => { f.inert = on; b.inert = !on }) });
    document.querySelector('.ch-best-head h2').after(btn);
  }

  // also on /posts (Nero, 19 Dec 2026: Channel joined Articles): there only the Watch band (his best twelve) is drawn
  if (!$('ch-best-grid')) return;
  fetch('/assets/games.json').then(r => r.ok ? r.json() : null).catch(() => null).then(G => {
    best(G);
    if ($('ch-all-grid')) return draw(G);
  });
})();
