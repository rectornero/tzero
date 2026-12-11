// Gives the big pictures on the hand-written pages a srcset with their 800px twin (tools/thumbs.py), so phones and
// small tiles stop downloading 1,400-1,800px originals. It measures how wide each picture really shows (desktop 1366px
// and phone 390px, object-fit: cover included) and writes srcset + sizes into the HTML. Re-run after changing a page's
// pictures or layout (it leaves pictures that already have a srcset alone):
//   python3 tools/thumbs.py && node tools/tests/dev-server.mjs 8787 &  node tools/srcset.mjs [http://localhost:8787]
// Needs Playwright (not a site dependency: run it where Playwright is installed).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')) } catch { ({ chromium } = require(require.resolve('playwright', { paths: [process.cwd(), '/usr/lib/node_modules', '/usr/local/lib/node_modules'] }))) }

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const BASE = process.argv[2] || 'http://localhost:8787';
const PAGES = { 'index.html': '/', 'studio.html': '/studio', 'story.html': '/story', 'starchasers.html': '/starchasers', 'lab.html': '/lab',
  'conduct.html': '/conduct', 'next-gen.html': '/next-gen', 'partners.html': '/partners', 'timeline.html': '/timeline',
  'road-to-next-gen.html': '/road-to-next-gen', 'design-studies.html': '/design-studies', 'scrapbook.html': '/scrapbook' };
const OWN = /^\/assets\/img\/(?!wix\/|t\/|share\/|worlds\/)([^?#"]+)\.(?:webp|jpe?g|png)$/i;

const browser = await chromium.launch();
const views = [{ key: 'desk', viewport: { width: 1366, height: 900 } }, { key: 'phone', viewport: { width: 390, height: 844 }, isMobile: true }];
let changed = 0;
for (const [file, url] of Object.entries(PAGES)) {
  const need = {}; // src -> [{desk, phone}] per occurrence in document order
  for (const v of views) {
    const ctx = await browser.newContext({ viewport: v.viewport, isMobile: !!v.isMobile, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(BASE + url, { waitUntil: 'load' });
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)) } scrollTo(0, 0) });
    await page.waitForTimeout(600);
    const seen = await page.evaluate(() => [...document.querySelectorAll('img[src]')].map(im => {
      const b = im.getBoundingClientRect(), cs = getComputedStyle(im);
      let w = b.width;
      if (cs.objectFit === 'cover' && im.naturalWidth && im.naturalHeight) w = Math.max(w, b.height * im.naturalWidth / im.naturalHeight);
      return { src: im.getAttribute('src'), w: Math.ceil(w), nat: im.naturalWidth, set: im.hasAttribute('srcset') };
    }));
    const count = {};
    for (const s of seen) {
      const i = count[s.src] = (count[s.src] || 0) + 1, list = need[s.src] = need[s.src] || [];
      const slot = list[i - 1] = list[i - 1] || { nat: s.nat, set: s.set };
      slot[v.key] = s.w; slot.nat = Math.max(slot.nat, s.nat);
    }
    await ctx.close();
  }
  let html = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const count = {};
  html = html.replace(/<img\b[^>]*>/g, tag => {
    const src = (/\ssrc="([^"]+)"/.exec(tag) || [])[1];
    if (!src) return tag;
    const i = count[src] = (count[src] || 0) + 1;
    const m = OWN.exec(src), n = need[src] && need[src][i - 1];
    if (!m || !n || n.set || /\ssrcset=/.test(tag) || !n.nat) return tag;
    const t = '/assets/img/t/' + m[1] + '.webp';
    if (!fs.existsSync(path.join(ROOT, t))) return tag;
    const desk = n.desk || n.phone || 0, phone = n.phone || n.desk || 0;
    // the browser picks the twin when it is wide enough for the screen (2x screens want twice the shown width)
    if (!desk || n.nat <= 900) return tag;
    changed++;
    return tag.replace(/\ssrc="[^"]+"/, ` src="${src}" srcset="${t} 800w, ${src} ${n.nat}w" sizes="(max-width: 640px) ${phone}px, ${desk}px"`);
  });
  fs.writeFileSync(path.join(ROOT, file), html);
}
await browser.close();
console.log('srcset added to', changed, 'pictures');
