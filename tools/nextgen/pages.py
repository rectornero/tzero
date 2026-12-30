# Builds the next-gen pages (Nero's writs 12, 13, 25, 27, 29; Nov 2026):
#   next-gen.html (the standard, heart board, Compass readings, help), compass.html (the Compass method), partners.html,
#   timeline.html, road-to-next-gen.html, design-studies.html.
# Head, header and footer come from games.html, so a later nav or footer sweep is picked up by re-running:
#   python3 tools/nextgen/build.py && python3 tools/nextgen/pages.py
# No code-drawn pictures: picture places are figure.gpt-slot (listed in the GPT slots file).
import json, os, re, sys, html
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import notes as N

E = html.escape
NG = json.load(open(os.path.join(ROOT, 'assets/nextgen.json')))
GAMES = json.load(open(os.path.join(ROOT, 'assets/games.json')))

def post(slug):
    d = json.load(open(os.path.join(ROOT, 'post-data', slug + '.json')))
    x = NG['posts'].get(slug, {})
    return {'slug': slug, 'title': x.get('title') or d['title'], 'orig': x.get('origTitle', ''), 'date': (d.get('firstPublishedDate') or '')[:10],
            'excerpt': (d.get('excerpt') or '').strip(), 'min': d.get('minutesToRead')}

MONTHS = 'January February March April May June July August September October November December'.split()
def month(iso):
    return MONTHS[int(iso[5:7]) - 1] + ' ' + iso[:4] if iso else ''

tpl = open(os.path.join(ROOT, 'games.html')).read()
head_start = tpl[:tpl.index('<title>')].replace('<link rel="stylesheet" href="/assets/css/games.css">\n', '')  # keeps worlds.css (header icons)
header = tpl[tpl.index('<canvas id="bg"'):tpl.index('</header>') + len('</header>')].replace(' aria-current="page"', '')
footer = tpl[tpl.index('<footer id="publisher">'):tpl.index('</footer>') + len('</footer>')]
if 'href="/next-gen"' not in footer:  # the release footer sweep may have added them already
    footer = footer.replace('<a href="/games">Games</a>', '<a href="/games">Games</a> · <a href="/next-gen">Next-gen</a> · <a href="/partners">Work with us</a> · <a href="/timeline">Timeline</a>', 1)
scripts = '\n'.join(s for s in re.findall(r'<script src="[^"]+" defer></script>', tpl) if 'games.js' not in s)

def page(path, title, desc, body, cls):
    worlds = '' if 'worlds.css' in head_start else '<link rel="stylesheet" href="/assets/css/worlds.css">\n'  # header icons and travel chip
    out = (head_start + worlds + '<link rel="stylesheet" href="/assets/css/nextgen.css">\n'
           '<title>' + E(title) + ' | TZERØ</title>\n'
           '<meta name="description" content="' + E(desc) + '">\n'
           '<link rel="canonical" href="https://tzero.live/' + path + '">\n'
           '<meta property="og:title" content="' + E(title) + '">\n<meta property="og:description" content="' + E(desc) + '">\n'
           '</head><body class="ng-page ' + cls + '">\n' + header + '\n<main id="main">\n' + body + '\n</main>\n' + footer + '\n' + scripts +
           '\n<script src="/assets/js/nextgen-page.js" defer></script>\n</body></html>\n')
    open(os.path.join(ROOT, path + '.html'), 'w').write(out)

def hero(kicker, h1, sub, links=()):
    l = ''.join('<a href="' + h + '">' + E(t) + '</a>' for t, h in links)
    return ('<div class="sea"><div class="sunball" aria-hidden="true"></div><canvas id="waves" aria-hidden="true"></canvas>\n'
            '<div class="wrap hero ng-hero"><div class="kicker">' + kicker + '</div><h1 class="ng-title">' + h1 + '</h1>'
            '<p class="sub">' + sub + '</p>' + ('<p class="hero-links"><span>On this page</span>' + l + '</p>' if l else '') + '</div></div>\n')

def slot(sid, what, ratio='16/9'):
    return ('<figure class="gpt-slot ng-slot" data-slot="' + sid + '" style="--slot-ratio:' + ratio + '"><div class="slot-box">'
            '<span class="slot-tag">GPT picture slot</span><span class="slot-what">' + E(what) + '</span><span class="slot-id">' + sid + '</span></div></figure>')

def card(p, extra=''):
    o = '<small class="ng-was">First published as “' + E(p['orig']) + '”</small>' if p['orig'] else ''
    return ('<li class="ng-item"><a href="/post/' + E(p['slug']) + '"><span class="ng-date">' + month(p['date']) + '</span>'
            '<b>' + E(p['title']) + '</b>' + o + ('<span class="ng-ex">' + E(p['excerpt'][:220]) + ('…' if len(p['excerpt']) > 220 else '') + '</span>' if p['excerpt'] else '') + extra + '</a></li>')

ROAD_PATH = ('<a href="/next-gen">What next-gen means</a>', )

# ---------- /next-gen ----------
PRINCIPLES = [
    ('ng-1', 'The mechanics stay, the price tag goes.', 'Pulls, banners, collections and upgrades are all there. You earn them by playing, never by paying for a chance.'),
    ('ng-2', 'You set how hard it hits.', 'Difficulty, pace and pressure are settings the player picks.'),
    ('ng-3', 'Nothing paid is random.', 'Anything sold is direct and visible. Odds are printed on the pack, not behind a link.'),
    ('ng-4', 'No clock on what you love.', 'No time-bound chances you can never recover. A missed event comes back, or is made up for.'),
    ('ng-5', 'Freedom, customization, exploration.', 'The game rewards curiosity and personal style over the best way to spend.'),
    ('ng-6', 'Open by default.', 'We publish how the model works, with numbers, so anyone can borrow it.'),
]
TABLE = [('Pulls', 'Bought with money, random', 'Earned by playing'), ('What you pay for', 'A chance', 'A thing you see first'),
         ('Odds', 'Behind a link', 'Printed on the pack'), ('Events', 'Time-bound, often lost for good', 'Come back, or are made up for'),
         ('Pressure', 'Set by the business model', 'Set by the player'), ('Money comes from', 'A few heavy spenders', 'Many players buying what they choose')]

def nextgen():
    # STALE since 12 Dec 2026: next-gen.html is now edited by hand (Atlas wave: principles gone, 'Already doing it' column).
    # Don't regenerate next-gen.html from here without porting those changes first.
    b = hero('TZERØ · Artache Creative Studio · a standard in the making', 'Next-gen <span>gacha</span>',
             '“A gacha that supports challenges, but doesn’t rely on unchangeable regret. Freedom over constraints.” — Nero',
             [('The principles', '#principles'), ('The Compass', '#meter'), ('Help', '#help'), ('Work with us', '/partners')])
    b += '<div class="shore"><div class="wrap ng-wrap">\n'
    b += ('<section class="ng-sec ng-stance" id="stance"><h2>Beyond, not against</h2>'
          '<p class="ng-lead">TZERØ and Artache make next-gen gacha, from inside the genre. We keep what gacha does well: the art, the animation, '
          'the feeling of a reward, character stories, resource management. We leave behind what makes it costly: paying for luck, and scarcity on a timer.</p>'
          '<p>We go beyond classic gacha, never against it. Opposition creates friction and wastes the energy that should go into making games. '
          'We change the genre the way genres change: by making a better one, and by showing everyone how we did it.</p>'
          '<p>I understand the appeal of gacha as a challenge, so removing every constraint doesn’t work. But games can move toward being '
          '<em>fit for the player</em>. — Nero</p>'
          '<p class="ng-more"><a href="/post/beyond-not-against">Read the open letter →</a> · <a href="/road-to-next-gen">The road that led here →</a></p>'
          + slot('ng-hero-shore', 'Wide picture for /next-gen: a lone traveller on a sunlit shore opening a glowing capsule that releases a paper star instead of a prize; warm, hopeful, TZERØ sea palette, no text, no characters from existing games.', '21/9') +
          '</section>\n')
    b += ('<section class="ng-sec" id="principles"><h2>The principles <small>draft · still in the making</small></h2>'
          '<p>These six are a first draft, not a finished law. Some will change: I think flexibility could become the driving idea behind all of them, '
          'and that takes more work. Heart the ones that matter to you, and tell us what is missing. I read every suggestion and decide. — Nero</p>'
          '<ol class="ng-principles">')
    for i, (pid, t, d) in enumerate(PRINCIPLES, 1):
        b += ('<li class="ng-pr" data-idea="' + pid + '"><span class="ng-n">' + str(i).zfill(2) + '</span><div><b>' + E(t) + '</b><p>' + E(d) + '</p></div>'
              '<button class="ng-heart" type="button" aria-pressed="false"><span class="sr-only">Heart this principle, hearts so far: </span><span class="h" aria-hidden="true">♡</span><span class="c">0</span></button></li>')
    b += ('</ol><form class="ng-suggest" data-post="next-gen" data-box="principles" data-question="Suggest a principle for next-gen gacha">'
          '<label for="ng-sg">Suggest a principle, or a change to one</label><textarea id="ng-sg" name="text" maxlength="600" rows="3" placeholder="One line is enough."></textarea>'
          '<input class="ng-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">'
          '<div class="ng-row"><button class="btn" type="submit">Send to Nero</button><small>No name, email or cookie is kept. Hearts are remembered only in your browser.</small></div>'
          '<p class="ng-msg" role="status"></p></form></section>\n')
    b += '<section class="ng-sec" id="side-by-side"><h2>Old-gen and next-gen, side by side</h2><div class="ng-table-wrap"><table class="ng-table"><thead><tr><th><span class="sr-only">Topic</span></th><th>Old-gen gacha</th><th>Next-gen gacha</th></tr></thead><tbody>'
    for r in TABLE:
        b += '<tr><th>' + E(r[0]) + '</th><td>' + E(r[1]) + '</td><td>' + E(r[2]) + '</td></tr>'
    b += '</tbody></table></div><p class="ng-note">“Old-gen” is the word for the model, not for the people who make or play these games. Everywhere else on the journal we say “classic gacha”.</p></section>\n'
    # The Compass (Nero, 3 Dec 2026) replaces the nine-criteria Freedom meter; the full method is its own page, /compass
    b += ('<section class="ng-sec" id="meter"><h2>The Compass <small>how we read games · method 0.1, draft</small></h2>'
          '<p class="ng-lead">Every game on the journal gets three things, kept apart on purpose: <b>Fun</b>, a score out of 10 (Nero’s own once he signs it); '
          '<b>Freedom</b>, measured from public facts, 0 to 100 with a likely range; and <b>Price</b>, what you pay for what you want. '
          'A high Freedom number doesn’t mean a game is better, and a low one doesn’t mean it’s bad: it reads the business model, not the art.</p>'
          + readings_table() +
          '<p class="ng-more"><a href="/compass">How the Compass works, measure by measure →</a></p></section>\n')
    b += ('<section class="ng-sec ng-help" id="help"><h2>If a game is weighing on you</h2>'
          '<p>Gacha games can still be hard territory for some of us, and I’ve been there. If spending or time in a game worries you, you’re not alone, and it’s not a small thing.</p>'
          '<ul class="ng-rules"><li>Set a spending limit where you pay: your phone’s app store and your console account both have budget and purchase controls.</li>'
          '<li>Talk to someone you trust. Saying the number out loud helps more than it seems.</li>'
          '<li>Free, confidential help: <a href="https://findahelpline.com" target="_blank" rel="noopener">Find a Helpline</a> lists services in most countries; '
          'in the UK, <a href="https://www.gamcare.org.uk" target="_blank" rel="noopener">GamCare</a>; in the US, the <a href="https://www.ncpgambling.org" target="_blank" rel="noopener">National Council on Problem Gambling</a>.</li>'
          '<li>Reading how others found their way helps too: <a href="/road-to-next-gen">my own road, essay by essay</a>.</li></ul></section>\n')
    b += ('<section class="ng-sec ng-next"><h2>Where to go next</h2><div class="ng-doors">'
          '<a href="/partners"><b>Work with us</b><span>For studios moving in this direction</span></a>'
          '<a href="/games"><b>Games</b><span>Every game, with its reading</span></a>'
          '<a href="/design-studies"><b>Design studies</b><span>Analyses, with 2026 afterwords</span></a>'
          '<a href="/timeline"><b>Timeline</b><span>How the journal got here</span></a></div></section>\n')
    b += '</div></div>'
    page('next-gen', 'Next-gen gacha', 'What next-gen gacha means for TZERØ and Artache: six draft principles readers can heart, the Compass readings of every game, and where to find help.', b, 'ng-standard')

# ---------- the Compass (/compass and the readings table on /next-gen) ----------
CP = json.load(open(os.path.join(ROOT, 'assets/compass.json')))
# names for games whose room is still being added on /games (the UI thread adds rooms under the same keys)
NAMES = {'project-sekai': 'Colorful Stage (Project Sekai)', 'bang-dream-girls-band-party': 'BanG Dream! Girls Band Party!', 'ensemble-stars-music': 'Ensemble Stars!! Music', 'petit-planet': 'Petit Planet',
         'pokemon-tcg-live': 'Pokémon TCG Live', 'pokemon-legends-z-a': 'Pokémon Legends: Z-A', 'persona-3-reload': 'Persona 3 Reload', 'metaphor-refantazio': 'Metaphor: ReFantazio',
         'stella-sora': 'Stella Sora', 'arknights-endfield': 'Arknights: Endfield', 'nexus-anima': 'Honkai: Nexus Anima', 'blue-protocol-star-resonance': 'Blue Protocol: Star Resonance',
         'snowbreak': 'Snowbreak: Containment Zone', 'reverse-1999': 'Reverse: 1999', 'chaos-zero-nightmare': 'Chaos Zero Nightmare', 'monster-hunter-world': 'Monster Hunter: World', 'monster-hunter-rise': 'Monster Hunter Rise'}
def gname(k): return GAMES['rooms'].get(k, {}).get('name') or NAMES.get(k, k)

def readings_table():
    rows = sorted(((k, g) for k, g in CP['games'].items() if g.get('index') is not None), key=lambda kg: (-kg[1]['index'], kg[0]))
    out = ('<div class="ng-table-wrap"><table class="ng-table ng-readings"><thead><tr><th>Game</th><th>Freedom</th><th>Likely range</th><th>Price tag</th></tr></thead><tbody>')
    for k, g in rows:
        name = gname(k) + (' (provisional)' if g.get('provisional') else '')
        # games off the public lists (18 Dec 2026) keep their reading, without a link to a room
        cell = ('<a href="/games/' + E(k) + '#analysis">' + E(name) + '</a>') if k in GAMES['rooms'] else E(name)
        out += ('<tr><th>' + cell + '</th><td><span class="ng-bar" style="--v:' + str(g['index']) + '"></span><b>' + str(g['index']) + '</b></td>'
                '<td>' + str(g['band'][0]) + '–' + str(g['band'][1]) + '</td><td>' + E((g['price'].get('fig') or g['price']['big']) + (' ' + g['price']['unit'] if g['price'].get('unit') else '')) + '</td></tr>')
    na = [gname(k) for k, g in CP['games'].items() if g.get('index') is None and not g.get('solo')]
    out += '</tbody></table></div>'
    out += ('<p class="ng-note">Readings of ' + month(CP['method']['asOf']) + ', drafts Nero reviews before they count. Games whose ranges overlap are effectively tied, '
            'so read the order loosely. Provisional readings were made before a game’s launch and are redone on the launch build. ' + (('Not enough data yet: ' + E(', '.join(na)) + '. ') if na else '') +
            'Single-player games you buy once have no Freedom scale: they sit on their own showcase with their price tag, Fun and Commitment (main-story hours, coloured by level from teal for Casual to plum for Hardcore). ' + 'Fun shows our estimate out of 10 from critics, players and the stores until Nero signs his own score.</p>')
    return out

def compass():
    D = {d['key']: d for d in CP['dims']}
    b = hero('TZERØ · how we read games · method 0.1, draft', 'The <span>Compass</span>',
             'Three readings for every game, never merged into one grade: Fun, Freedom and Price. This page shows how each is made, so anyone can check it, argue with it, or borrow it.',
             [('Three readings', '#three'), ('Freedom, measure by measure', '#freedom'), ('Not a judge', '#rules'), ('All readings', '#readings')])
    b += '<div class="shore"><div class="wrap ng-wrap">\n'
    b += ('<section class="ng-sec" id="three"><h2>Three readings, kept apart</h2>'
          '<div class="ng-cols"><div><h3>Fun · out of 10</h3><p>A score out of 10. Once Nero has rated a game it is his, signed and openly personal (“Nero’s score”): he rates after enough hours to mean it, answering seven questions taken from player-experience research '
          '(mastery, freedom of choice, curiosity, immersion, meaning, friction and the overall feeling), and says when he differs from the stores. Live games stay “provisional” for a while and are re-dated after big updates. '
          'Until then, its card shows <b>our estimate</b>, worked out in the open: we read each score by hand on the page it links to (Metacritic and OpenCritic critics, Metacritic users, Steam’s share of positive reviews, Google Play and App Store averages), '
          'put every one on 0 to 100 (a 4.4 out of 5 becomes 88, an 84% becomes 84), average the critics and the players separately, and take the two as equal halves, shown out of 10 with one decimal. '
          'The card says how many sources it rests on, and names the source when there is only one (“Steam players only”); store pages with fewer than about 100 ratings don’t count. Store averages tend to run higher than review sites, so a single-source score is the weakest kind. '
          'Every source is listed, dated and linked on the game’s page. It is our estimate, not any site’s score.</p></div>'
          '<div><h3>Freedom · measured</h3><p>How much room a game leaves your money, time and attention, from 0 to 100, with the range it likely sits in. Thirteen public facts in five dimensions, fixed goalposts, '
          'and maths published below. It is TZERØ’s own contribution, and the one we put most care into. '
          'The gauge is a half circle that fills from 0 on the left to 100 on the right, with the reading as the big number, tinted by how close it is to 100: <b>green</b> from 80, <b>blue</b> from 60 to 79, <b>yellow</b> from 40 to 59, <b>red</b> under 40 (Fun uses the same four colours, out of 10). The likely range is in each game’s Analysis.</p></div>'
          '<div><h3>Price · a real tag</h3><p>One figure and a few words, like a shop tag: “€60 all in” for a full-price game, “€179 per 5★ character” for a gacha game. '
          'We lead with what the thing you want costs on average, not with “free to start”: that phrase is true but says nothing, and it invites in a misleading way. '
          'The figure is worked out from the published odds and pity, at the best regular pack; each game’s page explains it and adds how long free play takes to reach the same thing.</p></div></div>'
          '<p>Why not one score? Because a game can be fun and unfree, or free and dull, and that trade-off is exactly what next-gen gacha is about. A single grade would hide it. '
          'Beside these three, each game’s page describes <b>what it offers</b> in six checklists (meaning, growth, connection, expression, craft, access), as descriptions, not grades.</p></section>\n')
    b += ('<section class="ng-sec" id="freedom"><h2>Freedom, measure by measure</h2>'
          '<p class="ng-lead">The method follows the OECD and EU Joint Research Centre handbook for composite indicators. Weights follow the evidence: money matters most because paid randomness is the best-documented harm in games research.</p>')
    for d in CP['dims']:
        b += '<h3>' + E(d['name']) + ' <small>weight ' + str(d['weight']) + '</small></h3><p>' + E(d['blurb']) + '</p><div class="ng-table-wrap"><table class="ng-table"><thead><tr><th>Measure</th><th>What we count</th><th>Goalposts</th></tr></thead><tbody>'
        for i in CP['indicators']:
            if i['dim'] != d['key']: continue
            b += '<tr><th>' + E(i['name']) + '</th><td>' + E(i['measure']) + '</td><td>' + E(i['goal']) + '</td></tr>'
        b += '</tbody></table></div>'
        if d['key'] == 'clarity':
            b += '<p>The eight clarity checks and their weights (how many regulators and consumer bodies ask for each): ' + E('; '.join(c['name'] + ' ' + str(c['weight']) for c in CP['clarity'])) + '.</p>'
    b += ('<h3>How the numbers combine</h3><ul class="ng-rules">'
          '<li>Every measure is turned into 0–100 against fixed goalposts, never against the other games, so a reading can’t move just because another game changed. Money and waiting times use log curves: the first €70 matters more than the next.</li>'
          '<li>Inside a dimension, measures are averaged. Across dimensions we use a weighted geometric mean, so one very low dimension can’t be bought back by the others.</li>'
          '<li>A dimension needs at least two thirds of its measures; otherwise the game reads “not enough data”. We never fill gaps silently.</li>'
          '<li>The likely range comes from 5,000 runs that let our estimates move within their ranges, the weights wobble around the published ones, and the combining rule change a quarter of the time. Games whose ranges overlap are effectively tied.</li>'
          '<li>Gacha prices are worked out exactly from the published odds and pity (a Markov chain, not a simulation), at the best regular pack, without first-purchase bonuses. Where a euro price isn’t confirmed we use the identical dollar tier and say so.</li>'
          '<li>Every measure says where it comes from: measured by us, from the publisher, worked out from the publisher’s numbers, reported by press or players, or our estimate.</li>'
          '<li>On each game’s page you can set your own weights; the cards then show your number, marked “your weights”. It stays in your browser.</li></ul></section>\n')
    b += ('<section class="ng-sec" id="rules"><h2>Not a judge</h2><p class="ng-lead">We measure; you decide. These are the rules we hold ourselves to.</p><ul class="ng-rules">'
          '<li>We describe, we don’t command: no “avoid”, no “must”. Calm colours, no red alarms.</li>'
          '<li>The three readings stay separate, and the scale leaves headroom: no game we cover reaches 100.</li>'
          '<li>The method comes before the readings and changes in the open, with a dated change log.</li>'
          '<li>Our own games are measured by the same rules once playable, and their readings are checked by someone outside the studio.</li>'
          '<li>Studios can answer: send us facts and we publish corrections with a dated note. No studio can pay to change a reading.</li>'
          '<li>The AI is part of the process, in the open: Claude, the studio’s AI, gathers public facts and runs the maths; Nero reviews every reading and signs the Fun stars himself.</li>'
          '<li>Every claim carries its evidence level and its sources, listed on the game’s page.</li></ul></section>\n')
    b += '<section class="ng-sec" id="readings"><h2>All readings</h2>' + readings_table() + '</section>\n'
    b += ('<section class="ng-sec"><h2>Limits we know about</h2><ul class="ng-rules">'
          '<li>Much of the research on harm is cross-sectional and self-reported, mostly from Western samples. We weigh it, we don’t overstate it.</li>'
          '<li>Many inputs are still estimates: daily minutes, free income, how much content stays. We are measuring them game by game, and the ranges shrink as we do.</li>'
          '<li>Community data (usage stats, free-income tallies) leans toward very engaged players.</li>'
          '<li>This is method 0.1. A full study, with every source, is being prepared for publication.</li></ul>'
          '<h3>Change log</h3><ul class="ng-rules"><li><b>' + month(CP['method']['asOf']) + ' · 0.1</b>: the Compass replaces the nine-criteria Freedom meter of November 2026. '
          'Readings are lower for most gacha games because the price of a wanted character is now measured against the price of a full game.</li></ul></section>\n')
    b += '</div></div>'
    page('compass', 'The Compass', 'How TZERØ reads games: Fun (out of 10), Freedom (measured, 0 to 100 with a likely range) and Price, kept apart. The method, every measure and every reading.', b, 'ng-standard ng-compass')

# ---------- /partners ----------
def partners():
    b = hero('Artache Creative Studio · for studios and publishers', 'Work <span>with us</span>',
             'We are open for business with studios moving toward <a class="ng-term" href="/next-gen">next-gen gacha</a>. Honest, public, and on good terms.',
             [('Why we’re open', '#why'), ('What we offer', '#offer'), ('How it works', '#how'), ('Write to us', '#write')])
    b += '<div class="shore"><div class="wrap ng-wrap">\n'
    b += ('<section class="ng-sec" id="why"><h2>Why a journal about fair games wants partners</h2>'
          '<p class="ng-lead">I loved your games. I owe you, even when I struggled. You achieved great things, and I thank you for what you taught me, even indirectly. '
          'Let’s explore the new frontier together: we can do even better, for our own goals, and to make our players’ journey worth it. — Nero</p>'
          '<p>Working with studios isn’t a side door for us. It is how <a class="ng-term" href="/next-gen">next-gen gacha</a> spreads: '
          'not by shouting at a genre, but by showing, with numbers, that a fairer model can work, and by building it with the people who already make the games we love.</p>'
          + slot('ng-partners-bridge', 'Picture for /partners: two small boats from different harbours meeting on calm water at dawn, crews passing a lantern across; warm, collaborative, TZERØ sea palette, no text, no logos.', '21/9') +
          '</section>\n')
    b += ('<section class="ng-sec" id="offer"><h2>What we can do together</h2><div class="ng-doors ng-offers">'
          '<div><b>Honest coverage</b><span>Reviews, first looks and long reads, written the way we write everything: what works, what doesn’t, and why.</span></div>'
          '<div><b>A Compass reading</b><span>A dated reading of your game on public facts. Send us facts and we correct mistakes in the open. You can’t buy a score.</span></div>'
          '<div><b>Design conversations</b><span>We share how our own model works, with numbers. If you’re testing a fairer shop, selectors, reruns or open odds, we’d like to compare notes.</span></div>'
          '<div><b>Made-together pieces</b><span>Interviews, developer notes and behind-the-scenes articles about the changes you make for players.</span></div>'
          '<div><b>Crossovers</b><span>Small, careful collaborations with our own games, when both sides keep their values.</span></div>'
          '<div><b>Open research</b><span>The data behind our readings, the sources and the method, free to use.</span></div>'
          '</div></section>\n')
    b += ('<section class="ng-sec" id="how"><h2>How it works</h2><ol class="ng-steps">'
          '<li><b>You write, or we do.</b> We also reach out ourselves to studios whose games move in this direction.</li>'
          '<li><b>A conversation first.</b> We talk about what you’re building and what our readers would gain.</li>'
          '<li><b>A small first piece.</b> One article, one interview or one reading, before anything bigger.</li>'
          '<li><b>Out in the open.</b> Every collaboration is labelled on the page it touches, with what was given and by whom.</li></ol></section>\n')
    b += ('<section class="ng-sec" id="terms"><h2>What never changes <small>full terms in the making</small></h2><ul class="ng-rules">'
          '<li>Every collaboration is disclosed where readers see it.</li>'
          '<li>Coverage stays honest: nothing paid changes a review or a Freedom meter reading.</li>'
          '<li>No referral or creator codes, and nothing that nudges readers to spend.</li>'
          '<li>We say no when a collaboration would ask readers to give up money, time or freedom they wouldn’t choose to.</li>'
          '</ul><p class="ng-note">The detailed terms (sponsored pieces, keys, crossovers, how either side can step back) are being written with Nero and will be published here.</p></section>\n')
    b += ('<section class="ng-sec" id="write"><h2>Write to us</h2>'
          '<form class="ng-suggest" data-post="partners" data-box="contact" data-question="Partner enquiry from /partners">'
          '<label for="ng-pt">Who you are, how we can reach you, and what you have in mind</label>'
          '<textarea id="ng-pt" name="text" maxlength="600" rows="5" placeholder="Studio, your name and an email address, and a few lines about the idea."></textarea>'
          '<input class="ng-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">'
          '<div class="ng-row"><button class="btn" type="submit">Send</button><small>Your note goes only to Nero. We keep what you write and nothing else: no cookie, no address of your device.</small></div>'
          '<p class="ng-msg" role="status"></p></form></section>\n')
    b += '</div></div>'
    page('partners', 'Work with us', 'Artache and TZERØ are open for business with studios moving toward next-gen gacha: honest coverage, Compass readings, design conversations and collaborations, always disclosed.', b, 'ng-partners')

# ---------- /timeline ----------
TIMELINE = [
    ('2017', 'The Videogame Journal begins', 'Essays on game design and identity, hero UX studies of Overwatch, anime reviews, and a weekly press review.',
     ['consulting-firms-identity-persona-5', 'overwatch-heroes-ux', 'nier-automata-review']),
    ('2018', 'Anime, and a quiet pause', 'Reviews of the series that shaped my taste, then a long break from writing.', ['spice-and-wolf-review', 'psycho-pass-review']),
    ('Dec 2022', 'Back, with the games of the moment', 'Genshin Impact, Pokémon Unite and a blind run of Pokémon Violet.', ['genshin-impact-main-events', 'pokémon-violet-blind-run']),
    ('2023', 'Spending, studied', 'The “Spend Rationally” series: the first look at how gacha shops are built, now part of the Design studies.',
     ['spend-rationally-the-hidden-costs-of-gacha-game-subscriptions', 'just-don-t-play-gacha-games-and-social-relevance']),
    ('Summer 2024', 'The gacha years', 'Daily coverage of Wuthering Waves, Zenless Zone Zero, Honkai: Star Rail and more: guides, tier lists, first impressions.',
     ['first-impressions-early-review-zenless-zone-zero', 'my-journey-honkai-star-rail']),
    ('Autumn 2024', 'Doubts, out loud', 'The first essays about quitting, and the story of the journal so far.',
     ['why-i-thought-i-d-quit-gacha-games', 'the-videogame-journal-backstory', 'the-videogame-journal-what-to-expect-in-2025']),
    ('Jan 2025', 'A radical decision', 'I stepped away from gacha, and the journal changed with me.', ['quitting-gacha', 'our-voyage-s-future']),
    ('2025', 'Writing about the economy, from outside', 'Card game cost models, the Shadowverse launch, collection pressure.',
     ['vanguard-dear-days-cost-model', 'the-real-problem-with-shadowverse-worlds-beyond', 'saber-vs-phainon-collection-pressure-regret-and-choosing-with-intention-honkai-star-rail']),
    ('Dec 2025', 'Looking for TZERØ', 'The new name appears: a journal about beauty in games.', ['looking-for-tzerø-experiencing-beauty-in-games', 'gacha-changes-2026']),
    ('Early 2026', 'Brand new days', 'Horizons for 2026, breaking the habit, and what striving for beauty taught me.',
     ['brand-new-days-tzerø-s-horizons-for-2026', 'breaking-the-habit', 'the-endless-endgame-paradox']),
    ('Jun 2026', 'From ZERØ', 'Starting again from zero, and new games to discover.', ['from-zerø', 'game-overview-neverness-to-everness']),
    ('Oct 2026', 'Our own home, our own studio', 'TZERØ moves to its own site, published by Artache Creative Studio. The first Starchasers devlog.',
     ['what-a-small-studio-keeps-from-bioware', 'devlog-1-free-and-miriam']),
    ('Nov 2026', 'Next-gen', 'The journal lands on tzero.live, the motto becomes “With AI. For People.”, and the gacha years come back home with a note on top.',
     ['starchasers-five-hundred-decisions', 'beyond-not-against']),
    # Dec 2026 'Back to Contrary Quest' (links pages, not posts) is hand-written in timeline.html: keep it if you rebuild.
]

def timeline():
    b = hero('TZERØ · how we got here', 'The <span>timeline</span>',
             'From The Videogame Journal in 2017 to TZERØ and <a class="ng-term" href="/next-gen">next-gen gacha</a>: every turn, with the piece that marks it.')
    b += '<div class="shore"><div class="wrap ng-wrap"><ol class="ng-time">\n'
    for when, t, d, slugs in TIMELINE:
        items = ''.join('<li><a href="/post/' + E(p['slug']) + '">' + E(p['title']) + '</a> <small>' + month(p['date']) + '</small></li>'
                        for p in (post(s) for s in slugs if os.path.exists(os.path.join(ROOT, 'post-data', s + '.json'))))
        b += ('<li class="ng-step"><span class="ng-when">' + E(when) + '</span><div><h2>' + E(t) + '</h2><p>' + E(d) + '</p>'
              + ('<ul class="ng-reads">' + items + '</ul>' if items else '') + '</div></li>\n')
    b += '</ol>' + slot('ng-timeline-road', 'Picture for /timeline: a long coastal road at golden hour with small signposts marked only by stars, a journal resting on a milestone; nostalgic, warm, TZERØ palette, no text.', '21/9')
    b += '<p class="ng-more"><a href="/story">Our story →</a> · <a href="/road-to-next-gen">The road to next-gen →</a> · <a href="/posts">All articles →</a></p></div></div>'
    page('timeline', 'Timeline', 'The history of the journal, from The Videogame Journal in 2017 to TZERØ and next-gen gacha in 2026, with the piece that marks each turn.', b, 'ng-timeline')

# ---------- series pages ----------
def series(key, path, title, kicker, h1, sub, intro, desc, slot_html):
    s = next(x for x in N.SERIES if x['key'] == key)
    b = hero(kicker, h1, sub)
    b += '<div class="shore"><div class="wrap ng-wrap"><section class="ng-sec">' + intro + '<ol class="ng-list">'
    for slug in s['posts']:
        p = post(slug)
        aw = N.AFTERWORDS.get(slug) if key == 'studies' else None
        b += card(p, '<span class="ng-aw">2026 afterword: ' + E(aw[0]) + '</span>' if aw else '')
    b += '</ol>' + slot_html + '<p class="ng-more"><a href="/next-gen">What next-gen gacha means →</a> · <a href="/timeline">Timeline →</a></p></section></div></div>'
    page(path, title, desc, b, 'ng-serieslist')

def build():
    nextgen(); compass(); partners(); timeline()
    series('road', 'road-to-next-gen', 'The road to next-gen', 'TZERØ · a reading path, in order', 'The road to <span>next-gen</span>',
           'My essays from the gacha years, in the order I wrote them: from careful spending, to quitting, to making peace.',
           '<p class="ng-lead">Making peace with the past means healing: getting back energy, understanding and connections, and the strength to push forward. '
           'I don’t like leaving anyone behind, and that includes my past self. These are the pieces where you can watch that happen. — Nero</p>',
           'Nero’s essays from the gacha years, in order: the path from careful spending to quitting to next-gen gacha.',
           slot('ng-road-path', 'Picture for /road-to-next-gen: stepping stones across a shallow sea leading from a dim pier to a bright island; hopeful, TZERØ palette, no text, no characters.', '21/9'))
    series('studies', 'design-studies', 'Design studies', 'TZERØ · analyses from the gacha years', 'Design <span>studies</span>',
           'Analyses of how gacha games are built, each with a short afterword written in 2026.',
           '<p class="ng-lead">I wrote these to understand the systems I was playing. They still hold up as studies of a design, and each now ends with what I see differently today. — Nero</p>',
           'Analyses of how gacha games are built, from subscriptions to battle passes to cost models, each with a 2026 afterword by Nero.',
           slot('ng-studies-desk', 'Picture for /design-studies: a tidy desk by a sunny window with a notebook of hand-drawn charts and a single capsule toy used as a paperweight; calm, TZERØ palette, no text.', '21/9'))

if __name__ == '__main__':
    build(); print('pages: next-gen, compass, partners, timeline, road-to-next-gen, design-studies')
