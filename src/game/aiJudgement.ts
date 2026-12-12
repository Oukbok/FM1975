// =============================================================================
// URTEILSVERMÖGEN DER KI-VEREINE (Wunsch Pascal 11/2026: „KI-Vereine sollen auch mal falsche
// Entscheidungen treffen – abhängig von der Qualität ihres Managements, Trainerteams und der
// sonstigen Mitarbeiter.“)
// -----------------------------------------------------------------------------
// Je voller KI-Verein drei Werte 0–1 aus seinem Stab (game/staffAi.ts – die Leute passen zum
// Anspruch des Vereins, `aiStaffTarget`):
//   t – Kaderplanung/Transfers/Verträge: Sportdirektor, Sportlicher Leiter (sonst der Cheftrainer)
//   c – Trainer & Aufstellung: Cheftrainer (60 %), Co-Trainer und Analysten (40 %)
//   m – Vereinsführung/Finanzen: Kaufmännischer Leiter, Verwaltung, Sportdirektor
// Gemessen gegen den Ligaschnitt (0,6 = Schnitt, ±8 Eignungspunkte = ±1) – so bleibt die Fehlerquote
// über die Epochen gleich, und es zählt, wer BESSER geführt ist als die Konkurrenz.
// Fehler (je schlechter, desto häufiger/größer; der eigene Verein nie):
//   • Aufstellung: Eignung falsch eingeschätzt (bis ±8 %, je Spieler und Woche fest) – engine/aiJudgeFx.ts
//   • Transfers: Stärke der Kandidaten falsch eingeschätzt (bis ±5), Ablöse überzahlt, Fehleinkäufe aus
//     dem Ausland (game/aiClubs.ts)
//   • Verträge: Verlängerung von Leistungsträgern verschlafen, zu hohe Gehälter (game/aiContracts.ts)
//   • Trainerwahl: der Vorstand greift öfter daneben (game/coachCarousel.ts `pickSuccessor`)
// Täglich neu gebunden (`bindAiJudgement` in processDay), nichts gespeichert.
// =============================================================================
import type { Club } from '../types';
import type { Game } from './state';
import { staffedClubs, staffIndex } from './staffAi';
import { coachAsStaff } from '../engine/staffGen';
import { setLineupJudge } from '../engine/aiJudgeFx';
import { yearOf } from '../engine/economy';
import { isHumanClub } from './humanData';

export interface AiJudge { t: number; c: number; m: number }

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const NEUTRAL: AiJudge = { t: 0.6, c: 0.6, m: 0.6 };

let table: Map<string, AiJudge> = new Map();
let tableDate = '';

/** Modul-Zustand zurücksetzen (game/resetModuleState.ts). */
export function resetAiJudgement(): void { table = new Map(); tableDate = ''; }

function avg(xs: (number | undefined)[]): number | undefined {
  const v = xs.filter((x): x is number => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined;
}

/** Rohwerte (Eignung 1–99) je Verein. */
function rawOf(g: Game, c: Club, year: number, idx: ReturnType<typeof staffIndex>): AiJudge {
  const q: Record<string, number> = {};
  for (const m of idx.get(c.id) ?? []) q[m.roleId] = Math.max(q[m.roleId] ?? 0, m.quality);
  const coach = c.coach ? coachAsStaff(c.coach, year).quality : 63;
  const t = avg([q.sportdirektor, q.sportl_leiter]) ?? coach - 2.5;
  const assist = avg([q.cotrainer, q.spielanalyst, q.videoanalyst, q.gegnerbeobachter]) ?? coach - 2.5;
  const m = avg([q.kaufm_leiter, q.verwaltung, q.sportdirektor]) ?? (t + coach) / 2 - 2.5;
  return { t, c: coach * 0.6 + assist * 0.4, m };
}

/** Tabelle für alle KI-Vereine mit vollem Stab neu rechnen (einmal je Tag) und an die Aufstellung geben. */
export function bindAiJudgement(g: Game): void {
  const date = g.calendar.currentDate;
  if (date === tableDate && table.size) return;
  tableDate = date;
  const year = yearOf(date);
  const idx = staffIndex(g);
  const clubs = staffedClubs(g).filter((c) => !isHumanClub(g, c.id));
  const raw = clubs.map((c) => [c.id, rawOf(g, c, year, idx)] as const);
  const mean = (k: keyof AiJudge) => raw.reduce((a, [, r]) => a + r[k], 0) / Math.max(1, raw.length);
  const mt = mean('t'), mc = mean('c'), mm = mean('m');
  const norm = (v: number, mu: number) => clamp(0.6 + (v - mu) / 20, 0.05, 0.97);
  table = new Map(raw.map(([id, r]) => [id, { t: norm(r.t, mt), c: norm(r.c, mc), m: norm(r.m, mm) }]));
  // Woche als Salz: die Fehleinschätzung bleibt sieben Tage gleich (ein Trainer irrt sich nicht jeden Tag anders).
  const week = Math.floor(Date.parse(date + 'T00:00:00Z') / (7 * 86400000));
  setLineupJudge(new Map([...table].map(([id, j]) => [id, j.c])), String(week));
}

/** Urteilsvermögen eines KI-Vereins (unbekannt/eigener Verein = Schnitt). */
export function aiJudgeOf(g: Game, clubId: string): AiJudge {
  if (isHumanClub(g, clubId)) return { t: 1, c: 1, m: 1 };
  if (tableDate !== g.calendar.currentDate) bindAiJudgement(g);
  return table.get(clubId) ?? NEUTRAL;
}

/** Fester Zufall −1 … 1 je Schlüssel (kein Eingriff in fremde Zufallsfolgen). */
export function judgeNoise(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return ((h >>> 0) / 4294967296) * 2 - 1;
}

/** Wie stark die Stärke eines Kandidaten verschätzt wird (Transfers): bis ±5 bei Urteil 0, ±0,5 bei 1. */
export function scoutedOverall(j: AiJudge, clubId: string, p: { id: string; overall: number }, season: string): number {
  return p.overall + judgeNoise(`ov|${clubId}|${p.id}|${season}`) * (0.5 + 4.5 * (1 - j.t));
}
