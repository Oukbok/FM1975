// =============================================================================
// Taktik-Seite, Einzeichnungen: Geometrie-Helfer (ohne React).
// Alle Zeichnungen rechnen in Pixeln des Spielfelds (`Size`), Lagen kommen in
// Prozent wie die Formations-Slots (x 0 = links, y 0 = gegnerisches Tor).
// `place` sucht für Beschriftungen und Punkte die erste freie Stelle, damit
// Karten, Legenden und andere Beschriftungen nichts verdecken.
// =============================================================================
export interface Size { w: number; h: number }
export interface Pt { x: number; y: number }
export interface Box { x: number; y: number; w: number; h: number }

/** Prozent → Pixel. */
export const at = (s: Size, x: number, y: number): Pt => ({ x: (x * s.w) / 100, y: (y * s.h) / 100 });
export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const r1 = (v: number): number => Math.round(v * 10) / 10;
/** Kurzform für Pfad-Koordinaten. */
export const xy = (p: Pt): string => `${r1(p.x)} ${r1(p.y)}`;

/** Maßstab gegenüber der Vorlage (Feld 578 px breit): Strichstärken und Zeichen wachsen mit dem Feld. */
export const unit = (s: Size): number => clamp(s.w / 578, 1, 2);

export const grow = (b: Box, d: number): Box => ({ x: b.x - d, y: b.y - d, w: b.w + 2 * d, h: b.h + 2 * d });
export const hits = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const overlap = (a: Box, b: Box): number => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
export const inside = (s: Size, b: Box, pad = 2): boolean => b.x >= pad && b.y >= pad && b.x + b.w <= s.w - pad && b.y + b.h <= s.h - pad;

/**
 * Erste Stelle aus `cands`, die im Feld liegt und nichts aus `blocked` berührt;
 * sonst die mit der kleinsten Überdeckung. Liefert den Index.
 */
export function place(s: Size, cands: readonly Box[], blocked: readonly Box[]): number {
  return placeCost(s, cands, blocked).i;
}
/** Wie `place`, dazu die verbleibende Überdeckung (0 = frei). */
export function placeCost(s: Size, cands: readonly Box[], blocked: readonly Box[]): { i: number; cost: number } {
  let best = 0, bestCost = Infinity;
  for (let i = 0; i < cands.length; i++) {
    const c = cands[i];
    let cost = inside(s, c) ? 0 : 1e6;
    for (const b of blocked) cost += overlap(c, b);
    if (cost === 0) return { i, cost: 0 };
    if (cost < bestCost) { bestCost = cost; best = i; }
  }
  return { i: best, cost: bestCost };
}

/** Punkt, an dem die Strecke a → b das Rechteck um `a` verlässt (a liegt darin). */
export function exitPoint(a: Pt, b: Pt, box: Box): Pt {
  const dx = b.x - a.x, dy = b.y - a.y;
  let t = 1;
  if (dx > 0) t = Math.min(t, (box.x + box.w - a.x) / dx); else if (dx < 0) t = Math.min(t, (box.x - a.x) / dx);
  if (dy > 0) t = Math.min(t, (box.y + box.h - a.y) / dy); else if (dy < 0) t = Math.min(t, (box.y - a.y) / dy);
  t = clamp(t, 0, 1);
  return { x: a.x + dx * t, y: a.y + dy * t };
}

/** Punkt auf a → b im Abstand `d` vom Ende zurück. */
export function backOff(a: Pt, b: Pt, d: number): Pt {
  const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const t = clamp((L - d) / L, 0, 1);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** Quadratische Kurve a → b, seitlich um `bow` (Anteil der Länge, Vorzeichen = Seite) gebogen. */
export function bowed(a: Pt, b: Pt, bow: number): { d: string; ctrl: Pt } {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const ctrl = { x: mx - (b.y - a.y) * bow, y: my + (b.x - a.x) * bow };
  return { d: `M${xy(a)}Q${xy(ctrl)} ${xy(b)}`, ctrl };
}

/** Wellenlinie a → b (Dribbling). */
export function wavyPath(a: Pt, b: Pt, amp: number, step: number): string {
  const L = Math.hypot(b.x - a.x, b.y - a.y);
  if (L < 1) return '';
  const n = Math.max(3, Math.round(L / step));
  const ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, nx = -uy, ny = ux;
  let d = `M${xy(a)}`;
  for (let i = 0; i < n; i++) {
    const m = ((i + 0.5) / n) * L, e = ((i + 1) / n) * L, s = i % 2 === 0 ? amp : -amp;
    d += `Q${r1(a.x + ux * m + nx * s)} ${r1(a.y + uy * m + ny * s)} ${r1(a.x + ux * e)} ${r1(a.y + uy * e)}`;
  }
  return d;
}

/** Geschätzte Breite einer Beschriftung in Großbuchstaben (Archivo fett, Laufweite 0,7 px). */
export const labelWidth = (text: string, font: number): number => text.length * (font * 0.66 + 0.7) + 4;
