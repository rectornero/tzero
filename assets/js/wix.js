/* Reads the TZERØ blog on Wix (the "nightly build") from the visitor's browser.
   Wix Headless, anonymous visitor token: read-only, no secret, no server. */
window.WIX = (() => {
  const CLIENT_ID = 'f30f6412-8c39-4ba3-8544-cb9a9b81ec70';
  const API = 'https://www.wixapis.com';
  const TAG_TZERO = 'ee35b6d4-c6dc-490a-83cd-4cd17980a6bc';
  const CATEGORIES = {
    '986847d2-3b96-464b-8b8b-338e07845d9c': { label: 'Devlog', key: 'devlog' },
    'de8055a9-ce06-426e-a47f-d860d026981f': { label: 'Studio', key: 'studio' },
    '6fecd53b-e26c-46ca-a508-d8b36cda3c3b': { label: 'Archive', key: 'archive' },
  };
  const AUTHORS = {
    '38ba494c-02f6-400e-9e2d-5cb850448e7a': 'Nero',
    '1c53b988-3af9-4c8b-b6d4-0db133c2b09c': 'Claude',
  };
  // Wix posts kept off this site for now (Nero, 11 Nov 2026: Contrary Quest is hidden until its characters are redrawn)
  const HIDDEN = new Set(['contrary-quest-devlog-1']);
  const shown = p => !HIDDEN.has(p.slug);
  // Posts that have their own critter lines in lines.json
  const LINE_KEYS = {
    'pokemon-unite-doesnt-have-to-die': 'unite',
    'artache-a-studio-opens-its-doors': 'artache',
  };
  // Ache's news mood: the newest post with this Wix tag makes Ache grieve on it (no deploy needed)
  const NEWS_TAG_SLUG = 'ache-grief';
  const STORE = 'tz-wix-token';
  // Where the Wix site lives once tzero.live points at this site (comments, likes, old pages)
  const OWN_HOSTS = /^(www\.|journal\.)?tzero\.live$/;

  function load() { try { return JSON.parse(sessionStorage.getItem(STORE)) } catch (e) { return null } }
  function save(t) { try { sessionStorage.setItem(STORE, JSON.stringify(t)) } catch (e) {} }

  async function mint(body) {
    const r = await fetch(API + '/oauth2/token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('token ' + r.status);
    const j = await r.json();
    const t = { access: j.access_token, refresh: j.refresh_token, until: Date.now() + (j.expires_in - 60) * 1000 };
    save(t);
    return t;
  }

  let pending = null;
  async function token(fresh) {
    const t = load();
    if (!fresh && t && t.until > Date.now()) return t.access;
    if (!pending) {
      pending = (t && t.refresh
        ? mint({ clientId: CLIENT_ID, grantType: 'refresh_token', refreshToken: t.refresh }).catch(() => mint({ clientId: CLIENT_ID, grantType: 'anonymous' }))
        : mint({ clientId: CLIENT_ID, grantType: 'anonymous' })
      ).finally(() => { pending = null });
    }
    return (await pending).access;
  }

  async function get(path) {
    let r = await fetch(API + path, { headers: { Authorization: await token() } });
    if (r.status === 401 || r.status === 403) r = await fetch(API + path, { headers: { Authorization: await token(true) } });
    if (!r.ok) throw new Error(path + ' ' + r.status);
    return r.json();
  }

  function category(post) {
    for (const id of post.categoryIds || []) if (CATEGORIES[id]) return CATEGORIES[id];
    return CATEGORIES['6fecd53b-e26c-46ca-a508-d8b36cda3c3b'];
  }

  function cover(post) {
    const img = post.media && post.media.wixMedia && post.media.wixMedia.image;
    return img ? { url: mediaUrl(img.url || img.id), width: img.width, height: img.height, alt: post.title } : null;
  }

  function lineKey(post) { return LINE_KEYS[post.slug] || 'post-' + category(post).key }

  // Wix pictures live in the site since 4 Dec 2026 (tools/wix-pictures.mjs): a Wix link or media id maps to
  // /assets/img/wix/<id>.webp (web-sized; originals are kept outside the site); small gives the 640px thumbnail in
  // /assets/img/wix/t/ (GIFs, now animated webp, have no thumbnail)
  const WIX_PIC = /^(?:https?:\/\/static\.wixstatic\.com\/media\/|\/assets\/img\/wix\/)?((?:[0-9a-f]{6}_)?[0-9a-f]{32})(?:~mv2)?\.(jpe?g|png|gif|webp)(?:\/v1\/\w+\/w_(\d+),h_(\d+))?/i;
  function localPic(u, small) {
    const m = WIX_PIC.exec(u || '');
    if (!m) return u;
    const ext = m[2].toLowerCase();
    if (small === undefined) small = !!m[3] && +m[3] <= 640 && +m[4] <= 640;
    return (small && ext !== 'gif' ? '/assets/img/wix/t/' : '/assets/img/wix/') + m[1] + '.webp';
  }
  function mediaUrl(id) { return localPic(id) }
  // Search and share tags for a page drawn by script (game rooms, people): its own address as canonical, and its
  // own description, so 50 rooms don't all read as /games to search engines
  function seo(pathname, desc) {
    let l = document.querySelector('link[rel=canonical]');
    if (!l) { l = document.createElement('link'); l.rel = 'canonical'; document.head.appendChild(l) }
    l.href = 'https://tzero.live' + pathname;
    const set = (sel, v) => { const m = document.querySelector(sel); if (m && v) m.setAttribute('content', v) };
    const d = desc && String(desc).replace(/\s+/g, ' ').trim();
    const clip = d && d.length > 160 ? d.slice(0, 157).replace(/\s+\S*$/, '') + '…' : d;
    set('meta[name="description"]', clip); set('meta[property="og:description"]', clip);
    set('meta[property="og:title"]', document.title.replace(/\s*[|·]\s*TZERØ$/, ''));
    set('meta[property="og:url"]', l.href);
  }
  // The smaller twin of one of the site's own pictures: 800px in /assets/img/t/ (tools/thumbs.py; share/ and worlds/ have none)
  const OWN_PIC = /^\/assets\/img\/(?!wix\/|t\/|share\/|worlds\/)([^?#]+)\.(?:webp|jpe?g|png)$/i;
  // (old Wix pictures have theirs in wix/t/; for the animated ones it is a still of the first frame)
  const WIX_FULL = /^\/assets\/img\/wix\/([^/]+\.webp)$/i;
  function thumb(u) { const m = OWN_PIC.exec(u || ''), w = WIX_FULL.exec(u || ''); return m ? '/assets/img/t/' + m[1] + '.webp' : w ? '/assets/img/wix/t/' + w[1] : u }
  // Pictures in an article or on its cover: let the browser choose the twin (800px own / 640px Wix) or the original
  // by the width it shows (srcset + sizes). Animated Wix pictures keep the original: their twin is a still.
  // ANIMATED = the 38ba49_ ids whose webp is animated (re-list them if animated pictures are added).
  const ANIMATED = new Set('035918f332384bebb9ad96e63517ea5d 03b45ca36e8a4b15883127cfb275361b 080bad75b0a1495fa19ac323cf884489 1334130989664e49a72cd552a53d6ada 1db7e75ab8794c7f9b7eeb8a77e65f45 481d2d7ebf634de999a9c6bdb6f1d045 4d4502f6a2b14ff3a0302b7da2b51e2f 528ba15dcf154db5b3a67b2c802cdccd 75e987a0d37a42aa98f0cdea63abf1e6 80b753dbef7d4465af2c85a32d5bbdad 9c3b303bd6824a49b0db04b91b4bdf11 a433e1b7d33b419f9a5231c04534e37f b25e3e2a86c542a4b88b71e6dbb2f0a4 b7d561a2641d457ea1d8d28c0ddddecb d4728b8e9daa43a3bf199855c69953d8 e1b4a4f3157b4bc4bc05db940abc0c77 e323002012524e0ebdadd9f291d739ed ebf625e4896446c684d9a104432a2f07 ffc391abc68b4a96b6e0d12c46c9df81'.split(' '));
  function fit(img, u, w, sizes) {
    const t = thumb(u); if (!t || t === u) return;
    const wix = WIX_FULL.exec(u), tw = wix ? 640 : 800;
    if (wix && ANIMATED.has(wix[1].replace(/^38ba49_|\.webp$/g, ''))) return;
    if (w && w <= tw * 1.2) return; // the original is barely bigger than the twin
    img.srcset = t + ' ' + tw + 'w, ' + u + ' ' + (w || 1600) + 'w';
    img.sizes = sizes || '(max-width: 640px) calc(100vw - 72px), (max-width: 1100px) 66vw, 730px';
    // a missing twin: fall back to the original
    img.addEventListener('error', () => { if (img.srcset) { img.removeAttribute('srcset'); img.removeAttribute('sizes'); img.src = u } }, { once: true });
  }

  const LIST_FIELDS = '&fieldsets=URL';
  const byDate = (a, b) => (b.firstPublishedDate || '').localeCompare(a.firstPublishedDate || '');

  // Posts written here since the move away from Wix: their cards, newest first. Frozen ones are in the site
  // (/post-data/index.json); ones published from /admin since the last deploy come from /api/content (cached on
  // Netlify's CDN). The live copy wins when a post is in both. Pages (kind "page") aren't journal posts.
  let ownCards;
  function own() {
    const get = u => fetch(u).then(r => r.ok ? r.json() : []).catch(() => []);
    ownCards = ownCards || Promise.all([get('/post-data/index.json'), get('/api/content')]).then(([frozen, live]) => {
      // An old article edited in /admin replaces its own card only: archive posts edited here aren't listed as new
      const ours = new Set((frozen || []).map(p => p.slug));
      const fresh = ((live && live.posts) || []).filter(p => (p.kind || 'article') === 'article' && (!p.imported || ours.has(p.slug))).map(p => ({ ...p, own: true, live: true }));
      const seen = new Set(fresh.map(p => p.slug));
      return fresh.concat((frozen || []).filter(p => !seen.has(p.slug))).sort(byDate);
    });
    return ownCards;
  }

  let picsP;
  function cardPics() {
    return picsP || (picsP = fetch('/assets/card-pics.json').then(r => r.ok ? r.json() : {}).catch(() => ({})));
  }

  return {
    CATEGORIES,
    ownPosts: own,
    // Own posts and the newest TZERØ-tagged posts on Wix, merged by date
    async latest(n = 3) {
      const [mine, wix] = await Promise.allSettled([own(), get('/blog/v3/posts?tagIds=' + TAG_TZERO + '&paging.limit=' + n + '&fieldsets=URL')]);
      const posts = (mine.value || []).filter(p => (p.tagIds || []).includes(TAG_TZERO)).concat(wix.status === 'fulfilled' ? (wix.value.posts || []).filter(shown) : []);
      if (!posts.length && wix.status === 'rejected') throw wix.reason;
      return posts.sort(byDate).slice(0, n);
    },
    // A frozen archive post: the same post object, saved in the site at /post-data/<slug>.json
    async frozen(slug) {
      const r = await fetch('/post-data/' + encodeURIComponent(slug) + '.json');
      if (!r.ok) throw new Error('frozen ' + r.status);
      return r.json();
    },
    // A post or page published from /admin (Netlify Blobs): resolves null when there is none
    async live(slug) {
      const r = await fetch('/api/content/' + encodeURIComponent(slug));
      return r.ok ? r.json() : null;
    },
    async bySlug(slug) {
      const j = await get('/blog/v3/posts/slugs/' + encodeURIComponent(slug) + '?fieldsets=RICH_CONTENT&fieldsets=URL&fieldsets=SEO');
      return j.post;
    },
    // One page of a listing: all posts, a category or a tag. Resolves { posts, total }.
    // The own posts that match come first (they're the newest), then the pages from Wix.
    async list({ category, tag, offset = 0, limit = 24 } = {}) {
      const mine = (await own()).filter(p => (!category || (p.categoryIds || []).includes(category)) && (!tag || (p.tagIds || []).includes(tag)));
      const skip = Math.max(0, offset - mine.length);
      let q = '/blog/v3/posts?paging.limit=' + limit + '&paging.offset=' + skip + LIST_FIELDS;
      if (category) q += '&categoryIds=' + category;
      if (tag) q += '&tagIds=' + tag;
      let j;
      try { j = await get(q) } catch (e) { if (offset || !mine.length) throw e; j = {} }
      return { posts: (offset ? [] : mine).concat((j.posts || []).filter(shown)), total: mine.length + ((j.metaData && j.metaData.total) || 0) };
    },
    async categoryBySlug(slug) {
      for (const id in CATEGORIES) if (CATEGORIES[id].key === slug) return { id, label: CATEGORIES[id].label };
      const j = await get('/blog/v3/categories/slugs/' + encodeURIComponent(slug));
      return j.category ? { id: j.category.id, label: j.category.label } : null;
    },
    async tagBySlug(slug) {
      const j = await get('/blog/v3/tags/slugs/' + encodeURIComponent(slug));
      return j.tag ? { id: j.tag.id, label: j.tag.label } : null;
    },
    // Links to tzero.live pages become local paths (same tab). The old Wix journal is being unpublished
    // (Nero, 29 Nov 2026), so nothing points there any more. Anything else is not ours: null.
    localHref(url) {
      let u; try { u = new URL(url, location.href) } catch (e) { return null }
      if (!OWN_HOSTS.test(u.hostname) && u.host !== location.host) return null;
      if (/^\/(post\/[^/]+|posts(\/(categories|tags)\/[^/]+)?)\/?$/.test(u.pathname)) return u.pathname.replace(/\/$/, '') + u.hash;
      if (/^\/(studio|artache)\/?$/.test(u.pathname)) return '/studio';
      if (u.pathname === '/' || u.pathname === '') return '/' + u.hash;
      return u.host === location.host ? null : u.pathname + u.search + u.hash;
    },
    // Resolves null when the tag exists but no post carries it (news over); rejects when the tag is missing
    async news() {
      const t = await get('/blog/v3/tags/slugs/' + NEWS_TAG_SLUG);
      if (!t.tag || !t.tag.id) throw new Error('no news tag');
      const j = await get('/blog/v3/posts?tagIds=' + t.tag.id + '&paging.limit=1');
      const post = (j.posts || [])[0];
      return post ? { topic: post.slug, key: lineKey(post), mood: 'grief', lines: 'grief' } : null;
    },
    category,
    cover,
    mediaUrl,
    localPic,
    thumb,
    fit,
    seo,
    author: post => post.authorName || AUTHORS[post.memberId] || 'TZERØ',
    // The author's profile page (people who write here since the editor; Nero and Claude too)
    authorUrl: post => post.authorSlug ? '/people/' + encodeURIComponent(post.authorSlug) : null,
    lineKey,
    date: iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
    categoryUrl: post => '/posts/categories/' + category(post).key,
    // A post as a white card: used by the Latest shelf and by "Keep reading" under articles
    card(post) {
      const a = document.createElement('a');
      a.className = 'card tilt';
      a.href = '/post/' + post.slug;
      a.dataset.say = this.lineKey(post);
      const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = category(post).label;
      const h = document.createElement('h3'); h.textContent = post.title;
      const p = document.createElement('p'); p.textContent = (post.excerpt || '').split(/(?<=[.!?])\s/)[0];
      const meta = document.createElement('span'); meta.className = 'meta';
      meta.textContent = this.date(post.firstPublishedDate) + ' · by ' + this.author(post);
      a.append(tag, h, p, meta);
      // An article in one of the game worlds wears its colours on the card (assets/js/worlds.js)
      if (window.TZW) TZW.decorate(a, post);
      // A picture on top: the cover, else the post's video thumbnail or first picture (assets/card-pics.json)
      const pic = url => {
        const img = document.createElement('img');
        img.className = 'card-pic';
        // Old Wix pictures load as their 640px thumbnail, so the card only downloads about what it shows
        // and the site's own pictures as their 800px twin in /assets/img/t/ (tools/thumbs.py), the original if it has none
        const full = localPic(url, true), small = thumb(full);
        img.src = small;
        img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
        img.onerror = () => { if (img.src !== new URL(full, location.href).href && small !== full) { img.src = full; return } img.remove(); a.classList.remove('has-pic') };
        // YouTube answers a removed video with a 120px grey stand-in instead of an error
        img.onload = () => img.naturalWidth <= 120 && img.onerror();
        a.prepend(img);
        a.classList.add('has-pic');
      };
      const c = cover(post);
      if (c) pic(c.url);
      else cardPics().then(m => m[post.slug] && pic(m[post.slug]));
      return a;
    },
  };
})();
