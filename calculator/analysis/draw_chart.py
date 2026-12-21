import os
HERE = os.path.dirname(os.path.abspath(__file__))
import json, math, sys, textwrap
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, FancyBboxPatch

OUT = sys.argv[1]
C = json.load(open(os.path.join(HERE, 'chart.json')))
INK, GREEN, LIGHT, EST_BG, EST_TX, LINE, MUTE = '#14233f', '#1a8c5b', '#eef6f1', '#fff1cc', '#8f5200', '#d5dfd8', '#56667c'
plt.rcParams['font.family'] = 'DejaVu Sans'
W, H = 16.0, 15.0
fig = plt.figure(figsize=(W, H), dpi=130, facecolor='white')
ax = fig.add_axes([0, 0, 1, 1]); ax.set_xlim(0, W); ax.set_ylim(0, H); ax.axis('off')
r0 = lambda x: int(math.floor(x + 0.5))
heavy = {'tp', 'sw', 'ho'}

ax.text(0.6, H - 0.65, 'Varthagam price chart', fontsize=27, fontweight='bold', color=GREEN, va='center')
ax.text(0.6, H - 1.25, 'Price per piece in ₹, before GST and transport. Number = mid-point of the catalogue range.', fontsize=12.5, color=INK, va='center')
ax.text(0.6, H - 1.6, '~ number = estimate: the style\'s cotton price × the factor at the bottom of the column.', fontsize=12.5, color=EST_TX, va='center')

cols = [('Style', 4.6, 'left'), ('GSM', 1.1, 'center'), ('Cotton\n100%', 1.9, 'center'), ('Bamboo · Organic\nTencel', 2.6, 'center'), ('Australian\ncotton', 2.2, 'center'), ('Supima\ncotton', 2.4, 'center')]
xs = [0.6]
for _, w, _ in cols: xs.append(xs[-1] + w)
y = H - 2.0
hh = 0.78
ax.add_patch(Rectangle((xs[0], y - hh), xs[-1] - xs[0], hh, color=GREEN, lw=0))
for i, (lab, w, al) in enumerate(cols):
    cx = xs[i] + 0.15 if al == 'left' else xs[i] + w / 2
    ax.text(cx, y - hh / 2, lab, color='white', fontsize=12.5, fontweight='bold', ha=al, va='center', linespacing=1.15)
y -= hh
rh = 0.43
keys = ['cotton', 'eco', 'aus', 'supima']
for n, row in enumerate(C['rows']):
    bg = LIGHT if n % 2 == 0 else 'white'
    ax.add_patch(Rectangle((xs[0], y - rh), xs[-1] - xs[0], rh, color=bg, lw=0))
    name = row['name'] + (' †' if row['id'] in heavy else '')
    ax.text(xs[0] + 0.15, y - rh / 2, name, fontsize=12.5, color=INK, va='center')
    ax.text(xs[1] + cols[1][1] / 2, y - rh / 2, str(row['gsm']), fontsize=12, color=MUTE, ha='center', va='center')
    for j, k in enumerate(keys):
        c = row['cells'][k]; x0 = xs[j + 2]; w = cols[j + 2][1]
        if c['src'] == 'estimate':
            ax.add_patch(Rectangle((x0 + 0.08, y - rh + 0.04), w - 0.16, rh - 0.08, color=EST_BG, lw=0))
            ax.text(x0 + w / 2, y - rh / 2, '~%d' % c['mid'], fontsize=13, color=EST_TX, ha='center', va='center', style='italic', fontweight='bold')
        else:
            ax.text(x0 + w / 2, y - rh / 2, '%d' % r0(c['mid']), fontsize=13, color=INK, ha='center', va='center', fontweight='bold' if k == 'cotton' else 'normal')
    y -= rh
ax.plot([xs[0], xs[-1]], [y, y], color=GREEN, lw=1.6)

def strip(label, vals, color, fs=13, bold=True):
    global y
    ax.add_patch(Rectangle((xs[0], y - 0.5), xs[-1] - xs[0], 0.5, color=color, lw=0))
    ax.text(xs[0] + 0.15, y - 0.25, label, fontsize=12.5, color=INK, va='center', fontweight='bold')
    for j, v in enumerate(vals):
        ax.text(xs[j + 2] + cols[j + 2][1] / 2, y - 0.25, v, fontsize=fs, color=INK, ha='center', va='center', fontweight='bold' if bold else 'normal')
    y -= 0.5
strip('Factor: cotton price ×', ['× 1.00', '× 1.20', '× 1.40', '× 1.50'], '#d9efe3', fs=15)
strip('Average miss when tested', ['–', '4.7%', '4.5%', '2.9%'], 'white', fs=13, bold=False)
strip('Worst miss when tested', ['–', '9.1%', '12.0%', '10.5%'], LIGHT, fs=13, bold=False)
ax.plot([xs[0], xs[-1]], [y, y], color=LINE, lw=1)
ax.text(xs[0], y - 0.22, '† Minimum order 1000 pcs / 5 colours. All other styles: 2000 pcs / 10 colours.   Polo drop needle is left out: the catalogue gives no plain cotton price (mercerised cotton 525, supima mercerised 765).',
        fontsize=9.6, color=MUTE, va='center')

by = y - 0.6
bh = 3.2; gap = 0.25; bw = (xs[-1] - xs[0] - 2 * gap) / 3
def box(i, title, lines, fc, ec):
    x = xs[0] + i * (bw + gap)
    ax.add_patch(FancyBboxPatch((x, by - bh), bw, bh, boxstyle='round,pad=0,rounding_size=0.08', fc=fc, ec=ec, lw=1.2))
    ax.text(x + 0.2, by - 0.32, title, fontsize=13, fontweight='bold', color=INK, va='center')
    yy = by - 0.72
    for ln in lines:
        wrapped = textwrap.wrap(ln, 56) or ['']
        for w in wrapped:
            ax.text(x + 0.2, yy, w, fontsize=10.8, color=INK, va='center'); yy -= 0.265
        yy -= 0.07
box(0, 'How to use it', ['1. Find the style. Read its cotton price.', '2. Multiply by the factor of your fabric.', '3. Add 5% GST and transport yourself.',
                         'Example: men\'s tee, supima. 278 × 1.5 = 417. The catalogue says 420 to 450.'], 'white', LINE)
box(1, 'Style not in the chart?', ['Guess the cotton price: about 3.9 × (GSM − 120). Example: 200 GSM gives about ₹312.',
                                   'Then multiply by the fabric factor.', 'Only good to about ±12%, worst 29%. Do not use it to price a GSM change inside a listed style.'], 'white', LINE)
box(2, 'Fabrics with 1 or 2 data points', ['Supima mercerised: about × 1.7', 'Cotton-Poly 60:40: about × 1.1', 'Cotton-Lycra 95:5: about × 1.08',
                                          'These come from one or two catalogue prices, so they could not be tested. Treat as a rough guide.', 'No price anywhere: Modal, Viscose, Poly 80:20, banana, orange, recycled.'], '#fff8e6', '#e8c777')

ay = by - bh - 0.3
ax.add_patch(Rectangle((xs[0], ay - 0.62), xs[-1] - xs[0], 0.62, color=INK, lw=0))
ax.text(xs[0] + 0.2, ay - 0.31, 'Tested by hiding 30 real prices and predicting them: average miss 4%, 7 in 10 within ±5%, 9 in 10 within ±10%, worst 12%. An estimate, not a quote.',
        fontsize=11.2, color='white', va='center', fontweight='bold')
ax.text(xs[0], ay - 0.9, 'Source: Varthagam Price Catalogue 2026. Factors fitted on the catalogue itself, so a new price list can change them. Quote: enquiry@varthagaminternational.in, WhatsApp +91 8248169108.',
        fontsize=9.4, color=MUTE, va='center')
fig.savefig(OUT, dpi=130, facecolor='white')
print('saved', OUT)
