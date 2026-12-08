// Chronik & Regeländerungen ohne UI:  npm run test:rules
// Länderfilter, 3-Punkte-Regel je Land, Schalter „Zukünftige Regeländerungen“, Wirkung in Engine und Lizenz.
import { createNewGame } from '../src/game/newGame';
import { leagueClubs } from '../src/game/season';
import { MatchSim } from '../src/engine/match/sim';
import { eraRules } from '../src/engine/match/era';
import { activeTimeline, ruleChangesAt, setTimelineScope, TIMELINE } from '../src/data/timeline';
import { checkLicense } from '../src/engine/clubEconomy';
import { finishMatch } from '../src/engine/match/finish';

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FEHL'} ${msg}`); };

// 1) Daten: eindeutige IDs, Saison passt zum Jahr, fiktiv erst ab 2027
const ids = new Set<string>();
for (const e of TIMELINE) {
  if (ids.has(e.id)) check(false, `doppelte ID ${e.id}`);
  ids.add(e.id);
  const sy = Number(e.season.slice(0, 4));
  if (Math.abs(e.year - sy) > 1) check(false, `${e.id}: Jahr ${e.year} passt nicht zur Saison ${e.season}`);
  if (e.fictional && sy < 2027) check(false, `${e.id}: fiktiv vor 2027/28`);
  if (!e.fictional && sy > 2026) check(false, `${e.id}: echte Regel nach 2026/27 – als fiktiv markieren`);
}
check(TIMELINE.length >= 60, `Chronik hat ${TIMELINE.length} Einträge`);

// 2) Länderfilter + 3-Punkte-Regel je Land
setTimelineScope('ger', true);
const ger = activeTimeline();
check(ger.some((e) => e.id === 'privatetv-1988'), 'Deutschland: Privatfernsehen 1988 sichtbar');
check(ger.filter((e) => /3-Punkte/.test(e.title)).map((e) => e.year).join() === '1995', 'Deutschland: 3-Punkte-Regel 1995');
setTimelineScope('eng', true);
const eng = activeTimeline();
check(!eng.some((e) => e.id === 'privatetv-1988' || e.id === 'indoor-masters-1987'), 'England: keine deutschen Ereignisse');
check(eng.filter((e) => /3-Punkte/.test(e.title)).map((e) => e.year).join() === '1981', 'England: 3-Punkte-Regel 1981');
check(eng.some((e) => e.id === 'yellowred-1991'), 'England: internationale Regeln sichtbar');

// 3) Zukunftsregeln an/aus
setTimelineScope('ger', true);
check(activeTimeline().some((e) => e.fictional), 'an: fiktive Einträge in der Chronik');
check(eraRules(2031).maxSubs === 5 && eraRules(2045).maxSubs === 5, 'an: nie mehr als fünf Wechsel');
check(eraRules(2029).sinBin > 0 && eraRules(2028).sinBin === 0, 'an: Zeitstrafe ab 2029/30');
check(eraRules(2028).concussionSub && !eraRules(2027).concussionSub, 'an: Kopfverletzungs-Wechsel ab 2028/29');
check(ruleChangesAt(2034).wageCapScope === 'all', 'an: Kaderkostenquote für alle ab 2034/35');
setTimelineScope('ger', false);
check(!activeTimeline().some((e) => e.fictional), 'aus: keine fiktiven Einträge');
check(eraRules(2040).maxSubs === 5 && eraRules(2040).sinBin === 0 && !eraRules(2040).concussionSub, 'aus: Regeln bleiben auf 2026/27');
check(eraRules(2040).stoppageExtra === 2 && ruleChangesAt(2040).wageCap === 0.7 && ruleChangesAt(2040).wageCapScope === 'europe', 'aus: echte Regeln von 2023–2025 gelten weiter');
check(eraRules(2020).stoppageExtra === 0 && eraRules(2023).stoppageExtra === 2, 'Nachspielzeit-Erfassung ab 2023/24');

// 4) Lizenz: Kaderkostenquote nur im Europapokal (2025), für alle (2034 mit Zukunft)
const g = createNewGame({
  managedClubId: 'mgl', manager: { name: 'T', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
check(g.futureRules === undefined, 'neues Spiel: Zukunftsregeln standardmäßig an (Feld fehlt)');
const club = structuredClone(leagueClubs(g)[0]);
const rec = { season: 'x', revenue: 100, result: 0, wageRatio: 0.75 } as any;
club.finances.seasonHistory = [rec, rec, rec];
club.finances.balance = 1e9;
setTimelineScope('ger', true);
club.finances.ffp = { warnings: 0 };
check(checkLicense(club, '2025/26', 2025).level === 'ok', '2025: 75 % ohne Europapokal erlaubt');
club.finances.ffp = { warnings: 0 };
check(checkLicense(club, '2025/26', 2025, { inEurope: true }).level === 'warning', '2025: 75 % im Europapokal = Verwarnung');
club.finances.ffp = { warnings: 0 };
check(checkLicense(club, '2034/35', 2034).level === 'warning', '2034 (Zukunft an): 75 % = Verwarnung für alle');
setTimelineScope('ger', false);
club.finances.ffp = { warnings: 0 };
check(checkLicense(club, '2034/35', 2034).level === 'ok', '2034 (Zukunft aus): ohne Europapokal erlaubt');

// 5) Engine: Zeitstrafen und längere Nachspielzeit wirken, Spiele laufen fehlerfrei durch
setTimelineScope('ger', true);
const cl = leagueClubs(g);
let bins = 0, added23 = 0, added20 = 0, n = 0;
for (let i = 0; i < 120; i++) {
  const h = cl[i % cl.length], a = cl[(i + 7) % cl.length];
  for (const year of [2020, 2023, 2030]) {
    const sim = new MatchSim(h, a, g.players, { year, seed: i + 3 });
    sim.trace = true;
    sim.runToEnd();
    finishMatch(sim, { competition: 'Liga', logClubIds: [] });
    const st = sim.events.filter((e) => e.kind === 'stoppage').reduce((s, e) => s + Number(e.value ?? 0), 0);
    if (year === 2020) added20 += st;
    if (year === 2023) { added23 += st; n++; }
    if (year === 2030) bins += sim.events.filter((e) => e.kind === 'card' && e.detail === 'zeitstrafe').length;
    for (const t of [sim.home, sim.away]) if (t.players.filter((m) => m.onPitch).length > 11) check(false, `${year}: mehr als elf auf dem Platz`);
  }
}
check(added23 / n > added20 / n + 1, `Nachspielzeit 2020 ${(added20 / n).toFixed(1)} → 2023 ${(added23 / n).toFixed(1)} Minuten`);
check(bins > 20 && bins < 240, `Zeitstrafen 2030: ${bins} in 120 Spielen`);

console.log(fails ? `\n${fails} Fehler` : '\nalles ok');
process.exit(fails ? 1 : 0);
