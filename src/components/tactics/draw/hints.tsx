// =============================================================================
// Taktik-Seite, Hinweisebene „Co-Trainer erkennt“ (Wahl Pascal 12/2026, Mockup 8):
// Das Spiel liest die Anweisungen zusammen mit den Werten der eigenen Startelf und
// markiert höchstens drei Stellen auf dem Feld – grün = passt, rot = Risiko. Jede
// Stelle hat eine Nummer; der Kasten unten rechts erklärt sie in einem Satz.
// Nur Regeln, keine Zufälle: dieselbe Taktik mit denselben Spielern ergibt dieselben
// Hinweise. Lagen in Prozent wie die Formations-Slots (y 0 = gegnerisches Tor).
// =============================================================================
import type { ReactNode } from 'react';
import type { Player, Position } from '../../../types';
import type { FormationSlot } from '../../../data/formations';
import { type Box, type Size, at, r1, unit } from './geo';

export type HintTone = 'g' | 'r';
export interface Hint { tone: HintTone; text: string; /** Fläche in Prozent des Felds. */ zone: { x: number; y: number; w: number; h: number } }

export interface HintIn {
  phase: 'ball' | 'gegen';
  slots: readonly FormationSlot[];
  players: Record<string, Player>;
  map: Record<string, string | undefined>;
  /** Stufen der Anweisungen (instructionState(...).i). */
  st: { style: number; buildup: number; tempo: number; width: number; cross: number; pressing: number; line: number };
}

const FRONT: Position[] = ['MS', 'HS', 'LA', 'RA', 'LM', 'RM', 'OM'];
const STRIKER: Position[] = ['MS', 'HS'];
const around = (x: number, y: number, w = 22, h = 16) => ({ x: Math.max(1, Math.min(99 - w, x - w / 2)), y: Math.max(1, Math.min(99 - h, y - h / 2)), w, h });

/** Höchstens drei Hinweise: zuerst die Risiken, dann was gut passt. */
export function coachHints({ phase, slots, players, map, st }: HintIn): Hint[] {
  const xi = slots.map((s) => ({ s, p: players[map[s.id] ?? ''] })).filter((x): x is { s: FormationSlot; p: Player } => !!x.p);
  const of = (pos: Position[]) => xi.filter((x) => pos.includes(x.s.position));
  const best = <T,>(arr: T[], f: (x: T) => number) => arr.reduce<T | undefined>((b, x) => (b === undefined || f(x) > f(b) ? x : b), undefined);
  const worst = <T,>(arr: T[], f: (x: T) => number) => best(arr, (x) => -f(x));
  const a = (x: { p: Player }) => x.p.attributes;
  const red: Hint[] = [], green: Hint[] = [];

  if (phase === 'ball') {
    // Lange Bälle: schnellster Angreifer
    const fast = best(of(FRONT), (x) => a(x).speed);
    if (st.buildup >= 1 && fast) {
      if (a(fast).speed >= 75) green.push({ tone: 'g', text: `Lange Bälle auf ${fast.p.lastName} passen: Schnelligkeit ${a(fast).speed}.`, zone: around(fast.s.x, fast.s.y - 8) });
      else if (st.buildup === 2 && a(fast).speed < 65) red.push({ tone: 'r', text: 'Aufbau lang, aber vorne ist keiner schnell genug für den langen Ball.', zone: around(50, 22, 40, 14) });
    }
    // Flanken: Kopfballspieler im Sturm
    if (st.width >= 1) {
      const head = best(of(STRIKER), (x) => a(x).heading + (x.p.height - 180) / 2);
      if (head && (a(head).heading >= 75 || head.p.height >= 188)) green.push({ tone: 'g', text: `${head.p.lastName} gewinnt Flanken im Strafraum: Kopfball ${a(head).heading}.`, zone: around(50, 12, 36, 12) });
      else if (st.cross === 2) red.push({ tone: 'r', text: 'Hohe Flanken, aber im Sturm fehlt ein kopfballstarker Spieler.', zone: around(50, 12, 36, 12) });
    }
    // Aufbau kurz: unsicherer Innenverteidiger
    const iv = worst(of(['IV', 'LIB']), (x) => a(x).passing);
    if (st.buildup === 0 && iv && a(iv).passing < 55) red.push({ tone: 'r', text: `Kurzer Aufbau, aber ${iv.p.lastName} ist am Ball unsicher: Passspiel ${a(iv).passing}.`, zone: around(iv.s.x, iv.s.y) });
    // Offensiv: Raum hinter dem aufrückenden Außenverteidiger
    if (st.style === 2) {
      const fb = worst(of(['LV', 'RV']), (x) => {
        const side = x.s.x < 50 ? -1 : 1;
        const cover = worst(of(['IV', 'LIB']).filter((y) => Math.sign(y.s.x - 50) === side || Math.abs(y.s.x - 50) < 3), (y) => a(y).speed);
        return cover ? a(cover).speed : 99;
      });
      if (fb) {
        const side = fb.s.x < 50 ? -1 : 1;
        const cover = worst(of(['IV', 'LIB']).filter((y) => Math.sign(y.s.x - 50) === side || Math.abs(y.s.x - 50) < 3), (y) => a(y).speed);
        if (cover && a(cover).speed < 68) red.push({ tone: 'r', text: `Rückt ${fb.p.lastName} auf, ist der Raum hinter ihm frei. ${cover.p.lastName} ist dort zu langsam.`, zone: around(fb.s.x, fb.s.y - 13, 20, 12) });
      }
    }
    // Tempo hoch: Passspiel der Mannschaft
    const pass = xi.length ? xi.reduce((m, x) => m + a(x).passing, 0) / xi.length : 99;
    if (st.tempo >= 3 && pass < 60) red.push({ tone: 'r', text: `Hohes Tempo, aber das Passspiel der Elf ist zu ungenau (im Schnitt ${Math.round(pass)}).`, zone: around(50, 42, 36, 14) });
  } else {
    // Hohe Linie: langsamster Innenverteidiger
    const slow = worst(of(['IV', 'LIB']), (x) => a(x).speed);
    if (st.line >= 3 && slow && a(slow).speed < 65) red.push({ tone: 'r', text: `Hohe Abwehrlinie, aber ${slow.p.lastName} ist zu langsam für den Raum dahinter.`, zone: around(50, 84, 44, 10) });
    if (st.line <= 1 && slow && a(slow).speed < 60) green.push({ tone: 'g', text: `Die tiefe Linie schützt ${slow.p.lastName}: wenig Raum hinter der Abwehr.`, zone: around(50, 84, 44, 10) });
    // Pressing: Kraft und Laufbereitschaft vorn
    const front = of(FRONT);
    if (st.pressing >= 3 && front.length) {
      const tired = worst(front, (x) => a(x).stamina);
      const work = front.reduce((m, x) => m + a(x).workRate, 0) / front.length;
      if (tired && a(tired).stamina < 62) red.push({ tone: 'r', text: `Hohes Pressing kostet Kraft: ${tired.p.lastName} hält das nicht 90 Minuten durch.`, zone: around(tired.s.x, tired.s.y) });
      else if (work >= 72) green.push({ tone: 'g', text: 'Die Angreifer laufen gern an: das hohe Pressing passt zu ihnen.', zone: around(50, 24, 60, 12) });
    }
  }
  return [...red.slice(0, 2), ...green].slice(0, 3);
}

/** Flächen und Nummern auf dem Feld (SVG, unter den Karten). */
export function hintShapes(s: Size, hints: readonly Hint[]): ReactNode[] {
  const u = unit(s);
  return hints.map((h, i) => {
    const p = at(s, h.zone.x, h.zone.y), q = at(s, h.zone.x + h.zone.w, h.zone.y + h.zone.h);
    return (
      <g key={`hint${i}`}>
        <rect className={`tax-hint-z ${h.tone}`} x={r1(p.x)} y={r1(p.y)} width={r1(q.x - p.x)} height={r1(q.y - p.y)} rx={r1(6 * u)} strokeWidth={r1(1.5 * u)} strokeDasharray={`${r1(6 * u)} ${r1(5 * u)}`} />
      </g>
    );
  });
}

/** Lage der Nummer: obere linke Ecke der Fläche (Pixel). */
export const hintPin = (s: Size, h: Hint) => at(s, h.zone.x, h.zone.y);

/** Platz, den der Erklär-Kasten unten rechts belegt (für die Beschriftungen). */
export const hintBox = (s: Size, n: number): Box => ({ x: s.w - 330, y: s.h - (52 + n * 50), w: 330, h: 52 + n * 50 });
