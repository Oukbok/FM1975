// =============================================================================
// EINZELANWEISUNGEN UND GEGENSPIELER IM FOKUS (Wunsch Pascal: „jedem Spieler
// detailliertere Anweisungen geben“, „einen Spieler des kommenden Gegners besonders
// decken oder hart angehen“) – reine Regeln, ohne Match-Engine:
//  - neun Anweisungen je Spieler (`Tactics.playerInstr`: Slot → −1 / 0 / +1), fehlender
//    Wert = Vorgabe der Rolle (`ROLE_INSTR`) bzw. Normal; der Nutzer überschreibt die Vorgabe.
//  - je Position die zulässigen Anweisungen (`instrKeysFor`), Sperren nach Epoche (`instrLock`).
//  - Zuordnung der Deckung: direkter Gegenspieler eines Manndeckers (`directOpponent`) und
//    der Bewacher für den Gegenspieler im Fokus (`focusMarker`) – beides nach Position.
// Wirkung im Spiel: engine/match/instr.ts. Modell für die Oberfläche: components/tactics/playerInstructions.ts.
// =============================================================================
import type { OppFocus, Player, PlayerInstr, PlayerInstrKey, Position, Tactics } from '../types';
import { baseRole, ROLE_BY_ID, type RoleId } from './tacticRoles';

export const INSTR_KEYS: PlayerInstrKey[] = ['pa', 'dr', 'sh', 'ls', 'ru', 'po', 'pr', 'tk', 'mk'];
/** Mitspielender Torwart als Einzelanweisung: wie die Rolle erst mit der Rückpassregel. */
export const GK_PLAY_FROM = 1992;

const ALL: PlayerInstrKey[] = INSTR_KEYS;
const NO_MARK: PlayerInstrKey[] = ['pa', 'dr', 'sh', 'ls', 'ru', 'po', 'pr', 'tk'];
const ALLOWED: Record<Position, PlayerInstrKey[]> = {
  TW: ['pa', 'po'],
  LIB: ['pa', 'dr', 'ls', 'po', 'pr', 'tk', 'mk'],
  IV: ['pa', 'dr', 'ls', 'po', 'pr', 'tk', 'mk'],
  RV: ['pa', 'dr', 'ls', 'ru', 'po', 'pr', 'tk', 'mk'], LV: ['pa', 'dr', 'ls', 'ru', 'po', 'pr', 'tk', 'mk'],
  DM: ALL, ZM: ALL, RM: ALL, LM: ALL, OM: ALL,
  RA: NO_MARK, LA: NO_MARK, HS: NO_MARK, MS: NO_MARK,
};
/** Zulässige Einzelanweisungen einer Position (Torwart: nur Passspiel und Position). */
export const instrKeysFor = (pos: Position): PlayerInstrKey[] => ALLOWED[pos] ?? NO_MARK;

/** Sperrgrund für einen Wert (null = wählbar). */
export function instrLock(key: PlayerInstrKey, v: number, pos: Position, year: number): string | null {
  if (!instrKeysFor(pos).includes(key)) return 'Für diese Position nicht sinnvoll.';
  if (key === 'mk' && v < 0) return 'Deckung kennt nur Raum oder Mann.';
  if (pos === 'TW' && key === 'po' && v > 0 && year < GK_PLAY_FROM) return `Der mitspielende Torwart kommt mit der Rückpassregel (ab ${GK_PLAY_FROM}).`;
  return null;
}

/**
 * Vorgaben der Rollen (sparsam; KI-Vereine setzen Einzelanweisungen nur darüber). Auswahl so, dass die Balance der
 * Epochen bleibt (gemessen mit `MODE=era node scripts/matchbench.mjs`): keine Vorgaben für „Schüsse“ und „Zweikampf“ (sie verschieben Schüsse bzw. Fouls und Karten der ganzen Liga).
 */
export const ROLE_INSTR: Record<RoleId, PlayerInstr> = {
  tw_mit: { po: 1 },
  lib_frei: { po: 1 },
  iv_mann: { mk: 1 },
  av_def: { po: -1 },
  av_off: { ru: 1 },
  zm_spiel: { pa: 1 },
  zm_wasser: { po: -1 },
  om_spiel: { pa: 1 },
  om_schatten: { ru: 1 },
  fl_dribbler: { dr: 1 },
  fl_inv: { ls: 1 },
  ms_konter: { ru: 1 },
  // Neue Rollen (12/2026)
  sch: { ru: 1 },
  dm_abk: { po: -1 },
  zm_box: { ru: 1 },
  zm_halb: { ru: 1 },
  am_def: { po: -1 },
  om_press: { pr: 1 },
  raum: { ru: 1 },
  ms_f9: { pa: 1 },
  ms_press: { pr: 1 },
};

/** Fertige Anweisungen eines Spielers: alle neun Werte (0 = Normal). */
export interface Instr { pa: number; dr: number; sh: number; ls: number; ru: number; po: number; pr: number; tk: number; mk: number }

/**
 * Anweisungen, wie sie die Engine rechnet: Vorgabe der Rolle, darüber die Wahl des Nutzers (auch 0 = Normal),
 * gefiltert nach Position und Epoche. `null` = alles Normal (kein Eingriff in die Engine).
 */
export function resolveInstr(user: PlayerInstr | undefined, roleId: RoleId | undefined, pos: Position, year: number): Instr | null {
  const def = roleId ? ROLE_INSTR[roleId] : undefined;
  if (!user && !def) return null;
  let out: Instr | null = null;
  for (const k of instrKeysFor(pos)) {
    const v = user?.[k] ?? def?.[k] ?? 0;
    if (!v || instrLock(k, v, pos, year)) continue;
    (out ??= { pa: 0, dr: 0, sh: 0, ls: 0, ru: 0, po: 0, pr: 0, tk: 0, mk: 0 })[k] = v > 0 ? 1 : -1;
  }
  return out;
}

/** Wert einer Anweisung für die Anzeige (Slot einer Taktik, mit Rollen-Vorgabe; gesperrte Werte = Normal). */
export function instrValue(t: Tactics, slotId: string, pos: Position, year: number, key: PlayerInstrKey): number {
  const role = t.roles?.[slotId];
  const r = role && ROLE_BY_ID[role]?.positions.includes(pos) ? role : baseRole(pos).id;
  return resolveInstr(t.playerInstr?.[slotId], r, pos, year)?.[key] ?? 0;
}

/** Energieverbrauch aus den Einzelanweisungen (Faktor; Anlaufen ±, Läufe, freie Rolle, Dribblings; Manndeckung: `markerDrain`). */
export function instrDrain(i: Instr | null | undefined, gk = false): number {
  if (!i || gk) return 1;
  return (1 + (i.pr > 0 ? 0.1 : i.pr < 0 ? -0.08 : 0)) * (1 + 0.03 * i.po) * (1 + (i.ru > 0 ? 0.04 : i.ru < 0 ? -0.02 : 0)) * (1 + (i.dr > 0 ? 0.02 : 0));
}

// --- Gegenspieler im Fokus / Manndeckung: Zuordnung nach Position -------------------
/** Eng decken (0–1) und hart angehen (0–1) je Modus. */
export const focusParts = (mode: OppFocus['mode']): { tight: number; hard: number } =>
  ({ tight: mode === 'hard' ? 0 : 1, hard: mode === 'tight' ? 0 : 1 });
/** Mehr Energie für den Bewacher (Faktor) – auch für die Kennzahlen (engine/lineupFacts.ts). */
export const markerDrain = (tight: number, hard: number): number => 1 + 0.1 * tight + 0.04 * hard;
/** Einzelne Manndeckung (`mk`): wie „eng decken“, aber schwächer. */
export const MAN_TIGHT = 0.75;

/** Wer nimmt einen Gegenspieler auf dieser Position auf? (Reihenfolge = Vorrang.) */
const MARKERS: Record<Position, Position[]> = {
  TW: [],
  MS: ['IV', 'LIB', 'DM'], HS: ['IV', 'DM', 'LIB'], OM: ['DM', 'ZM', 'IV'],
  RA: ['LV', 'LM', 'IV'], LA: ['RV', 'RM', 'IV'], RM: ['LM', 'LV', 'ZM'], LM: ['RM', 'RV', 'ZM'],
  ZM: ['ZM', 'DM', 'OM'], DM: ['OM', 'ZM', 'HS'], RV: ['LA', 'LM'], LV: ['RA', 'RM'], IV: ['MS', 'HS'], LIB: ['MS', 'HS'],
};
/** Wen deckt ein Spieler dieser Position direkt? (Umkehrung von `MARKERS`, Reihenfolge = Vorrang.) */
const OPPONENTS: Record<Position, Position[]> = {
  TW: [],
  IV: ['MS', 'HS', 'OM'], LIB: ['HS', 'MS', 'OM'], RV: ['LA', 'LM'], LV: ['RA', 'RM'],
  DM: ['OM', 'HS', 'ZM'], ZM: ['ZM', 'OM', 'DM'], RM: ['LM', 'LV', 'LA'], LM: ['RM', 'RV', 'RA'], OM: ['DM', 'ZM'],
  RA: ['LV'], LA: ['RV'], HS: ['IV', 'DM'], MS: ['IV', 'LIB'],
};
export interface MarkCand { id: string; pos: Position; p: Player }
const markValue = (p: Player) => p.attributes.marking * 0.6 + p.attributes.tackling * 0.4;

/**
 * Bewacher für den Gegenspieler im Fokus: der nächste passende eigene Spieler nach Position
 * (bei mehreren der bessere Manndecker). `null`, wenn niemand passt (z. B. Torwart im Fokus).
 */
export function focusMarker<T extends MarkCand>(targetPos: Position, own: readonly T[], taken?: ReadonlySet<string>): T | null {
  for (const pos of MARKERS[targetPos] ?? []) {
    let best: T | null = null, bv = -1;
    for (const c of own) {
      if (c.pos !== pos || taken?.has(c.id)) continue;
      const v = markValue(c.p);
      if (v > bv || (v === bv && best && c.p.id < best.p.id)) { bv = v; best = c; }
    }
    if (best) return best;
  }
  return null;
}
/** Direkter Gegenspieler eines Manndeckers: der nächste passende Gegner nach Position (bei mehreren der stärkere). */
export function directOpponent<T extends MarkCand>(markerPos: Position, opp: readonly T[], taken?: ReadonlySet<string>): T | null {
  for (const pos of OPPONENTS[markerPos] ?? []) {
    let best: T | null = null, bv = -1;
    for (const c of opp) {
      if (c.pos !== pos || taken?.has(c.id)) continue;
      if (c.p.overall > bv || (c.p.overall === bv && best && c.p.id < best.p.id)) { bv = c.p.overall; best = c; }
    }
    if (best) return best;
  }
  return null;
}

/** Gilt der Fokus gegen diesen Gegner? (Spieler steht im Kader des Gegners und ist kein Torwart.) */
export function validOppFocus(f: OppFocus | undefined, oppPlayerIds: readonly string[] | undefined, players: Record<string, Player>): f is OppFocus {
  return !!f && !!oppPlayerIds?.includes(f.playerId) && !!players[f.playerId] && players[f.playerId].naturalPosition !== 'TW';
}
