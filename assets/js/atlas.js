/* The Atlas on the Artache page (13 Dec 2026): postcards that turn over on click; the picture board. A card opens its lesson (and the studio it came from) in a
   dialog with previous/next; the studio buttons filter the board. /atlas#lesson-<game> opens that lesson. */
(() => {
  const board = document.querySelector('.at-board'), dlg = document.querySelector('.at-dlg');
  if (!board || !dlg) return;
  const pic = dlg.querySelector('.at-dlg-pic'), body = dlg.querySelector('.at-dlg-body');
  let list = [], at = -1, opener = null;
  const shown = () => [...document.querySelectorAll('.at-c')].filter(c => !c.hidden);
  function open(card, from) {
    list = shown(); at = list.indexOf(card); if (at < 0) return;
    const img = card.querySelector('img');
    pic.style.backgroundImage = img ? 'url("' + (img.currentSrc || img.src) + '")' : '';
    pic.style.backgroundPosition = img ? img.style.objectPosition : '';
    body.innerHTML = card.querySelector('.at-full').innerHTML;
    const h = body.querySelector('h2'); if (h) h.id = 'at-dlg-h';
    dlg.querySelector('.at-prev').disabled = at === 0;
    dlg.querySelector('.at-next').disabled = at === list.length - 1;
    if (!dlg.open) { opener = from || card.querySelector('.at-card'); dlg.showModal() }
    body.scrollTop = 0; dlg.scrollTop = 0;
    history.replaceState(null, '', '#' + card.id);
  }
  // a postcard turns over on click (Nero, 13 Dec 2026); "Read the whole postcard" and the new places open the card view
  board.closest('section').addEventListener('click', e => {
    const r = e.target.closest('.pc-read'); if (r) { open(r.closest('.at-c'), r); return }
    const b = e.target.closest('.at-card'); if (!b) return;
    const c = b.closest('.at-c');
    if (b.classList.contains('at-open')) { open(c, b); return }
    const on = !c.classList.contains('flipped');
    c.classList.toggle('flipped', on); b.setAttribute('aria-pressed', String(on));
    b.querySelector('.pc-back').setAttribute('aria-hidden', String(!on));
    b.querySelector('.pc-front').setAttribute('aria-hidden', String(on));
  });
  dlg.querySelector('.at-x').addEventListener('click', () => dlg.close());
  dlg.querySelector('.at-prev').addEventListener('click', () => at > 0 && open(list[at - 1]));
  dlg.querySelector('.at-next').addEventListener('click', () => at < list.length - 1 && open(list[at + 1]));
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close() });
  dlg.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' && at < list.length - 1) open(list[at + 1]);
    if (e.key === 'ArrowLeft' && at > 0) open(list[at - 1]);
  });
  dlg.addEventListener('close', () => { history.replaceState(null, '', location.pathname); if (opener) opener.focus() });
  // filter by studio
  document.querySelectorAll('.at-f').forEach(f => f.addEventListener('click', () => {
    document.querySelectorAll('.at-f').forEach(x => x.setAttribute('aria-pressed', String(x === f)));
    board.querySelectorAll('.at-c').forEach(c => { c.hidden = !!f.dataset.f && c.dataset.studio !== f.dataset.f });
  }));
  const h = decodeURIComponent(location.hash.slice(1));
  const c = h && document.getElementById(h);
  if (c && c.classList.contains('at-c')) open(c);
  // /studio#studio-<key> (links from articles and rooms): show that studio's postcards, or open it if it has none yet
  const st = /^studio-([a-z0-9-]+)$/.exec(h);
  if (st) {
    const f = document.querySelector('.at-f[data-f="' + st[1] + '"]');
    if (f) { f.click(); document.getElementById('atlas').scrollIntoView() }
    else { const p = document.getElementById('place-' + st[1]); if (p) open(p) }
  }
})();
