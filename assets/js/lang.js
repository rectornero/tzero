/* Italian mode (6 Dec 2026). Loaded in <head> of every page,
   before anything is drawn, so an Italian reader never sees the English page flash first.
   - The language is ?lang=it|en (then remembered), else the reader's earlier choice in this browser, else Italian
     when the browser's first language is Italian, else English.
   - In Italian it sets <html lang="it">, keeps the page hidden for a moment (at most 1.5 s, see site.css) and loads
     i18n.js, which puts the Italian text on the page from /assets/i18n/it.json.
   - Articles have their own Italian copy in /post-data/it/<slug>.json: TZI18N.post() swaps it in before post.js
     draws the article, and TZI18N.cards() gives cards their Italian titles. No server, no function calls. */
(() => {
  const V = 'a8bbbbf1cc'; // bump when it.json or the article copies change (they are cached by the browser)
  const root = document.documentElement, KEY = 'tz-lang';
  let lang = null;
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'it' || q === 'en') { lang = q; localStorage.setItem(KEY, q) }
    else lang = localStorage.getItem(KEY);
  } catch (e) {}
  if (lang !== 'it' && lang !== 'en') lang = /^it\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '') ? 'it' : 'en';
  const get = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
  const slugKey = s => encodeURIComponent(s);
  let cardsP = null;
  const api = window.TZI18N = {
    lang, V,
    set(l) { try { localStorage.setItem(KEY, l) } catch (e) {} const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.href) },
    // An article in Italian: its Italian copy laid over the English post (same pictures, links and blocks)
    post(p) {
      if (lang !== 'it' || !p || !p.slug) return Promise.resolve(p);
      return get('/post-data/it/' + slugKey(p.slug) + '.json?v=' + V).then(it => {
        if (!it) return { ...p, i18nMissing: true };
        const out = { ...p };
        for (const k of ['title', 'excerpt', 'richContent', 'ache', 'ng', 'spoilers']) if (it[k] != null) out[k] = it[k];
        // Edited in /admin after it was translated: the Italian copy shows, with a note that the English is newer
        if (it.from && p.lastPublishedDate && it.from !== p.lastPublishedDate) out.i18nOlder = true;
        out.i18n = 'it';
        return out;
      });
    },
    // Cards (lists of posts): Italian titles and excerpts
    cards(list) {
      if (lang !== 'it' || !Array.isArray(list)) return Promise.resolve(list);
      cardsP = cardsP || get('/post-data/it/index.json?v=' + V).then(x => x || {});
      return cardsP.then(m => list.map(p => p && m[p.slug] ? { ...p, ...m[p.slug] } : p));
    },
  };
  // The switch, next to search in the header: it names the other language, in that language
  const sw = () => {
    const hud = document.querySelector('body > header .hud');
    if (!hud || hud.querySelector('.lang-btn')) return;
    const to = lang === 'it' ? 'en' : 'it', b = document.createElement('button');
    b.type = 'button'; b.className = 'hud-btn lang-btn'; b.lang = to; b.dataset.noI18n = '';
    b.textContent = to.toUpperCase();
    b.title = to === 'it' ? 'Leggi il sito in italiano' : 'Read the site in English';
    // the spoken name starts with the letters on the button, so voice control ("click IT") finds it
    b.setAttribute('aria-label', to.toUpperCase() + ', ' + (to === 'it' ? 'leggi il sito in italiano' : 'read the site in English'));
    b.onclick = () => api.set(to);
    hud.prepend(b);
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', sw); else sw();
  // TZI18N.ready: settles once the Italian is on the page (i18n.js), at once in English
  api.ready = lang === 'it' ? new Promise(r => { api.done = r; setTimeout(r, 8000) }) : Promise.resolve();
  // Search engines (21 Dec 2026): the Italian page is this page at ?lang=it. The deploy step (cloudflare/build.mjs)
  // writes hreflang en / it / x-default next to each page's canonical. Here they follow a canonical that a script
  // sets or changes (/games, /posts, /people: made here when missing, never for articles, which the deploy step
  // pairs only when their Italian copy exists), and in Italian the canonical names the ?lang=it address, so the
  // Italian page counts as a page of its own instead of a copy of the English one. Nothing visible changes.
  const seo = () => {
    const c = document.querySelector('link[rel=canonical]');
    if (!c || !/^https:\/\/tzero\.live\//.test(c.href)) return;
    const en = new URL(c.href); en.searchParams.delete('lang');
    const it = new URL(en.href); it.searchParams.set('lang', 'it');
    let alts = [...document.querySelectorAll('link[rel=alternate][hreflang]')];
    if (!alts.length) {
      // only once the page is read (the deploy step's own links come right after the canonical), never for articles
      if (document.readyState === 'loading' || /^\/(post|p)\//.test(en.pathname)) return;
      let at = c;
      alts = ['en', 'it', 'x-default'].map(l => { const a = document.createElement('link'); a.rel = 'alternate'; a.hreflang = l; at.after(a); return (at = a) });
    }
    for (const a of alts) { const h = a.hreflang === 'it' ? it.href : en.href; if (a.href !== h) a.href = h }
    const want = lang === 'it' && alts.some(a => a.hreflang === 'it') ? it.href : en.href;
    if (c.href !== want) c.href = want;
  };
  seo();
  new MutationObserver(seo).observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
  addEventListener('DOMContentLoaded', seo);
  if (lang !== 'it') return;
  root.lang = 'it';
  root.classList.add('tz-it', 'tz-it-wait');
  // the deploy step names i18n.js's versioned copy here (/v/<hash>/assets/js/i18n.js)
  const s = document.createElement('script'); s.src = '/assets/js/i18n.js'; s.async = true;
  document.head.appendChild(s);
})();
