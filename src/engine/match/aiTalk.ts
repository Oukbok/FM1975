// =============================================================================
// HALBZEIT-ANSPRACHE DER KI-TRAINER (Wunsch Pascal 12.12.2026)
// -----------------------------------------------------------------------------
// Bisher sprach nur der Mensch in der Pause zu seiner Elf (Kabinenansprache,
// Mannschaftsteile, Einzelgespräche; screens/match/changes/), KI-Trainer
// schwiegen – ein kleiner Vorteil in jedem Spiel. Jetzt hält jeder KI-Trainer
// (auch für den Menschen, wenn er sein Spiel nur simuliert) eine Ansprache mit
// denselben Engine-Wirkungen (sim.teamTalk, sideline playerTalk/unitTalk):
//  - Ton nach Spielstand und Lage (Rückstand → Predigt oder Mut, Führung → Lob,
//    enges aufgeladenes Spiel → Druck rausnehmen, sonst Analyse).
//  - Wie gut er die Lage trifft, hängt an seiner Führung (Fähigkeit `fuehrung`
//    aus dem Trainerprofil, sonst aus dem Ansehen): schwache Trainer greifen
//    öfter daneben, gute nehmen sich zusätzlich einzelne Spieler oder einen
//    schwachen Mannschaftsteil vor.
// Zufall nur über sim.rng (Spiel bleibt aus dem Seed reproduzierbar).
// =============================================================================
import { coachRepLevel } from '../staffGen';
import { grade } from './rating';
import { playerTalk, talkUnitOf, unitTalk } from './sideline';
import { onPitch, type TeamState } from './state';
import type { MPlayer, PlayerTalk, TalkUnit, TeamTalk } from './types';
import type { MatchSim } from './sim';

const ALL_TALKS: TeamTalk[] = ['loben', 'analyse', 'predigt', 'mut', 'druck'];

/** Führungsstärke des Trainers 0–1 (Fähigkeit 40 → 0, 97 → 1). */
export function talkSkill(t: TeamState): number {
  const c = t.club.coach;
  const lead = (c?.sm as { skills?: { fuehrung?: number } } | undefined)?.skills?.fuehrung ?? (c ? coachRepLevel(c.reputation) : 55);
  return Math.max(0, Math.min(1, (lead - 40) / 57));
}

/** Passender Ton für die Kabinenansprache (was ein guter Trainer wählen würde). */
export function fittingTalk(sim: MatchSim, t: TeamState, rnd: number): TeamTalk {
  const diff = Math.round(sim.effDiff(t.side));
  if (diff < 0) return diff <= -2 || rnd < 0.5 ? 'predigt' : 'mut';
  if (diff > 0) return diff === 1 && sim.pressureNow() > 0.5 ? 'druck' : 'loben';
  return sim.pressureNow() > 0.5 ? 'druck' : rnd < 0.5 ? 'analyse' : 'mut';
}

/** Ein Wort an einen Spieler, das zu seiner bisherigen Leistung passt (null = lieber schweigen). */
function wordFor(m: MPlayer, g: number): PlayerTalk | null {
  if (g <= 4.2) return (m.p.attributes.composure ?? 50) < 45 ? 'mut' : 'fordern';
  if (m.yellow > 0 && (m.p.attributes.aggression ?? 50) > 65) return 'beruhigen';
  if (g >= 6.6) return 'loben';
  return null;
}

/**
 * Halbzeitansprache eines KI-Trainers. Wird beim Halbzeitpfiff für jede nicht vom Menschen
 * gecoachte Seite aufgerufen (sim.ts endPeriod).
 */
export function aiHalftimeTalk(sim: MatchSim, t: TeamState): void {
  if (t.human || sim.finished) return;
  const q = talkSkill(t);
  const r = sim.rng;
  // Kabinenansprache: schwache Trainer liegen öfter daneben (bis 40 %), Spitzentrainer selten (≈ 8 %).
  const miss = 0.4 - 0.32 * q;
  const talk = r() < miss ? ALL_TALKS[Math.floor(r() * ALL_TALKS.length)] : fittingTalk(sim, t, r());
  sim.teamTalk(t.side, talk);

  // Einzelgespräche: guter Trainer bis zu drei, schwacher meist keins.
  const field = onPitch(t).filter((m) => m.group !== 'GK');
  if (!field.length) return;
  const graded = field.map((m) => ({ m, g: grade(sim, m) }));
  let n = Math.floor(q * 3 + r() * 1.2);
  const picks = graded.map((x) => ({ ...x, w: wordFor(x.m, x.g) }))
    .filter((x) => x.w)
    .sort((a, b) => Math.abs(b.g - 5) - Math.abs(a.g - 5));
  for (const x of picks) {
    if (n <= 0) break;
    // Auch ein guter Trainer trifft den Ton beim Einzelnen nicht immer.
    const w: PlayerTalk = r() < miss * 0.5 ? (['loben', 'fordern', 'beruhigen', 'mut'] as PlayerTalk[])[Math.floor(r() * 4)] : x.w!;
    if (playerTalk(sim, t.side, x.m.id, w, x.g)) n--;
  }

  // Mannschaftsteil: wenn ein Teil klar schwach spielt, ein Wort an alle (eher bei guten Trainern).
  if (r() < 0.25 + 0.5 * q) {
    const units: TalkUnit[] = ['def', 'mid', 'att'];
    let worst: TalkUnit | null = null, wv = 99;
    for (const u of units) {
      const gs = graded.filter((x) => talkUnitOf(x.m.pos) === u);
      if (!gs.length) continue;
      const avg = gs.reduce((s, x) => s + x.g, 0) / gs.length;
      if (avg < wv) { wv = avg; worst = u; }
    }
    if (worst && wv <= 4.6) unitTalk(sim, t.side, worst, 'fordern', (m) => grade(sim, m));
  }
}
