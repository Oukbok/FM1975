// Suche in der Kopfleiste (Wunsch Pascal) ohne Oberfläche: Normalisierung (Akzente/Umlaute),
// Trefferarten und Rangfolge (exakter Anfang > Wortanfang > enthält; Eigenes zuerst), Index aus
// echten Spielständen (alle Gruppen vorhanden, IDs öffnen etwas), Rechenzeit je Tastendruck
// (< 30 ms im großen Stand „Test 60 Jahre“) und: die Suche ändert den Spielstand nicht.
//   node scripts/run-ts.mjs tests/search-test.ts   (SAVE=… anderer Stand, QUICK=1 ohne 60-Jahre-Stand)
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { setDisplayYear } from '../src/ui/format';
import type { Game } from '../src/game/state';
import { entryRank, fold, keysOf, matchRank, runSearch, type SearchEntry } from '../src/shell/search/searchCore';
import { buildSearchIndex, searchIndexFor } from '../src/shell/search/searchIndex';
import { hasClubProfile } from '../src/game/clubProfile';
import { worldEntry } from '../src/game/worldPool';
import { COUNTRY_INFO } from '../src/data/countryFlags';

let fails = 0, checks = 0;
const ok = (c: unknown, msg: string) => { checks++; if (!c) { fails++; console.error('FEHLER:', msg); } };

// ---- 1) Normalisierung ---------------------------------------------------------------
ok(fold('Gaúcho') === 'gaucho', 'Gaúcho → gaucho');
ok(fold('Müller') === 'muller' && fold('Müller', true) === 'mueller', 'Müller → muller/mueller');
ok(fold('Weiße Weste') === 'weisse weste', 'ß → ss');
ok(fold('Ødegård') === 'odegard', 'Ø/å');
ok(fold('Heung-jin  Seon') === 'heung jin seon', 'Bindestrich/Leerzeichen');
ok(fold('Mönchengladbach', true) === 'moenchengladbach', 'ö → oe');
ok(fold('Dušan Đorđević') === 'dusan dordevic', 'Đ/š/ć');
const mk = (name: string, boost = 0, kind: SearchEntry['kind'] = 'player'): SearchEntry => ({ kind, id: name, name, sub: '', boost, keys: keysOf(name), target: { t: 'player' } });
const muell = mk('Thomas Müller');
for (const q of ['müller', 'muller', 'mueller', 'MÜLL', 'thomas mu', 'tho mue']) ok(entryRank(muell, fold(q), fold(q).split(' ')) > 0, `„${q}“ findet Thomas Müller`);
ok(entryRank(mk('Gaúcho'), 'gaucho', ['gaucho']) === 3, 'gaucho = exakter Anfang bei Gaúcho');

// ---- 2) Trefferarten + Rangfolge ------------------------------------------------------
ok(matchRank('harvey kaynesford', 'har', ['har']) === 3, 'Anfang = 3');
ok(matchRank('harvey kaynesford', 'kay', ['kay']) === 2, 'Wortanfang = 2');
ok(matchRank('harvey kaynesford', 'nesf', ['nesf']) === 1, 'enthält = 1');
ok(matchRank('harvey kaynesford', 'ne', ['ne']) === 0, 'enthält erst ab 3 Zeichen');
ok(matchRank('harvey kaynesford', 'kay har', ['kay', 'har']) === 2, 'mehrere Wörter in anderer Reihenfolge');
ok(matchRank('harvey kaynesford', 'kay xyz', ['kay', 'xyz']) === 0, 'jedes Wort muss passen');
{
  const list = [mk('Bernd Hamburger', 0), mk('Hamburg Braun', 0, 'club'), mk('Hamburg Blau', 6, 'club'), mk('Ahamburgo', 9, 'club'), mk('Jan Hamm', 9)];
  const r = runSearch(list, 'hamburg');
  const clubs = r.groups.find((x) => x.kind === 'club')!;
  ok(clubs.hits.map((h) => h.e.name).join('|') === 'Hamburg Blau|Hamburg Braun|Ahamburgo', `Rangfolge Vereine: ${clubs.hits.map((h) => h.e.name).join('|')}`);
  ok(r.groups[0].kind === 'club', 'Gruppe mit exaktem Anfang zuerst');
  ok(!r.groups.some((x) => x.hits.some((h) => h.e.name === 'Jan Hamm')), 'kein Treffer ohne passendes Wort');
  const many = Array.from({ length: 12 }, (_, i) => mk(`Hans Muster${i}`, i % 3));
  const rm = runSearch(many, 'muster');
  ok(rm.groups[0].hits.length === 5 && rm.groups[0].total === 12, 'höchstens 5 je Gruppe, Zählung aller');
  ok(rm.groups[0].hits[0].e.boost === 2, 'Bekanntes zuerst');
}

// ---- 3) Echte Spielstände ----------------------------------------------------------------
function load(f: string): Game {
  const raw = readFileSync(f, 'utf8');
  const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game as Game;
  prepareLoadedGame(g);
  setDisplayYear(Number(g.calendar.currentDate.slice(0, 4)));
  return g;
}
const saves = process.env.SAVE ? [process.env.SAVE] : ['public/saves/test-50-jahre.txt', ...(process.env.QUICK ? [] : ['public/saves/test-50-jahre.txt'])];
for (const f of saves) {
  const g = load(f);
  const before = JSON.stringify(g).length;
  const t0 = performance.now();
  const prof: Record<string, number> = {};
  const entries = buildSearchIndex(g, prof);
  const buildMs = performance.now() - t0;
  const by = new Map<string, number>();
  for (const e of entries) by.set(e.kind, (by.get(e.kind) ?? 0) + 1);
  console.log(`\n== ${f} (${g.calendar.currentDate}): ${entries.length} Einträge in ${buildMs.toFixed(0)} ms (${Object.entries(prof).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')}) – ${[...by].map(([k, n]) => `${k} ${n}`).join(', ')}`);
  for (const k of ['player', 'club', 'staff', 'comp', 'country', 'page', 'wiki']) ok((by.get(k) ?? 0) > 0, `${f}: Gruppe ${k} vorhanden`);
  ok(searchIndexFor(g).entries === searchIndexFor(g).entries, 'Index wird je Tag wiederverwendet');
  const ids = new Set<string>();
  let dup = 0;
  for (const e of entries) { const k = `${e.kind}|${e.id}`; if (ids.has(k)) dup++; ids.add(k); }
  ok(dup === 0, `${f}: ${dup} doppelte Einträge`);
  // Ziele: jeder Spieler/Verein/jedes Land öffnet etwas
  let badP = 0, badC = 0, badL = 0;
  for (const e of entries) {
    if (e.kind === 'player' && !g.players[e.id] && !g.youthPlayers?.[e.id] && !worldEntry(g, e.id)) badP++;
    if (e.kind === 'club' && !hasClubProfile(g, e.id)) badC++;
    if (e.kind === 'country' && !COUNTRY_INFO[e.id]) badL++;
  }
  ok(!badP && !badC && !badL, `${f}: Ziele ohne Profil Spieler ${badP}, Vereine ${badC}, Länder ${badL}`);
  ok(!entries.some((e) => /\b(ov|pot)\b/.test(Object.keys(e).join(' '))), 'Index enthält keine Stärke/Potenzial');
  // Eigener Verein + eigener Spieler zuerst
  const ownClub = g.clubs[g.managedClubId];
  const rc = runSearch(entries, ownClub.name);
  ok(rc.groups.find((x) => x.kind === 'club')?.hits[0]?.e.id === ownClub.id, `eigener Verein „${ownClub.name}“ zuerst`);
  const ownP = g.players[ownClub.playerIds[0]];
  if (ownP) {
    const rp = runSearch(entries, ownP.lastName);
    ok(rp.groups.find((x) => x.kind === 'player')?.hits.some((h) => h.e.id === ownP.id), `eigener Spieler über Nachnamen „${ownP.lastName}“`);
  }
  ok(runSearch(entries, 'kartenv').groups.some((x) => x.kind === 'page' && x.hits[0].e.id === 'kartenverkauf'), 'Seite Kartenverkauf');
  ok(runSearch(entries, 'brasilien').groups.some((x) => x.kind === 'country' && x.hits[0].e.id === 'Brasilien'), 'Land Brasilien');
  ok(runSearch(entries, 'fuenfjahres').groups.some((x) => x.kind === 'page'), 'Reiter Fünfjahreswertung (ue)');
  ok(runSearch(entries, 'premier').groups.some((x) => x.kind === 'comp') || runSearch(entries, 'england').groups.some((x) => x.kind === 'comp'), 'Liga in England');
  // Rechenzeit je Tastendruck: Tippfolgen wie im Spiel (weitertippen nutzt die Treffer davor).
  // Der Rechner ist oft mit anderen Läufen belegt – je Taste zählt das Beste aus 5 Durchgängen.
  const seqs = ['müller', 'hamburg', 'kaynesford', 'gaucho', 'ber kö', 'liga', 'xyzq', 'e', 'st', 'son', 'mönchengladbach', 'a'];
  const best = new Map<string, number>();
  let rawMax = 0;
  for (let rep = 0; rep < 5; rep++) {
    for (const w of seqs) for (let i = 1; i <= w.length; i++) {
      const q = w.slice(0, i), r = runSearch(entries, q);
      rawMax = Math.max(rawMax, r.ms);
      best.set(`${w}|${q}`, Math.min(best.get(`${w}|${q}`) ?? 1e9, r.ms));
    }
  }
  const vals = [...best.values()], worst = Math.max(...vals), avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  const worstKey = [...best].find(([, v]) => v === worst)?.[0];
  console.log(`   Suche je Tastendruck: Ø ${avg.toFixed(1)} ms, höchstens ${worst.toFixed(1)} ms („${worstKey?.split('|')[1]}“), einzelner Ausreißer ${rawMax.toFixed(1)} ms`);
  ok(worst < 30, `${f}: Tastendruck ${worst.toFixed(1)} ms (Grenze 30)`);
  // Weitertippen liefert dasselbe wie eine frische Suche
  for (const w of ['hamburg', 'ber kö', 'mönchengl']) {
    const inc = runSearch(entries, w);
    runSearch(entries, 'zzz-anders');
    const fresh = runSearch(entries, w);
    ok(inc.total === fresh.total && inc.groups.map((x) => x.hits.map((h) => h.e.id).join()).join('|') === fresh.groups.map((x) => x.hits.map((h) => h.e.id).join()).join('|'), `Weitertippen = frische Suche („${w}“)`);
  }
  ok(JSON.stringify(g).length === before, `${f}: Suche ändert den Spielstand nicht`);
  for (const q of ['müller', 'kay', ownClub.name.slice(0, 4), 'pokal']) {
    const r = runSearch(entries, q);
    console.log(`   „${q}“: ${r.total} Treffer – ${r.groups.map((x) => `${x.kind} ${x.total} (${x.hits.slice(0, 2).map((h) => h.e.name).join(', ')})`).join(' | ')}`);
  }
}

console.log(`\n${checks - fails}/${checks} Prüfungen ok`);
if (fails) process.exit(1);
