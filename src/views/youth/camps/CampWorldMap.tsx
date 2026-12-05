// =============================================================================
// JUGEND › JUGENDCAMPS – Weltkarte der Standorte in Equal Earth (flächentreu, Wunsch Pascal 12/2026),
// verschieb- (Ziehen) und zoombar (Mausrad, Knöpfe). Karte: components/WorldMapLayers (Reliefbilder
// images/world-map/, sonst Umrisse). Punkte/Beschriftung in Bildschirmpixeln, damit Schrift und Punkte
// auf jeder Auflösung und Zoomstufe gleich groß sind. Zustand je Standort: eigenes Camp | möglich | erst später.
// =============================================================================
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useWorldSea, WorldMapLayers } from '../../../components/WorldMapLayers';
import { eeProject, WORLD_CONTENT as WC } from '../../../data/equalEarth';
import { WORLD_FRAME as WF } from '../../../data/worldMapFrame';
import type { CampSite } from '../../../data/youthCampSites';

export type SiteState = 'own' | 'open' | 'later';
export interface MapSite { s: CampSite; state: SiteState; label: string }

const START = { lon: [-125, 150], lat: [-42, 68] }; // Ausgangsansicht: Amerika bis Ostasien
const HOME: [number, number] = [50.6, 9.5]; // Rückfall: Mitte Deutschlands
const MAX_ZOOM = 1.6; // Bildschirmpixel je Rahmenpixel (Kacheln 1:1 und etwas darüber)

interface View { k: number; tx: number; ty: number }

/** Ausgangsansicht: Bereich START passend in die Box. */
function startView(w: number, h: number): View {
  const xs: number[] = [], ys: number[] = [];
  for (const la of [START.lat[0], 0, START.lat[1]]) for (const lo of START.lon) { const p = eeProject(la, lo); xs.push(p.x); ys.push(p.y); }
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const k = Math.min(w / (x1 - x0), h / (y1 - y0));
  return { k, tx: w / 2 - ((x0 + x1) / 2) * k, ty: h / 2 - ((y0 + y1) / 2) * k };
}
// Kleinste Zoomstufe: ganze Welt sichtbar (Rand außerhalb des Bilds in der Meeresfarbe des Bilds, useWorldSea)
const minK = (w: number, h: number) => Math.min(w / (WC.x1 - WC.x0), h / (WC.y1 - WC.y0));
/** Weltfläche bleibt im Bild: kleiner als die Box → mittig, sonst Ränder nicht hereinziehen. */
function clamp(v: View, w: number, h: number): View {
  const k = Math.max(minK(w, h), Math.min(MAX_ZOOM, v.k));
  const ax = (lo: number, hi: number, t: number, size: number) => {
    const a = lo * k, b = hi * k;
    return b - a <= size ? size / 2 - (a + b) / 2 : Math.min(-a, Math.max(size - b, t));
  };
  return { k, tx: ax(WC.x0, WC.x1, v.tx, w), ty: ax(WC.y0, WC.y1, v.ty, h) };
}

export function CampWorldMap({ sites, selected, onSelect, homeGeo }: { sites: MapSite[]; selected: string; onSelect: (id: string) => void; homeGeo?: [number, number] }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1000, h: 400 });
  const [view, setView] = useState<View | null>(null);
  const sizeRef = useRef(size);
  const sea = useWorldSea();
  const drag = useRef<{ x: number; y: number; tx: number; ty: number; moved: boolean; id: number } | null>(null);
  const dragged = useRef(false);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const upd = () => {
      const w = el.clientWidth || 1000, h = el.clientHeight || 400, o = sizeRef.current;
      if (o.w === w && o.h === h) return;
      sizeRef.current = { w, h };
      setView((cur) => (cur ? clamp({ ...cur, tx: cur.tx + (w - o.w) / 2, ty: cur.ty + (h - o.h) / 2 }, w, h) : cur));
      setSize({ w, h });
    };
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const v = view ?? clamp(startView(size.w, size.h), size.w, size.h);
  const zoomAt = (f: number, cx: number, cy: number) => setView((o) => {
    const c = o ?? v;
    const k = Math.max(minK(size.w, size.h), Math.min(MAX_ZOOM, c.k * f));
    return clamp({ k, tx: cx - ((cx - c.tx) * k) / c.k, ty: cy - ((cy - c.ty) * k) / c.k }, size.w, size.h);
  });
  // Mausrad: nicht passiv, damit die Seite nicht scrollt
  const zoomRef = useRef(zoomAt);
  zoomRef.current = zoomAt;
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomRef.current(Math.exp(-e.deltaY * 0.001), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);
  const onDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    dragged.current = false;
    drag.current = { x: e.clientX, y: e.clientY, tx: v.tx, ty: v.ty, moved: false, id: e.pointerId };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    if (!d.moved) { d.moved = true; dragged.current = true; (e.currentTarget as Element).setPointerCapture(d.id); }
    setView(clamp({ k: v.k, tx: d.tx + dx, ty: d.ty + dy }, size.w, size.h));
  };
  const onUp = () => { drag.current = null; };

  const px = (g: [number, number]) => { const p = eeProject(g[0], g[1]); return { x: v.tx + p.x * v.k, y: v.ty + p.y * v.k }; };
  const home = px(homeGeo ?? HOME);
  // Beschriftung: rechts, sonst links/oben/unten (einfacher Platztest).
  const boxes: { x0: number; x1: number; y0: number; y1: number }[] = [];
  const place = (p: { x: number; y: number }, text: string) => {
    const w = text.length * 7.4 + 6;
    for (const side of ['r', 'l', 'u', 'd'] as const) {
      const r = side === 'r' ? { x0: p.x + 10, x1: p.x + 10 + w, y0: p.y - 9, y1: p.y + 7 }
        : side === 'l' ? { x0: p.x - 10 - w, x1: p.x - 10, y0: p.y - 9, y1: p.y + 7 }
          : side === 'u' ? { x0: p.x - w / 2, x1: p.x + w / 2, y0: p.y - 26, y1: p.y - 10 }
            : { x0: p.x - w / 2, x1: p.x + w / 2, y0: p.y + 9, y1: p.y + 25 };
      if (boxes.some((q) => r.x0 < q.x1 && r.x1 > q.x0 && r.y0 < q.y1 && r.y1 > q.y0)) continue;
      boxes.push(r);
      return side === 'r' ? { x: r.x0, y: p.y + 4, a: 'start' as const } : side === 'l' ? { x: r.x1, y: p.y + 4, a: 'end' as const }
        : { x: p.x, y: side === 'u' ? p.y - 14 : p.y + 21, a: 'middle' as const };
    }
    return null;
  };
  // Punkte sind Hindernisse für Beschriftungen.
  for (const x of sites) { const p = px(x.s.geo); boxes.push({ x0: p.x - 7, x1: p.x + 7, y0: p.y - 7, y1: p.y + 7 }); }
  boxes.push({ x0: home.x - 7, x1: home.x + 7, y0: home.y - 7, y1: home.y + 7 });
  const order = [...sites].sort((a, b) => (b.s.id === selected ? 1 : 0) - (a.s.id === selected ? 1 : 0) || (a.state === 'own' ? -1 : 0));
  const frameView: [number, number, number, number] = [-v.tx / v.k, -v.ty / v.k, size.w / v.k, size.h / v.k];
  const reset = () => setView(null);
  return (
    <div className="ycm" ref={box}>
      <svg width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} role="img" aria-label="Weltkarte der Jugendcamps"
        className={drag.current?.moved ? 'drag' : ''} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <rect width={size.w} height={size.h} className="ycm-sea" style={sea ? { fill: sea } : undefined} />
        <g transform={`translate(${v.tx} ${v.ty}) scale(${v.k})`}>
          <WorldMapLayers view={frameView} detail={v.k > WF.ovScale * 1.2} cls="ycm" />
        </g>
        {sites.filter((x) => x.state === 'own').map((x) => { const p = px(x.s.geo); return <line key={`l-${x.s.id}`} x1={home.x} y1={home.y} x2={p.x} y2={p.y} className="ycm-route" />; })}
        <circle cx={home.x} cy={home.y} r={6} className="ycm-home" />
        {order.map((x) => {
          const p = px(x.s.geo);
          const lb = place(p, x.label);
          const sel = x.s.id === selected;
          return (
            <g key={x.s.id} className={`ycm-site ${x.state} ${sel ? 'sel' : ''}`} onClick={() => { if (!dragged.current) onSelect(x.s.id); }} role="button" aria-label={x.s.name}>
              <circle cx={p.x} cy={p.y} r={14} className="ycm-hit" />
              {sel && <circle cx={p.x} cy={p.y} r={10} className="ycm-ring" />}
              <circle cx={p.x} cy={p.y} r={x.state === 'own' ? 6.5 : 5} className="ycm-dot" />
              {lb && <text x={lb.x} y={lb.y} textAnchor={lb.a} className="ycm-label">{x.label}</text>}
            </g>
          );
        })}
      </svg>
      <div className="ycm-zoom">
        <button type="button" className="b3 b3-s" title="Hineinzoomen" onClick={() => zoomAt(1.5, size.w / 2, size.h / 2)}>+</button>
        <button type="button" className="b3 b3-s" title="Herauszoomen" onClick={() => zoomAt(1 / 1.5, size.w / 2, size.h / 2)}>−</button>
        <button type="button" className="b3 b3-s" title="Zurück zur Ausgangsansicht" disabled={!view} onClick={reset}>Zurücksetzen</button>
      </div>
      <div className="ycm-legend">
        <span><i className="own" />Eigenes Camp</span>
        <span><i className="open" />Möglich</span>
        <span><i className="later" />Später</span>
        <span><i className="home" />Dein Verein</span>
      </div>
    </div>
  );
}
