// Wappen-Bilder einheitlich zentrieren (Wunsch Pascal): viele Bilder haben ungleichmäßige transparente
// Ränder, dadurch wirken schmale Wappen (z. B. Stuttgart Rot) in Tabellen verschoben. Einmal pro Bild
// wird der sichtbare Bereich ermittelt und mittig in ein quadratisches Bild gesetzt (Cache nach src).
import { useEffect, useState } from 'react';

// Ausgabe in der vollen Auflösung des sichtbaren Bereichs (höchstens 512 px = 230-px-Wappen auf 4K). Früher fest 128 px:
// große Wappen (Vorschau „Nächstes Spiel“ 230 px, auf 4K doppelt so viele Pixel) wurden unscharf hochgezogen.
const OUT_MAX = 512;
const cache = new Map<string, string>();
const pending = new Map<string, Promise<string>>();

function trim(src: string): Promise<string> {
  const hit = pending.get(src);
  if (hit) return hit;
  const p = new Promise<string>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      try {
        const w = img.naturalWidth, h = img.naturalHeight;
        if (!w || !h) return resolve(src);
        const sc = Math.min(1, 256 / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
        const c = document.createElement('canvas'); c.width = cw; c.height = ch;
        const x = c.getContext('2d', { willReadFrequently: true });
        if (!x) return resolve(src);
        x.drawImage(img, 0, 0, cw, ch);
        const d = x.getImageData(0, 0, cw, ch).data;
        let l = cw, t = ch, r = -1, b = -1;
        for (let yy = 0; yy < ch; yy++) for (let xx = 0; xx < cw; xx++) {
          if (d[(yy * cw + xx) * 4 + 3] > 12) { if (xx < l) l = xx; if (xx > r) r = xx; if (yy < t) t = yy; if (yy > b) b = yy; }
        }
        if (r < 0) return resolve(src);
        const bw = r - l + 1, bh = b - t + 1;
        // Schon (fast) mittig und randlos: Original behalten.
        if (Math.abs(l - (cw - 1 - r)) <= 1 && Math.abs(t - (ch - 1 - b)) <= 1 && bw >= cw - 4 && bh >= ch - 4 && cw === ch) return resolve(src);
        // Rahmen aus der verkleinerten Analyse zurück auf Originalpixel und aus dem Original zuschneiden,
        // in dessen voller Auflösung (höchstens OUT_MAX).
        const sl = l / sc, st = t / sc, sw = bw / sc, sh = bh / sc;
        const out = Math.max(1, Math.min(OUT_MAX, Math.round(Math.max(sw, sh))));
        const o = document.createElement('canvas'); o.width = out; o.height = out;
        const ox = o.getContext('2d');
        if (!ox) return resolve(src);
        const f = out / Math.max(sw, sh);
        const dw = sw * f, dh = sh * f;
        ox.imageSmoothingQuality = 'high';
        ox.drawImage(img, sl, st, sw, sh, (out - dw) / 2, (out - dh) / 2, dw, dh);
        resolve(o.toDataURL('image/png'));
      } catch { resolve(src); }   // z. B. fremde Herkunft ohne CORS
    };
    img.onerror = () => resolve(src);
    img.src = src;
  }).then((out) => { cache.set(src, out); return out; });
  pending.set(src, p);
  return p;
}

/** Zentrierte Fassung eines Wappenbilds (bis sie fertig ist: das Original). */
export function useCenteredCrest(src: string | undefined): string | undefined {
  const [out, setOut] = useState(() => (src ? cache.get(src) ?? src : undefined));
  useEffect(() => {
    if (!src) { setOut(undefined); return; }
    const c = cache.get(src);
    if (c) { setOut(c); return; }
    setOut(src);
    let live = true;
    trim(src).then((v) => { if (live) setOut(v); });
    return () => { live = false; };
  }, [src]);
  return out;
}

/**
 * Zentrierte Fassung vorab erzeugen (Spielstand laden, ui/imagePreload.ts): Die Seite zeigt das Wappen dann
 * sofort in der fertigen Fassung statt erst des Originals und danach eines Sprungs auf die zentrierte.
 */
export function warmCrest(src: string | undefined): Promise<void> {
  if (!src || cache.has(src) || typeof Image === 'undefined') return Promise.resolve();
  return trim(src).then(() => undefined);
}
