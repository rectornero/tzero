"""Atlas of inspirations (Nero, 12 Dec 2026): the studios we learn from, what inspires us in each, and the next step
we'd love to take with them. No rules on this page. Text in assets/atlas.json; pictures and links from assets/games.json.
Run: python3 tools/build-atlas.py  (writes atlas.html from games.html's header and footer)"""
import json, html, re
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
# Lessons lead, studios follow (Nero, 13 Dec 2026: "lessons as text are fine, but not as less important than the
# studios they came from"). A lesson is Nero's then-and-now note on a game (assets/nextgen.json games[k].note).
NG = json.load(open('assets/nextgen.json'))['games']
def lessons(s):
    out = []
    for k in s['games']:
        g = NG.get(k) or {}; n = g.get('note')
        body = n.get('body', '') if isinstance(n, dict) else (n or '')
        if body: out.append((k, g.get('noteTitle') or G[k]['name'], body))
    return out
def paras(t): return ''.join(f'<p>{e(x)}</p>' for x in t.split('\n\n') if x.strip())
def studio_block(s, small):
    pics = [(k,) + art(k) for k in s['games'] if art(k)[0]][:4]
    thumbs = ''.join(f'<li><a href="/games/{k}"><img src="{e(p)}" alt="" loading="lazy" decoding="async" style="object-position:{e(pos)}"><span>{e(G[k]["name"])}</span></a></li>' for k, p, pos in pics)
    rest = ''.join(f'<li><a href="/games/{k}"><span>{e(G[k]["name"])}</span></a></li>' for k in s['games'] if k not in [x[0] for x in pics])
    h = 'h3' if small else 'h2'
    return f'''<div class="at-studio">
      <p class="at-k">{'Where it came from' if small else 'A place on the map'}</p>
      <{h} class="at-sname">{e(s["name"])}</{h}>
      <p class="at-in"><b>What inspires us: </b>{e(s["inspires"])}</p>
      <p class="at-to"><b>Hourizon</b> {e(s["together"])}</p>
      <ul class="at-thumbs" aria-label="Games by {e(s["name"])}">{thumbs}{rest}</ul>
    </div>'''
places, plain = [], []
i = 0
for s in A['studios']:
    ls = lessons(s)
    if not ls: plain.append(s); continue
    les = ''.join(f'''<div class="at-lesson">
      <p class="at-n">Lesson {i + j + 1:02d} · {e(G[k]["name"])}</p>
      <h2>{e(t)}</h2>
      {paras(b)}
      <p class="at-sign">— Nero</p>
    </div>''' for j, (k, t, b) in enumerate(ls))
    i += len(ls)
    places.append(f'''  <section class="at-place" id="{e(s["key"])}">
    {les}
    {studio_block(s, True)}
  </section>''')
others = ''.join(f'''  <section class="at-place at-new" id="{e(s["key"])}">
    {studio_block(s, False)}
  </section>''' for s in plain)
CL = json.load(open('assets/atlas.json')).get('opening') or {}
main = f'''<main class="wrap at-map">
  <div class="at-head">
    <p class="kicker">TZERØ · Atlas</p>
    <h1>Atlas of inspirations</h1>
    <p class="sub">{e(A["intro"])}</p>
  </div>
  <section class="at-open">
    <p class="at-n">Before the map</p>
    <h2>{e(CL.get('title', ''))}</h2>
    {paras(CL.get('body', ''))}
    <p class="at-sign">— Nero</p>
  </section>
{chr(10).join(places)}
  <h2 class="at-newh">New places, no lessons yet <small>studios we admire before we've written about them</small></h2>
  <div class="at-newgrid">
{others}
  </div>
  <section class="at-end">
    <h2>We're on the map too</h2>
    <p>Artache is a small studio by the sea, and everything above is part of what we make. If you make games and want to take one of these steps together, <a href="/partners">write to us</a>.</p>
    <p><a href="/studio">Meet the studio →</a> · <a href="/games">Every game →</a></p>
  </section>
</main>

'''
scripts = '''<script src="/assets/js/worlds.js" defer></script>
<script src="/assets/js/tools.js" defer></script>
<script src="/assets/js/scene.js" defer></script>
<script src="/assets/js/wix.js" defer></script>
</body></html>
'''
open('atlas.html', 'w').write(head + meta + body_start + main + footer + '\n' + scripts)
print('atlas.html', len(places), 'lessons', len(plain), 'new places')
