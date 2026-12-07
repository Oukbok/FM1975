// =============================================================================
// Optionen „Anhalten bei …“ des Textmodus: prüft die Ereignisse einer Minute
// und liefert einen Grund, wenn das Spiel für dich anhalten soll.
// Jeder Grund hat eine Art (Farbe + Symbol im Wechsel-Bildschirm, StopNotice).
// =============================================================================
import type { MatchSim } from '../../../engine/match/sim';
import type { Side, SimEvent } from '../../../engine/match/types';

export interface StopOpts { stopSubs: boolean; stopLate: boolean; stopBehind: boolean; autoSubs: boolean }

/** Art der Unterbrechung (Wahl Pascal 12/2026: Farbscheibe je Art, Variante 2). */
export type StopKind = 'injuryUrgent' | 'injury' | 'red' | 'coachSub' | 'behind' | 'late' | 'halftime';
export interface StopReason { kind: StopKind; text: string }

export function makeStopCheck(sim: MatchSim, side: Side, opts: () => StopOpts): (evs: SimEvent[]) => StopReason | null {
  let lateDone = false;
  let prevDiff = 0;
  const nm = (id?: string) => (id ? sim.players[id]?.lastName ?? '' : '');
  return (evs) => {
    const o = opts();
    let why: StopReason | null = null;
    for (const ev of evs) {
      if (ev.side !== side) continue;
      // Ohne Co-Trainer hält das Spiel bei einer Verletzung immer an.
      if (ev.kind === 'injury' && ev.detail === 'wartet') return { kind: 'injuryUrgent', text: `${nm(ev.player)} kann kaum weiter` };
      if (!o.stopSubs) continue;
      if (ev.kind === 'injury') why ??= { kind: 'injury', text: `${nm(ev.player)} hat sich verletzt` };
      if (ev.kind === 'card' && ev.card !== 'yellow') why ??= { kind: 'red', text: `${nm(ev.player)} ${ev.card === 'red' ? 'sieht Rot' : 'sieht Gelb-Rot'}` };
      if (ev.kind === 'sub' && ev.detail && o.autoSubs) why ??= { kind: 'coachSub', text: `${nm(ev.player)} kommt für ${nm(ev.other)}` };
    }
    // Kein Anhalten mehr wegen geringer Energie (Wunsch Pascal 12/2026) – die Batterie zeigt die Müdigkeit.
    const diff = sim.effDiff(side);
    if (!why && o.stopBehind && diff < 0 && diff < prevDiff) why = { kind: 'behind', text: 'Deine Elf liegt zurück' };
    prevDiff = diff;
    if (!why && o.stopLate && !lateDone && sim.period === 2 && sim.minute >= 75 && sim.phase === 'play') { lateDone = true; why = { kind: 'late', text: `${sim.minute}. Minute, letzte Gelegenheit für Wechsel` }; }
    return why;
  };
}
