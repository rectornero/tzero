// The diary editor (/admin/diary, owner only). One page at a time: date or name, title, words, guesses, a picture.
// "Publish" saves the whole notebook to /api/diary; mistsdiary.pages.dev shows it within about 30 seconds.
// Unpublished changes are kept in this browser until published.
(() => {
  const PICS = [
    ['', 'No picture'],
    ['zenless-zone-zero', 'Zenless Zone Zero', 'games'], ['pokemon-legends-z-a', 'Pokémon Legends: Z-A', 'games'],
    ['pokemon-champions', 'Pokémon Champions', 'games'], ['stella-sora', 'Stella Sora', 'games'],
    ['starchasers', 'Starchasers', 'ours'], ['liminal-outliers', 'Liminal Outliers', 'ours'], ['ai-ice', 'AI◆ICE', 'ours'],
    ['overgame', 'Overgame', 'ours'], ['deadend', 'LimOut', 'ours'],
  ];
  const DRAFT = 'mist-diary-draft';
  const $ = id => document.getElementById(id);
  const el = (t, props = {}, kids = []) => { const e = Object.assign(document.createElement(t), props); kids.forEach(k => e.append(k)); return e; };
  const status = t => { $('status').textContent = t; };
  const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const nice = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  let book, sel = { list: 'days', i: 0 }, dirty = false;

  function touch() {
    dirty = true; $('save').disabled = false; status('Not published yet');
    try { localStorage.setItem(DRAFT, JSON.stringify(book)); } catch {}
  }
  addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  function drawNav() {
    const nav = $('nav'); nav.textContent = '';
    const group = (title, list, label, sub, addText, add) => {
      const ul = el('ul');
      (list === 'intro' ? [0] : book[list]).forEach((p, i) => {
        const b = el('button', { type: 'button' }, [label(p, i), el('small', { textContent: sub(p, i) })]);
        b.setAttribute('aria-current', String(sel.list === list && sel.i === i));
        b.addEventListener('click', () => { sel = { list, i }; draw(); });
        ul.append(el('li', {}, [b]));
      });
      const box = el('div', {}, [el('h2', { textContent: title }), ul]);
      if (add) { const a = el('button', { type: 'button', className: 'btn add', textContent: addText }); a.addEventListener('click', add); box.append(a); }
      nav.append(box);
    };
    const days = book.days.map((d, i) => [d, i]).reverse();
    const ul = el('ul');
    days.forEach(([d, i]) => {
      const b = el('button', { type: 'button' }, [d.title || '(no title)', el('small', { textContent: d.date ? nice(d.date) : 'no date' })]);
      b.setAttribute('aria-current', String(sel.list === 'days' && sel.i === i));
      b.addEventListener('click', () => { sel = { list: 'days', i }; draw(); });
      ul.append(el('li', {}, [b]));
    });
    const add = el('button', { type: 'button', className: 'btn main add', textContent: '+ New page for today' });
    add.addEventListener('click', () => {
      let date = localDay();
      const has = book.days.findIndex(d => d.date === date);
      if (has >= 0) { sel = { list: 'days', i: has }; status('Today already has a page: here it is.'); return draw(); }
      book.days.push({ date, title: '', text: '', ideas: [], pic: '' });
      book.days.sort((a, b) => a.date.localeCompare(b.date));
      sel = { list: 'days', i: book.days.findIndex(d => d.date === date) }; touch(); draw();
      document.querySelector('.sheet input.title')?.focus();
    });
    nav.append(el('div', {}, [el('h2', { textContent: 'Days' }), add, ul]));
    ['playing', 'making'].forEach(list => {
      const name = list === 'playing' ? 'Playing' : 'Making';
      group(name, list, p => p.name || '(no name)', p => p.title || '', `+ New ${name} page`, () => {
        book[list].push({ name: '', title: '', text: '', ideas: [], pic: '' }); sel = { list, i: book[list].length - 1 }; touch(); draw();
      });
    });
    const other = el('ul');
    [['playingIntro', 'Playing: first page'], ['makingIntro', 'Making: first page'], ['back', 'The last page']].forEach(([k, t]) => {
      const b = el('button', { type: 'button', textContent: t }); b.setAttribute('aria-current', String(sel.list === k));
      b.addEventListener('click', () => { sel = { list: k, i: 0 }; draw(); });
      other.append(el('li', {}, [b]));
    });
    nav.append(el('div', {}, [el('h2', { textContent: 'Other pages' }), other]));
  }

  const field = (label, hint, input) => el('label', {}, [label, hint ? el('span', { textContent: hint }) : '', input]);
  function drawSheet() {
    const s = $('sheet'); s.textContent = '';
    const bind = (obj, key, input, conv = v => v) => { input.value = key === 'ideas' ? (obj.ideas || []).join('\n') : (obj[key] || ''); input.addEventListener('input', () => { obj[key] = conv(input.value); touch(); if (key !== 'text') drawNav(); }); return input; };
    if (['playingIntro', 'makingIntro', 'back'].includes(sel.list)) {
      const o = sel.list === 'back' ? book : book[sel.list];
      const tk = sel.list === 'back' ? 'backTitle' : 'title', xk = sel.list === 'back' ? 'backText' : 'text';
      s.append(field('Title', '', bind(o, tk, el('input', { className: 'title' }))));
      s.append(field('Words', 'Leave an empty line to start a new paragraph.', bind(o, xk, el('textarea'))));
      return;
    }
    const list = book[sel.list], p = list[sel.i];
    if (!p) return;
    if (sel.list === 'days') {
      const d = bind(p, 'date', el('input', { type: 'date' }));
      d.addEventListener('change', () => { list.sort((a, b) => a.date.localeCompare(b.date)); sel.i = list.indexOf(p); drawNav(); });
      s.append(field('Day', '', d));
    } else s.append(field(sel.list === 'playing' ? 'Game' : 'Our game', '', bind(p, 'name', el('input'))));
    s.append(field('Title', '', bind(p, 'title', el('input', { className: 'title' }))));
    s.append(field('Words', 'Leave an empty line to start a new paragraph.', bind(p, 'text', el('textarea'))));
    s.append(field('My guesses', 'One per line. Readers can leave a little heart on each.', bind(p, 'ideas', el('textarea', { className: 'ideas' }), v => v.split('\n').map(t => t.trim()).filter(Boolean))));
    const pics = el('div', { className: 'pics' });
    PICS.filter(([k, , dir]) => !dir || (sel.list === 'making' ? dir === 'ours' : dir === 'games')).forEach(([k, name, dir]) => {
      const b = el('button', { type: 'button' });
      if (dir) b.append(el('img', { src: `https://mistsdiary.pages.dev/img/${dir}/${k}${dir === 'games' ? '-small' : ''}.webp`, alt: '' }));
      b.append(name); b.setAttribute('aria-pressed', String((p.pic || '') === k));
      b.addEventListener('click', () => { p.pic = k; touch(); drawSheet(); });
      pics.append(b);
    });
    s.append(el('div', {}, [el('b', { textContent: 'Picture' }), el('span', { className: 'help', textContent: sel.list === 'making' ? ' (shown under a flap)' : ' (a small photo in the corner)' }), pics]));
    const row = el('div', { className: 'row' });
    if (sel.list !== 'days') {
      [['↑ Move up', -1], ['↓ Move down', 1]].forEach(([t, dir]) => {
        const b = el('button', { type: 'button', className: 'btn', textContent: t });
        b.disabled = !list[sel.i + dir];
        b.addEventListener('click', () => { [list[sel.i], list[sel.i + dir]] = [list[sel.i + dir], list[sel.i]]; sel.i += dir; touch(); draw(); });
        row.append(b);
      });
    }
    const del = el('button', { type: 'button', className: 'btn danger', textContent: 'Remove this page' });
    del.addEventListener('click', () => {
      if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = 'Click again to remove it'; return; }
      list.splice(sel.i, 1); sel.i = Math.max(0, sel.i - 1); touch(); draw();
    });
    row.append(del); s.append(row);
  }
  const draw = () => { drawNav(); drawSheet(); };

  $('save').addEventListener('click', async () => {
    $('save').disabled = true; status('Publishing…');
    try {
      const r = await fetch('/api/diary', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-TZ': '1' }, body: JSON.stringify({ book }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || r.status);
      dirty = false; try { localStorage.removeItem(DRAFT); } catch {}
      status('Published. The diary shows it within a minute.');
    } catch (e) { $('save').disabled = false; status('Not published: ' + e.message); }
  });

  (async () => {
    const r = await fetch('/api/diary', { headers: { 'X-TZ': '1' } }).catch(() => null);
    if (!r || r.status === 401) { $('gate').hidden = false; return; }
    const j = await r.json();
    book = j.book;
    if (!book) { book = await (await fetch('/assets/diary-seed.json')).json(); status('Starting from the first draft pages.'); }
    else if (j.savedAt) status('Last published ' + new Date(j.savedAt).toLocaleString());
    let draft = null; try { draft = JSON.parse(localStorage.getItem(DRAFT) || 'null'); } catch {}
    if (draft && Array.isArray(draft.days)) { book = draft; dirty = true; $('save').disabled = false; status('You have changes that are not published yet.'); }
    ['playing', 'making'].forEach(k => { book[k] = book[k] || []; });
    book.playingIntro = book.playingIntro || { title: '', text: '' }; book.makingIntro = book.makingIntro || { title: '', text: '' };
    sel = { list: 'days', i: book.days.length - 1 };
    $('app').hidden = false; draw();
  })();
})();
