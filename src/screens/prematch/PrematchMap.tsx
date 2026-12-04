// =============================================================================
// Vorschau „Nächstes Spiel“ – Karte „Anreise“ mit beiden Vereinsorten und Luftlinie.
// Beide Orte im selben Land: feste Landesvorlage (data/prematchImages.ts MAP_CALIBRATION[code]). Liegt das in ChatGPT
// gestaltete Kartenbild vor (images/prematch/maps/<code>.webp), wird es gezeigt, sonst dieselbe Karte
// aus Natural Earth (data/campWorldMap.ts) in Papierfarben – Pins sitzen in beiden Fällen über
// dieselbe Projektion. Ausland/Europapokal (Wunsch Pascal 12/2026): Ausschnitt der Weltkarte in Equal Earth
// (components/WorldMapLayers, Reliefbilder images/world-map/ wie bei den Jugendcamps) um beide Orte.
// =============================================================================
import { WORLD_BORDERS, WORLD_LAND } from '../../data/campWorldMap';
import { useWorldSea, WorldMapLayers } from '../../components/WorldMapLayers';
import { eeProject } from '../../data/equalEarth';
import type { LatLon } from '../../data/prematch/cityGeo';
import { MAP_CALIBRATION, mapImage, type MapCalibration } from '../../data/prematchImages';
import type { PrematchData, PrematchSide } from '../../game/prematch';

const fmtInt = (n: number) => n.toLocaleString('de-DE');

/** Projektion um beide Orte (Europapokal, Auslandsorte) – gleiche Formel wie die Vorlagen. */
function calFor(d: PrematchData): MapCalibration {
  const land = MAP_CALIBRATION[d.mapKind];
  if (land) return land;
  if (!d.home.geo || !d.away.geo) return MAP_CALIBRATION.ger;
  const pts = [d.home.geo, d.away.geo];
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

/** Ausschnitt der Weltkarte (Rahmenpixel) um beide Orte, Seitenverhältnis wie die Kartenfläche. */
function worldView(a: LatLon, b: LatLon): [number, number, number, number] {
  const p = eeProject(a[0], a[1]), q = eeProject(b[0], b[1]);
  let w = Math.abs(p.x - q.x), h = Math.abs(p.y - q.y);
  w += Math.max(180, w * 0.4); h += Math.max(120, h * 0.5);
  const want = 920 / 1000;
  if (w / h < want) w = h * want; else h = w / want;
  return [(p.x + q.x) / 2 - w / 2, (p.y + q.y) / 2 - h / 2, w, h];
}

export function PrematchMap({ d }: { d: PrematchData }) {
  if (!MAP_CALIBRATION[d.mapKind] && d.home.geo && d.away.geo) return <PrematchWorldMap d={d} />;
  const cal = calFor(d);
  const img = MAP_CALIBRATION[d.mapKind] ? mapImage(d.mapKind) : null;
  const proj = (p: LatLon) => ({ x: (p[1] - cal.lon0) * cal.pxPerDegLon, y: (cal.lat1 - p[0]) * cal.pxPerDegLat });
  const [vx, vy, vw, vh] = cal.view;
  const u = vw / 420;   // Pin-/Schriftgröße relativ zur gezeigten Breite (Karte ≈ 420 px breit)
  const sides: PrematchSide[] = [d.home, d.away].filter((s) => s.geo);
  const pts = sides.map((s) => ({ s, p: proj(s.geo!) }));
  const same = pts.length === 2 && Math.hypot(pts[0].p.x - pts[1].p.x, pts[0].p.y - pts[1].p.y) < 4 * u;
  return (
    <div className="pm-map">
      <svg viewBox={`${vx} ${vy} ${vw} ${vh}`} preserveAspectRatio="xMidYMid slice" role="img"
        aria-label={`Karte: ${d.home.city} und ${d.away.city}`}>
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
        {pts.map(({ s, p }, i) => {
          const leftLabel = p.x > vx + vw * 0.62;
          const dy = same ? (i === 0 ? -12 * u : 16 * u) : 6 * u;
          return (
            <g key={s.id} className={`pm-pin ${s.mine ? 'mine' : ''}`}>
              <circle cx={p.x} cy={p.y} r={9 * u} className="pm-pin-ring" strokeWidth={2.4 * u} />
              <circle cx={p.x} cy={p.y} r={3.6 * u} className="pm-pin-dot" />
              <text x={leftLabel ? p.x - 14 * u : p.x + 14 * u} y={p.y + dy} textAnchor={leftLabel ? 'end' : 'start'}
                className="pm-pin-label" fontSize={20 * u} strokeWidth={4.5 * u}>{s.city}</text>
            </g>
          );
        })}
      </svg>
      <div className="pm-dist">
        {d.distance != null ? <>Luftlinie <b>{fmtInt(Math.round(d.distance))} km</b></> : <>Distanz unbekannt</>}
      </div>
    </div>
  );
}

/** Auslandsspiel: Ausschnitt der Weltkarte (Equal Earth) um beide Orte. */
function PrematchWorldMap({ d }: { d: PrematchData }) {
  const sea = useWorldSea();
  const view = worldView(d.home.geo!, d.away.geo!);
  const [vx, vy, vw, vh] = view;
  const u = vw / 420;
  const pts = [d.home, d.away].map((s) => ({ s, p: eeProject(s.geo![0], s.geo![1]) }));
  const same = Math.hypot(pts[0].p.x - pts[1].p.x, pts[0].p.y - pts[1].p.y) < 4 * u;
  return (
    <div className="pm-map">
      <svg viewBox={`${vx} ${vy} ${vw} ${vh}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Karte: ${d.home.city} und ${d.away.city}`}>
        <rect x={vx - vw} y={vy - vh} width={vw * 3} height={vh * 3} className="pm-sea" style={sea ? { fill: sea } : undefined} />
        <WorldMapLayers view={[vx - vw / 2, vy - vh / 2, vw * 2, vh * 2]} detail cls="pm" />
        {!same && <line className="pm-route" x1={pts[0].p.x} y1={pts[0].p.y} x2={pts[1].p.x} y2={pts[1].p.y} strokeWidth={1.8 * u} strokeDasharray={`${5 * u} ${4 * u}`} />}
        {pts.map(({ s, p }, i) => {
          const leftLabel = p.x > vx + vw * 0.62;
          const dy = same ? (i === 0 ? -12 * u : 16 * u) : 6 * u;
          return (
            <g key={s.id} className={`pm-pin ${s.mine ? 'mine' : ''}`}>
              <circle cx={p.x} cy={p.y} r={9 * u} className="pm-pin-ring" strokeWidth={2.4 * u} />
              <circle cx={p.x} cy={p.y} r={3.6 * u} className="pm-pin-dot" />
              <text x={leftLabel ? p.x - 14 * u : p.x + 14 * u} y={p.y + dy} textAnchor={leftLabel ? 'end' : 'start'}
                className="pm-pin-label" fontSize={20 * u} strokeWidth={4.5 * u}>{s.city}</text>
            </g>
          );
        })}
      </svg>
      <div className="pm-dist">
        {d.distance != null ? <>Luftlinie <b>{fmtInt(Math.round(d.distance))} km</b></> : <>Distanz unbekannt</>}
      </div>
    </div>
  );
}
