"""Exact pull-count distributions for pity banners (Markov chain, no simulation noise).
rate(n) = probability that pull n (since last top-rarity) is top rarity.
Featured: 50/50 (or p_feat) with guarantee after a loss."""
def ramp(base, soft_start, step, hard):
    def r(n):
        if n >= hard: return 1.0
        if n < soft_start: return base
        return min(1.0, base + step * (n - soft_start + 1))
    return r

def top_dist(rate, hard):
    """P(first top-rarity on pull n), n=1..hard"""
    out, surv = [], 1.0
    for n in range(1, hard + 1):
        p = rate(n); out.append(surv * p); surv *= (1 - p)
    return out

def convolve(a, b):
    c = [0.0] * (len(a) + len(b))
    for i, x in enumerate(a):
        if x == 0: continue
        for j, y in enumerate(b): c[i + j + 1] += x * y
    return c  # index k -> k+1 pulls

def featured_dist(rate, hard, p_feat=0.5):
    """Pulls to the featured unit from a fresh state, no guarantee carried."""
    t = top_dist(rate, hard)
    two = convolve(t, t)
    d = [0.0] * len(two)
    for i, x in enumerate(t): d[i] += p_feat * x
    for i, x in enumerate(two): d[i] += (1 - p_feat) * x
    return d

def copies_dist(rate, hard, k, p_feat=0.5):
    one = featured_dist(rate, hard, p_feat); d = one
    for _ in range(k - 1): d = convolve(d, one)
    return d

def stats(d):
    mean = sum((i + 1) * p for i, p in enumerate(d))
    def q(x):
        c = 0
        for i, p in enumerate(d):
            c += p
            if c >= x: return i + 1
        return len(d)
    worst = max(i + 1 for i, p in enumerate(d) if p > 1e-12)
    return {'mean': round(mean, 1), 'p50': q(.5), 'p90': q(.9), 'p99': q(.99), 'worst': worst}

# Presets (soft-pity ramp per community-verified models; see sources in model.md)
PRESETS = {
    'hoyo-character': dict(base=0.006, soft_start=74, step=0.06, hard=90, p_feat=0.5),
    'hoyo-weapon-hsr': dict(base=0.008, soft_start=66, step=0.07, hard=80, p_feat=0.75),
    'wuwa-character': dict(base=0.008, soft_start=66, step=0.04, hard=80, p_feat=0.5),
}
if __name__ == '__main__':
    for k, v in PRESETS.items():
        r = ramp(v['base'], v['soft_start'], v['step'], v['hard'])
        print(k, 'top', stats(top_dist(r, v['hard'])), 'featured', stats(featured_dist(r, v['hard'], v['p_feat'])))
    v = PRESETS['hoyo-character']; r = ramp(v['base'], v['soft_start'], v['step'], v['hard'])
    print('7 copies (E6/M6)', stats(copies_dist(r, 90, 7)))
