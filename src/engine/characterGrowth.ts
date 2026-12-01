// =============================================================================
// Charakter-Entwicklung junger Spieler (Wunsch Pascal 12/2026; Doku docs/systems/players.md › Teil 4b)
// -----------------------------------------------------------------------------
// Grundsatz: Charakterwerte ändern sich nur mit Grund und nur an zwei Stellen –
//  1. in der Bewertungsrunde (`applyCharacterRound`, Zeile in der Bewertung + Profil-Protokoll),
//  2. durch Ereignisse mit Nachricht in der Zentrale (engine/randomEvents.ts u. a.).
// Hebel (monatlich gesammelt in `development.charPend`, `monthlyCharacter`):
//  - Mentor (optional, Rechtsklick „Mentor zuweisen“, `Player.mentorId`): der Junge nähert sich dem
//    Charakter seines Mentors an – in beide Richtungen. Δ = (Mentor − Junge) × 0,012 × Prägbarkeit ×
//    Nähe × Gewicht des Werts (Professionalität/Ehrgeiz × 1,2, Konstanz/Nervenstärke × 0,6).
//    Vorzeigeprofi als Mentor: Professionalität × 2; Merkmal Mentor: × 1,3 auf alles.
//  - Jugendtrainer (nur eigener Verein, Spieler bis 19): zieht die Professionalität langsam zu einem
//    Zielwert aus seinem Niveau (höchstens etwa „hoch“) – nie darüber, daher nicht inflationär.
// Prägbarkeit nach Alter: bis 17 = 1,0 · 18–19 = 0,7 · 20–21 = 0,4 · ab 22 = 0.
// Grenzen: höchstens ±25 je Wert über die ganze Jugend (`charShift`), je Runde höchstens eine Stufe.
// =============================================================================
import type { Player } from '../types';
import type { StaffMember } from './staffPeople';
import { CHARACTER_KEYS, CHARACTER_LABEL, LEVEL_WORDS, levelOf, type CharacterKey } from '../data/characterWords';
import { POSITION_GROUPS } from '../types';
import { hasTrait } from './playerTraits';
import { positionRelation } from './positionSkill';
import type { RatingReason } from './devLog';

export const MENTOR_MAX_AGE = 21;
export const MENTOR_MIN_YOUNG = 15;
export const MENTOR_MIN_AGE = 24;
export const MAX_SHIFT = 25;
const KEY_W: Record<CharacterKey, number> = { professionalism: 1.2, ambition: 1.2, adaptability: 1, consistency: 0.6, bigMatchTemperament: 0.6 };

export function imprintability(age: number): number {
  return age < MENTOR_MIN_YOUNG ? 0 : age <= 17 ? 1 : age <= 19 ? 0.7 : age <= 21 ? 0.4 : 0;
}

const val = (p: Player, k: CharacterKey): number => (p.development?.[k] as number | undefined) ?? 50;

/** Nähe zwischen Mentor und Jungem: verwandte Position und gleicher Mannschaftsteil helfen. */
export function mentorNearness(young: Player, mentor: Player): number {
  const rel = positionRelation(young, mentor.naturalPosition, young.naturalPosition);
  const group = POSITION_GROUPS[young.naturalPosition] === POSITION_GROUPS[mentor.naturalPosition] ? 1.1 : 1;
  return (0.8 + 0.4 * rel) * group;
}

/** Monatliche Prägung durch den Mentor je Wert (positiv = steigt). */
export function mentorPull(young: Player, mentor: Player): Record<CharacterKey, number> {
  const imp = imprintability(young.age) * mentorNearness(young, mentor) * (hasTrait(mentor, 'mentor') ? 1.3 : 1);
  const out = {} as Record<CharacterKey, number>;
  for (const k of CHARACTER_KEYS) {
    const twice = k === 'professionalism' && hasTrait(mentor, 'vorzeigeprofi') ? 2 : 1;
    out[k] = (val(mentor, k) - val(young, k)) * 0.012 * imp * KEY_W[k] * twice;
  }
  return out;
}

export interface MentorFit {
  /** Eignung 0–100 (Charakter, Position, Ansehen). */
  score: number;
  /** Was der Junge lernt (+) bzw. sich abschaut (−), stärkste zuerst. */
  learns: { k: CharacterKey; dir: 1 | -1 }[];
  /** Positionsnähe in Worten. */
  position: string;
}

/** Eignung eines Mentors für einen jungen Spieler (Anzeige im Fenster „Mentor zuweisen“). */
export function mentorFit(young: Player, mentor: Player): MentorFit {
  const pull = mentorPull(young, mentor);
  // Was er lernt: deutliche Unterschiede (unabhängig vom Alter – das Alter bestimmt nur das Tempo).
  const gap = (k: CharacterKey) => (val(mentor, k) - val(young, k)) * KEY_W[k];
  const learns = CHARACTER_KEYS
    .filter((k) => Math.abs(gap(k)) >= 10)
    .sort((a, b) => Math.abs(gap(b)) - Math.abs(gap(a)))
    .map((k) => ({ k, dir: (gap(k) > 0 ? 1 : -1) as 1 | -1 }));
  const gain = CHARACTER_KEYS.reduce((s, k) => s + gap(k) * (k === 'professionalism' || k === 'ambition' ? 1.4 : 1), 0) / 10;
  const rel = positionRelation(young, mentor.naturalPosition, young.naturalPosition);
  const lead = mentor.attributes.leadership ?? 50;
  const score = Math.round(Math.max(0, Math.min(100, 50 + gain * 3.5 + rel * 15 + (lead - 55) * 0.4 + (hasTrait(mentor, 'mentor') ? 10 : 0) - (hasTrait(mentor, 'lebemann') || hasTrait(mentor, 'hitzkopf') ? 15 : 0))));
  const position = rel >= 0.99 ? 'gleiche Position' : rel >= 0.6 ? 'verwandte Position' : rel >= 0.35 ? 'ähnlicher Bereich' : 'andere Position';
  return { score, learns, position };
}

/** Wie viele Junge ein Spieler als Mentor betreuen kann (Merkmal Mentor: drei, sonst einer). */
export const mentorCapacity = (mentor: Player): number => (hasTrait(mentor, 'mentor') ? 3 : 1);

/** Bestes Niveau der eigenen Jugendtrainer (ohne: 35). */
export function youthCoachLevel(staff: StaffMember[] | undefined, level: (m: StaffMember) => number): number {
  const ys = (staff ?? []).filter((m) => m.roleId === 'jugendtrainer');
  return ys.length ? Math.max(...ys.map(level)) : 35;
}

/** Zielwert der Professionalität, zu dem der Jugendtrainer hinzieht (Niveau 80 → 68, nie über 72). */
export const youthCoachTarget = (coachLevel: number): number => Math.min(72, 40 + coachLevel * 0.35);

function addPend(p: Player, k: CharacterKey, d: number, src: string): void {
  if (!d) return;
  const dev = p.development;
  const pend = dev.charPend ?? (dev.charPend = {});
  const before = pend[k] ?? 0;
  pend[k] = Math.round((before + d) * 1000) / 1000;
  const srcs = dev.charSrc ?? (dev.charSrc = {});
  // Grund = wer in dieselbe Richtung am meisten beiträgt
  if (!srcs[k] || Math.abs(d) >= 0.3 || Math.sign(before) !== Math.sign(d)) srcs[k] = src;
}

/** Monatliche Prägung eines jungen Spielers (Mentor + Jugendtrainer). */
export function monthlyCharacterFor(p: Player, mentor: Player | undefined, coachLevel: number | null): void {
  if (!p.development || imprintability(p.age) <= 0) return;
  if (mentor) {
    const pull = mentorPull(p, mentor);
    for (const k of CHARACTER_KEYS) addPend(p, k, pull[k], `Mentor ${mentor.lastName}`);
  }
  if (coachLevel != null && p.age <= 19) {
    const target = youthCoachTarget(coachLevel);
    const prof = val(p, 'professionalism');
    if (prof < target) addPend(p, 'professionalism', (target - prof) * 0.012 * imprintability(p.age), 'Jugendtrainer');
  }
}

export interface CharChange { k: CharacterKey; old: number; now: number; src: string }

/**
 * In der Bewertungsrunde: gesammelte Prägung anwenden (ganze Punkte, Grenze ±25, höchstens eine Stufe
 * je Runde). Gibt die Änderungen zurück; Rest bleibt für die nächste Runde stehen.
 */
export function applyCharacterRound(p: Player): CharChange[] {
  const dev = p.development;
  const pend = dev?.charPend;
  if (!pend) return [];
  const out: CharChange[] = [];
  for (const k of CHARACTER_KEYS) {
    const raw = pend[k] ?? 0;
    let d = Math.trunc(raw);
    if (!d) continue;
    const shift = dev.charShift?.[k] ?? 0;
    d = Math.max(-MAX_SHIFT - shift, Math.min(MAX_SHIFT - shift, d));
    const old = val(p, k);
    let now = Math.max(1, Math.min(99, old + d));
    // höchstens eine Stufe je Runde
    const lo = levelOf(old);
    if (Math.abs(levelOf(now) - lo) > 1) {
      while (Math.abs(levelOf(now) - lo) > 1) now -= Math.sign(d);
    }
    // Grenze erreicht (±25, 1/99): der Rest verfällt; sonst bleibt der Bruchteil für die nächste Runde.
    if (now === old) { delete pend[k]; continue; }
    const rest = Math.round((raw - (now - old)) * 1000) / 1000;
    if (Math.abs(rest) < 1e-3) delete pend[k]; else pend[k] = rest;
    (dev[k] as number) = now;
    (dev.charShift ??= {})[k] = shift + (now - old);
    out.push({ k, old, now, src: dev.charSrc?.[k] ?? '' });
  }
  if (!Object.keys(pend).length) { delete dev.charPend; delete dev.charSrc; }
  return out;
}

/** Zeile für die Bewertung (ohne Zahlen – Charakter nur in Stufen). */
export function charChangeText(c: CharChange): string {
  const up = c.now > c.old;
  const lvl = levelOf(c.now) !== levelOf(c.old) ? ` – jetzt ${LEVEL_WORDS[levelOf(c.now) - 1]}` : '';
  return `${CHARACTER_LABEL[c.k]} ${up ? 'steigt' : 'sinkt'}${lvl}${c.src ? ` (${c.src})` : ''}`;
}

export const charReasons = (cs: CharChange[]): RatingReason[] => cs.map((c) => ({ k: 'charakter', v: 0, text: charChangeText(c) }));
