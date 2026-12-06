// =============================================================================
// Weltkarte (Equal Earth) als SVG-Ebenen im Rahmen von data/worldMapFrame.ts – genutzt von der
// Jugendcamp-Karte (verschieb-/zoombar) und der Anreise-Karte bei Auslandsspielen (Ausschnitt).
// Reihenfolge: Übersichtsbild → Kacheln (nur im sichtbaren Bereich, bei genug Zoom) → sonst Umrisse.
// Koordinaten = Rahmenpixel; der Aufrufer setzt Transform bzw. viewBox.
// =============================================================================
import { useEffect, useId, useState } from 'react';
import { worldFallbackPaths, worldOverview, worldTiles } from '../data/equalEarth';
import { WORLD_FRAME as WF } from '../data/worldMapFrame';

let seaColor: string | null = null;
let seaLoad: Promise<string | null> | null = null;
/** Meeresfarbe des Übersichtsbilds (Mittel des linken und rechten Rands), damit Flächen außerhalb des Bilds nahtlos anschließen. */
export function useWorldSea(): string | null {
  const [c, setC] = useState(seaColor);
  useEffect(() => {
    const src = worldOverview();
    if (seaColor || !src) return;
    seaLoad ??= new Promise((res) => {
      const im = new Image();
      im.onload = () => {
        try {
          const cv = document.createElement('canvas'); cv.width = 2; cv.height = 32;
          const cx = cv.getContext('2d');
          if (!cx) return res(null);
          cx.drawImage(im, 0, 0, 8, im.height, 0, 0, 1, 32);                   // linker Bildrand
          cx.drawImage(im, im.width - 8, 0, 8, im.height, 1, 0, 1, 32);      // rechter Bildrand
          const d = cx.getImageData(0, 0, 2, 32).data;
          let r = 0, g = 0, b = 0;
          for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
          const n = d.length / 4;
          res(`rgb(${Math.round(r / n)} ${Math.round(g / n)} ${Math.round(b / n)})`);
        } catch { res(null); }
      };
      im.onerror = () => res(null);
      im.src = src;
    });
    let live = true;
    void seaLoad.then((v) => { seaColor = v; if (live) setC(v); });
    return () => { live = false; };
  }, []);
  return c;
}

const decoded = new Set<string>();
/** true, sobald alle Bilder geladen und dekodiert sind (fehlerhafte zählen als fertig); bereits geladene sofort. */
function useDecoded(srcs: string[]): boolean {
  const key = srcs.join('|');
  const done = () => srcs.every((s) => decoded.has(s));
  const [, bump] = useState(0);
  useEffect(() => {
    if (done()) return;
    let live = true;
    void Promise.all(srcs.map((s) => {
      const im = new Image();
      im.src = s;
      return im.decode().catch(() => undefined).then(() => { decoded.add(s); });
    })).then(() => { if (live) bump((n) => n + 1); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return done();
}

/** view = sichtbarer Bereich im Rahmen [x, y, b, h]; detail = Kacheln laden (Bildschirmpixel je Rahmenpixel über der Übersicht).
 *  whole = erst zeichnen, wenn Übersicht und alle sichtbaren Kacheln fertig sind (Anreise-Karte, Wunsch Pascal 12/2026):
 *  Übersicht und Kacheln liegen um wenige Pixel versetzt, das Nachladen sah sonst wie ein Verrutschen der Karte aus. */
export function WorldMapLayers({ view, detail, cls = 'wm', whole = false }: { view: [number, number, number, number]; detail: boolean; cls?: string; whole?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const ov = worldOverview();
  const [vx, vy, vw, vh] = view;
  const tiles = detail ? worldTiles().filter((t) => t.core[0] < vx + vw && t.core[0] + t.core[2] > vx && t.core[1] < vy + vh && t.core[1] + t.core[3] > vy) : [];
  const ready = useDecoded(whole ? [...(ov ? [ov] : []), ...tiles.map((t) => t.src)] : []);
  if (whole && !ready) return null;
  if (!ov && !tiles.length) {
    const f = worldFallbackPaths();
    return (
      <g>
        <clipPath id={`${uid}-o`}><path d={f.outline} /></clipPath>
        <g clipPath={`url(#${uid}-o)`}>
          <path d={f.land} className={`${cls}-land`} vectorEffect="non-scaling-stroke" />
          <path d={f.borders} className={`${cls}-border`} vectorEffect="non-scaling-stroke" />
        </g>
      </g>
    );
  }
  return (
    <g>
      {ov && <image href={ov} x={0} y={-WF.ovOffsetY / WF.ovScale} width={WF.ovW / WF.ovScale} height={WF.ovH / WF.ovScale} preserveAspectRatio="none" />}
      {tiles.map((t) => (
        <g key={t.id}>
          <clipPath id={`${uid}-${t.id}`}><rect x={t.core[0]} y={t.core[1]} width={t.core[2]} height={t.core[3]} /></clipPath>
          <image href={t.src} x={t.x} y={t.y} width={WF.tileW} height={WF.tileH} clipPath={`url(#${uid}-${t.id})`} preserveAspectRatio="none" />
        </g>
      ))}
    </g>
  );
}
