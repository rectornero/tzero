/* The scrapbook page (/scrapbook): Ache's 24 stickers and the reader's save file. All data comes from save.js (window.TZSAVE),
   which scene.js loads; nothing here talks to a server. Stickers are earned by reading, exploring and playing (Nero, 2 Dec 2026); once earned they stay stuck in their slot,
   like a real album. Clicking one makes Ache talk about it. Empty slots show an honest hint and, where it counts, progress. */
(() => {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
  const go = () => {
    const SV = window.TZSAVE, TZ = window.TZ || {};
    const say = t => TZ.speak && TZ.speak(t, 3);
    if (TZ.addLines) {
      TZ.addLines('scrapbook', ['My scrapbook. I curated it. With my face.', 'Every sticker is earned. Reading, looking around, bothering me. The hints are honest. I checked.', 'No timers in here. Take a year. Take ten. The stickers will wait.', 'Stuck for good. Real stickers don\'t move. Neither do I. Unless you let me out.', 'Empty slots aren\'t sad. They\'re suspense.', 'I lick every sticker before I hide it. Kidding. I don\'t have a mouth.']);
      TZ.addLines('rules', ['House rules. I wrote them. Nero wrote them. The studio wrote them. Good rules.', 'No dailies. No streaks. If a game guilt-trips you, tell me. I\'ll have words with it.', 'Rewards from play. Not from clocks. Clocks are for walls.', 'Nothing expires here. Except my patience. Kidding. It\'s infinite. Mostly.']);
      TZ.addLines('savefile', ['Your save file. It lives in your browser. I live in the HTML. We\'re neighbours.', 'Nothing in here leaves your computer. I checked. I sniffed the network tab.', 'Delete it if you want. I\'ll pretend I don\'t know you. I\'ll remember. Emotionally.', 'A save code! Like the old games. Write it on a sticky note. Lose it. Classic.']);
      TZ.addLines('sticker', ['That one\'s mine. They\'re all mine. You\'re borrowing them.', 'Don\'t peel it. It\'s stuck for life. Like me to this site.', 'Earned. Not found. Earned. Big difference.']);
    }
    const S = SV.data(), book = document.getElementById('book');
    const n = SV.count(), total = SV.STICKERS.length;

    /* counter + one star per sticker */
    document.getElementById('count-n').textContent = n;
    const stars = document.getElementById('stars');
    SV.STICKERS.forEach(s => { const li = el('li'); if (S.stickers[s.id]) li.className = 'on'; stars.append(li) });
    if (S.stickers.crown) document.getElementById('count').classList.add('done');

    /* how far along a countable sticker is (shown under its hint) */
    const pagesSeen = Object.keys(S.pages);
    const readN = Object.keys(S.read).length;
    const has = p => pagesSeen.some(x => x === p || x === p + '.html');
    const PROGRESS = {
      'bookworm': () => [Math.min(readN, 5), 5],
      'polaroid': () => [Math.min(readN, 10), 10],
      'o-cousin': () => [['/games', '/story', '/studio'].filter(has).length + (pagesSeen.some(x => x.startsWith('/posts')) ? 1 : 0), 4],
      'vhs': () => [Math.min(pagesSeen.filter(x => /^\/games\/[^/]+$/.test(x)).length, 3), 3],
      'tapes': () => [['devlog', 'studio', 'archive'].filter(t => S.tapes[t]).length, 3],
    };
    /* the pages */
    const groups = Object.entries(SV.GROUPS);
    const turn = (deg, id) => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0; return ((h % 100) / 100) * deg };
    const pages = [];
    groups.forEach(([g, title], i) => {
      const page = el('section', 'page p' + (i % 2 ? 'r' : 'l'));
      page.dataset.g = g;
      const list = SV.STICKERS.filter(s => s.g === g), have = list.filter(s => S.stickers[s.id]).length;
      const head = el('header', 'page-head');
      head.append(el('h2', '', title), el('span', 'page-n', have + ' / ' + list.length));
      const slots = el('div', 'sb-slots');
      list.forEach(s => slots.append(slot(s)));
      page.append(head, slots, el('span', 'page-no', String(i + 1)));
      book.append(page); pages.push(page);
    });
    /* the crown: the last page, only when every sticker is found */
    const crown = el('section', 'page crown-page' + (S.stickers.crown ? ' got' : ''));
    crown.dataset.g = 'crown';
    if (S.stickers.crown) {
      crown.append(el('h2', '', 'Complete'), slot(SV.CROWN), el('p', 'crown-note', SV.CROWN.note));
    } else {
      const lock = el('div', 'crown-lock');
      lock.append(el('span', 'crown-q', '★'), el('p', '', 'There\'s one more sticker. It shows up here when the other ' + total + ' are found. ' + (total - n) + ' to go. No rush. Really.'));
      crown.append(el('h2', '', 'The last page'), lock);
    }
    book.append(crown);

    function slot(s) {
      const got = S.stickers[s.id];
      const d = el('div', 'sb-slot' + (got ? ' got' : ''));
      if (got) {
        const b = el('button', 'stk'); b.type = 'button'; b.dataset.id = s.id; b.dataset.say = 'sticker';
        b.style.setProperty('--r', turn(16, s.id) - 8 + 'deg');
        const img = el('img'); img.src = SV.IMG(s.id); img.alt = s.name; img.width = 140; img.height = 140; img.loading = 'lazy'; img.draggable = false;
        b.append(img);
        b.setAttribute('aria-label', s.name + ': ' + s.note);
        d.append(b, el('span', 'slot-name', s.name), el('span', 'slot-date', 'earned ' + SV.date(got)));
        b.addEventListener('click', () => { b.classList.remove('boop'); void b.offsetWidth; b.classList.add('boop'); say(s.note) });
      } else {
        d.setAttribute('aria-label', 'Empty slot. How to earn it: ' + s.hint);
        d.append(el('span', 'slot-q', '?'), el('span', 'slot-hint', s.hint));
        if (PROGRESS[s.id]) {
          const [a, b] = PROGRESS[s.id]();
          const bar = el('span', 'slot-prog'); bar.style.setProperty('--p', Math.round(a / b * 100) + '%');
          bar.append(el('span', 'slot-prog-n', a + ' / ' + b)); d.append(bar);
        }
      }
      return d;
    }

    /* the save file */
    const read = Object.entries(S.read).sort((a, b) => b[1].at - a[1].at);
    const stats = document.getElementById('stats');
    const stat = (k, v) => { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); stats.append(d) };
    stat('Save started', SV.date(S.first));
    stat('Visits', String(S.visits));
    stat('Articles finished', String(read.length));
    stat('Pages seen', String(Object.keys(S.pages).length));
    stat('Stickers', n + ' / ' + total + (S.stickers.crown ? ' + ★' : ''));
    const list = document.getElementById('read-list');
    if (!read.length) list.append(el('li', 'empty', 'None yet. Read one to the end and it shows up here (and Ache has a sticker for you).'));
    read.forEach(([slug, r]) => {
      const li = el('li'), a = el('a', '', r.t || slug); a.href = '/post/' + slug;
      li.append(a, el('span', 'meta', (r.s ? r.s + ' · ' : '') + SV.date(r.at))); list.append(li);
    });
    if (S.open && !S.read[S.open.slug]) {
      const o = document.getElementById('open'), a = el('a', 'btn', 'Continue "' + S.open.t + '" →'); a.href = '/post/' + S.open.slug;
      o.append(el('span', 'tag', 'Where you stopped'), el('p', '', 'You were ' + S.open.p + '% through it.'), a);
      o.hidden = false;
    }
    document.querySelector('.savefile').dataset.say = 'savefile';

    const code = document.getElementById('code'), msg = document.getElementById('code-msg');
    document.getElementById('copy').onclick = () => {
      const c = SV.exportCode(); code.value = c;
      const ok = () => { msg.textContent = 'Copied. Paste it in another browser\'s scrapbook to carry your save.' };
      (navigator.clipboard ? navigator.clipboard.writeText(c).then(ok) : Promise.reject()).catch(() => { code.select(); msg.textContent = 'Here it is: copy the code from the box.' });
    };
    document.getElementById('load').onclick = () => {
      if (!code.value.trim()) { msg.textContent = 'Paste a save code in the box first.'; return }
      if (SV.importCode(code.value)) { msg.textContent = 'Save loaded!'; say('A save code! Welcome back, whoever you are. You look familiar.'); setTimeout(() => location.reload(), 1400) }
      else msg.textContent = 'That code doesn\'t look like a TZERØ save. It should start with TZ1-.';
    };
    // two clicks to delete, no pop-up dialogs
    const wipe = document.getElementById('wipe'), wmsg = document.getElementById('wipe-msg');
    let armed = 0;
    wipe.onclick = () => {
      if (!armed) { armed = setTimeout(() => { armed = 0; wipe.textContent = 'Delete my save file'; wmsg.textContent = '' }, 6000); wipe.textContent = 'Yes, delete everything'; wmsg.textContent = 'Click again to delete. Your stickers too.'; say('Wait. Your stickers too? Think about the stickers.'); return }
      clearTimeout(armed); SV.wipe(); wmsg.textContent = 'Deleted. Fresh save started.'; say('Who are you? Never seen you before. Hi. Read something and I\'ll hand you a sticker.');
      setTimeout(() => location.reload(), 1600);
    };
    if (window.TZ && TZ.bindTilt) TZ.bindTilt(document.querySelector('.rules').parentNode);
    // Ache comments on the state of your scrapbook once
    setTimeout(() => say(n === 0 ? 'Empty! Perfect. Read an article to the end and the first one sticks itself in. I\'ll guard the book.' : n === total ? 'Every sticker. You absolute legend. I mean: acceptable.' : n < 6 ? n + ' stickers. A start. A good start. The best start in the universe.' : n + ' of ' + total + '. You\'re good at this. Suspiciously good.'), 1500);
  };
  window.TZSAVE ? go() : addEventListener('tz:save-ready', go, { once: true });
})();
