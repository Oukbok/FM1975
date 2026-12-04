#!/usr/bin/env python3
"""Newscenter-Rahmen je Jahrzehnt (Zentrale) aus Pascals Bildern zerlegen.

Quelle: 1536×1024-PNGs mit Bildschirmfläche Magenta #FF00FF bei x 108–1428, y 72–912
(Prompts im Projektordner newscenter-desk/). Wunsch Pascal: der Inhalt ist in jeder Epoche so
groß wie in der Akte, deshalb wird das Gerät nicht als Ganzes skaliert, sondern als 9-Slice:

  <jahr>-edge.webp   Ecken + kurze, gleichförmige Randstücke (CSS border-image, Ränder in
                     Originalgröße, Mitte gedehnt bzw. bei Lüftungsschlitzen gekachelt)
  <jahr>-cap-N.webp  Teile mit Merkmalen (Knöpfe, Fuß, Kamera …) in Originalgröße, im CSS
                     links/rechts/mittig über den Rand gelegt, damit sie nie verzerren.

Aufruf: python3 scripts/newscenter-frames.py <ordner-mit-pngs>   → images/dossier/frames/
Die Lagen der Kappen stehen in CAPS; das CSS dazu in styles/31-dossier.css (Abschnitt
„Newscenter im Geräterahmen“) muss zu dieser Tabelle passen.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

L, T, R, B = 108, 72, 108, 112          # Rahmenbreiten (Bildpunkte = CSS-px bei 4K)
W, H = 1536, 1024
OUT = Path(__file__).resolve().parent.parent / 'images' / 'dossier' / 'frames'

# Je Jahrzehnt: x-Start des gleichförmigen Randstücks oben/unten, dessen Breite,
# und die Kappen (x0, x1, 'top'|'bottom', 'left'|'right'|'center').
FRAMES = {
    '1980': dict(top=600, bottom=720, chunk=64, caps=[(108, 690, 'bottom', 'left'), (880, 1428, 'bottom', 'right')]),
    # Lüftungsschlitze oben: Stück = zwei Schlitz-Abstände (35 px), im CSS gekachelt
    '1990': dict(top=300, bottom=200, chunk=35, caps=[(430, 1100, 'bottom', 'center')]),
    '2000': dict(top=300, bottom=300, chunk=64, caps=[(108, 270, 'bottom', 'left'), (1266, 1428, 'bottom', 'right'),
                                                     (630, 906, 'bottom', 'center'), (715, 820, 'top', 'center')]),
    '2010': dict(top=300, bottom=300, chunk=64, caps=[(515, 1015, 'bottom', 'center'), (1380, 1428, 'bottom', 'right')]),
    # 2020: ohne Kamera oben mittig und ohne Taste auf der Oberkante (wirkt sonst zu sehr wie ein
    # bekanntes Markengerät, Wunsch Pascal) – erase = Bereiche, die durchsichtig werden
    '2020': dict(top=300, bottom=300, chunk=64, caps=[], erase=[(100, 0, 260, 33)]),
}
SIDE_Y = 400  # y-Start des Randstücks links/rechts
CORNER = 140  # Ecken-Kappe: Randbreite + 140 px in beide Richtungen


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


def save(a: np.ndarray, name: str) -> None:
    # Durchsichtige Punkte ohne Farbe (sonst verschmiert verlustbehaftetes WebP das Magenta der
    # Fläche in den Rand → lila Pixel), verlustfrei speichern
    a = a.copy()
    a[a[..., 3] == 0, :3] = 0
    Image.fromarray(a, 'RGBA').save(OUT / name, lossless=True, method=6)


def main(src: Path) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for year, f in FRAMES.items():
        a = load(src / f'{year}.png')
        for (x0, y0, x1, y1) in f.get('erase', []):
            a[y0:y1, x0:x1, 3] = 0
        c, s = f['chunk'], 64
        e = np.zeros((T + s + B, L + c + R, 4), np.uint8)
        rows = [(0, T, 0, T), (T, T + s, SIDE_Y, SIDE_Y + s), (T + s, T + s + B, H - B, H)]
        for (d0, d1, s0, s1) in rows:
            e[d0:d1, :L] = a[s0:s1, :L]
            e[d0:d1, L + c:] = a[s0:s1, W - R:]
        e[:T, L:L + c] = a[:T, f['top']:f['top'] + c]
        e[T + s:, L:L + c] = a[H - B:, f['bottom']:f['bottom'] + c]
        save(e, f'{year}-edge.webp')
        # Ecken samt Rundung (reicht weiter als die Randbreite) als eigene Kappen, sonst Naht
        cw, ch = L + CORNER, CORNER
        for name, (y0, y1, x0, x1) in {'tl': (0, T + ch, 0, cw), 'tr': (0, T + ch, W - cw, W),
                                       'bl': (H - B - ch, H, 0, cw), 'br': (H - B - ch, H, W - cw, W)}.items():
            save(np.ascontiguousarray(a[y0:y1, x0:x1]), f'{year}-corner-{name}.webp')
        for i, (x0, x1, band, _anchor) in enumerate(f['caps'], 1):
            y0, y1 = (0, T) if band == 'top' else (H - B, H)
            save(np.ascontiguousarray(a[y0:y1, x0:x1]), f'{year}-cap-{i}.webp')
        print(year, 'edge', e.shape[1], '×', e.shape[0], 'caps', len(f['caps']))


if __name__ == '__main__':
    main(Path(sys.argv[1] if len(sys.argv) > 1 else '.'))
