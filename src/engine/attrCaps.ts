// =============================================================================
// Paradewerte, Wertedeckel und Punktkosten (Wunsch Pascal 12/2026, Konzept
// „Spielerwerte und Positionen“ Abschnitt 4.4/6.3; Doku docs/systems/players.md)
// -----------------------------------------------------------------------------
// Ziel: Mehr als eine 99 ist eine Ausnahme. Drei Hebel in der Aufwertung
// (engine/development.ts `applyOverallChange`):
//  1. Paradewerte: jeder Spieler hat 0–2 Werte, in denen er herausragen darf (nur
//     diese erreichen 99). Fest beim ersten Gebrauch aus der ID und den besten
//     Kernwerten seiner Stammposition, danach im Spielstand (`Player.paradeAttrs`);
//     Starspieler aus dem Datensatz können sie vorgeben (Editor › Ausnahmetalente).
//  2. Persönlicher Deckel der übrigen Werte: Potenzial + 4, höchstens 95.
//  3. Professionalität deckelt Einzelwerte und Stärke (weiche Wand: oberhalb kommt
//     nur ein Fünftel der Aufwertung an). Ausnahme „Straßenfußballer“: ein Paradewert
//     in Kreativität oder Dribbling darf trotz geringerer Professionalität bis 97.
//  4. Steigende Kosten je Punkt: hohe Werte werden seltener gewählt, die Entwicklung
//     verteilt sich von selbst breiter.
// Bestehende Werte werden nie gesenkt – die Deckel bremsen nur weiteres Wachstum.
// =============================================================================
import type { AttributeKey, Player } from '../types';
import { weightsFor } from './positions';
import { levelOf } from '../data/characterWords';

const FIELD_SKIP = new Set<AttributeKey>(['fitness', 'experience', 'leadership', 'workRate', 'aggression']);

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

/** Stufe der Professionalität 0 (sehr niedrig) … 4 (sehr hoch), dieselben Stufen wie im Charakter-Reiter. */
export function profTier(prof: number | undefined): 0 | 1 | 2 | 3 | 4 {
  return (levelOf(prof ?? 50) - 1) as 0 | 1 | 2 | 3 | 4;
}

/** Höchster Einzelwert je Professionalitätsstufe. */
export const PROF_ATTR_CAP = [88, 91, 95, 99, 99] as const;
/** Höchste Stärke je Professionalitätsstufe (99 = kein Deckel). */
export const PROF_OVR_CAP = [82, 86, 89, 92, 99] as const;
/** Deckel der Nicht-Paradewerte: Potenzial + 4, höchstens 95. */
export const PLAIN_CAP_MAX = 95;

/**
 * Paradewerte eines Spielers (0–2). Beim ersten Aufruf festgelegt: 10 % keinen, 60 % einen,
 * 30 % zwei – die höchsten Kernwerte seiner Stammposition (bei Gleichstand nach Gewicht).
 * Torhüter wählen aus den Torwartwerten. Danach fest im Spielstand.
 */
export function paradeAttrsOf(p: Player): AttributeKey[] {
  if (p.paradeAttrs) return p.paradeAttrs;
  const r = hash(`parade|${p.id}`);
  const n = r < 0.1 ? 0 : r < 0.7 ? 1 : 2;
  const w = weightsFor(p.naturalPosition) as Partial<Record<AttributeKey, number>>;
  const core = (Object.keys(w) as AttributeKey[])
    .filter((k) => (w[k] ?? 0) > 0 && !FIELD_SKIP.has(k))
    .sort((a, b) => (w[b] ?? 0) - (w[a] ?? 0))
    .slice(0, 5)
    .sort((a, b) => (p.attributes[b] ?? 0) - (p.attributes[a] ?? 0) || (w[b] ?? 0) - (w[a] ?? 0));
  p.paradeAttrs = core.slice(0, n);
  return p.paradeAttrs;
}

/** Höchstwert, bis zu dem ein Wert in Aufwertungen wachsen kann (nie unter dem heutigen Wert). */
export function attrCap(p: Player, k: AttributeKey, potential: number): number {
  const tier = profTier(p.development?.professionalism);
  const parade = paradeAttrsOf(p).includes(k);
  let cap: number = PROF_ATTR_CAP[tier];
  if (parade) {
    // Paradewerte dürfen ab mittlerer Professionalität bis 99 (sonst gäbe es praktisch keine 99).
    if (tier >= 2) cap = 99;
    else if (k === 'flair' || k === 'dribbling') cap = Math.max(cap, 97);
  } else {
    cap = Math.min(cap, PLAIN_CAP_MAX, Math.round(potential) + 4);
  }
  return Math.max(cap, p.attributes[k] ?? 0);
}

/** Kosten eines Punkts je nach heutigem Wert (1 bis 74 … 7 ab 95). */
export function pointCost(v: number): number {
  return v < 75 ? 1 : v < 85 ? 1.5 : v < 90 ? 2.5 : v < 95 ? 4 : 7;
}

/** Weiche Wand der Professionalität für die Stärke: oberhalb des Deckels nur noch 20 % Tempo. */
export function profOverallFactor(p: Player): number {
  const cap = PROF_OVR_CAP[profTier(p.development?.professionalism)];
  return p.overall >= cap ? 0.2 : 1;
}
