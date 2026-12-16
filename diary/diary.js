// Mist's Diary: the ring notebook. Pages are stacked oldest first (cover, the days, then Playing and Making behind
// their bookmarks). On landing the cover opens and the notebook leafs forward to today, the last written page.
// Turning back a page goes one day back; the calendar jumps to any written day.
(() => {
  const book = document.getElementById('book');
  const pages = [...document.querySelectorAll('#pages > .page')];
  const prev = document.getElementById('prev'), next = document.getElementById('next');
  const pno = document.getElementById('pno'), lampsBox = document.getElementById('lamps');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) book.classList.add('still');
  const days = pages.filter(p => p.dataset.day);
  const todayIdx = pages.indexOf(days[days.length - 1]);
  let cur = 0;

  // lamps: one per written day, lit once you have read it (kept on this device only)
  const SEEN = 'mist-diary-seen';
  let seen = []; try { seen = JSON.parse(localStorage.getItem(SEEN) || '[]'); } catch {}
  const lamps = days.map(() => lampsBox.appendChild(document.createElement('i')));

  const fmt = p => p.dataset.day ? p.getAttribute('aria-label') : p.dataset.sec === 'cover' ? 'The cover'
    : p.classList.contains('back') ? 'The last page' : p.getAttribute('aria-label');

  function show(i, fromUser = true) {
    cur = Math.max(0, Math.min(pages.length - 1, i));
    pages.forEach((p, k) => {
      p.classList.toggle('gone', k < cur);
      p.classList.toggle('under', k > cur);
      p.style.zIndex = pages.length - k;
      const here = k === cur;
      p.inert = !here; p.setAttribute('aria-hidden', String(!here));
    });
    const p = pages[cur];
    prev.disabled = cur === 0; next.disabled = cur === pages.length - 1;
    const d = days.indexOf(p);
    prev.setAttribute('aria-label', d > 0 ? 'Turn back a page (a day earlier)' : 'Turn back a page');
    pno.textContent = fmt(p);
    if (p.dataset.day && !seen.includes(p.dataset.day)) {
      seen.push(p.dataset.day); try { localStorage.setItem(SEEN, JSON.stringify(seen)); } catch {}
    }
    lamps.forEach((l, k) => { l.classList.toggle('lit', seen.includes(days[k].dataset.day)); l.classList.toggle('here', k === d); });
    document.querySelectorAll('.marks button').forEach(b => b.setAttribute('aria-current', String(b.dataset.go === p.dataset.sec)));
    if (fromUser) {
      const h = p.dataset.day || (p.dataset.sec !== 'days' && p.classList.contains('divider') ? p.dataset.sec : '');
      history.replaceState(null, '', h ? '#' + h : location.pathname);
    }
  }

  // landing: closed cover, then it opens and leafs forward to the target page
  function leafTo(target) {
    if (still) return show(target);
    show(0, false);
    let k = 0;
    const step = () => { if (k >= target) return show(target); k++; show(k, false); setTimeout(step, k === 1 ? 520 : 150); };
    setTimeout(step, 650);
  }
  const fromHash = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h) return todayIdx;
    const byDay = pages.findIndex(p => p.dataset.day === h);
    if (byDay >= 0) return byDay;
    const bySec = pages.findIndex(p => p.dataset.sec === h);
    return bySec >= 0 ? bySec : todayIdx;
  };
  leafTo(fromHash());

  prev.addEventListener('click', () => show(cur - 1));
  next.addEventListener('click', () => show(cur + 1));
  document.addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || e.target.closest('input,textarea')) return;
    if (e.key === 'ArrowLeft') { show(cur - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { show(cur + 1); e.preventDefault(); }
  });
  // swipe: right-to-left turns forward, left-to-right turns back
  let sx = null, sy = 0;
  book.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  book.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) show(cur + (dx < 0 ? 1 : -1));
  });

  // bookmarks: Days opens today, the others their first page
  document.querySelectorAll('.marks button').forEach(b => b.addEventListener('click', () =>
    show(b.dataset.go === 'days' ? todayIdx : pages.findIndex(p => p.dataset.sec === b.dataset.go))));

  // calendar: written days are buttons
  const cal = document.getElementById('cal'), grid = document.getElementById('cal-grid');
  function drawCal() {
    grid.textContent = '';
    ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].forEach(d => { const s = grid.appendChild(document.createElement('span')); s.className = 'dow'; s.textContent = d; s.setAttribute('aria-hidden', 'true'); });
    const first = new Date(2026, 11, 1), lead = (first.getDay() + 6) % 7;
    for (let i = 0; i < lead; i++) grid.appendChild(document.createElement('span'));
    const last = days[days.length - 1].dataset.day;
    for (let d = 1; d <= 31; d++) {
      const key = `2026-12-${String(d).padStart(2, '0')}`;
      const idx = pages.findIndex(p => p.dataset.day === key);
      let el;
      if (idx >= 0) {
        el = document.createElement('button'); el.type = 'button';
        el.setAttribute('aria-label', pages[idx].getAttribute('aria-label') + ': ' + pages[idx].querySelector('h2').textContent);
        if (key === last) el.classList.add('is-today');
        if (idx === cur) el.setAttribute('aria-current', 'true');
        el.addEventListener('click', () => { cal.close(); show(idx); });
      } else { el = document.createElement('span'); el.className = 'd'; }
      el.textContent = d; grid.appendChild(el);
    }
  }
  document.getElementById('cal-btn').addEventListener('click', () => { drawCal(); cal.showModal(); });

  // me too, on every guess (kept on this device only)
  const ME = 'mist-diary-metoo';
  let me = {}; try { me = JSON.parse(localStorage.getItem(ME) || '{}'); } catch {}
  document.querySelectorAll('.guesses li').forEach((li, i) => {
    const key = (li.closest('.page').dataset.day || li.closest('.page').getAttribute('aria-label')) + ':' + i;
    const b = li.appendChild(document.createElement('button'));
    b.type = 'button'; b.className = 'metoo'; b.textContent = 'me too';
    b.setAttribute('aria-pressed', String(!!me[key]));
    b.addEventListener('click', () => {
      me[key] = !me[key]; if (!me[key]) delete me[key];
      b.setAttribute('aria-pressed', String(!!me[key]));
      try { localStorage.setItem(ME, JSON.stringify(me)); } catch {}
    });
  });

  // little photos open big
  const peek = document.getElementById('peek');
  document.querySelectorAll('.photo').forEach(b => b.addEventListener('click', () => {
    const img = document.getElementById('peek-img');
    img.src = b.dataset.big; img.alt = b.dataset.name;
    document.getElementById('peek-name').textContent = b.dataset.name;
    document.getElementById('peek-credit').textContent = b.dataset.credit;
    peek.showModal();
  }));
  [peek, cal].forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

  // our games: lift the flap (and put it back)
  document.querySelectorAll('.flap-cover').forEach(c => c.addEventListener('click', () => {
    const f = c.closest('.flap'); f.classList.add('open'); c.setAttribute('aria-expanded', 'true');
  }));
})();
