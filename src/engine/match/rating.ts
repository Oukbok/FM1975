// =============================================================================
// SPIELERNOTE 0–10 (Wunsch Pascal 12/2026; ersetzt die Schulnote 1,0–6,0)
// -----------------------------------------------------------------------------
// Jeder Spieler startet bei 5,0. Die Note ist ein laufendes Leistungskonto
// (Punkte S), das über eine sanfte S-Kurve auf 0–10 abgebildet wird:
//     Note = 5 + 5 · tanh(S / GRADE_SPREAD)
// In der Mitte zählt jeder Punkt fast voll, zu den Rändern hin immer weniger –
// 9 ist ein Ausnahmespiel, 10 und 0 kommen nur in absoluten Ausnahmen vor.
//
// Das Konto speist sich aus drei Quellen (alle live, die Note im Textmodus
// bewegt sich also auch, wenn gerade niemand über den Spieler schreibt):
//  1. Szenen (`MPlayer.impact`, gebucht in actions.ts/attack.ts/setpieces.ts):
//     Tore, Vorlagen, Schlüsselpässe, Paraden, vergebene Großchancen, Fehler,
//     Karten, Eigentore, Elfmeter.
//  2. Stille Arbeit (aus den Zählern dieses Spielers): Zweikämpfe und Luftduelle
//     (gewonnen gegen verloren), Ballgewinne/Blocks, Dribblings, Flanken, Pässe
//     gegen die übliche Passquote der Epoche, Schüsse aufs/neben das Tor.
//  3. Mannschaft (anteilig nach Einsatzzeit): Spielstand, Torchancen für und
//     gegen (xG) je Mannschaftsteil, Zu-null für Torwart und Abwehr – und die
//     Tagesform (`MPlayer.day`, dieselbe Konstanz, die auch seine Duelle trägt)
//     samt kleinem Rest an unsichtbarer Arbeit (Laufwege, Stellungsspiel), fest
//     je Spieler und Viertelstunde.
// Kurzeinsätze sammeln weniger Punkte und bleiben deshalb nahe 5.
// Messung der Verteilung: `node scripts/run-ts.mjs tests/gradeBench.ts [spiele]`.
// =============================================================================
import type { MatchSim } from './sim';
import type { MPlayer } from './types';

/** Startwert jedes Spielers und neutrale Note (z. B. ohne Bewertung). */
export const GRADE_START = 5;
/** Breite der S-Kurve: Punkte, bei denen die Note ≈ 8,8 bzw. 1,2 erreicht. */
export const GRADE_SPREAD = 5;

/** Gewicht der Szenenpunkte (`MPlayer.impact`) auf der 0–10-Skala. */
export const SCENE_SCALE = 1.4;

/** Ausgleich je Mannschaftsteil (Punkte bei 90 Minuten). */
const GROUP_BASE: Record<MPlayer['group'], number> = { GK: -0.2, DEF: 0.15, MID: -0.25, ATT: -0.45 };

/** Übliche Passquote der Epoche (gleiche Stufen wie `MatchSim.passStats`). */
export function eraPassAcc(year: number): number {
  return year < 1985 ? 0.69 : year < 1995 ? 0.72 : year < 2005 ? 0.75 : year < 2015 ? 0.78 : 0.8;
}

function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return ((h >>> 0) % 100000) / 100000;
}

/** Gespielte Minuten bis jetzt (live) bzw. bis zum Abpfiff. */
function minsSoFar(sim: MatchSim, m: MPlayer): number {
  const now = Math.min(sim.period >= 3 ? 120 : 90, sim.minute);
  if (!m.started && m.minuteIn === 0 && !m.onPitch && m.minuteOut === null) return 0;
  const end = m.minuteOut ?? now;
  return Math.max(0, end - m.minuteIn);
}

/** Einzelteile des Leistungskontos (für Tests und Erklärungen). */
export interface GradeParts { scenes: number; silent: number; team: number; day: number; total: number }

export function gradeParts(sim: MatchSim, m: MPlayer): GradeParts {
  const t = sim.team(m.side);
  const o = sim.team(m.side === 'home' ? 'away' : 'home');
  const mins = minsSoFar(sim, m);
  const share = Math.min(1, mins / 90);
  const grp = m.group;

  // 2. Stille Arbeit
  const duelW = grp === 'DEF' ? 0.13 : grp === 'MID' ? 0.105 : 0.09;
  let silent = (m.duelsWon - m.duels / 2) * duelW
    + m.tackles * 0.045
    + (m.dribblesOk ?? 0) * 0.075 - ((m.dribbles ?? 0) - (m.dribblesOk ?? 0)) * 0.045
    + (m.crossesOk ?? 0) * 0.09 - ((m.crosses ?? 0) - (m.crossesOk ?? 0)) * 0.03
    + (m.passesOk - m.passes * eraPassAcc(sim.year)) * 0.075;
  const offTarget = Math.max(0, m.shots - m.shotsOnTarget);
  silent += Math.max(0, m.shotsOnTarget - m.goals) * 0.06 - offTarget * 0.05;

  // 3. Mannschaft: Spielstand, Chancen je Mannschaftsteil, Zu-null
  const diff = t.goals - o.goals;
  let team = (Math.max(-4, Math.min(4, diff)) * 0.14 + Math.sign(diff) * 0.22) * share;
  const xgF = t.stats.xg, xgA = o.stats.xg;
  const atkW = grp === 'ATT' ? 0.22 : grp === 'MID' ? 0.12 : grp === 'DEF' ? 0.04 : 0;
  const defW = grp === 'GK' ? 0.12 : grp === 'DEF' ? 0.2 : grp === 'MID' ? 0.1 : 0.03;
  team += (xgF * atkW - xgA * defW) * share;
  // Gegentore (zusätzlich zu den Szenen): vor allem Abwehr und Torwart
  team -= o.goals * (grp === 'GK' ? 0.2 : grp === 'DEF' ? 0.16 : grp === 'MID' ? 0.06 : 0.02) * share;
  if (o.goals === 0) team += (grp === 'GK' ? 0.75 : grp === 'DEF' ? 0.5 : grp === 'MID' ? 0.15 : 0) * share;
  // Ausgleich je Mannschaftsteil, damit jeder Teil im Mittel bei ≈ 5 liegt (Angreifer sammeln mehr Szenenpunkte
  // durch Tore, Torwart und Abwehr verlieren sie durch Gegentore; gemessen mit tests/gradeBench.ts).
  team += GROUP_BASE[grp] * share;

  // Tagesform + unsichtbare Arbeit (fest je Spieler und Viertelstunde)
  let day = ((m.day ?? 1) - 1) * 9 * share;
  const blocks = Math.floor(mins / 15) + (mins % 15 > 0 ? 1 : 0);
  for (let b = 0; b < blocks; b++) {
    const part = b === blocks - 1 && mins % 15 > 0 ? (mins % 15) / 15 : 1;
    const u = hash01(`${sim.seed}|${m.id}|${b}`) + hash01(`${m.id}|${b}|${sim.seed}`) - 1; // Dreieck −1…1
    day += u * 0.32 * part;
  }

  // Szenen sind in „alten“ Punkten gebucht (Schulnote × 0,85); auf die 0–10-Skala gestreckt.
  const scenes = m.impact * SCENE_SCALE;
  return { scenes, silent, team, day, total: scenes + silent + team + day };
}

/** Rohes Leistungskonto → Note 0–10 (eine Nachkommastelle). */
export function gradeFromPoints(s: number): number {
  const g = GRADE_START + 5 * Math.tanh(s / GRADE_SPREAD);
  return Math.max(0, Math.min(10, Math.round(g * 10) / 10));
}

/** Note 0–10 (10 = Weltklasse-Spiel, 5 = Durchschnitt, 0 = Totalausfall), live und zum Abpfiff. */
export function grade(sim: MatchSim, m: MPlayer): number {
  return gradeFromPoints(gradeParts(sim, m).total);
}
