"""TZERØ Compass, Freedom index (method draft 0.1, 2026-12-02; study: project files ratings/STUDY.md). Used by tools/compass/build.py.
Every indicator: raw unit -> fixed-goalpost normalisation (0-100) -> dimension mean -> weighted geometric mean.
Missing inputs are never imputed silently: a dimension needs >= 2/3 of its indicators, else the index is 'n/a'.
Uncertainty: Monte Carlo over weights (Dirichlet), aggregation rule and input ranges -> median + 5-95% band."""
import math, random, json, sys
from pity import ramp, featured_dist, copies_dist, stats

def logpost(c, half, zero):
    """100 at 0, 50 at `half`, 0 at `zero`; requires zero = half*(half/k+2)... solved numerically for k."""
    lo, hi = 1e-6, 1e6
    for _ in range(200):
        k = math.sqrt(lo * hi)
        if math.log1p(half / k) / math.log1p(zero / k) > 0.5: lo = k
        else: hi = k
    return max(0.0, min(100.0, 100 * (1 - math.log1p(c / k) / math.log1p(zero / k))))
def lin(x, best, worst):
    return max(0.0, min(100.0, 100 * (x - worst) / (best - worst)))

# Indicator registry: id -> (dimension, name, unit, normaliser, evidence note)
IND = {
 'M1': ('money', 'Paid-randomness share', '% of power-relevant item types sold only as random draws', lambda x: lin(x, 0, 100), 'Zendle & Cairns 2018: loot box spend vs problem gambling eta2 .054 vs .004 for direct purchases; meta r=.26-.27'),
 'M2': ('money', 'Expected price of a wanted unit', 'EUR, mean, best regular pack, no first-buy bonus', lambda x: logpost(x, 70, 490), 'Anchor: a full premium game (EUR 70) = 50'),
 'M3': ('money', 'Ceiling price of a complete unit', 'EUR, expected cost to max one unit + signature item', lambda x: logpost(x, 350, 2450), 'Zendle et al. 2023: top 1% > 38% revenue in hyper-Pareto games; Close 2021 spend tracks problem gambling not income'),
 'M4': ('money', 'Free route', 'featured units per 42 days from recurring free income', lambda x: lin(x, 2, 0), 'Free pulls / expected pulls per featured unit'),
 'C1': ('clarity', 'Price and odds clarity', 'weighted share of 8 regulator-convergent checks (0-100)', lambda x: x, 'Regulation matrix: odds 8 sources, real-money price 3, currency 3, pity 2, packs 2, odds changes 2, history 1, refund 1'),
 'T1': ('time', 'Daily minutes', 'stopwatch minutes to collect one day of value, median of 5 days', lambda x: lin(x, 0, 45), 'Vuorre 2022: felt obligation (not hours) lowers wellbeing'),
 'T2': ('time', 'Skip tolerance', '% of a week\'s free income kept when playing 2 days a week', lambda x: lin(x, 100, 0), 'Ballou 2025: gaming-life fit predicts wellbeing, hours do not'),
 'T3': ('time', 'No streak penalty', '100 = missing a day never resets anything; 0 = streaks reset', lambda x: x, 'Frommel & Mandryk 2022'),
 'P1': ('permanence', 'Wait for a missed unit', 'median days between limited banner and its return (0 = never leaves)', lambda x: logpost(x, 180, 1260), 'Genshin measured median 231 days (paimon.moe banner data)'),
 'P2': ('permanence', 'Content that stays', '% of story + event content still playable later', lambda x: x, 'CPC 2025 / DFA: artificial scarcity as pressure'),
 'S1': ('protection', 'Minors and limits', 'checklist: age gate/consent, spending limit tool, accurate age label (0-100)', lambda x: x, 'Adolescent effects 2x adults (Zendle 2019 eta2 .12; Hing 2022 OR 3.7-6.0)'),
 'S2': ('protection', 'Quiet shop', 'paid pop-ups or countdown offers seen in 7 days of logins', lambda x: lin(x, 0, 14), 'Petrovskaya & Zendle 2022 domain: predatory advertising'),
 'S3': ('protection', 'Power-creep pressure', '% of top endgame team slots held by units from the last 3 versions', lambda x: lin(x, 20, 80), 'Usage stats (Prydwen, Akasha); uploader bias stated'),
}
CLARITY = {'odds_on_purchase': 8, 'real_money_price': 3, 'one_currency_1to1': 3, 'pity_shown': 2, 'packs_match': 2, 'odds_changes_announced': 2, 'history_90d': 1, 'unused_refund': 1}
DIMS = {'money': 35, 'clarity': 15, 'time': 20, 'permanence': 15, 'protection': 15}

def clarity_score(checks):
    have = {k: v for k, v in checks.items() if v is not None}
    w = sum(CLARITY[k] for k in have)
    return 100 * sum(CLARITY[k] * v for k, v in have.items()) / w if w else None

def dim_scores(inputs):
    out = {}
    for d in DIMS:
        ids = [i for i, v in IND.items() if v[0] == d]
        vals = [IND[i][3](inputs[i]) for i in ids if inputs.get(i) is not None]
        out[d] = sum(vals) / len(vals) if len(vals) >= math.ceil(len(ids) * 2 / 3) else None
    return out

def aggregate(ds, w, rule='geo'):
    if any(v is None for v in ds.values()): return None
    tw = sum(w.values())
    if rule == 'geo': return math.exp(sum(w[d] / tw * math.log(max(1.0, ds[d])) for d in ds))
    return sum(w[d] / tw * ds[d] for d in ds)

def monte_carlo(inputs, ranges, n=5000, seed=7):
    rnd = random.Random(seed); res = []
    for _ in range(n):
        x = dict(inputs)
        for k, (lo, hi) in ranges.items(): x[k] = rnd.uniform(lo, hi)
        w = {d: rnd.gammavariate(DIMS[d] / 5, 1) for d in DIMS}  # Dirichlet centred on published weights
        rule = 'geo' if rnd.random() < 0.75 else 'arith'
        v = aggregate(dim_scores(x), w, rule)
        if v is not None: res.append(v)
    res.sort()
    return {'p5': round(res[int(.05 * len(res))]), 'p50': round(res[len(res) // 2]), 'p95': round(res[int(.95 * len(res)) - 1])}

def read(game):
    x = dict(game['inputs']); x['C1'] = clarity_score(game['clarity'])
    ds = dim_scores(x)
    idx = aggregate(ds, DIMS)
    return {'name': game['name'], 'index': None if idx is None else round(idx),
            'dims': {d: None if v is None else round(v) for d, v in ds.items()},
            'indicators': {i: None if x.get(i) is None else round(IND[i][3](x[i])) for i in IND},
            'band': monte_carlo(x, game.get('ranges', {}))}

