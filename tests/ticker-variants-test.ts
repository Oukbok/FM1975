// Textmodus: je Szene mindestens zehn Varianten (Wunsch Pascal 12/2026) und nur bekannte Slots.
//   node scripts/run-ts.mjs tests/ticker-variants-test.ts
import { tickerGrammar } from '../src/data/ticker/narrator';
import { INDOOR_TEXT } from '../src/data/ticker/indoor';
import { INDOOR_MORE } from '../src/data/ticker/indoorMore';
import { withMore } from '../src/data/ticker/duelsMore';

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
if (low.length) { console.log(`FEHL unter zehn Varianten: ${low.join(', ')}`); fail++; }
const all = tickerGrammar();
console.log(`Spiel: ${Object.keys(all).length} Symbole, ${Object.values(all).reduce((s, v) => s + v.length, 0)} Sätze/Bausteine`);
console.log(fail ? `${fail} Fehler` : 'Alle Prüfungen bestanden');
process.exit(fail ? 1 : 0);
