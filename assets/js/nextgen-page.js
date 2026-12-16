/* Next-gen pages (/next-gen, /partners, /timeline, /road-to-next-gen, /design-studies), built by tools/nextgen/pages.py.
   - Hearts on the draft principles use the Idea Lab counter (netlify/functions/votes.mjs, ids ng-1..ng-6): one GET per
     page view, cached on the CDN for 60 s, one POST per tap. No polling. The browser remembers its own hearts.
   - The suggestion box and the partner form send one Reader letter (netlify/functions/letters.mjs); the owner reads them on
     /admin/site -> Reader letters.
   - Every mention of "next-gen" outside /next-gen links to /next-gen (the owner, writ 25). */
(() => {
  const MINE = 'tz-ng-hearts';
  const load = () => { try { return JSON.parse(localStorage.getItem(MINE) || '{}') } catch (e) { return {} } };
  const save = m => { try { localStorage.setItem(MINE, JSON.stringify(m)) } catch (e) {} };

  const items = [...document.querySelectorAll('.ng-pr[data-idea]')];
  if (items.length) {
    let mine = load(), counts = {};
    const draw = () => items.forEach(li => {
      const id = li.dataset.idea, b = li.querySelector('.ng-heart'), on = !!mine[id];
      b.setAttribute('aria-pressed', on); b.classList.toggle('on', on);
      b.querySelector('.h').textContent = on ? '♥' : '♡';
      b.querySelector('.c').textContent = String(Math.max(0, counts[id] || 0));
    });
    draw();
    fetch('/api/votes').then(r => r.ok ? r.json() : null).then(d => { if (d && d.counts) { counts = d.counts; draw() } }).catch(() => {});
    items.forEach(li => li.querySelector('.ng-heart').addEventListener('click', async e => {
      const b = e.currentTarget; if (b.disabled) return;
      const id = li.dataset.idea, delta = mine[id] ? -1 : 1;
      if (delta > 0) mine[id] = 1; else delete mine[id];
      counts[id] = Math.max(0, (counts[id] || 0) + delta); save(mine); draw();
      b.disabled = true;
      try {
        const r = await fetch('/api/votes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idea: id, delta }) });
        if (!r.ok) throw new Error('vote');
        const d = await r.json(); if (d && d.counts) counts = d.counts;
      } catch (err) {
        if (delta > 0) delete mine[id]; else mine[id] = 1;
        counts[id] = Math.max(0, (counts[id] || 0) - delta); save(mine);
      }
      b.disabled = false; draw();
    }));
  }

  document.querySelectorAll('form.ng-suggest').forEach(f => f.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = f.querySelector('.ng-msg'), btn = f.querySelector('button[type=submit]'), ta = f.querySelector('textarea');
    const text = ta.value.trim();
    if (!text) { msg.textContent = 'Write a line first.'; return }
    btn.disabled = true; msg.textContent = 'Sending…';
    try {
      const r = await fetch('/api/letters', { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json', 'x-tz': '1' },
        body: JSON.stringify({ post: f.dataset.post, box: f.dataset.box, choice: -1, question: f.dataset.question || '', text, website: f.querySelector('.ng-hp').value }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'send');
      ta.value = ''; msg.textContent = 'Sent. Thank you: the owner reads every one.';
    } catch (err) { msg.textContent = 'That didn’t go through. Try again in a minute.' }
    btn.disabled = false;
  }));

  if (!/^\/next-gen(\.html)?\/?$/.test(location.pathname)) {
    const main = document.querySelector('.shore') || document.body;
    const w = document.createTreeWalker(main, NodeFilter.SHOW_TEXT, { acceptNode: n =>
      /next-gen/i.test(n.nodeValue) && !n.parentElement.closest('a,h1,h2,h3,button,label,textarea,script,style,figure,.slot-what') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
    const hits = []; while (w.nextNode()) hits.push(w.currentNode);
    hits.forEach(t => {
      const parts = t.nodeValue.split(/(next-gen(?: gacha)?)/i); if (parts.length < 2) return;
      const frag = document.createDocumentFragment();
      parts.forEach((s, i) => { if (i % 2) { const a = document.createElement('a'); a.href = '/next-gen'; a.className = 'ng-term'; a.textContent = s; frag.append(a) } else if (s) frag.append(s) });
      t.replaceWith(frag);
    });
  }
})();
