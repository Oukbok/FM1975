// =============================================================================
// Grundidee der Taktik und kleiner Spielraum im Alltag (Wunsch Pascal 12/2026)
// -----------------------------------------------------------------------------
// Eine Taktik entsteht im Assistenten „Neue Taktik erstellen“ (tactics/wizard/). Danach
// gilt sie als Grundidee: Mentalität (mit/gegen den Ball) und Einsatz bleiben je Spiel frei,
// alle übrigen Anweisungen dürfen höchstens eine Stufe davon abweichen; Raumdeckung,
// Abseitsfalle und Gegenpressing bleiben wie in der Grundidee. Für einen großen Umbau
// startet man eine neue Taktikerstellung. Laden einer gespeicherten Taktik oder Vorlage
// setzt ebenfalls eine neue Grundidee.
// Abgelegt je Manager gebündelt in `game.humans[id].tacticBase` (game/humanData.ts).
// Ohne Grundidee (alte Spielstände) ist alles frei. Das Spiel selbst (Taktik während der
// Partie) ist nicht eingeschränkt.
// =============================================================================
import type { Tactics } from '../../types';
import type { Game } from '../../game/state';
import { getFormation } from '../../data/formations';
import { effectiveTactics } from '../../engine/tacticEra';
import { humanData, humanDataPeek, type TacticBase } from '../../game/humanData';
import { INSTRUCTIONS, instrPatchOf, type InstrKey } from './instructions';

export type { TacticBase };

/** Frei je Spiel. */
export const FREE_KEYS: readonly InstrKey[] = ['style', 'dstyle', 'effort'];
/** Bleiben wie in der Grundidee (an/aus). */
export const FIXED_KEYS: readonly InstrKey[] = ['marking', 'trap', 'cpress'];

/** Grundidee des Menschen für den Verein (sonst null). */
export function tacticBaseOf(g: Game, clubId: string = g.managedClubId): TacticBase | null {
  const b = humanDataPeek(g)?.tacticBase;
  return b && b.clubId === clubId ? b : null;
}

/** Aktuelle Taktik als neue Grundidee merken. */
export function setTacticBase(g: Game, t: Tactics, year: number, name: string, ideaId?: string): TacticBase {
  const b: TacticBase = {
    clubId: g.managedClubId, name: name.trim() || 'Eigene Taktik', ideaId, patch: { ...instrPatchOf(t, year) },
    formation: getFormation(t.formation).id, date: g.calendar.currentDate,
  };
  humanData(g).tacticBase = b;
  return b;
}

/** Gewählte Stufe je Anweisung in der Grundidee. */
export function baseIndex(base: TacticBase, t: Tactics, year: number): Record<InstrKey, number> {
  const eff = effectiveTactics({ ...t, ...base.patch } as Tactics, year)!;
  return Object.fromEntries(INSTRUCTIONS.map((d) => [d.key, d.get(eff, year)])) as Record<InstrKey, number>;
}

/** Sperrgründe des Spielraums je Anweisung und Wahl (null = erlaubt). */
export function roomLocks(base: TacticBase | null, t: Tactics, year: number): Partial<Record<InstrKey, (string | null)[]>> {
  if (!base) return {};
  const bi = baseIndex(base, t, year);
  const msg = `Zu weit weg von deiner Grundidee „${base.name}“. Für einen großen Umbau: „Neue Taktik erstellen“.`;
  const out: Partial<Record<InstrKey, (string | null)[]>> = {};
  for (const d of INSTRUCTIONS) {
    if (FREE_KEYS.includes(d.key)) continue;
    const fixed = FIXED_KEYS.includes(d.key);
    out[d.key] = d.opts.map((_, i) => ((fixed ? i !== bi[d.key] : Math.abs(i - bi[d.key]) > 1) ? msg : null));
  }
  return out;
}

/** Kurzer Hinweis neben der Beschriftung einer Anweisung. */
export const roomNote = (k: InstrKey): string => (FREE_KEYS.includes(k) ? 'frei je Spiel' : FIXED_KEYS.includes(k) ? 'wie Grundidee' : 'eine Stufe Spielraum');
