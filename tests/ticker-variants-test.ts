// Textmodus: je Szene mindestens zehn Varianten (Wunsch Pascal 12/2026) und nur bekannte Slots.
//   node scripts/run-ts.mjs tests/ticker-variants-test.ts
import { tickerGrammar } from '../src/data/ticker/narrator';
import { INDOOR_TEXT } from '../src/data/ticker/indoor';
import { INDOOR_MORE } from '../src/data/ticker/indoorMore';
import { withMore } from '../src/data/ticker/duelsMore';
import { DRAW_TEXT } from '../src/data/ticker/draw';
import { Speaker } from '../src/data/ticker/grammar';

// Reine Wortbausteine, die in keinem Satz vorkommen (Vorrat für künftige Sätze) – keine Szene.
const UNUSED_WORDS = new Set(['ball', 'passVerb', 'laeuft', 'strafraum', 'imStrafraum', 'tor', 'schoen', 'bitter', 'ausruf', 'abwehr', 'mittelfeld']);
const SLOTS = new Set(['team', 'opp', 'who', 'b', 'assist', 'keeper', 'hall', 'city', 'round', 'p', 'd', 'a', 'k', 't', 'tn', 'o', 'score', 'home', 'away', 'stadium', 'crowd', 'dist', 'nmin', 'sh', 'sa', 'k_t', 'poss', 'shots', 'shotsn', 'duels', 'passes', 'xg_h', 'xg_a', 'corners', 'xgp']);
let fail = 0;
const low: string[] = [];
for (const [name, g] of [['Spiel', tickerGrammar()], ['Halle', withMore(INDOOR_TEXT, INDOOR_MORE)]] as const) for (const [k, v] of Object.entries(g)) {
  if (UNUSED_WORDS.has(k)) continue;
  if (v.length < 10) low.push(`${name}/${k} (${v.length})`);
  for (const line of v) {
    for (const m of line.matchAll(/\{([a-z_]+)\}/g)) if (!SLOTS.has(m[1])) { console.log(`FEHL unbekannter Slot {${m[1]}} in ${k}: ${line}`); fail++; }
    for (const m of line.matchAll(/#([a-zA-Z_]+)#/g)) if (!g[m[1]]) { console.log(`FEHL unbekanntes Symbol #${m[1]}# in ${k}`); fail++; }
  }
  const dup = v.filter((x, i) => v.indexOf(x) !== i);
  if (dup.length) { console.log(`FEHL doppelt in ${k}: ${dup[0]}`); fail++; }
}
// Auslosung: je Szene, Epoche und Wettbewerb (Landespokal ja/nein) mindestens zehn wählbare Varianten.
const DRAW_SLOTS = new Set(['h', 'a', 'n', 'me', 'round', 'round_n', 'round_g', 'venue', 'grp', 'mates', 'cnt', 'big']);
for (const [k, v] of Object.entries(DRAW_TEXT)) {
  for (const line of v) for (const m of line.matchAll(/\{([a-z_]+)\}/g)) if (!DRAW_SLOTS.has(m[1])) { console.log(`FEHL unbekannter Slot {${m[1]}} in draw/${k}: ${line}`); fail++; }
  if (v.some((x, i) => v.indexOf(x) !== i)) { console.log(`FEHL doppelt in draw/${k}`); fail++; }
  for (const year of [1975, 1989, 1990, 1997, 1998, 2016, 2017, 2030]) for (const cup of [true, false]) {
    let st = 7; const sp = new Speaker({ [k]: v }, () => ((st = (st * 16807) % 2147483647) / 2147483647));
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) { const r = sp.pick(k, { year, flags: new Set(cup ? ['cup'] : []), slots: {} }); if (r) seen.add(r); }
    if (seen.size < 10) low.push(`Auslosung/${k} ${year}${cup ? ' Pokal' : ''} (${seen.size})`);
  }
}
if (low.length) { console.log(`FEHL unter zehn Varianten: ${low.join(', ')}`); fail++; }
const all = tickerGrammar();
console.log(`Spiel: ${Object.keys(all).length} Symbole, ${Object.values(all).reduce((s, v) => s + v.length, 0)} Sätze/Bausteine`);
console.log(fail ? `${fail} Fehler` : 'Alle Prüfungen bestanden');
process.exit(fail ? 1 : 0);
