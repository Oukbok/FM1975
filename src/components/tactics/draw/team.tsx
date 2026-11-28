// =============================================================================
// Taktik-Seite, weiße Einzeichnungen: Anweisungen der Mannschaft (Wunsch Pascal:
// „universal, unter jeder möglichen Aufstellung“). Die Zeichen hängen deshalb nur
// an den Anweisungen – drei Angriffsbahnen, Aufbau, Flanken; Pressing-Linie,
// Abwehrlinie, Abseitsfalle, Raumfelder. Nur Manndeckung und der Gegenspieler im
// Fokus zeigen auf Spieler (ohne sie gäbe es dort nichts zu zeigen).
// Maße aus der abgestimmten Vorlage (Feld 578 × 714), umgerechnet auf das Feld.
// =============================================================================
import type { ReactNode } from 'react';
import { OppDot, Stroke, type Lbl } from './bits';
import { type Box, type Pt, type Size, exitPoint, grow, labelWidth, place, r1, unit, xy } from './geo';

/** Schriftgröße der Beschriftungen in Feld-Pixeln (CSS `.tax-lbl`). */
export const LBL = 17.6;
export const lblBox = (text: string, x: number, y: number, align: 'start' | 'middle' | 'end' = 'middle'): Box => {
  const w = labelWidth(text, LBL), h = LBL + 6;
  return { x: align === 'start' ? x : align === 'end' ? x - w : x - w / 2, y: y - h / 2, w, h };
};

export interface TeamDraw { shapes: ReactNode[]; labels: Lbl[] }
export interface BallState { buildup: number; tempo: number; width: number; cross: number }
export interface DefState { pressing: number; line: number; trap: boolean; zone: boolean }
export interface MarkSpot { id: string; c: Pt; card: Box }
export interface FocusSpot { name: string; mode: string; at: Pt; marker: Pt | null }

/** Breite der Flügel- und der Mittelbahn je Stufe „Breite“ (Mitte … Flügel), in Vorlagen-Pixeln. */
const LANES: [number, number][] = [[0, 15], [6, 12], [9, 9], [12, 6], [15, 0]];

function lane(k: string, x: number, y1: number, y2: number, wd: number, chevrons: number, u: number): ReactNode {
  if (wd <= 0) return null;
  const ch = Math.max(5 * u, Math.min(8 * u, wd * 0.75));
  return (
    <g key={k}>
      <path className="tax-lane" strokeWidth={r1(1.4 * u)}
        d={`M${r1(x - wd)} ${r1(y1)}L${r1(x - wd)} ${r1(y2 + wd * 1.2)}L${r1(x)} ${r1(y2 - wd * 0.6)}L${r1(x + wd)} ${r1(y2 + wd * 1.2)}L${r1(x + wd)} ${r1(y1)}z`} />
      {Array.from({ length: chevrons }, (_, i) => {
        const y = y1 - 16 * u - i * 13 * u;
        return <path key={i} className="tax-ln t" strokeWidth={r1(2.4 * u)} d={`M${r1(x - ch)} ${r1(y + ch * 0.8)}L${r1(x)} ${r1(y)}L${r1(x + ch)} ${r1(y + ch * 0.8)}`} />;
      })}
    </g>
  );
}

/** Mit Ball: Bahnen (Breite, Tempo), Aufbau, Flanken. */
export function teamBall(id: string, s: Size, st: BallState): TeamDraw {
  const u = unit(s), X = (v: number) => (v * s.w) / 578, Y = (v: number) => (v * s.h) / 714;
  const W = s.w, mid = W / 2;
  const [fw, cw] = LANES[st.width] ?? LANES[2];
  const shapes: ReactNode[] = [];
  const labels: Lbl[] = [];
  const edge = X(27);
  shapes.push(lane('ll', edge, Y(420), Y(205), fw * u, st.tempo + 1, u), lane('lr', W - edge, Y(420), Y(205), fw * u, st.tempo + 1, u), lane('lc', mid, Y(330), Y(190), cw * u, st.tempo + 1, u));
  // Flanken nur, wenn über außen gespielt wird: gerade = flach, Bogen = hoch
  if (fw > 0) {
    const dash = `${r1(2 * u)} ${r1(6 * u)}`;
    for (const [sx, d, k] of [[edge, 1, 'l'], [W - edge, -1, 'r']] as const) {
      const a = `${r1(sx + d * 6 * u)} ${r1(Y(178))}`;
      if (st.cross <= 1) shapes.push(<Stroke key={`cf${k}`} id={id} w={2.2 * u} dash={dash} tip="s" d={`M${a}L${r1(mid - d * X(78))} ${r1(Y(78))}`} />);
      if (st.cross >= 1) shapes.push(<Stroke key={`ch${k}`} id={id} w={2.2 * u} dash={dash} tip="s" d={`M${a}Q${r1(sx + d * X(70))} ${r1(Y(20))} ${r1(mid - d * X(52))} ${r1(Y(58))}`} />);
    }
    const text = `Flanke ${['flach', 'gemischt', 'hoch'][st.cross] ?? 'gemischt'}`;
    labels.push({ key: 'cross', text, cands: [lblBox(text, X(52), Y(150), 'start'), lblBox(text, W - X(52), Y(150), 'end'), lblBox(text, X(52), Y(196), 'start'), lblBox(text, W - X(52), Y(196), 'end'),
      lblBox(text, X(14), Y(22), 'start'), lblBox(text, W - X(14), Y(22), 'end'), lblBox(text, mid, Y(118)), lblBox(text, mid, Y(150)), lblBox(text, X(52), Y(112), 'start'), lblBox(text, W - X(52), Y(112), 'end'), lblBox(text, mid, Y(196))] });
  }
  // Aufbau: kurze Pässe aus dem Torraum nach außen, langer Ball nach vorn
  const dash = `${r1(7 * u)} ${r1(6 * u)}`;
  if (st.buildup <= 1) for (const d of [-1, 1]) shapes.push(<Stroke key={`bs${d}`} id={id} w={2.2 * u} dash={dash} tip d={`M${r1(mid + d * X(52))} ${r1(Y(640))}L${r1(mid + d * X(140))} ${r1(Y(600))}`} />);
  if (st.buildup >= 1) shapes.push(<Stroke key="bl" id={id} w={2.2 * u} dash={dash} tip d={`M${r1(mid + X(50))} ${r1(Y(655))}Q${r1(W - X(18))} ${r1(Y(520))} ${r1(W - X(72))} ${r1(Y(262))}`} />);
  const text = `Aufbau ${['kurz', 'gemischt', 'lang'][st.buildup] ?? 'kurz'}`;
  labels.push({ key: 'buildup', text, cands: [lblBox(text, mid - X(150), Y(628)), lblBox(text, mid + X(150), Y(628)), lblBox(text, mid - X(150), Y(668)), lblBox(text, mid + X(150), Y(668)), lblBox(text, mid, Y(700)), lblBox(text, mid - X(150), Y(585)), lblBox(text, mid + X(150), Y(585))] });
  return { shapes, labels };
}

const PRESS_Y = [470, 400, 330, 235, 150];
const LINE_Y = [610, 570, 530, 490, 450];

/**
 * Gegen den Ball: Pressing-Linie mit Zone, Abwehrlinie, Abseitsfalle, Deckung, Gegenspieler im Fokus.
 * `markTone(slot)`: zeigt dieser Spieler auf einen Gegenspieler-Punkt? (`t` Manndeckung der Mannschaft,
 * `p` Einzelanweisung des gewählten Spielers, null = nein).
 */
export function teamDef(id: string, s: Size, st: DefState, marks: readonly MarkSpot[], cards: readonly Box[], focus: FocusSpot | null, markTone: (slot: string) => 't' | 'p' | null): TeamDraw {
  const u = unit(s), X = (v: number) => (v * s.w) / 578, Y = (v: number) => (v * s.h) / 714;
  const W = s.w;
  const yl = Y(LINE_Y[st.line] ?? LINE_Y[2]);
  const yp = Math.min(Y(PRESS_Y[st.pressing] ?? PRESS_Y[2]), yl - Y(80));
  const shapes: ReactNode[] = [];
  const labels: Lbl[] = [];
  /**
   * Lagen für eine Beschriftung an einer Linie: zuerst knapp an der Linie (bevorzugte Seite, dann Zwischenlagen –
   * zwischen den Karten ist fast immer Platz), danach schrittweise weiter weg (`dys` in Vorlagen-Pixeln).
   */
  const sweep = (text: string, y0: number, dys: number[], order: ('start' | 'middle' | 'end')[]): Box[] => {
    const out: Box[] = [];
    const ks = order[0] === 'end' ? [0.74, 0.62, 0.38, 0.26, 0.86, 0.14, 0.5] : [0.26, 0.38, 0.62, 0.74, 0.14, 0.86, 0.5];
    for (const dy of dys) {
      const y = y0 + dy * u;
      for (const a of order) out.push(lblBox(text, a === 'start' ? X(14) : a === 'end' ? W - X(14) : W / 2, y, a));
      for (const k of ks) out.push(lblBox(text, W * k, y));
    }
    return out;
  };
  // Pressing: schraffierte Zone darüber, gepunktete Linie, kleine Pfeile nach vorn
  shapes.push(<rect key="hz" x={0} y={0} width={r1(W)} height={r1(yp)} fill={`url(#${id}-hatch)`} />);
  shapes.push(<Stroke key="pl" id={id} w={2.2 * u} dash={`${r1(2 * u)} ${r1(7 * u)}`} d={`M0 ${r1(yp)}L${r1(W)} ${r1(yp)}`} />);
  for (const x of [120, 289, 458]) shapes.push(<Stroke key={`pa${x}`} id={id} w={2.4 * u} tip="s" d={`M${r1(X(x))} ${r1(yp + 26 * u)}L${r1(X(x))} ${r1(yp + 8 * u)}`} />);
  const pt = 'Pressing ab hier';
  labels.push({ key: 'press', text: pt, cands: sweep(pt, yp, [-13, 14, -36, 37, -59, 60], ['start', 'end', 'middle']) });
  // Abwehrlinie
  shapes.push(<Stroke key="dl" id={id} w={2.6 * u} dash={`${r1(12 * u)} ${r1(7 * u)}`} d={`M0 ${r1(yl)}L${r1(W)} ${r1(yl)}`} />);
  labels.push({ key: 'line', text: 'Abwehrlinie', cands: sweep('Abwehrlinie', yl, [14, -13, 37, -36, 60], ['start', 'middle']) });
  if (st.trap) {
    for (const x of [60, 175, 403, 518]) shapes.push(<Stroke key={`ta${x}`} id={id} w={2.2 * u} tip="s" d={`M${r1(X(x))} ${r1(yl - 3 * u)}L${r1(X(x))} ${r1(yl - 22 * u)}`} />);
    labels.push({ key: 'trap', text: 'Abseitsfalle', cands: sweep('Abseitsfalle', yl, [14, -34, 37, -57, 60], ['end', 'middle']) });
  }
  // Deckung: Raum = gestrichelte Felder zwischen den Linien, Mann = Verbindung zum Gegenspieler-Punkt
  const top = yp + 40 * u, bottom = yl - 14 * u;
  if (st.zone) {
    const rows = bottom - top >= Y(150) ? 2 : bottom - top >= 46 * u ? 1 : 0;
    const cw = (W - X(20)) / 4, rh = rows ? (bottom - top) / rows : 0;
    for (let r = 0; r < rows; r++) for (let i = 0; i < 4; i++) {
      shapes.push(<rect key={`z${r}${i}`} className="tax-zone" x={r1(X(10) + i * cw + 3 * u)} y={r1(top + r * rh + 3 * u)} width={r1(cw - 6 * u)} height={r1(rh - 6 * u)} rx={r1(5 * u)} strokeWidth={r1(1.3 * u)} strokeDasharray={`${r1(3 * u)} ${r1(5 * u)}`} />);
    }
    labels.push({ key: 'mark', text: 'Raumdeckung', cands: [...sweep('Raumdeckung', top, [-9, 14, 37], ['end', 'middle', 'start']), ...sweep('Raumdeckung', bottom, [-13, 30], ['end', 'middle'])] });
  }
  const taken: Box[] = [...cards];
  for (const m of marks) {
    const tone = markTone(m.id);
    if (!tone) continue;
    const dot = markDot(s, m, taken, u);
    taken.push(grow({ x: dot.x - 9 * u, y: dot.y - 9 * u, w: 18 * u, h: 18 * u }, 2));
    const from = exitPoint(m.c, dot, m.card);
    shapes.push(<Stroke key={`ml${m.id}`} id={id} tone={tone} w={(tone === 'p' ? 2.6 : 1.6) * u} d={`M${xy(from)}L${xy(dot)}`} />, <OppDot key={`md${m.id}`} c={dot} r={(tone === 'p' ? 7.5 : 6) * u} tone={tone} />);
  }
  if (!st.zone) labels.push({ key: 'mark', text: 'Manndeckung', cands: [...sweep('Manndeckung', yp, [14, 37, 60, 83], ['end', 'middle', 'start']), ...sweep('Manndeckung', yl, [-13, -36], ['end', 'middle'])] });
  if (focus) {
    const c = focus.at, r = 13 * u;
    if (focus.marker) shapes.push(<Stroke key="fl" id={id} w={2.4 * u} d={`M${xy(focus.marker)}L${xy(c)}`} />);
    shapes.push(
      <g key="fx">
        <circle cx={r1(c.x)} cy={r1(c.y)} r={r1(r)} className="tax-dot t big" strokeWidth={r1(2.4 * u)} />
        <path className="tax-ln t" strokeWidth={r1(2.4 * u)} d={`M${r1(c.x - 19 * u)} ${r1(c.y)}h${r1(12 * u)}M${r1(c.x + 7 * u)} ${r1(c.y)}h${r1(12 * u)}M${r1(c.x)} ${r1(c.y - 19 * u)}v${r1(12 * u)}M${r1(c.x)} ${r1(c.y + 7 * u)}v${r1(12 * u)}`} />
      </g>,
    );
    const ringOf = (text: string): Box[] => {
      const ring: Box[] = [];
      for (const dy of [32, -32, 54, -54, 0, 78, -78, 102, -102]) for (const dx of [0, 70, -70, 140, -140]) {
        if (dy === 0) { if (dx > 0) ring.push(lblBox(text, c.x + 24 * u, c.y, 'start')); else if (dx < 0) ring.push(lblBox(text, c.x - 24 * u, c.y, 'end')); continue; }
        ring.push(lblBox(text, c.x + dx * u, c.y + dy * u));
      }
      return ring;
    };
    const text = `${focus.name} · ${focus.mode}`;
    // zuerst platzieren: der Name gehört unmittelbar an das Fadenkreuz
    labels.unshift({ key: 'focus', text, cands: ringOf(text), short: { text: focus.name, cands: ringOf(focus.name) } });
  }
  return { shapes, labels };
}

/** Freie Stelle für den Gegenspieler-Punkt eines Manndeckers: schräg vor ihm, sonst seitlich. */
export function markDot(s: Size, m: MarkSpot, blocked: readonly Box[], u: number): Pt {
  const { card } = m;
  const dx = card.w / 2 + 12 * u, up = card.y - 4 * u, r = 9 * u;
  const inward = m.c.x <= s.w / 2 ? 1 : -1;
  const cands: Pt[] = [
    { x: m.c.x + inward * dx, y: up }, { x: m.c.x - inward * dx, y: up },
    { x: m.c.x + inward * (dx + 10 * u), y: card.y + card.h * 0.35 }, { x: m.c.x - inward * (dx + 10 * u), y: card.y + card.h * 0.35 },
    { x: m.c.x + inward * dx * 0.5, y: card.y - 16 * u }, { x: m.c.x - inward * dx * 0.5, y: card.y - 16 * u },
  ];
  const i = place(s, cands.map((c) => ({ x: c.x - r, y: c.y - r, w: 2 * r, h: 2 * r })), blocked);
  return cands[i];
}
