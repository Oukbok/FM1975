#!/usr/bin/env python3
"""Newscenter-Rahmen je Jahrzehnt (Zentrale) aus Pascals Bildern aufbereiten.

Quelle: 1536×1024-PNGs mit Bildschirmfläche Magenta #FF00FF bei x 108–1428, y 72–912
(Prompts im Projektordner newscenter-desk/). Wunsch Pascal (4.12.2026): Gerät als ganzes Bild in
Originalproportion, nichts gedehnt oder zusammengesetzt; der Inhalt sitzt dafür kleiner als in der
Akte in der Bildschirmfläche. Das Skript macht die Fläche durchsichtig, entfernt den Magenta-Saum,
schneidet auf das Gerät zu und gibt die CSS-Werte (Seitenverhältnis, Lage der Fläche in %) aus,
die in styles/31-dossier.css (Abschnitt „Newscenter im Geräterahmen“) stehen müssen.

Aufruf: python3 scripts/newscenter-frames.py <ordner-mit-pngs>   → images/dossier/frames/<jahr>.webp
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

L, T, R, B = 108, 72, 108, 112          # Lage der Bildschirmfläche im Quellbild
W, H = 1536, 1024
OUT = Path(__file__).resolve().parent.parent / 'images' / 'dossier' / 'frames'

# Je Jahrzehnt nur noch Löschbereiche (2020: Kamera/Taste weg, wirkt sonst wie ein Markengerät)
# radius: Bildschirmecken gerundet (Röhrengeräte, Wunsch Pascal), die Ecken füllt der Gehäuserand
FRAMES = {'1980': dict(radius=30), '1990': dict(radius=24), '2000': {}, '2010': {}, '2020': dict(erase=[(100, 0, 260, 33)])}


def load(path: Path) -> np.ndarray:
    a = np.array(Image.open(path).convert('RGBA'))
    r, g, b = (a[..., i].astype(int) for i in range(3))
    pink = (r - g > 40) & (b - g > 40)
    zone = np.zeros(pink.shape, bool)
    zone[T - 6:H - B + 6, L - 6:W - R + 6] = True
    a[pink & zone, 3] = 0                      # Bildschirmfläche durchsichtig
    # Rand der Fläche: 3 px mehr durchsichtig (die helle Bildschirmfläche im CSS reicht darunter)
    # und Magenta-Saum der Kanten entfärben, sonst bleibt eine rosa Linie / helle Punkte stehen
    a[T - 3:H - B + 3, L - 3:W - R + 3, 3] = 0
    ring = np.zeros(pink.shape, bool)
    ring[T - 10:H - B + 10, L - 10:W - R + 10] = True
    tint = ring & (r > g) & (b > g)          # auch dunkles Lila (z. B. 10/0/11) am Saum
    tint |= (a[..., 3] < 230) & (r - g > 8) & (b - g > 8)   # lila Kantenglättung am Außenrand
    a[tint, 0] = a[tint, 1]
    a[tint, 2] = a[tint, 1]
    return a


def round_corners(a: np.ndarray, r: int) -> None:
    """Ecken der (um 3 px erweiterten) Bildschirmfläche mit der Farbe des angrenzenden Gehäuserands füllen."""
    x0, y0, x1, y1 = L - 3, T - 3, W - R + 3, H - B + 3
    for cx, cy, sx, sy in ((x0 + r, y0 + r, -1, -1), (x1 - r, y0 + r, 1, -1), (x0 + r, y1 - r, -1, 1), (x1 - r, y1 - r, 1, 1)):
        for y in range(cy, cy + sy * r, sy):
            for x in range(cx, cx + sx * r, sx):
                dx, dy = x - cx + 0.5 * sx, y - cy + 0.5 * sy
                d = (dx * dx + dy * dy) ** 0.5
                if d <= r - 1:
                    continue
                cov = min(1.0, d - (r - 1))               # Kantenglättung
                ey = y0 - 3 if sy < 0 else y1 + 2           # Gehäuse über/unter der Fläche
                ex = x0 - 3 if sx < 0 else x1 + 2           # Gehäuse links/rechts der Fläche
                wy = abs(dy) / (abs(dx) + abs(dy) + 1e-6)
                col = a[ey, x, :3].astype(float) * wy + a[y, ex, :3].astype(float) * (1 - wy)
                a[y, x, :3] = col.astype(np.uint8)
                a[y, x, 3] = int(255 * cov)


def save(a: np.ndarray, name: str) -> None:
    # Durchsichtige Punkte ohne Farbe (sonst verschmiert verlustbehaftetes WebP das Magenta der
    # Fläche in den Rand → lila Pixel), verlustfrei speichern
    a = a.copy()
    a[a[..., 3] == 0, :3] = 0
    Image.fromarray(a, 'RGBA').save(OUT / name, lossless=True, method=6)


def main(src: Path) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob('*.webp'):
        old.unlink()
    css = []
    for year, f in FRAMES.items():
        a = load(src / f'{year}.png')
        for (x0, y0, x1, y1) in f.get('erase', []):
            a[y0:y1, x0:x1, 3] = 0
        if f.get('radius'):
            round_corners(a, f['radius'])
        # auf das Gerät zuschneiden (ohne durchsichtigen Rand), damit es bündig in der Box steht
        ys, xs = np.where(a[..., 3] > 10)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        # Bildschirmfläche muss ganz drin bleiben
        x0, y0 = min(x0, L), min(y0, T)
        x1, y1 = max(x1, W - R), max(y1, H - B)
        save(np.ascontiguousarray(a[y0:y1, x0:x1]), f'{year}.webp')
        bw, bh = x1 - x0, y1 - y0
        pct = lambda v: f'{v * 100:.3f}%'
        sl, st = (L - x0) / bw, (T - y0) / bh           # Bildschirm links/oben
        sw, sh = (W - R - L) / bw, (H - B - T) / bh     # Bildschirm Breite/Höhe
        css.append(f".dz-news-slot[data-frame='{year}'] {{ --nc-img: url('assets/dossier/frames/{year}.webp'); --nc-ar: {bw} / {bh};\n"
                   f"  --nc-l: {pct(sl)}; --nc-t: {pct(st)}; --nc-w: {pct(sw)}; --nc-h: {pct(sh)}; --nc-b: {pct(1 - st - sh)}; }}")
        print(year, bw, '×', bh)
    print('\n'.join(css))


if __name__ == '__main__':
    main(Path(sys.argv[1] if len(sys.argv) > 1 else '.'))
