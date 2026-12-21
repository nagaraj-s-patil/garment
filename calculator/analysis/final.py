import os
HERE = os.path.dirname(os.path.abspath(__file__))
import sys, json, math
sys.path.insert(0, HERE)
import numpy as np
import methods as M

rng = np.random.default_rng(7)
FRIENDLY = {'eco': 1.20, 'aus': 1.40, 'supima': 1.50}
NAME = {'wc': "Women's crew neck T-shirt", 'cr': "Women's crop top", 'mc': "Men's crew neck T-shirt", 'ol': 'Oversized T-shirt, loopknit',
        'oi': 'Oversized T-shirt, interlock', 'pp': 'Polo, pique', 'pi': 'Polo, interlock', 'pc': 'Polo, popcorn', 'pd': 'Polo, drop needle',
        'sh': 'Shorts', 'tp': 'Track pants / joggers', 'sw': 'Sweatshirt', 'ho': 'Hoodie'}
GSM = {s['id']: s['std'] for s in M.D['D']}

# ---- 1. how good are the round factors? (cotton price x factor, whole style row hidden = only cotton price used)
def eval_factors(f, rnd=None):
    errs, byf = [], {}
    for (s, g) in M.EVAL:
        p = M.ANCH[s] * f[g]
        if rnd: p = rnd * round(p / rnd)
        act = M.mid((s, g)); e = (p - act) / act * 100
        errs.append(e); byf.setdefault(g, []).append(e)
    return np.array(errs), byf

for label, rnd in (('exact', None), ('rounded to Rs 5', 5), ('rounded to Rs 10', 10)):
    e, byf = eval_factors(FRIENDLY, rnd); a = np.abs(e)
    print('%-18s n=%d MAPE %.2f%% | median %.2f | p80 %.2f | p90 %.2f | max %.2f | bias %+.2f | within5 %.0f%% within10 %.0f%%' %
          (label, len(a), a.mean(), np.median(a), np.percentile(a, 80), np.percentile(a, 90), a.max(), e.mean(), 100 * (a <= 5).mean(), 100 * (a <= 10).mean()))
e, byf = eval_factors(FRIENDLY)
print('by fabric (MAPE / max):', {g: '%.1f / %.1f' % (np.mean(np.abs(v)), np.max(np.abs(v))) for g, v in byf.items()})

# stability: refit the factor on 29 of 30 points each time; does it still round to the same friendly number?
for g in FRIENDLY:
    pts = [(s, M.mid((s, g)) / M.ANCH[s]) for (s, gg) in M.EVAL if gg == g]
    meds = []
    for i in range(len(pts)):
        rest = [r for j, (_, r) in enumerate(pts) if j != i]
        meds.append(round(np.median(rest) / 0.05) * 0.05)
    print(g, 'leave-one-out median factor rounds to', sorted(set(round(m, 2) for m in meds)), '| full-data median %.3f mean %.3f' % (np.median([r for _, r in pts]), np.mean([r for _, r in pts])))

# ---- 2. bootstrap: how sure are we about the error numbers?
a = np.abs(eval_factors(FRIENDLY)[0])
bs = np.array([rng.choice(a, len(a)).mean() for _ in range(10000)])
b5 = np.array([(rng.choice(a, len(a)) <= 5).mean() for _ in range(10000)])
b10 = np.array([(rng.choice(a, len(a)) <= 10).mean() for _ in range(10000)])
print('bootstrap 95%% CI: MAPE %.2f-%.2f | within5 %.0f-%.0f%% | within10 %.0f-%.0f%%' % (np.percentile(bs, 2.5), np.percentile(bs, 97.5), 100 * np.percentile(b5, 2.5), 100 * np.percentile(b5, 97.5), 100 * np.percentile(b10, 2.5), 100 * np.percentile(b10, 97.5)))

# ---- 3. when the style is NOT listed: how well can the cotton price itself be guessed?
styles = list(M.ANCH)
TYPE = {'mc': 'tee', 'wc': 'tee', 'cr': 'tee', 'pp': 'polo', 'pi': 'polo', 'pc': 'polo', 'ol': 'os', 'oi': 'os', 'sh': 'bottom', 'tp': 'bottom', 'sw': 'fleece', 'ho': 'fleece'}
def loo_cotton(model):
    errs = []
    for s in styles:
        others = [t for t in styles if t != s]
        if model == 'gsm_line':
            b, a0 = np.polyfit([GSM[t] for t in others], [M.ANCH[t] for t in others], 1); p = a0 + b * GSM[s]
        elif model == 'type_mean':
            same = [M.ANCH[t] for t in others if TYPE[t] == TYPE[s]]
            if same: p = float(np.mean(same))
            else:
                b, a0 = np.polyfit([GSM[t] for t in others], [M.ANCH[t] for t in others], 1); p = a0 + b * GSM[s]
        elif model == 'overall_mean':
            p = float(np.mean([M.ANCH[t] for t in others]))
        errs.append((s, p, M.ANCH[s], (p - M.ANCH[s]) / M.ANCH[s] * 100))
    return errs
for m in ('overall_mean', 'gsm_line', 'type_mean'):
    r = loo_cotton(m); a2 = np.array([abs(x[3]) for x in r])
    print('cotton-price guess by %-12s MAPE %.1f%% median %.1f%% max %.1f%%' % (m, a2.mean(), np.median(a2), a2.max()))
r = loo_cotton('gsm_line'); b, a0 = np.polyfit([GSM[t] for t in styles], [M.ANCH[t] for t in styles], 1)
print('across styles cotton price = %.0f + %.2f x GSM, R2 = %.2f (mixes garment type with weight)' % (a0, b, np.corrcoef([GSM[t] for t in styles], [M.ANCH[t] for t in styles])[0, 1] ** 2))
print('same-GSM spread: 180 GSM tees', [M.ANCH[t] for t in ('cr', 'wc', 'mc')], '| 240 GSM', {t: M.ANCH[t] for t in ('ol', 'oi', 'sh', 'pi', 'pc')}, '| 280 GSM sweat/hoodie', M.ANCH['sw'], M.ANCH['ho'])
print('polo family: pique 220 =', M.ANCH['pp'], 'vs interlock 240 =', M.ANCH['pi'], '(+%.1f for +20 GSM, different knit)' % (M.ANCH['pi'] - M.ANCH['pp']))

# ---- 4. the full chart: catalogue where listed, factor estimate where not
RARE = {'supimaM': 1.68, 'poly60': 1.10, 'lycra': 1.08}
COLS = [('cotton', 'Cotton', 1.0), ('eco', 'Bamboo / Organic / Tencel', 1.20), ('aus', 'Australian', 1.40), ('supima', 'Supima', 1.50),
        ('supimaM', 'Supima mercerised', 1.68), ('poly60', 'Cotton-Poly 60:40', 1.10), ('lycra', 'Cotton-Lycra 95:5', 1.08)]
rows = []
for s in ['wc', 'cr', 'mc', 'ol', 'oi', 'pp', 'pi', 'pc', 'sh', 'tp', 'sw', 'ho']:
    base = M.ANCH[s]; row = {'id': s, 'name': NAME[s], 'gsm': GSM[s], 'base': base, 'cells': {}}
    for g, lab, f in COLS:
        if (s, g) in M.cells:
            lo, hi = M.cells[(s, g)]; row['cells'][g] = {'src': 'catalogue', 'lo': lo, 'hi': hi, 'mid': (lo + hi) / 2}
        else:
            p = 5 * round(base * f / 5)
            row['cells'][g] = {'src': 'estimate', 'mid': p, 'lo': p * 0.96, 'hi': p * 1.04, 'thin': g in RARE}
    rows.append(row)
json.dump({'cols': COLS, 'rows': rows}, open(os.path.join(HERE, 'chart.json'), 'w'), indent=1)
est = sum(1 for r in rows for c in r['cells'].values() if c['src'] == 'estimate'); cat = sum(1 for r in rows for c in r['cells'].values() if c['src'] == 'catalogue')
print('\nchart: %d styles x %d fabrics -> %d catalogue cells, %d estimated cells (%d of them on single-source fabrics)' % (len(rows), len(COLS), cat, est, sum(1 for r in rows for c in r['cells'].values() if c['src'] == 'estimate' and c['thin'])))
print('%-28s %5s' % ('style', 'base') + ''.join('%11s' % c[0][:10] for c in COLS))
for r in rows:
    print('%-28s %5.0f' % (r['name'], r['base']) + ''.join('%11s' % (('%d' % c['mid']) if c['src'] == 'catalogue' else ('~%d' % c['mid'])) for c in [r['cells'][g] for g, _, _ in COLS]))
