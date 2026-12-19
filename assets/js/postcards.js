/* Travelers' postcards: the community wall (Nero, 19 Dec 2026, "postcard wall now, Discord later").
   Readers write a short postcard about a game. Nero approves each one at /admin/site before it shows.
   The approved cards arrive inside the page's one /api/site request (window.TZSITE, as `postcards`): no extra call.
   Drawn in three places:
     /community                      <section data-pc-wall>              every card, a filter per game, the form
     a game room (games.js)          TZPC.room(parent, room)             that game's cards and the form
     the homepage                    <section data-pc-home hidden>       the newest three, only once there are some
   Text is set with textContent only: a postcard is never HTML. */
(() => {
  if (window.TZPC) return;
  const MAX = 280, NAME = 40;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
  const a = (href, cls, text) => { const e = el('a', cls, text); e.href = href; return e };
  if (!document.querySelector('link[data-pc-css]')) { const l = el('link'); l.rel = 'stylesheet'; l.href = '/assets/css/postcards.css'; l.dataset.pcCss = '1'; document.head.appendChild(l) }

  let ROOMS = null; // key -> name, for the "from" line and the picker
  const rooms = () => ROOMS || (ROOMS = fetch('/assets/games.json').then(r => r.json()).then(G => {
    const out = new Map(), skip = new Set(G.shelves || []);
    const front = [...(G.showcase || []), ...(G.sometimes || [])];
    const all = Object.values(G.rooms || {}).filter(r => !skip.has(r.key) && !r.hidden);
    all.sort((x, y) => { const i = front.indexOf(x.key), j = front.indexOf(y.key); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || x.name.localeCompare(y.name) });
    for (const r of all) out.set(r.key, r.name);
    return out;
  }).catch(() => new Map()));
  const cards = () => (window.TZSITE || Promise.resolve({})).then(s => (s && Array.isArray(s.postcards)) ? s.postcards : cached());
  const cached = () => { try { const s = JSON.parse(localStorage.getItem('tz-site')); return (s && s.postcards) || [] } catch (e) { return [] } };
  const day = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) };

  // One postcard
  function card(c, names, showRoom) {
    const f = el('figure', 'pcw-card');
    const q = el('blockquote', 'pcw-text'); String(c.text).split(/\n+/).forEach(t => q.append(el('p', '', t))); f.append(q);
    const cap = el('figcaption', 'pcw-cap');
    cap.append(el('span', 'pcw-name', c.name || 'A traveler'));
    const meta = el('span', 'pcw-meta');
    if (showRoom && c.room && c.room !== 'any') meta.append(a('/games/' + c.room, '', names.get(c.room) || c.room), ' · ');
    const t = el('time', '', day(c.at)); t.dateTime = c.at || ''; meta.append(t);
    cap.append(meta); f.append(cap);
    return f;
  }

  // The form: a postcard waits for approval, so the thanks says so
  function form(room, names) {
    const box = el('details', 'pcw-write');
    const sum = el('summary', 'btn', 'Write a postcard'); box.append(sum);
    const f = el('form', 'pcw-form'); f.noValidate = true;
    const id = 'pcw' + Math.random().toString(36).slice(2, 7);
    let pick = null;
    if (!room) {
      const l = el('label', 'pcw-field'); l.htmlFor = id + 'r'; l.append(el('span', '', 'About'));
      pick = el('select'); pick.id = id + 'r'; const any = el('option', '', 'Anything, or a game not listed'); any.value = 'any'; pick.append(any);
      names.forEach((n, k) => { const o = el('option', '', n); o.value = k; pick.append(o) });
      l.append(pick); f.append(l);
    }
    const tl = el('label', 'pcw-field'); tl.htmlFor = id + 't'; tl.append(el('span', '', 'Your postcard'));
    const text = el('textarea'); text.id = id + 't'; text.rows = 4; text.maxLength = MAX; text.required = true;
    text.placeholder = room ? 'What is it like for you, playing ' + (names.get(room) || 'this game') + ' right now?' : 'A moment, a tip, a feeling about a game you play.';
    const left = el('small', 'pcw-left', MAX + ' characters left'); left.setAttribute('aria-live', 'polite');
    text.addEventListener('input', () => { left.textContent = (MAX - text.value.length) + ' characters left' });
    tl.append(text, left); f.append(tl);
    const nl = el('label', 'pcw-field'); nl.htmlFor = id + 'n'; nl.append(el('span', '', 'Sign as (optional)'));
    const name = el('input'); name.id = id + 'n'; name.maxLength = NAME; name.autocomplete = 'nickname'; name.placeholder = 'A traveler';
    nl.append(name); f.append(nl);
    const trap = el('input'); trap.name = 'website'; trap.tabIndex = -1; trap.autocomplete = 'off'; trap.className = 'pcw-trap'; trap.setAttribute('aria-hidden', 'true'); f.append(trap);
    f.append(el('p', 'pcw-rules', 'We read every postcard before it goes up. Be kind, keep spoilers light, and leave out anything private (where you live, your contacts).'));
    const send = el('button', 'btn', 'Send the postcard'); send.type = 'submit';
    const say = el('p', 'pcw-say'); say.setAttribute('role', 'status');
    f.append(send, say);
    f.addEventListener('submit', async e => {
      e.preventDefault();
      if (text.value.trim().length < 3) { say.textContent = 'Write a line or two first.'; text.focus(); return }
      send.disabled = true; say.textContent = 'Sending…';
      try {
        const r = await fetch('/api/postcards', { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json', 'x-tz': '1' },
          body: JSON.stringify({ room: room || (pick && pick.value) || 'any', text: text.value, name: name.value, website: trap.value }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(r.status === 429 ? 'Too many postcards at once. Try again in a minute.' : j.error || 'Not sent. Try again in a moment.');
        f.replaceChildren(el('p', 'pcw-thanks', 'Thank you! Your postcard is on its way. It shows here once we have read it.'));
      } catch (x) { say.textContent = x.message; send.disabled = false }
    });
    box.append(f);
    return box;
  }

  function grid(list, names, showRoom) {
    const g = el('div', 'pcw-grid');
    list.forEach(c => g.append(card(c, names, showRoom)));
    return g;
  }

  // /community: every card, a filter per game that has cards
  async function wall(sec) {
    const [list, names] = await Promise.all([cards(), rooms()]);
    const head = el('div', 'pcw-head');
    head.append(el('h2', '', 'The postcard wall'), el('p', 'pcw-hint', list.length ? 'Newest first.' : 'No postcards yet. Yours could be the first.'));
    const body = el('div');
    const show = key => body.replaceChildren(grid(key ? list.filter(c => c.room === key) : list, names, !key));
    const used = [...new Set(list.map(c => c.room).filter(k => k && k !== 'any' && names.has(k)))];
    sec.replaceChildren(head, form(null, names));
    if (used.length) {
      const bar = el('div', 'pcw-filter'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Show postcards about');
      const chip = (key, label) => { const b = el('button', 'pcw-chip', label); b.type = 'button'; b.setAttribute('aria-pressed', key ? 'false' : 'true');
        b.addEventListener('click', () => { bar.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); show(key) }); return b };
      bar.append(chip('', 'All'), ...used.map(k => chip(k, names.get(k))));
      sec.append(bar);
    }
    sec.append(body); show('');
  }

  // a game room: its cards, newest six, and the form
  async function room(parent, key) {
    const sec = el('section', 'gm-sec pcw pcw-room'); sec.id = 'postcards';
    parent.append(sec);
    const [list, names] = await Promise.all([cards(), rooms()]);
    const mine = list.filter(c => c.room === key);
    const h = el('h2', '', 'Postcards from travelers '); if (mine.length) h.append(el('small', '', String(mine.length)));
    sec.append(h, el('p', 'gm-hint', mine.length ? 'What other players wrote about ' + (names.get(key) || 'this game') + '.' : 'Nobody has written about ' + (names.get(key) || 'this game') + ' yet.'));
    if (mine.length) sec.append(grid(mine.slice(0, 6), names, false));
    const foot = el('div', 'pcw-foot'); foot.append(form(key, names));
    if (list.length) foot.append(a('/community', 'pcw-more', 'The whole wall →'));
    sec.append(foot);
  }

  // the homepage: the newest three, only when the wall has any
  async function home(sec) {
    const [list, names] = await Promise.all([cards(), rooms()]);
    if (!list.length) return;
    const h = el('div', 'pcw-head'); h.append(el('h2', '', 'From the community'), a('/community', 'pcw-more', 'The postcard wall →'));
    sec.replaceChildren(h, grid(list.slice(0, 3), names, true));
    sec.hidden = false;
  }

  window.TZPC = { room };
  const start = () => {
    document.querySelectorAll('[data-pc-wall]').forEach(wall);
    document.querySelectorAll('[data-pc-home]').forEach(home);
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start); else start();
})();
