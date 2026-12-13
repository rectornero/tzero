"""Atlas of inspirations, inside the Artache page (Nero, 13 Dec 2026: "the Artache page is not that rich, integrate the
Atlas inside it"). Every lesson is a postcard on a table: the front is the game's key art with the lesson's title, the
back (it flips on click) has the lesson in Nero's words, a stamp in the game's colour and the studio as the sender.
The whole text and the studio's inspiration open in a card view. Lessons lead, studios follow (Nero, 13 Dec).
Text: assets/atlas.json (studios) + assets/nextgen.json games[k].note (lessons). Pictures: assets/games.json key art.
Run: python3 tools/build-atlas.py  (rewrites the block between <!-- atlas:start --> and <!-- atlas:end --> in studio.html)"""
import json, html, os, re
A = json.load(open('assets/atlas.json')); G = json.load(open('assets/games.json'))['rooms']
NG = json.load(open('assets/nextgen.json'))['games']
e = lambda t: html.escape(t, quote=True)
def art(k):
    a = G[k].get('art') or {}
    return a.get('src') or G[k].get('cover') or '', a.get('pos', '50% 30%')
def img(k, sizes):
    src, pos = art(k)
    t = src.replace('/assets/img/', '/assets/img/t/')
    ss = f' srcset="{e(t)} 800w, {e(src)} 1600w" sizes="{sizes}"' if os.path.exists('.' + t) else ''
    return f'<img src="{e(src)}"{ss} alt="" loading="lazy" decoding="async" style="object-position:{e(pos)}">'
def paras(t): return ''.join(f'<p>{e(x)}</p>' for x in t.split('\n\n') if x.strip())
PEN = A.get('pen', {})
SHORTN = {'genshin-impact': 'Genshin', 'honkai-star-rail': 'Star Rail', 'zenless-zone-zero': 'ZZZ', 'wuthering-waves': 'WuWa', 'neverness-to-everness': 'NTE',
          'sword-of-convallaria': 'SoC', 'aether-gazer': 'Aether', 'ash-echoes': 'Ash', 'girls-frontline-2': 'GFL2', 'pokemon-tcg-pocket': 'Pocket',
          'pokemon-champions': 'Champs', 'vanguard-dear-days': 'Vanguard'}
DOODLE = ['♥', '!', '✶', '♥', '★', '!!']
def inked(k, t):
    # the first paragraph, escaped, with the pen marks laid on (highlighter + wavy underline)
    out = e(t.split('\n\n')[0]); pm = PEN.get(k, {})
    if pm.get('h') and e(pm['h']) in out: out = out.replace(e(pm['h']), '<mark class="pb-hl">' + e(pm['h']) + '</mark>', 1)
    if pm.get('u') and e(pm['u']) in out: out = out.replace(e(pm['u']), '<span class="pb-ul">' + e(pm['u']) + '</span>', 1)
    return out
def first(t, n=190):
    p = t.split('\n\n')[0]
    if len(p) <= n: return p
    cut = p[:n].rsplit(' ', 1)[0]
    return cut.rstrip(',;:') + '…'
short = lambda s: s.get('short') or s['name']
def studio_html(s, label):
    chips = ''.join(f'<li><a href="/games/{k}">{e(G[k]["name"])}</a></li>' for k in s['games'])
    return (f'<div class="at-s"><p class="at-k">{label}</p><h3>{e(s["name"])}</h3>'
            f'<p class="at-in"><b>What inspires us: </b>{e(s["inspires"])}</p>'
            f'<p class="at-to"><b>Hourizon</b> {e(s["together"])}</p><ul class="at-chips">{chips}</ul></div>')
LES, NEW = [], []
for s in A['studios']:
    got = False
    for k in s['games']:
        g = NG.get(k) or {}; n = g.get('note')
        body = n.get('body', '') if isinstance(n, dict) else (n or '')
        if body: LES.append((k, g.get('noteTitle') or G[k]['name'], body, s)); got = True
    if not got: NEW.append(s)
# rows that fill the 12 columns: 7+5, 4+4+4, 5+7, 4+4+4, 6+6
SHAPES = ['w7 h4', 'w5 h4', 'w4 h3', 'w4 h3', 'w4 h3', 'w5 h4', 'w7 h4', 'w4 h3', 'w4 h3', 'w4 h3', 'w6 h4', 'w6 h4']
TILT = [-1.6, 1.1, -0.6, 1.5, -1.2, 0.7]
cards = []
for i, (k, t, b, s) in enumerate(LES, 1):
    acc = G[k].get('accent') or '#3a55c4'
    cards.append(f'''    <li class="at-c {SHAPES[(i - 1) % len(SHAPES)]}" data-studio="{e(s["key"])}" id="lesson-{e(k)}" style="--r:{TILT[i % 6]}deg;--acc:{e(acc)}">
      <button type="button" class="at-card" aria-pressed="false" aria-label="Lesson {i}: {e(t)}. Postcard from {e(G[k]["name"])}, by {e(s["name"])}. Turn it over">
        <span class="pc-face pc-front">{img(k, "(max-width: 900px) 92vw, 46vw")}<span class="at-cap"><span class="at-num">Lesson {i:02d} · {e(G[k]["name"])}</span><span class="at-title">{e(t)}</span></span><span class="at-turn" aria-hidden="true">Turn over ↻</span></span>
        <span class="pc-face pc-back" aria-hidden="true">
          <span class="pb-msg"><span class="pb-title"><s class="pb-x">{e(SHORTN.get(k, ""))}</s> {e(t)}</span><span class="pb-text">{inked(k, b)}</span><span class="pb-sign">— Nero</span><span class="pb-doodle">{DOODLE[i % len(DOODLE)]}</span></span>
          <span class="pb-addr"><span class="pb-stamp"><span>{e(G[k]["name"])}</span></span><span class="pb-post" aria-hidden="true">TZERØ</span><span class="pb-line"><small>by</small> {e(short(s))}</span><span class="pb-line"><small>to</small> every player</span></span>
        </span>
      </button>
      <button type="button" class="pc-read">Read the whole postcard</button>
      <div class="at-full" hidden><p class="at-n">Lesson {i:02d} · <a href="/games/{k}">{e(G[k]["name"])}</a></p><h2>{e(t)}</h2>{paras(b)}<p class="at-sign">— Nero</p>{studio_html(s, "Where it came from")}</div>
    </li>''')
news = []
for s in NEW:
    k = s['games'][0]
    news.append(f'''    <li class="at-c np" data-studio="{e(s["key"])}" id="place-{e(s["key"])}" style="--acc:{e(G[k].get("accent") or "#3a55c4")}">
      <button type="button" class="at-card" aria-pressed="false" aria-label="{e(s["name"])}: what we love there. Turn it over">
        <span class="pc-face pc-front">{img(k, "(max-width: 700px) 46vw, 20vw")}<span class="at-cap"><span class="at-num">New place</span><span class="at-title">{e(short(s))}</span></span></span>
        <span class="pc-face pc-back np-back" aria-hidden="true"><span class="pb-msg"><span class="pb-title">{e(short(s))}</span><span class="pb-text">{e(first(s["inspires"], 150))}</span><span class="pb-hz"><b>Hourizon</b> {e(first(s["together"], 90))}</span></span></span>
      </button>
      <button type="button" class="pc-read">Read it all</button>
      <div class="at-full" hidden><p class="at-n">A new place on the map</p><h2>{e(s["name"])}</h2>{studio_html(s, "What we love there")}</div>
    </li>''')
studios_with = []
for (_, _, _, s) in LES:
    if s['key'] not in [x['key'] for x in studios_with]: studios_with.append(s)
chips = '<button type="button" class="at-f" aria-pressed="true" data-f="">All</button>' + ''.join(
    f'<button type="button" class="at-f" aria-pressed="false" data-f="{e(s["key"])}">{e(short(s))} <span>{sum(1 for x in LES if x[3]["key"] == s["key"])}</span></button>' for s in studios_with)
block = f'''<!-- atlas:start (tools/build-atlas.py) -->
  <section id="respect" class="at-map" aria-labelledby="atlas">
    <div class="at-head">
      <div>
        <h2 id="atlas">The Atlas <small>what the games taught us</small></h2>
        <p class="at-hand">Every postcard is something a game taught me. Turn one over to read it, and to meet the studio it came from. <span>— Nero</span></p>
      </div>
      <dl class="at-stats" aria-label="The Atlas in numbers">
        <div><dt>Lessons</dt><dd>{len(LES)}</dd></div>
        <div><dt>Studios</dt><dd>{len(studios_with)}</dd></div>
        <div><dt>New places</dt><dd>{len(NEW)}</dd></div>
      </dl>
    </div>
    <div class="at-table">
      <div class="at-filter" role="group" aria-label="Show postcards from one studio">{chips}</div>
      <ul class="at-board" aria-label="Postcards">
{chr(10).join(cards)}
      </ul>
      <div class="at-newp">
        <h3 id="at-newh">New places <small>studios we admire, before any lesson</small></h3>
        <ul class="at-row" aria-labelledby="at-newh">
{chr(10).join(news)}
        </ul>
      </div>
    </div>
    <p class="at-hz-note"><b>“Say what inspires us in each company, and take the next step together with everyone.”</b> That’s the studio’s mission, in Nero’s words. The step we’d love to take with each studio is our Hourizon. Make games and want to take one together? <a href="/partners">Write to us</a>.</p>
    <dialog class="at-dlg" aria-labelledby="at-dlg-h">
      <div class="at-dlg-pic" aria-hidden="true"></div>
      <div class="at-dlg-body"></div>
      <div class="at-dlg-nav"><button type="button" class="at-prev">← Previous</button><button type="button" class="at-next">Next →</button></div>
      <button type="button" class="at-x" aria-label="Close">×</button>
    </dialog>
  </section>
<!-- atlas:end -->'''
p = 'studio.html'; s = open(p).read()
if '<!-- atlas:start' in s:
    s = re.sub(r'<!-- atlas:start.*?<!-- atlas:end -->', lambda m: block, s, flags=re.S)
else:
    a = s.index('  <section id="respect">'); b = s.index('</section>', a) + len('</section>')
    s = s[:a] + block + s[b:]
if 'atlas.css' not in s:
    s = s.replace('<link rel="stylesheet" href="/assets/css/studio.css">', '<link rel="stylesheet" href="/assets/css/studio.css">\n<link rel="stylesheet" href="/assets/css/atlas.css">')
    s = s.replace('<script src="/assets/js/worlds.js" defer></script>', '<script src="/assets/js/atlas.js" defer></script>\n<script src="/assets/js/worlds.js" defer></script>', 1)
open(p, 'w').write(s)
print('studio.html: atlas with', len(LES), 'postcards and', len(NEW), 'new places')
