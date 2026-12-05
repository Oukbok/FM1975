// =============================================================================
// Merkmale (Wunsch Pascal 12/2026, Konzept „Spielerwerte und Positionen“ Abschnitt 8;
// Doku docs/systems/players.md › Teil 4a)
// -----------------------------------------------------------------------------
// Sichtbare Kurzbeschreibungen eines Spielers („Gierig“, „Edeljoker“, „Vorzeigeprofi“ …).
// Sie werden NICHT gespeichert, sondern immer aus vorhandenen Werten abgeleitet:
// Persona (engine/persona.ts), Charakter (`development`), Persönlichkeits-Attribute,
// Vielseitigkeit (engine/positionSkill.ts) und der Spieler-ID. Ändert sich ein Wert
// (Bewertungsrunde, Vorbild), ändert sich das Merkmal mit – es gibt kein zweites System.
// Höchstens drei je Spieler (wichtigste zuerst), etwa 30 % haben keins.
// Wirkungen: siehe `TRAIT_EFFECTS` in der Doku; die Stellen im Code lesen `hasTrait`.
// =============================================================================
import type { Player } from '../types';
import { personaOf } from './persona';
import { versatilityOf } from './positionSkill';

export type TraitKey =
  | 'gierig' | 'genuegsam' | 'legionaer' | 'vereinstreu' | 'identifikationsfigur' | 'heimatverbunden' | 'karrierist' | 'familienmensch'
  | 'grossesSpiel' | 'trainingsweltmeister' | 'kaempfer' | 'schoenwetter' | 'edeljoker' | 'mentalitaetsmonster' | 'spezialist' | 'allrounder' | 'standardspezialist'
  | 'hitzkopf' | 'lebemann' | 'vorzeigeprofi' | 'mentor' | 'unruhestifter' | 'sprachtalent' | 'medienliebling';

export const MAX_TRAITS = 3;

function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

/** Spielzeiten am Stück beim aktuellen Verein (aus den Karrierestationen). */
export function seasonsAtClub(p: Player): number {
  const st = p.history?.stations;
  if (!st?.length) return 0;
  let n = 0;
  for (let i = st.length - 1; i >= 0 && st[i].clubId === p.clubId; i--) n++;
  return n;
}

/** Bilanz beim aktuellen Verein (Spielzeiten am Stück, Einsätze, Tore, Notenschnitt 0–10) aus den Karrierestationen. */
export interface ClubMerit { seasons: number; apps: number; goals: number; rating: number; seasonList: string[] }
export function clubMerit(p: Player): ClubMerit {
  const st = p.history?.stations ?? [];
  const m: ClubMerit = { seasons: 0, apps: 0, goals: 0, rating: 0, seasonList: [] };
  let rs = 0;
  for (let i = st.length - 1; i >= 0 && st[i].clubId === p.clubId; i--) {
    m.seasons++; m.apps += st[i].appearances; m.goals += st[i].goals; rs += (st[i].averageRating || 0) * st[i].appearances; m.seasonList.push(st[i].season);
  }
  m.rating = m.apps ? rs / m.apps : 0;
  return m;
}

/** Mindestens 150 Pflichtspiele für den Verein – darunter wird niemand zum Publikumsliebling. */
export const MERIT_MIN_APPS = 150;
/**
 * Besondere Leistung für den Verein (Wunsch Pascal 12/2026: nicht jeder, der lange bleibt, wird Liebling):
 * Notenschnitt ≥ 5,9 (etwa die besten 15 % der Stammspieler), ≥ 60 Tore oder ≥ 300 Einsätze (Rekordspieler).
 * Kapitän und Titel prüft game/rivalryGame.ts zusätzlich (brauchen den Spielstand).
 */
export function meritReasons(m: ClubMerit): string[] {
  if (m.apps < MERIT_MIN_APPS) return [];
  const r: string[] = [];
  if (m.rating >= 5.9) r.push('starke Leistungen');
  if (m.goals >= 60) r.push(`${m.goals} Tore`);
  if (m.apps >= 300) r.push(`${m.apps} Einsätze`);
  return r;
}

/** Edeljoker: Zufall aus der ID, eher Angreifer. */
function isJoker(p: Player): boolean {
  const pos = p.naturalPosition;
  const share = pos === 'MS' || pos === 'HS' || pos === 'RA' || pos === 'LA' ? 0.09 : pos === 'OM' || pos === 'RM' || pos === 'LM' ? 0.04 : 0.01;
  return hash01(`${p.id}|joker`) < share;
}

/**
 * Alle Bedingungen in Reihenfolge der Wichtigkeit (die ersten drei erfüllten werden gezeigt).
 * Schwellen so, dass etwa 30 % der Spieler keins haben (`tests/traits-test.ts`).
 */
const RULES: [TraitKey, (p: Player) => boolean][] = [
  ['identifikationsfigur', (p) => personaOf(p).loyalitaet >= 80 && seasonsAtClub(p) >= 8 && meritReasons(clubMerit(p)).length > 0],
  ['vorzeigeprofi', (p) => (p.development?.professionalism ?? 50) >= 80],
  ['hitzkopf', (p) => p.attributes.aggression >= 72 && (p.development?.professionalism ?? 50) < 45],
  ['mentalitaetsmonster', (p) => (p.attributes.leadership ?? 50) >= 72 && (p.development?.bigMatchTemperament ?? 55) >= 80],
  ['edeljoker', isJoker],
  ['standardspezialist', (p) => Math.max(p.attributes.freeKicks ?? 0, p.attributes.corners ?? 0, p.attributes.penalties ?? 0) >= 80],
  ['mentor', (p) => p.age >= 30 && (p.attributes.leadership ?? 50) >= 66 && (p.development?.professionalism ?? 50) >= 62],
  ['unruhestifter', (p) => personaOf(p).loyalitaet <= 30 && (p.development?.ambition ?? 50) >= 65 && (p.attributes.leadership ?? 50) >= 60],
  ['lebemann', (p) => (p.development?.professionalism ?? 50) < 45 && personaOf(p).rampenlicht >= 68],
  ['gierig', (p) => personaOf(p).geld >= 76],
  ['genuegsam', (p) => personaOf(p).geld <= 22],
  ['vereinstreu', (p) => personaOf(p).loyalitaet >= 76],
  ['legionaer', (p) => personaOf(p).abenteuer >= 70 && personaOf(p).loyalitaet <= 42],
  ['karrierist', (p) => (p.development?.ambition ?? 50) >= 78],
  ['grossesSpiel', (p) => (p.development?.bigMatchTemperament ?? 55) >= 88],
  ['trainingsweltmeister', (p) => (p.development?.professionalism ?? 50) >= 64 && (p.development?.bigMatchTemperament ?? 55) < 45],
  ['kaempfer', (p) => (p.attributes.workRate ?? 50) >= 76 && p.attributes.aggression >= 70],
  ['schoenwetter', (p) => (p.attributes.flair ?? 50) >= 70 && (p.attributes.workRate ?? 50) < 48],
  ['heimatverbunden', (p) => personaOf(p).heimat >= 77],
  ['familienmensch', (p) => personaOf(p).familie >= 72 && p.age >= 26],
  ['medienliebling', (p) => personaOf(p).rampenlicht >= 80],
  ['sprachtalent', (p) => (p.development?.adaptability ?? 50) >= 78],
  ['allrounder', (p) => versatilityOf(p) === 'allrounder'],
  ['spezialist', (p) => versatilityOf(p) === 'spezialist'],
];

/** Gegensätze: das erste gewinnt (z. B. Vereinstreu schließt Legionär aus). */
const EXCLUDES: Partial<Record<TraitKey, TraitKey[]>> = {
  identifikationsfigur: ['vereinstreu', 'legionaer'],
  vereinstreu: ['legionaer', 'unruhestifter'],
  gierig: ['genuegsam'],
  vorzeigeprofi: ['lebemann', 'trainingsweltmeister'],
  mentalitaetsmonster: ['grossesSpiel'],
};

const cache = new WeakMap<Player, { key: string; list: TraitKey[] }>();
const sig = (p: Player) => {
  const d = p.development, a = p.attributes, pe = p.persona;
  return `${p.age}|${p.clubId}|${p.history?.stations?.length ?? 0}|${d?.professionalism}|${d?.ambition}|${d?.adaptability}|${d?.bigMatchTemperament}|${a.leadership}|${a.aggression}|${a.workRate}|${a.flair}|${a.freeKicks}|${a.corners}|${a.penalties}|${pe?.geld}|${pe?.loyalitaet}`;
};

/** Merkmale eines Spielers (höchstens drei, wichtigste zuerst). */
export function traitsOf(p: Player): TraitKey[] {
  const key = sig(p);
  const hit = cache.get(p);
  if (hit && hit.key === key) return hit.list;
  const out: TraitKey[] = [];
  const blocked = new Set<TraitKey>();
  for (const [k, test] of RULES) {
    if (out.length >= MAX_TRAITS) break;
    if (blocked.has(k) || !test(p)) continue;
    out.push(k);
    for (const x of EXCLUDES[k] ?? []) blocked.add(x);
  }
  cache.set(p, { key, list: out });
  return out;
}

export const hasTrait = (p: Player, k: TraitKey): boolean => traitsOf(p).includes(k);

/** Reha-Schritt je Tag: Vorzeigeprofis ziehen die Reha durch – etwa jeder siebte Tag zählt doppelt (≈ 15 % schneller). */
export function rehabStep(p: Player): number {
  return p.injury && p.injury.daysRemaining > 1 && p.injury.daysRemaining % 7 === 0 && hasTrait(p, 'vorzeigeprofi') ? 2 : 1;
}
