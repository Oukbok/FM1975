// =============================================================================
// Treppendiagramm der Bewertungsrunde (Mockup 06, Wunsch Pascal 12/2026):
// Vorher → je Grund eine Stufe in Stärkepunkten → Neu. Höchstens fünf Gründe,
// der Rest als „übrige“. Farben über Tokens (grün auf, rot ab, Vorher grau, Neu navy).
// =============================================================================
import type { ReasonPoint } from './reasonPoints';
import { fmtPts, reasonLabel } from './reasonPoints';

const short = (t: string) => t.replace(/\s*\(.*\)$/, '').replace(/:.*$/, '');

export function RatingWaterfall({ old, neu, points, animate }: { old: number; neu: number; points: ReasonPoint[]; animate: boolean }) {
  const steps = points.slice(0, 5).map((p) => ({ label: short(reasonLabel(p.x)), full: reasonLabel(p.x), v: p.pts }));
  const restV = Math.round(points.slice(5).reduce((a, p) => a + p.pts, 0) * 10) / 10;
  if (restV) steps.push({ label: 'übrige Gründe', full: 'übrige Gründe zusammen', v: restV });
  // Höhen: alle Zwischenstände sichtbar, Grundlinie knapp unter dem tiefsten Stand.
  let acc = old; const levels = [old];
  for (const s of steps) { acc += s.v; levels.push(acc); }
  levels.push(neu);
  const lo = Math.floor(Math.min(...levels)) - 2, hi = Math.max(...levels) + 0.6;
  const W = 1000, H = 300, top = 34, base = H - 46;
  const y = (v: number) => base - ((v - lo) / (hi - lo)) * (base - top);
  const n = steps.length + 2;
  const slot = W / n, bw = Math.min(110, slot * 0.72);
  const cx = (i: number) => slot * i + slot / 2;
  let run = old;
  return (
    <svg className={`rv-wf ${animate ? 'anim' : ''}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Woher die Punkte kommen">
      <rect className="wf-old" x={cx(0) - bw / 2} y={y(old)} width={bw} height={base - y(old)} />
      <text className="wf-val" x={cx(0)} y={y(old) - 9}>{old}</text>
      <text className="wf-lbl" x={cx(0)} y={H - 18}>Vorher</text>
      {steps.map((s, i) => {
        const a = run, b = run + s.v; run = b;
        const y1 = y(Math.max(a, b)), h = Math.max(3, Math.abs(y(a) - y(b)));
        const x = cx(i + 1);
        return (
          <g key={i} className="wf-step" style={{ animationDelay: `${0.15 + i * 0.12}s` }}>
            <title>{`${s.full}: ${fmtPts(s.v)} Stärkepunkte`}</title>
            <line className="wf-link" x1={cx(i) + bw / 2} x2={x - bw / 2} y1={y(a)} y2={y(a)} />
            <rect className={s.v >= 0 ? 'wf-up' : 'wf-down'} x={x - bw / 2} y={y1} width={bw} height={h} />
            <text className={`wf-val ${s.v >= 0 ? 'up' : 'down'}`} x={x} y={y1 - 9}>{fmtPts(s.v)}</text>
            <foreignObject x={x - slot / 2 + 4} y={H - 40} width={slot - 8} height={40}>
              <div className="wf-name">{s.label}</div>
            </foreignObject>
          </g>
        );
      })}
      <line className="wf-link" x1={cx(n - 2) + bw / 2} x2={cx(n - 1) - bw / 2} y1={y(neu)} y2={y(neu)} />
      <rect className="wf-new" x={cx(n - 1) - bw / 2} y={y(neu)} width={bw} height={base - y(neu)} />
      <text className="wf-val" x={cx(n - 1)} y={y(neu) - 9}>{neu}</text>
      <text className="wf-lbl" x={cx(n - 1)} y={H - 18}>Neu</text>
      <line className="wf-base" x1={0} x2={W} y1={base} y2={base} />
    </svg>
  );
}
