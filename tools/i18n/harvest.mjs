// Italian mode: finds the English text still showing on the site in Italian mode (what it.json doesn't cover yet).
//   node tools/tests/dev-server.mjs 8787 &   then   node tools/i18n/harvest.mjs [base] [--posts N] [--out file]
// Opens every page (and every game room) in Italian, presses the buttons that draw more (search, travel, settings),
// and writes tools/i18n/missing.json: [{ key, tpl, pages }]. tpl is the text with <1>…</1> for inline elements,
// the form it.json wants. Exit code 1 when anything is missing (the release check uses it).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
// Playwright: the project's own if installed, else the machine's global one
const require = createRequire(import.meta.url);
const { chromium } = (() => { try { return require('playwright') } catch (e) { return require(path.join(execSync('npm root -g').toString().trim(), 'playwright')) } })();
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const base = (args.find(a => /^https?:/.test(a)) || 'http://localhost:8787').replace(/\/$/, '');
const nPosts = +(args[args.indexOf('--posts') + 1] || 0) || (args.includes('--posts') ? 0 : 4);
const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(ROOT, 'tools/i18n/missing.json');
const games = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/games.json'), 'utf8'));
const pages = ['/', '/games', '/games/single-player', '/studio', '/lab', '/redache', '/scrapbook', '/starchasers', '/people', '/atlas', '/contrary-garden', '/our-place',
  '/posts', '/story', '/timeline', '/channel', '/compass', '/next-gen', '/road-to-next-gen', '/design-studies', '/partners', '/tools', '/tools/launcher',
  ...Object.keys(games.rooms).map(k => '/games/' + k)]; // every public page (TZERØ again since 17 Dec 2026)
// --pages /a,/b checks only those pages (and no articles)
const only = args.includes('--pages') ? args[args.indexOf('--pages') + 1].split(',') : null;
if (only) pages.splice(0, pages.length, ...only);
const posts = only ? [] : JSON.parse(fs.readFileSync(path.join(ROOT, 'post-data/index.json'), 'utf8')).slice(0, nPosts).map(p => '/post/' + p.slug);

function collect(extra) {
  const INLINE = /^(B|STRONG|I|EM|U|S|BR|A|SPAN|SMALL|MARK|CODE|SUP|SUB|ABBR|TIME|Q|KBD|WBR|IMG)$/;
  const SKIP = 'script,style,noscript,template,svg,canvas,iframe,video,audio,object,textarea,pre,[data-no-i18n],[translate=no],[lang]:not(html),.post-body,.post-head h1,.post-dek,#ache,.say' + (extra ? ',' + extra : '');
  const norm = t => String(t || '').replace(/\s+/g, ' ').trim();
  const word = s => /[A-Za-z]{2}/.test(s);
  const found = [];
  const tpl = el => {
    const all = [...el.querySelectorAll('*')];
    const walk = n => [...n.childNodes].map(c => {
      if (c.nodeType === 3) return c.nodeValue.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      if (c.nodeType !== 1) return '';
      const i = all.indexOf(c) + 1;
      return /^(BR|IMG|WBR)$/.test(c.tagName) || !c.childNodes.length ? '<' + i + '/>' : '<' + i + '>' + walk(c) + '</' + i + '>';
    }).join('');
    return norm(walk(el));
  };
  const add = (key, t, kind) => { if (key && word(key)) found.push({ key, tpl: t || key, kind }) };
  const attrs = el => { for (const a of ['aria-label', 'title', 'placeholder', 'alt']) { const v = el.getAttribute(a); if (v) add(norm(v), null, 'attr') } };
  const visit = el => {
    if (el.matches(SKIP)) return;
    attrs(el);
    const kids = [...el.children];
    if ((!kids.length || kids.every(k => INLINE.test(k.tagName) && k.children.length < 2)) && word(norm(el.textContent))) {
      for (const k of el.querySelectorAll('*')) attrs(k);
      add(norm(el.textContent), kids.length ? tpl(el) : null, 'block'); return;
    }
    for (const c of el.childNodes) { if (c.nodeType === 3) add(norm(c.nodeValue), null, 'text'); else if (c.nodeType === 1) visit(c) }
  };
  visit(document.body);
  if (word(document.title)) add(norm(document.title), null, 'title');
  const d = document.querySelector('meta[name=description]'); if (d && word(d.content)) add(norm(d.content), null, 'meta');
  return found;
}

const dict = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/i18n/it.json'), 'utf8')) } catch (e) { return { t: {} } } })();
const SKIPS = (dict.skip || []).join(',');
const NUM = /\d+(?:[.,]\d+)*/g;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.addInitScript(() => { try { localStorage.setItem('tz-lang', 'it') } catch (e) {} });
const miss = new Map();
for (const p of [...pages, ...posts]) {
  const page = await ctx.newPage();
  try {
    await page.goto(base + p, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(600);
    // What only shows after a press
    for (const sel of ['details.tweaks summary', '#world-chip', '#search-btn']) {
      const b = await page.$(sel); if (!b) continue;
      try { await b.click({ timeout: 1500 }); await page.waitForTimeout(400) } catch (e) {}
      for (const x of await page.evaluate(collect, SKIPS)) { const m = miss.get(x.key) || { ...x, pages: [] }; if (!m.pages.includes(p)) m.pages.push(p); miss.set(x.key, m) }
      await page.keyboard.press('Escape').catch(() => {});
    }
    for (const x of await page.evaluate(collect, SKIPS)) { const m = miss.get(x.key) || { ...x, pages: [] }; if (!m.pages.includes(p)) m.pages.push(p); miss.set(x.key, m) }
  } catch (e) { console.error(p, e.message) }
  await page.close();
}
await browser.close();
// Collected in Italian mode: whatever is translated already shows in Italian and is not a key.
// Numbers become # (the form it.json keys take for text with numbers), so "5 articles" and "18 articles" are one piece.
for (const [k, x] of [...miss]) if (/\d/.test(k)) { miss.delete(k); const nk = k.replace(NUM, '#'), m = miss.get(nk); if (m) { for (const p of x.pages) if (!m.pages.includes(p)) m.pages.push(p) } else miss.set(nk, { ...x, key: nk, tpl: x.tpl.replace(/(^|>)([^<]*)/g, (a, b, t) => b + t.replace(NUM, '#')) }) }
const vals = new Set(Object.values(dict.t || {}).map(v => v.replace(/<\/?\d+\/?>/g, '').replace(/\s+/g, ' ').trim()));
const keep = new Set(dict.keep || []);
const list = [...miss.values()].filter(x => !(x.key in (dict.t || {})) && !vals.has(x.key) && !keep.has(x.key));
fs.writeFileSync(out, JSON.stringify(list, null, 1));
console.log(list.length + ' pieces of English left (' + out + ')');
process.exit(list.length ? 1 : 0);
