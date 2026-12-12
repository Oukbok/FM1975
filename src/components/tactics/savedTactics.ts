// =============================================================================
// Taktiken speichern & laden (Wunsch Pascal): nur die Anweisungen, Rollen und Einzelanweisungen
// (der Gegenspieler im Fokus gilt nur für ein Spiel und wird nicht gespeichert),
// nicht die Aufstellung (die hat ihr eigenes Speichern, components/lineup/SavedLineups.tsx).
// Am Spielstand im optionalen `game.savedTactics` (höchstens 12).
// =============================================================================
import type { PlayerInstr, Tactics } from '../../types';
import type { Game } from '../../game/state';
import { getFormation } from '../../data/formations';
import { instrPatchOf, type InstrPatch } from './instructions';
import { personOf } from '../../game/person';

export interface SavedTactic {
  id: string;
  name: string;
  date: string;
  patch: InstrPatch;
  /** Rollen je Slot gelten nur für diese Formation. */
  formation: string;
  roles?: Record<string, string>;
  /** Einzelanweisungen je Slot (wie die Rollen nur für diese Formation). */
  playerInstr?: Record<string, PlayerInstr>;
  /** Formation gegen den Ball (engine/defShape.ts; fehlt = wie mit Ball). */
  defFormation?: string;
}
export const MAX_SAVED_TACTICS = 12;

export const savedTactics = (g: Game): SavedTactic[] => (personOf(g).savedTactics ??= []);

export function saveTactic(g: Game, t: Tactics, year: number, name: string): SavedTactic | null {
  const list = savedTactics(g);
  const nm = name.trim() || `Taktik ${list.length + 1}`;
  const same = list.find((x) => x.name.toLowerCase() === nm.toLowerCase());
  if (!same && list.length >= MAX_SAVED_TACTICS) return null;
  const s: SavedTactic = {
    id: same?.id ?? `tx${Date.now().toString(36)}${list.length}`, name: nm, date: g.calendar.currentDate,
    patch: instrPatchOf(t, year), formation: getFormation(t.formation).id, roles: t.roles ? { ...t.roles } : undefined,
    playerInstr: copyInstr(t.playerInstr ?? {}), // auch leer speichern: „keine Einzelanweisungen“ gehört zur Taktik
    defFormation: t.defFormation,
  };
  if (same) list[list.indexOf(same)] = s; else list.push(s);
  return s;
}

const copyInstr = (pi: Record<string, PlayerInstr>): Record<string, PlayerInstr> => Object.fromEntries(Object.entries(pi).map(([k, v]) => [k, { ...v }]));

/** Passt die gespeicherte Taktik zur aktuellen Formation? (Nur dann gelten ihre Rollen und Einzelanweisungen.) */
export const sameFormation = (t: Tactics, s: SavedTactic): boolean => getFormation(t.formation).id === s.formation;

/**
 * Anweisungen übernehmen; Rollen und Einzelanweisungen nur, wenn die Formation dieselbe ist.
 * Die Formation selbst wird nie geändert – sie wird nur unter Aufstellung gewählt (Wunsch Pascal).
 */
export function applySaved(t: Tactics, s: SavedTactic): Partial<Tactics> {
  const patch: Partial<Tactics> = { ...s.patch };
  if (sameFormation(t, s)) {
    if (s.roles) patch.roles = { ...s.roles };
    // Stand mit Einzelanweisungen ersetzt die aktuellen; ältere gespeicherte Taktiken lassen sie unberührt.
    if (s.playerInstr) patch.playerInstr = copyInstr(s.playerInstr);
    patch.defFormation = s.defFormation;
  }
  return patch;
}

export function deleteTactic(g: Game, id: string): void {
  personOf(g).savedTactics = savedTactics(g).filter((x) => x.id !== id);
}
