# Weltkarte: Nähte zwischen den Kacheln unsichtbar machen (Wunsch Pascal 12/2026).
# Die KI-Kacheln stimmen in ihrer 96-px-Überlappung nie genau überein (Küsten um bis zu ~20 px versetzt,
# andere Farbe/Struktur). Das Skript setzt alle Kacheln zu einem großen Bild zusammen und überblendet jede
# Naht über die ganze Überlappung (192 px) als Morph: optischer Fluss zwischen beiden Kacheln, beide Seiten
# werden schrittweise aufeinander zu verzogen und weich überblendet – keine Doppelkonturen, kein Farbsprung.
# Erst Spalten-Nähte je Reihe, dann Reihen-Nähte zwischen den fertigen Streifen. Danach wird jede Kachel
# (Kern + Rand) wieder aus dem großen Bild ausgeschnitten; fehlende Meerkacheln füllt die Übersicht.
# Läuft am Ende von scripts/world-map-import.py; mehrfaches Ausführen ist harmlos (Fluss ≈ 0).
# Aufruf: python3 scripts/world-map-seams.py [ordner, Standard images/world-map]
# Braucht: pip install numpy pillow opencv-python-headless
import sys, os
import numpy as np
import cv2
from PIL import Image

D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'images', 'world-map')
CW, CH, O, FW, FH, COLS, ROWS = 1344, 832, 96, 5376, 2496, 4, 3   # wie src/data/worldMapFrame.ts
TW, TH = CW + 2 * O, CH + 2 * O
F = 1536 / FW
OY = (1024 - 3 * CH * F) / 2
B = 2 * O                                   # Breite der Überlappung = Überblendzone
MAXF = 64.0                                 # größter erlaubter Versatz (px)

def tile_path(r, c): return os.path.join(D, f'tile-r{r}c{c}.webp')

ov = Image.open(os.path.join(D, 'world.webp')).convert('RGB')
def from_overview(r, c):
    # Kachelbereich (inkl. Rand) aus der Übersicht – nur für reine Meerkacheln ohne Bild
    x0, y0 = c * CW - O, r * CH - O
    im = ov.transform((TW, TH), Image.EXTENT, (x0 * F, y0 * F + OY, (x0 + TW) * F, (y0 + TH) * F + OY), resample=Image.BICUBIC)
    return np.asarray(im).astype(np.float32)

def load(r, c):
    p = tile_path(r, c)
    if os.path.exists(p): return np.asarray(Image.open(p).convert('RGB')).astype(np.float32), True
    return from_overview(r, c), False

def gray(a):
    # Flussbild: Küsten (Landmaske, Meer = bläulich) zählen stärker als Relief/Grenzen, damit Küsten sicher passen
    u = np.clip(a, 0, 255).astype(np.uint8)
    g = cv2.GaussianBlur(cv2.cvtColor(u, cv2.COLOR_RGB2GRAY), (0, 0), 1.5).astype(np.float32)
    r, gg, b = a[..., 0], a[..., 1], a[..., 2]
    land = (~((b > r + 8) & (b >= gg - 4))).astype(np.float32) * 255
    land = cv2.GaussianBlur(land, (0, 0), 3)
    return np.clip(0.6 * land + 0.4 * g, 0, 255).astype(np.uint8)

def blockflow(ga, gb, step=12, ph=48, srch=48, sig=16):
    """Grober Versatz a → b (a(p) ≈ b(p+f)): Blockvergleich (NCC, ±srch px) auf einem Raster, nur sichere Treffer,
    dazwischen gewichtet weich aufgefüllt. Fängt auch große Küstenversätze (30 px+), die der Fluss allein verfehlt."""
    h, w = ga.shape
    fa, fb = ga.astype(np.float32), gb.astype(np.float32)
    acc = np.zeros((h, w, 2), np.float32); wt = np.zeros((h, w), np.float32)
    ys = list(range(ph, h - ph + 1, step)) or [h // 2]
    for y in ys:
        for x in range(ph, w - ph + 1, step):
            pa = fa[y - ph // 2:y + ph // 2, x - ph // 2:x + ph // 2]
            sd = pa.std()
            if sd < 6: continue
            y0, y1 = max(0, y - ph // 2 - srch), min(h, y + ph // 2 + srch)
            x0, x1 = max(0, x - ph // 2 - srch), min(w, x + ph // 2 + srch)
            reg = fb[y0:y1, x0:x1]
            if reg.shape[0] < pa.shape[0] or reg.shape[1] < pa.shape[1]: continue
            r = cv2.matchTemplate(reg, pa, cv2.TM_CCOEFF_NORMED)
            _, mx, _, loc = cv2.minMaxLoc(r)
            if mx < 0.5: continue
            dx = loc[0] + x0 - (x - ph // 2); dy = loc[1] + y0 - (y - ph // 2)
            c = (mx - 0.5) * 2 * min(1, sd / 30)
            acc[y, x] = (dx * c, dy * c); wt[y, x] = c
    k = (0, 0)
    A0 = cv2.GaussianBlur(acc[..., 0], k, sig); A1 = cv2.GaussianBlur(acc[..., 1], k, sig); W = cv2.GaussianBlur(wt, k, sig)
    W2 = W + 1e-4
    return np.stack([A0 / W2, A1 / W2], -1) * np.minimum(1, W / (W.max() * 0.02 + 1e-6))[..., None]

def morph(A, B_, a0, b0):
    """Überblendzone zweier Bilder, Naht senkrecht (α läuft über die Spalten).
    A: linkes Bild, Zone ab Spalte a0; B_: rechtes Bild, Zone ab Spalte b0; beide gleich hoch."""
    h = A.shape[0]
    za, zb = A[:, a0:a0 + B], B_[:, b0:b0 + B]
    ga, gb = gray(za), gray(zb)
    f = blockflow(ga, gb)
    yy, xx = np.mgrid[0:h, 0:B].astype(np.float32)
    wb = cv2.remap(gb, xx + f[..., 0], yy + f[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    df = cv2.calcOpticalFlowFarneback(ga, wb, None, 0.5, 4, 31, 8, 7, 1.5, 0)        # Feinabgleich
    f = f + np.stack([cv2.GaussianBlur(df[..., i], (0, 0), 6) for i in range(2)], -1)
    for _ in range(2):                                                                   # nachschärfen
        wb = cv2.remap(gb, xx + f[..., 0], yy + f[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        df = cv2.calcOpticalFlowFarneback(ga, wb, None, 0.5, 4, 31, 8, 7, 1.5, 0)
        f = f + np.stack([cv2.GaussianBlur(df[..., i], (0, 0), 6) for i in range(2)], -1)
    m = np.hypot(f[..., 0], f[..., 1])
    f *= np.minimum(1, MAXF / np.maximum(m, 1e-6))[..., None]
    t = (np.arange(B) + 0.5) / B
    al = (t * t * (3 - 2 * t))[None, :].astype(np.float32)        # weicher Verlauf 0 → 1
    wa = cv2.remap(A, xx + a0 - al * f[..., 0], yy - al * f[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    wb = cv2.remap(B_, xx + b0 + (1 - al) * f[..., 0], yy + (1 - al) * f[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    # Zwei Frequenzbänder: Farbe/Helligkeit über die ganze Zone, feine Linien (Küste, Grenzen, Relief) nur in der
    # Mitte (~48 px) – so gibt es keinen Farbsprung und kaum Doppelkonturen, wo die Kacheln verschieden gemalt sind
    a3 = al[..., None]
    tn = np.clip((t - 0.5) * (B / 48) + 0.5, 0, 1)
    an = (tn * tn * (3 - 2 * tn))[None, :, None].astype(np.float32)
    la, lb = cv2.GaussianBlur(wa, (0, 0), 6), cv2.GaussianBlur(wb, (0, 0), 6)
    out = la * (1 - a3) + lb * a3 + (wa - la) * (1 - an) + (wb - lb) * an
    return out, float(np.percentile(m, 95))

# 1) Reihen: Kacheln nebeneinander, Spalten-Nähte überblenden
W, H = FW + 2 * O, FH + 2 * O
strips, have = [], {}
for r in range(ROWS):
    s = np.zeros((TH, W, 3), np.float32)
    prev, ok = load(r, 0); have[(r, 0)] = ok
    s[:, 0:TW] = prev
    for c in range(1, COLS):
        cur, ok = load(r, c); have[(r, c)] = ok
        x = c * CW                                  # Beginn der Überlappung im Streifen
        band, p95 = morph(prev, cur, CW, 0)
        s[:, x:x + B] = band
        s[:, x + B:x + TW] = cur[:, B:]
        print(f'Naht r{r} c{c - 1}|{c}: Versatz p95 {p95:.1f} px')
        prev = cur
    strips.append(s)

# 2) Streifen übereinander, Reihen-Nähte überblenden (transponiert dieselbe Funktion)
big = np.zeros((H, W, 3), np.float32)
big[0:TH] = strips[0]
for r in range(1, ROWS):
    y = r * CH
    A = np.ascontiguousarray(strips[r - 1].transpose(1, 0, 2))
    Bt = np.ascontiguousarray(strips[r].transpose(1, 0, 2))
    band, p95 = morph(A, Bt, CH, 0)
    big[y:y + B] = band.transpose(1, 0, 2)
    big[y + B:y + TH] = strips[r][B:]
    print(f'Naht r{r - 1}|{r}: Versatz p95 {p95:.1f} px')

# 3) Äußerer linker/rechter Rand: die KI-Kacheln dunkeln dort ~100 px ab (Vignette) – großflächige Farbe zum Rand
#    hin an die Übersicht angleichen (nur weiche Differenz, Relief/Inseln bleiben)
ref = np.asarray(ov.transform((W, H), Image.EXTENT, (-O * F, -O * F + OY, (FW + O) * F, (FH + O) * F + OY), resample=Image.BICUBIC)).astype(np.float32)
EDGE = 240
for xs in (slice(0, EDGE + O), slice(W - EDGE - O, W)):
    t, rf = big[:, xs], ref[:, xs]
    d = cv2.GaussianBlur(rf, (0, 0), 2, sigmaY=40) - cv2.GaussianBlur(t, (0, 0), 2, sigmaY=40)   # Vignette ist steil, aber längs gleichmäßig
    dist = np.arange(t.shape[1], dtype=np.float32) - O if xs.start == 0 else (t.shape[1] - 1 - O) - np.arange(t.shape[1], dtype=np.float32)
    w = np.clip(1 - dist / EDGE, 0, 1); w = (w * w * (3 - 2 * w))[None, :, None]
    big[:, xs] = t + d * w
# ganz außen (die ersten Pixel) ist noch eine harte dunkle Kante gemalt: dort die Übersicht einsetzen, kurz überblenden
for i in range(O + 8):
    k = min(1.0, max(0.0, (O + 8 - i) / 4))
    big[:, i] = big[:, i] * (1 - k) + ref[:, i] * k
    big[:, W - 1 - i] = big[:, W - 1 - i] * (1 - k) + ref[:, W - 1 - i] * k
print('Rand angeglichen')

# 4) Kacheln wieder ausschneiden (nur die mit Bild)
out = np.clip(big + 0.5, 0, 255).astype(np.uint8)
for (r, c), ok in have.items():
    if not ok: continue
    Image.fromarray(out[r * CH:r * CH + TH, c * CW:c * CW + TW]).save(tile_path(r, c), quality=86, method=6)
print('fertig:', sum(have.values()), 'Kacheln')
