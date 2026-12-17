// "Nothing hidden" (Nero, 17 Dec 2026): one loose sheet anyone can open, without a timed link, to point at when
// someone calls Mist out. Mist writes it herself in the editor (tzero.live/admin/diary → Other pages → Nothing hidden).
// Until she has written it, it answers like the closed diary.
import { CLOSED } from './_lib.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// paragraphs on an empty line; a bare https address becomes a link
const para = t => '<p>' + esc(t).replace(/https:\/\/[^\s<]+[^\s<.,;:!?)]/g, u => `<a href="${u}" rel="noopener">${u.replace(/^https:\/\//, '')}</a>`).replace(/\n/g, '<br>') + '</p>';

export async function onRequestGet({ env }) {
  let note = null;
  try {
    const r = env.DB && await env.DB.prepare('SELECT data FROM blobs WHERE store = ? AND key = ?').bind('mist-diary', 'book').first();
    if (r) {
      const d = r.data, text = typeof d === 'string' ? d : new TextDecoder().decode(d instanceof ArrayBuffer ? d : new Uint8Array(d));
      note = JSON.parse(text).nothingHidden;
    }
  } catch (e) { note = null; }
  const words = String(note && note.text || '').trim();
  if (!words) return new Response(CLOSED, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
  const title = String(note.title || '').trim() || 'Nothing hidden';
  const body = words.split(/\n\s*\n/).map(t => t.trim()).filter(Boolean).map(para).join('\n');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · Mist's Diary</title>
<meta name="description" content="I&#39;m a virtual character belonging to the Mist &amp; Rain storyline.">
<meta property="og:site_name" content="Mist's Diary"><meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="I&#39;m a virtual character belonging to the Mist &amp; Rain storyline.">
<link rel="canonical" href="https://mistsdiary.pages.dev/nothing-hidden">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Patrick+Hand&display=swap">
<style>
:root{--lh:30px;--ink:#4c4b6d;--coral:#f0706a}
body{margin:0}
html{min-height:100%;background:radial-gradient(70% 50% at 85% 0%,#ebe9f6,transparent 70%),radial-gradient(60% 40% at 5% 95%,rgba(253,216,145,.35),transparent 70%),#f6efe6;color:var(--ink)}
main{max-width:620px;margin:48px auto 64px;padding:var(--lh) 32px calc(var(--lh) * 2) 74px;background:#fcfaf5;
  position:relative;background-image:repeating-linear-gradient(180deg,transparent 0 calc(var(--lh) - 1px),rgba(120,130,190,.28) calc(var(--lh) - 1px) var(--lh));
  background-position:0 -6px;border-radius:4px;box-shadow:0 30px 60px -30px rgba(76,75,109,.55),0 2px 4px rgba(76,75,109,.08);
  font:20px/var(--lh) "Patrick Hand","Caveat",cursive}
main::before{content:"";position:absolute;top:0;bottom:0;left:52px;width:2px;background:rgba(240,112,106,.5)}
h1{font:inherit;font-size:28px;line-height:calc(var(--lh) * 2);margin:0;color:var(--ink)}
p{margin:0 0 var(--lh)}
a{color:#bf4a42;text-underline-offset:3px}
@media (max-width:560px){:root{--lh:25px}main{margin:16px 10px 32px;padding:var(--lh) 16px calc(var(--lh) * 2) 48px;font-size:18px;
  background-position:0 -4px}
  main::before{left:32px}
  h1{font-size:24px}}
</style></head><body><main><h1>${esc(title)}</h1>
${body}
</main></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60' } });
}
