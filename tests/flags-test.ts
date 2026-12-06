// =============================================================================
// Jedes Land findet seine Flagge (Fehler 12/2026: Dänemark im Editor ohne Flagge, weil dort der
// Anzeigename „Dänemark“ statt des Schlüssels „Daenemark“ ankam). Geprüft werden alle Listen,
// aus denen Flaggen gezeigt werden: Schlüssel, Anzeigenamen, Nationalitätskürzel, englische
// Datensatz-Codes, Starspieler-Länder, Managerprofil, Weltdaten und Kontinente.
// Aufruf: npm run test:flags
// =============================================================================
import { COUNTRY_INFO, NATIONALITIES, countryInfo, countryOfNat, flagKeyOf } from '../src/data/countryFlags';
import { WORLD_COUNTRIES } from '../src/data/world/countries';
import { COUNTRY_SEEDS, COUNTRY_SPLITS } from '../src/data/worldSeed';
import { LEGEND_COUNTRIES } from '../src/data/legends/types';
import { CT_COUNTRIES } from '../src/data/world/continents/index';
import { legendFlag } from '../src/editor/sections/legendBits';

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c || process.env.VERBOSE) console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };
const NEUTRAL = '#5a636f';
const has = (x: string, what: string) => {
  const info = countryInfo(x);
  ok(!!flagKeyOf(x) && !(info.flag.kind === 'plain' && info.flag.bg === NEUTRAL && !info.flag.marks), `${what}: „${x}“ hat eine Flagge`);
};

// Der gemeldete Fall
ok(flagKeyOf('Dänemark') === 'Daenemark', 'Dänemark → Daenemark');
ok(countryInfo('Dänemark').flag === COUNTRY_INFO.Daenemark.flag, 'Dänemark zeigt die dänische Flagge');
ok(flagKeyOf('den') === 'Daenemark' && flagKeyOf('DEN') === 'Daenemark', 'Kürzel den/DEN → Daenemark');

for (const k of Object.keys(COUNTRY_INFO)) { has(k, 'Schlüssel'); has(COUNTRY_INFO[k].name, 'Anzeigename'); ok(countryOfNat(COUNTRY_INFO[k].code) !== null, `Kürzel ${COUNTRY_INFO[k].code}`); }
for (const n of NATIONALITIES) has(n, 'Managerprofil');
for (const [code, n] of Object.entries(LEGEND_COUNTRIES)) { has(legendFlag(code), `Starspieler ${code}`); has(n, `Starspieler-Name ${code}`); }
for (const c of WORLD_COUNTRIES) { has(c.key, `Weltdaten ${c.cc}`); has(c.name, `Weltdaten-Name ${c.cc}`); has(c.cc, `Datensatz-Code ${c.cc}`); }
for (const s of COUNTRY_SEEDS) has(s.name, 'Hintergrund-Simulation');
for (const sp of COUNTRY_SPLITS) { has(sp.from, 'Teilung'); if (sp.renameRest) has(sp.renameRest, 'Teilung Rest'); for (const p of sp.parts) has(p.name, 'Teilung Teil'); }
for (const c of CT_COUNTRIES as unknown as Record<string, string>[]) for (const f of ['key', 'name'] as const) if (typeof c[f] === 'string') has(c[f], `Kontinent ${c.cc ?? ''}`);

console.log(fails ? `${fails} Fehler` : 'Alle Länder haben eine Flagge.');
process.exit(fails ? 1 : 0);
