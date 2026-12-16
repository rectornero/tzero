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
    const rb = el('button', { type: 'button' }, ['Links, names and marks', el('small', { textContent: 'Who can open the diary' })]);
    rb.setAttribute('aria-current', String(sel.list === 'people'));
    rb.addEventListener('click', () => { sel = { list: 'people', i: 0 }; draw(); });
    nav.append(el('div', {}, [el('h2', { textContent: 'Readers' }), el('ul', {}, [el('li', {}, [rb])])]));
  }

  const field = (label, hint, input) => el('label', {}, [label, hint ? el('span', { textContent: hint }) : '', input]);
  function drawSheet() {
    const s = $('sheet'); s.textContent = '';
    if (sel.list === 'people') return drawPeople(s);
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

  // Readers: the diary opens only through a timed link. A link with a name is personal (every mark carries that name);
  // a link without one is for a group (each reader writes a name once; it shows to others after you approve it).
  const DIARY = 'https://mistsdiary.pages.dev/';
  const api = (path, opt = {}) => fetch('/api/diary/' + path, { ...opt, headers: { 'Content-Type': 'application/json', 'X-TZ': '1' } }).then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || r.status); return j; });
  const when = t => new Date(t).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  async function drawPeople(s) {
    s.append(el('h2', { textContent: 'Links, names and marks', className: 'title' }));
    const box = el('div', { textContent: 'Loading…' }); s.append(box);
    let data; try { data = await api('people'); } catch (e) { box.textContent = 'Could not load: ' + e.message; return; }
    if (sel.list !== 'people') return;
    box.textContent = '';
    const links = data.links || [];
    const save = async list => { status('Saving links…'); try { const j = await api('links', { method: 'PUT', body: JSON.stringify({ links: list }) }); status('Links saved.'); return j.links; } catch (e) { status('Links not saved: ' + e.message); return null; } };
    const keep = l => ({ id: l.id, label: l.label, name: l.name });

    // a new link
    const lab = el('input', { placeholder: 'Who it is for (only you see this)', maxLength: 60 });
    const nm = el('input', { placeholder: 'Their name, for a personal link (leave empty for a group)', maxLength: 20 });
    const days = el('select'); [1, 2, 3, 7, 14, 30].forEach(d => days.append(el('option', { value: d, textContent: d === 1 ? '1 day' : d + ' days', selected: d === 3 })));
    const make = el('button', { type: 'button', className: 'btn main', textContent: 'Make a link' });
    make.addEventListener('click', async () => {
      const list = await save([...links.map(keep), { label: lab.value.trim(), name: nm.value.trim(), days: +days.value }]);
      if (list) { const n = list[list.length - 1]; try { await navigator.clipboard.writeText(DIARY + '?k=' + n.token); status('Link made and copied.'); } catch {} drawSheet(); }
    });
    box.append(el('h3', { textContent: 'New link' }), field('For', '', lab), field('Name', 'A personal link signs every mark with this name.', nm), field('Open for', '', days), make);

    // live and ended links
    box.append(el('h3', { textContent: 'Links' }));
    if (!links.length) box.append(el('p', { className: 'help', textContent: 'No links yet. Without one, the diary stays closed.' }));
    [...links].reverse().forEach(l => {
      const live = l.expires > Date.now(), url = DIARY + '?k=' + l.token;
      const row = el('div', { className: 'lrow' + (live ? '' : ' ended') }, [
        el('b', { textContent: l.label || '(no label)' }),
        el('small', { textContent: (l.name ? 'Personal: ' + l.name : 'Group link') + ' · ' + (live ? 'open until ' + when(l.expires) : 'ended') })]);
      const acts = el('div', { className: 'row' });
      if (live) {
        const cp = el('button', { type: 'button', className: 'btn', textContent: 'Copy link' });
        cp.addEventListener('click', async () => { try { await navigator.clipboard.writeText(url); status('Copied.'); } catch { prompt('Copy this link', url); } });
        const end = el('button', { type: 'button', className: 'btn danger', textContent: 'Close it now' });
        end.addEventListener('click', async () => { if (await save(links.map(x => x.id === l.id ? { ...keep(x), end: true } : keep(x)))) drawSheet(); });
        acts.append(cp, end);
      }
      const more = el('button', { type: 'button', className: 'btn', textContent: live ? '+3 days' : 'Open again for 3 days' });
      more.addEventListener('click', async () => { const left = Math.max(0, l.expires - Date.now()) / 864e5; if (await save(links.map(x => x.id === l.id ? { ...keep(x), days: Math.min(30, Math.ceil(left) + 3) } : keep(x)))) drawSheet(); });
      acts.append(more); row.append(acts); box.append(row);
    });

    // names waiting
    const readers = (data.readers || []).filter(r => r.name);
    const waiting = readers.filter(r => !r.ok && !r.removed);
    box.append(el('h3', { textContent: 'Names waiting (' + waiting.length + ')' }),
      el('p', { className: 'help', textContent: 'Others see a squiggle until you let a name show. The reader always sees their own.' }));
    waiting.forEach(r => {
      const uid = r.key.slice(2);
      const ok = el('button', { type: 'button', className: 'btn main', textContent: 'Let it show' });
      const no = el('button', { type: 'button', className: 'btn danger', textContent: 'Keep it hidden' });
      const act = v => async () => { try { await api('readers/' + uid, { method: 'POST', body: JSON.stringify({ ok: v }) }); drawSheet(); } catch (e) { status('Not saved: ' + e.message); } };
      ok.addEventListener('click', act(true)); no.addEventListener('click', act(false));
      box.append(el('div', { className: 'lrow' }, [el('b', { textContent: r.name }), el('small', { textContent: 'signed ' + when(r.at) }), el('div', { className: 'row' }, [ok, no])]));
    });

    // marks, newest first
    const names = Object.fromEntries(readers.map(r => [r.key.slice(2), r.name]));
    const linkName = Object.fromEntries(links.map(l => [l.id, l.name]));
    const marks = (data.marks || []).filter(m => !m.removed).sort((a, b) => b.at - a.at);
    box.append(el('h3', { textContent: 'Marks (' + marks.length + ')' }), el('p', { className: 'help', textContent: 'Ink stays for readers. Only you can take a mark away.' }));
    marks.slice(0, 80).forEach(m => {
      const rm = el('button', { type: 'button', className: 'btn danger', textContent: 'Take away' });
      rm.addEventListener('click', async () => {
        if (rm.dataset.sure !== '1') { rm.dataset.sure = '1'; rm.textContent = 'Click again'; return; }
        try { await api('marks/' + m.key, { method: 'DELETE' }); drawSheet(); } catch (e) { status('Not removed: ' + e.message); }
      });
      const who = linkName[m.lid] || names[m.uid] || 'someone';
      box.append(el('div', { className: 'lrow' }, [el('b', { textContent: (m.type === 'underline' ? 'Underline' : 'Heart') + ' · ' + m.pen + ' · ' + who }),
        el('small', { textContent: 'page ' + m.page + ' · ' + when(m.at) }), el('div', { className: 'row' }, [rm])]));
    });
  }
  // the diary is closed without a link, so "Open the diary" uses the newest open one
  $('open').addEventListener('click', async e => {
    e.preventDefault();
    const w = window.open('about:blank', '_blank');
    try {
      const l = ((await api('people')).links || []).filter(x => x.expires > Date.now()).pop();
      if (l) { w.location = DIARY + '?k=' + l.token; return; }
    } catch {}
    w.close(); status('The diary is closed: make a link first (Readers, below).'); sel = { list: 'people', i: 0 }; draw();
  });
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
