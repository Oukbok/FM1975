// =============================================================================
// Landespokale je Land (data/nationalCups, game/worldCups.ts): Daten, Rundenplan, schlanke Pokale.
//   npm run test:nationalcups
// =============================================================================
import { LEAGUE_DEFS } from '../src/data/world/leagues';
import { WORLD_COUNTRIES } from '../src/data/world/countries';
import { cupFormatText, leagueCupBase, nationalCup, NATIONAL_CUP_KEYS, setHomeCupCountry } from '../src/data/nationalCups';
import { cupName } from '../src/data/competitions/overrides';
import { cupReplay, cupReplayAt } from '../src/data/euroFormats';
import { leanCupRounds, leanCupWinner, newLeanCup, newLeagueCup, planFor, playCupRound } from '../src/game/worldCups';
import type { Game } from '../src/game/state';
import type { WorldCountry } from '../src/engine/worldTypes';

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { console.log(`FEHL ${msg}`); fails++; } };

// --- 1. Daten aller Länder 1975–2030 ---
const keys = [...new Set([...WORLD_COUNTRIES.map((c) => c.key), ...LEAGUE_DEFS.map((d) => d.key), ...NATIONAL_CUP_KEYS])];
let n = 0;
for (const k of keys) for (let y = 1975; y <= 2030; y++) {
  const f = nationalCup(k, y);
  n++;
  ok(!!f.name && f.teams >= 2 && f.tiers >= 1, `${k} ${y}: Daten unvollständig`);
  ok(!!cupFormatText(f), `${k} ${y}: kein Text`);
  if (f.two) ok(f.two[0] >= f.two[1], `${k} ${y}: Hin/Rück verkehrt`);
}
ok(!nationalCup('Brasilien', 1980).held && nationalCup('Brasilien', 1990).held, 'Brasilien: Pokal erst ab 1989');
ok(!nationalCup('Argentinien', 2000).held && nationalCup('Argentinien', 2015).held, 'Argentinien: Pokal ab 2011');
ok(nationalCup('Italien', 1990).two?.[1] === 0 && nationalCup('Italien', 2010).two?.[0] === 1, 'Italien: Hin/Rück je Epoche');
ok(nationalCup('Spanien', 2000).two?.[0] === 9 && nationalCup('Spanien', 2020).two?.[0] === 1, 'Spanien: Reform 2019/20');
ok(nationalCup('England', 1980).repeat && nationalCup('England', 2024).replay == null, 'England: Wiederholungen je Epoche');
ok(nationalCup('Deutschland', 1990).venue === 'Berlin' && nationalCup('Deutschland', 1980).venue == null, 'Deutschland: Finale Berlin ab 1985');
ok(nationalCup('Peru', 2000).held === false && nationalCup('Bolivien', 2000).held === false, 'Südamerika ohne Daten: kein Pokal');
ok(!!leagueCupBase('England', 1980) && !leagueCupBase('Frankreich', 1980) && !!leagueCupBase('Frankreich', 2000) && !leagueCupBase('Frankreich', 2022), 'Ligapokale je Epoche');
setHomeCupCountry('England');
ok(cupName(1980) === 'Albion Cup' && cupReplay(1980, true) && cupReplay(2020, false) && !cupReplay(2025, false), 'Heimatland England: Name und Wiederholungen');
ok(!cupReplayAt(2017, 6, 7) && cupReplayAt(2017, 2, 7), 'England 2017: Wiederholung nicht im Viertelfinale, aber früher');
setHomeCupCountry('Deutschland');
ok(cupName(1980) === 'Landespokal' && cupReplay(1980, false) && !cupReplay(1980, true) && !cupReplay(1995, false), 'Heimatland Deutschland: Regeln wie bisher');
console.log(`Daten: ${keys.length} Länder × 56 Saisons (${n} Abfragen).`);

// --- 2. Rundenplan ---
for (let size = 4; size <= 64; size++) for (const seeds of [undefined, [8, 3], [4, 4], [16, 5], [44, 5], [20, 5]] as ([number, number] | undefined)[]) {
  const p = planFor(size, seeds);
  ok(p.total >= 2 || size <= 2, `Plan ${size}/${seeds}: ${p.total} Runden`);
  if (p.s) {
    const after = p.t0 * 2 ** -(p.k - 1) + p.s; // Feld beim Einstieg
    ok(Math.log2(after) % 1 === 0 && p.t0 < size - p.s && size - p.s <= 2 * p.t0, `Plan ${size}/${seeds}: Einstieg ${after}`);
  }
}

// --- 3. Schlanke Pokale aller Formate spielen ---
const euroClubs: Record<string, { strength: number }> = {};
const mk = (pre: string, k: number, s: number) => Array.from({ length: k }, (_, i) => { const id = `${pre}${i}`; euroClubs[id] = { strength: s - i * 0.4 }; return id; });
const country = (name: string): WorldCountry => ({
  name, origin: 'x', base: 60, tier1: 18, tier2: 20, tiers: [mk(`${name}A`, 18, 75), mk(`${name}B`, 20, 65)], spareCities: [], lastTable: [], coef: [], titles: {}, active: true,
  pool: mk(`${name}P`, 40, 55), deep: [{ ids: mk(`${name}C`, 20, 58), groups: [20] }],
} as WorldCountry);
let played = 0, twoLegs = 0, replays = 0;
for (const [key, season] of [['England', '1980/81'], ['England', '2010/11'], ['Italien', '1980/81'], ['Italien', '1995/96'], ['Italien', '2015/16'], ['Spanien', '1990/91'], ['Spanien', '2021/22'],
  ['Frankreich', '1990/91'], ['Portugal', '1985/86'], ['Portugal', '2015/16'], ['Belgien', '2000/01'], ['Oesterreich', '1980/81'], ['Tuerkei', '1985/86'], ['Deutschland', '1980/81'],
  ['Brasilien', '2015/16'], ['Schottland', '1980/81'], ['Kroatien', '2000/01'], ['Albanien', '1990/91']] as const) {
  const g = { season, euroClubs } as unknown as Game;
  const c = country(key);
  for (const make of [newLeanCup, newLeagueCup]) {
    const cup = make(g, c);
    if (!cup) continue;
    let guard = 0;
    while (cup.rd < cup.n && guard++ < 20) playCupRound(g, key, season, cup);
    const rounds = leanCupRounds(key, season, cup);
    const w = leanCupWinner(key, season, cup);
    ok(!!w && rounds.length === cup.n, `${key} ${season}: kein Sieger (${rounds.length}/${cup.n}, ${cup.f})`);
    ok(rounds[rounds.length - 1]?.name === 'Finale', `${key} ${season}: letzte Runde ${rounds[rounds.length - 1]?.name}`);
    const all = new Set(cup.ids);
    const entered = new Set<string>();
    for (const r of rounds) for (const t of r.ties) { entered.add(t.home); entered.add(t.away); ok(t.winner === t.home || t.winner === t.away, `${key}: Sieger fehlt`); if (t.agg) twoLegs++; else if (t.legs) replays++; }
    for (const r of rounds) for (const b of r.byes) entered.add(b);
    ok([...entered].every((id) => all.has(id)), `${key}: fremder Verein`);
    played++;
  }
}
ok(twoLegs > 50 && replays > 5, `Hin/Rück ${twoLegs}, Wiederholungen ${replays}`);
console.log(`Schlanke Pokale: ${played} gespielt, ${twoLegs} Hin-/Rückspiele, ${replays} Wiederholungen.`);

if (fails) { console.log(`${fails} Fehler.`); process.exit(1); }
console.log('Landespokale je Land: alles in Ordnung.');
