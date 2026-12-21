/* The reader save file and Ache's sticker scrapbook. scene.js loads this on every page.
   Everything lives in this browser only (localStorage "tz-save"): no accounts, nothing sent anywhere.
   House rules, from the studio's Statement of Conduct: stickers are EARNED by reading, exploring the rooms and playing
   with Ache, never picked up from the page (Nero, 2 Dec 2026: no collectibles scattered on pages). No timers, no dailies,
   no streaks, no random drops, no duplicates, nothing expires. Other features keep their own block in the same save
   through TZSAVE.get(ns) / TZSAVE.set(ns, obj), and can follow TZSAVE.on('read'|'sticker'|'visit', fn). */
(() => {
  const KEY = 'tz-save', OWN = ['v', 'first', 'last', 'visits', 'pages', 'read', 'open', 'stickers', 'spots', 'tapes'];
  const IMG = id => '/assets/img/stickers/' + id + '.webp';

  /* The 24 stickers. hint = what the empty slot says (Ache's handwriting), find = what Ache says when you find it,
     note = what Ache says about it in the scrapbook. 'crown' is the 25th, given when the other 24 are found. */
  const STICKERS = [
    // Reading: articles read to the end
    { id: 'first-read', g: 'read', name: 'First read', hint: 'Read an article to the end. Any one.', find: 'You read a whole article! To the END! I\'m not crying, it\'s lens fluid.', note: 'Your first article read to the end. I marked the page.' },
    { id: 'bookworm', g: 'read', name: 'Bookworm', hint: 'Read five articles to the end. No rush. They don\'t expire.', find: 'Five articles! You\'re basically staff now. Unpaid. Like me.', note: 'Five articles finished. Glasses included, because you earned them.' },
    { id: 'polaroid', g: 'read', name: 'Ten for the album', hint: 'Read ten articles to the end. I\'ll take a photo.', find: 'Ten articles! Smile. Click. That one\'s going in the album.', note: 'Ten articles finished. I took the photo myself. You blinked. It\'s still good.' },
    { id: 'devlog', g: 'read', name: 'Devlog reader', hint: 'Read a Devlog to the end. That\'s where games get made.', find: 'A devlog! You watched the sausage get made. The sausage is a game. Good sausage.', note: 'You read how a game gets made. Now you know too much. Welcome.' },
    { id: 'loop', g: 'read', name: 'Out of the loop', hint: 'Read one of the old gacha-years articles to the end. They have a note on top.', find: 'You read one from inside the loop. Now you know what it looks like. Stay out here with me.', note: 'A broken chain. The old guides were written inside the loop. You read one from outside it.' },
    // Exploring the journal: rooms visited, pages read to the end
    { id: 'o-cousin', g: 'explore', name: 'Every room', hint: 'Walk through every room in the menu: Games, Story, the studio and all posts.', find: 'Every room! My cousin the Ø says hi. He\'s shy. He waved.', note: 'My cousin, the Ø. He guards the front door. You walked past him into every room.' },
    { id: 'vhs', g: 'explore', name: 'Three rooms of games', hint: 'Open the rooms of three different games on the Games page.', find: 'Three game rooms! Be kind, rewind. Then open a fourth.', note: 'Every game on the shelf has a room. You opened three. This tape remembers which.' },
    { id: 'tapes', g: 'explore', name: 'All three tapes', hint: 'Open the Devlog, Studio and Archive lists. All three.', find: 'Side A, side B and the archive. You played every tape!', note: 'Three tapes: Devlog, Studio, Archive. You listened to all of them. Good ears.' },
    { id: 'last-save', g: 'explore', name: 'The last save', hint: 'Follow the story to its last save point.', find: 'The last save point! Well, the newest one. The story keeps going. So do we.', note: 'The newest save in our story. It glows. I polish it.' },
    { id: 'heartache', g: 'explore', name: 'Heart + ache', hint: 'Read the studio page to the end. That\'s where the name comes from.', find: 'Art plus heartache. You read the whole thing. That\'s my studio.', note: 'Art + heartache = Artache. The heart got a plaster. I applied it. Badly.' },
    { id: 'receipt', g: 'explore', name: 'The fine print', hint: 'Read the Atlas to the bottom. Nobody reads to the bottom.', find: 'The bottom of the map. Nobody travels this far. You did. Good.', note: 'The fine print of the map. There is no fine print. That\'s the point.' },
    { id: 'free-pull', g: 'explore', name: 'The honest pull', hint: 'Read our next-gen pledge to the end.', find: 'You read the pledge. Rate for this sticker: 100%. The only rate I allow.', note: 'A book in an egg. No currency, no pity, no timer. Just the pledge, read to the end.' },
    // Ache's mischief: only when you let Ache out
    { id: 'caught', g: 'ache', name: 'Caught', hint: 'Let me out, then catch me. If you can. Click my star.', find: 'Fine, you caught me. Here. A sticker. Now let go of my point.', note: 'The day you caught me. I let you. Write that down.' },
    { id: 'bedtime', g: 'ache', name: 'Bedtime', hint: 'My bed is the star in the header. Tuck me in.', find: 'A bed AND a sticker? Spoiled. Me. As I should be. zz', note: 'Me, asleep, plugged in. The site works best when I nap.' },
    { id: 'staked', g: 'ache', name: 'The stake', hint: 'Catch me and ask me to stay somewhere. I\'ll hate it.', find: 'A stake. For me. You get a sticker, I get splinters. Fair.', note: 'Where you staked me. I guarded it. Nothing happened. Great job, me.' },
    { id: 'treat', g: 'ache', name: 'Premium yarn', hint: 'Catch me and offer me something nice. I like nice things.', find: 'A treat! Imported yarn! You may have a sticker. One.', note: 'Premium red yarn on a silk pillow. The only acceptable treat.' },
    { id: 'whisper', g: 'ache', name: 'A whisper', hint: 'Catch me and ask for a secret.', find: 'Shh. Secrets come with stickers now. Don\'t spread it. Spread it a little.', note: 'I whispered a secret into this shell. You can hear it if you never stop scrolling.' },
    { id: 'win', g: 'ache', name: 'Mouse wins', hint: 'Catch me and pick a fight. Then win it.', find: 'You beat me. Take the trophy and go. I need to be alone. With the trophy. Give it back.', note: 'The trophy of a mouse that beat Redache. I let you. No, I didn\'t. Ugh.' },
    { id: 'nier', g: 'ache', name: 'The grimoire', hint: 'Beat me on the hardest setting. The one with the book.', find: 'On NieR?! Who ARE you? Take the grimoire. I\'ll be crying in the tomes.', note: 'You beat me on NieR. The pages have recorded it. I asked them not to.' },
    { id: 'ko', g: 'ache', name: 'Mouse K.O.', hint: 'Lose a fight against me. Proudly.', find: 'Mouse K.O.! Here\'s a bandage sticker. I\'m not a monster. I\'m a star.', note: 'For the brave mice who lost to me. Bandages are free here. Everything is.' },
    // Odd corners
    { id: 'secrets', g: 'odd', name: 'secrets.txt', hint: 'Where I live there\'s a terminal. Ask it for a secret.', find: 'You read my secrets file. Fine. Keep this. And the secret.', note: 'cat secrets.txt. My secrets, in a file anyone can read. Security by trust.' },
    { id: 'sudo', g: 'odd', name: 'Permission denied', hint: 'Where I live, try to delete me. Go on. Try.', find: 'You tried to rm -rf me?! Take the sticker and THINK about what you did.', note: 'Proof that you can\'t delete the site manager. Laminate it.' },
    { id: 'seasons', g: 'odd', name: 'Four seasons', hint: 'I change clothes with the seasons. Make me change them. The Skin button.', find: 'You changed my outfit! I look good in everything. Sticker for the stylist.', note: 'Summer, autumn, winter, spring. My wardrobe. I look great in all four.' },
    { id: 'konami', g: 'odd', name: 'The old code', hint: 'An old arcade code still works here. Up, up…', find: 'The old code! Up up down down… you\'re a gamer of culture. Have this.', note: 'The arcade code. Thirty lives? No. One sticker. We respect your time.' },
  ];
  const CROWN = { id: 'crown', g: 'crown', name: 'Redache, crowned', find: 'ALL OF THEM?! You found every sticker. Fine. FINE. Here\'s me. Gold edition. You earned it, honestly.', note: 'Me, crowned. Only for readers who found every sticker. That\'s you. I\'m proud of you. Don\'t tell anyone.' };
  const BY = Object.fromEntries([...STICKERS, CROWN].map(s => [s.id, s]));
  const GROUPS = { read: 'Reading', explore: 'Exploring the journal', ache: 'Ache\'s mischief', odd: 'Odd corners' };

  /* ---------- the save file ---------- */
  const fresh = () => ({ v: 1, first: Date.now(), last: 0, visits: 0, pages: {}, read: {}, open: null, stickers: {}, spots: {}, tapes: {} });
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return Object.assign(fresh(), s) } catch (e) {}
    return fresh();
  }
  let S = load(), canSave = true;
  function write() { if (!canSave) return; try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) { canSave = false } }
  // another tab saved: pick it up so two tabs don't undo each other's stickers
  addEventListener('storage', e => { if (e.key === KEY) S = load() });

  const subs = {};
  function emit(type, detail) {
    (subs[type] || []).forEach(fn => { try { fn(detail) } catch (e) {} });
    document.dispatchEvent(new CustomEvent('tz:save', { detail: Object.assign({ type }, detail) }));
  }

  const path = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  const firstEver = !S.visits;
  // a "visit" is a browser session; the greeting compares with when this browser was last here
  let newVisit = false, gap = 0;
  // a new tab opened from a page the reader was on a moment ago (an article in a new tab) is the same visit: it needs a
  // fresh tab AND 30 minutes away, so the "Save file loaded" card doesn't pop up again in every tab
  const away = !S.last || Date.now() - S.last > 30 * 60e3;
  try { if (!sessionStorage.getItem('tz-visit')) { sessionStorage.setItem('tz-visit', '1'); newVisit = away } } catch (e) { newVisit = away }
  if (newVisit) { gap = S.last ? Date.now() - S.last : 0; S.visits++ }
  const firstHere = !S.pages[path];
  S.pages[path] = (S.pages[path] || 0) + 1;
  S.last = Date.now();
  write();

  /* ---------- small helpers ---------- */
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
  const date = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const count = () => STICKERS.filter(s => S.stickers[s.id]).length;
  const tz = () => window.TZ || {};
  const say = (t, prio, ms) => tz().speak && tz().speak(t, prio == null ? 3 : prio, ms);
  const still = () => document.documentElement.dataset.motion === '2' || matchMedia('(prefers-reduced-motion: reduce)').matches;

  const css = el('link'); css.rel = 'stylesheet'; css.href = '/assets/css/save.css'; document.head.appendChild(css);

  /* ---------- finding a sticker ---------- */
  const queue = [];
  function award(id, from) {
    const s = BY[id]; if (!s || S.stickers[id]) return false;
    S = load(); if (S.stickers[id]) return false; // another tab got it first
    S.stickers[id] = Date.now(); write();
    queue.push({ s, from }); if (queue.length === 1) reveal();
    emit('sticker', { id, name: s.name, count: count(), total: STICKERS.length });
    emit('find', { type: 'sticker', id, item: id });
    if (id !== 'crown' && count() === STICKERS.length) setTimeout(() => award('crown'), 600);
    paintFooter();
    return true;
  }
  // the sticker pops up big, peels into view, then flies down into the scrapbook button
  // On phones (640 px and under) the card is a slim toast (64 px at most) above the reading dock, not a big card in
  // the middle of the screen (review fix 8, 7 Dec 2026)
  const narrow = () => matchMedia('(max-width: 640px)').matches;
  function reveal() {
    const { s, from } = queue[0];
    const pop = el('div', 'stk-pop' + (s.id === 'crown' ? ' gold' : '') + (narrow() ? ' slim' : ''));
    // never with Ache's first-visit greeting on screen at the same moment
    const g = document.querySelector('.say.greet'); if (g) g.classList.remove('on');
    pop.setAttribute('role', 'status');
    const img = el('img'); img.src = IMG(s.id); img.alt = ''; img.width = 160; img.height = 160;
    const n = count();
    const txt = el('div', 'stk-pop-txt');
    txt.append(el('span', 'stk-pop-kick', s.id === 'crown' ? 'Scrapbook complete' : 'Sticker earned · ' + n + ' of ' + STICKERS.length), el('b', '', s.name));
    const open = el('a', 'stk-pop-open', narrow() ? 'Scrapbook →' : 'Open the scrapbook →'); open.href = '/scrapbook';
    txt.append(open);
    const x = el('button', 'stk-pop-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close');
    pop.append(img, txt, x);
    if (from && from.getBoundingClientRect && !still() && !narrow()) {
      const r = from.getBoundingClientRect();
      pop.style.setProperty('--fx', (r.left + r.width / 2 - innerWidth / 2) + 'px');
      pop.style.setProperty('--fy', (r.top + r.height / 2 - innerHeight / 2) + 'px');
      pop.classList.add('from');
    }
    document.body.appendChild(pop);
    tz().sfx && tz().sfx(s.id === 'crown' ? 'win' : 'catch');
    // on a phone Ache's line keeps clear of the pinned menu and the heading too (the card is low, his line high)
    setTimeout(() => { const b = document.querySelector('.say'); if (say(s.find, 3) && b && narrow()) greetSpot(b, s.find) }, 350);
    let gone = false;
    const done = () => {
      if (gone) return; gone = true; pop.classList.add('away');
      setTimeout(() => { pop.remove(); queue.shift(); if (queue.length) reveal() }, 450);
    };
    x.onclick = done;
    setTimeout(done, s.id === 'crown' ? 9000 : 6200);
  }

  /* ---------- the footer link: how many found ---------- */
  let foot = null;
  function paintFooter() {
    const f = document.querySelector('footer .wrap > div:last-child');
    if (!f) return;
    if (!foot) { foot = el('a', 'stk-foot'); foot.href = '/scrapbook'; f.prepend(foot, el('br')) }
    const n = count();
    foot.textContent = n ? 'Ache\'s scrapbook · ' + n + '/' + STICKERS.length + (S.stickers.crown ? ' ★' : '') : 'Ache\'s scrapbook';
  }
  paintFooter();

  /* ---------- reading: what you finished, where you stopped ---------- */
  const slugOf = href => { try { const u = new URL(href, location.origin); if (u.origin !== location.origin) return null; const m = u.pathname.match(/^\/post\/([^/]+?)(?:\.html)?\/?$/); return m ? decodeURIComponent(m[1]) : null } catch (e) { return null } };

  // cards and links to posts you've finished get a small "read" stamp
  function markRead(root) {
    (root || document).querySelectorAll('a.card[href*="/post/"], .save-posts a[href*="/post/"], .side-fresh a[href*="/post/"]').forEach(a => {
      const s = slugOf(a.getAttribute('href'));
      if (s && S.read[s] && !a.classList.contains('is-read')) { a.classList.add('is-read'); a.dataset.readOn = 'read ✓' }
    });
  }
  let mt = 0;
  new MutationObserver(() => { clearTimeout(mt); mt = setTimeout(markRead, 200) }).observe(document.body, { childList: true, subtree: true });
  markRead();

  function trackPost() {
    const slug = slugOf(location.pathname); if (!slug) return;
    const art = document.getElementById('article');
    let done = !!S.read[slug], tick = 0;
    const ready = () => {
      const sheet = art && art.querySelector('.post-sheet');
      const h1 = sheet && sheet.querySelector('h1');
      if (!sheet || !h1) return false;
      // post.js adds the section to the breadcrumb once the post data is in, so read it when needed
      const sectionOf = () => { const c = [...document.querySelectorAll('#crumbs a')]; return c.length > 2 ? c[c.length - 1].textContent : '' };
      const title = h1.textContent.trim();
      if (done) {
        const st = el('p', 'stk-readbefore', 'In your save file: you finished this one on ' + date(S.read[slug].at) + '.');
        h1.after(st);
      }
      const check = () => {
        // post.js can draw the article again (an edit from /admin arrives, a frozen page re-renders): measure the sheet
        // on the page now, never a detached one, whose empty box read as "scrolled to the end" (bug fixed 7 Dec 2026)
        const cur = (art.isConnected && art.querySelector('.post-sheet')) || document.querySelector('#article .post-sheet');
        if (!cur || !cur.isConnected) return;
        const r = cur.getBoundingClientRect(), total = r.height - innerHeight * .6;
        if (!r.height) return;  // not drawn yet
        const v = Math.max(0, Math.min(1, (innerHeight * .4 - r.top) / Math.max(1, total)));
        if (done) return;
        if (v >= .97 || r.bottom < innerHeight * .9) {
          done = true; S = load(); const section = sectionOf();
          S.read[slug] = { t: title, s: section, at: Date.now() };
          if (S.open && S.open.slug === slug) S.open = null;
          write(); emit('read', { slug, title, section });
          const n = Object.keys(S.read).length;
          award('first-read', cur);
          if (n >= 5) award('bookworm', cur);
          if (n >= 10) award('polaroid', cur);
          if (/archive/i.test(section) || document.querySelector('.ache-note')) award('loop', cur);
          if (/devlog/i.test(section)) award('devlog', cur);
        } else if (v > .08 && performance.now() - tick > 1500) {
          // remember the unfinished article so Ache can offer it next time
          tick = performance.now(); S = load(); S.open = { slug, t: title, p: Math.round(v * 100), at: Date.now() }; write();
        }
      };
      addEventListener('scroll', check, { passive: true }); check();
      return true;
    };
    if (!ready()) { const mo = new MutationObserver(() => { if (ready()) mo.disconnect() }); mo.observe(art || document.body, { childList: true, subtree: true }) }
  }

  /* ---------- earned stickers: rooms visited, pages read to the end ----------
     Nothing is hidden on the pages any more (Nero, 2 Dec 2026). Stickers come from reading, walking through the rooms of
     the journal and playing with Ache. Each one has an honest hint in the scrapbook. */
  const seen = p => !!S.pages[p] || !!S.pages[p + '.html'];
  // read a page to its end: the reader scrolled down to where the footer (or the newsletter band) shows
  function readToEnd(id) {
    if (S.stickers[id]) return;
    let scrolled = false;
    const check = () => {
      if (scrollY > 300) scrolled = true;
      const end = document.querySelector('.nl-band, footer');
      if (!scrolled || !end) return;
      if (end.getBoundingClientRect().top < innerHeight * .95) { removeEventListener('scroll', check); award(id, document.querySelector('h1')) }
    };
    addEventListener('scroll', check, { passive: true });
  }
  // Calmer arrivals (19 Dec 2026 review): a sticker earned just by opening a page waits until the reader scrolls past
  // the top, so the card never lands on a page's title before a word of it is read. Leaving without scrolling loses
  // nothing: the next page checks again.
  function onceScrolled(fn) {
    const past = () => scrollY > 160;
    if (past()) return void setTimeout(fn, 1500);
    const go = () => { if (!past()) return; removeEventListener('scroll', go); setTimeout(fn, 900) };
    addEventListener('scroll', go, { passive: true });
  }
  function pages() {
    // every room in the menu: Games, Story, the studio and the list of all posts
    const rooms = ['/games', '/story', '/studio'];
    if (rooms.every(seen) && Object.keys(S.pages).some(p => p.startsWith('/posts')) && !S.stickers['o-cousin']) onceScrolled(() => award('o-cousin'));
    // a game room is /games/<slug>
    const gameRooms = Object.keys(S.pages).filter(p => /^\/games\/[^/]+$/.test(p));
    if (gameRooms.length >= 3 && !S.stickers.vhs) onceScrolled(() => award('vhs'));
    if (path === '/story') {
      const saves = document.querySelectorAll('.saves > .save');
      const last = saves[saves.length - 1];
      if (last && !S.stickers['last-save']) new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { io.disconnect(); setTimeout(() => award('last-save', last), 900) } }, { threshold: .5 }).observe(last);
    }
    if (path === '/studio') readToEnd('heartache');
    if (path === '/atlas') readToEnd('receipt');
    if (path === '/next-gen') readToEnd('free-pull');
    if (path === '/redache') {
      document.addEventListener('click', e => {
        const b = e.target.closest('[data-cmd]'); if (!b) return;
        if (b.dataset.cmd === 'secret') setTimeout(() => award('secrets', b), 900);
        if (b.dataset.cmd === 'rm') setTimeout(() => award('sudo', b), 1100);
      });
    }
    const tape = path.match(/^\/posts\/categories\/(devlog|studio|archive)$/);
    if (tape) {
      S.tapes[tape[1]] = 1; write();
      if (S.tapes.devlog && S.tapes.studio && S.tapes.archive && !S.stickers.tapes) onceScrolled(() => award('tapes'));
    }
    if (path.startsWith('/post/')) trackPost();
  }

  /* ---------- Ache: catching, treats, stakes, beds, fights, outfits ---------- */
  function ache() {
    const chat = document.querySelector('.chat');
    if (chat) {
      // the catch menu gets one more option: the scrapbook
      new MutationObserver(() => {
        if (chat.hidden) return;
        const btns = [...chat.querySelectorAll('.opts button')], bye = btns.find(b => b.textContent === 'Bye!');
        if (!bye || !btns.some(b => b.textContent === 'Fight me!')) return;
        award('caught', chat);
        if (btns.some(b => b.classList.contains('stk-opt'))) return;
        const b = el('button', 'stk-opt', 'My scrapbook'); b.type = 'button';
        b.onclick = e => {
          e.stopPropagation();
          const n = count(), p = chat.querySelector('p'), row = chat.querySelector('.opts');
          p.textContent = n === 0 ? 'Your scrapbook is empty. Read, look around, play with me: stickers come on their own. No timers. I\'ll be watching. Supportively.'
            : n === STICKERS.length ? 'You found all ' + n + '. Every single one. I keep looking at your scrapbook when you\'re not here. It\'s a good scrapbook.'
            : 'You have ' + n + ' of ' + STICKERS.length + '. ' + ['Not bad. For a mouse.', 'The rest are out there. They don\'t expire. Take your time.', 'The scrapbook has a hint under every empty slot. Honest hints. Mostly.'][n % 3];
          const go = el('button', '', 'Open it'); go.type = 'button'; go.onclick = ev => { ev.stopPropagation(); location.href = '/scrapbook' };
          const back = el('button', '', 'Back'); back.type = 'button'; back.onclick = ev => { ev.stopPropagation(); tz().menu ? tz().menu('What else?') : chat.hidden = true };
          row.replaceChildren(go, back);
        };
        bye.before(b);
      }).observe(chat, { childList: true, attributes: true, attributeFilter: ['hidden'] });
      chat.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        const t = b.textContent;
        if (t === 'Want a treat?') setTimeout(() => award('treat', chat), 1800);
        if (t === 'Tell me a secret') setTimeout(() => award('whisper', chat), 2200);
        if (t === 'Stake Ache here') setTimeout(() => award('staked'), 1900);
      }, true);
    }
    const slot = document.getElementById('slot');
    if (slot) new MutationObserver(() => { if (slot.classList.contains('full')) setTimeout(() => award('bedtime', slot), 1200) }).observe(slot, { attributes: true, attributeFilter: ['class'] });
    const fend = document.querySelector('.fend');
    if (fend) new MutationObserver(() => {
      if (fend.hidden) return;
      const h = (fend.querySelector('h3') || {}).textContent || '', p = (fend.querySelector('p') || {}).textContent || '';
      if (/defeated/i.test(h)) { award('win', fend); if (/nier/i.test(p)) award('nier', fend) }
      else if (/k\.o/i.test(h)) award('ko', fend);
    }).observe(fend, { attributes: true, attributeFilter: ['hidden'] });
    const skin = document.getElementById('skin');
    if (skin) skin.addEventListener('click', () => setTimeout(() => award('seasons', skin), 900));
    // up up down down left right left right B A
    const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    let k = 0;
    addEventListener('keydown', e => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      k = key === code[k] ? k + 1 : (key === code[0] ? 1 : 0);
      if (k === code.length) { k = 0; if (!award('konami')) say('Thirty lives? No. You already have the sticker. Respect your time.', 3) }
    });
  }

  /* ---------- the greeting for returning readers ---------- */
  function greet() {
    if (!newVisit || firstEver || path === '/scrapbook') return;
    const days = Math.floor(gap / 864e5), n = count(), read = Object.keys(S.read).length;
    const open = S.open && !S.read[S.open.slug] ? S.open : null;
    let line;
    if (open && slugOf(location.pathname) !== open.slug) line = 'Welcome back. You left "' + open.t + '" at ' + open.p + '%. I kept your page. Don\'t tell anyone I\'m nice.';
    else if (days >= 30) line = 'Oh! You\'re back! The journal waited. Nothing here expires. Studio rule. I made it. I didn\'t make it.';
    else if (days >= 7) line = 'Welcome back! It\'s been ' + days + ' days. Not that I count. I count. No rush, though. There\'s no clock here.';
    else if (days >= 1) line = ['Save file loaded. Hi again!', 'Oh. You\'re back. I wasn\'t waiting. I was coiling. Near the door.', 'Welcome back. I dusted the departures board. With my face.'][S.visits % 3];
    else line = ['Back already? I like you. Don\'t make it weird.', 'Twice in one day. You must really like my site. Nero\'s site. Our site.'][S.visits % 2];
    setTimeout(() => say(line, 3), 2600);

    const t = el('div', 'stk-toast'); t.setAttribute('role', 'status');
    const head = el('span', 'stk-toast-kick', '▶ Save file loaded');
    const stats = el('span', 'stk-toast-stats', 'Visit ' + S.visits + ' · ' + read + ' read · ' + n + '/' + STICKERS.length + ' stickers');
    t.append(head, stats);
    if (open && slugOf(location.pathname) !== open.slug) { const a = el('a', 'stk-toast-go', 'Continue: ' + open.t + ' →'); a.href = '/post/' + open.slug; t.append(a) }
    const sb = el('a', 'stk-toast-book', 'Scrapbook'); sb.href = '/scrapbook'; t.append(sb);
    const x = el('button', 'stk-toast-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); t.append(x);
    const close = () => { t.classList.add('away'); setTimeout(() => t.remove(), 400) };
    x.onclick = close;
    // never on top of a sticker that is popping up at the same moment (both sit low on a phone screen): wait for it
    const show = () => { if (document.querySelector('.stk-pop')) { setTimeout(show, 1500); return } document.body.appendChild(t); setTimeout(close, 10000) };
    setTimeout(show, 1200);
  }
  function welcome() {
    // the very first visit: no toast, just Ache noticing you, once. Since 7 Dec 2026 (review fix 8) it waits for the
    // reader's first scroll or 15 seconds, never comes while a sticker card is up, and sits where it covers neither
    // the heading nor the menu (greetSpot below), instead of over the first five seconds of the page.
    if (!firstEver || path === '/scrapbook') return;
    const line = 'A new reader! I started a save file for you. In your browser. Only yours. Read and explore, and I\'ll hand you stickers.';
    let done = false, timer = 0;
    const go = () => {
      if (done) return;
      if (document.querySelector('.stk-pop')) { clearTimeout(timer); timer = setTimeout(go, 1500); return }
      done = true; clearTimeout(timer); removeEventListener('scroll', onScroll);
      const b = document.querySelector('.say');
      if (!say(line, 3) || !b) return;
      greetSpot(b, line);
    };
    const onScroll = () => { if (scrollY > 24) { removeEventListener('scroll', onScroll); clearTimeout(timer); timer = setTimeout(go, 700) } };
    addEventListener('scroll', onScroll, { passive: true });
    timer = setTimeout(go, 15000);
  }
  // Where the greeting sits (and, on phones, Ache's line about a new sticker): under the pinned bar and under the page's
  // heading when either is in view, at the right edge (site.css .say.greet). It follows the page while it is up, and
  // lets go when Ache says something else.
  function greetSpot(b, line) {
    const avoid = ['header', '.main-nav', 'h1', '.mast-kick', '.mast-line'];
    const place = () => {
      let top = 8;
      avoid.forEach(sel => document.querySelectorAll(sel).forEach(n => {
        const r = n.getBoundingClientRect(); if (r.height && r.bottom > 0 && r.top < innerHeight * .6) top = Math.max(top, r.bottom + 10);
      }));
      // no room left above the fold: sit low on the screen instead, above Ache's dock and the reading dock
      if (top + b.offsetHeight > innerHeight - 90) top = Math.max(8, innerHeight - b.offsetHeight - 90);
      b.style.setProperty('--greet-top', Math.round(top) + 'px');
    };
    b.classList.add('greet'); place();
    addEventListener('scroll', place, { passive: true }); addEventListener('resize', place);
    const mo = new MutationObserver(() => {
      if (b.classList.contains('on') && b.textContent === line) return;
      b.classList.remove('greet'); mo.disconnect(); removeEventListener('scroll', place); removeEventListener('resize', place);
    });
    mo.observe(b, { attributes: true, attributeFilter: ['class'], childList: true, characterData: true, subtree: true });
  }

  window.TZSAVE = {
    STICKERS, CROWN, GROUPS, IMG,
    data: () => (S = load(), S),
    count, award, date,
    get: ns => { if (OWN.includes(ns)) return null; S = load(); return JSON.parse(JSON.stringify(S[ns] || {})) },
    set: (ns, obj) => { if (OWN.includes(ns)) return false; S = load(); S[ns] = obj; write(); return true },
    on: (type, fn) => { (subs[type] = subs[type] || []).push(fn) },
    // save codes: the whole save as text, to carry it to another browser
    exportCode: () => 'TZ1-' + btoa(unescape(encodeURIComponent(JSON.stringify(load())))),
    importCode: code => {
      try {
        const d = JSON.parse(decodeURIComponent(escape(atob(String(code).trim().replace(/^TZ1-/, '')))));
        if (!d || d.v !== 1 || typeof d.stickers !== 'object') return false;
        S = Object.assign(fresh(), d); write(); return true;
      } catch (e) { return false }
    },
    wipe: () => { try { localStorage.removeItem(KEY) } catch (e) {} S = fresh(); S.visits = 1; S.last = Date.now(); S.pages[path] = 1; write() },
  };

  const start = () => { pages(); ache(); greet(); welcome(); emit('visit', { path, first: firstHere }); dispatchEvent(new Event('tz:save-ready')) };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', start) : start();
})();
