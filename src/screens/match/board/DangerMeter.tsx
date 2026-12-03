// =============================================================================
// Chancen-Spielfeld im Kopf des Textmodus (Wunsch Pascal 12/2026, Mockup 6
// „TV-Perspektive“): ein Spielfeld schräg von der Tribüne gesehen. Heim spielt
// nach rechts, Gast nach links. Jede Angriffshälfte hat drei Zonen – Aufbau
// (Grün), gefährlich (Gelb), Strafraum/Großchance (Rot) –, die sich während
// einer Szene nacheinander füllen und danach wieder leeren. Farben unabhängig
// von den Vereinsfarben (Tokens --chance-1…3). Stufe aus Line.danger.
// =============================================================================
import type { Side } from '../../../engine/match/types';
import type { Line } from '../../../data/ticker/narrator';

export function DangerMeter({ line, homeName, awayName }: { line: Line | null; homeName: string; awayName: string; colors?: [string, string] }) {
  return <MeterCells lvl={line?.danger ?? 0} side={line?.side} homeName={homeName} awayName={awayName} />;
}

// Feldmaße im SVG (gestauchtes Feld 105 × 68 m) und Zonengrenzen als Anteil der Feldlänge
// für einen Angriff nach rechts: Mittellinie, ~35 m vor dem Tor, Strafraumgrenze, Torlinie.
const W = 380, H = 92;
const Z = [0.5, 0.68, 0.843, 1];
const BOX_W = W * 0.157, BOX_H = H * 0.593, SIX_W = W * 0.052, SIX_H = H * 0.27, CIRCLE = H * 0.2;
const STRIPES = 10;

function zone(side: Side, i: number) {
  const a = side === 'away' ? W * (1 - Z[i]) : W * Z[i];
  const b = side === 'away' ? W * (1 - Z[i + 1]) : W * Z[i + 1];
  return { x: Math.min(a, b), w: Math.abs(b - a) };
}

/** Reines Spielfeld (auch für die Hallen-Show): Stufe 0–3 Richtung Heim (nach rechts) / Gast (nach links). */
export function MeterCells({ lvl: raw, side: rawSide, homeName, awayName }: { lvl: number; side?: Side; homeName: string; awayName: string; colors?: [string, string] }) {
  const lvl = rawSide ? raw : 0;
  const side: Side | undefined = lvl ? rawSide : undefined;
  const word = !lvl || !side ? 'Ruhige Phase' : `${side === 'home' ? homeName : awayName}: ${lvl === 3 ? 'Großchance' : lvl === 2 ? 'gefährlich' : 'im Aufbau'}`;
  return (
    <div className={`tm-meter ${side ?? 'calm'} lvl-${lvl}`} role="meter" aria-valuemin={0} aria-valuemax={3} aria-valuenow={lvl} aria-label={word}>
      <div className="tm-pitch">
        <svg viewBox={`-8 -2 ${W + 16} ${H + 4}`} aria-hidden>
          {Array.from({ length: STRIPES }, (_, i) => (
            <rect key={i} className={`tm-pg ${i % 2 ? 'a' : 'b'}`} x={(W / STRIPES) * i} y={0} width={W / STRIPES + 0.5} height={H} />
          ))}
          {(['home', 'away'] as const).map((s) => [0, 1, 2].map((i) => {
            const { x, w } = zone(s, i);
            const lit = side === s && i < lvl;
            return <rect key={`${s}${i}`} className={`tm-pz z${i + 1} ${lit ? (i === lvl - 1 ? 'lit cur' : 'lit') : ''}`} x={x} y={0} width={w} height={H} />;
          }))}
          <g className="tm-pl">
            <rect x={0.9} y={0.9} width={W - 1.8} height={H - 1.8} rx={2} />
            <line x1={W / 2} y1={0} x2={W / 2} y2={H} />
            <ellipse cx={W / 2} cy={H / 2} rx={CIRCLE * 0.85} ry={CIRCLE} />
            <rect x={0} y={(H - BOX_H) / 2} width={BOX_W} height={BOX_H} />
            <rect x={0} y={(H - SIX_H) / 2} width={SIX_W} height={SIX_H} />
            <rect x={W - BOX_W} y={(H - BOX_H) / 2} width={BOX_W} height={BOX_H} />
            <rect x={W - SIX_W} y={(H - SIX_H) / 2} width={SIX_W} height={SIX_H} />
          </g>
          <circle className="tm-pspot" cx={W / 2} cy={H / 2} r={2} />
          <rect className={`tm-pgoal ${side === 'away' && lvl === 3 ? 'on' : ''}`} x={-6} y={H * 0.42} width={5} height={H * 0.16} rx={1} />
          <rect className={`tm-pgoal ${side === 'home' && lvl === 3 ? 'on' : ''}`} x={W + 1} y={H * 0.42} width={5} height={H * 0.16} rx={1} />
        </svg>
      </div>
      <div className="tm-meter-word">{word}</div>
    </div>
  );
}
