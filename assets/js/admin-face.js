/* The admin bars: the owner's own picture and name (the first crew profile), as a link to /admin/profiles.
   Always the first one, whatever profile was last picked there, so a shared or recorded screen shows only that.
   Only the site owner gets an answer from /api/settings/crew; for everyone else this does nothing. */
(() => {
  const go = () => {
    const bar = document.querySelector('.tza-bar'); if (!bar || document.getElementById('pf-face-link')) return;
    fetch('/api/settings/crew', { credentials: 'same-origin', headers: { 'x-tz': '1' } }).then(r => r.ok ? r.json() : null).then(j => {
      const list = (j && j.profiles) || []; if (!list.length) return;
      const p = list[0];
      const a = document.createElement('a'); a.id = 'pf-face-link'; a.className = 'pf-as'; a.href = '/admin/profiles';
      a.setAttribute('aria-label', 'Profiles: ' + p.name);
      const f = document.createElement('span'); f.className = 'pf-face'; f.style.setProperty('--s', '30px'); f.setAttribute('aria-hidden', 'true');
      if (p.pic) { const i = document.createElement('img'); i.src = p.pic; i.alt = ''; f.append(i) } else f.textContent = (p.name || '?').charAt(0);
      const t = document.createElement('span'); t.textContent = p.name;
      a.append(f, t);
      const status = document.getElementById('status');
      if (status && status.parentNode === bar) status.after(a); else bar.append(a);
    }).catch(() => {});
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', go); else go();
})();
