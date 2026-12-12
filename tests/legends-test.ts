// =============================================================================
// Starspieler (npm run test:legends, Logik-Teil; früher „Ausnahmetalente“):
// Liste (152 Einträge, verfremdete Namen ≠ Vorbilder, mehr Abwehr/Torhüter), zufällige
// Stars je Jahrgang (20–25, Länder/Positionen, Jahrhunderttalente 1–2 je Jahrzehnt),
// Herkunft in der Jugend des Heimatlandes (Jugendqualität, 1. Liga), Übersee unsichtbar
// bis zum Wechselalter, Ostblock vor der Öffnung nie im Westen, Spielstart mitten in der
// Karriere bei starken Vereinen (Ausländerregel, nie eigener Verein), keine feste Spitze,
// Führung bis 17, Verkauf ins Ausland = Weltspieler (kein Löschen), Determinismus,
// Option aus, Datensatz leer, alter Spielstand, keine Nachrichten.
// =============================================================================
import { readFileSync, readdirSync } from 'node:fs';
import { createNewGame } from '../src/game/newGame';
import { BUILTIN_LEGENDS, LEGENDS, isCentury, starPotRange, stationAt } from '../src/data/legends';
import { careerCutoff } from '../src/game/legendCareer';
import { extraCount, listPerBirthYear } from '../src/game/starGen';
import { defOfKey, initLegends, legendIds, legendsDaily, migrateLegendCaps } from '../src/game/legendsGame';
import { genCenturyCount, genCount, genDef } from '../src/game/starGen';
import { starCands, youthWeightOf } from '../src/game/starPlace';
import { countsAsForeign, matchForeignCap } from '../src/engine/registration';
import { runRatingCeremony, truePotential } from '../src/engine/development';
import { ageOn, defPotential } from '../src/game/legendFactory';
import { applyDataset } from '../src/data/dataset/apply';
import { builtinDataset } from '../src/data/dataset/builtin';
import { migrateLegacyLegends } from '../src/game/playerMigration';
import { isLeagueClub } from '../src/engine/clubEconomy';
import { maturity, tempoOf } from '../src/engine/talent';
import { checkDataset } from '../src/editor/validate';
import { EAST_OPEN, STARS_TARGET, worldKeyOf } from '../src/data/starRules';
import { worldClubs, WP_FIELD as W } from '../src/game/worldPool';
import { isRealSquadClub } from '../src/game/realSquads';
import { worldYouthClub } from '../src/game/worldYouth';
import { sellAbroad } from '../src/game/aiOffers';
import { homeCountryKey } from '../src/game/state';
import type { Game } from '../src/game/state';
import { personOf } from '../src/game/person';

let fails = 0;
const fail = (m: string) => { console.error('FEHLER:', m); fails++; };
const ok = (m: string) => console.log('  ok ', m);
const opts = (legends?: boolean, extra: object = {}) => ({ managedClubId: 'fra', manager: { name: 'T', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' }, difficulty: 'normal', realisticSquads: true, injuriesEnabled: true, speedMs: 0, ...(legends === undefined ? {} : { legends }), ...extra } as any);
// Liste: ältere 152 + Jahrgangslisten (Wunsch Pascal 11/2026: ~10 je Geburtsjahrgang ab 1955).
// Kaderspieler der echten Kader ab 2022 (squads/) haben eigene Prüfungen (tests/squads-test.ts).
const STARS = BUILTIN_LEGENDS.filter((l) => !l.squad);
const N = STARS.length;
/** Geburtsjahrgänge, die bereits vollständig erfasst sind (mindestens COVER_MIN Einträge). */
const COVER: [number, number] = [1955, 2007];
const COVER_MIN = 7;

// --- 1) Liste & Namen ---------------------------------------------------------
if (N < 152) fail(`Liste hat nur ${N} Einträge`);
{
  const per = new Map<number, number>();
  for (const l of STARS) { const y = Number(l.birth.slice(0, 4)); per.set(y, (per.get(y) ?? 0) + 1); }
  const thin = [];
  for (let y = COVER[0]; y <= COVER[1]; y++) if ((per.get(y) ?? 0) < COVER_MIN) thin.push(`${y}: ${per.get(y) ?? 0}`);
  if (thin.length) fail(`Jahrgänge mit zu wenigen Einträgen: ${thin.join(', ')}`);
  const bad = STARS.filter((l) => l.stars == null || l.stars < 1 || l.stars > 5 || l.stars * 2 !== Math.round(l.stars * 2));
  if (bad.length) fail(`Sterne fehlen/ungültig: ${bad.slice(0, 5).map((l) => l.id).join(', ')}`);
  const outside = STARS.filter((l) => { const [lo, hi] = starPotRange(l.stars!); const p = defPotential(l); return p < lo || p > hi; });
  if (outside.length) fail(`Potenzial außerhalb der Sterne: ${outside.slice(0, 5).map((l) => l.id).join(', ')}`);
  ok(`Sterne für alle ${N} Einträge; Jahrgänge ${COVER[0]}–${COVER[1]} je ≥ ${COVER_MIN}`);
}
const ids = new Set(BUILTIN_LEGENDS.map((l) => l.id)), names = new Set(BUILTIN_LEGENDS.map((l) => `${l.firstName} ${l.lastName}`));
if (ids.size !== BUILTIN_LEGENDS.length || names.size !== BUILTIN_LEGENDS.length) fail('IDs/Namen nicht eindeutig');
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/[^a-z ]/g, '').trim();
const lev = (a: string, b: string) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
const doc = readdirSync('docs/research').filter((f) => /^legends.*\.md$/.test(f)).map((f) => readFileSync(`docs/research/${f}`, 'utf8')).join('\n');
const real = new Map<string, string>();
for (const m of doc.matchAll(/^\| ([a-z_-]+) \| ([^|]+) \| [^|]+ \| \d{4}/gm)) real.set(m[1], m[2].trim());
if (real.size !== STARS.length) fail(`Recherche-Tabelle hat ${real.size} Vorbilder`);
const realLast = new Set<string>();
for (const l of STARS) {
  const r = real.get(l.id);
  if (!r) { fail(`${l.id}: kein Vorbild in der Recherche`); continue; }
  const rw = norm(r).split(' '), fake = norm(`${l.firstName} ${l.lastName}`), fw = fake.split(' ');
  const rLast = rw[rw.length - 1], fLast = fw[fw.length - 1];
  realLast.add(rLast);
  if (fake === norm(r)) fail(`${l.id}: echter Name`);
  if (lev(fLast, rLast) < 3) fail(`${l.id}: Nachname „${l.lastName}“ zu nah am Vorbild`);
  if (lev(fw[0], rw[0]) < 2) fail(`${l.id}: Vorname „${l.firstName}“ zu nah am Vorbild`);
}
const code = ['src/data/legends', 'src/game'].flatMap((d) => readdirSync(d).filter((f) => /^legend|\.ts$/.test(f) && (d.endsWith('legends') || f.startsWith('legend') || f.startsWith('star'))).map((f) => readFileSync(`${d}/${f}`, 'utf8'))).join('\n');
const codeN = norm(code.replace(/\n/g, ' ').replace(/Costa Rica/g, ''));
const leaked = [...realLast].filter((n) => n.length >= 5 && new RegExp(`\\b${n}\\b`).test(codeN));
if (leaked.length) fail(`Vorbild-Namen im Code: ${leaked.join(', ')}`); else ok(`${N} Einträge, Namen eindeutig und verfremdet, keine Vorbilder im Code`);
const grp = (p: string) => (p === 'TW' ? 'TW' : ['LIB', 'IV', 'RV', 'LV'].includes(p) ? 'AB' : 'X');
const gk = STARS.filter((l) => grp(l.pos) === 'TW').length, df = STARS.filter((l) => grp(l.pos) === 'AB').length;
if (gk < 15 || df < 25) fail(`zu wenige Torhüter/Verteidiger (${gk}/${df})`); else ok(`Torhüter ${gk}, Verteidiger ${df}`);
const centuries = STARS.filter(isCentury);
if (centuries.length < 4 || centuries.length > 8) fail(`Jahrhunderttalente der Liste: ${centuries.length}`); else ok(`Jahrhunderttalente der Liste: ${centuries.length}`);
const errs = checkDataset(builtinDataset()).filter((i) => i.area === 'Legenden');
if (errs.length) fail('Editor-Prüfung: ' + errs.map((e) => e.text).join(' | ')); else ok('Editor-Prüfung ohne Befund');

// --- 2) Zufällige Starspieler -------------------------------------------------
{
  const salt = '|t1';
  const counts = [], pos = new Map<string, number>(), land = new Map<string, number>();
  for (let y = 1975; y < 2075; y++) {
    const n = genCount(salt, y); counts.push(n);
    for (let i = 0; i < n; i++) { const d = genDef(salt, y, i); pos.set(grp(d.pos), (pos.get(grp(d.pos)) ?? 0) + 1); land.set(d.country, (land.get(d.country) ?? 0) + 1); const [lo, hi] = starPotRange(d.stars!); if (isCentury(d) || d.gamePot! > 95 || d.gamePot! < starPotRange(2.5)[0] || d.gamePot! < lo || d.gamePot! > hi || (i < extraCount(salt, y) && (d.gamePot! < 85 || d.gamePot! > 92))) fail(`zufälliger Star ${d.id} Potenzial ${d.gamePot} (${d.stars} Sterne)`); }
  }
  // Liste + zufällige = STARS_TARGET + Überraschungen je Geburtsjahrgang; mehr Listeneinträge → weniger zufällige, nie negativ.
  for (let y = 1975; y < 2075; y++) { const L = listPerBirthYear(y - 15), n = genCount(salt, y), want = Math.max(0, STARS_TARGET + extraCount(salt, y) - L); if (n !== want) fail(`Zahl ${y}: ${n} bei ${L} Listeneinträgen (erwartet ${want})`); }
  {
    // Jahrhunderttalente zufällig: 96–99; Sterne der Liste → Spanne der Spielskala (5 ★ 96–99, 4,5 ★ 90–95, 4 ★ 85–89).
    const cs = [...Array(200).keys()].map((i) => genDef(salt, 1980 + (i % 60), i, true).gamePot!);
    if (Math.min(...cs) < 96 || Math.max(...cs) > 99) fail(`Jahrhunderttalente zufällig ${Math.min(...cs)}–${Math.max(...cs)}`);
    const r5 = starPotRange(5), r45 = starPotRange(4.5), r4 = starPotRange(4);
    if (r5[0] !== 96 || r45[0] !== 90 || r45[1] !== 95 || r4[0] !== 85 || r4[1] !== 89) fail(`Sterne-Spannen ${JSON.stringify([r4, r45, r5])}`);
    // Unter 4 Sternen (12/2026) nach Liga-Ebenen: lückenlos absteigend bis 0,5 ★ (Amateure), 1 ★ = unterste Ebene.
    const low = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4].map(starPotRange);
    if (low.some((r, i) => i && r[0] !== low[i - 1][1] + 1) || starPotRange(1)[1] > 60 || starPotRange(3.5)[0] < 80 || starPotRange(0.5)[0] < 45) fail(`Sterne-Spannen unter 4 ★ ${JSON.stringify(low)}`);
    const cent = BUILTIN_LEGENDS.filter((l) => l.stars === 5).map(defPotential);
    if (cent.some((p) => p < 96 || p > 99)) fail(`Jahrhunderttalente der Liste ${cent.join(',')}`);
  }
  const total = counts.reduce((a, b) => a + b, 0);
  const share = (k: string) => (pos.get(k) ?? 0) / total;
  if (share('TW') < 0.06 || share('AB') < 0.25) fail(`Positionen unausgewogen (TW ${share('TW')}, Abwehr ${share('AB')})`);
  if (land.size < 25) fail(`zu wenige Länder (${land.size})`);
  if (JSON.stringify(genDef(salt, 1990, 3)) !== JSON.stringify(genDef(salt, 1990, 3))) fail('genDef nicht fest');
  // Jahrhunderttalente je Geburtsjahrzehnt (Liste + zufällig): 1–2 ab den 1960ern.
  const per = new Map<number, number>();
  for (const d of centuries) { const dec = Math.floor(Number(d.birth.slice(0, 4)) / 10) * 10; per.set(dec, (per.get(dec) ?? 0) + 1); }
  for (let y = 1975; y < 2100; y++) { const c = genCenturyCount(salt, y); if (c) per.set(Math.floor((y - 15) / 10) * 10, (per.get(Math.floor((y - 15) / 10) * 10) ?? 0) + c); }
  const bad = [...Array(12).keys()].map((i) => 1960 + i * 10).filter((dec) => dec < 2080 && ((per.get(dec) ?? 0) < 1 || (per.get(dec) ?? 0) > 2));
  if (bad.length) fail(`Jahrhunderttalente je Jahrzehnt außerhalb 1–2: ${bad.map((d) => `${d}er ${per.get(d) ?? 0}`).join(', ')}`);
  ok(`zufällig: ${Math.min(...counts)}–${Math.max(...counts)} je Jahrgang, TW ${Math.round(share('TW') * 100)} %, Abwehr ${Math.round(share('AB') * 100)} %, ${land.size} Länder; Jahrhunderttalente je Jahrzehnt ${[...per.entries()].sort((a, b) => a[0] - b[0]).filter(([d]) => d >= 1960 && d < 2080).map(([d, n]) => `${d % 100}er ${n}`).join(' ')}`);
}

// --- 3) Spielstart 1975 ---------------------------------------------------------
const g = createNewGame(opts());
const msgs0 = personOf(g).messages.length;
if (!g.legends2?.on || g.legends2.v !== 2) fail('Starspieler nicht standardmäßig an / falscher Stand');
const done = g.legends2!.done;
const wmap = (gg: Game) => new Map((gg.worldPool?.p ?? []).map((w) => [w[W.id], w]));
/** Land des Vereins, bei dem ein Starspieler gerade spielt ('home' = Heimatland). */
function whereOf(gg: Game, id: string, wm = wmap(gg)): { land: string; club: string; full: boolean; youth: boolean } | null {
  const wc = worldClubs(gg);
  const p = gg.players[id] ?? gg.youthPlayers[id];
  if (p && gg.clubs[p.clubId]) return { land: homeCountryKey(gg), club: p.clubId, full: true, youth: !!gg.youthPlayers[id] };
  const w = wm.get(id);
  const cid = w ? w[W.club] : worldYouthClub(gg, id);
  if (!cid) return null;
  return { land: gg.simClubs[cid] ? homeCountryKey(gg) : wc.get(cid)?.country ?? '?', club: cid, full: false, youth: !w };
}
let wrong = 0, east = 0, pending = 0, abroadStart = 0;
for (const l of LEGENDS) {
  const pid = done[l.id];
  const age = 1975 - Number(l.birth.slice(0, 4));
  if (!pid) { if (age >= 15 && age <= 34 && l.country !== 'DDR' && !l.squad) { /* Kaderspieler nur über ihre Laufbahn (test:realsquads) */ wrong++; fail(`${l.id}: fehlt beim Start (${age} J.)`); } continue; }
  if (pid === '-' || pid === '~') { if (pid === '~') pending++; continue; }
  const at = whereOf(g, pid);
  if (!at) { wrong++; fail(`${l.id}: nirgends zu finden`); continue; }
  const p = g.players[pid] ?? g.youthPlayers[pid];
  if (p) {
    if (p.fullName !== `${l.firstName} ${l.lastName}` || p.dateOfBirth !== l.birth) fail(`${l.id}: Name/Geburt falsch`);
    if (p.development.consistency !== l.hidden.consistency || p.development.tempo !== l.hidden.tempo) fail(`${l.id}: verdeckte Werte nicht übernommen`);
    if (Math.abs(maturity(p) - l.maturity) > 1e-9 || tempoOf(p) !== l.hidden.tempo) fail(`${l.id}: Körperuhr/Tempo nicht wirksam`);
    if (!l.squad && !p.isYouth && p.clubId === g.managedClubId) /* echte Kaderspieler dürfen im eigenen Verein stehen */ fail(`${l.id}: Profi beim eigenen Verein`);
  }
  if (/legend|legende/i.test(pid)) fail(`${l.id}: Kennung verrät die Legende`);
  const home = worldKeyOf(l.country, 1975);
  // Mit Laufbahn gilt die echte Station (Profi mit 17/18, Jugend bei einem Kontinentalverein).
  const car = stationAt(l.career, careerCutoff(g));
  if (!car && age <= 18 && at.land !== home) { wrong++; fail(`${l.id}: Jugend nicht im Heimatland (${at.land})`); }
  if (age <= 18 && !at.youth && !(car && !car.youth)) fail(`${l.id}: mit ${age} nicht in der Jugend`);
  // Mit echter Laufbahn gilt die echte Station (Emigranten wie ein Ungar 1975 im Westen gab es wirklich).
  if (home && EAST_OPEN[home] && at.land !== home && !car) { east++; fail(`${l.id}: Ostblock-Spieler 1975 in ${at.land}`); }
  if (home && at.land !== home) abroadStart++;
}
const legs0 = legendIds(g);
const capF = matchForeignCap(1975);
// Echte Kader (Top-100-Vereine) übernehmen die historische Besetzung samt Ausländern: dort keine Prüfung.
const over0 = Object.values(g.clubs).filter((c) => isLeagueClub(c) && c.playerIds.length >= 11 && !isRealSquadClub(c.id, 1975)).filter((c) => {
  const f = c.playerIds.map((id) => g.players[id]).filter((x) => x && countsAsForeign(x, 1975));
  return capF != null && f.length > capF && f.some((x) => legs0.has(x.id));
}).map((c) => c.shortName);
if (over0.length) fail(`Startkader: Ausländerregel verletzt (${over0.join(', ')})`);
if (!wrong && !east) ok(`Spielstart 1975: ${legs0.size} Starspieler (Liste + Jugend-Jahrgänge), Jugend im Heimatland, ${abroadStart} im Ausland, Ostblock nur daheim, ${pending} wachsen noch unsichtbar auf; Ausländerregel eingehalten`);
const homeCnt = [...legs0].filter((id) => { const w = whereOf(g, id); return w?.full && !isRealSquadClub(w.club, 1975); }).length;
if (homeCnt > 30) fail(`zu viele Starspieler in der Spielerliga beim Start (${homeCnt})`); else ok(`davon in der Spielerliga (volle Kader): ${homeCnt}`);

// --- 4) Keine feste Spitze ----------------------------------------------------
{
  const pros = LEGENDS.map((l) => ({ l, p: g.players[done[l.id]] })).filter((x) => x.p && !x.p.isYouth);
  const one = pros.sort((a, b) => (defPotential(b.l) - b.p.overall) - (defPotential(a.l) - a.p.overall))[0];
  const p = one.p;
  if ((p.development as { potCap?: number }).potCap != null) fail('feste Spitze potCap noch gesetzt');
  p.development.unfold = 6;
  if (truePotential(p) <= defPotential(one.l)) fail('Entfaltung hebt nicht über das Potenzial des Vorbilds');
  const solo = { [p.id]: p };
  for (let i = 0; i < 14; i++) { p.development.devPoints = 40; runRatingCeremony(solo, g.clubs, g.managedClubId, 'large', `${1976 + i}-06-15`); }
  if (p.overall > truePotential(p)) fail(`Stärke ${p.overall} über dem wahren Potenzial ${truePotential(p)}`);
  else ok(`keine feste Spitze: ${one.l.id} Potenzial ${defPotential(one.l)} → mit Entfaltung ${truePotential(p)}, Stärke ${p.overall} (nie über dem wahren Potenzial)`);
  p.development.unfold = 0;
}

// --- 5) Jahrgänge 1976–2035 (nur 1. Juli, ohne Saisonwechsel) ------------------
{
  const g5 = createNewGame(opts());
  const d5 = g5.legends2!.done;
  let late = 0, bad = 0, eastW = 0, overseas = 0;
  for (let y = 1976; y <= 2035; y++) {
    const date = `${y}-07-01`;
    const before = new Map(Object.entries(d5));
    legendsDaily(g5, date);
    const wm = wmap(g5);
    for (const [k, v] of Object.entries(d5)) {
      if (v === '-' || v === '~') continue;
      const def = defOfKey(g5, k);
      if (!def) continue;
      const age = y - Number(def.birth.slice(0, 4));
      const at = whereOf(g5, v, wm);
      const home = worldKeyOf(def.country, y);
      if (home && at && EAST_OPEN[home] != null && y < EAST_OPEN[home] && at.land !== home && !def.career?.length) { eastW++; if (eastW < 4) fail(`${k}: ${y} vor der Öffnung in ${at.land}`); }
      if (before.has(k) && before.get(k) !== '~') continue;
      if (!at) { bad++; fail(`${k}: ${y} erschienen, aber nicht zu finden`); continue; }
      if (!home) { overseas++; if (at.land === '?' || age < 18) { bad++; fail(`${k}: aus Übersee mit ${age} nach ${at.land}`); } continue; }
      if (age === 15 && at.land !== home) { bad++; fail(`${k}: Jugend nicht im Heimatland (${at.land})`); }
      if (age > 16 && def.country !== 'DDR' && !before.has(k) && !def.id.startsWith('g') && !def.id.startsWith('c')) late++;
    }
  }
  const missing = LEGENDS.filter((l) => !l.squad && !d5[l.id] && ageOn(l.birth, '2035-07-01') >= 15);
  if (missing.length) fail(`nie erschienen: ${missing.map((l) => l.id).join(', ')}`);
  if (!bad && !eastW) ok(`bis 2035: alle mit 15 in der Jugend des Heimatlandes, ${overseas} aus Übersee mit 18+ nach Europa, Ostblock nie vor der Öffnung im Westen (${late} Nachzügler)`);
  if (personOf(g5).messages.length !== personOf(createNewGame(opts())).messages.length) fail(`Nachrichten durch Starspieler: ${personOf(g5).messages.length - msgs0}`); else ok('keine Nachrichten');
  // Gewichtung: Jugend in der 1. Liga, Vereine mit besserer Jugend häufiger.
  const cands = starCands(g5, 2035);
  let t1 = 0, all = 0;
  for (const [k, v] of Object.entries(d5)) {
    if (!/^g/.test(k) || v === '-' || v === '~') continue;
    const at = whereOf(g5, v, wmap(g5));
    const c = at ? cands.find((x) => x.id === at.club) : undefined;
    if (!c) continue;
    all++; if (c.level <= 1) t1++;
  }
  if (all && t1 / all < 0.75) fail(`nur ${Math.round(t1 / all * 100)} % der zufälligen Stars in einer 1. Liga`); else ok(`zufällige Stars: ${Math.round(t1 / Math.max(1, all) * 100)} % in einer 1. Liga (n = ${all})`);
  const deCands = cands.filter((c) => c.country === 'Deutschland');
  const sorted = [...deCands].sort((a, b) => youthWeightOf(b) - youthWeightOf(a));
  if (youthWeightOf(sorted[0]) <= youthWeightOf(sorted[sorted.length - 1])) fail('Jugendgewicht ohne Unterschied');
}

// --- 6) Verkauf ins Ausland: Weltspieler statt Löschen -------------------------
{
  const g6 = createNewGame(opts());
  const key = Object.keys(g6.legends2!.done).find((k) => { const p = g6.players[g6.legends2!.done[k]]; return p && !p.isYouth && p.age <= 30 && p.overall <= 85 && p.clubId !== g6.managedClubId; })!;
  const p = g6.players[g6.legends2!.done[key]];
  const name = p.fullName;
  sellAbroad(g6, p, g6.clubs[p.clubId], 'Ausland', 0, g6.calendar.currentDate);
  const nid = g6.legends2!.done[key];
  const w = g6.worldPool!.p.find((x) => x[W.id] === nid);
  if (!w || `${w[W.first]} ${w[W.last]}` !== name || g6.players[p.id]) fail(`Verkauf ins Ausland: ${name} nicht als Weltspieler weitergeführt`);
  else ok(`Verkauf ins Ausland: ${name} spielt bei ${worldClubs(g6).get(w[W.club])?.name} weiter (Eintrag nachgeführt)`);
}

// --- 7) Determinismus ---------------------------------------------------------
{
  const base = createNewGame(opts(false));
  const placed = (gg: Game) => Object.entries(gg.legends2!.done).map(([k, v]) => `${k}@${whereOf(gg, v)?.club ?? v}`).sort().join();
  const ga = structuredClone(base), gb = structuredClone(base);
  initLegends(ga, true); initLegends(gb, true);
  if (!placed(ga) || placed(ga) !== placed(gb)) fail('nicht deterministisch'); else ok('deterministisch je Spielstand-Salz');
  // Fester Verein im Editor
  const fixedDef = LEGENDS.find((l) => l.country === 'GER' && Number(l.birth.slice(0, 4)) >= 1962)!;
  const keep = fixedDef.club;
  fixedDef.club = 'kln';
  const g3 = createNewGame(opts());
  for (let y = 1976; y <= 1990; y++) legendsDaily(g3, `${y}-07-01`);
  const at = whereOf(g3, g3.legends2!.done[fixedDef.id]);
  if (at?.club !== 'kln') fail(`fester Jugendverein nicht beachtet (${at?.club})`); else ok('fester Jugendverein beachtet');
  fixedDef.club = keep;
}

// --- 8) Spielstart 2010, Ausland England --------------------------------------
for (const [label, o] of [['Start 2010', { startYear: 2010 }], ['Heimatland England 1975', { country: 'eng', managedClubId: 'eng-derby' }]] as const) {
  const gx = createNewGame(opts(true, o));
  const year = Number(gx.season.slice(0, 4));
  const ids = legendIds(gx);
  const full = [...ids].filter((id) => whereOf(gx, id)?.full && !gx.youthPlayers[id]).length;
  const lands = new Map<string, number>();
  for (const id of ids) { const at = whereOf(gx, id); if (at) lands.set(at.land, (lands.get(at.land) ?? 0) + 1); }
  const squadPids = new Set(LEGENDS.filter((l) => l.squad).map((l) => gx.legends2!.done[l.id]));
  const own = [...ids].filter((id) => !squadPids.has(id) && gx.players[id]?.clubId === gx.managedClubId).length;
  if (own) fail(`${label}: ${own} Profis beim eigenen Verein`);
  // Seit den Jahrgangslisten (~10 je Jahrgang) sind beim späten Start viel mehr Stars da; Maßstab: Anteil statt fester Zahl.
  if (full > Math.max(25, ids.size * 0.2)) fail(`${label}: ${full} von ${ids.size} Profis in der Spielerliga (Masseneinwanderung)`);
  ok(`${label}: ${ids.size} Starspieler, ${full} Profis in der Spielerliga, Länder ${[...lands.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `${k} ${n}`).join(', ')} (${year})`);
}

// --- 9) Option aus, Datensatz leer, alte Spielstände --------------------------
const off = createNewGame(opts(false));
legendsDaily(off, '1980-07-01');
if (off.legends2?.on || Object.keys(off.legends2?.done ?? {}).length) fail('Option aus erzeugt Starspieler'); else ok('Option aus: keine Starspieler');
const empty = builtinDataset(); empty.legendsV2 = [];
applyDataset(empty);
if (LEGENDS.length) fail('leere Datensatz-Liste schaltet nicht ab');
const ge = createNewGame(opts());
if (Object.keys(ge.legends2!.done).some((k) => !/^[gc]\d/.test(k))) fail('leere Liste erzeugt trotzdem Listen-Stars');
applyDataset(null);
if (LEGENDS.length !== BUILTIN_LEGENDS.length) fail('Standard-Liste nach Zurücksetzen nicht da'); else ok('Datensatz: leere Liste = keine Listen-Stars, Standard = alle');
const before = legendIds(g).size;
migrateLegacyLegends(g);
if (legendIds(g).size !== before || !g.legends2) fail('Alt-Migration entfernt Starspieler-Felder'); else ok('Alt-Migration lässt neue Felder stehen');
{
  const gm = createNewGame(opts());
  const any = gm.players[[...legendIds(gm)].find((id) => gm.players[id])!];
  (any.development as { potCap?: number }).potCap = 80; delete gm.legends2!.v; delete gm.legends2!.gy;
  migrateLegendCaps(gm);
  if ((any.development as { potCap?: number }).potCap != null || gm.legends2!.v !== 2 || gm.legends2!.gy == null) fail('Migration: potCap/Stand'); else ok('Migration: feste Spitze entfernt, Stand 2');
}
const old = createNewGame(opts());
delete (old as any).legends2;
legendsDaily(old, '1980-07-01');
if (old.legends2) fail('alter Spielstand bekommt Starspieler'); else ok('alter Spielstand ohne Feld: keine Starspieler');

if (fails) { console.error(`${fails} Fehler`); process.exit(1); }
console.log('Starspieler-Test bestanden.');
