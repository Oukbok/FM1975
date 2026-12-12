// =============================================================================
// MANAGER-AUTOPILOT, Teil Spieltag (tests/simManager.ts, MANAGER=1)
// -----------------------------------------------------------------------------
// Wunsch Pascal 12/2026: In den Test-Vorlagen spielt der eigene Verein wie bei
// einem Menschen über die Vorschau-Pause (game/day.ts `onOwnMatchDue`), nicht als
// Hintergrundspiel:
//   • Pressekonferenz vor und nach dem Spiel (game/pressConf/, Häufigkeit wie
//     eingestellt): meist sichere Antworten, mutigere nur in guter Lage;
//   • Halbzeit-Ansprache je nach Spielstand (engine/match/sim.ts `teamTalk`) und
//     ein Wort an den schwächsten Mann, wenn es nicht läuft;
//   • „Schnell simulieren“ mit Spielbericht (game/ownMatch.ts), also auch
//     Manager-Erfahrung, Ansagen und Konferenz wie im Spiel;
//   • Mannschaftsversammlung vor großen Spielen und in Krisen (game/teamMeeting.ts).
// =============================================================================
import { playerTalk } from '../src/engine/match/sideline';
import { grade } from '../src/engine/match/finish';
import type { MatchSim } from '../src/engine/match/sim';
import type { Side, TeamTalk } from '../src/engine/match/types';
import type { DayUi } from '../src/game/dayUi';
import { HEADLESS_UI } from '../src/game/dayUi';
import { runNarrated } from '../src/game/matchTicker';
import { completeOwnMatch, createOwnMatchSim, findOwnMatchDue, type OwnMatchInfo } from '../src/game/ownMatch';
import { dueConference } from '../src/game/pressConf';
import { applyAnswer, finishConference } from '../src/game/pressConf/apply';
import { riskOf } from '../src/game/pressConf/risk';
import type { PressConference } from '../src/game/pressConf/types';
import { holdMeeting, meetingOccasion, meetingTopics, type MeetingTopic } from '../src/game/teamMeeting';
import type { Game } from '../src/game/state';

const off = new Set((process.env.MATCH_OFF ?? '').split(',').filter(Boolean));
/** Anteil der Ansprachen aus dem Bauch (zufällig statt passend). */
const GUT = Number(process.env.TALK_GUT ?? 0.6);
export const matchStats = { games: 0, confs: 0, bold: 0, talks: 0, meetings: 0 };

/** Tagesablauf mit Vorschau-Pause vor eigenen Spielen (wie die Oberfläche). */
export const MANAGER_UI: DayUi = { ...HEADLESS_UI, onOwnMatchDue: () => {}, onCupDraw: () => false, onCampEnd: () => false, onTransferWindow: () => false, onIndoorShow: () => false };

const tablePos = (g: Game) => {
  const i = g.table.rows.findIndex((r) => r.clubId === g.managedClubId);
  return { pos: i + 1 || 99, size: g.table.rows.length || 18 };
};

/** Antworten wie ein umsichtiger Trainer: meist sicher; läuft es gut, darf es mal mutig sein. */
function answer(g: Game, c: PressConference): void {
  const { pos, size } = tablePos(g);
  const good = pos <= Math.max(3, size / 4);
  const picks = c.questions.map((q, i) => {
    const byRisk = (r: number) => q.answers.map((a, k) => ({ a, k })).filter((x) => riskOf(x.a) === r);
    const roll = Math.random();
    const want = good && roll < 0.2 ? 1 : roll < 0.06 ? 2 : 0;
    const pool = byRisk(want).length ? byRisk(want) : byRisk(0).length ? byRisk(0) : q.answers.map((a, k) => ({ a, k }));
    const x = pool[Math.floor(Math.random() * pool.length)];
    if (riskOf(x.a) > 0) matchStats.bold++;
    applyAnswer(g, c, i, x.a);
    return x.k;
  });
  finishConference(g, c, picks, false);
  matchStats.confs++;
}

function conference(g: Game, due: OwnMatchInfo | null): void {
  const c = dueConference(g, due);
  if (c) answer(g, c);
}

/** Halbzeit: Ansprache an alle nach Spielstand, bei Rückstand ein Wort an den Schwächsten. */
function halftime(sim: MatchSim, side: Side): void {
  const [h, a] = sim.score();
  const diff = side === 'home' ? h - a : a - h;
  // Wie ein Mensch: nicht immer die passende Ansprache (Bauchgefühl, Ärger, Routine).
  const ALL: TeamTalk[] = ['loben', 'analyse', 'predigt', 'mut', 'druck'];
  const talk: TeamTalk = Math.random() < GUT ? ALL[Math.floor(Math.random() * ALL.length)] : diff >= 2 ? 'loben' : diff === 1 ? (Math.random() < 0.5 ? 'druck' : 'analyse') : diff === 0 ? (Math.random() < 0.5 ? 'analyse' : 'mut') : diff === -1 ? 'mut' : 'predigt';
  sim.teamTalk(side, talk);
  matchStats.talks++;
  if (diff < 0) {
    const t = sim.team(side);
    const field = t.players.filter((m) => m.onPitch);
    const worst = [...field].sort((x, y) => grade(sim, y) - grade(sim, x))[0];
    if (worst) playerTalk(sim, side, worst.id, 'fordern', grade(sim, worst));
  }
}

/** Eigenes Spiel wie „Schnell simulieren“, mit Halbzeit-Ansprache. */
function playOwn(g: Game, info: OwnMatchInfo): void {
  const sim = createOwnMatchSim(g, info, false);
  if (!sim) return;
  sim.trace = true;
  let guard = 0;
  while (!sim.finished && sim.phase !== 'halftime' && guard++ < 400) sim.step();
  if (sim.phase === 'halftime' && !off.has('talk')) halftime(sim, info.side);
  const lines = runNarrated(sim, info.side);
  completeOwnMatch(g, info, sim, false, lines);
  matchStats.games++;
}

/** Mannschaftsversammlung: vor großen Spielen und in Krisen (sonst nicht). */
function meeting(g: Game): void {
  const occ = meetingOccasion(g);
  if (occ.kind === 'ruhe') return;
  if (occ.kind === 'spiel' && occ.game?.date !== g.calendar.currentDate) return; // am Spieltag selbst
  if (occ.kind === 'spiel' && Math.random() < 0.5) return; // nicht vor jedem großen Spiel
  const topics = meetingTopics(g, occ.kind).filter((t) => !t.cost || t.cost < Math.max(0, g.clubs[g.managedClubId].finances.balance) * 0.02);
  const order: MeetingTopic[] = occ.kind === 'krise' ? ['zusammenhalt', 'ziele', 'schuld', 'klartext'] : ['ruhe', 'einschwoeren', 'geschichte', 'praemie'];
  const want = occ.kind === 'spiel' && Math.random() < 0.4 ? order[1] : order[0];
  const t = topics.find((x) => x.id === want) ?? topics[0];
  if (t && holdMeeting(g, t.id).ok) matchStats.meetings++;
}

/**
 * Nach einem `processDay`, der für ein eigenes Spiel angehalten hat: Pressekonferenz(en),
 * Spiel, Runde danach. true = es wurde gespielt (der nächste `processDay` setzt den Tag fort).
 */
export function managerMatchDay(g: Game): boolean {
  const due = findOwnMatchDue(g);
  if (!due) return false;
  if (!off.has('meeting')) meeting(g);
  if (!off.has('conf')) conference(g, due); // ggf. noch die Runde nach dem letzten Spiel, sonst die vor diesem
  if (!off.has('conf')) conference(g, due);
  playOwn(g, due);
  if (!off.has('conf')) conference(g, null); // Runde nach dem Spiel
  return true;
}

export function managerMatchReport(): string {
  const r = `   SPIELTAG eigene Spiele ${matchStats.games} | Pressekonferenzen ${matchStats.confs} (mutige Antworten ${matchStats.bold}) | Halbzeit-Ansprachen ${matchStats.talks} | Versammlungen ${matchStats.meetings}`;
  matchStats.games = matchStats.confs = matchStats.bold = matchStats.talks = matchStats.meetings = 0;
  return r;
}
