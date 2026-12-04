// Konferenz im Textmodus (game/conference.ts, Wunsch Pascal 4.12.2026): Die Endstände der
// anderen Spiele, die der Textmodus live zeigt, müssen genau die Ergebnisse sein, die der
// Spieltag danach verbucht – in der Liga (10-Jahre-Vorlage) und in der Ligaphase/Gruppe
// des Europapokals (50-Jahre-Vorlage). Spielt jeweils drei eigene Spiele wie der Textmodus.
//   npm run test:conference
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { processDay, type DayUi } from '../src/game/day';
import { completeOwnMatch, createOwnMatchSim, findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { buildConference, confScore } from '../src/game/conference';
import type { Game } from '../src/game/state';

let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let fails = 0;
const ok = (c: boolean, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };
const ui: DayUi = {
  onOwnMatch: () => {}, onRatingCeremony: () => {}, onSeasonEnd: () => {}, onOwnMatchDue: () => {},
  onCupDraw: () => false, onCampEnd: () => true, onTransferWindow: () => true, onIndoorShow: () => false,
};

function load(file: string): Game {
  const raw = readFileSync(file, 'utf8');
  const slot = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
  const g = slot.game as Game;
  prepareLoadedGame(g);
  (g as any).simAutoManage = true;
  return g;
}

/** Ergebnis eines Konferenz-Spiels nach dem Spieltag (Liga-Spielplan oder Gruppe/Ligaphase). */
function resultOf(g: Game, id: string): [number, number] | null {
  const f = g.fixtures.find((m) => m.id === id);
  if (f) return f.result ? [f.result.homeGoals, f.result.awayGoals] : null;
  for (const cup of Object.values(g.euroCups ?? {})) {
    for (const r of cup?.rounds ?? []) for (const gr of r.groups ?? []) {
      const m = gr.matches.find((x) => x.id === id);
      if (m) return m.hg == null ? null : [m.hg, m.ag!];
    }
  }
  return null;
}

function run(file: string, kind: 'liga' | 'euro', want: number): void {
  const g = load(file);
  let done = 0;
  for (let day = 0; day < 400 && done < want; day++) {
    if (processDay(g, ui)) continue;
    const due = findOwnMatchDue(g);
    if (!due) continue;
    if (due.kind !== kind) { quickSimOwnMatch(g, due); processDay(g, ui); continue; }
    const conf = buildConference(g, due);
    const sim = createOwnMatchSim(g, due, false)!;
    // Halbzeit: Live-Stand darf den Endstand nicht überholen.
    sim.runToBreak();
    const mid = conf.every((c) => { const r = confScore(c, 1, 45, false), e = confScore(c, 2, 90, true); return r.h <= e.h && r.a <= e.a; });
    sim.runToEnd();
    completeOwnMatch(g, due, sim, true);
    processDay(g, ui);
    const bad = conf.filter((c) => { const e = confScore(c, 2, 90, true), r = resultOf(g, c.id); return !r || r[0] !== e.h || r[1] !== e.a; });
    ok(bad.length === 0 && mid, `${due.date} ${due.label}: ${conf.length} Konferenz-Spiele, ${bad.length} abweichend`);
    done++;
  }
  ok(done === want, `${file}: ${done}/${want} eigene ${kind === 'liga' ? 'Liga' : 'Europapokal'}-Spiele mit Konferenz`);
}

run('public/saves/test-10-jahre.txt', 'liga', 3);
run('public/saves/test-50-jahre.txt', 'euro', 2);
console.log(fails ? `${fails} Fehler` : 'Konferenz: alles in Ordnung.');
process.exit(fails ? 1 : 0);
