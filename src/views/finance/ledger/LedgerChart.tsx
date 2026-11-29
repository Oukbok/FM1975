// Gestapelte Balken je Saison: links Einnahmen (Grün/Blau), rechts Ausgaben (Rot).
// Zehn Saisons passen in die Breite, ältere erreicht man durch waagerechtes Scrollen;
// die Y-Achse bleibt stehen. Kreditauszahlung/Tilgung schraffiert (keine Ergebniswirkung).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { fmtCompactDM, fmtFullDM } from '../../../ui/format';
import { niceMax, type LedgerPart, type LedgerSeason } from './ledgerModel';

const VISIBLE = 10;
const PAD = { t: 14, b: 34 };
const AXIS_W = 86;

interface Hover { si: number; side: 'in' | 'out'; ci: number; x: number; y: number }

function useBox<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 800, h: 360 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.max(300, e.contentRect.width), h: Math.max(160, e.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

export function LedgerChart({ seasons, selected, onSelect }: { seasons: LedgerSeason[]; selected: string; onSelect: (s: string) => void }) {
  const [wrap, { w, h }] = useBox<HTMLDivElement>();
  const scroll = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const viewW = Math.max(200, w - AXIS_W);
  const slot = viewW / VISIBLE;
  const n = seasons.length;
  const plotW = Math.max(viewW, n * slot);
  const ih = h - PAD.t - PAD.b;
  const max = niceMax(Math.max(1, ...seasons.map((s) => Math.max(s.totalIn, s.totalOut))));
  const y = (v: number) => PAD.t + ih - (v / max) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const bw = Math.max(6, Math.min(34, slot * 0.3));

  // Beim Öffnen ans Ende (neueste Saison rechts) scrollen.
  useLayoutEffect(() => { const el = scroll.current; if (el) el.scrollLeft = el.scrollWidth; }, [n, Math.round(slot)]);

  const stack = (parts: LedgerPart[], x: number, si: number, side: 'in' | 'out') => {
    let acc = 0;
    return parts.map((p, ci) => {
      if (p.value <= 0) return null;
      const y1 = y(acc + p.value), y0 = y(acc);
      acc += p.value;
      const on = hover && hover.si === si && hover.side === side && hover.ci === ci;
      return (
        <rect key={p.cat.key} x={x} y={y1} width={bw} height={Math.max(1, y0 - y1)}
          fill={p.cat.fin ? `url(#bil-hatch-${side})` : p.cat.color} className={`bil-seg${on ? ' on' : ''}`}
          onMouseEnter={(e) => {
            const r = wrap.current?.getBoundingClientRect();
            setHover({ si, side, ci, x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) });
          }}
          onMouseMove={(e) => {
            const r = wrap.current?.getBoundingClientRect();
            setHover((hv) => (hv ? { ...hv, x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) } : hv));
          }} />
      );
    });
  };

  const hs = hover ? seasons[hover.si] : null;
  const hp = hs && hover ? (hover.side === 'in' ? hs.income : hs.expense)[hover.ci] : null;
  const hTotal = hs && hover ? (hover.side === 'in' ? hs.totalIn : hs.totalOut) : 0;

  return (
    <div className="bil-chart" ref={wrap} onMouseLeave={() => setHover(null)}>
      <svg className="bil-axis" width={AXIS_W} height={h} aria-hidden="true">
        {ticks.map((t, i) => <text key={i} x={AXIS_W - 10} y={y(t) + 5} textAnchor="end" className="bil-tick">{fmtCompactDM(t)}</text>)}
      </svg>
      <div className="bil-scroll" ref={scroll} onScroll={() => setHover(null)}>
        <svg width={plotW} height={h} role="img" aria-label="Einnahmen und Ausgaben je Saison">
          <defs>
            {(['in', 'out'] as const).map((sd) => (
              <pattern key={sd} id={`bil-hatch-${sd}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="7" height="7" className={`bil-hatch-bg ${sd}`} />
                <line x1="0" y1="0" x2="0" y2="7" className="bil-hatch-line" />
              </pattern>
            ))}
          </defs>
          {ticks.map((t, i) => <line key={i} x1={0} x2={plotW} y1={y(t)} y2={y(t)} className={i === 0 ? 'bil-base' : 'bil-grid'} />)}
          {seasons.map((s, si) => {
            const x0 = si * slot;
            const cx = x0 + slot / 2;
            const sel = s.season === selected;
            return (
              <g key={s.season} className={`bil-col${sel ? ' sel' : ''}${s.live ? ' live' : ''}`} onClick={() => onSelect(s.season)}>
                <rect x={x0 + 2} y={PAD.t - 6} width={slot - 4} height={ih + 6} className="bil-colbg" rx={3} />
                {stack(s.income, cx - bw - 2, si, 'in')}
                {stack(s.expense, cx + 2, si, 'out')}
                <text x={cx} y={h - 14} textAnchor="middle" className="bil-label">{s.season}</text>
                {s.live && <text x={cx} y={h - 1} textAnchor="middle" className="bil-label sub">läuft</text>}
              </g>
            );
          })}
        </svg>
      </div>
      {hover && hs && hp && (
        <div className="bil-tip" style={{ left: Math.min(w - 250, Math.max(AXIS_W, hover.x + 14)), top: Math.max(0, Math.min(h - 128, hover.y - 30)) }}>
          <div className="bil-tip-h">{hs.season}{hs.live ? ' (läuft)' : ''} · {hover.side === 'in' ? 'Einnahmen' : 'Ausgaben'}</div>
          <div className="bil-tip-cat"><i style={{ background: hp.cat.color }} />{hp.cat.label}</div>
          <div className="bil-tip-v">{fmtFullDM(hp.value)}</div>
          <div className="bil-tip-s">{Math.round((hp.value / Math.max(1, hTotal)) * 100)} % von {fmtCompactDM(hTotal)}{hp.cat.fin ? ' · ohne Wirkung aufs Ergebnis' : ''}</div>
        </div>
      )}
    </div>
  );
}
