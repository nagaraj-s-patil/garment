import os
HERE = os.path.dirname(os.path.abspath(__file__))
import sys, math, json
sys.path.insert(0, HERE)
import numpy as np
import methods as M

orig = M.predict
FABS3 = ('eco', 'aus', 'supima')


def pooled_power(tr, s, g, A):
    X, Y, F = [], [], []
    for f in FABS3:
        for t in M.ANCH:
            if t != s and (t, f) in tr and (t, 'cotton') in tr:
                X.append(math.log(M.ANCH[t])); Y.append(math.log(sum(tr[(t, f)]) / 2)); F.append(f)
    Z = np.zeros((len(X), len(FABS3) + 1))
    for i, f in enumerate(F):
        Z[i, FABS3.index(f)] = 1; Z[i, -1] = X[i]
    b = np.linalg.lstsq(Z, np.array(Y), rcond=None)[0]
    return math.exp(b[FABS3.index(g)] + b[-1] * math.log(A)), b[-1]


def tier_mult(tr, s, g, A, cuts=(350, 500)):
    def tier(x): return sum(x >= c for c in cuts)
    P = M.pairs(tr, s, g)
    same = [y / x for x, y in P if tier(x) == tier(A)]
    allr = [y / x for x, y in P]
    return A * float(np.median(same if len(same) >= 2 else allr))


def new(method, hold, mode):
    s, g = hold
    tr = M.train_view(hold, mode); A = M.ANCH[s]
    if method == 'pooled_power': return pooled_power(tr, s, g, A)[0]
    if method == 'tier_mult': return tier_mult(tr, s, g, A)
    if method == 'ens_pw_mm': return 0.5 * orig('power_law', hold, mode) + 0.5 * orig('mult_median', hold, mode)
    if method == 'ens_pw_2w': return 0.5 * orig('power_law', hold, mode) + 0.5 * orig('two_way_log', hold, mode)
    if method == 'ens3': return (orig('power_law', hold, mode) + orig('mult_median', hold, mode) + orig('knn3', hold, mode)) / 3
    if method == 'ens4': return (orig('power_law', hold, mode) + orig('mult_median', hold, mode) + orig('knn3', hold, mode) + orig('line_ols', hold, mode)) / 4
    return orig(method, hold, mode)


M.predict = new
NEW = ['pooled_power', 'tier_mult', 'ens_pw_mm', 'ens_pw_2w', 'ens3', 'ens4', 'power_law', 'mult_median', 'two_way_log', 'knn3', 'line_ols']

if __name__ == '__main__':
    for mode, title in (('cell', 'A) one price hidden'), ('style', 'B) whole style row hidden (cotton price known)')):
        print('\n' + title)
        print('%-14s %6s %6s %6s %6s %6s %6s' % ('method', 'MAPE%', 'med%', 'p90%', 'max%', 'w5%', 'w10%'))
        out = []
        for m in NEW:
            r = M.score(m, mode)
            out.append((m, r))
        out.sort(key=lambda x: x[1]['mape'])
        for m, r in out:
            print('%-14s %6.2f %6.2f %6.2f %6.2f %6.0f %6.0f' % (m, r['mape'], r['med'], r['p90'], r['mx'], r['w5'], r['w10']))

    # slope check: does the fabric premium shrink as the garment gets pricier?
    print('\nper-fabric ratio to cotton price (all styles):')
    for g in FABS3:
        rs = [(s, M.ANCH[s], (sum(M.cells[(s, g)]) / 2) / M.ANCH[s]) for s in M.ANCH if (s, g) in M.cells]
        rs.sort(key=lambda x: x[1])
        print(g, ' '.join('%s:%d→%.2f' % (s, a, r) for s, a, r in rs))
        lr = np.array([r for _, _, r in rs]); xs = np.array([a for _, a, _ in rs])
        print('   mean %.3f median %.3f min %.3f max %.3f | corr(ratio, cotton price)=%.2f' % (lr.mean(), np.median(lr), lr.min(), lr.max(), np.corrcoef(xs, lr)[0, 1]))
    allr = [(sum(M.cells[(s, g)]) / 2) / M.ANCH[s] for g in FABS3 for s in M.ANCH if (s, g) in M.cells]
    xp, bp = None, pooled_power(M.cells, '__none__', 'eco', 400)[1]
    print('pooled log-log slope across fabrics: %.3f (1.0 would mean a pure fixed ratio)' % bp)

    # rare fabrics: single data points, cannot be validated
    print('\nrare fabrics (ratio to the same style\'s cotton):')
    for (s, g), v in sorted(M.cells.items()):
        if g in ('lycra', 'poly60', 'supimaM', 'cottonM'):
            base = M.ANCH.get(s)
            print(' ', s, g, 'mid', sum(v) / 2, ('ratio to cotton %.3f' % ((sum(v) / 2) / base)) if base else '(no plain cotton in this style)')
