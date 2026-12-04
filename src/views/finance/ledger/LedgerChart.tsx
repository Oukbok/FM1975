// Gestapelte Balken je Saison: links Einnahmen (Grün/Blau), rechts Ausgaben (Rot).
// Fünf Saisons passen in die Breite (Wunsch Pascal 12/2026, vorher zehn), ältere erreicht man durch waagerechtes Scrollen;
// die Y-Achse bleibt stehen. Kreditauszahlung/Tilgung schraffiert (keine Ergebniswirkung).
// Wunsch Pascal: Achse in geraden Schritten (ui/moneyAxis.ts), über jedem Balken die Summe
// („875,3“, darunter „Mio“), Saison-Beschriftung oberhalb des Scrollbalkens.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { fmtCompactDM, fmtFullDM } from '../../../ui/format';
import { axisLabelWidth, barTopLabel, fmtAxisMoney, moneyAxis } from '../../../ui/moneyAxis';
import type { LedgerPart, LedgerSeason } from './ledgerModel';

/** Sichtbare Saisons ohne Scrollen. */
export const LEDGER_VISIBLE = 5;
/** oben Platz für Zahl + Einheit über dem höchsten Balken, unten für Saison + „läuft“. */
const PAD = { t: 34, b: 36 };
const TICK_FS = 13;
/** Mindestabstand der Balkenmitten, damit die Zahlen über beiden Balken nicht überlappen. */
const TOP_GAP = 37;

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

export function LedgerChart({ seasons, selected, onSelect, onWindow }: {
  seasons: LedgerSeason[]; selected: string; onSelect: (s: string) => void;
  /** Meldet die erste sichtbare Saison (Index) beim Scrollen – die Kennzahlen folgen dem Ausschnitt. */
  onWindow?: (first: number) => void;
}) {
  const [wrap, { w, h }] = useBox<HTMLDivElement>();
  const scroll = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  // Höhe ohne waagerechten Scrollbalken – sonst verschwindet „läuft“ darunter (Wunsch Pascal).
  const [barH, setBarH] = useState(0);
  useLayoutEffect(() => {
    const el = scroll.current;
    if (el) setBarH(Math.max(0, el.offsetHeight - el.clientHeight));
  });
  const ch = Math.max(120, h - barH);
  // Ohne Beträge (neues Spiel am 1. Juli) eine sinnvolle Achse statt „0,25 DM“-Schritten.
  const top = Math.max(...seasons.map((s) => Math.max(s.totalIn, s.totalOut)), 0);
  const axis = moneyAxis(top >= 10000 ? top : 1_000_000, 4);
  const tickLabels = axis.ticks.map(fmtAxisMoney);
  const AXIS_W = axisLabelWidth(tickLabels, TICK_FS);
  const viewW = Math.max(200, w - AXIS_W);
  const slot = viewW / LEDGER_VISIBLE;
  const n = seasons.length;
  const plotW = Math.max(viewW, n * slot);
  const ih = ch - PAD.t - PAD.b;
  const max = axis.max;
  const y = (v: number) => PAD.t + ih - (v / max) * ih;
  const ticks = axis.ticks;
  // Abstand der Balkenmitten reicht für die längste Balkenzahl (sonst überlappen „235,1“/„236,1“ bei 1366).
  const maxChars = Math.max(3, ...seasons.flatMap((s) => [s.totalIn, s.totalOut].filter((v) => v > 0).map((v) => barTopLabel(v).num.length)));
  const needC = Math.max(TOP_GAP, Math.ceil(maxChars * 7.6) + 6);
  const bw = Math.max(6, Math.min(34, slot * 0.32, slot * 0.92 - needC));
  const gap = Math.max(4, Math.min(slot * 0.92 - 2 * bw, needC - bw));

  // Beim Öffnen ans Ende (neueste Saison rechts) scrollen.
  useLayoutEffect(() => {
    const el = scroll.current;
    if (!el) return;
    el.scrollLeft = el.scrollWidth;
    onWindow?.(Math.max(0, n - LEDGER_VISIBLE));
  }, [n, Math.round(slot)]);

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

  // Summe über der Balkenspitze: Zahl mit einer Nachkommastelle, Einheit darunter.
  const topLabel = (v: number, x: number, side: 'in' | 'out') => {
    if (v <= 0) return null;
    const l = barTopLabel(v);
    const top = y(v);
    return (
      <text className={`bil-top ${side}`} textAnchor="middle" aria-hidden="true">
        <tspan x={x} y={top - 14}>{l.num}</tspan>
        <tspan x={x} y={top - 4} className="bil-top-u">{l.unit}</tspan>
      </text>
    );
  };

  const hs = hover ? seasons[hover.si] : null;
  const hp = hs && hover ? (hover.side === 'in' ? hs.income : hs.expense)[hover.ci] : null;
  const hTotal = hs && hover ? (hover.side === 'in' ? hs.totalIn : hs.totalOut) : 0;

  return (
    <div className="bil-chart" ref={wrap} onMouseLeave={() => setHover(null)}>
      <svg className="bil-axis" width={AXIS_W} height={ch} aria-hidden="true">
        {ticks.map((t, i) => <text key={i} x={AXIS_W - 8} y={y(t) + 5} textAnchor="end" className="bil-tick">{tickLabels[i]}</text>)}
      </svg>
      <div className="bil-scroll" ref={scroll} onScroll={(e) => { setHover(null); onWindow?.(Math.round(e.currentTarget.scrollLeft / slot)); }}>
        <svg width={plotW} height={ch} role="img" aria-label="Einnahmen und Ausgaben je Saison">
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
                <rect x={x0 + 2} y={4} width={slot - 4} height={PAD.t + ih - 2} className="bil-colbg" rx={3} />
                {stack(s.income, cx - gap / 2 - bw, si, 'in')}
                {stack(s.expense, cx + gap / 2, si, 'out')}
                {topLabel(s.totalIn, cx - gap / 2 - bw / 2, 'in')}
                {topLabel(s.totalOut, cx + gap / 2 + bw / 2, 'out')}
                <text x={cx} y={PAD.t + ih + 17} textAnchor="middle" className="bil-label">{s.season}</text>
                {s.live && <text x={cx} y={PAD.t + ih + 31} textAnchor="middle" className="bil-label sub">läuft</text>}
              </g>
            );
          })}
        </svg>
      </div>
      {hover && hs && hp && (
        <div className="bil-tip" style={{ left: Math.min(w - 250, Math.max(AXIS_W, hover.x + 14)), top: Math.max(0, Math.min(ch - 128, hover.y - 30)) }}>
          <div className="bil-tip-h">{hs.season}{hs.live ? ' (läuft)' : ''} · {hover.side === 'in' ? 'Einnahmen' : 'Ausgaben'}</div>
          <div className="bil-tip-cat"><i style={{ background: hp.cat.color }} />{hp.cat.label}</div>
          <div className="bil-tip-v">{fmtFullDM(hp.value)}</div>
          <div className="bil-tip-s">{Math.round((hp.value / Math.max(1, hTotal)) * 100)} % von {fmtCompactDM(hTotal)}{hp.cat.fin ? ' · ohne Wirkung aufs Ergebnis' : ''}</div>
        </div>
      )}
    </div>
  );
}
