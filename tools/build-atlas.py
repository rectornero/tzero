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
<meta property="og:image" content="https://tzero.live/assets/img/share/tzero-journal.jpg">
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
places = []
# games off the public lists (18 Dec 2026) leave the Atlas, and a stop with none left waits until one comes back
STOPS = [t for t in ({**s, 'games': [k for k in s['games'] if k in G]} for s in A['studios']) if t['games']]
for i, s in enumerate(STOPS, 1):
    pics = [art(k) for k in s['games'] if art(k)[0]][:3]
    fig = ''.join(f'<img src="{e(p)}" alt="" loading="lazy" decoding="async" style="object-position:{e(pos)}">' for p, pos in pics)
    games = ''.join(f'<li><a href="/games/{k}">{e(G[k]["name"])}</a></li>' for k in s['games'])
    places.append(f'''  <section class="at-place" id="{e(s["key"])}" style="--i:{i}">
    <div class="at-pics n{len(pics)}" aria-hidden="true">{fig}</div>
    <div class="at-txt">
      <p class="at-n">Stop {i:02d}</p>
      <h2>{e(s["name"])}</h2>
      <h3 class="at-k">What inspires us</h3>
      <p class="at-in">{e(s["inspires"])}</p>
      <h3 class="at-k">Hourizon <small>our horizon, shared</small></h3>
      <p class="at-to">{e(s["together"])}</p>
      <ul class="at-games" aria-label="Games by {e(s["name"])}">{games}</ul>
    </div>
  </section>''')
main = f'''<main class="wrap at-map">
  <div class="at-head">
    <p class="kicker">TZERØ · Atlas</p>
    <h1>Atlas of inspirations</h1>
    <p class="sub">{e(A["intro"])}</p>
  </div>
{chr(10).join(places)}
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
print('atlas.html', len(places), 'places')
