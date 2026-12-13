/* Atlas of inspirations (13 Dec 2026): the picture board. A card opens its lesson (and the studio it came from) in a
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
  board.parentNode.addEventListener('click', e => {
    const b = e.target.closest('.at-card'); if (b) open(b.closest('.at-c'), b);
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
})();
