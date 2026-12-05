// =============================================================================
// WELTKARTE in Equal Earth (flächentreu, Šavrič/Patterson/Jenny 2018) – Wunsch Pascal 12/2026:
// statt Mercator. Rahmen und Kacheln aus data/worldMapFrame.ts (scripts/world-map-templates.mjs),
// Bilder images/world-map/ (Übersicht world.webp, Kacheln tile-rZcS.webp, im Reliefstil der Länderkarten),
// Adressen mit ?v=Inhaltsstand (WORLD_MAP_VERSION aus scripts/photo-index.mjs), damit neue Kacheln sofort ankommen.
// Ohne Bilder zeichnet die Karte die Umrisse aus data/campWorldMap.ts, umgerechnet in denselben Rahmen.
// =============================================================================
import { WORLD_FRAME as WF, WORLD_TILES } from './worldMapFrame';
import { WORLD_BORDERS, WORLD_LAND } from './campWorldMap';
import { PHOTO_INDEX, WORLD_MAP_VERSION } from './photoIndex';

const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2;

/** Breite/Länge (Grad) → Pixel im Rahmen der Weltkarte. */
export function eeProject(lat: number, lon: number): { x: number; y: number } {
  const t = Math.asin(M * Math.sin((lat * Math.PI) / 180)), t2 = t * t, t6 = t2 * t2 * t2;
  const x = ((lon * Math.PI) / 180) * Math.cos(t) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)));
  const y = t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2));
  return { x: (x + WF.xMax) * WF.s, y: (WF.yN - y) * WF.s };
}

/** Gezeichnete Weltfläche im Rahmen (ohne Antarktis). */
export const WORLD_CONTENT = { x0: 0, x1: WF.width, y0: eeProject(WF.latN, 0).y, y1: eeProject(WF.latS, 0).y };

const has = (name: string) => (PHOTO_INDEX.worldMap ?? []).includes(name);
/** Übersichtsbild (ganze Welt) oder null, solange es fehlt. */
export function worldOverview(): string | null { return has('world') ? `assets/world-map/world.webp?v=${WORLD_MAP_VERSION}` : null; }
/** Vorhandene Kachelbilder mit Lage im Rahmen (Bild inkl. Rand, Kern = sichtbarer Teil). */
export function worldTiles(): { id: string; src: string; x: number; y: number; core: [number, number, number, number] }[] {
  return WORLD_TILES.filter((id) => has(`tile-${id}`)).map((id) => {
    const r = Number(id[1]), c = Number(id[3]);
    const cx = c * WF.coreW, cy = r * WF.coreH;
    return { id, src: `assets/world-map/tile-${id}.webp?v=${WORLD_MAP_VERSION}`, x: cx - WF.margin, y: cy - WF.margin, core: [cx, cy, WF.coreW, WF.coreH] };
  });
}

// ---- Ersatz ohne Bilder: Umrisse (x = Länge, y = −Breite, relative Pfade) umrechnen -------------
type Ring = [number, number][];
function rings(d: string): Ring[] {
  const out: Ring[] = [];
  let cur: Ring = [], x = 0, y = 0;
  const re = /([MmLlZz])([^MmLlZz]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) {
    const n = m[2].trim() ? m[2].trim().split(/[\s,]+/).map(Number) : [];
    if (m[1] === 'Z' || m[1] === 'z') { if (cur.length) out.push(cur); cur = []; continue; }
    for (let i = 0; i + 1 < n.length; i += 2) {
      const rel = m[1] === 'l' || m[1] === 'm';
      if (rel) { x += n[i]; y += n[i + 1]; } else { x = n[i]; y = n[i + 1]; }
      if ((m[1] === 'M' || m[1] === 'm') && i === 0) { if (cur.length) out.push(cur); cur = []; }
      cur.push([x, y]);
    }
  }
  if (cur.length) out.push(cur);
  return out;
}
/** Datumsgrenze: Längen fortlaufend; was über ±180° ragt, zusätzlich als Kopie auf der anderen Seite (Umriss schneidet ab). */
function wrap(r: Ring): Ring[] {
  const u: Ring = [];
  let prev: number | null = null;
  for (const [lo0, nla] of r) {
    let lo = lo0;
    if (prev !== null) { while (lo - prev > 180) lo -= 360; while (lo - prev < -180) lo += 360; }
    u.push([lo, nla]); prev = lo;
  }
  const res = [u];
  if (u.some(([lo]) => lo > 180)) res.push(u.map(([lo, la]) => [lo - 360, la] as [number, number]));
  if (u.some(([lo]) => lo < -180)) res.push(u.map(([lo, la]) => [lo + 360, la] as [number, number]));
  return res;
}
const toPath = (list: Ring[], close: boolean) => list.flatMap(wrap)
  .map((r) => 'M' + r.map(([lo, nla]) => { const p = eeProject(-nla, lo); return `${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join('L') + (close ? 'Z' : '')).join('');

let cache: { land: string; borders: string; outline: string } | null = null;
/** Ersatz-Umrisse (Land, Grenzen) und Weltumriss als Schnittmaske, einmal berechnet. */
export function worldFallbackPaths() {
  if (cache) return cache;
  const o: string[] = [];
  for (let la = -90; la <= 90; la += 2) { const p = eeProject(la, 180); o.push(`${p.x.toFixed(1)} ${p.y.toFixed(1)}`); }
  for (let la = 90; la >= -90; la -= 2) { const p = eeProject(la, -180); o.push(`${p.x.toFixed(1)} ${p.y.toFixed(1)}`); }
  cache = { land: toPath(rings(WORLD_LAND), true), borders: toPath(rings(WORLD_BORDERS), false), outline: 'M' + o.join('L') + 'Z' };
  return cache;
}
