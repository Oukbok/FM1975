// Zahlungsplan eines Kreditangebots als kleine Säulen je Jahr: Tilgung (dunkel) + Zinsen
// (rot), dazu die Restschuld am Jahresende als Linie. Rechnung wie die Buchung: Annuität
// mit Monatsrate `monthly`, endfällig = nur Zinsen und am Ende der ganze Betrag.
import { useEffect, useRef, useState } from 'react';
import { fmtCompactDM } from '../../../ui/format';
import { axisLabelWidth, fmtAxisMoney, moneyAxis } from '../../../ui/moneyAxis';

interface Year { t: number; z: number; rest: number }

export function repaySchedule(principal: number, monthly: number, rate: number, years: number, bullet: boolean): Year[] {
  const r = rate / 12;
  let rest = principal;
  const out: Year[] = [];
  for (let y = 0; y < years; y++) {
    let t = 0, z = 0;
    for (let m = 0; m < 12; m++) {
      const zi = rest * r;
      const ti = bullet ? (y === years - 1 && m === 11 ? rest : 0) : Math.min(rest, Math.max(0, monthly - zi));
      z += zi; t += ti; rest -= ti;
    }
    out.push({ t, z, rest: Math.max(0, rest) });
  }
  return out;
}

export function RepayPlan({ principal, monthly, rate, years, bullet }: { principal: number; monthly: number; rate: number; years: number; bullet: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const plan = principal > 0 ? repaySchedule(principal, monthly, rate, years, bullet) : [];
  const top = Math.max(1, ...plan.map((p) => Math.max(p.t + p.z, p.rest)), principal);
  const axis = moneyAxis(top, 2);
  const labels = axis.ticks.map(fmtAxisMoney);
  const pad = { l: axisLabelWidth(labels, 11) + 8, r: 6, t: 6, b: 18 };
  const iw = Math.max(10, w - pad.l - pad.r), ih = Math.max(10, h - pad.t - pad.b);
  const y = (v: number) => pad.t + ih - (v / axis.max) * ih;
  const slot = iw / Math.max(1, plan.length);
  const bw = Math.max(4, Math.min(30, slot * 0.56));
  const restPts = [`${pad.l},${y(principal)}`, ...plan.map((p, i) => `${pad.l + (i + 1) * slot},${y(p.rest)}`)].join(' ');
  const hp = hover != null ? plan[hover] : null;
  // Beschriftung der Jahre: bei langen Laufzeiten (bis 30 J.) nur jedes 2. bzw. 5. Jahr.
  const step = plan.length <= 10 ? 1 : plan.length <= 20 ? 2 : 5;
  return (
    <div className="kra-chart" ref={ref} onMouseLeave={() => setHover(null)}>
      {w > 0 && h > 0 && plan.length > 0 && (
        <svg width={w} height={h} role="img" aria-label="Zahlungsplan je Jahr">
          {axis.ticks.map((t, i) => (
            <g key={t}>
              <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} className={i === 0 ? 'kra-base' : 'kra-grid'} />
              <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className="kra-tick">{labels[i]}</text>
            </g>
          ))}
          {plan.map((p, i) => {
            const x = pad.l + i * slot + (slot - bw) / 2;
            return (
              <g key={i} onMouseEnter={() => setHover(i)}>
                <rect x={pad.l + i * slot} y={pad.t} width={slot} height={ih} className="kra-hit" />
                <rect x={x} y={y(p.t)} width={bw} height={Math.max(0, y(0) - y(p.t))} className={`kra-bar-t${hover === i ? ' on' : ''}`} />
                <rect x={x} y={y(p.t + p.z)} width={bw} height={Math.max(0, y(p.t) - y(p.t + p.z))} className={`kra-bar-z${hover === i ? ' on' : ''}`} />
                {(i === 0 || (i + 1) % step === 0) && (
                  <text x={pad.l + i * slot + slot / 2} y={h - 4} textAnchor="middle" className="kra-tick">{step > 1 ? i + 1 : `${i + 1}. J.`}</text>
                )}
              </g>
            );
          })}
          <polyline points={restPts} className="kra-rest" />
        </svg>
      )}
      {hp && (
        <div className="kra-tip" style={{ left: Math.min(Math.max(0, pad.l + hover! * slot + slot / 2 - 80), Math.max(0, w - 170)) }}>
          <b>{hover! + 1}. Jahr</b>
          <span>Tilgung {fmtCompactDM(hp.t)}</span>
          <span>Zinsen {fmtCompactDM(hp.z)}</span>
          <span>Restschuld danach {fmtCompactDM(hp.rest)}</span>
        </div>
      )}
    </div>
  );
}
