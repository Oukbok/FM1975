// =============================================================================
// Bausteine der vereinfachten Flaggen (data/countryFlags.ts, data/countryFlagsWorld.ts):
// gedämpfte Grundfarben und Zeichen im 30×20-Raster.
// =============================================================================
import type { FlagMark } from './countryFlags';

export const R = '#c8323c', W = '#eef0f2', B = '#2c4f9e', G = '#2f8a4e', Y = '#e6bf3a', K = '#1d1f24';
export const NAVY = '#24407e', SKY = '#7fb4e0', ORANGE = '#e08a3c';

// ---- Bausteine -------------------------------------------------------------
export const star = (x: number, y: number, r: number, fill: string, more: Partial<Extract<FlagMark, { t: 'star' }>> = {}): FlagMark => ({ t: 'star', x, y, r, fill, ...more });
export const circle = (x: number, y: number, r: number, fill: string): FlagMark => ({ t: 'circle', x, y, r, fill });
export const rect = (x: number, y: number, w: number, h: number, fill: string): FlagMark => ({ t: 'rect', x, y, w, h, fill });
export const path = (d: string, fill: string): FlagMark => ({ t: 'path', d, fill });
export const line = (d: string, stroke: string, sw: number): FlagMark => ({ t: 'path', d, stroke, sw });

/** Halbmond (Öffnung nach rechts) als Schnitt zweier Kreise: außen (cx1, r1), innen (cx2, r2). */
export function crescent(cx1: number, cy: number, r1: number, cx2: number, r2: number, fill: string): FlagMark {
  const x = (r1 * r1 - r2 * r2 + cx2 * cx2 - cx1 * cx1) / (2 * (cx2 - cx1));
  const dy = Math.sqrt(Math.max(0, r1 * r1 - (x - cx1) ** 2));
  const f = (v: number) => v.toFixed(2);
  const big1 = x > cx1 ? 1 : 0, big2 = x > cx2 ? 1 : 0;
  return path(`M${f(x)} ${f(cy - dy)}A${r1} ${r1} 0 ${big1} 0 ${f(x)} ${f(cy + dy)}A${r2} ${r2} 0 ${big2} 1 ${f(x)} ${f(cy - dy)}Z`, fill);
}

/** Union Jack (vereinfacht) im Feld x0..x0+w, y0..y0+h (Australien, Neuseeland). */
export function unionJack(x0: number, y0: number, w: number, h: number): FlagMark[] {
  const x1 = x0 + w, y1 = y0 + h, cx = x0 + w / 2, cy = y0 + h / 2, s = h / 10;
  const diag = `M${x0} ${y0}L${x1} ${y1}M${x1} ${y0}L${x0} ${y1}`;
  return [
    rect(x0, y0, w, h, NAVY),
    line(diag, W, s * 2), line(diag, R, s * 0.7),
    rect(cx - s * 1.7, y0, s * 3.4, h, W), rect(x0, cy - s * 1.7, w, s * 3.4, W),
    rect(cx - s, y0, s * 2, h, R), rect(x0, cy - s, w, s * 2, R),
  ];
}

/** Doppelköpfiger Adler (Albanien, Montenegro), stark vereinfacht, um (15|10). */
export const EAGLE = 'M15 6.4L13.8 5L12.5 5.5L13.4 6.6L11 6.1L8.4 7.7L10.5 8.2L8.7 9.6L11 9.7L9.6 11.2L12 10.9L13 12.3L12.6 14.8L14.2 13.8L15 15.4L15.8 13.8L17.4 14.8L17 12.3L18 10.9L20.4 11.2L19 9.7L21.3 9.6L19.5 8.2L21.6 7.7L19 6.1L16.6 6.6L17.5 5.5L16.2 5Z';

/** Kleines Wappenschild (oben gerade, unten rund) mit linker oberer Ecke (x|y), Breite w, Höhe h. */
export const shield = (x: number, y: number, w: number, h: number) =>
  `M${x} ${y}H${x + w}V${y + h * 0.6}Q${x + w} ${y + h} ${x + w / 2} ${y + h}Q${x} ${y + h} ${x} ${y + h * 0.6}Z`;
