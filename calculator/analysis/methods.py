import os
HERE = os.path.dirname(os.path.abspath(__file__))
"""Test many ways of estimating a Varthagam price and score each by hiding data and predicting it."""
import json, math, sys
import numpy as np
from scipy import stats

D = json.load(open(os.path.join(HERE, 'data.json')))
GRP = {'cotton': 'cotton', 'bamboo': 'eco', 'organic': 'eco', 'tencel': 'eco', 'aus': 'aus', 'supima': 'supima',
       'supimaM': 'supimaM', 'lycra': 'lycra', 'poly60': 'poly60', 'cottonM': 'cottonM'}

cells = {}          # (style, fabric group) -> (lo, hi)
for st in D['D']:
    tmp = {}
    for f, (lo, hi) in st['f'].items():
        tmp.setdefault(GRP[f], []).append((lo, hi))
    for g, v in tmp.items():
        cells[(st['id'], g)] = (float(np.mean([x[0] for x in v])), float(np.mean([x[1] for x in v])))
mid = lambda k: sum(cells[k]) / 2
STYLES = [s['id'] for s in D['D']]
ANCH = {s: mid((s, 'cotton')) for s in STYLES if (s, 'cotton') in cells}
EVAL = [(s, g) for g in ('eco', 'aus', 'supima') for s in STYLES if (s, g) in cells and s in ANCH]

BAND = {'wc': 250, 'cr': 250, 'mc': 300, 'ol': 400, 'oi': 400, 'pp': 450, 'pi': 450, 'pc': 450, 'sh': 450, 'tp': 550, 'sw': 550, 'ho': 800}


def train_view(hold, mode):
    """cells visible to a method. mode 'cell': hide one cell. mode 'style': hide the style's whole row except cotton."""
    s, g = hold
    if mode == 'cell':
        return {k: v for k, v in cells.items() if k != hold}
    return {k: v for k, v in cells.items() if not (k[0] == s and k[1] != 'cotton')}


def pairs(tr, s, g):
    out = []
    for t in ANCH:
        if t != s and (t, g) in tr and (t, 'cotton') in tr:
            out.append((ANCH[t], (sum(tr[(t, g)]) / 2)))
    return out


def two_way(tr, s, g, log):
    ks = list(tr.keys())
    sty = sorted({k[0] for k in ks}); fab = sorted({k[1] for k in ks})
    X = np.zeros((len(ks), len(sty) + len(fab)))
    y = np.zeros(len(ks))
    for i, k in enumerate(ks):
        X[i, sty.index(k[0])] = 1; X[i, len(sty) + fab.index(k[1])] = 1
        v = sum(tr[k]) / 2
        y[i] = math.log(v) if log else v
    b = np.linalg.lstsq(X, y, rcond=None)[0]
    p = b[sty.index(s)] + b[len(sty) + fab.index(g)]
    return math.exp(p) if log else p


def rank1(tr, s, g):
    ks = list(tr.keys())
    sty = sorted({k[0] for k in ks}); fab = sorted({k[1] for k in ks})
    u = {a: 1.0 for a in sty}; v = {b: 1.0 for b in fab}
    for _ in range(200):
        for a in sty:
            num = sum((sum(tr[k]) / 2) * v[k[1]] for k in ks if k[0] == a); den = sum(v[k[1]] ** 2 for k in ks if k[0] == a)
            u[a] = num / den
        for b in fab:
            num = sum((sum(tr[k]) / 2) * u[k[0]] for k in ks if k[1] == b); den = sum(u[k[0]] ** 2 for k in ks if k[1] == b)
            v[b] = num / den
    return u[s] * v[g]


def predict(method, hold, mode):
    s, g = hold
    tr = train_view(hold, mode)
    A = ANCH[s]
    P = pairs(tr, s, g)
    X = np.array([p[0] for p in P]); Y = np.array([p[1] for p in P])
    if method == 'grand_mean':
        return float(np.mean([sum(v) / 2 for k, v in tr.items() if k[1] != 'cotton']))
    if method == 'fabric_mean':
        return float(Y.mean())
    if method == 'cotton_as_is':
        return A
    if method == 'add_mean':
        return A + float((Y - X).mean())
    if method == 'add_median':
        return A + float(np.median(Y - X))
    if method == 'mult_mean':
        return A * float((Y / X).mean())
    if method == 'mult_median':
        return A * float(np.median(Y / X))
    if method == 'mult_geo':
        return A * math.exp(float(np.log(Y / X).mean()))
    if method == 'line_ols':
        b, a = np.polyfit(X, Y, 1); return a + b * A
    if method == 'line_theilsen':
        r = stats.theilslopes(Y, X); return r[1] + r[0] * A
    if method == 'power_law':
        b, a = np.polyfit(np.log(X), np.log(Y), 1); return math.exp(a + b * math.log(A))
    if method == 'knn1':
        i = int(np.argmin(abs(X - A))); return A * Y[i] / X[i]
    if method == 'knn3':
        idx = np.argsort(abs(X - A))[:3]; return A * float((Y[idx] / X[idx]).mean())
    if method == 'hybrid_add_mult':
        return 0.5 * (A + float((Y - X).mean())) + 0.5 * A * float((Y / X).mean())
    if method == 'two_way_add':
        return two_way(tr, s, g, False)
    if method == 'two_way_log':
        return two_way(tr, s, g, True)
    if method == 'rank1_raw':
        return rank1(tr, s, g)
    if method == 'bands_round':   # earlier hand-made round-number rules (built looking at all data, so in-sample)
        base = BAND[s]
        if g == 'eco': return base + 75
        if g == 'aus': return base + (200 if s in ('sw', 'ho') else 100)
        if g == 'supima': return base * 1.5
    raise ValueError(method)


def score(method, mode):
    errs, hits, within = [], 0, 0
    rows = []
    for hold in EVAL:
        try:
            p = predict(method, hold, mode)
        except Exception as e:
            return None
        act = mid(hold); lo, hi = cells[hold]
        e = (p - act) / act * 100
        errs.append(e)
        hits += (lo <= p <= hi)
        rows.append((hold, p, act, e))
    a = np.abs(errs)
    return dict(mape=float(a.mean()), med=float(np.median(a)), p90=float(np.percentile(a, 90)), mx=float(a.max()), bias=float(np.mean(errs)),
                in_range=100 * hits / len(a), w5=100 * float((a <= 5).mean()), w10=100 * float((a <= 10).mean()), n=len(a), rows=rows)


ALL = ['grand_mean', 'fabric_mean', 'cotton_as_is', 'add_mean', 'add_median', 'mult_mean', 'mult_median', 'mult_geo',
       'line_ols', 'line_theilsen', 'power_law', 'knn1', 'knn3', 'hybrid_add_mult', 'two_way_add', 'two_way_log', 'rank1_raw', 'bands_round']

if __name__ == '__main__':
    print('cotton anchors:', len(ANCH), '| cells to predict (eco, aus, supima):', len(EVAL))
    res = {}
    for mode, title in (('cell', 'A) hide ONE price, style row otherwise known'), ('style', 'B) hide the WHOLE style row, only its cotton price known')):
        print('\n' + title)
        print('%-18s %6s %6s %6s %6s %7s %8s %6s %6s' % ('method', 'MAPE%', 'med%', 'p90%', 'max%', 'bias%', 'inRange%', 'w5%', 'w10%'))
        out = []
        for m in ALL:
            r = score(m, mode)
            if r: out.append((m, r))
        out.sort(key=lambda x: x[1]['mape'])
        for m, r in out:
            print('%-18s %6.2f %6.2f %6.2f %6.2f %+7.2f %8.0f %6.0f %6.0f' % (m, r['mape'], r['med'], r['p90'], r['mx'], r['bias'], r['in_range'], r['w5'], r['w10']))
        res[mode] = {m: {k: v for k, v in r.items() if k != 'rows'} for m, r in out}
    json.dump(res, open(os.path.join(HERE, 'results.json'), 'w'), indent=1)
