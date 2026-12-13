"""Atlas of inspirations (Nero, 12 Dec 2026): the studios we learn from, what inspires us in each, and the next step
we'd love to take with them. No rules on this page. Text in assets/atlas.json; pictures and links from assets/games.json.
Run: python3 tools/build-atlas.py  (writes atlas.html from games.html's header and footer)"""
import json, html, re, os
A = json.load(open('assets/atlas.json')); G = json.load(open('assets/games.json'))['rooms']
src = open('games.html').read()
e = lambda t: html.escape(t, quote=True)
head = src[:src.index('<title>')].replace('<html lang="en" data-drawn="wait">', '<html lang="en">')
head = head.replace('<link rel="stylesheet" href="/assets/css/games.css">', '<link rel="stylesheet" href="/assets/css/games.css">\n<link rel="stylesheet" href="/assets/css/atlas.css">')
desc = 'The Atlas of inspirations: the game studios TZERØ learns from, what inspires us in each, and the next step we would love to take with them.'
meta = f'''<title>Atlas of inspirations | TZERØ</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="https://tzero.live/atlas">
<meta property="og:site_name" content="TZERØ">
<meta property="og:type" content="website">
<meta property="og:title" content="Atlas of inspirations | TZERØ">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="https://tzero.live/assets/img/share/tzero.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The TZERØ logo, The Videogame Journal, over art from our own games">
<meta name="twitter:card" content="summary_large_image">
</head><body class="reading games-page atlas-page">
'''
body_start = src[src.index('<canvas id="bg"'):src.index('<main')]
body_start = body_start.replace(' aria-current="page"', '')
footer = src[src.index('<footer id="publisher">'):src.index('</footer>') + 9]
def art(k):
    r = G[k]; a = r.get('art') or {}
    s = a.get('src') or r.get('cover') or ''
    return s, a.get('pos', '50% 30%')
def img(k, sizes, cls=''):
    src, pos = art(k)
    t = src.replace('/assets/img/', '/assets/img/t/')
    ss = f' srcset="{e(t)} 800w, {e(src)} 1600w" sizes="{sizes}"' if os.path.exists('.' + t) else ''
    return f'<img{cls} src="{e(src)}"{ss} alt="" loading="lazy" decoding="async" style="object-position:{e(pos)}">'
# Lessons lead, studios follow (Nero, 13 Dec 2026), as a picture board (Nero, 13 Dec: the stacked version was
# "linear, boring... a wall of text"): every lesson is a key-art card with its title on the picture and its studio
# on a small tag; the text opens in a card view (assets/js/atlas.js). Studios without lessons yet: "New places".
NG = json.load(open('assets/nextgen.json'))['games']
def paras(t): return ''.join(f'<p>{e(x)}</p>' for x in t.split('\n\n') if x.strip())
def studio_html(s):
    chips = ''.join(f'<li><a href="/games/{k}">{e(G[k]["name"])}</a></li>' for k in s['games'])
    return (f'<div class="at-s"><p class="at-k">Where it came from</p><h3>{e(s["name"])}</h3>'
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
cards = []
for i, (k, t, b, s) in enumerate(LES, 1):
    sh = SHAPES[(i - 1) % len(SHAPES)]
    cards.append(f'''    <li class="at-c {sh}" data-studio="{e(s["key"])}" id="lesson-{e(k)}" style="--r:{[-1.6, 1.1, -0.6, 1.5, -1.2, 0.7][i % 6]}deg">
      <button type="button" class="at-card" aria-haspopup="dialog" aria-label="Lesson {i}: {e(t)}, from {e(G[k]["name"])} by {e(s["name"])}">
        {img(k, "(max-width: 700px) 92vw, 46vw")}
        <span class="at-tag">from {e(s.get("short") or s["name"])}</span>
        <span class="at-cap"><span class="at-num">Lesson {i:02d} · {e(G[k]["name"])}</span><span class="at-title">{e(t)}</span></span>
      </button>
      <div class="at-full" hidden><p class="at-n">Lesson {i:02d} · <a href="/games/{k}">{e(G[k]["name"])}</a></p><h2>{e(t)}</h2>{paras(b)}<p class="at-sign">— Nero</p>{studio_html(s)}</div>
    </li>''')
news = []
for s in NEW:
    k = s['games'][0]
    news.append(f'''    <li class="at-c np" data-studio="{e(s["key"])}" id="place-{e(s["key"])}">
      <button type="button" class="at-card" aria-haspopup="dialog" aria-label="{e(s["name"])}: what inspires us there">
        {img(k, "(max-width: 700px) 46vw, 20vw")}
        <span class="at-cap"><span class="at-num">New place</span><span class="at-title">{e(s["name"])}</span></span>
      </button>
      <div class="at-full" hidden><p class="at-n">A new place on the map</p><h2>{e(s["name"])}</h2>{studio_html(s).replace('Where it came from', 'What we love there')}</div>
    </li>''')
studios_with = []
for (_, _, _, s) in LES:
    if s['key'] not in [x['key'] for x in studios_with]: studios_with.append(s)
chips = '<button type="button" class="at-f" aria-pressed="true" data-f="">All lessons</button>' + ''.join(
    f'<button type="button" class="at-f" aria-pressed="false" data-f="{e(s["key"])}">{e(s.get("short") or s["name"])} <span>{sum(1 for x in LES if x[3]["key"] == s["key"])}</span></button>' for s in studios_with)
CL = A.get('opening') or {}
main = f'''<main class="wrap at-map">
  <div class="at-head">
    <div>
      <p class="kicker">TZERØ · Atlas</p>
      <h1>Atlas of inspirations</h1>
      <p class="at-hand">Every picture is something a game taught me. Tap one to read it, and to meet the studio it came from. <span>— Nero</span></p>
    </div>
    <dl class="at-stats" aria-label="The Atlas in numbers">
      <div><dt>Lessons</dt><dd>{len(LES)}</dd></div>
      <div><dt>Studios they came from</dt><dd>{len(studios_with)}</dd></div>
      <div><dt>New places</dt><dd>{len(NEW)}</dd></div>
    </dl>
  </div>
  <div class="at-filter" role="group" aria-label="Show lessons from one studio">{chips}</div>
  <ul class="at-board" aria-label="Lessons">
{chr(10).join(cards)}
  </ul>
  <section class="at-newp" aria-labelledby="at-newh">
    <h2 id="at-newh">New places <small>studios we admire, before any lesson</small></h2>
    <ul class="at-row">
{chr(10).join(news)}
    </ul>
  </section>
  <section class="at-end">
    <h2>We're on the map too</h2>
    <p>Artache is a small studio by the sea. If you make games and want to take one of these steps together, <a href="/partners">write to us</a>. <a href="/studio">Meet the studio →</a></p>
  </section>
  <dialog class="at-dlg" aria-labelledby="at-dlg-h">
    <div class="at-dlg-pic" aria-hidden="true"></div>
    <div class="at-dlg-body"></div>
    <div class="at-dlg-nav"><button type="button" class="at-prev">← Previous</button><button type="button" class="at-next">Next →</button></div>
    <button type="button" class="at-x" aria-label="Close">×</button>
  </dialog>
</main>

'''
scripts = '''<script src="/assets/js/atlas.js" defer></script>
<script src="/assets/js/worlds.js" defer></script>
<script src="/assets/js/tools.js" defer></script>
<script src="/assets/js/scene.js" defer></script>
<script src="/assets/js/wix.js" defer></script>
</body></html>
'''
open('atlas.html', 'w').write(head + meta + body_start + main + footer + '\n' + scripts)
print('atlas.html', len(LES), 'lessons', len(NEW), 'new places')
