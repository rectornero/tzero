/* The journal's posts, as cards and listings. Since 7 Dec 2026 every listing (/posts, its sections, the homepage's
   Latest, "Fresh from the journal") reads the site's own data: /post-data/index.json, /assets/search.json,
   /assets/games.json and the cards in /api/site. Wix (Wix Headless, anonymous visitor token: read-only, no secret)
   is only asked for what the site doesn't keep: tag pages, Ache's news tag, and a post that was never saved here. */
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
    '38ba494c-02f6-400e-9e2d-5cb850448e7a': 'Artache',
    '1c53b988-3af9-4c8b-b6d4-0db133c2b09c': 'Claude',
  };
  // Wix posts kept off this site for now (the owner, 11 Nov 2026: Contrary Quest is hidden until its characters are redrawn)
  // + the owner, 15 Dec 2026: articles tied to the channel or to the owner as a persona, hidden for review (tools/hidden.json)
  const HIDDEN = new Set(['contrary-quest-devlog-1', '1-0-metagame-analysis-zenless-zone-zero', '1-0-pull-priorities-jiyan-yinlin-wuthering-waves', '1-1-quality-of-life-changes-wuthering-waves', '1-2-free-s-rank-selector-best-pick-neverness-to-everness', '1-5-patch-special-program-recap-discussion-zenless-zone-zero', '10-reasons-why-zzz-is-now-my-favorite-gacha', '1st-anniversary-banners-honkai-star-rail', '2-5-banners-tierlist-honkai-star-rail', '2-5-special-program-discussion-honkai-star-rail', '5-0-livestream-flash-news-genshin-could-genshin-impact', '7-2-tournament-player-talks-pokémon-tcg-pocket', 'a-channel-for-everyone', 'account-build-guide-version-1-1-wuthering-waves', 'account-build-skill-point-focus-tierlist-v-2-1-honkai-star-rail', 'acheron-nihility-focus-tierlist-v-2-1-honkai-star-rail', 'addressing-the-controversy-revisiting-e1-e2-tier-list-honkai-star-rail', 'adventurers-guild-featured-content-cycle', 'aether-gazer-in-2024-what-s-new-aether-gazer', 'all-characters-zzz-vs-hsr', 'all-meta-decks-for-each-pack-pokémon-tcg-pocket', 'angel-beats-review', 'back-to-gacha-my-mistakes-with-hsr', 'beginner-guide-pulls-shop-ash-echoes', 'best-pokémon-for-beginners-tierlist-oct-2024-pokémon-unite', 'beyond-not-against', 'brand-new-days-tzerø-s-horizons-for-2026', 'breaking-the-habit', 'bushiroad-aiming-to-be-the-1-tcg-company', 'catersaur-ex-single-line-pokémon-tcg-pocket', 'catersaur-ex-the-tiniest-meta-contender-pokémon-tcg-pocket', 'celebi-ex-serperior-f2p-deck-pokémon-tcg-pocket', 'chain-attacks-update-zenless-zone-zero', 'character-discussion-simona-sword-of-convallaria', 'character-guide-danjin-wuthering-waves', 'character-guide-gengchen-aether-gazer', 'character-guide-lingguang-aether-gazer', 'character-guide-robin-honkai-star-rail', 'character-guides-leonide-sword-of-convallaria', 'character-starter-guide-col-sword-of-convallaria', 'character-starter-guide-faycal-sword-of-convallaria', 'character-starter-guide-maitha-sword-of-convallaria', 'cocoa-character-guide-sword-of-convallaria', 'consulting-firms-identity-persona-5', 'coromon-videogame-reviews', 'dailies-building-made-easy-aether-gazer', 'dark-dark-darkrai-pokémon-unite', 'devlog-1-free-and-miriam', 'eidolon-1-2-tierlist-honkai-star-rail', 'ellen-trailer-reaction-zenless-zone-zero', 'emergency-patch-oct-19-darkrai-buff-pokémon-unite', 'epic-standard-weapons-tierlist-girls-frontline-2', 'essential-beginners-guide-girls-frontline-2', 'first-impressions-early-review-zenless-zone-zero', 'first-impressions-gameplay-review-girls-frontline-2-exilium', 'first-impressions-sword-of-convallaria', 'freezing-rush-part-2-patch-nov-1-2024-pokémon-unite', 'freezing-rush-patch-breakdown-pokémon-unite', 'from-zerø', 'gacha-changes-2026', 'game-design-bits-ren-py-visual-novel-making', 'game-overview-neverness-to-everness', 'gearing-leadership-easy-guide-ash-echoes', 'genetic-apex-trainer-cards-tierlist-pokémon-tcg-pocket', 'genshin-impact-main-events', 'global-launch-tips-gameplay-and-what-to-expect-pokémon-tcg-pocket', 'guides-made-easy-jinhsi-wuthering-waves', 'halloweeen-rewards-f2p-p2w-pokémon-unite', 'hollow-zero-in-depth-review-zenless-zone-zero', 'how-i-kept-going-back-honkai-star-rail', 'how-not-to-play-rhythm-games', 'how-striving-for-beauty-led-me-astray', 'how-to-best-spend-gems-pokémon-unite', 'how-to-keep-playing-and-avoiding-gacha-addiction-pokémon-unite', 'hsr-s-meta-future-talk-part-1-3', 'ideator-claude-tester-how-starchasers-gets-made', 'imaginarium-theater-starter-guide-genshin-impact', 'in-depth-guide-anomalies-zenless-zone-zero', 'introducing-tzero-a-resource-optimal-tiering-team', 'introduction-to-beyblade-x', 'jade-pure-fiction-meta-follow-up-best-support-honkai-star-rail', 'jinhsi-needs-a-specific-sub-dps-type-wuthering-waves', 'jinwu-character-guide-aether-gazer', 'july-24-big-team-announcement-zenless-zone-zero', 'just-don-t-play-gacha-games-and-social-relevance', 'last-minute-focus-yinlin-weapon-banners-wuthering-waves', 'lets-talk-about-gacha-rhythm-games', 'looking-for-tzerø-experiencing-beauty-in-games', 'machamp-ex-pokémon-tcg-pocket', 'madoka-walpurgisnacht-rising-worst-film-best-ending', 'march-2024-meta-account-building-honkai-star-rail', 'mawaru-penguindrum-review', 'meowchamp-ex-pokémon-tcg-pocket', 'miguel-character-guide-sword-of-convallaria', 'momo-skill-gear-priorities-sword-of-convallaria', 'mp4s-01-the-bell-of-fate-tolls', 'mp4s-02-risky-survival-strategy', 'mp4s-mawaru-penguindrum-analysis', 'my-journey-honkai-star-rail', 'nero-on-the-end-of-unite', 'nero-on-uchikoshi-and-ai', 'nero-s-nightly-considerations', 'new-gacha-rates-ninetales-legendary-skin-pokémon-unite', 'new-game-review', 'new-year-weekly-schedule', 'nier-automata-review', 'no-game-no-life-review', 'ocarina-of-time-is-back-and-safe-is-fine', 'our-voyage-s-future', 'overexplained-guide-momo-sword-of-convallaria', 'overexplained-guide-simona-sword-of-convallaria', 'overwatch-hero-ux-d-va', 'overwatch-hero-ux-symmetra', 'overwatch-hero-ux-torbjörn', 'overwatch-heroes-ux', 'patch-2-4-to-2-5-best-choices-for-your-account-honkai-star-rail', 'petit-planet-banners-what-an-outfit-costs', 'play-first-film-later', 'pokemon-champions-didnt-kill-the-gamble-it-killed-the-wait', 'pokemon-unite-is-ending', 'pokémon-unite-master-rank-with-you', 'pokémon-violet-blind-run', 'post-christmas-patch-scizor-darkrai-pokémon-unite', 'prerelease-live-first-impressions-zenless-zone-zero', 'press-review-06-12-2017', 'press-review-13-12-2017', 'psycho-pass-review', 'pulling-for-edda-and-going-all-in-sword-of-convallaria', 'quick-reroll-guide-sword-of-convallaria', 'quitting-gacha', 'ratchet-clank-2016', 're-zero-review', 'recruitment-tips-roster-building-pokémon-champions', 's-verthandi-event-made-easy-get-an-s-rank-character-for-free-aether-gazer', 'saber-vs-phainon-collection-pressure-regret-and-choosing-with-intention-honkai-star-rail', 'sakurai-doesnt-use-ai-and-still-says-dont-ignore-it', 'sensor-tower-gacha-revenue-analysis-september-2024', 'shadowverse-worlds-beyond-review', 'should-you-pull-rappa-honkai-star-rail', 'spend-rationally-the-hidden-costs-of-gacha-game-subscriptions', 'spending-rationally-episode-2-battle-passes', 'spice-and-wolf-review', 'spice-and-wolf-s2-review', 'starchasers-five-hundred-decisions', 'starchasers-interview-nero-the-patch-we-didnt-plan', 'starchasers-studio-notes-our-cast', 'starchasers-studio-notes-the-art-wave', 'starchasers-studio-notes-the-cost-of-remembering', 'start-with-your-favorite-element-now-nov-2024-anniversary-aether-gazer', 'starter-series-tyranitar-whimsical-tricks-pokémon-champions', 'state-of-aether-gazer-2026', 'state-of-ash-echoes-2026', 'state-of-genshin-impact-2026', 'state-of-girls-frontline-2-2026', 'state-of-honkai-star-rail-2026', 'state-of-pokemon-tcg-pocket-2026', 'state-of-shadowverse-worlds-beyond-2026', 'state-of-sword-of-convallaria-2026', 'state-of-vanguard-dear-days-2026', 'state-of-wuthering-waves-2026', 'steam-is-filling-up-with-clones-nero-isnt-worried', 'suzume-closes-every-door', 'tarot-whispers-tierlist-sword-of-convallaria', 'temtem-preview', 'temtem-videogame-reviews', 'terror-in-resonance-review', 'the-day-we-gathered-here', 'the-endless-endgame-paradox', 'the-firefly-drama-a-psychological-standpoint-honkai-star-rail', 'the-real-problem-with-shadowverse-worlds-beyond', 'the-star-rail-situation-jul-2025', 'the-videogame-journal-backstory', 'the-videogame-journal-what-to-expect-in-2025', 'tickets-expire-pokémon-unite', 'to-play-or-not-to-play-the-gacha-game-dilemma', 'ultimate-account-build-guide-summer-2024-honkai-star-rail', 'ultimate-guide-characters-ash-echoes', 'ultimate-guide-memory-traces-ash-echoes', 'ultimate-guide-nexus-ash-echoes', 'vanguard-dear-days-cost-model', 'w-engines-tierlist-zenless-zone-zero', 'what-a-small-studio-keeps-from-bioware', 'what-brought-me-back-to-genshin-impact', 'why-i-chose-feixiao-as-my-main-honkai-star-rail', 'why-i-thought-i-d-quit-gacha-games', 'zhu-yuan-last-minute-impressions-zenless-zone-zero']);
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
    set('meta[property="og:title"]', document.title.replace(/\s*[|·]\s*(Artache|Artache)$/, ''));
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
  // (/post-data/index.json); ones published from /admin since the last deploy are listed in /api/site (cards), the
  // one function call every page view already makes. The live copy wins when a post is in both. Pages (kind "page")
  // aren't journal posts.
  const getJSON = (u, empty) => fetch(u).then(r => r.ok ? r.json() : empty).catch(() => empty);
  const site = () => window.TZSITE || (window.TZSITE = fetch('/api/site' + (window.TZPAGEKEY ? '/' + window.TZPAGEKEY : '')).then(r => r.ok ? r.json() : {}).catch(() => ({})));
  const liveCards = () => Promise.resolve(site()).then(s => s && Array.isArray(s.cards) ? s.cards : null).catch(() => null);
  let ownCards;
  function own() {
    ownCards = ownCards || Promise.all([getJSON('/post-data/index.json', []), liveCards()]).then(([frozen, live]) => {
      // An old article edited in /admin replaces its own card only: archive posts edited here aren't listed as new
      const ours = new Set((frozen || []).map(p => p.slug));
      const fresh = (live || []).filter(p => (p.kind || 'article') === 'article' && (!p.imported || ours.has(p.slug))).map(p => ({ ...p, own: true, live: true }));
      const seen = new Set(fresh.map(p => p.slug));
      return fresh.concat((frozen || []).filter(p => !seen.has(p.slug))).filter(shown).sort(byDate);
    }).then(list => window.TZI18N ? TZI18N.cards(list) : list);
    return ownCards;
  }

  // Every article on the site, newest first, from the site's own data (no Wix): the own posts above, and the archive
  // from /assets/search.json (title, excerpt, section, date of all 181+ saved posts) with the cover pictures of
  // /assets/games.json (both static files the homepage and articles already load). A post without a cover there
  // gets its card picture from /assets/card-pics.json, as before. Archive articles edited in /admin show the edit.
  const CAT_ID = {}; for (const id in CATEGORIES) CAT_ID[CATEGORIES[id].label] = id;
  const NERO = '38ba494c-02f6-400e-9e2d-5cb850448e7a';
  let allCards;
  function all() {
    allCards = allCards || Promise.all([own(), getJSON('/assets/search.json', []), getJSON('/assets/games.json', null), cardPics(), liveCards()]).then(([mine, rows, G, pics, live]) => {
      const banner = {};
      if (G) for (const list of [...Object.values(G.rooms || {}), ...Object.values(G.shelves || {})]) for (const p of (list && list.posts) || []) if (p.i && !banner[p.s]) banner[p.s] = p.i;
      const edited = {}; for (const p of live || []) if (p.imported && (p.kind || 'article') === 'article') edited[p.slug] = p;
      const by = new Map();
      for (const r of rows || []) {
        if (!r || !r.s || !r.t) continue;
        const e = (r.e || '').length >= 180 ? r.e.replace(/\s+\S*$/, '') + '…' : (r.e || '');
        const card = { id: 'site-' + r.s, slug: r.s, title: r.t, excerpt: e, firstPublishedDate: (r.d || '1970-01-01') + 'T12:00:00Z',
          categoryIds: [CAT_ID[r.c] || CAT_ID.Archive], tagIds: [], memberId: NERO, minutesToRead: r.m };
        // the cover, unless card-pics.json chose the post's video thumbnail for it (as the Wix listing did)
        if (banner[r.s] && !pics[r.s]) card.media = { wixMedia: { image: { url: banner[r.s] } } };
        by.set(r.s, edited[r.s] ? { ...card, ...edited[r.s], live: true } : card);
      }
      for (const p of mine) by.set(p.slug, p);
      return [...by.values()].filter(shown).sort(byDate);
    });
    return allCards;
  }

  // A frozen archive post: the same post object, saved in the site at /post-data/<slug>.json (asked once per page)
  const frozenP = {};
  function frozen(slug) {
    return frozenP[slug] || (frozenP[slug] = fetch('/post-data/' + encodeURIComponent(slug) + '.json').then(r => {
      if (!r.ok) throw new Error('frozen ' + r.status);
      return r.json();
    }).catch(e => { delete frozenP[slug]; throw e }));
  }

  let picsP;
  function cardPics() {
    return picsP || (picsP = fetch('/assets/card-pics.json').then(r => r.ok ? r.json() : {}).catch(() => ({})));
  }

  return {
    CATEGORIES,
    ownPosts: own,
    allPosts: all,
    // The newest TZERØ-tagged posts (every one is saved in the site: no Wix call)
    async latest(n = 3) {
      return (await own()).filter(p => (p.tagIds || []).includes(TAG_TZERO)).filter(shown).slice(0, n);
    },
    frozen,
    // A post or page published from /admin: resolves null when there is none. /api/site (cards) already says which
    // are live, so the function is only asked when the post is there and newer than the copy saved in the site.
    async live(slug) {
      const cards = await liveCards();
      if (cards) {
        const c = cards.find(p => p.slug === slug);
        if (!c) return null;
        const root = document.documentElement;
        const saved = root.hasAttribute('data-frozen') || root.hasAttribute('data-live') ? await frozen(slug).catch(() => null) : null;
        if (saved && c.lastPublishedDate && saved.lastPublishedDate && saved.lastPublishedDate >= c.lastPublishedDate) return null;
      }
      const r = await fetch('/api/content/' + encodeURIComponent(slug));
      return r.ok ? r.json() : null;
    },
    async bySlug(slug) {
      const j = await get('/blog/v3/posts/slugs/' + encodeURIComponent(slug) + '?fieldsets=RICH_CONTENT&fieldsets=URL&fieldsets=SEO');
      return j.post;
    },
    // One page of a listing: all posts, a category or a tag. Resolves { posts, total }.
    // All posts and the sections come from the site's own data (all() above). A tag page still asks Wix for the
    // archive posts with that tag (search.json doesn't carry tags); the own posts with it come first.
    async list({ category, tag, offset = 0, limit = 24 } = {}) {
      if (!tag) {
        const posts = (await all()).filter(p => !category || (p.categoryIds || []).includes(category));
        return { posts: posts.slice(offset, offset + limit), total: posts.length };
      }
      const mine = (await own()).filter(p => (p.tagIds || []).includes(tag));
      const skip = Math.max(0, offset - mine.length);
      let j;
      try { j = await get('/blog/v3/posts?paging.limit=' + limit + '&paging.offset=' + skip + LIST_FIELDS + '&tagIds=' + tag) } catch (e) { if (offset || !mine.length) throw e; j = {} }
      return { posts: (offset ? [] : mine).concat((j.posts || []).filter(shown)), total: mine.length + ((j.metaData && j.metaData.total) || 0) };
    },
    // The three sections are known here; any other address is not a section of this site (null)
    async categoryBySlug(slug) {
      for (const id in CATEGORIES) if (CATEGORIES[id].key === slug) return { id, label: CATEGORIES[id].label };
      return null;
    },
    async tagBySlug(slug) {
      const j = await get('/blog/v3/tags/slugs/' + encodeURIComponent(slug));
      return j.tag ? { id: j.tag.id, label: j.tag.label } : null;
    },
    // Links to tzero.live pages become local paths (same tab). The old Wix journal is being unpublished
    // (the owner, 29 Nov 2026), so nothing points there any more. Anything else is not ours: null.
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
    author: post => post.authorName || AUTHORS[post.memberId] || 'Artache',
    // The author's profile page (people who write here since the editor; the owner and Claude too)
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
