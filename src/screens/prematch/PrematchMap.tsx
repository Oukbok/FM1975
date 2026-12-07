// =============================================================================
// Vorschau „Nächstes Spiel“ – Karte „Anreise“ mit beiden Vereinsorten (Luftlinie steht seit 12/2026 im Kopf der Papierkarte).
// Beide Orte im selben Land: feste Landesvorlage (data/prematchImages.ts MAP_CALIBRATION[code]). Liegt das in ChatGPT
// gestaltete Kartenbild vor (images/prematch/maps/<code>.webp), wird es gezeigt, sonst dieselbe Karte
// aus Natural Earth (data/campWorldMap.ts) in Papierfarben – Pins sitzen in beiden Fällen über
// dieselbe Projektion. Ausland/Europapokal (Wunsch Pascal 12/2026): Ausschnitt der Weltkarte in Equal Earth
// (components/WorldMapLayers, Reliefbilder images/world-map/ wie bei den Jugendcamps) um beide Orte.
// =============================================================================
import { useLayoutEffect, useRef, useState } from 'react';
import { WORLD_BORDERS, WORLD_LAND } from '../../data/campWorldMap';
import { useWorldSea, WorldMapLayers } from '../../components/WorldMapLayers';
import { eeProject } from '../../data/equalEarth';
import type { LatLon } from '../../data/prematch/cityGeo';
import { MAP_CALIBRATION, mapImage, type MapCalibration } from '../../data/prematchImages';
import type { PrematchData, PrematchSide } from '../../game/prematch';


/** Projektion um beide Orte (Europapokal, Auslandsorte) – gleiche Formel wie die Vorlagen. */
function calFor(d: PrematchData): MapCalibration {
  const land = MAP_CALIBRATION[d.mapKind];
  if (land) return land;
  if (!d.route[0].geo || !d.route[1].geo) return MAP_CALIBRATION.ger;
  const pts = [d.route[0].geo, d.route[1].geo];
  let lat0 = Math.min(...pts.map((p) => p[0])), lat1 = Math.max(...pts.map((p) => p[0]));
  let lon0 = Math.min(...pts.map((p) => p[1])), lon1 = Math.max(...pts.map((p) => p[1]));
  const padLat = Math.max(2.5, (lat1 - lat0) * 0.25), padLon = Math.max(3.5, (lon1 - lon0) * 0.2);
  lat0 -= padLat; lat1 += padLat; lon0 -= padLon; lon1 += padLon;
  const W = 920, H = 1000;
  const c = Math.cos((((lat0 + lat1) / 2) * Math.PI) / 180);
  const k = Math.min(W / ((lon1 - lon0) * c), H / (lat1 - lat0));
  const midLon = (lon0 + lon1) / 2, midLat = (lat0 + lat1) / 2;
  return { width: W, height: H, lon0: midLon - W / (2 * c * k), lat1: midLat + H / (2 * k), pxPerDegLon: c * k, pxPerDegLat: k, view: [0, 0, W, H] };
}

/** Kleinste Breite des Weltkarten-Ausschnitts in Rahmenpixeln (4K: höchstens ≈ 1,5-fach vergrößert). */
const WORLD_VIEW_MIN_W = 560;

/** Ausschnitt der Weltkarte (Rahmenpixel) um beide Orte, Seitenverhältnis wie die Kartenfläche. */
function worldView(a: LatLon, b: LatLon, want: number): [number, number, number, number] {
  const p = eeProject(a[0], a[1]), q = eeProject(b[0], b[1]);
  let w = Math.abs(p.x - q.x), h = Math.abs(p.y - q.y);
  w += Math.max(180, w * 0.4); h += Math.max(120, h * 0.5);
  if (w / h < want) w = h * want; else h = w / want;
  // Schärfe (Wunsch Pascal 12/2026): Kacheln haben 1 Bildpixel je Rahmenpixel, die Karte ist in 4K ≈ 835 px breit.
  // Nie enger als WORLD_VIEW_MIN_W zeigen, sonst wird das Bild stark vergrößert und unscharf.
  if (w < WORLD_VIEW_MIN_W) { w = WORLD_VIEW_MIN_W; h = w / want; }
  return [(p.x + q.x) / 2 - w / 2, (p.y + q.y) / 2 - h / 2, w, h];
}

/** Seitenverhältnis (Breite/Höhe) der Kartenfläche – die Karte füllt seit 12/2026 den Rest einer Papierkarte. */
function useAspect(): [React.RefObject<HTMLDivElement>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [aspect, setAspect] = useState(1.5);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => { if (el.clientWidth > 0 && el.clientHeight > 0) setAspect(el.clientWidth / el.clientHeight); };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, aspect];
}

/** Ausschnitt der Landesvorlage im Seitenverhältnis der Fläche: um beide Orte zentriert, so weit es geht in der Vorlage. */
function cropView(view: [number, number, number, number], aspect: number, pts: { x: number; y: number }[]): [number, number, number, number] | null {
  const [vx, vy, vw, vh] = view;
  let w = vw, h = vh;
  if (w / h > aspect) w = h * aspect; else h = w / aspect;
  if (pts.length) {
    // beide Orte samt Beschriftung im Bild: Rand je Seite ≈ 12 % der Breite bzw. 14 % der Höhe
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    const needW = (Math.max(...xs) - Math.min(...xs)) / 0.76, needH = (Math.max(...ys) - Math.min(...ys)) / 0.72;
    const k = Math.max(1, needW / w, needH / h);
    w *= k; h *= k;
    // passt nicht mehr in die Vorlage (z. B. Kiel–München in einer flachen Fläche): Weltkarte nehmen
    if (w > vw * 1.001 || h > vh * 1.001) return null;
  }
  const cx0 = pts.length ? pts.reduce((a, p) => a + p.x, 0) / pts.length : vx + vw / 2;
  const cy0 = pts.length ? pts.reduce((a, p) => a + p.y, 0) / pts.length : vy + vh / 2;
  const clamp = (c: number, half: number, lo: number, hi: number) => (hi - lo <= half * 2 ? (lo + hi) / 2 : Math.min(hi - half, Math.max(lo + half, c)));
  const cx = clamp(cx0, w / 2, vx, vx + vw), cy = clamp(cy0, h / 2, vy, vy + vh);
  return [cx - w / 2, cy - h / 2, w, h];
}

type Pin = { s: PrematchSide; p: { x: number; y: number } };
type Box = { x0: number; x1: number; y0: number; y1: number };
const SIDES = ['r', 'l', 'u', 'd'] as const;
const SIDE_COST = { r: 0, l: 0.05, u: 0.2, d: 0.25 };
const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/** Pins mit Ortsnamen; die Seiten der Beschriftungen werden so gewählt, dass sich nichts überdeckt (Wunsch Pascal 12/2026). */
function MapPins({ pts, view, u }: { pts: Pin[]; view: [number, number, number, number]; u: number }) {
  const [vx, vy, vw, vh] = view;
  const fs = 20 * u, gap = 14 * u;
  const boxOf = ({ s, p }: Pin, side: typeof SIDES[number]): Box => {
    const w = s.city.length * fs * 0.6 + 4 * u;
    if (side === 'r') return { x0: p.x + gap, x1: p.x + gap + w, y0: p.y - fs * 0.62, y1: p.y + fs * 0.38 };
    if (side === 'l') return { x0: p.x - gap - w, x1: p.x - gap, y0: p.y - fs * 0.62, y1: p.y + fs * 0.38 };
    if (side === 'u') return { x0: p.x - w / 2, x1: p.x + w / 2, y0: p.y - gap - fs, y1: p.y - gap };
    return { x0: p.x - w / 2, x1: p.x + w / 2, y0: p.y + gap, y1: p.y + gap + fs };
  };
  const pinBox = ({ p }: Pin): Box => ({ x0: p.x - 10 * u, x1: p.x + 10 * u, y0: p.y - 10 * u, y1: p.y + 10 * u });
  const outside = (b: Box) => Math.max(0, vx - b.x0) + Math.max(0, b.x1 - vx - vw) + Math.max(0, vy - b.y0) + Math.max(0, b.y1 - vy - vh);
  // alle Kombinationen (höchstens 4 × 4) bewerten: Überdeckung Schrift/Schrift und Schrift/Pin, Rand, Vorliebe rechts
  let best: (typeof SIDES[number])[] = pts.map(() => 'r'), bestCost = Infinity;
  const rec = (i: number, chosen: (typeof SIDES[number])[]) => {
    if (i === pts.length) {
      const bx = chosen.map((sd, k) => boxOf(pts[k], sd));
      let c = chosen.reduce((a, sd) => a + SIDE_COST[sd], 0);
      bx.forEach((b, k) => {
        c += outside(b) / u;
        pts.forEach((q, j) => { if (j !== k) c += (overlap(b, pinBox(q)) / (u * u)) * 0.5; });
        for (let j = k + 1; j < bx.length; j++) c += overlap(b, bx[j]) / (u * u);
      });
      if (c < bestCost) { bestCost = c; best = [...chosen]; }
      return;
    }
    for (const sd of SIDES) rec(i + 1, [...chosen, sd]);
  };
  rec(0, []);
  return (
    <>
      {pts.map((pt, i) => {
        const { s, p } = pt;
        const b = boxOf(pt, best[i]);
        const anchor = best[i] === 'r' ? 'start' : best[i] === 'l' ? 'end' : 'middle';
        const x = best[i] === 'r' ? b.x0 : best[i] === 'l' ? b.x1 : p.x;
        return (
          <g key={s.id} className={`pm-pin ${s.mine ? 'mine' : ''}`}>
            <circle cx={p.x} cy={p.y} r={9 * u} className="pm-pin-ring" strokeWidth={2.4 * u} />
            <circle cx={p.x} cy={p.y} r={3.6 * u} className="pm-pin-dot" />
            <text x={x} y={b.y1 - fs * 0.18} textAnchor={anchor} className="pm-pin-label" fontSize={fs} strokeWidth={4.5 * u}>{s.city}</text>
          </g>
        );
      })}
    </>
  );
}

export function PrematchMap({ d }: { d: PrematchData }) {
  if (!MAP_CALIBRATION[d.mapKind] && d.route[0].geo && d.route[1].geo) return <PrematchWorldMap d={d} />;
  return <PrematchLandMap d={d} />;
}

/** Spiel im eigenen Land: feste Landesvorlage, Ausschnitt um beide Orte. */
function PrematchLandMap({ d }: { d: PrematchData }) {
  const cal = calFor(d);
  const img = MAP_CALIBRATION[d.mapKind] ? mapImage(d.mapKind) : null;
  const proj = (p: LatLon) => ({ x: (p[1] - cal.lon0) * cal.pxPerDegLon, y: (cal.lat1 - p[0]) * cal.pxPerDegLat });
  const [ref, aspect] = useAspect();
  const sides: PrematchSide[] = [d.route[0], d.route[1]].filter((s) => s.geo);
  const pts = sides.map((s) => ({ s, p: proj(s.geo!) }));
  const crop = cropView(cal.view, aspect, pts.map((q) => q.p));
  if (!crop && d.route[0].geo && d.route[1].geo) return <PrematchWorldMap d={d} />;
  const [vx, vy, vw, vh] = crop ?? cal.view;
  const u = vw / 420;   // Pin-/Schriftgröße relativ zur gezeigten Breite (Karte ≈ 400 px breit)
  const same = pts.length === 2 && Math.hypot(pts[0].p.x - pts[1].p.x, pts[0].p.y - pts[1].p.y) < 4 * u;
  return (
    <div className="pm-map" ref={ref}>
      <svg viewBox={`${vx} ${vy} ${vw} ${vh}`} preserveAspectRatio="xMidYMid slice" role="img"
        aria-label={`Karte: ${d.route[0].city} und ${d.route[1].city}`}>
        <rect x={vx - vw} y={vy - vh} width={vw * 3} height={vh * 3} className="pm-sea" />
        {img
          ? <image href={img} width={cal.width} height={cal.height} />
          : (
            <g transform={`matrix(${cal.pxPerDegLon} 0 0 ${cal.pxPerDegLat} ${-cal.lon0 * cal.pxPerDegLon} ${cal.lat1 * cal.pxPerDegLat})`}>
              <path d={WORLD_LAND} className="pm-land" vectorEffect="non-scaling-stroke" />
              <path d={WORLD_BORDERS} className="pm-border" vectorEffect="non-scaling-stroke" />
            </g>
          )}
        {pts.length === 2 && !same && (
          <line className="pm-route" x1={pts[0].p.x} y1={pts[0].p.y} x2={pts[1].p.x} y2={pts[1].p.y} strokeWidth={1.8 * u} strokeDasharray={`${5 * u} ${4 * u}`} />
        )}
        <MapPins pts={pts} view={[vx, vy, vw, vh]} u={u} />
      </svg>
    </div>
  );
}

/** Auslandsspiel: Ausschnitt der Weltkarte (Equal Earth) um beide Orte. */
function PrematchWorldMap({ d }: { d: PrematchData }) {
  const sea = useWorldSea();
  const [ref, aspect] = useAspect();
  const view = worldView(d.route[0].geo!, d.route[1].geo!, aspect);
  const [vx, vy, vw, vh] = view;
  const u = vw / 420;
  const pts = [d.route[0], d.route[1]].map((s) => ({ s, p: eeProject(s.geo![0], s.geo![1]) }));
  const same = Math.hypot(pts[0].p.x - pts[1].p.x, pts[0].p.y - pts[1].p.y) < 4 * u;
  return (
    <div className="pm-map" ref={ref}>
      <svg viewBox={`${vx} ${vy} ${vw} ${vh}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Karte: ${d.route[0].city} und ${d.route[1].city}`}>
        <rect x={vx - vw} y={vy - vh} width={vw * 3} height={vh * 3} className="pm-sea" style={sea ? { fill: sea } : undefined} />
        <WorldMapLayers view={[vx - vw / 2, vy - vh / 2, vw * 2, vh * 2]} detail whole cls="pm" />
        {!same && <line className="pm-route" x1={pts[0].p.x} y1={pts[0].p.y} x2={pts[1].p.x} y2={pts[1].p.y} strokeWidth={1.8 * u} strokeDasharray={`${5 * u} ${4 * u}`} />}
        <MapPins pts={pts} view={[vx, vy, vw, vh]} u={u} />
      </svg>
    </div>
  );
}
