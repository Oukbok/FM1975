// =============================================================================
// Beginn der ersten Station in der Historie eines Spielers (Wunsch Pascal 12/2026:
// Spielerprofil › Historie zeigt auch bei der ersten Station, ab wann er dort spielte).
// Quelle in dieser Reihenfolge:
//   1. `Player.clubSince` (Datensatz: Starspieler „Im Startverein seit“),
//   2. ohne Wechsel: Eintritt in den jetzigen Verein wie in der Harmonie
//      (engine/harmony.ts `joinedDay`: Jugendeintritt, Jahrgang der Neulinge, sonst erzeugt),
//   3. mit Wechseln: vor dem ersten Wechsel – erzeugt aus Alter und Zufall (je Spieler fest):
//      ein bis acht Jahre vor dem Wechsel, frühestens mit 17 (Jugendspieler mit 15).
// Nichts wird gespeichert – bestehende Spielstände bekommen so ohne Umstellung feste,
// glaubwürdige Daten; der Editor überschreibt sie über `clubSince`.
// =============================================================================
import type { Player } from '../types';
import { dayNo, isoOfDay, joinedDay } from '../engine/harmony';
import { hash01 } from '../engine/transferMarket';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Erste Station seit (ISO); `t0` = Beginn der Aufzeichnung (Harmonie), `today` = Spieldatum. */
export function firstClubSince(p: Player, today: string, t0?: number): string {
  if (p.clubSince) return p.clubSince;
  const tr = [...(p.history?.transfers ?? [])].sort((a, b) => a.date.localeCompare(b.date));
  const t = dayNo(today);
  if (!tr.length) return isoOfDay(Math.min(t, joinedDay(p, t0 ?? t)));
  const end = tr[0].date;
  const endY = Number(end.slice(0, 4));
  const born = Number(p.dateOfBirth.slice(0, 4)) || endY - 22;
  const age = endY - born;
  const years = 1 + Math.floor(hash01(`csince|${p.id}`) * clamp(age - 18, 1, 8));
  let y = Math.max(endY - years, born + (age <= 18 ? 15 : 17));
  if (`${y}-07-01` >= end) y = Math.min(y, endY - 1);
  return `${y}-07-01`;
}
