// =============================================================================
// Finanzen › Bilanz › Kennzahlen (Wunsch Pascal 12/2026, Vorbild Jahresabschluss-Kennzahlen):
// vier kleine Balkendiagramme über denselben fünf Saisons wie die große Grafik daneben
// (folgen ihrem Scroll-Ausschnitt): Ergebnis mit Vortrag, Kontostand, Kredite, Gehaltsquote.
// =============================================================================
import { useEffect, useRef, useState } from 'react';
import { fmtCompactDM } from '../../../ui/format';
import { barTopLabel } from '../../../ui/moneyAxis';
import { WAGE_CAP } from '../../../engine/clubEconomy';
import type { LedgerSeason } from './ledgerModel';

/** Ein Balken aus bis zu zwei Abschnitten [von, bis] mit Farbe (CSS-Klasse). */
interface Seg { from: number; to: number; cls: string }
interface Fig {
  key: string;
  title: string;
  /** Abschnitte je Saison; Beschriftung = Wert am Ende des letzten Abschnitts. */
  segs: (s: LedgerSeason) => Seg[];
  value: (s: LedgerSeason) => number;
  label: (v: number) => { num: string; unit?: string };
  head: (v: number) => string;
  /** Gestrichelte Richtlinie (z. B. Gehaltsquote 70 %). */
  guide?: number;
  /** Text statt leerer Balken, wenn alle Werte 0 sind. */
  empty?: string;
  tip: string;
}

const money = (v: number) => { const l = barTopLabel(v); return { num: (v < 0 ? '−' : '') + l.num, unit: l.unit }; };
const signed = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + fmtCompactDM(Math.abs(v));
const pct = (v: number) => `${Math.round(v * 100)} %`;

const FIGS: Fig[] = [
  {
    key: 'erg', title: 'Ergebnis mit Vortrag',
    segs: (s) => [
      { from: 0, to: s.carry, cls: 'carry' },
      { from: s.carry, to: s.carry + s.result, cls: s.result >= 0 ? 'gain' : 'loss' },
    ],
    value: (s) => s.carry + s.result,
    label: money, head: signed,
    tip: 'Grau: aufgelaufene Ergebnisse der Vorjahre (Vortrag). Grün: Gewinn der Saison, Rot: Verlust, der den Vortrag aufzehrt. Die Zahl ist der Stand nach der Saison.',
  },
  {
    key: 'konto', title: 'Kontostand',
    segs: (s) => [{ from: 0, to: s.balanceEnd, cls: s.balanceEnd >= 0 ? 'bal' : 'loss' }],
    value: (s) => s.balanceEnd,
    label: money, head: (v) => (v < 0 ? '−' : '') + fmtCompactDM(Math.abs(v)),
    tip: 'Kontostand am Saisonende, bei der laufenden Saison heute. Kreditauszahlungen heben ihn, ohne das Ergebnis zu verbessern.',
  },
  {
    key: 'kredit', title: 'Kredite',
    segs: (s) => [{ from: 0, to: s.debtEnd, cls: 'debt' }],
    value: (s) => s.debtEnd,
    label: money, head: (v) => (v > 0 ? fmtCompactDM(v) : 'keine'),
    empty: 'Keine Kredite in diesen Saisons',
    tip: 'Offene Restschuld aller Kredite und Anleihen am Saisonende. Ältere Spielstände: aus Auszahlung und Tilgung zurückgerechnet.',
  },
  {
    key: 'quote', title: 'Gehaltsquote',
    segs: (s) => [{ from: 0, to: s.wageRatio, cls: s.wageRatio > WAGE_CAP ? 'wage hi' : 'wage' }],
    value: (s) => s.wageRatio,
    label: (v) => ({ num: pct(v) }), head: pct,
    guide: WAGE_CAP,
    tip: `Gehälter von Spielern und Stab im Verhältnis zum Umsatz ohne Transfers. Gestrichelt: ${pct(WAGE_CAP)}, darüber wird es eng.`,
  },
];

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 200, h: 140 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.max(120, e.contentRect.width), h: Math.max(80, e.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/** oben Platz für zweizeilige Zahl, unten für die Saison. */
const PAD = { t: 28, b: 20 };

function MiniBars({ fig, seasons, selected, onSelect }: { fig: Fig; seasons: LedgerSeason[]; selected: string; onSelect: (s: string) => void }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const ends = seasons.flatMap((s) => fig.segs(s).flatMap((g) => [g.from, g.to]));
  if (fig.empty && ends.every((v) => Math.abs(v) < 1)) return <div className="bkz-plot bkz-empty" ref={ref}>{fig.empty}</div>;
  let hi = Math.max(0, ...ends, fig.guide ?? 0), lo = Math.min(0, ...ends);
  if (hi - lo <= 0) hi = 1;
  // Negative Werte: unten Platz für die Zahl unter dem Balken.
  const padB = PAD.b + (lo < 0 ? 22 : 0);
  const ih = Math.max(20, h - PAD.t - padB);
  const y = (v: number) => PAD.t + ((hi - v) / (hi - lo)) * ih;
  const slot = w / Math.max(1, seasons.length);
  const bw = Math.max(8, Math.min(30, slot * 0.46));
  return (
    <div className="bkz-plot" ref={ref}>
      <svg width={w} height={h} role="img" aria-label={fig.title}>
        <line x1={0} x2={w} y1={y(0)} y2={y(0)} className="bkz-base" />
        {fig.guide != null && <line x1={0} x2={w} y1={y(fig.guide)} y2={y(fig.guide)} className="bkz-guide" />}
        {seasons.map((s, i) => {
          const cx = i * slot + slot / 2;
          const v = fig.value(s);
          const l = fig.label(v);
          const ly = v >= 0 ? y(Math.max(v, ...fig.segs(s).map((g) => Math.max(g.from, g.to)))) : y(v);
          const sel = s.season === selected;
          return (
            <g key={s.season} className={`bkz-col${sel ? ' sel' : ''}${s.live ? ' live' : ''}`} onClick={() => onSelect(s.season)}>
              <rect x={i * slot + 1} y={2} width={slot - 2} height={h - 4} rx={3} className="bkz-colbg" />
              {fig.segs(s).map((g, gi) => {
                const a = y(Math.max(g.from, g.to)), b = y(Math.min(g.from, g.to));
                return b - a < 0.5 ? null : <rect key={gi} x={cx - bw / 2} y={a} width={bw} height={b - a} className={`bkz-seg ${g.cls}`} />;
              })}
              {v >= 0 ? (
                <text className="bkz-val" textAnchor="middle">
                  <tspan x={cx} y={ly - (l.unit ? 13 : 4)}>{l.num}</tspan>
                  {l.unit && <tspan x={cx} y={ly - 3} className="bkz-u">{l.unit}</tspan>}
                </text>
              ) : (
                <text className="bkz-val neg" textAnchor="middle">
                  <tspan x={cx} y={ly + 11}>{l.num}</tspan>
                  {l.unit && <tspan x={cx} y={ly + 21} className="bkz-u">{l.unit}</tspan>}
                </text>
              )}
              <text x={cx} y={h - 5} textAnchor="middle" className="bkz-season">{s.season.length > 5 ? s.season.slice(2) : s.season}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Kennzahlen der Saisons im Ausschnitt; Kopfwert = gewählte Saison. */
export function LedgerFigures({ seasons, selected, onSelect }: { seasons: LedgerSeason[]; selected: string; onSelect: (s: string) => void }) {
  const cur = seasons.find((s) => s.season === selected) ?? seasons[seasons.length - 1];
  return (
    <div className="bkz-grid">
      {FIGS.map((f) => (
        <div key={f.key} className={`bkz-tile bkz-${f.key}`} title={f.tip}>
          <div className="bkz-head">
            <span className="bkz-title">{f.title}</span>
            {cur && <span className="bkz-now">{f.head(f.value(cur))}</span>}
          </div>
          <MiniBars fig={f} seasons={seasons} selected={selected} onSelect={onSelect} />
        </div>
      ))}
    </div>
  );
}
