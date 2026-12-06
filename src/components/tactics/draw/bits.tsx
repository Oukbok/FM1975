// =============================================================================
// Taktik-Seite, Einzeichnungen: Bausteine der SVG-Ebene (Wunsch Pascal: Weiß =
// Anweisungen der Mannschaft, Orange = gewählter Spieler, Grün = Harmonie).
// Farben über Klassen (`t` Mannschaft, `p` Spieler; Tokens --tac-* in 00-base.css),
// CSS `.tax-ln*` in 28-tactics.css. Jede Linie liegt auf einer dunklen Unterlage,
// damit sie auf dem Rasen und über anderen Linien lesbar bleibt.
// =============================================================================
import type { ReactNode } from 'react';
import { type Box, type Pt, r1, wavyPath } from './geo';

export type Tone = 't' | 'p';
/** Beschriftung für die Ebene über Karten und Linien: erste freie Lage aus `cands` gewinnt. */
export interface Lbl { key: string; text: string; cands: Box[]; tone?: Tone; /** Kürzere Fassung, falls die lange nirgends frei steht. */ short?: { text: string; cands: Box[] } }
/** Kleines Zeichen in der Legende des gewählten Spielers. */
export type Sign = 'run' | 'pass' | 'dribble' | 'shot' | 'press' | 'mark';
export const SIGN_LABEL: Record<Sign, string> = { run: 'Laufweg', pass: 'Pass', dribble: 'Dribbling', shot: 'Fernschuss', press: 'Anlaufen', mark: 'Deckt Mann' };

/** Pfeilspitzen und Schraffur; `id` trennt mehrere Felder auf einer Seite. */
export function Defs({ id }: { id: string }) {
  const tip = (name: string, tone: Tone, s = 1) => (
    <marker id={`${id}-${name}`} viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth={5 * s} markerHeight={5 * s} orient="auto-start-reverse">
      <path d="M1 1.2L9 5L1 8.8z" className={`tax-fill ${tone}`} />
    </marker>
  );
  return (
    <defs>
      {tip('at', 't')}{tip('ats', 't', 0.8)}{tip('ap', 'p')}
      <pattern id={`${id}-hatch`} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="12" className="tax-hatch" />
      </pattern>
    </defs>
  );
}

/** Linie mit Unterlage; `tip` = Pfeilspitze (`s` = kleine weiße). */
export function Stroke({ id, d, tone = 't', w, dash, tip, tipStart, casing = true, k, pid }: {
  id: string; d: string; tone?: Tone; w: number; dash?: string; tip?: boolean | 's'; casing?: boolean; k?: string;
  /** Spitze am Anfang (Pfad rückwärts gezeichnet, damit Schrift am Pfad lesbar bleibt). */ tipStart?: boolean;
  /** id des Pfads für Schrift am Weg (`<textPath>`). */ pid?: string;
}): ReactNode {
  const mk = `url(#${id}-${tone === 'p' ? 'ap' : tip === 's' ? 'ats' : 'at'})`;
  const end = tip ? mk : undefined;
  return (
    <g key={k}>
      {casing && <path d={d} className="tax-case" strokeWidth={r1(w + 3)} strokeDasharray={dash} />}
      <path id={pid} d={d} className={`tax-ln ${tone}`} strokeWidth={r1(w)} strokeDasharray={dash} markerEnd={end} markerStart={tipStart ? mk : undefined} />
    </g>
  );
}

/** Wellenlinie (Dribbling). */
export function Wavy({ id, a, b, w, u, k }: { id: string; a: Pt; b: Pt; w: number; u: number; k?: string }): ReactNode {
  return <Stroke key={k} id={id} d={wavyPath(a, b, 5.5 * u, 12 * u)} tone="p" w={w} />;
}

/** Doppelpfeil (Fernschuss): zwei parallele Striche mit einer Spitze. */
export function DoubleArrow({ a, b, w, u, tone = 'p', k }: { a: Pt; b: Pt; w: number; u: number; tone?: Tone; k?: string }): ReactNode {
  const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const ux = (b.x - a.x) / L, uy = (b.y - a.y) / L;
  const off = 1.3 * w, head = 4.2 * w, wing = 3.2 * w;
  const nx = -uy * off, ny = ux * off;
  const e = { x: b.x - ux * head, y: b.y - uy * head };
  const seg = (sx: number, sy: number) => `M${r1(a.x + sx)} ${r1(a.y + sy)}L${r1(e.x + sx)} ${r1(e.y + sy)}`;
  const d = `${seg(nx, ny)}${seg(-nx, -ny)}`;
  const tri = `M${r1(b.x)} ${r1(b.y)}L${r1(e.x - uy * wing)} ${r1(e.y + ux * wing)}L${r1(e.x + uy * wing)} ${r1(e.y - ux * wing)}z`;
  return (
    <g key={k}>
      <path d={d} className="tax-case" strokeWidth={r1(w + 2 + u)} />
      <path d={tri} className="tax-case-fill" strokeWidth={r1(2 * u)} />
      <path d={d} className={`tax-ln ${tone}`} strokeWidth={r1(w)} />
      <path d={tri} className={`tax-fill ${tone}`} />
    </g>
  );
}

/** Gegenspieler-Punkt (Manndeckung). */
export function OppDot({ c, r, tone = 't', k }: { c: Pt; r: number; tone?: Tone; k?: string }): ReactNode {
  return <circle key={k} cx={r1(c.x)} cy={r1(c.y)} r={r1(r)} className={`tax-dot ${tone}`} strokeWidth={r1(r * 0.28)} />;
}

/** Kleines Zeichen für die Legende (26 × 10). */
export function SignGlyph({ sign }: { sign: Sign }) {
  const head = <path d="M18 1.5l7 3.5-7 3.5z" className="tax-fill p" />;
  return (
    <svg className="tax-sign" width="34" height="13" viewBox="0 0 26 10" aria-hidden="true">
      {sign === 'run' || sign === 'press' ? <><path d="M1 5h19" className="tax-ln p" strokeWidth="2.4" />{head}</>
        : sign === 'pass' ? <><path d="M1 5h19" className="tax-ln p" strokeWidth="2.4" strokeDasharray="4 3.5" />{head}</>
        : sign === 'dribble' ? <path d="M1 5q3-6 6 0t6 0 6 0 6 0" className="tax-ln p" strokeWidth="2.2" />
        : sign === 'shot' ? <><path d="M1 3h17M1 7h17" className="tax-ln p" strokeWidth="1.8" /><path d="M17 .5l8 4.5-8 4.5z" className="tax-fill p" /></>
        : <><path d="M1 5h15" className="tax-ln p" strokeWidth="2" /><circle cx="20.5" cy="5" r="3.6" className="tax-dot p" strokeWidth="1.6" /></>}
    </svg>
  );
}
