// =============================================================================
// Laden: Einzelanweisungen, Aufbau „Gemischt“ und Gegenspieler im Fokus
// (engine/playerInstr.ts). Alte Spielstände brauchen nichts – alle Felder sind
// optional, fehlend = Normal bzw. kurzer Aufbau wie bisher. Hier wird nur aufgeräumt,
// damit kaputte oder veraltete Angaben nie in die Engine gelangen: unbekannte
// Schlüssel und Werte außerhalb −1/0/1, leere Einträge, ein Fokus auf einen Spieler,
// den es nicht mehr gibt, Angaben bei KI-Vereinen (sie setzen Einzelanweisungen nur
// über die Rollen und wählen den Fokus je Spiel selbst). Idempotent.
// =============================================================================
import type { PlayerInstr, Tactics } from '../types';
import { INSTR_KEYS } from '../engine/playerInstr';
import type { Game } from './state';
import { isHumanClub } from './humanData';

/** Eine Taktik aufräumen; `own` = Verein des Spielers. Liefert die Zahl der Änderungen. */
export function cleanTacticInstr(t: Tactics | undefined, own: boolean, hasPlayer: (id: string) => boolean): number {
  if (!t) return 0;
  let n = 0;
  if (t.buildup != null && t.buildup !== 'short' && t.buildup !== 'mixed' && t.buildup !== 'long') { delete t.buildup; n++; }
  if (t.oppFocus && (!own || !hasPlayer(t.oppFocus.playerId) || !['tight', 'hard', 'both'].includes(t.oppFocus.mode))) { delete t.oppFocus; n++; }
  const pi = t.playerInstr;
  if (pi == null) return n;
  if (!own || typeof pi !== 'object' || Array.isArray(pi)) { delete t.playerInstr; return n + 1; }
  for (const slot of Object.keys(pi)) {
    const src = pi[slot] as Record<string, unknown> | null;
    const out: PlayerInstr = {};
    if (src && typeof src === 'object') for (const k of INSTR_KEYS) {
      const v = src[k];
      if (typeof v === 'number' && Number.isFinite(v)) out[k] = v > 0 ? 1 : v < 0 ? -1 : 0;
    }
    if (!src || JSON.stringify(out) !== JSON.stringify(src)) n++;
    if (Object.keys(out).length) pi[slot] = out; else delete pi[slot];
  }
  return n;
}

/** Alle Vereine (und gespeicherte Taktiken) aufräumen. */
export function migrateTacticInstr(g: Game): number {
  let n = 0;
  for (const c of Object.values(g.clubs)) n += cleanTacticInstr(c.tactics, isHumanClub(g, c.id), (id) => !!g.players[id]);
  return n;
}
