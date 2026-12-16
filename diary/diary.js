// Mist's Diary: the ring notebook. The pages come from /api/book (what Mist publishes from the editor) or, before
// the first save, the seed /book.json. They stack oldest first: cover, the days, then Playing and Making behind
// their bookmarks, then the last page. On landing the cover opens and the notebook leafs forward to the newest day.
// Turning back a page goes one day back; the calendar jumps to any written day.
(async () => {
  const PICS = {
    'zenless-zone-zero': { name: 'Zenless Zone Zero', credit: '© HoYoverse', src: '/img/games/zenless-zone-zero' },
    'pokemon-legends-z-a': { name: 'Pokémon Legends: Z-A', credit: '© Pokémon / Nintendo / Creatures / GAME FREAK', src: '/img/games/pokemon-legends-z-a' },
    'pokemon-champions': { name: 'Pokémon Champions', credit: '© Pokémon / Nintendo / Creatures / GAME FREAK', src: '/img/games/pokemon-champions' },
    'stella-sora': { name: 'Stella Sora', credit: '© Yostar', src: '/img/games/stella-sora' },
    'starchasers': { alt: 'A lantern-lit canal market on a musical planet', src: '/img/ours/starchasers' },
    'liminal-outliers': { alt: 'A girl in a red scarf holding a cup, in front of a white block of flats', src: '/img/ours/liminal-outliers' },
    'ai-ice': { alt: 'A girl with blue hair underwater, among glowing fish', src: '/img/ours/ai-ice' },
    'overgame': { alt: 'A hooded figure holding a lantern', src: '/img/ours/overgame' },
    'deadend': { alt: 'A girl with long pale hair at night', src: '/img/ours/deadend' },
  };
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="64" d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.9 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.6 3.4 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';

  let book = null;
  for (const u of ['/api/book', '/book.json']) {
    try { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) { book = await r.json(); if (book && Array.isArray(book.days)) break; book = null; } } catch {}
  }
  if (!book) return;

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const paras = (page, text) => String(text || '').split(/\n\s*\n/).map(t => t.trim()).filter(Boolean).forEach(t => page.appendChild(el('p', '', t)));
  const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const longDate = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const ideas = (page, list) => {
    list = (list || []).filter(Boolean); if (!list.length) return;
    page.appendChild(el('p', 'ideas-k', 'My guesses'));
    const ul = page.appendChild(el('ul', 'guesses'));
    list.forEach(t => { const li = ul.appendChild(el('li')); li.appendChild(el('span', '', t)); });
  };
  const photo = (page, key) => {
    const p = PICS[key]; if (!p || !p.name) return;
    const b = page.appendChild(el('button', 'photo')); b.type = 'button';
    Object.assign(b.dataset, { big: p.src + '.webp', name: p.name, credit: p.credit });
    const i = b.appendChild(el('img')); i.src = p.src + '-small.webp'; i.alt = ''; i.width = 150; i.height = 84;
    b.appendChild(el('span', 'sr', 'Open the picture: ' + p.name));
  };
  const section = (sec, label) => { const s = el('section', 'page'); s.dataset.sec = sec; s.setAttribute('aria-label', label); return s; };

  const holder = document.getElementById('pages'), back = holder.querySelector('.page.back');
  const days = [...book.days].filter(d => d.date).sort((a, b) => a.date.localeCompare(b.date));
  const today = localDay();
  days.forEach((d, i) => {
    const s = section('days', longDate(d.date)); s.dataset.day = d.date;
    const date = s.appendChild(el('p', 'date', longDate(d.date)));
    if (d.date === today) date.appendChild(el('span', 'today', 'today'));
    photo(s, d.pic);
    s.appendChild(el('h2', '', d.title || ''));
    paras(s, d.text); ideas(s, d.ideas);
    if (i === days.length - 1 && days.length > 1) s.appendChild(el('p', 'hint', '← Turn back a page to go back a day'));
    holder.insertBefore(s, back);
  });
  [['playing', 'Playing', book.playingIntro, book.playing, false], ['making', 'Making', book.makingIntro, book.making, true]].forEach(([sec, label, intro, list, shy]) => {
    const dv = section(sec, label); dv.classList.add('divider');
    dv.appendChild(el('p', 'sec-k', label));
    dv.appendChild(el('h2', '', (intro && intro.title) || label));
    paras(dv, intro && intro.text);
    holder.insertBefore(dv, back);
    (list || []).forEach(g => {
      const s = section(sec, g.name || g.title || label);
      s.appendChild(el('p', 'date', g.name || ''));
      if (!shy) photo(s, g.pic);
      s.appendChild(el('h2', '', g.title || ''));
      paras(s, g.text); ideas(s, g.ideas);
      const p = PICS[g.pic];
      if (shy && p) {
        const f = s.appendChild(el('div', 'flap'));
        const i = f.appendChild(el('img')); i.src = p.src + '.webp'; i.alt = p.alt || ''; i.loading = 'lazy';
        const c = f.appendChild(el('button', 'flap-cover', 'Lift the flap?')); c.type = 'button'; c.setAttribute('aria-expanded', 'false');
      }
      holder.insertBefore(s, back);
    });
  });
  if (book.backTitle) document.getElementById('back-t').textContent = book.backTitle;
  if (book.backText) document.getElementById('back-p').textContent = book.backText;

  // ---- the notebook ----
  const bookEl = document.getElementById('book');
  const pages = [...holder.querySelectorAll(':scope > .page')];
  const prev = document.getElementById('prev'), next = document.getElementById('next');
  const pno = document.getElementById('pno'), lampsBox = document.getElementById('lamps');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) bookEl.classList.add('still');
  const dayPages = pages.filter(p => p.dataset.day);
  const lastIdx = dayPages.length ? pages.indexOf(dayPages[dayPages.length - 1]) : 1;
  let cur = 0;
  let show;

  const SEEN = 'mist-diary-seen';
  let seen = []; try { seen = JSON.parse(localStorage.getItem(SEEN) || '[]'); } catch {}
  const lamps = dayPages.slice(-14).map(() => lampsBox.appendChild(document.createElement('i')));
  const lampDays = dayPages.slice(-14);

  show = function (i, fromUser = true) {
    cur = Math.max(0, Math.min(pages.length - 1, i));
    pages.forEach((p, k) => {
      p.classList.toggle('gone', k < cur);
      p.classList.toggle('under', k > cur);
      p.classList.toggle('deep', k > cur + 1);
      p.style.zIndex = pages.length - k;
      const here = k === cur;
      p.inert = !here; p.setAttribute('aria-hidden', String(!here));
    });
    const p = pages[cur];
    prev.disabled = cur === 0; next.disabled = cur === pages.length - 1;
    prev.setAttribute('aria-label', p.dataset.day && dayPages.indexOf(p) > 0 ? 'Turn back a page (a day earlier)' : 'Turn back a page');
    pno.textContent = p.getAttribute('aria-label');
    if (p.dataset.day && !seen.includes(p.dataset.day)) { seen.push(p.dataset.day); try { localStorage.setItem(SEEN, JSON.stringify(seen.slice(-400))); } catch {} }
    lamps.forEach((l, k) => { l.classList.toggle('lit', seen.includes(lampDays[k].dataset.day)); l.classList.toggle('here', lampDays[k] === p); });
    document.querySelectorAll('.marks button').forEach(b => b.setAttribute('aria-current', String(b.dataset.go === p.dataset.sec)));
    if (fromUser) {
      const h = p.dataset.day || (p.classList.contains('divider') ? p.dataset.sec : '');
      history.replaceState(null, '', h ? '#' + h : location.pathname);
    }
  }
  function leafTo(target) {
    if (still) return show(target);
    show(0, false);
    let k = 0;
    const step = () => { if (k >= target) return show(target, false); k++; show(k, false); setTimeout(step, k === 1 ? 520 : 140); };
    setTimeout(step, 650);
  }
  const fromHash = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h) return lastIdx;
    const i = pages.findIndex(p => p.dataset.day === h || (p.classList.contains('divider') && p.dataset.sec === h));
    return i >= 0 ? i : lastIdx;
  };
  leafTo(fromHash());

  prev.addEventListener('click', () => show(cur - 1));
  next.addEventListener('click', () => show(cur + 1));
  document.addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || e.target.closest('input,textarea')) return;
    if (e.key === 'ArrowLeft') { show(cur - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { show(cur + 1); e.preventDefault(); }
  });
  let sx = null, sy = 0;
  bookEl.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  bookEl.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) show(cur + (dx < 0 ? 1 : -1));
  });
  document.querySelectorAll('.marks button').forEach(b => b.addEventListener('click', () =>
    show(b.dataset.go === 'days' ? lastIdx : pages.findIndex(p => p.dataset.sec === b.dataset.go))));

  // calendar: one month at a time, written days are buttons
  const cal = document.getElementById('cal'), grid = document.getElementById('cal-grid');
  const months = [...new Set(dayPages.map(p => p.dataset.day.slice(0, 7)))];
  let month = months[months.length - 1] || today.slice(0, 7);
  function drawCal() {
    grid.textContent = '';
    const [y, m] = month.split('-').map(Number);
    document.getElementById('cal-h').textContent = new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    const mi = months.indexOf(month);
    document.getElementById('cal-pm').disabled = mi <= 0;
    document.getElementById('cal-nm').disabled = mi < 0 || mi >= months.length - 1;
    ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].forEach(d => { const s = grid.appendChild(el('span', 'dow', d)); s.setAttribute('aria-hidden', 'true'); });
    const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7, len = new Date(y, m, 0).getDate();
    for (let i = 0; i < lead; i++) grid.appendChild(el('span'));
    for (let d = 1; d <= len; d++) {
      const key = `${month}-${String(d).padStart(2, '0')}`;
      const idx = pages.findIndex(p => p.dataset.day === key);
      let c;
      if (idx >= 0) {
        c = el('button', '', String(d)); c.type = 'button';
        c.setAttribute('aria-label', pages[idx].getAttribute('aria-label') + ': ' + pages[idx].querySelector('h2').textContent);
        if (key === today) c.classList.add('is-today');
        if (idx === cur) c.setAttribute('aria-current', 'true');
        c.addEventListener('click', () => { cal.close(); show(idx); });
      } else c = el('span', 'd', String(d));
      grid.appendChild(c);
    }
  }
  document.getElementById('cal-pm').addEventListener('click', () => { month = months[Math.max(0, months.indexOf(month) - 1)]; drawCal(); });
  document.getElementById('cal-nm').addEventListener('click', () => { month = months[Math.min(months.length - 1, months.indexOf(month) + 1)]; drawCal(); });
  document.getElementById('cal-btn').addEventListener('click', () => {
    const p = pages[cur]; if (p.dataset.day) month = p.dataset.day.slice(0, 7);
    drawCal(); cal.showModal();
  });

  // a little heart on every guess (kept on this device only)
  const HK = 'mist-diary-hearts';
  let hearts = {}; try { hearts = JSON.parse(localStorage.getItem(HK) || localStorage.getItem('mist-diary-metoo') || '{}'); } catch {}
  document.querySelectorAll('.guesses li').forEach(li => {
    const pg = li.closest('.page'), text = li.textContent;
    const key = (pg.dataset.day || pg.getAttribute('aria-label')) + ':' + text.slice(0, 60);
    const b = li.appendChild(el('button', 'heart')); b.type = 'button'; b.innerHTML = HEART;
    b.setAttribute('aria-label', 'I like this guess');
    b.setAttribute('aria-pressed', String(!!hearts[key]));
    li.addEventListener('click', e => {
      if (e.target.closest('.heart')) return;
      e.stopPropagation();
      const armed = li.classList.contains('phantom');
      closeChooser();
      if (armed) { li.classList.remove('phantom'); pencilTo(b, () => b.click()); return; }
      document.querySelectorAll('.guesses li.phantom').forEach(x => x.classList.remove('phantom'));
      li.classList.add('phantom');
    });
    b.addEventListener('click', () => {
      if (hearts[key]) delete hearts[key]; else { hearts[key] = 1; b.classList.remove('draw'); void b.offsetWidth; b.classList.add('draw'); }
      b.setAttribute('aria-pressed', String(!!hearts[key]));
      try { localStorage.setItem(HK, JSON.stringify(hearts)); } catch {}
    });
  });

  const peek = document.getElementById('peek');
  document.querySelectorAll('.photo').forEach(b => b.addEventListener('click', () => {
    const img = document.getElementById('peek-img');
    img.src = b.dataset.big; img.alt = b.dataset.name;
    document.getElementById('peek-name').textContent = b.dataset.name;
    document.getElementById('peek-credit').textContent = b.dataset.credit;
    peek.showModal();
  }));
  [peek, cal].forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
  document.querySelectorAll('.flap-cover').forEach(c => c.addEventListener('click', () => {
    c.closest('.flap').classList.add('open'); c.setAttribute('aria-expanded', 'true');
  }));

  // ---- the reader's pencil: touch a spot, see a phantom of what it could draw, touch again and the pencil draws it.
  // Marks stay on this device only (localStorage), like writing in your own copy. Notes only if the reader writes one.
  const MK = 'mist-diary-marks';
  let marks = {}; try { marks = JSON.parse(localStorage.getItem(MK) || '{}'); } catch {}
  const saveMarks = () => { try { localStorage.setItem(MK, JSON.stringify(marks)); } catch {} };
  const SHAPES = {
    heart: 'M20 33 C9 26 4.5 19.5 6.5 12.5 C8.5 6.5 16 5.5 20 12 C24 5.5 31.5 6.5 33.5 12.5 C35.5 19.5 31 26 20 33 Z',
    star: 'M20 5 C21.5 11 23 14 29.5 14.8 C24.5 18.5 23.5 21 25.5 28 C20.5 24.5 19.5 24.5 14.5 28 C16.5 21 15.5 18.5 10.5 14.8 C17 14 18.5 11 20 5 Z',
    note: 'M8 30 C14 27 26 27 33 30',
  };
  const svgShape = (type, cls) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 40 40'); s.setAttribute('class', cls); if (type === 'note' && cls === 'line') s.setAttribute('preserveAspectRatio', 'none');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', SHAPES[type]); p.setAttribute('pathLength', '100'); s.appendChild(p);
    return s;
  };
  const keyOf = p => p.dataset.day || p.getAttribute('aria-label');
  const pencil = bookEl.appendChild(el('div', 'pencil'));
  pencil.setAttribute('aria-hidden', 'true');
  pencil.innerHTML = '<svg viewBox="0 0 120 20"><rect x="22" y="3" width="80" height="14" rx="5" fill="#fdd891"/><rect x="22" y="3" width="80" height="4" rx="2" fill="#fde7b8"/><rect x="96" y="3" width="16" height="14" rx="6" fill="#f0706a"/><rect x="90" y="3" width="8" height="14" fill="#c8c6da"/><path d="M22 3 C12 6 6 9 2 10 C6 11 12 14 22 17 Z" fill="#f6e3c7"/><path d="M2 10 L8 8.2 L8 11.8 Z" fill="#4c4b6d"/></svg>';
  function pencilTo(target, done, pt) {
    if (still) return done();
    const br = bookEl.getBoundingClientRect(), r = target.getBoundingClientRect();
    const x = pt ? pt.x : r.left + r.width / 2, y = pt ? pt.y : r.top + r.height / 2;
    pencil.style.transform = `translate(${x - br.left}px, ${y - br.top - 18}px) rotate(-38deg)`;
    pencil.classList.add('busy');
    setTimeout(() => { done(); setTimeout(() => { pencil.classList.remove('busy'); pencil.style.transform = ''; }, 650); }, 420);
  }
  function drawMark(page, m, animate) {
    const layer = page.querySelector('.ink') || page.appendChild(el('div', 'ink'));
    const w = el('div', 'mark mark-' + m.type); w.style.left = m.x + '%'; w.style.top = m.y + '%'; w.style.setProperty('--r', (m.r || 0) + 'deg');
    w.appendChild(svgShape(m.type, 'line'));
    if (m.type === 'note') w.appendChild(el('span', '', m.text || ''));
    if (animate) w.classList.add('drawing');
    w.addEventListener('click', e => { e.stopPropagation(); openChooser(page, e, m, w); });
    layer.appendChild(w); return w;
  }
  pages.forEach(p => (marks[keyOf(p)] || []).forEach(m => drawMark(p, m)));

  let chooser = null;
  function closeChooser() { if (chooser) { chooser.remove(); chooser = null; } document.querySelectorAll('.guesses li.phantom').forEach(x => x.classList.remove('phantom')); }
  function openChooser(page, e, existing, markEl) {
    closeChooser();
    const pr = page.getBoundingClientRect();
    const x = existing ? existing.x : ((e.clientX - pr.left) / pr.width) * 100, y = existing ? existing.y : ((e.clientY - pr.top) / pr.height) * 100;
    chooser = page.appendChild(el('div', 'chooser')); chooser.style.left = x + '%'; chooser.style.top = y + '%';
    const opts = existing ? [['rub', 'Rub it out']] : [['heart', 'Draw a heart here'], ['star', 'Draw a star here'], ['note', 'Write a note here']];
    opts.forEach(([type, label]) => {
      const b = chooser.appendChild(el('button', 'ghost ghost-' + type)); b.type = 'button'; b.setAttribute('aria-label', label);
      b.appendChild(type === 'rub' ? el('span', '', 'rub out') : svgShape(type === 'note' ? 'note' : type, 'line'));
      if (type === 'note') b.appendChild(el('span', '', 'note'));
      b.addEventListener('click', ev => {
        ev.stopPropagation(); closeChooser();
        const list = marks[keyOf(page)] = marks[keyOf(page)] || [];
        if (type === 'rub') { pencilTo(markEl, () => { markEl.classList.add('rubbing'); setTimeout(() => markEl.remove(), 400); list.splice(list.indexOf(existing), 1); saveMarks(); }); return; }
        const m = { type, x: +x.toFixed(1), y: +y.toFixed(1), r: Math.round(Math.random() * 16 - 8) };
        if (type === 'note') return writeNote(page, m, list);
        pencilTo(page, () => { drawMark(page, m, true); list.push(m); saveMarks(); }, { x: e.clientX, y: e.clientY });
      });
    });
    chooser.querySelector('button').focus({ preventScroll: true });
  }
  function writeNote(page, m, list) {
    const box = page.appendChild(el('form', 'note-in')); box.style.left = m.x + '%'; box.style.top = m.y + '%';
    const inp = box.appendChild(el('input')); inp.maxLength = 80; inp.placeholder = 'write here…'; inp.setAttribute('aria-label', 'Your note (only you will see it)');
    inp.focus();
    let fin = false;
    const done = keep => { if (fin) return; fin = true; box.remove(); const t = inp.value.trim(); if (keep && t) { m.text = t; drawMark(page, m, true); list.push(m); saveMarks(); } };
    box.addEventListener('submit', ev => { ev.preventDefault(); done(true); });
    inp.addEventListener('blur', () => done(true));
    inp.addEventListener('keydown', ev => { if (ev.key === 'Escape') done(false); });
  }
  holder.addEventListener('click', e => {
    const page = e.target.closest('.page');
    if (!page || page !== pages[cur] || page.classList.contains('cover')) return;
    if (e.target.closest('button,a,input,dialog,.flap,.photo,.guesses,.chooser,.note-in')) return;
    if (holder.dataset.dragged) return;
    if (chooser) return closeChooser();
    openChooser(page, e);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeChooser(); });
  const _show = show; show = (i, u) => { closeChooser(); _show(i, u); };

  // page corners: touch the bottom corners to turn (the arrows stay for keyboards and screen readers only)
  const cNext = bookEl.appendChild(el('button', 'corner corner-next')); cNext.type = 'button'; cNext.setAttribute('aria-hidden', 'true'); cNext.tabIndex = -1;
  const cPrev = bookEl.appendChild(el('button', 'corner corner-prev')); cPrev.type = 'button'; cPrev.setAttribute('aria-hidden', 'true'); cPrev.tabIndex = -1;
  cNext.addEventListener('click', () => show(cur + 1)); cPrev.addEventListener('click', () => show(cur - 1));
  // mouse drag to turn, like a swipe
  let mx = null;
  holder.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') mx = e.clientX; });
  holder.addEventListener('pointerup', e => { if (mx === null) return; const dx = e.clientX - mx; mx = null; if (Math.abs(dx) > 90) { e.preventDefault(); show(cur + (dx < 0 ? 1 : -1)); holder.dataset.dragged = '1'; setTimeout(() => delete holder.dataset.dragged, 0); } });
  window.diary = { pages, show: i => show(i), get cur() { return cur; }, pencilTo };
  document.dispatchEvent(new CustomEvent('diary:ready'));
})();
