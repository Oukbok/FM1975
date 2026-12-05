# Länderkarten der Vorschau „Nächstes Spiel“: ChatGPT-Bilder einbauen. Bringt jedes Bild auf die Größe seiner
# Vorlage (data/prematchMapCalibration.ts), richtet es per Skalierung + Verschiebung an der Vorlage aus
# (Land-/Meer-Maske und grünes Hauptland gegen die Vorlage), damit die Pins genau sitzen, und schreibt
# images/prematch/maps/<code>.webp. Meldet je Karte die Deckung (IoU); schlechte Karten werden nicht übernommen.
# Aufruf: python3 scripts/country-map-import.py <ordner mit <code>.png> <ordner mit <code>-template.png> [min-iou]
#   danach: node scripts/photo-index.mjs
import sys, os, glob, re
import numpy as np
from PIL import Image, ImageFilter

SRC, TPL = sys.argv[1], sys.argv[2]
MIN_IOU = float(sys.argv[3]) if len(sys.argv) > 3 else 0.80
ONLY = set(sys.argv[4].split(',')) if len(sys.argv) > 4 else None  # nur diese Codes (Komma-Liste)
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'images', 'prematch', 'maps')
os.makedirs(OUT, exist_ok=True)
CAL = {m.group(1): (int(m.group(2)), int(m.group(3))) for m in re.finditer(
    r'"?([a-z]{3})"?:\s*\{\s*"?width"?:\s*(\d+),\s*"?height"?:\s*(\d+)',
    open(os.path.join(ROOT, 'src', 'data', 'prematchMapCalibration.ts'), encoding='utf-8').read())}
D = 4

def masks_tpl(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(int)
    sea = (abs(a[..., 0] - 0xc9) + abs(a[..., 1] - 0xd3) + abs(a[..., 2] - 0xd8)) < 30
    main = (abs(a[..., 0] - 0xa9) + abs(a[..., 1] - 0xbf) + abs(a[..., 2] - 0x8a)) < 40
    return ~sea, main

def masks_img(im):
    a = np.asarray(im).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    sea = (b > r + 8) & (b >= g - 4)
    mx, mn = a.max(-1), a.min(-1)
    main = (g >= r - 6) & (g > b + 12) & (mx - mn > 22) & ~sea  # Hauptland grün, Nachbarn blass
    return ~sea, main

def iou(t, g): return (t & g).sum() / max(1, (t | g).sum())

def blur(m, r):
    return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float) / 255

def fft_align(tl, gl, W, H):
    """Kleine Inseln: Skalierungsraster + Verschiebung per Kreuzkorrelation der weichgezeichneten Landmasken."""
    E = 2; w, h = W // E, H // E
    t = blur(np.asarray(Image.fromarray((tl * 255).astype(np.uint8)).resize((w, h))) > 127, 3)
    T = np.conj(np.fft.rfft2(t - t.mean()))
    G = Image.fromarray((gl * 255).astype(np.uint8)).resize((w, h))
    best, bv = (1.0, 1.0, 0.0, 0.0), -1e18
    for sx in np.arange(0.92, 1.081, 0.01):
        for sy in np.arange(0.92, 1.081, 0.01):
            g = blur(np.asarray(G.transform((w, h), Image.AFFINE, (sx, 0, 0, 0, sy, 0), resample=Image.BILINEAR)) > 127, 3)
            c = np.fft.irfft2(np.fft.rfft2(g - g.mean()) * T, s=(h, w))
            y, x = np.unravel_index(np.argmax(c), c.shape)
            if c[y, x] > bv:
                ox = x if x < w // 2 else x - w; oy = y if y < h // 2 else y - h
                bv, best = c[y, x], (float(sx), float(sy), float(ox * E * sx), float(oy * E * sy))
    return best

def label(m):
    """Zusammenhängende Flächen (4er-Nachbarschaft) -> Liste von Masken."""
    h, w = m.shape; lab = np.zeros((h, w), int); n = 0; out = []
    for y0, x0 in zip(*np.nonzero(m)):
        if lab[y0, x0]: continue
        n += 1; st = [(y0, x0)]; lab[y0, x0] = n
        while st:
            y, x = st.pop()
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= yy < h and 0 <= xx < w and m[yy, xx] and not lab[yy, xx]:
                    lab[yy, xx] = n; st.append((yy, xx))
        out.append(lab == n)
    return out

def fix_islands(im, TL):
    """Inselstaaten, bei denen ChatGPT einzelne Inseln gegeneinander verschoben hat: jede Inselgruppe einzeln
    (Verschiebung + Skalierung) auf die Vorlage setzen, das Meer darunter aus der Umgebung auffüllen."""
    W, H = im.size; E = 2
    gl = masks_img(im)[0]
    grp = np.asarray(Image.fromarray((gl * 255).astype(np.uint8)).resize((W // E, H // E)).filter(ImageFilter.MaxFilter(13))) > 127
    a = np.asarray(im).astype(float)
    hole = np.asarray(Image.fromarray((gl * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 127
    keep = (~hole).astype(float)
    sea = a.copy()
    for r in (8, 24, 64):
        num = np.stack([np.asarray(Image.fromarray((a[..., k] * keep).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float) for k in range(3)], -1)
        den = np.asarray(Image.fromarray((keep * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float)[..., None] / 255
        fillv = num / np.maximum(den, 1e-3)
        sea = np.where((hole & (den[..., 0] > 0.05))[..., None] & (keep[..., None] == 0), fillv, sea)
        keep = np.maximum(keep, (den[..., 0] > 0.05) & hole)
        a = sea
    out = Image.fromarray(np.clip(sea, 0, 255).astype(np.uint8))
    tlb = blur(TL, 2)
    for comp in label(grp):
        cm = np.asarray(Image.fromarray((comp * 255).astype(np.uint8)).resize((W, H))) > 127
        cm &= gl
        if cm.sum() < 20: continue
        ys, xs = np.nonzero(cm); cy, cx = ys.mean(), xs.mean()
        x0, x1, y0, y1 = max(0, xs.min() - 16), min(W, xs.max() + 17), max(0, ys.min() - 16), min(H, ys.max() + 17)
        patch = im.crop((x0, y0, x1, y1)); pm = Image.fromarray((cm[y0:y1, x0:x1] * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2))
        cmb = blur(cm, 2)
        best, bv = (1.0, 0, 0), -1
        # Verschiebung per Kreuzkorrelation je Skalierung
        T = np.conj(np.fft.rfft2(tlb))
        for sc in np.arange(0.8, 1.21, 0.02):
            m = np.zeros((H, W))
            pw, ph = max(1, int(round((x1 - x0) * sc))), max(1, int(round((y1 - y0) * sc)))
            sm = np.asarray(Image.fromarray((cmb[y0:y1, x0:x1] * 255).astype(np.uint8)).resize((pw, ph))).astype(float) / 255
            nx0, ny0 = int(round(cx - (cx - x0) * sc)), int(round(cy - (cy - y0) * sc))
            if nx0 < 0 or ny0 < 0 or nx0 + pw > W or ny0 + ph > H: continue
            m[ny0:ny0 + ph, nx0:nx0 + pw] = sm
            c = np.fft.irfft2(np.fft.rfft2(m) * T, s=(H, W)) / np.sqrt((m * m).sum() + 1e-6)
            c2 = np.roll(np.roll(c, 80, 0), 80, 1)[:161, :161]  # Verschiebungen -80..80
            y, x = np.unravel_index(np.argmax(c2), c2.shape)
            if c2[y, x] > bv: bv, best = c2[y, x], (sc, x - 80, y - 80)
        sc, dx, dy = best
        pw, ph = max(1, int(round((x1 - x0) * sc))), max(1, int(round((y1 - y0) * sc)))
        nx0, ny0 = int(round(cx - (cx - x0) * sc)) - dx, int(round(cy - (cy - y0) * sc)) - dy
        out.paste(patch.resize((pw, ph), Image.LANCZOS), (nx0, ny0), pm.resize((pw, ph)))
    return out

def apply(im, p):
    sx, sy, dx, dy = p
    W, H = im.size
    out = im.transform((W, H), Image.AFFINE, (sx, 0, dx, 0, sy, dy), resample=Image.BICUBIC)
    cover = Image.new('L', (W, H), 255).transform((W, H), Image.AFFINE, (sx, 0, dx, 0, sy, dy), fillcolor=0)
    return Image.composite(out, im, cover)  # Ränder ohne Bild: unverschobenes Bild statt Farbbalken

def warp(m, p, size):
    sx, sy, dx, dy = p
    return np.asarray(m.transform(size, Image.AFFINE, (sx, 0, dx / D, 0, sy, dy / D), resample=Image.BILINEAR)) > 127

report = []
for f in sorted(glob.glob(os.path.join(SRC, '*.png'))):
    code = os.path.basename(f)[:-4]
    tp = os.path.join(TPL, f'{code}-template.png')
    if ONLY and code not in ONLY: continue
    if code not in CAL or not os.path.exists(tp):
        report.append((code, 'keine Vorlage', 0)); continue
    W, H = CAL[code]
    im = Image.open(f).convert('RGB').resize((W, H), Image.LANCZOS)
    tl, tm = masks_tpl(tp)
    tl, tm = tl[::D, ::D], tm[::D, ::D]
    gl, gm = masks_img(im)
    sm = (W // D, H // D)
    L = Image.fromarray((gl * 255).astype(np.uint8)).resize(sm)
    M = Image.fromarray((gm * 255).astype(np.uint8)).resize(sm)
    def score(p):
        return iou(tl, warp(L, p, sm)) + iou(tm, warp(M, p, sm))
    best = (1.0, 1.0, 0.0, 0.0); bs = score(best); base = bs
    tiny = tl.mean() < 0.05  # Inselstaaten: zu wenig Land für die Feinsuche -> Kreuzkorrelation (fft_align)
    for step_s, step_d in (() if tiny else ((0.02, 16), (0.01, 8), (0.005, 4), (0.0025, 2), (0.0025, 1))):
        improved = True
        while improved:
            improved = False
            for k, st in ((0, step_s), (1, step_s), (2, step_d), (3, step_d)):
                for sgn in (-1, 1):
                    p = list(best); p[k] += sgn * st
                    if not (0.9 <= p[0] <= 1.1 and 0.9 <= p[1] <= 1.1 and abs(p[2]) <= 80 and abs(p[3]) <= 80): continue
                    s = score(tuple(p))
                    if s > bs + 1e-4: best, bs, improved = tuple(p), s, True
    TL, TM = masks_tpl(tp)
    out = apply(im, best); land_iou = iou(TL, masks_img(out)[0])
    if tiny or land_iou < 0.9:
        p2 = fft_align(TL, gl, W, H); o2 = apply(im, p2); l2 = iou(TL, masks_img(o2)[0])
        if l2 > land_iou: best, out, land_iou = p2, o2, l2
    if (tiny or tl.mean() < 0.15) and land_iou < 0.9:
        o3 = fix_islands(out, TL); l3 = iou(TL, masks_img(o3)[0])
        if l3 > land_iou + 0.02: out, land_iou = o3, l3; tiny = 'einzeln'
    sx, sy, dx, dy = best
    main_iou = iou(TM, masks_img(out)[1])
    ok = land_iou >= MIN_IOU or (tiny and land_iou >= 0.5)
    if ok: out.save(os.path.join(OUT, f'{code}.webp'), quality=82, method=6)
    report.append((code, f'Land {land_iou:.3f} Hauptland {main_iou:.3f} (Summe vorher {base:.3f}) '
                         f's={sx:.3f}/{sy:.3f} d={dx:+.0f}/{dy:+.0f}' + (' (Inseln einzeln ausgerichtet)' if tiny == 'einzeln' else ' (Inselstaat)' if tiny else '') + ('' if ok else ' -> NICHT übernommen'), land_iou))
for code, msg, _ in report: print(f'{code}: {msg}')
