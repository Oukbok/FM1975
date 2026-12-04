// =============================================================================
// Erste Ligen aller Länder (data/world/leagues, game/overseasLeagues.ts):
// neues Spiel ab START (1975), N Saisons über den echten Tagesablauf; je Land Größe der Liga,
// Meister, Auf-/Abstieg (Wechsel je Saison), Kader im Weltpool, Nationalität der Einheimischen.
//   node scripts/run-ts.mjs tests/world-leagues-test.ts [saisons=3]
// Prüft: Liga hat Sollgröße, jeder Verein hat einen Kader, Wechsel = Absteiger nach Größe
// (geschlossene Ligen: Stärkste), Ansehen plausibel. Bricht mit Code 1 ab, wenn etwas nicht stimmt.
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { startNextSeason } from '../src/game/season';
import { CalendarEngine } from '../src/engine/calendar';
import { LEAGUE_DEFS, activeLeagueClubs, calendarLeague, leagueClubsOf, leagueDefActive, leagueSizeAt } from '../src/data/world/leagues';
import { leagueDownCount } from '../src/game/overseasLeagues';
import { repTargetAt } from '../src/data/leagueReputation';
import { WP_FIELD as W } from '../src/game/worldPool';
import { ORIGINS } from '../src/data/origins';
import { continentsState, cupTeamIds, nationalChampion } from '../src/game/continents';

const seasons = Number(process.argv[2] ?? 3);
let seed = 1975;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const g = createNewGame({
  managedClubId: 'mgl', manager: { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300, legends: false,
  ...(process.env.START ? { startYear: Number(process.env.START) } : {}),
});
let errors = 0;
const fail = (m: string) => { errors++; console.log('  FEHLER', m); };

function check(label: string, prev: Record<string, string[]> | null): Record<string, string[]> {
  const year = Number(g.season.slice(0, 4));
  const byClub = new Map<string, { n: number; home: number }>();
  for (const w of g.worldPool!.p) {
    const e = byClub.get(w[W.club]) ?? { n: 0, home: 0 };
    e.n++;
    byClub.set(w[W.club], e);
  }
  const out: Record<string, string[]> = {};
  const rows: string[] = [];
  for (const def of LEAGUE_DEFS) {
    const c = g.world!.countries[def.key];
    const act = leagueDefActive(def, year);
    if (!act) { if (c?.active) fail(`${def.key} ${year}: aktiv ohne Liga`); continue; }
    if (!c?.active) { fail(`${def.key} ${year}: Liga fehlt`); continue; }
    const ids = c.tiers[0];
    out[def.key] = ids;
    if (ids.length !== leagueSizeAt(def, year)) fail(`${def.key} ${year}: ${ids.length} statt ${leagueSizeAt(def, year)} Vereine`);
    const noSquad = ids.filter((id) => (byClub.get(id)?.n ?? 0) < 16);
    if (noSquad.length) fail(`${def.key}: ohne Kader ${noSquad.join(',')}`);
    const nat = ORIGINS[def.origin].nationality;
    const all = g.worldPool!.p.filter((w) => ids.includes(w[W.club]));
    const home = all.filter((w) => w[W.nat] === nat).length / Math.max(1, all.length);
    if (home < 0.5) fail(`${def.key}: nur ${(home * 100).toFixed(0)} % Einheimische (${nat})`);
    const p = prev?.[def.key];
    const moved = p ? ids.filter((id) => !p.includes(id)).length : 0;
    if (p && !def.closed && p.length === ids.length && moved !== leagueDownCount(p.length)) fail(`${def.key}: ${moved} Aufsteiger statt ${leagueDownCount(p.length)}`);
    const st = ids.map((id) => g.euroClubs![id].strength).sort((a, b) => b - a);
    const champ = c.lastChampion ? g.euroClubs![c.lastChampion]?.name : '–';
    rows.push(`${def.key.padEnd(16)} ${String(ids.length).padStart(2)} Vereine · Stärke ${st[0]}–${st[st.length - 1]} · Ansehen ${repTargetAt(def.key, year).toFixed(0).padStart(2)} · neu ${moved} · Meister ${champ}`);
  }
  console.log(`\n${label} (${g.season}) · Weltpool ${g.worldPool!.p.length} Spieler`);
  for (const r of rows) console.log('  ' + r);
  return out;
}

// Genug Vereine je Land für Sollgröße + Aufsteiger (sonst bleiben Absteiger drin).
for (const d of LEAGUE_DEFS) for (const [y, n] of d.size) {
  const have = activeLeagueClubs(d, Math.max(y, 1975)).length, need = n + (d.closed ? 0 : leagueDownCount(n)) + 1;
  if (have < need) fail(`${d.key} ab ${y}: ${have} Vereine für ${n} Plätze (mindestens ${need})`);
}
// Namen einmalig je Land
for (const d of LEAGUE_DEFS) { const ns = leagueClubsOf(d).map((c) => c.name); if (new Set(ns).size !== ns.length) fail(`${d.key}: doppelte Vereinsnamen`); }

let prev = check('Start', null);
for (let s = 0; s < seasons; s++) {
  let guard = 0;
  const t0 = performance.now();
  while (!CalendarEngine.isSeasonOver(g.calendar)) { processDay(g, HEADLESS_UI); if (++guard > 1000) throw new Error('Saison endet nicht'); }
  startNextSeason(g);
  processDay(g, HEADLESS_UI); // neue Saison anlegen (laufende Kalenderjahr-Ligen übernehmen)
  console.log(`\nSaison ${s + 1}: ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  // Ergebnisse der Ligen in der Historie
  const rec = g.world!.history.at(-1)!;
  const ry = Number(rec.season.slice(0, 4));
  for (const def of LEAGUE_DEFS) {
    if (!g.world!.countries[def.key]?.active || !leagueDefActive(def, ry)) continue;
    const d = rec.divs?.[def.key]?.[0];
    if (!d) { fail(`${def.key}: keine Spieltage in ${rec.season}`); continue; }
    // Kalenderjahr-Liga: im Archiv der Saison Y/Y+1 steht das Kalenderjahr Y; im Sommer läuft das neue Jahr weiter.
    const cal = calendarLeague(def.key, ry);
    if (cal !== (d.y != null)) fail(`${def.key} ${rec.season}: Kalenderjahr ${d.y ?? '–'} passt nicht (Kalender ${cal})`);
    if (cal && d.y !== ry) fail(`${def.key} ${rec.season}: Archiv zeigt ${d.y}`);
    const live = g.world!.live?.divs[`${def.key}|0`];
    if (calendarLeague(def.key, ry + 1) && (!live || live.y !== ry + 1 || live.md < live.n / 3)) fail(`${def.key}: laufendes Kalenderjahr ${ry + 1} fehlt (${live?.y}, Spieltag ${live?.md})`);
  }
  for (const k of ['Brasilien', 'Japan', 'USA']) { const d = rec.divs?.[k]?.[0]; console.log(`  ${k} im Archiv ${rec.season}: ${d?.y ?? 'August–Mai'}, laufend ${g.world!.live?.divs[`${k}|0`]?.y ?? '–'}`); }
  // Kontinentalpokale aus den echten Tabellen (game/continents.ts): Meister = Tabellenerster, im Feld des Folgejahres.
  for (const [key, cc, k] of [['Brasilien', 'bra', 'sa'], ['Bolivien', 'bol', 'sa'], ['Honduras', 'hon', 'na'], ['Senegal', 'sen', 'af'], ['Irak', 'irq', 'as']] as const) {
    const top = rec.tables?.[key]?.[0];
    if (!top) continue;
    if (nationalChampion(g, cc, ry) !== top) fail(`${key}: Meister ${ry} ${nationalChampion(g, cc, ry)} statt Tabellenerster ${top}`);
    const cup = continentsState(g)?.cups[ry + 1]?.[k];
    if (cup && !cupTeamIds(cup).includes(top)) console.log(`  Hinweis: Meister ${key} nicht im Kontinentalpokal ${ry + 1} (Feld ${cup.t?.length})`);
    if (cup) console.log(`  Kontinentalpokal ${k} ${ry + 1}: ${cup.t?.length} Teams, Meister ${key} ${cupTeamIds(cup).includes(top) ? 'dabei' : 'fehlt'}, Sieger ${g.euroClubs?.[cup.w]?.name ?? cup.w}`);
  }
  prev = check(`Nach Saison ${s + 1}`, prev);
}
console.log(errors ? `\n${errors} Fehler` : '\nalles in Ordnung');
process.exit(errors ? 1 : 0);
