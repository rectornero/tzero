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
      if (list === 'making') {
        const t = el('input', { type: 'checkbox', checked: book.makingShown === true });
        t.addEventListener('change', () => { book.makingShown = t.checked; touch(); });
        nav.append(el('label', { className: 'help' }, [t, ' Show the Making pages in the diary']));
      }
      group(name, list, p => p.name || '(no name)', p => p.title || '', `+ New ${name} page`, () => {
        book[list].push({ name: '', title: '', text: '', ideas: [], pic: '' }); sel = { list, i: book[list].length - 1 }; touch(); draw();
      });
    });
    const other = el('ul');
    [['playingIntro', 'Playing: first page'], ['makingIntro', 'Making: first page'], ['back', 'The last page'], ['nothingHidden', 'Nothing hidden (open to anyone)']].forEach(([k, t]) => {
      const b = el('button', { type: 'button', textContent: t }); b.setAttribute('aria-current', String(sel.list === k));
      b.addEventListener('click', () => { sel = { list: k, i: 0 }; draw(); });
      other.append(el('li', {}, [b]));
    });
    nav.append(el('div', {}, [el('h2', { textContent: 'Other pages' }), other]));
    const rb = el('button', { type: 'button' }, ['Links, names and marks', el('small', { textContent: 'Who can open the diary' })]);
    rb.setAttribute('aria-current', String(sel.list === 'people'));
    rb.addEventListener('click', () => { sel = { list: 'people', i: 0 }; draw(); });
    const pb = el('button', { type: 'button' }, ['Polaroid collection', el('small', { textContent: 'Your photos, ready to glue' })]);
    pb.setAttribute('aria-current', String(sel.list === 'photos'));
    pb.addEventListener('click', () => { sel = { list: 'photos', i: 0 }; draw(); });
    nav.append(el('div', {}, [el('h2', { textContent: 'Photos' }), el('ul', {}, [el('li', {}, [pb])])]));
    nav.append(el('div', {}, [el('h2', { textContent: 'Readers' }), el('ul', {}, [el('li', {}, [rb])])]));
  }

  const field = (label, hint, input) => el('label', {}, [label, hint ? el('span', { textContent: hint }) : '', input]);
  function drawSheet() {
    const s = $('sheet'); s.textContent = '';
    if (sel.list === 'people') return drawPeople(s);
    if (sel.list === 'photos') return drawCollection(s);
    const bind = (obj, key, input, conv = v => v) => { input.value = key === 'ideas' ? (obj.ideas || []).join('\n') : (obj[key] || ''); input.addEventListener('input', () => { obj[key] = conv(input.value); touch(); if (key !== 'text') drawNav(); }); return input; };
    if (sel.list === 'nothingHidden') {
      // one loose sheet anyone can open without a link (Nero, 17 Dec 2026); closed until it has words
      const o = book.nothingHidden || (book.nothingHidden = { title: '', text: '' });
      s.append(el('p', { className: 'help', textContent: 'Anyone can open this one, no link needed: https://mistsdiary.pages.dev/nothing-hidden. It stays closed until you write the words. A bare https address becomes a link.' }));
      s.append(field('Title', '', bind(o, 'title', el('input', { className: 'title', placeholder: 'Nothing hidden' }))));
      s.append(field('Words', 'What to cover, in your own words: your voice, your avatar, who types your messages.',
        bind(o, 'text', el('textarea', { rows: 16, placeholder: '1. My voice\n2. My avatar\n3. My messages (who types them)\n4. Anything else people ask about' }))));
      return;
    }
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
    s.append(gluePanel(p));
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
    const keep = l => ({ id: l.id, label: l.label, name: l.name, view: l.view === true });

    // one tap to clear the test ink (Nero, 17 Dec 2026: "delete Test scribbles", "remove Rain and Test names as well",
    // "one tap"): every mark taken away, names Rain/Test hidden, links named Rain/Test closed and unnamed. Nothing is
    // erased: marks and names are only flagged, so they could be brought back by hand.
    {
      const TEST = /^\s*(rain|test)\b/i;
      const marksLeft = (data.marks || []).filter(m => !m.removed);
      const namesLeft = (data.readers || []).filter(r => r.name && TEST.test(r.name) && !r.removed);
      const linksLeft = links.filter(l => (TEST.test(l.name || '') || TEST.test(l.label || '')) && (l.name || l.expires > Date.now()));
      const busy = marksLeft.length + namesLeft.length + linksLeft.length;
      const clean = el('button', { type: 'button', className: 'btn danger', textContent: busy ? 'Clean the diary of tests' : 'The diary is clean' });
      clean.disabled = !busy;
      clean.addEventListener('click', async () => {
        if (clean.dataset.sure !== '1') { clean.dataset.sure = '1'; clean.textContent = 'Tap again: ' + marksLeft.length + ' marks, ' + namesLeft.length + ' names, ' + linksLeft.length + ' links'; return; }
        clean.disabled = true; let n = 0;
        for (const m of marksLeft) { try { await api('marks/' + m.key, { method: 'DELETE' }); clean.textContent = 'Cleaning… ' + (++n); } catch (e) {} }
        for (const r of namesLeft) { try { await api('readers/' + r.key.slice(2), { method: 'POST', body: JSON.stringify({ ok: false }) }); } catch (e) {} }
        if (linksLeft.length) await save(links.map(x => linksLeft.includes(x) ? { ...keep(x), name: '', end: true } : keep(x)));
        status('Clean: ' + n + ' marks taken away, ' + namesLeft.length + ' names hidden, ' + linksLeft.length + ' links closed.'); drawSheet();
      });
      box.append(el('div', { className: 'row' }, [clean]), el('p', { className: 'help', textContent: 'Takes away every mark on the pages and hides the names Rain and Test. Nothing is erased.' }));
    }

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
    if (!links.length) box.append(el('p', { className: 'help', textContent: 'No links yet. You don\'t need one: the diary is open to everyone. A personal link puts a name on a reader for good.' }));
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
    // names show at once (Nero, 17 Dec 2026: "Approve them all automatically"); hide one here if it isn't kind
    const waiting = readers.filter(r => !r.removed);
    box.append(el('h3', { textContent: 'Readers\' names (' + waiting.length + ')' }),
      el('p', { className: 'help', textContent: 'Names and written words show to everyone at once. Hide a name here if it isn\'t kind.' }));
    waiting.forEach(r => {
      const uid = r.key.slice(2);
      const no = el('button', { type: 'button', className: 'btn danger', textContent: 'Keep it hidden' });
      const act = v => async () => { try { await api('readers/' + uid, { method: 'POST', body: JSON.stringify({ ok: v }) }); drawSheet(); } catch (e) { status('Not saved: ' + e.message); } };
      no.addEventListener('click', act(false));
      box.append(el('div', { className: 'lrow' }, [el('b', { textContent: r.name }), el('small', { textContent: 'signed ' + when(r.at) }), el('div', { className: 'row' }, [no])]));
    });

    // marks, newest first
    const names = Object.fromEntries(readers.map(r => [r.key.slice(2), r.name]));
    const linkName = Object.fromEntries(links.map(l => [l.id, l.name]));
    // a page shows its newest 60 marks (SHOWN in diary/functions/api/marks.js); older ones wait in the archive, never lost
    const CLEAN_BEFORE = Date.parse('2026-12-20T14:10:00Z');   // marks before this were deleted (_lib.js CLEAN_BEFORE)
    const marks = (data.marks || []).filter(m => !m.removed && !(m.at < CLEAN_BEFORE)).sort((a, b) => b.at - a.at);
    const RETIRED = ['2c1842ef'];   // links whose marks went to the archive (diary/functions/_lib.js RETIRED)
    const seen = {}; marks.forEach(m => { if (RETIRED.includes(m.lid)) { m.archived = true; return; } seen[m.page] = (seen[m.page] || 0) + 1; m.archived = seen[m.page] > 60; });
    const onPages = marks.filter(m => !m.archived), archived = marks.filter(m => m.archived);
    box.append(el('h3', { textContent: 'Marks on the pages (' + onPages.length + ')' }), el('p', { className: 'help', textContent: 'Ink stays for readers. Only you can take a mark away. Each reader can make 20 marks a day once they have a name. A page shows its newest 60; older ones move to the archive below.' }));
    // one tap for a clean diary (Nero, 17 Dec 2026: "delete Test scribbles"); marks are only flagged removed, never erased
    if (marks.length) {
      const all = el('button', { type: 'button', className: 'btn danger', textContent: 'Take away every mark (' + marks.length + ')' });
      all.addEventListener('click', async () => {
        if (all.dataset.sure !== '1') { all.dataset.sure = '1'; all.textContent = 'Click again to take away all ' + marks.length; return; }
        all.disabled = true; let n = 0;
        for (const m of marks) { try { await api('marks/' + m.key, { method: 'DELETE' }); n++; all.textContent = 'Taking away… ' + n; } catch (e) {} }
        status(n + ' marks taken away'); drawSheet();
      });
      box.append(el('div', { className: 'row' }, [all]));
    }
    const arch = el('details', {}, [el('summary', { textContent: 'The archive (' + archived.length + ')' })]);
    const row = (m, into) => {
      const rm = el('button', { type: 'button', className: 'btn danger', textContent: 'Take away' });
      rm.addEventListener('click', async () => {
        if (rm.dataset.sure !== '1') { rm.dataset.sure = '1'; rm.textContent = 'Click again'; return; }
        try { await api('marks/' + m.key, { method: 'DELETE' }); drawSheet(); } catch (e) { status('Not removed: ' + e.message); }
      });
      const who = linkName[m.lid] || names[m.uid] || 'someone';
      const acts = el('div', { className: 'row' });
      acts.append(rm);
      const kind = m.type === 'words' ? 'Words: "' + m.text + '"' : m.type === 'underline' ? 'Underline' : m.type === 'shade' ? 'Shading' : m.type === 'star' ? 'Star' : m.type === 'spark' ? 'Spark' : 'Heart';
      into.append(el('div', { className: 'lrow' }, [el('b', { textContent: kind + ' · ' + m.pen + ' · ' + who }),
        el('small', { textContent: 'page ' + m.page + ' · ' + when(m.at) }), acts]));
    };
    onPages.slice(0, 120).forEach(m => row(m, box));
    if (onPages.length > 120) box.append(el('p', { className: 'help', textContent: (onPages.length - 120) + ' older marks on the pages are not listed here.' }));
    archived.forEach(m => row(m, arch));
    box.append(arch);
  }

  // Polaroids (Nero, 16 Dec 2026): screenshots become a collection of polaroids; Mist glues them on a page with a
  // glue spot (the anchor), small (up to half the page). Readers lean in to look closer.
  let collection = null;
  const photoUrl = src => src.startsWith('d1:') ? '/api/diary/photos/' + src.slice(3) : 'https://mistsdiary.pages.dev/' + src;
  async function loadCollection(force) {
    if (collection && !force) return collection;
    const [up, repo] = await Promise.all([api('photos').catch(() => ({ photos: [] })), fetch('/assets/diary-photos.json').then(r => r.ok ? r.json() : []).catch(() => [])]);
    collection = [...(up.photos || []).map(x => ({ src: 'd1:' + x.id, at: x.at })), ...repo.map(x => ({ src: x.src, cap: x.cap || '' }))];
    return collection;
  }
  // a photo shrunk in this browser to at most 1400 px, saved as webp
  async function upload(file) {
    const bmp = await createImageBitmap(file), k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    let type = 'image/webp', url = c.toDataURL(type, .86);
    if (!url.startsWith('data:image/webp')) { type = 'image/jpeg'; url = c.toDataURL(type, .86); }
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await api('photos/' + id, { method: 'PUT', body: JSON.stringify({ data: url.split(',')[1], type, w: c.width, h: c.height }) });
    return id;
  }
  async function drawCollection(s) {
    s.append(el('h2', { textContent: 'Polaroid collection', className: 'title' }),
      el('p', { className: 'help', textContent: 'Add screenshots here. Then open a page and glue one on it.' }));
    const add = el('input', { type: 'file', accept: 'image/*', multiple: true });
    add.addEventListener('change', async () => {
      for (const f of add.files) { status('Developing ' + f.name + '…'); try { await upload(f); } catch (e) { status('Not added: ' + e.message); } }
      status('Added to the collection.'); await loadCollection(true); drawSheet();
    });
    s.append(field('Add photos', 'Screenshots work best. They are made smaller here before they go up.', add));
    const grid = el('div', { className: 'shelf' }); s.append(grid);
    const list = await loadCollection(true).catch(() => []);
    if (sel.list !== 'photos') return;
    if (!list.length) grid.append(el('p', { className: 'help', textContent: 'No photos yet.' }));
    list.forEach(ph => {
      const card = el('div', { className: 'pola' }, [el('img', { src: photoUrl(ph.src), alt: '' })]);
      if (ph.src.startsWith('d1:')) {
        const rm = el('button', { type: 'button', className: 'btn danger', textContent: 'Take out' });
        rm.addEventListener('click', async () => {
          if (rm.dataset.sure !== '1') { rm.dataset.sure = '1'; rm.textContent = 'Click again'; return; }
          try { await api('photos/' + ph.src.slice(3), { method: 'DELETE' }); await loadCollection(true); drawSheet(); } catch (e) { status(e.message); }
        });
        card.append(rm);
      }
      grid.append(card);
    });
  }
  // on a page: the photos glued there, and a small copy of the page to choose where the glue goes
  function gluePanel(p) {
    p.stuck = p.stuck || [];
    const box = el('div', { className: 'glue-panel' }, [el('b', { textContent: 'Polaroids and stickers on this page' }),
      el('span', { className: 'help', textContent: ' Drag one where it goes on the page (or pick it, then click the spot).' })]);
    const isSticker = x => x.src.startsWith('img/stickers/');
    const mini = el('div', { className: 'mini' }), tools = el('div', { className: 'row' });
    let pick = null, dragged = false;
    const redraw = () => {
      mini.textContent = '';
      mini.append(el('div', { className: 'mini-text', textContent: (p.title || '') + '\n' + (p.text || '').slice(0, 400) }));
      p.stuck.forEach((x, i) => {
        const st = isSticker(x);
        const d = el('button', { type: 'button', className: st ? 'mini-pola mini-sticker' : 'mini-pola', title: st ? 'Sticker' : 'Photo' }, st ? [el('img', { src: photoUrl(x.src), alt: '' })] : [el('img', { src: photoUrl(x.src), alt: '' }), el('i')]);
        Object.assign(d.style, { left: x.x + '%', top: (x.ly != null ? x.ly * 30 / 600 * 100 : x.y) + '%', width: x.w + '%' }); d.style.setProperty('--r', x.r + 'deg');
        d.setAttribute('aria-pressed', String(pick === i));
        d.addEventListener('click', e => { e.stopPropagation(); if (dragged) { dragged = false; return; } pick = i; redraw(); });
        // drag it with the mouse (Nero, 20 Dec 2026: "Stickers are not draggable on the web version of the Diary")
        d.addEventListener('pointerdown', e => {
          if (e.button) return; e.preventDefault(); try { d.setPointerCapture(e.pointerId); } catch {}
          const r = mini.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, sx = x.x, sy = x.ly != null ? x.ly * 30 / 600 * 100 : x.y; let moved = false;
          const mv = ev => {
            if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return; moved = true;
            x.x = +Math.max(0, Math.min(100, sx + (ev.clientX - x0) / r.width * 100)).toFixed(1);
            x.y = +Math.max(0, Math.min(100, sy + (ev.clientY - y0) / r.height * 100)).toFixed(1);
            d.style.left = x.x + '%'; d.style.top = x.y + '%';
          };
          const up = () => { d.removeEventListener('pointermove', mv); if (moved) { delete x.ly; dragged = true; pick = i; touch(); redraw(); } };
          d.addEventListener('pointermove', mv); d.addEventListener('pointerup', up, { once: true });
        });
        mini.append(d);
      });
      tools.textContent = '';
      if (pick !== null && p.stuck[pick]) {
        const x = p.stuck[pick];
        const st = isSticker(x);
        const size = el('input', { type: 'range', min: st ? 8 : 18, max: st ? 40 : 50, value: x.w });
        // slide it freely: only the picture changes size while you slide, the panel is not rebuilt under the mouse (Nero, 20 Dec 2026)
        size.addEventListener('input', () => { x.w = +size.value; touch(); const m = mini.querySelectorAll('.mini-pola')[pick]; if (m) m.style.width = x.w + '%'; });
        const un = el('button', { type: 'button', className: 'btn danger', textContent: st ? 'Peel off' : 'Unglue' });
        un.addEventListener('click', () => { p.stuck.splice(pick, 1); pick = null; touch(); redraw(); });
        if (st) tools.append(field('Size', 'Tiny to a big one', size), un);
        else {
          const cap = el('input', { value: x.cap || '', maxLength: 60, placeholder: 'Written under it (optional)' });
          cap.addEventListener('input', () => { x.cap = cap.value; touch(); });
          tools.append(field('Size', 'Small to half the page', size), field('Under the photo', '', cap), un);
        }
      }
    };
    mini.addEventListener('click', e => {
      if (pick === null) return;
      const r = mini.getBoundingClientRect(), x = p.stuck[pick];
      x.x = +(((e.clientX - r.left) / r.width) * 100).toFixed(1); x.y = +(((e.clientY - r.top) / r.height) * 100).toFixed(1); delete x.ly;
      touch(); redraw();
    });
    const shelf = el('div', { className: 'shelf small' });
    loadCollection().then(list => list.forEach(ph => {
      const b = el('button', { type: 'button', className: 'pola' }, [el('img', { src: photoUrl(ph.src), alt: '' })]);
      b.addEventListener('click', () => {
        if (p.stuck.filter(x => !isSticker(x)).length >= 6) return status('Six photos on one page is the most.');
        if (p.stuck.length >= 24) return status('24 things on one page is the most.');
        // glued straight and flat (Nero, 17 Dec 2026: "she is exact")
        p.stuck.push({ src: ph.src, x: 50, y: 55, w: 34, r: 0, cap: ph.cap || '' });
        pick = p.stuck.length - 1; touch(); redraw();
      });
      shelf.append(b);
    })).catch(() => {});
    // Mist's sticker set (Nero, 20 Dec 2026: "add sticker options for Mist's Diary's editor"), same list as the writing app
    const stickers = el('div', { className: 'shelf small stickers' });
    fetch('/assets/diary-stickers.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).then(list => (Array.isArray(list) ? list : []).forEach(sk => {
      if (!/^[a-z0-9-]{1,60}\.(webp|png)$/.test(sk.file || '')) return;
      const src = 'img/stickers/' + sk.file;
      const b = el('button', { type: 'button', className: 'stk', title: sk.name || 'Sticker' }, [el('img', { src: photoUrl(src), alt: sk.name || 'Sticker' })]);
      b.addEventListener('click', () => {
        if (p.stuck.length >= 24) return status('24 things on one page is the most.');
        p.stuck.push({ src, x: 50, y: 40, w: 16, r: 0, cap: '' });
        pick = p.stuck.length - 1; touch(); redraw();
      });
      stickers.append(b);
    })).catch(() => {});
    redraw();
    box.append(shelf, el('b', { className: 'shelf-label', textContent: 'Mist\'s stickers' }), stickers, mini, tools);
    return box;
  }
  // the diary is closed without a link, so "Open the diary" uses your own look-only link (made the first time, 30 days)
  $('open').addEventListener('click', async e => {
    e.preventDefault();
    const w = window.open('about:blank', '_blank');
    try {
      let links = (await api('people')).links || [];
      let mine = links.find(x => x.view && x.expires > Date.now());
      if (!mine) {
        const keep = links.filter(x => !x.view).map(x => ({ id: x.id, label: x.label, name: x.name }));
        const was = links.find(x => x.view);
        links = (await api('links', { method: 'PUT', body: JSON.stringify({ links: [...keep, was ? { id: was.id, label: was.label, name: '', view: true, days: 30 } : { label: 'You (look only)', name: '', view: true, days: 30 }] }) })).links;
        mine = links.find(x => x.view);
      }
      w.location = DIARY + '?k=' + mine.token; return;
    } catch (err) { w.close(); status('Could not open the diary: ' + err.message); }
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
