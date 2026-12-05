// =============================================================================
// Andere Kontinente + Weltpokal/Klub-WM ohne UI (npm run test:continents):
//  1. Langlauf 40+ Saisons Hintergrund (Meister je Land, Kontinentalpokale, Weltpokal/Klub-WM
//     mit Europas Landesmeister aus der Hintergrund-Welt): Format je Epoche, Rechenzeit, Speicher.
//  2. Eigener Verein als Europapokalsieger je Epoche (1977 Hin/Rück, 1985 Tokio, 1999 Klub-WM 2000,
//     2010 sieben Teams, 2024 Interkontinentalpokal, 2025 große Klub-WM): Termine im Kalender, Vorschau,
//     Textmodus-Vorbereitung, eigenes Spiel über findOwnMatchDue, Speichern/Laden davor und danach,
//     Spielbericht, Prämie, Titel in der Vitrine.
//  3. Alter Spielstand (Vorlage ohne Kontinente): Laden + Saisonwechsel rüsten nach, keine Fehler.
//  4. Speicher: Spielstand mit 40 Jahren Kontinent-Historie gegen ohne (Ziel < +3 %).
// =============================================================================
import { readFileSync } from 'node:fs';
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
import { createNewGame } from '../src/game/newGame';
import { processDay, type DayUi } from '../src/game/day';
import { findMatch, findOwnMatchDue, quickSimOwnMatch, createOwnMatchSim } from '../src/game/ownMatch';
import { buildPrematch } from '../src/game/prematch';
import { startNextSeason } from '../src/game/season';
import { saveGame, loadGame } from '../src/engine/save';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import type { Game } from '../src/game/state';
import { continentsState, cupTeamIds, ensureContinents, nationalChampion } from '../src/game/continents';
import { icState, icStateOf, setupIntercontinental } from '../src/game/intercontinental';
import { icPlansFor } from '../src/data/world/continents/intercontinental';
import { CONTINENTS, CT_COUNTRIES, isContinentalId } from '../src/data/world/continents';
import { titlesOf } from '../src/game/clubRecords';
import { trophiesOf } from '../src/game/trophyCabinet';
import { clubStrength, drawClubName } from '../src/game/cupDraw';
import { ownFixtureOn } from '../src/game/euroFixture';
import { worldCompSeasons, worldCompSnapshot, worldCompWinners } from '../src/game/worldCupsView';
import { continentProfile } from '../src/game/continentProfile';
import { countryRef } from '../src/game/countryProfile';

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; }, clear: () => store.clear(),
};
let fails = 0;
const ok = (c: unknown, l: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${l}`); if (!c) fails++; };
const ui: DayUi = { onOwnMatchDue() {}, onOwnMatch() {}, onRatingCeremony() {}, onSeasonEnd() {}, onCupDraw: (d) => d.involvesMe, onCampEnd: () => true, onTransferWindow: () => true, onIndoorShow: () => false };
const make = (year: number, club = 'muc', hist = 'medium') => {
  const g = createNewGame({ managedClubId: club, manager: { name: 'T', nationality: 'GER', birthYear: year - 35, style: 'balanced', background: 'newcomer' } as any, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300, startYear: year, historyMode: hist } as any);
  (g as any).simAutoManage = true;
  return g;
};
const lz = (g: Game) => compressToUTF16(JSON.stringify(g)).length;

// ---------------------------------------------------------------------------
// 1) Langlauf Hintergrund: 1975 → 2034 (60 Saisons, mind. 40 gefordert)
// ---------------------------------------------------------------------------
{
  const g = make(1975);
  (g as any).managedClubId = 'x_niemand'; // Hintergrund pur: dein Verein qualifiziert sich sonst über die Rangliste für die große Klub-WM
  const euroTop = () => Object.values(g.euroClubs!).filter((e) => !isContinentalId(e.id)).sort((a, b) => b.strength - a.strength);
  const per: number[] = [];
  const formats = new Map<string, Set<string>>();
  for (let y = 1976; y <= 2034; y++) {
    g.season = `${y}/${String((y + 1) % 100).padStart(2, '0')}`;
    const t0 = performance.now();
    ensureContinents(g, y);
    const top = euroTop();
    // Europas Spitze wie in einem echten Langlauf (Hintergrund-Welt: ≈ 79 bis 1995, 82 um 2005, 83 heute).
    const lvl = y <= 1995 ? 79 : y <= 2005 ? 79 + ((y - 1995) * 3) / 10 : Math.min(83, 82 + (y - 2005) / 20);
    top.slice(0, 8).forEach((e, i) => { e.strength = lvl - i * 0.5; });
    setupIntercontinental(g, { ec: top[(y * 7) % 6].id, ecRu: top[((y * 7) % 6) + 1].id });
    per.push(performance.now() - t0);
    for (const p of icPlansFor(y)) (formats.get(p.format) ?? formats.set(p.format, new Set()).get(p.format)!).add(String(y));
  }
  const st = continentsState(g)!;
  const ic = icState(g);
  ok(per.length >= 40, `Langlauf: ${per.length} Saisons`);
  const avg = per.reduce((a, b) => a + b, 0) / per.length;
  ok(avg < 25, `Rechenzeit je Saison Ø ${avg.toFixed(2)} ms (max ${Math.max(...per).toFixed(1)} ms)`);
  // Meister je Land jedes Jahr mit Liga
  const bra = [1980, 1995, 2010, 2030].map((y) => nationalChampion(g, 'bra', y));
  ok(bra.every(Boolean), `Brasilien-Meister: ${bra.map((id) => drawClubName(g, id!)).join(', ')}`);
  const usaGap = nationalChampion(g, 'usa', 1990);
  ok(!usaGap && nationalChampion(g, 'usa', 1980) && nationalChampion(g, 'usa', 2000), 'USA: Meister 1980/2000, keine Liga 1990');
  // Kontinentalpokale je Epoche
  const cupYears = (k: keyof typeof CONTINENTS) => Object.keys(st.cups).filter((y) => st.cups[+y][k]).length;
  ok(cupYears('sa') >= 55 && cupYears('af') >= 55, `Kontinentalpokale: SA ${cupYears('sa')}, AF ${cupYears('af')}, AS ${cupYears('as')}, NA ${cupYears('na')}, OC ${cupYears('oc')}`);
  ok(!st.cups[1980]?.as && st.cups[1990]?.as && !st.cups[1990]?.oc && st.cups[2010]?.oc, 'Asien 1972–1985 ohne Pokal, Ozeanien erst später');
  ok(!cupTeamIds(st.cups[2030]!.oc!).some((id) => id.includes('_aus_')) && cupTeamIds(st.cups[2030]!.as!).some((id) => id.includes('_aus_')), 'Australien ab 2006 in Asien');
  // Formate je Epoche im Archiv
  const arc = (y: number, key: string) => ic.archive.filter((a) => a.season.startsWith(`${y}/`) && a.key === key);
  const wp76 = arc(1976, 'wp')[0], wp85 = arc(1985, 'wp')[0];
  ok(wp76 && wp76.format === 'legs2' && (wp76.winner ? wp76.score.includes(',') : !!wp76.note), `1976 Transatlantik-Pokal Hin/Rück: ${wp76?.winner ? `${drawClubName(g, wp76.winner)} ${wp76.score}` : wp76?.note}`);
  ok(wp85?.format === 'tokyo' && !wp85.score.includes(','), `1985 Transatlantik-Pokal Tokio: ${drawClubName(g, wp85?.winner ?? '')} ${wp85?.score}`);
  const c99 = arc(1999, 'cwc')[0];
  ok(c99?.format === 'cwc2000' && arc(1999, 'wp').length === 1, `1999/2000: Transatlantik-Pokal + Klub-Weltturnier 2000 (${c99?.format}), Sieger ${drawClubName(g, c99?.winner ?? '')}`);
  ok(!arc(2001, 'cwc').length && arc(2001, 'wp').length === 1, '2001: kein Klub-Weltturnier, Transatlantik-Pokal in Tokio');
  ok(arc(2005, 'cwc')[0]?.format === 'six' && !arc(2005, 'wp').length, '2005: Klub-Weltturnier mit 6 Teams, kein Transatlantik-Pokal mehr');
  ok(arc(2015, 'cwc')[0]?.format === 'seven', `2015: Klub-Weltturnier mit 7 Teams (Gastgeber), Sieger ${drawClubName(g, arc(2015, 'cwc')[0]?.winner ?? '')}`);
  ok(arc(2024, 'icup')[0]?.m?.length === 5 && !arc(2024, 'cwc').length, '2024: Kontinentalsieger-Pokal (5 Spiele), kein altes Klub-Weltturnier');
  const big = arc(2025, 'big')[0];
  ok(big?.m?.length === 63 && big.groups?.length === 8 && arc(2025, 'icup').length === 1, `2025: großes Klub-Weltturnier 32 Teams (${big?.m?.length} Spiele) + Kontinentalsieger-Pokal; Sieger ${drawClubName(g, big?.winner ?? '')}`);
  ok(arc(2029, 'big').length === 1 && !arc(2027, 'big').length, 'großes Klub-Weltturnier alle vier Jahre (2029 ja, 2027 nein)');
  // Bilanz Europa je Epoche
  for (const [a, b] of [[1976, 1979], [1980, 2004], [2005, 2023], [2024, 2034]]) {
    const l = ic.archive.filter((x) => x.winner && x.key !== 'big' && +x.season.slice(0, 4) >= a && +x.season.slice(0, 4) <= b);
    const eu = l.filter((x) => !isContinentalId(x.winner)).length;
    console.log(`     Europa gewinnt ${a}–${b}: ${eu} von ${l.length} (Südamerika ${l.filter((x) => x.winner.includes('_ct_') && CT_COUNTRIES.find((c) => x.winner.includes(`_${c.cc}_`))?.conf[0][1] === 'sa').length})`);
  }
  // Anzeige
  ok(worldCompSeasons(g, 'cwc').length >= 20 && worldCompSnapshot(g, 'cwc', '2023/24')?.rounds.length === 5, `Wettbewerbe › Welt: Klub-Weltturnier mit Saisons und Turnierbaum (2023/24: Play-off bis Finale: ${worldCompSnapshot(g, 'cwc', '2023/24')?.rounds.map((r) => r.name).join(', ')})`);
  ok(worldCompSnapshot(g, 'wp', '1990/91')?.title.startsWith('Transatlantik-Pokal'), 'Wettbewerbe › Welt: ältere Saison ohne Einzelspiele (nur Sieger/Finale)');
  // Modus je Epoche (data/world/continents/cupFormats.ts): Gruppen, Qualifikation, K.-o.
  const ko = (k: Parameters<typeof worldCompSnapshot>[1], y: string) => worldCompSnapshot(g, k, y)?.rounds.filter((r) => !r.name.includes('Qualifikation')).map((r) => r.name).join(', ');
  const sa30 = worldCompSnapshot(g, 'sa', '2030');
  ok(sa30?.groups?.length === 8 && ko('sa', '2030') === 'Achtelfinale, Viertelfinale, Halbfinale, Finale' && sa30.teams.length >= 40 && sa30.teams.some((id) => id.includes('_bol_')),
    `Südamerika-Pokal 2030: ${sa30?.teams.length} Teams (mit Bolivien), ${sa30?.groups?.length} Gruppen, ${ko('sa', '2030')}`);
  const af30 = worldCompSnapshot(g, 'af', '2030');
  ok(af30?.groups?.length === 4 && af30.rounds.some((r) => r.name.includes('Qualifikation')) && af30.teams.length > 40, `Afrikanische Meisterliga 2030: ${af30?.teams.length} Teams, Qualifikation + ${af30?.groups?.length} Gruppen, ${ko('af', '2030')}`);
  const as30 = worldCompSnapshot(g, 'as', '2030');
  ok(as30?.groups?.length === 2 && as30.groups[0].rows.length === 12 && as30.groups[0].rows[0].played === 8, `Asien 2030: Ligaphase 2 × 12, 8 Spiele je Team, ${ko('as', '2030')}`);
  ok(worldCompSnapshot(g, 'na', '2030')?.teams.some((id) => id.includes('_hon_')) && ko('na', '2030')?.startsWith('Achtelfinale'), `Nord-/Mittelamerika 2030: mit Honduras, ${ko('na', '2030')}`);
  const sa30b = worldCompSnapshot(g, 'sa', '2030')!;
  ok(sa30b.groups!.every((gr) => gr.rows.length === 4), 'Südamerika 2030: alle Gruppen mit vier Teams');
  ok(worldCompSnapshot(g, 'cwc', '2025/26')?.groups?.length === 8, 'Wettbewerbe › Welt: Gruppen des großen Klub-Weltturniers');
  ok(worldCompWinners(g, 'sa').some((w) => w.pre) && worldCompWinners(g, 'sa').some((w) => !w.pre), 'Siegerliste Südamerika: echte Sieger vor dem Start + gespielte');
  // Weitere Kontinentalpokale (Pokalsieger-/Zweitwettbewerbe, data/world/continents/secondCups.ts)
  const c2 = st.c2 ?? {};
  const c2Years = (id: string) => Object.keys(c2).filter((y) => c2[+y][id]).map(Number);
  ok(c2Years('af_pp').length === 29 && Math.min(...c2Years('af_pp')) === 1975 && Math.max(...c2Years('af_pp')) === 2003, `Afrika Pokalsieger 1975–2003 (${c2Years('af_pp').length} Jahre)`);
  ok(c2Years('na_pp').join(',') === '1991,1993,1994,1995', `Nord-/Mittelamerika Pokalsieger nur 1991, 1993–1995 (${c2Years('na_pp').join(',')})`);
  ok(c2Years('sa_sc').length === 10 && c2Years('sa_vb').length === 8 && c2Years('sa_su').length === 4 && c2Years('sa_no').length === 4, 'Südamerika: Pokal der Sieger 1988–97, Verbandspokal 1992–99, Süden/Norden 1998–2001');
  ok(c2Years('sa_sp')[0] === 2002 && c2Years('af_cp')[0] === 2004 && c2Years('as_pp')[0] === 1991 && c2Years('as_cp')[0] === 2004 && !c2Years('as_cp').includes(2020) && c2Years('na_ml')[0] === 2017,
    'Einführungsjahre: Südamerika-Pokal 2002, Afrika-Pokal 2004, Asien Pokalsieger 1991, Asien-Pokal 2004 (2020 ausgefallen), Mittelamerika 2017');
  const sp30 = worldCompSnapshot(g, 'sa_sp', '2030');
  const main30 = new Set(cupTeamIds(st.cups[2030]!.sa!));
  ok(sp30?.groups?.length === 8 && ko('sa_sp', '2030') === 'Achtelfinale, Viertelfinale, Halbfinale, Finale' && sp30.teams.length >= 50,
    `Südamerika-Pokal 2030: ${sp30?.teams.length} Teams, ${sp30?.groups?.length} Gruppen, ${ko('sa_sp', '2030')}`);
  const drops = sp30!.teams.filter((id) => main30.has(id)).length;
  ok(drops >= 8 && drops <= 12, `Südamerika-Pokal 2030: ${drops} Absteiger aus dem Pokal der Landesmeister`);
  const cp30 = worldCompSnapshot(g, 'af_cp', '2030');
  ok(cp30?.groups?.length === 4 && cp30.teams.length > 40, `Afrika-Pokal 2030: ${cp30?.teams.length} Teams, ${ko('af_cp', '2030')}`);
  const ml30 = worldCompSnapshot(g, 'na_ml', '2030');
  ok(ml30?.groups?.length === 4 && ml30.groups.every((x) => x.rows.length === 5) && !ml30.teams.some((id) => id.includes('_mex_') || id.includes('_usa_')), `Mittelamerika-Pokal 2030: 4 Gruppen zu 5, ohne Mexiko/USA (${ml30?.teams.length} Teams)`);
  const ac30 = worldCompSnapshot(g, 'as_cp', '2030');
  ok(ac30?.groups?.length === 8 && ac30.teams.some((id) => id.includes('_jpn_')), `Asiatische Meisterliga 2 2030: ${ac30?.teams.length} Teams, ${ko('as_cp', '2030')}`);
  ok(worldCompWinners(g, 'sa_sp').length === 33 && worldCompSeasons(g, 'af_cp').length === 31, 'Siegerlisten/Saisons der weiteren Pokale');
  console.log(`     Sieger Südamerika-Pokal: ${worldCompWinners(g, 'sa_sp').slice(0, 6).map((w) => `${w.season} ${drawClubName(g, w.winner)}`).join(', ')}`);
  const prof = continentProfile(g, 'Brasilien');
  ok(prof && prof.seasons.length > 40 && prof.clubs.length >= 8, `Länderprofil Brasilien: ${prof?.seasons.length} Meister, ${prof?.clubs.length} Vereine, ${prof?.cupWins.length} Kontinentaltitel`);
  ok(countryRef(g, 'Brasilien').kind === 'continent' && countryRef(g, 'Japan').kind === 'continent', 'Länderprofil: Art „continent“');
  const bytes = JSON.stringify(st).length + JSON.stringify(ic).length;
  console.log(`     Speicher nach ${per.length} Saisons: Kontinente ${JSON.stringify(st).length} B, Transatlantik-Pokal-Archiv ${JSON.stringify(ic).length} B (roh), komprimiert ${compressToUTF16(JSON.stringify({ st, ic })).length * 2} B`);
  // 12/2026: + weitere Kontinentalpokale (12 Wettbewerbe, Details 8 Jahre) ≈ +45 kB roh.
  ok(bytes < 200000, `Speicher roh ${bytes} B`);
}

// ---------------------------------------------------------------------------
// 1b) Frühe Epochen des Modus (Südamerika mit Halbfinalgruppen, Afrika reines K.-o., Asien-Endrunde)
// ---------------------------------------------------------------------------
{
  const g = make(1975);
  (g as any).managedClubId = 'x_niemand';
  for (let y = 1976; y <= 1990; y++) { g.season = `${y}/${String((y + 1) % 100).padStart(2, '0')}`; ensureContinents(g, y); }
  const names = (k: Parameters<typeof worldCompSnapshot>[1], y: string) => worldCompSnapshot(g, k, y)?.rounds.map((r) => r.name).join(', ');
  const sa = worldCompSnapshot(g, 'sa', '1984');
  ok(sa?.groups?.length === 7 && sa.groups.filter((x) => x.name.startsWith('Halbfinalgruppe')).length === 2 && names('sa', '1984') === 'Finale' && sa.teams.length === 21,
    `Südamerika 1984: ${sa?.teams.length} Teams, 5 Gruppen + 2 Halbfinalgruppen, ${names('sa', '1984')}`);
  const sa2 = worldCompSnapshot(g, 'sa', '1989');
  ok(sa2?.groups?.length === 5 && names('sa', '1989') === 'Achtelfinale, Viertelfinale, Halbfinale, Finale', `Südamerika 1989: 5 Gruppen, ${names('sa', '1989')}`);
  const af = worldCompSnapshot(g, 'af', '1985');
  ok(!af?.groups && af!.rounds.some((r) => r.name.includes('Qualifikation')) && names('af', '1985')!.endsWith('Achtelfinale, Viertelfinale, Halbfinale, Finale') && af!.teams.length > 30,
    `Afrika 1985: ${af?.teams.length} Meister im K.-o. (${names('af', '1985')})`);
  const as = worldCompSnapshot(g, 'as', '1990');
  ok(as?.groups?.length === 2 && names('as', '1990')?.endsWith('Halbfinale, Finale'), `Asien 1990: Endrunde 2 Gruppen, ${names('as', '1990')}`);
  const pp = worldCompSnapshot(g, 'af_pp', '1985');
  ok(pp && pp.teams.length > 30 && !pp.groups && !pp.teams.some((id) => cupTeamIds(continentsState(g)!.cups[1985]!.af!).includes(id)), `Afrika Pokalsieger 1985: ${pp?.teams.length} Teams, keiner aus dem Pokal der Landesmeister (${names('af_pp', '1985')})`);
  const sc = worldCompSnapshot(g, 'sa_sc', '1989');
  const formerSa = new Set(worldCompWinners(g, 'sa').filter((w) => +w.season < 1989).map((w) => w.winner));
  ok(sc && sc.teams.length >= 5 && sc.teams.every((id) => formerSa.has(id)), `Pokal der Südamerika-Sieger 1989: ${sc?.teams.length} frühere Sieger`);
  ok(nationalChampion(g, 'bol', 1989) && nationalChampion(g, 'sen', 1989) && !nationalChampion(g, 'bol', 1980), 'Meister auch der Länder ohne Kontinentaldaten (Bolivien, Senegal; nach drei Jahren nur noch in der Welt-Historie)');
}

// ---------------------------------------------------------------------------
// 2) Eigener Verein als Europapokalsieger
// ---------------------------------------------------------------------------
async function roundTrip(g: Game, slot: string): Promise<Game> {
  delete (g as any).simAutoManage;
  const okSave = await saveGame(slot, { name: slot, managerName: 'T', clubName: 'T', clubId: g.managedClubId, season: g.season, gameDate: g.calendar.currentDate }, g);
  const l = (await loadGame<Game>(slot))!.game;
  prepareLoadedGame(l);
  (l as any).simAutoManage = true;
  if (!okSave) throw new Error('Speichern fehlgeschlagen');
  return l;
}
let wonOnce = false;
for (const [year, key, until, label] of [
  [1977, 'wp', '1977-12-31', 'Transatlantik-Pokal Hin/Rück'], [1985, 'wp', '1985-12-31', 'Transatlantik-Pokal Tokio'], [1999, 'cwc', '2000-01-20', 'Klub-Weltturnier 2000'],
  [2010, 'cwc', '2010-12-31', 'Klub-Weltturnier 7 Teams'], [2024, 'icup', '2024-12-31', 'Kontinentalsieger-Pokal'], [2025, 'big', '2025-08-05', 'Klub-Weltturnier 32 Teams'],
] as const) {
  let g = make(year);
  const ecRu = Object.values(g.euroClubs!).sort((a, b) => b.strength - a.strength)[0].id;
  setupIntercontinental(g, { ec: 'muc', ecRu });
  const ev = icState(g).events.find((e) => e.key === key);
  ok(ev && ev.teams.includes('muc'), `${year} ${label}: Ereignis mit deinem Verein (${ev?.teams.length} Teams)`);
  if (!ev) continue;
  const cal = g.calendar.events.filter((e) => e.type === 'super_cup' && e.matchId?.startsWith('ic_'));
  const mine = cal.filter((e) => ownFixtureOn(g, e));
  ok(cal.length && mine.length, `${year}: ${cal.length} Termine, eigene ${mine.map((e) => e.date).join(', ')}`);
  ok(!mine.some((e) => g.fixtures.some((f) => (f.homeClubId === 'muc' || f.awayClubId === 'muc') && Math.abs(Date.parse(f.date) - Date.parse(e.date)) < 2 * 86400000)), `${year}: kein Ligaspiel am Vortag/Tag/Folgetag`);
  g = await roundTrip(g, `ct-${year}a`);
  ok(icStateOf(g)?.events.find((e) => e.key === key)?.matches.length === ev.matches.length, `${year}: Speichern/Laden vor dem Spiel`);
  let own = 0, preview = 0, text = 0, guard = 0;
  while (g.calendar.currentDate < until && guard++ < 800) {
    if (processDay(g, ui)) continue;
    const due = findOwnMatchDue(g);
    if (!due) { processDay(g, ui); continue; }
    if (/Transatlantik-Pokal|Klub-Welt|Kontinentalsieger/.test(due.label)) {
      own++;
      const pm = buildPrematch(g, due);
      if (pm.opp.name && pm.opp.id) preview++;
      if (own === 1) { const sim = createOwnMatchSim(g, due, false); if (sim) text++; if (own === 1) console.log(`     Vorschau: ${pm.home.name} – ${pm.away.name} (${pm.opp.country ?? 'Europa'}, ${pm.distance != null ? Math.round(pm.distance) + ' km' : 'ohne Karte'}), ${due.label}`); }
    }
    quickSimOwnMatch(g, due);
    processDay(g, ui);
  }
  const ev2 = icStateOf(g)!.events.find((e) => e.key === key)!;
  ok(own >= 1 && preview === own && text === 1, `${year}: ${own} eigene Spiele über findOwnMatchDue, Vorschau + Textmodus vorbereitet`);
  ok(ev2.winner && ev2.matches.every((m) => m.played || !m.home), `${year}: Sieger ${drawClubName(g, ev2.winner ?? '')} (${ev2.runnerUp ? drawClubName(g, ev2.runnerUp) : '-'})`);
  const m = ev2.matches.find((x) => x.match && (x.home === 'muc' || x.away === 'muc'));
  ok(m?.match && findMatch(g, m.match.id), `${year}: Spielbericht ${drawClubName(g, m!.home)} – ${drawClubName(g, m!.away)} ${m?.hg}:${m?.ag}`);
  const opp = m ? (m.home === 'muc' ? m.away : m.home) : '';
  if (isContinentalId(opp)) ok(g.clubs[opp]?.playerIds.length >= 18 && g.players[g.clubs[opp].playerIds[0]]?.nationality !== 'GER', `${year}: Gegnerkader ${g.clubs[opp]?.name} (${g.players[g.clubs[opp].playerIds[0]]?.nationality}, Stärke ${Math.round(clubStrength(g, opp))})`);
  const prize = g.clubs.muc.finances.transactions.filter((t) => /^Prämie (Transatlantik|Klub|Kontinentalsieger)/.test(t.description)).reduce((a, t) => a + t.amount, 0);
  ok(prize > 0, `${year}: Prämie gebucht (${Math.round(prize).toLocaleString('de-DE')})`);
  g = await roundTrip(g, `ct-${year}b`);
  ok(icStateOf(g)!.archive.some((a) => a.key === key && a.season === g.season), `${year}: Archiv nach Speichern/Laden`);
  if (ev2.winner === 'muc') {
    wonOnce = true;
    const t = titlesOf(g, 'muc').find((x) => x.kind === (key === 'wp' ? 'weltpokal' : key === 'icup' ? 'intercup' : 'klubwm'));
    const tr = trophiesOf(g, 'muc').find((x) => x.kind === t?.kind);
    ok(t && tr && tr.cat === 'kontinental' && tr.shape === 'welt', `${year}: Titel in der Vitrine „${tr?.title}“ (${tr?.cat}, Form ${tr?.shape})`);
  }
}
if (!wonOnce) {
  // Sicherheitsnetz: Titel direkt eintragen und Vitrine prüfen (Ergebnisse hängen vom Zufall ab).
  const g = make(1985);
  setupIntercontinental(g, { ec: 'muc', ecRu: null });
  const { addTitleRecord } = await import('../src/game/clubRecords');
  addTitleRecord(g, 'muc', 'weltpokal', g.season);
  ok(trophiesOf(g, 'muc').some((x) => x.kind === 'weltpokal' && x.cat === 'kontinental'), 'Vitrine: Transatlantik-Pokal (eingetragen, kein Sieg in den Läufen)');
}

// ---------------------------------------------------------------------------
// 3) Alter Spielstand ohne Kontinente + 4) Speicher
// ---------------------------------------------------------------------------
{
  const raw = readFileSync('public/saves/test-50-jahre.txt', 'utf8');
  const g: Game = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game;
  // Die Vorlagen werden inzwischen mit Kontinenten erzeugt: für den Test „alter Stand“ die Felder entfernen.
  delete (g as any).continents; delete (g as any).icCups;
  const had = !!(g as any).continents;
  const before = lz(g);
  prepareLoadedGame(g);
  ok(!had && continentsState(g), `Alter Spielstand ${g.season}: Kontinente beim Laden nachgerüstet`);
  // 40 Jahre Historie wie in einem langen Spiel aufbauen (nur Hintergrund).
  const y0 = Number(g.season.slice(0, 4));
  const keep = g.season;
  delete (g as any).continents; delete (g as any).icCups;
  const plain = lz(g);
  for (let y = y0 - 39; y <= y0; y++) {
    g.season = `${y}/${String((y + 1) % 100).padStart(2, '0')}`;
    ensureContinents(g, y);
    const top = Object.values(g.euroClubs!).sort((a, b) => b.strength - a.strength);
    setupIntercontinental(g, { ec: top[y % 4].id, ecRu: top[(y % 4) + 1].id });
  }
  g.season = keep;
  const full = lz(g);
  const pct = ((full - plain) / plain) * 100;
  console.log(`     Spielstand komprimiert: Vorlage ${before * 2} B, ohne Kontinente ${plain * 2} B, mit 40 Jahren ${full * 2} B`);
  ok(pct < 3, `Speicher +${pct.toFixed(2)} % (Ziel < 3 %)`);
  // Saisonwechsel des alten Stands
  const raw2 = readFileSync('public/saves/test-10-jahre.txt', 'utf8');
  const g2: Game = JSON.parse(raw2.startsWith('LZ1:') ? decompressFromUTF16(raw2.slice(4))! : raw2).game;
  delete (g2 as any).continents; delete (g2 as any).icCups;
  prepareLoadedGame(g2);
  (g2 as any).simAutoManage = true;
  g2.calendar.currentDate = `${Number(g2.season.slice(0, 4)) + 1}-06-30`;
  const t0 = performance.now();
  startNextSeason(g2);
  ok(icStateOf(g2) && continentsState(g2)!.y === Number(g2.season.slice(0, 4)), `Alter Spielstand: Saisonwechsel nach ${g2.season} rüstet Transatlantik-Pokal-Zustand nach (${Math.round(performance.now() - t0)} ms Saisonwechsel gesamt)`);
  for (let i = 0; i < 20; i++) processDay(g2, ui);
  ok(true, 'Alter Spielstand: 20 Tage weiter ohne Fehler');
}

console.log(fails ? `\n${fails} Fehler.` : '\nKontinente & Transatlantik-Pokal: alle Prüfungen bestanden.');
process.exit(fails ? 1 : 0);
