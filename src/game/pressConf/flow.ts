// =============================================================================
// PRESSEKONFERENZEN — Spielverlauf aus den Ereignissen (Lagebild, Wunsch Pascal 12/2026)
// -----------------------------------------------------------------------------
// Fragen nach dem Spiel dürfen nur annehmen, was wirklich passiert ist: gedrehter
// Rückstand, verspielte Führung, spätes Tor, Elfmeterschießen, Verletzung im Spiel.
// =============================================================================
import type { MatchOutcome } from '../../engine/match/types';
import type { PcFlow } from './types';

const GOALS = new Set(['goal', 'own_goal', 'penalty_goal']);
/** Ab dieser Minute gilt ein Tor als „spät“. */
export const LATE_MIN = 85;

/** Ergebnis aus eigener Sicht: Sieg/Remis/Niederlage, Elfmeterschießen entscheidet. */
export function resultOf(gf: number, ga: number, o: Pick<MatchOutcome, 'penalties'>, side: 'home' | 'away'): 'w' | 'd' | 'l' {
  if (gf !== ga) return gf > ga ? 'w' : 'l';
  if (o.penalties) {
    const mine = side === 'home' ? o.penalties.home : o.penalties.away;
    const oth = side === 'home' ? o.penalties.away : o.penalties.home;
    return mine > oth ? 'w' : 'l';
  }
  return 'd';
}

/** Verlauf eines eigenen Spiels aus den gespeicherten Ereignissen. */
export function flowOf(o: Pick<MatchOutcome, 'events' | 'decision' | 'penalties'>, side: 'home' | 'away', clubId: string): { flow: PcFlow[]; injuredId?: string } {
  const goals = o.events.filter((e) => GOALS.has(e.type) && e.scoreAfter).sort((a, b) => a.minute - b.minute);
  const own = (s: { home: number; away: number }) => (side === 'home' ? s.home - s.away : s.away - s.home);
  let led = false, trailed = false;
  let prev = 0;
  let lastSwing: { minute: number; before: number; after: number } | undefined;
  for (const e of goals) {
    const d = own(e.scoreAfter!);
    if (d > 0) led = true;
    if (d < 0) trailed = true;
    lastSwing = { minute: e.minute, before: prev, after: d };
    prev = d;
  }
  const end = prev;
  const flow: PcFlow[] = [];
  const res = resultOf(end > 0 ? 1 : 0, end < 0 ? 1 : 0, o, side);
  if (trailed && end > 0) flow.push('comeback');
  if (trailed && end === 0) flow.push('fightback');
  if (led && end <= 0) flow.push('leadLost');
  // Spätes Tor, das das Ergebnis gekippt hat (Sieg geholt / Punkt gerettet bzw. verloren)
  if (lastSwing && lastSwing.minute >= LATE_MIN) {
    const { before, after } = lastSwing;
    if (after > before && before === 0 && after > 0) flow.push('lateWinner');
    else if (after > before && before < 0 && after === 0) flow.push('lateEqualizer');
    else if (after < before && before >= 0 && after <= 0) flow.push('lateConceded');
  }
  if (o.decision === 'penalties') flow.push(res === 'w' ? 'pensWon' : 'pensLost');
  else if (o.decision === 'aet') flow.push('extraTime');
  // Joker: ein eingewechselter Spieler hat getroffen
  const subs = new Set(o.events.filter((e) => e.type === 'substitution' && e.clubId === clubId && e.playerId).map((e) => e.playerId!));
  if (o.events.some((e) => (e.type === 'goal' || e.type === 'penalty_goal') && e.clubId === clubId && e.playerId && subs.has(e.playerId))) flow.push('subScored');
  const inj = o.events.find((e) => e.type === 'injury' && e.clubId === clubId && e.playerId);
  if (inj) flow.push('injuredInMatch');
  return { flow, injuredId: inj?.playerId };
}
