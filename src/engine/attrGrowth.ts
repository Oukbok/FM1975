// =============================================================================
// Aufwertung nach Gründen (Wunsch Pascal 12/2026): Welche Werte eine Aufwertung
// trifft, hängt an nachvollziehbaren Gründen – die Bewertungsrunde zeigt sie an
// („Kopfball +1 – Training“). Gründe je Punkt:
//   training  Trainingsschwerpunkt (Akkumulator `attributeProgress` aus dem Wochentraining)
//   spiele    Einsätze auf einer Position (`posMinutes` seit der letzten Bewertung):
//             Werte, die dort zählen, wachsen mit
//   alter     Alterskurve (jung Tempo und Kraft, später Kopf; engine/attributeAging.ts)
//   rest      kleiner Rest, gleichmäßig über die Werte der Position
// Gewählt wird je Punkt nach Gewicht × Gründe × Luft bis zum Deckel / Punktkosten
// (engine/attrCaps.ts) – nicht mehr „höchstes Gewicht zuerst“. Dadurch verteilt
// sich die Entwicklung breiter, und 99er bleiben Paradewerten vorbehalten.
// =============================================================================
import type { AttributeKey, Player, Position } from '../types';
import { weightsFor } from './positions';
import { growthMul } from './attributeAging';
import { attrCap, paradeAttrsOf, pointCost } from './attrCaps';

export type GainWhy = 'training' | 'spiele' | 'alter' | 'rest';
export interface AttrGain { k: AttributeKey; d: number; why: GainWhy; pos?: Position }

/** Zug des Trainingsschwerpunkts bei der Wahl des Werts (1 + TRAIN_PULL × Anteil). */
export const TRAIN_PULL = 2;

/** Mindestminuten auf einer Position, damit sie als Grund zählt. */
const MIN_MINUTES = 270;

interface Driver { train: number; play: number; playPos?: Position; age: number }

/** Gründe für einen Wert: Anteile 0 … ~1 (Training/Spiele) bzw. Alterskurve. */
function driversFor(p: Player, k: AttributeKey, accMax: number, play: [Position, number][]): Driver {
  const acc = p.development.attributeProgress ?? {};
  const train = accMax >= 0.5 ? (acc[k] ?? 0) / accMax : 0;
  let best = 0; let playPos: Position | undefined;
  let sum = 0;
  for (const [pos, share] of play) {
    const w = (weightsFor(pos) as Partial<Record<AttributeKey, number>>)[k] ?? 0;
    const rel = w >= 2 ? 1 : w > 0 ? 0.5 : 0;
    const c = share * rel;
    sum += c;
    if (c > best) { best = c; playPos = pos; }
  }
  return { train, play: sum, playPos, age: growthMul(k, p.age) };
}

/** Einsatzanteile je Position seit der letzten Bewertung (nur Positionen mit genug Minuten). */
function playShares(p: Player): [Position, number][] {
  const m = p.development.posMinutes ?? {};
  const total = Object.values(m).reduce((a, v) => a + (v ?? 0), 0);
  if (total < MIN_MINUTES) return [];
  return (Object.entries(m) as [Position, number][])
    .filter(([, v]) => v >= MIN_MINUTES * 0.5)
    .map(([pos, v]) => [pos, v / total]);
}

/** Hauptgrund für einen Punkt (für die Anzeige). */
function mainWhy(d: Driver): GainWhy {
  const t = d.train * 1.0, s = d.play * 0.9, a = Math.max(0, d.age - 1) * 0.8;
  const m = Math.max(t, s, a);
  if (m < 0.3) return 'rest';
  return m === t ? 'training' : m === s ? 'spiele' : 'alter';
}

/**
 * Wählt den nächsten Wert für +1. `keys`/`w` = Werte der Stammposition mit Gewicht.
 * Gibt null zurück, wenn kein Wert mehr wachsen kann.
 */
export function pickGrowthKey(p: Player, keys: AttributeKey[], w: Partial<Record<AttributeKey, number>>, potential: number, rnd: () => number = Math.random, done: AttrGain[] = []): { k: AttributeKey; why: GainWhy; pos?: Position } | null {
  // Schon in dieser Runde gewachsene Werte: jeder weitere Punkt dort ist unwahrscheinlicher (breitere Entwicklung).
  const taken = new Map<AttributeKey, number>();
  for (const g of done) taken.set(g.k, (taken.get(g.k) ?? 0) + g.d);
  const acc = p.development.attributeProgress ?? {};
  const accMax = Math.max(0, ...keys.map((k) => acc[k] ?? 0));
  const play = playShares(p);
  const parade = paradeAttrsOf(p);
  let best: { k: AttributeKey; s: number; d: Driver } | null = null;
  for (const k of keys) {
    const v = p.attributes[k] ?? 0;
    const cap = attrCap(p, k, potential);
    if (v >= cap || v >= 99) continue;
    const d = driversFor(p, k, accMax, play);
    if (d.age <= 0) continue;
    const room = Math.min(1, (cap - v) / 12);
    // Training zählt am stärksten (Wunsch Pascal: gezielt trainierte Werte wachsen sichtbar): bis 3-fach.
    const s = (w[k] ?? 1) * d.age * (1 + TRAIN_PULL * d.train) * (1 + 0.8 * d.play) * room * (0.75 + 0.5 * rnd()) / pointCost(v)
      // Paradewerte: hier liegt sein Talent – sie wachsen bevorzugt und machen den Spielertyp sichtbar.
      * (parade.includes(k) ? 1.8 : 1)
      * Math.pow(0.55, taken.get(k) ?? 0);
    if (!best || s > best.s) best = { k, s, d };
  }
  if (!best) return null;
  const why = mainWhy(best.d);
  return { k: best.k, why, pos: why === 'spiele' ? best.d.playPos : undefined };
}

/** Punkte zusammenfassen: je Wert eine Zeile mit dem häufigsten Grund. */
export function mergeGains(list: AttrGain[]): AttrGain[] {
  const by = new Map<AttributeKey, { d: number; why: Map<string, number>; first: AttrGain }>();
  for (const g of list) {
    const e = by.get(g.k) ?? { d: 0, why: new Map(), first: g };
    e.d += g.d;
    const key = `${g.why}|${g.pos ?? ''}`;
    e.why.set(key, (e.why.get(key) ?? 0) + 1);
    by.set(g.k, e);
  }
  return [...by.entries()].map(([k, e]) => {
    const [why, pos] = [...e.why.entries()].sort((a, b) => b[1] - a[1])[0][0].split('|');
    return { k, d: e.d, why: why as GainWhy, pos: (pos || undefined) as Position | undefined };
  }).sort((a, b) => b.d - a.d);
}

/** Einsatzminuten je Position verbuchen (für den Grund „Spiele“). */
export function notePosMinutes(p: Player, pos: Position, minutes: number): void {
  if (minutes <= 0 || !p.development) return;
  const m = (p.development.posMinutes ??= {});
  m[pos] = Math.round((m[pos] ?? 0) + minutes);
}
