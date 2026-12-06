// =============================================================================
// WERTE NACH ALTER BEIM ERZEUGEN (Wunsch Pascal 12/2026: Startwerte passend zu Talent
// und Alter, dieselben Alterskurven wie im laufenden Spiel)
// -----------------------------------------------------------------------------
// Ein Profi, der älter als 21 erzeugt wird (Spielstart, Weltspieler, Nachrücker,
// Starspieler mitten in der Karriere), bekommt seine Werte über einen kurzen
// Laufbahn-Vorlauf: Werte mit 20, danach je Lebensjahr dieselben drei Schritte wie
// in den Bewertungsrunden (klein/mittel/groß):
//   • `naturalDrift` – positionsfremde Werte folgen dem Alter,
//   • `matureShift`  – ab 25 gibt der Körper ab, der Kopf legt zu (gleiche Stärke),
//   • `applyOverallChange` – Wachstum nach den Gründen der Aufwertung, Abbau zuerst
//     bei Tempo und Kraft (engine/attributeAging.ts).
// Die Stärke folgt dabei der Alterskurve des Spiels (engine/ageCurve.ts `expectedStrength`)
// und endet genau bei der Zielstärke. Ergebnis: Junge sind körperlich vorn, Ältere haben
// Tempo verloren und Spielverständnis gewonnen – so, wie es das Spiel selbst erzeugt.
// Zufall ausschließlich über `rng` (Weltspieler müssen bei jedem Aufbau gleich aussehen).
// =============================================================================
import type { AttributeKey, Player, PlayerAttributes } from '../types';
import { positionSuitability, weightsFor } from './positions';
import { matureShift, naturalDrift } from './attributeAging';
import { applyOverallChange, refreshOverall } from './development';
import { attrCap } from './attrCaps';
import { expectedStrength } from './ageCurve';
import { longevity, maturity } from './talent';

/** Alter, mit dem der Vorlauf beginnt; bis zu diesem Alter + 1 entstehen die Werte direkt. */
export const SHAPE_FROM = 20;
/** Anteile der drei Bewertungsrunden einer Saison (engine/development.ts PAYOUT_SHARE). */
const ROUNDS = [0.5, 0.7, 1];
/**
 * Anteil von `matureShift` im Vorlauf: Im Spiel gleichen Wachstumsrunden auf dem Höhepunkt einen Teil
 * des Tauschs Körper → Kopf wieder aus. Gemessen mit `npm run test:agecurve` (Profis 20–21 laufen 13 Jahre
 * durch das Spiel und werden im selben Alter mit derselben Stärke neu erzeugt, 1980 und 2005): mit 0,6 liegt
 * „Körper − Kopf“ im Mittel über alle Alter 0–1,5 Punkte auseinander (1980 ≈ 0, 2005 ≈ 1–1,5) (1 → bis 3 zu kopflastig).
 */
const MATURE_SCALE = 0.6;
/** Persönlichkeit und Laufbahn bleiben, wie sie erzeugt wurden. */
const KEEP: AttributeKey[] = ['experience', 'fitness', 'workRate', 'leadership', 'aggression'];

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Langlebigkeit für den Vorlauf: Wer mit über 30 noch als Profi erzeugt wird, gehört zu
 * denen, die lange durchhalten (bei fest eingestellter Körperuhr gilt sie unverändert).
 */
function survivorLongevity(p: Player): number {
  const l = longevity(p);
  return p.development.clock ? l : Math.max(l, clamp((p.age - 29) * 0.15, 0, 0.8));
}

/** Stärke-Pfad: Zielstärke heute, davor nach der Alterskurve (relativ zum heutigen Punkt der Kurve). */
export function careerPath(p: Player, year: number): (age: number) => number {
  const A = p.age, target = p.overall;
  const o = { maturity: maturity(p), longevity: survivorLongevity(p), gk: p.naturalPosition === 'TW' };
  const share = (a: number) => expectedStrength(100, a, { ...o, year: year - (A - a) });
  const now = share(A);
  return (a: number) => Math.round(clamp(target * share(a) / now, 20, 99));
}

/**
 * Werte eines frisch erzeugten Profis nach seinem Alter formen (siehe Kopf). `make` erzeugt
 * die Werte mit 20 (engine/playerFactory.ts `makePositionAttributes`). Ändert die Stärke nicht.
 * Rückgabe: ob geformt wurde (bis 21 entstehen die Werte direkt).
 */
export function shapeByCareer(p: Player, year: number, rng: () => number, make: (strength: number, age: number) => PlayerAttributes): boolean {
  const A = p.age, target = p.overall;
  if (A <= SHAPE_FROM + 1) return false;
  const d = p.development;
  const path = careerPath(p, year);
  let peak = target;
  for (let a = SHAPE_FROM; a <= A; a++) peak = Math.max(peak, path(a));
  // Für den Vorlauf zählt das Potenzial mindestens bis zum Höhepunkt (sonst deckeln die Werte darunter).
  const pot0 = d.basePotential, potA0 = d.potentialAbility;
  d.basePotential = Math.max(pot0 ?? target, peak + 1);
  d.potentialAbility = d.basePotential;
  const keep = Object.fromEntries(KEEP.map((k) => [k, p.attributes[k]])) as Partial<PlayerAttributes>;
  p.attributes = { ...make(path(SHAPE_FROM), SHAPE_FROM), ...keep };
  delete d.peakOverall;
  p.age = SHAPE_FROM;
  refreshOverall(p);
  const pos = p.naturalPosition;
  const w = weightsFor(pos) as Partial<Record<AttributeKey, number>>;
  const keys = Object.keys(w) as AttributeKey[];
  const weighted = new Set(keys.filter((k) => (w[k] ?? 0) > 0));
  const drive = clamp(((d.professionalism ?? 50) + (p.attributes.workRate ?? 50)) / 200, 0, 1);
  const strength = () => positionSuitability(p, pos);
  const cap = (k: AttributeKey) => attrCap(p, k, d.basePotential!);
  for (let a = SHAPE_FROM + 1; a <= A; a++) {
    p.age = a;
    for (const sc of ROUNDS) {
      naturalDrift(p, weighted, sc, drive, rng);
      matureShift(p, keys, w, sc * MATURE_SCALE, strength, rng, cap);
    }
    applyOverallChange(p, path(a) - p.overall, rng);
  }
  p.age = A;
  if (p.overall !== target) applyOverallChange(p, target - p.overall, rng);
  d.basePotential = pot0;
  d.potentialAbility = potA0;
  refreshOverall(p);
  return true;
}
