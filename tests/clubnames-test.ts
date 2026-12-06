// =============================================================================
// Vereinsnamen in Landessprache (data/clubNames, Wunsch Pascal 12/2026):
// - je Land kein Name doppelt (feste Vereine + erfundene Vereine neuer Spiele),
// - kein erzeugter Name trifft die Sperrliste echter Vereine (tests/realClubRules.ts) oder die
//   Prüfsummen echter Namen aus der Recherche (blocked.ts),
// - deutschsprachige Länder behalten ihre Namen, Beispiele je Sprache stimmen.
// Aufruf: npm run test:clubnames
// =============================================================================
import { CLUBS } from './realClubRules';
import { BLOCKED_SIGS } from '../src/data/clubNames/blocked';
import { nameSig } from '../src/data/clubNames/core';
import { ccOfCountry, clubName, localClubName, looksGerman } from '../src/data/clubNames/index';
import { builtinWorldData, realClubName } from '../src/data/world/index';
import { CT_COUNTRIES } from '../src/data/world/continents';
import { LEAGUE_DEFS, leagueClubsOf } from '../src/data/world/leagues';
import { allEuroClubs } from '../src/data/europe';
import { createNewGame } from '../src/game/newGame';
import { migrateLocalClubNames } from '../src/game/clubNameMigration';

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c || process.env.VERBOSE) console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };
const WB = '(?:(?<![\\p{L}\\p{N}])(?=[\\p{L}\\p{N}])|(?<=[\\p{L}\\p{N}])(?![\\p{L}\\p{N}]))';
const RULES = CLUBS.map((r) => new RegExp(r.source.replace(/\\b/g, WB), 'u' + r.flags));
const GERMAN_CC = new Set(['ger', 'gdr', 'aut', 'lie', 'sui', 'bel']);

// --- Alle festen Vereine ---------------------------------------------------------------------
const all: [cc: string, name: string][] = [];
for (const [cc, w] of Object.entries(builtinWorldData())) for (const c of w.clubs) {
  all.push([cc, realClubName(c, 1975, cc)]);
  for (const [y] of c.rename ?? []) all.push([cc, realClubName(c, y, cc)]);
}
for (const c of CT_COUNTRIES) for (const cl of c.clubs) all.push([c.cc, cl.name]);
for (const d of LEAGUE_DEFS) for (const cl of leagueClubsOf(d)) all.push([d.cc, cl.name]);
for (const e of Object.values(allEuroClubs())) all.push([ccOfCountry(e.country), e.name]);

// --- Neue Spiele: erfundene Vereine je Land -----------------------------------------------------
for (const startYear of [1975, 2025]) {
  let seed = 7;
  Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const g = createNewGame({ managedClubId: 'fra', manager: { name: 'X', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' },
    difficulty: 'normal', realisticSquads: true, injuriesEnabled: true, speedMs: 300, startYear } as unknown as Parameters<typeof createNewGame>[0]);
  const by = new Map<string, string[]>();
  for (const c of Object.values(g.euroClubs ?? {})) {
    const k = `${c.country}|${c.name}`;
    by.set(k, [...(by.get(k) ?? []), c.id]);
    all.push([ccOfCountry(c.country), c.name]);
  }
  const dup = [...by].filter(([, v]) => v.length > 1);
  ok(dup.length === 0, `Start ${startYear}: kein Vereinsname doppelt im Land (${by.size} Vereine)${dup.length ? ': ' + dup.slice(0, 8).map(([k]) => k).join(', ') : ''}`);
  // Deutscher Farbname = Name, der sich noch in einen Heimatnamen umformen ließe (Katalanisch „Blau“ bleibt Blau).
  const german = Object.values(g.euroClubs ?? {}).filter((c) => { const cc = ccOfCountry(c.country); return !GERMAN_CC.has(cc) && looksGerman(c.name, c.city) && localClubName(cc, c.name, c.city) !== c.name; });
  ok(german.length === 0, `Start ${startYear}: keine deutschen Farbnamen im Ausland${german.length ? ': ' + german.slice(0, 8).map((c) => `${c.country}:${c.name}`).join(', ') : ''}`);
  // Umstellung alter Spielstände: ein bereits umgestellter Stand bleibt gleich (idempotent).
  ok(g.clubNamesLocal === true, `Start ${startYear}: neues Spiel ist als umgestellt markiert`);
  const before = JSON.stringify(Object.values(g.euroClubs ?? {}).map((c) => c.name));
  delete g.clubNamesLocal;
  migrateLocalClubNames(g);
  ok(JSON.stringify(Object.values(g.euroClubs ?? {}).map((c) => c.name)) === before, `Start ${startYear}: Umstellung ändert neue Spiele nicht`);
}

// --- Echte Namen ---------------------------------------------------------------------------------
const real = all.filter(([, n]) => RULES.some((r) => r.test(n)));
ok(real.length === 0, `keine echten Vereinsnamen (${all.length} Namen)${real.length ? ': ' + [...new Set(real.map(([cc, n]) => `${cc}:${n}`))].slice(0, 12).join(', ') : ''}`);
const sig = all.filter(([cc, n]) => !GERMAN_CC.has(cc) && BLOCKED_SIGS.has(nameSig(n)));
ok(sig.length === 0, `keine Namen aus der Recherche${sig.length ? ': ' + [...new Set(sig.map(([cc, n]) => `${cc}:${n}`))].slice(0, 12).join(', ') : ''}`);

// --- Feste Vereine je Land eindeutig ---------------------------------------------------------------
const seen = new Map<string, Set<string>>();
for (const d of LEAGUE_DEFS) {
  const names = leagueClubsOf(d).map((c) => c.name);
  const dup = names.filter((n, i) => names.indexOf(n) !== i);
  if (dup.length) ok(false, `${d.cc}: Städtevereine doppelt: ${dup.slice(0, 5).join(', ')}`);
  seen.set(d.cc, new Set(names));
}

// --- Beispiele ---------------------------------------------------------------------------------
const ex: [string, string, string | undefined, string][] = [
  ['ger', 'München Rot', undefined, 'München Rot'],
  ['aut', 'Wien Grün-Weiß', undefined, 'Wien Grün-Weiß'],
  ['ita', 'Mailand Rot', undefined, ''],
  ['esp', 'Sevilla Grün-Weiß', undefined, ''],
  ['fra', 'Lyon Rot', undefined, ''],
  ['urs', 'Kiew Weiß', undefined, ''],
];
for (const [cc, de, city, want] of ex) {
  const got = clubName(cc, de, city);
  if (want) ok(got === want, `${cc} ${de} → ${got}`);
  else ok(got !== de && !looksGerman(got), `${cc} ${de} → ${got}`);
}
ok(localClubName('ita', 'Mailand Rot') !== localClubName('ita', 'Mailand Blau'), 'Farben unterscheiden die Namen');

console.log(fails ? `\n${fails} Fehler` : `\nAlles in Ordnung (${all.length} Namen geprüft).`);
process.exit(fails ? 1 : 0);
