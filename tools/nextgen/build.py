# Builds assets/nextgen.json from tools/nextgen/notes.py (Nero's notes, retitles, margins, afterwords, series)
# and tools/nextgen/meters/<game>.json (facts and sources); the Freedom number comes from assets/compass.json (method: /compass).
# Then: node tools/freeze-archive.mjs --from-data   (freezes it into every old post)
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import notes as N
games = json.load(open(os.path.join(ROOT, 'assets/games.json')))['rooms']
W = {'F1': 20, 'F2': 10, 'F3': 15, 'F4': 10, 'F5': 15, 'F6': 10, 'F7': 10, 'F8': 5, 'F9': 5}
NAMES = {'F1': 'Paid randomness', 'F2': 'Odds and pity, in the open', 'F3': 'Cost of a wanted character', 'F4': 'Free path',
         'F5': 'No clock on what you love', 'F6': 'Power creep and meta pressure', 'F7': 'Daily obligation',
         'F8': 'Player control and return', 'F9': 'Safeguards'}
METHOD = ('A 2026 reading on nine weighted criteria (paid randomness, open odds and pity, cost of a wanted character, free path, '
          'no clock on what you love, power creep, daily obligation, player control, safeguards), each scored 0 to 5 from public facts. '
          'A draft: Nero reviews every reading.')
CONF = {'A': 'Confidence A: checked against official pages and our own play.', 'B': 'Confidence B: from official notices and reliable press.',
        'C': 'Confidence C: from press and community reports; some facts still to confirm.'}
out = {'_about': 'Next-gen reorg (Nero, Nov 2026). Built by tools/nextgen/build.py; frozen into old posts by tools/freeze-archive.mjs --from-data. games[key].note = Nero\'s "Then and now" note; games[key].meter = Freedom meter 2026 reading; posts[slug] = new title, margin notes, afterword.',
       'risk': N.RISK, 'criteria': [{'id': k, 'name': NAMES[k], 'weight': W[k]} for k in W], 'series': N.SERIES, 'pages': {'nextgen': '/next-gen', 'road': '/road-to-next-gen', 'studies': '/design-studies', 'partners': '/partners', 'timeline': '/timeline'}, 'games': {}, 'posts': {}}
mdir = os.path.join(HERE, 'meters')
CP = json.load(open(os.path.join(ROOT, 'assets/compass.json')))['games']
CP_METHOD = ('The TZERØ Compass: Freedom measured on thirteen public facts in five dimensions (money, clarity, time, permanence, protection), '
             'combined so one very low dimension cannot be bought back, with a likely range. Fun (Nero\'s stars) and Price sit beside it, never merged.')
for key, (title, body) in N.NOTES.items():
    g = {'name': games.get(key, {}).get('name', key), 'noteTitle': title, 'note': body}
    out['games'][key] = g
for f in sorted(os.listdir(mdir)) if os.path.isdir(mdir) else []:
    if not f.endswith('.json'): continue
    m = json.load(open(os.path.join(mdir, f))); key = m['key']
    crit = m.get('criteria', {})
    score = round(sum(W[k] * (crit[k]['score'] / 5) for k in W if k in crit))
    g = out['games'].setdefault(key, {'name': m.get('name') or games.get(key, {}).get('name', key)})
    g['meter'] = {'score': score, 'confidence': m.get('confidence', 'C'), 'version': m.get('version', ''), 'asOf': m.get('asOf', ''),
                  'status': m.get('status', ''), 'confidenceText': CONF.get(m.get('confidence', 'C'), ''), 'method': METHOD, 'methodHref': '/next-gen#meter', 'good': m.get('good', ''), 'gap': m.get('gap', ''),
                  'criteria': [{'id': k, 'name': NAMES[k], 'weight': W[k], 'score': crit[k]['score'], 'data': crit[k].get('data', ''), 'src': crit[k].get('src', [])} for k in W if k in crit],
                  'sources': m.get('sources', []), 'draft': True}
    # The Compass (Nero, 3 Dec 2026) replaces the nine-criteria score: the frozen "Then and now" notes and the state-of-the-game
    # articles quote the Compass Freedom index and its range (tools/compass/build.py runs first)
    cg = CP.get(key)
    # single-player games bought once have no Freedom scale (Nero, 3 Dec 2026): their notes carry no meter
    # and games that left the Compass (cut from the roster) keep no stale meter either
    if cg is None or cg.get('solo'): del g['meter']; continue
    if cg is not None:
        g['meter'].update({'score': cg['index'], 'band': cg['band'], 'methodHref': '/compass', 'method': CP_METHOD})
for slug in N.CLASSIC_POSTS:
    out['posts'].setdefault(slug, {})['game'] = '_classic'
out['games']['_classic'] = {'name': '', 'note': {'title': N.CLASSIC[0], 'body': N.CLASSIC[1]}, 'hidden': True}
for slug, t in N.RETITLE.items():
    if not t: continue
    p = json.load(open(os.path.join(ROOT, 'post-data', slug + '.json')))
    e = out['posts'].setdefault(slug, {})
    e['title'] = t; e['origTitle'] = (p.get('ng') or {}).get('origTitle') or p['title']
for slug, ms in N.MARGINS.items():
    out['posts'].setdefault(slug, {})['margins'] = [{'at': a, 'note': n} for a, n in ms]
for slug, (t, b) in N.AFTERWORDS.items():
    out['posts'].setdefault(slug, {})['afterword'] = {'title': t, 'body': b}
for slug in out['posts']:
    assert os.path.exists(os.path.join(ROOT, 'post-data', slug + '.json')), slug
for s in N.SERIES:
    for slug in s['posts']: assert os.path.exists(os.path.join(ROOT, 'post-data', slug + '.json')), slug
json.dump(out, open(os.path.join(ROOT, 'assets/nextgen.json'), 'w'), ensure_ascii=False, indent=1)
print('games', len(out['games']), 'posts', len(out['posts']), 'meters', sum(1 for g in out['games'].values() if 'meter' in g))
