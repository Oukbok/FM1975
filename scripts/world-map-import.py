# Weltkarte (Jugendcamps/Anreise): ChatGPT-Bilder einbauen. Richtet jede Kachel per Skalierung + Verschiebung
# an ihrer Vorlage aus (Landmaske gegen Vorlage) und gleicht die großflächigen Farben an die Übersicht an
# (weiche Differenz, damit an den Kachelnähten kein Farbsprung bleibt). Schreibt images/world-map/*.webp.
# Aufruf: python3 scripts/world-map-import.py <ordner mit world.png + tile-rXcY.png> <ordner mit den Vorlagen>
#   ruft am Ende scripts/world-map-seams.py (Nähte), danach: node scripts/photo-index.mjs
# Rahmenwerte wie src/data/worldMapFrame.ts (scripts/world-map-templates.mjs).
import sys, os, glob
import numpy as np
from PIL import Image, ImageFilter

SRC, TPL = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'images', 'world-map')
os.makedirs(OUT, exist_ok=True)
CW, CH, O, FW = 1344, 832, 96, 5376
F = 1536 / FW
OY = (1024 - 3 * CH * F) / 2
D = 4

def land_tpl(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(int)
    return (abs(a[..., 0] - 0xc9) + abs(a[..., 1] - 0xd3) + abs(a[..., 2] - 0xd8)) > 40

def land_img(im):
    a = np.asarray(im.convert('RGB')).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return ~((b > r + 8) & (b >= g - 4))  # Meer = bläulich

def iou(t, g): return (t & g).sum() / max(1, (t | g).sum())

ov = Image.open(os.path.join(SRC, 'world.png')).convert('RGB')
ov.save(os.path.join(OUT, 'world.webp'), quality=82, method=6)
for f in sorted(glob.glob(os.path.join(SRC, 'tile-r*c*.png'))):
    n = os.path.basename(f)[:-4]
    r, c = int(n[6]), int(n[8])
    t = land_tpl(os.path.join(TPL, f'{n}-template.png'))[::D, ::D]
    im = Image.open(f).convert('RGB')
    gm = Image.fromarray((land_img(im) * 255).astype(np.uint8)).resize((1536 // D, 1024 // D))
    def score(p):
        sx, sy, dx, dy = p
        w = gm.transform(gm.size, Image.AFFINE, (sx, 0, dx / D, 0, sy, dy / D), resample=Image.BILINEAR)
        return iou(t, np.asarray(w) > 127)
    best, bs = [1.0, 1.0, 0.0, 0.0], 0
    bs = score(best); before = bs
    for ds, dt in [(0.04, 24), (0.02, 12), (0.01, 6), (0.005, 3), (0.0025, 1.5)]:
        better = True
        while better:
            better = False
            for i, d in [(0, ds), (1, ds), (2, dt), (3, dt)]:
                for sg in (1, -1):
                    q = best[:]; q[i] += sg * d
                    s = score(q)
                    if s > bs + 1e-4: best, bs, better = q, s, True
    sx, sy, dx, dy = best
    w = im.transform(im.size, Image.AFFINE, (sx, 0, dx, 0, sy, dy), resample=Image.BICUBIC)
    x0, y0 = c * CW - O, r * CH - O
    ref = ov.transform((1536, 1024), Image.EXTENT, (x0 * F, y0 * F + OY, (x0 + 1536) * F, (y0 + 1024) * F + OY), resample=Image.BICUBIC)
    ta, ra = np.asarray(w).astype(float), np.asarray(ref).astype(float)
    hole = ta.sum(-1) < 15  # vom Verschieben freier Rand
    ta[hole] = ra[hole]
    w = Image.fromarray(ta.astype(np.uint8))
    bt = np.asarray(w.filter(ImageFilter.GaussianBlur(48))).astype(float)
    br = np.asarray(ref.filter(ImageFilter.GaussianBlur(48))).astype(float)
    Image.fromarray(np.clip(ta + (br - bt), 0, 255).astype(np.uint8)).save(os.path.join(OUT, f'{n}.webp'), quality=82, method=6)
    print(f'{n}: Deckung {before:.3f} -> {bs:.3f} (Skalierung {sx:.3f}/{sy:.3f}, Versatz {dx:.1f}/{dy:.1f})')

# Nähte zwischen den Kacheln überblenden (Morph in der Überlappung, Randvignette)
import subprocess
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'world-map-seams.py'), OUT], check=True)
