// =============================================================================
// Optionen „Anhalten bei …“ des Textmodus: prüft die Ereignisse einer Minute
// und liefert einen Grund, wenn das Spiel für dich anhalten soll.
// =============================================================================
import type { MatchSim } from '../../../engine/match/sim';
import type { Side, SimEvent } from '../../../engine/match/types';

export interface StopOpts { stopSubs: boolean; stopLate: boolean; stopBehind: boolean; autoSubs: boolean }

export function makeStopCheck(sim: MatchSim, side: Side, opts: () => StopOpts): (evs: SimEvent[]) => string | null {
  let lateDone = false;
  let prevDiff = 0;
  const nm = (id?: string) => (id ? sim.players[id]?.lastName ?? '' : '');
  return (evs) => {
    const o = opts();
    let why: string | null = null;
    for (const ev of evs) {
      if (ev.side !== side) continue;
      // Ohne Co-Trainer hält das Spiel bei einer Verletzung immer an.
      if (ev.kind === 'injury' && ev.detail === 'wartet') return `Verletzung: ${nm(ev.player)} kann kaum weiter`;
      if (!o.stopSubs) continue;
      if (ev.kind === 'injury') why ??= `Verletzung: ${nm(ev.player)}`;
      if (ev.kind === 'card' && ev.card !== 'yellow') why ??= `Platzverweis: ${nm(ev.player)}`;
      if (ev.kind === 'sub' && ev.detail && o.autoSubs) why ??= `Co-Trainer wechselt: ${nm(ev.player)} für ${nm(ev.other)}`;
    }
    // Kein Anhalten mehr wegen geringer Energie (Wunsch Pascal 12/2026) – die Batterie zeigt die Müdigkeit.
    const diff = sim.effDiff(side);
    if (!why && o.stopBehind && diff < 0 && diff < prevDiff) why = 'Deine Elf liegt zurück';
    prevDiff = diff;
    if (!why && o.stopLate && !lateDone && sim.period === 2 && sim.minute >= 75 && sim.phase === 'play') { lateDone = true; why = 'Schlussphase'; }
    return why;
  };
}
