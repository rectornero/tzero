# Builds assets/compass.json: the TZERØ Compass readings for every game room (method draft 0.1, Nero 2026-12-02/03).
# Inputs: tools/compass/inputs.json (raw measures, ranges = estimates; games without a meter file carry their own version,
# facts and sources there) + tools/nextgen/meters/<game>.json (facts, sources, version, "what it does well / what would raise it"). Maths: tools/compass/model.py (fixed goalposts, geometric mean across
# five dimensions, 5,000-run Monte Carlo band). Then: python3 tools/nextgen/build.py (frozen notes reuse the index).
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from model import IND, DIMS, CLARITY, clarity_score, dim_scores, aggregate, monte_carlo

DIM_INFO = {
 'money': ('Money', 'What it costs to get what you want, and whether chance decides it.'),
 'clarity': ('Clarity', 'Whether prices and odds are shown plainly, in real money.'),
 'time': ('Time', 'How much the game asks of your days, and what skipping costs.'),
 'permanence': ('Permanence', 'Whether what you missed comes back, and whether content stays.'),
 'protection': ('Protection', 'Care for minors, a quiet shop and no pressure to keep buying the newest.'),
}
GOALS = {'M1': '0% = 100 · 100% = 0', 'M2': '€0 = 100 · €70 (a full game) = 50 · €490 = 0, on a log curve',
         'M3': '€0 = 100 · €350 = 50 · €2,450 = 0, on a log curve', 'M4': '2 or more = 100 · 0 = 0',
         'C1': 'share of eight checks met, weighted by how many regulators ask for each', 'T1': '0 min = 100 · 45 min = 0',
         'T2': '100% = 100 · 0% = 0', 'T3': 'no penalty = 100 · streaks reset = 0', 'P1': 'never leaves = 100 · 180 days = 50 · 1,260 days = 0, on a log curve',
         'P2': '100% = 100 · 0% = 0', 'S1': 'share of the three checks met', 'S2': '0 = 100 · 14 = 0', 'S3': '20% = 100 · 80% = 0'}
SHORT = {'M1': 'Paid randomness', 'M2': 'Price of a wanted unit', 'M3': 'Price of a complete unit', 'M4': 'Free route',
         'C1': 'Price and odds clarity', 'T1': 'Daily minutes', 'T2': 'Skip tolerance', 'T3': 'No streak penalty',
         'P1': 'Wait for a missed unit', 'P2': 'Content that stays', 'S1': 'Minors and limits', 'S2': 'Quiet shop', 'S3': 'Power-creep pressure'}
CLARITY_NAMES = {'odds_on_purchase': 'Odds on the purchase screen', 'real_money_price': 'Real-money price beside virtual prices',
 'one_currency_1to1': 'One currency, worth 1:1', 'pity_shown': 'Pity rules and a pity counter shown', 'packs_match': 'Packs match the cost of a pull',
 'odds_changes_announced': 'Odds changes announced', 'history_90d': '90 days of draw history', 'unused_refund': 'Refund of unused currency'}
# old Freedom meter facts (F1-F9) feed the dimension they now belong to
F2DIM = {'F1': 'money', 'F3': 'money', 'F4': 'money', 'F2': 'clarity', 'F8': 'clarity', 'F7': 'time', 'F5': 'permanence', 'F6': 'protection', 'F9': 'protection'}
LEVELS = {'measured': 'Measured by us', 'publisher': 'From the publisher', 'computed': 'Worked out from the publisher\'s numbers',
          'reported': 'Reported by press or players', 'estimated': 'Our estimate, still to measure'}

def raw_text(i, v, g):
    if v is None: return 'not enough data yet'
    if i == 'M1': return f'{v:g}% of power items sold only as random draws'
    if i in ('M2', 'M3'): return '€0' if v == 0 else f'€{v:,.0f}'
    if i == 'M4': return f'{v:g} featured units every 6 weeks, free' if v < 2 else 'everything reachable without paying'
    if i == 'T1': return 'no daily routine' if v == 0 else f'{v:g} minutes a day'
    if i == 'T2': return f'{v:g}% of the week\'s free income kept'
    if i == 'T3': return 'missing a day resets nothing' if v >= 100 else 'streaks reset when you miss a day'
    if i == 'P1': return 'units never leave' if v == 0 else f'about {v:g} days until a missed unit returns'
    if i == 'P2': return f'{v:g}% of story and event content stays playable'
    if i == 'S1': return f'{v:g}% of the checks met'
    if i == 'S2': return 'no paid pop-ups' if v == 0 else f'about {v:g} paid pop-ups or countdown offers a week'
    if i == 'S3': return f'{v:g}% of top teams use units from the last three versions'
    return f'{v:g}'

def level(i, g):
    if i in g.get('measured', []): return 'measured'
    if i in g.get('ranges', {}): return 'estimated'
    if g['kind'] == 'premium': return 'publisher'
    if i in ('M2', 'M3') and g['kind'] == 'gacha': return 'computed'
    return 'reported'

def reception(g):
    # Fun until Nero rates a game (Nero, 3 Dec 2026): our reception estimate from critics and players, numbers read by hand
    # and dated, each linked to its source page (Licensing LIC-046). Stars = mean of the critics' and the players' averages / 20,
    # to the nearest half star.
    r = g.get('reception')
    if not r or not r.get('items'): return None
    crit = [i['score'] for i in r['items'] if i['kind'] == 'critic']; play = [i['score'] for i in r['items'] if i['kind'] == 'players']
    parts = [sum(v) / len(v) for v in (crit, play) if v]
    v = sum(parts) / len(parts)
    stars = max(1.0, min(5.0, int(v / 20 * 2 + 0.5) / 2))
    # round 6 (Nero, 4 Dec 2026: "a /10 number, based on many platforms' reviews"; Licensing LIC-046): the same mean on a
    # 0 to 10 scale with one decimal, with how many sources it rests on (and which one, when there is only one)
    srcs = sorted({i['src'] + (' ' + i['kind'] if i['src'] == 'Metacritic' else '') for i in r['items']})
    one = r['items'][0] if len(r['items']) == 1 else None
    return {'stars': stars, 'score': round(v / 10, 1), 'n': len(r['items']), 'only': (one['src'] + ' ' + ('critics' if one['kind'] == 'critic' else 'players')) if one else '',
            'of': 'critics and players' if crit and play else 'critics' if crit else 'players', 'asOf': r.get('asOf', ''),
            'items': [{k: i[k] for k in ('src', 'what', 'text', 'url', 'note') if i.get(k)} for i in r['items']]}

def price(g, x):
    if g.get('price'):
        out = {**g['price'], **({'fig': g['tag']['fig'], 'unit': g['tag']['unit']} if g.get('tag') else {})}
        if g['kind'] == 'gacha' and x.get('M4'): out['days'] = max(1, round(42 / x['M4']))
        return out
    if g['kind'] == 'gacha' and x.get('M2') is not None:
        weeks = max(1, round(6 / x['M4'])) if x.get('M4') else None
        unit = g.get('unitShort') or g['unit'].replace('a wanted ', 'wanted ')
        out = {'big': 'Free to start', 'small': f'{unit}: €{x["M2"]:,.0f}' + (f' or about {weeks} weeks of free play' if weeks else '')}
        if g.get('tag'): out.update(fig=g['tag']['fig'], unit=g['tag']['unit'])
        # days of free play for one wanted unit, on average (Nero, 22 Dec 2026: "remove the prices, and say how much game
        # time is required to have one character in days"; "on average", not "guaranteed"): M4 is how many featured units the
        # free income buys every 6 weeks, so 42 days / M4. The cards show this in place of the euro figure.
        if x.get('M4'): out['days'] = max(1, round(42 / x['M4']))
        # the same with the game's monthly pass (Nero, 22 Dec 2026: "~X days free, ~Y days with the monthly pass"), only where
        # inputs.json holds the pass's real numbers: its pulls per 30 days and the average pulls one wanted unit takes
        # where we re-read the free income per version from current counts (Nero, 22 Dec 2026: "How can it be 52 days with all
        # the patch's materials?", "Re-check everything"), that wins over M4
        inc = g.get('income')
        if inc:
            # pulls: free limited pulls in one version of `period` days; passPulls: what the monthly pass adds in that time;
            # perUnit: pulls one wanted unit takes on average under the game's own pity rules
            out['days'] = max(1, round(inc['period'] * inc['perUnit'] / inc['pulls']))
            if inc.get('passPulls'): out['daysPass'] = max(1, round(inc['period'] * inc['perUnit'] / (inc['pulls'] + inc['passPulls'])))
            # the room's Analysis sentence says weeks: keep it in step with the re-read days
            out['small'] = f'{unit}: €{x["M2"]:,.0f} or about {max(1, round(out["days"] / 7))} weeks of free play'
        return out
    return {'big': '?', 'small': 'not enough data yet'}

IN = json.load(open(os.path.join(HERE, 'inputs.json')))
mdir = os.path.join(ROOT, 'tools/nextgen/meters')
out = {'_about': 'TZERØ Compass readings. Built by tools/compass/build.py from tools/compass/inputs.json. Method: /compass.',
       'method': {'version': '0.1 (draft)', 'asOf': IN['asOf'], 'href': '/compass'},
       'dims': [{'key': d, 'name': DIM_INFO[d][0], 'weight': DIMS[d], 'blurb': DIM_INFO[d][1]} for d in DIMS],
       'indicators': [{'id': i, 'dim': v[0], 'name': SHORT[i], 'measure': v[2], 'goal': GOALS[i], 'why': v[4]} for i, v in IND.items()],
       'clarity': [{'key': k, 'name': CLARITY_NAMES[k], 'weight': w} for k, w in CLARITY.items()],
       'levels': LEVELS, 'games': {}}
for key, g in IN['games'].items():
    x = dict(g['inputs']); x['C1'] = clarity_score(g['clarity'])
    ds = dim_scores(x); idx = aggregate(ds, DIMS)
    # single-player games bought once go to their own showcase without a Freedom scale (Nero, 3 Dec 2026): price tag, Fun and audience
    solo = bool(g.get('audience'))
    if solo: idx = None
    band = monte_carlo(x, {k: tuple(v) for k, v in g.get('ranges', {}).items()}) if idx is not None else None
    m = json.load(open(os.path.join(mdir, key + '.json'))) if os.path.exists(os.path.join(mdir, key + '.json')) else {}
    facts = {}
    for f, c in (m.get('criteria') or {}).items():
        if c.get('data'): facts.setdefault(F2DIM[f], []).append({'text': c['data'], 'src': c.get('src', [])})
    ind = {}
    for i in IND:
        v = x.get(i); s = None if v is None else round(IND[i][3](v))
        e = {'score': s, 'raw': raw_text(i, v, g) if i != 'C1' else (None if v is None else f'{round(v)}% of the weighted checks met'), 'ev': 'reported' if i == 'C1' else level(i, g)}
        if i in g.get('ranges', {}) and v is not None: e['range'] = [raw_text(i, r, g) for r in g['ranges'][i]] if i in ('M2', 'M3') else g['ranges'][i]
        ind[i] = e
    r = {'kind': g['kind'], 'index': None if idx is None else round(idx), 'band': None if band is None else [band['p5'], band['p95']],
         'dims': {d: None if v is None else round(v) for d, v in ds.items()}, 'ind': ind, 'clarity': g['clarity'],
         'price': price(g, x), 'fun': g.get('fun'), 'reception': reception(g), 'axes': g.get('axes'),
         'version': m.get('version', g.get('version', '')), 'asOf': m.get('asOf', g.get('asOf', IN['asOf'])), 'good': m.get('good', g.get('good', '')), 'gap': m.get('gap', g.get('gap', '')),
         'facts': facts or g.get('facts', {}), 'sources': m.get('sources', g.get('sources', [])),
         # Nero signed off every reading on 7 Dec 2026: no longer a draft (the method itself stays 0.1, shown on /compass)
         'draft': not g.get('signed', IN.get('signed')), 'signed': g.get('signed', IN.get('signed', ''))}
    if g.get('ended'): r['ended'] = g['ended']
    if solo:
        # audience: main-story hours (1 under 10 h, 2 under 25, 3 under 50, 4 under 80, 5 beyond) and how much skill and patience it asks (1-5), averaged
        au = g['audience']; h = au['hours']; hs = 1 if h < 10 else 2 if h < 25 else 3 if h < 50 else 4 if h < 80 else 5
        lv = int((hs + au['demand']) / 2 + 0.5)
        r['solo'] = True; r['audience'] = {'level': lv, 'label': ['Casual', 'Relaxed', 'Balanced', 'Committed', 'Hardcore'][lv - 1], 'hours': h, 'demand': au['demand'], 'why': au['why']}
    if g.get('provisional'): r['provisional'] = g['provisional']  # read before launch, from what the studio has said (Nero, 3 Dec 2026)
    # rechecks (Nero's calibration notes, 3 Dec 2026): extra facts that explain a changed input, shown with the dimension
    for f in g.get('recheck', []): r['facts'].setdefault(f['dim'], []).append({'text': f['text'], 'src': f.get('src', [])})
    out['games'][key] = r
# the cards need little: one small file for /games; each room loads its own full reading (bandwidth: Netlify credits)
# asOf: the reading's own month, shown in the room's Compass panel header (7 Dec 2026 review: it showed the method's date)
SUMMARY = ('kind', 'index', 'band', 'dims', 'price', 'fun', 'ended', 'solo', 'provisional', 'asOf')
# the cards need only the stars of the reception estimate
def slim(r):
    o = {f: r[f] for f in SUMMARY if f in r}
    if r.get('reception'): o['reception'] = {k: r['reception'][k] for k in ('stars', 'score', 'n', 'only', 'of')}
    if r.get('audience'): o['audience'] = {k: r['audience'][k] for k in ('level', 'label', 'hours') if k in r['audience']}
    if o.get('provisional'): o['provisional'] = True
    return o
ddir = os.path.join(ROOT, 'assets/compass'); os.makedirs(ddir, exist_ok=True)
for f in os.listdir(ddir):
    if f.endswith('.json') and f[:-5] not in out['games']: os.remove(os.path.join(ddir, f))
for k, r in out['games'].items():
    json.dump({'key': k, **r}, open(os.path.join(ddir, k + '.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
summary = {k: v for k, v in out.items() if k != 'games'}
summary['games'] = {k: slim(r) for k, r in out['games'].items()}
json.dump(summary, open(os.path.join(ROOT, 'assets/compass.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
for k, r in out['games'].items(): print(f"{k:28} {str(r['index']):>4} {r['band']} {r['dims']} | {r['price'].get('fig')} {r['price'].get('unit')}" + (' SOLO ' + r['audience']['label'] if r.get('solo') else '') + (' PROVISIONAL' if r.get('provisional') else ''))
