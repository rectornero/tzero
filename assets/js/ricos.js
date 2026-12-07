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
        const url = n.videoData && n.videoData.video && n.videoData.video.src && n.videoData.video.src.url;
        const fig = el('figure', 'video');
        const id = youtubeId(url);
        if (id) {
          const f = el('iframe');
          f.src = 'https://www.youtube-nocookie.com/embed/' + id;
          f.title = 'YouTube video'; f.loading = 'lazy'; f.allowFullscreen = true;
          f.allow = 'accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
          fig.appendChild(f);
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
  return { render: content => levels(kids(document.createDocumentFragment(), content && content.nodes)), scene };
})();
