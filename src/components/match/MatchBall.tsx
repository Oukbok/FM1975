// =============================================================================
// <MatchBall /> – gezeichneter, glänzender Spielball im Stil der 70er (Telstar:
// schwarze Fünfecke, weiße Sechsecke), undurchsichtig. Wahl Pascal 7.12.2026
// (Mockup 4): wandernder Ball auf der Zeitleiste (klein) und Tore auf der Zeitleiste
// und im Ticker (größer). Kein Linien-Symbol aus iconPaths, weil der Ball deckend
// und glänzend sein soll. Farben über Tokens `--ball-*` (00-base.css).
// =============================================================================
import { useId } from 'react';

const C = 128, R = 104;
/** Fünfeck mit Mittelpunkt (cx, cy), Umkreis r, Drehung rot (rad). */
const pent = (cx: number, cy: number, r: number, rot: number) =>
  Array.from({ length: 5 }, (_, k) => {
    const a = rot + (k * 2 * Math.PI) / 5;
    return `${(cx + r * Math.sin(a)).toFixed(1)},${(cy - r * Math.cos(a)).toFixed(1)}`;
  }).join(' ');
const PENTS = [pent(C, C, 44, 0), ...Array.from({ length: 5 }, (_, k) => {
  const a = Math.PI / 5 + (k * 2 * Math.PI) / 5;
  return pent(C + 120 * Math.sin(a), C - 120 * Math.cos(a), 44, a + Math.PI);
})];
const SEAMS = Array.from({ length: 5 }, (_, k) => {
  const a = (k * 2 * Math.PI) / 5, s = Math.sin(a), c = Math.cos(a);
  return { x1: C + 44 * s, y1: C - 44 * c, x2: C + 86 * s, y2: C - 86 * c };
});

export default function MatchBall({ size = 18, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  const ink = { stopColor: 'var(--ball-ink)' };
  return (
    <svg className={`match-ball ${className ?? ''}`} width={size} height={size} viewBox="0 0 256 256" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`s${id}`} cx="38%" cy="32%" r="75%">
          <stop offset="0" style={{ ...ink, stopOpacity: 0 }} />
          <stop offset="0.62" style={{ ...ink, stopOpacity: 0.04 }} />
          <stop offset="1" style={{ ...ink, stopOpacity: 0.38 }} />
        </radialGradient>
        <radialGradient id={`h${id}`} cx="34%" cy="26%" r="34%">
          <stop offset="0" style={{ stopColor: 'var(--ball-white)', stopOpacity: 0.95 }} />
          <stop offset="1" style={{ stopColor: 'var(--ball-white)', stopOpacity: 0 }} />
        </radialGradient>
        <clipPath id={`c${id}`}><circle cx={C} cy={C} r={R - 1} /></clipPath>
      </defs>
      <circle cx={C} cy={C} r={R} style={{ fill: 'var(--ball-white)' }} />
      <g clipPath={`url(#c${id})`} style={{ fill: 'var(--ball-ink)', stroke: 'var(--ball-ink)' }}>
        {PENTS.map((p, i) => <polygon key={i} points={p} strokeWidth={0} />)}
        {SEAMS.map((l, i) => <line key={i} {...l} strokeWidth={5} />)}
      </g>
      <circle cx={C} cy={C} r={R} fill={`url(#s${id})`} />
      <ellipse cx={96} cy={78} rx={46} ry={34} fill={`url(#h${id})`} />
      <circle cx={C} cy={C} r={R - 1} fill="none" style={{ stroke: 'var(--ball-ink)' }} strokeWidth={9} />
    </svg>
  );
}
