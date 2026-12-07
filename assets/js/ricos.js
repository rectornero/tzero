/* Turns a Wix post's rich content (Ricos JSON) into DOM nodes in the TZERØ style.
   Built with createElement/textContent only, so post text is never parsed as HTML. */
window.RICOS = (() => {
  // Wix colors from the Artache house style map to the site's tokens, so they follow the skin
  const COLORS = { '#0a1f44': 'var(--ink)', '#13224b': 'var(--ink)', '#d0021b': 'var(--red)', '#d7182a': 'var(--red)', '#6b7280': 'var(--soft)' };
  // Other text colours are kept, darkened just enough to read on the white paper (WCAG AA, 4.5:1)
  function readable(c) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(c).trim()), q = /^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)$/i.exec(String(c).trim());
    if (!m && !q) return c;
    let [r, g, b] = m ? [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)) : [q[1], q[2], q[3]].map(Number);
    const lum = (r, g, b) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b) };
    for (let i = 0; i < 40 && 1.05 / (lum(r, g, b) + .05) < 4.6; i++) [r, g, b] = [r, g, b].map(v => Math.round(v * .94));
    return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  const el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e };

  function safeHref(url) {
    try { const u = new URL(url, location.href); return /^(https?|mailto):$/.test(u.protocol) ? u.href : null } catch (e) { return null }
  }

  // A link from the article: tzero.live pages open here in the same tab, everything else in a new one
  function link(url, cls) {
    const href = safeHref(url);
    if (!href) return null;
    const a = el('a', cls), local = window.WIX.localHref(href);
    if (local && local.startsWith('/')) a.href = local;
    else { a.href = local || href; a.target = '_blank'; a.rel = 'noopener noreferrer' }
    return a;
  }

  function text(node) {
    const d = node.textData || {};
    let out = document.createTextNode(d.text || '');
    for (const dec of d.decorations || []) {
      let wrap = null;
      switch (dec.type) {
        case 'BOLD': wrap = el('strong'); break;
        case 'ITALIC': wrap = el('em'); break;
        case 'UNDERLINE': wrap = el('u'); break;
        case 'CUT': wrap = el('span', 'cut'); wrap.title = 'The rest of this sentence was lost when the post moved between sites'; break; // our own marker, frozen posts only
        case 'LINK': {
          wrap = link(dec.linkData && dec.linkData.link && dec.linkData.link.url);
          break;
        }
        case 'COLOR': {
          const c = dec.colorData && dec.colorData.foreground;
          if (c) { wrap = el('span'); wrap.style.color = COLORS[c.toLowerCase()] || readable(c) }
          break;
        }
        case 'FONT_SIZE': {
          const v = dec.fontSizeData && dec.fontSizeData.value;
          if (v >= 20) wrap = el('span', 'big'); else if (v && v <= 13) wrap = el('span', 'small');
          break;
        }
      }
      if (wrap) { wrap.appendChild(out); out = wrap }
    }
    return out;
  }

  function kids(parent, nodes) { for (const n of nodes || []) { const c = render(n); if (c) parent.appendChild(c) } return parent }

  function isEmpty(n) { return (n.type === 'PARAGRAPH' || n.type === 'HEADING') && !(n.nodes || []).some(c => c.textData && c.textData.text.trim()) }

  function align(e, data) {
    const a = data && data.textStyle && data.textStyle.textAlignment;
    if (a && a !== 'AUTO') e.style.textAlign = a.toLowerCase();
    return e;
  }

  function caption(n) {
    const cap = (n.nodes || []).find(c => c.type === 'CAPTION');
    if (!cap || isEmpty({ type: 'PARAGRAPH', nodes: cap.nodes })) return null;
    return kids(el('figcaption'), cap.nodes);
  }

  function youtubeId(url) {
    const m = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/.exec(url || '');
    return m && m[1];
  }

  // Nero's own videos (tools/games/youtube-snapshot.json, read 7 Dec 2026). Only these say "Nero's video" and offer
  // Subscribe: some articles embed trailers or other channels' videos, which get a plain "Watch on YouTube" link.
  // Add a new upload's id here when an article embeds it.
  const NERO = new Set(('XrvpAToF1bU 0y9x-zkqc5g njchW5M0wiQ CxjEeeRMcUs pHNcpy_COLs lK5mntitIuk LL49-95DmHU bVgGclL9hKY SB19bctBiFU kwxGNxQyz80 0mja3C5t_4o IYpe1LQksq0 ut9ccsD0U4w _HZTT0lltVc zx3-n_Zjg9E q35eekw2GHk xHSTtEVCK_I 713ih-xxPy0 l_QhLtZUi20 KABGB74TyVw PKOcLHoFMr8 tdds-J3z-30 7-n0tUmuoS0 2ngOZvqlNRs 8eEPOqDnZOI MJ1-ExwfZfo FigJKBomycA vBKQ-kRCGHM KYwtHNjJC6s ZbzcXezYuzM wBNhbiQyslQ SxYi5CtTxR8 _G7aPP6DP-4 7HLZqQ9Kqyg TBimoaAcQ4A Xoj0V3xo0zg kvOw_1QPPkg 7Y1Us0OBfcc zMt2lVjQD3E 21aH0zpbu9I k4XZ60IGvwY 57cew-n0fXk ipiJh-kmIUI AhXurqOMbg8 gGMw2lGfGCM hjjqfJLtgtc 2r1ubC5CMm8 TResp8ZPmOo e8PEsrow_F0 3xrEp679nBs gTxdnr56zI0 8JYGY_HcQi0 OCjdPgqfDWA NRrSHRXC6mc X-HeGh9yfKM T4I9tA7momk 0Qr7imS2218 8w_rAgbE0Kc 14Z-VDvIgas emqeEElK-R0 ZCPNST16MfU 4CJ8iPZE5IY Lcj6XKGoCvY ZuH76GZfw2A TxVK_MiHfTk PCKsqw65Nx8 9aAVDqrc7oo qes3V5TbDz0 zxZGLQLDWCY 39JHIMG5k6o IA5VU-MOJRg PJAePg61KLc zjVZOmhtQKQ SKpAGBs7Apg _8aO9wE7XiM ToV5V8fcTNo nxnYuds26Qs 2K4cewBClbI kLY9BSkSlVw k-2fu2g067M Bnjb-aRnFps XvkkAAvccRE 6OMVxU41Sjk l6qPQviOeAw yIBNMJ0MS3s XDhk76mBODQ NwSvY2EhsIs QGosGee7atc m09BhRl7QZg f6B5CvQP50E 20Qiw42cJow NMOnIGvyJP4 -IA8oE4_s9s UZndjJzuFE0 -pw43LO2xqE bSo7XUHEqhc Q7q-_rLi-Mw Yn_DlujuBeE 9acFZJDnVJo cGh5ftCb0iI KHZ1a6fMPqA vRVLALTvBZ4 TtscBiKmDBo 3OBot60i9dY J_KpeV5-zl0 PjIW8Jfr5bE bbdhIrm1oT8 -286Ih2IeJk D6SX5qjePFs QIzk_0JqtdA Xo6kZOt_5hI R8TmP39WorA HcM4D_c2L_o tmKri4t_Dg4 sLACgc0xgCw mIKkXSvfvRA CXevpw4kxpQ XVRW45lVzMY CuPK4s2sUL4 ghqJm8pN7HY Kc-ckLILqYU BqSZgwZKMVk vJ6C_vXaUlc 23cNg73syKQ').split(' '));
  const SUBSCRIBE = 'https://www.youtube.com/channel/UCbpaVOsE4ORCj_NWuNYx7mg?sub_confirmation=1';
  // A link out to YouTube, in a new tab; the arrow is decoration
  function ytLink(href, text, label) {
    const a = el('a'); a.setAttribute('href', href); a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener');
    if (label) a.setAttribute('aria-label', label);
    a.append(text);
    if (/↗$/.test(text)) { a.textContent = text.slice(0, -1); const s = el('span'); s.setAttribute('aria-hidden', 'true'); s.textContent = '↗'; a.append(s) }
    return a;
  }
  // The video player is a light stand-in (the thumbnail and a play button) until the reader presses play: no YouTube
  // script loads before that, and a page that is drawn twice (frozen HTML, then post.js) still loads no player.
  // Attributes are set as attributes, so the frozen HTML made in jsdom keeps them. One listener serves every player.
  function video(id, name) {
    const box = el('div', 'yt-lite');
    const img = el('img');
    img.setAttribute('src', 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg');
    img.setAttribute('alt', 'Video thumbnail: ' + name);
    img.setAttribute('width', '480'); img.setAttribute('height', '360');
    img.setAttribute('loading', 'lazy'); img.setAttribute('decoding', 'async');
    const play = el('button', 'yt-play'); play.setAttribute('type', 'button');
    play.setAttribute('aria-label', 'Play video: ' + name); play.dataset.title = name;
    const icon = el('span', 'yt-icon'); icon.setAttribute('aria-hidden', 'true');
    play.append(icon);
    box.append(img, play);
    return box;
  }
  if (typeof document !== 'undefined') document.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('.yt-play');
    const fig = b && b.closest('figure.video'), id = fig && fig.dataset.yt;
    if (!id || !/^[\w-]{11}$/.test(id)) return;
    const f = el('iframe');
    f.setAttribute('src', 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0');
    f.setAttribute('title', b.dataset.title || 'Video');
    f.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture');
    f.setAttribute('allowfullscreen', '');
    b.parentNode.replaceWith(f);
    fig.classList.add('playing');
    f.focus();
  });

  // Inline HTML (the playable scenes) runs in the scene box at /embed: a sandboxed iframe with a throwaway origin
  // and no network (embed-host.js). Only the box's own messages are read, and only these few kinds.
  const boxes = new Set();
  addEventListener('message', e => {
    const d = e.data;
    let f = null;
    for (const b of boxes) if (b.frame.contentWindow === e.source) { f = b; break }
    if (!f || !d || typeof d.tz !== 'string') return;
    if (d.tz === 'ready') e.source.postMessage({ tz: 'scene', html: f.html }, '*');
    else if (d.tz === 'size' && f.auto && d.h > 0) f.frame.style.height = Math.min(3000, Math.max(120, Math.round(d.h))) + 'px';
    else if (d.tz === 'blocked' || d.tz === 'error') f.frame.dispatchEvent(new CustomEvent('scene-' + d.tz, { detail: { what: String(d.what || ''), url: String(d.url || ''), msg: String(d.msg || '') } }));
  });
  function scene(html, height) {
    const fig = el('figure', 'scene'), f = el('iframe');
    f.setAttribute('sandbox', 'allow-scripts');
    f.title = 'Interactive scene'; f.loading = 'lazy';
    f.style.height = (height > 0 ? height : 480) + 'px';
    f.src = '/embed';
    fig.appendChild(f);
    boxes.add({ html, frame: f, auto: height === 'auto' });
    return fig;
  }

  function render(n) {
    switch (n.type) {
      case 'TEXT': return text(n);
      case 'PARAGRAPH': return isEmpty(n) ? null : align(kids(el('p'), n.nodes), n.paragraphData);
      case 'HEADING': {
        if (isEmpty(n)) return null;
        const lvl = Math.min(4, Math.max(2, (n.headingData && n.headingData.level) || 2));
        const h = kids(el('h' + lvl), n.nodes);
        if (lvl === 2) h.dataset.say = 'heading';
        return align(h, n.headingData);
      }
      case 'BLOCKQUOTE': return kids(el('blockquote'), n.nodes);
      case 'DIVIDER': return el('hr', (n.dividerData && n.dividerData.lineStyle) === 'DOUBLE' ? 'double' : '');
      case 'BULLETED_LIST': return kids(el('ul'), n.nodes);
      case 'ORDERED_LIST': return kids(el('ol'), n.nodes);
      case 'LIST_ITEM': return kids(el('li'), n.nodes);
      case 'CODE_BLOCK': { const pre = kids(el('pre'), n.nodes); pre.tabIndex = 0; return pre } // keyboard users can scroll it
      case 'IMAGE': {
        const d = n.imageData || {}, img = d.image || {}, src = img.src || {};
        const url = (src.url || src.id) && window.WIX.mediaUrl(src.url || src.id);
        if (!url) return null;
        const fig = el('figure', 'pic');
        const custom = d.containerData && d.containerData.width && d.containerData.width.custom;
        if (custom) fig.style.maxWidth = parseInt(custom, 10) + 'px';
        // "slot:<id>": a picture still to make with GPT Images (Nero, 29 Nov 2026: no code-drawn pictures).
        // The alt text says what goes there; swap the url for the real file when it exists.
        if (/^slot:/.test(url)) {
          fig.classList.add('gpt-slot'); fig.dataset.slot = url.slice(5);
          if (img.width && img.height) fig.style.setProperty('--slot-ratio', img.width + '/' + img.height);
          const box = el('div', 'slot-box'), tag = el('span', 'slot-tag'), what = el('span', 'slot-what'), id = el('small', 'slot-id');
          tag.textContent = 'Picture slot · GPT Images pass pending'; what.textContent = d.altText || ''; id.textContent = url.slice(5);
          box.append(tag, what, id); fig.appendChild(box);
          const c = caption(n); if (c) fig.appendChild(c);
          return fig;
        }
        const i = el('img'); i.src = url; i.alt = d.altText || ''; i.loading = 'lazy';
        if (img.width && img.height) { i.width = img.width; i.height = img.height }
        if (window.WIX.fit) window.WIX.fit(i, url, img.width, custom ? Math.min(730, parseInt(custom, 10)) + 'px' : '');
        fig.appendChild(i);
        const c = caption(n); if (c) fig.appendChild(c);
        if (!custom) fig.dataset.say = 'image';
        return fig;
      }
      case 'GALLERY': {
        const g = el('div', 'gallery');
        for (const it of (n.galleryData && n.galleryData.items) || []) {
          const s = it.image && it.image.media && it.image.media.src;
          const url = s && (s.url || s.id) && window.WIX.mediaUrl(s.url || s.id);
          if (!url) continue;
          const i = el('img'); i.src = url; i.alt = it.altText || ''; i.loading = 'lazy'; g.appendChild(i);
        }
        return g.children.length ? g : null;
      }
      case 'VIDEO': {
        const d = n.videoData || {}, url = d.video && d.video.src && d.video.src.url;
        const fig = el('figure', 'video');
        const id = youtubeId(url);
        if (id) {
          // named after the video, else the article (never just "YouTube video")
          const name = String(d.title || '').trim() || opts.title || 'Video';
          fig.dataset.yt = id;
          fig.appendChild(video(id, name));
          // the line under the player: Nero's own video, or a plain way out to someone else's
          const line = el('span', 'video-line');
          const watch = ytLink('https://www.youtube.com/watch?v=' + id, 'Watch on YouTube ↗');
          if (NERO.has(id)) {
            fig.dataset.nero = '';
            line.append("Nero's video · ", watch, ' · ', ytLink(SUBSCRIBE, 'Subscribe', "Subscribe to Nero's channel on YouTube"));
          } else line.append(watch);
          const c = caption(n) || el('figcaption');
          c.appendChild(line); fig.appendChild(c);
          return fig;
        } else if (safeHref(url)) {
          const a = el('a'); a.href = safeHref(url); a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Watch the video'; fig.appendChild(a);
        } else return null;
        const c = caption(n); if (c) fig.appendChild(c);
        return fig;
      }
      case 'TABLE': {
        const wrap = el('div', 'table'), t = el('table');
        // a wide table scrolls sideways: focusable and named, so keyboard and screen-reader users can scroll it too
        wrap.tabIndex = 0; wrap.setAttribute('role', 'region'); wrap.setAttribute('aria-label', 'Table');
        for (const row of n.nodes || []) {
          const tr = el('tr');
          for (const cell of row.nodes || []) {
            const bg = cell.tableCellData && cell.tableCellData.cellStyle && cell.tableCellData.cellStyle.backgroundColor;
            const td = kids(el(bg ? 'th' : 'td'), cell.nodes);
            tr.appendChild(td);
          }
          t.appendChild(tr);
        }
        wrap.appendChild(t);
        return wrap;
      }
      case 'BUTTON': {
        const d = n.buttonData || {}, a = link(d.link && d.link.url, 'btn');
        if (!a) return null;
        a.textContent = d.text || 'Open';
        return a;
      }
      case 'HTML': {
        const d = n.htmlData || {};
        if (!d.html) return render({ ...n, type: 'EMBED' });
        const h = d.containerData && d.containerData.height && d.containerData.height.custom;
        return scene(d.html, h === 'auto' ? 'auto' : parseInt(h, 10));
      }
      case 'TZ_BLOCK': return window.TZBLOCKS ? TZBLOCKS.render(n.blockData) : null; // crafted in /admin (blocks.js)
      case 'AUDIO': case 'FILE': case 'LINK_PREVIEW': case 'EMBED': {
        const d = n.audioData || n.fileData || n.linkPreviewData || n.embedData || n.htmlData || {};
        const href = safeHref((d.audio && d.audio.src && d.audio.src.url) || (d.src && d.src.url) || (d.link && d.link.url) || d.url);
        if (!href) return null;
        const p = el('p'), a = el('a'); a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = d.title || 'Open the original';
        p.appendChild(a); return p;
      }
      default:
        return n.nodes && n.nodes.length ? kids(document.createDocumentFragment(), n.nodes) : null;
    }
  }

  // Headings never skip a level (screen readers navigate by them): the article title is the h1, so the text's first
  // heading is at most an h2 and each later one at most one below the one before. A heading moved up keeps its old look
  // through its class (hl-3, hl-4 in pages.css); one moved down already looked the same (h3 and h4 share a style).
  function levels(root) {
    let last = 1;
    for (const h of root.querySelectorAll('h2, h3, h4')) {
      const l = +h.tagName[1];
      if (l <= last + 1) { last = l; continue }
      const n = el('h' + (last + 1), ((h.className ? h.className + ' ' : '') + 'hl-' + l));
      for (const a of h.attributes) if (a.name !== 'class') n.setAttribute(a.name, a.value);
      while (h.firstChild) n.appendChild(h.firstChild);
      h.replaceWith(n); last = last + 1;
    }
    // several scrolling tables: each its own name, so screen readers can tell them apart
    const tables = root.querySelectorAll('.table[role=region]');
    if (tables.length > 1) tables.forEach((t, i) => t.setAttribute('aria-label', 'Table ' + (i + 1)));
    return root;
  }
  // o.title: the article's title, the name of a video that has none of its own
  let opts = {};
  return { render: (content, o) => { opts = o || {}; try { return levels(kids(document.createDocumentFragment(), content && content.nodes)) } finally { opts = {} } }, scene, SUBSCRIBE };
})();
