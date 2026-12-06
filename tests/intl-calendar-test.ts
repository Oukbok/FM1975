// Länderspielkalender je Epoche (data/intlCalendar.ts): feste Fenster wie historisch, Liga (1./2.
// Ebene), Europapokal, Landespokal und Nachholspiele meiden sie; im Spielablauf fehlen
// Nationalspieler nur im Fenster und nie bei einem Pflichtspiel ihres Vereins.
//   node scripts/run-ts.mjs tests/intl-calendar-test.ts [kurz]
import { intlWindows, isIntlBreakDay } from '../src/data/intlCalendar';
import { TOURNAMENTS } from '../src/data/nationalTeams';
import { seasonSchedule } from '../src/engine/winterBreak';
import { euroFrameDates } from '../src/game/euroSetup';
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { CalendarEngine } from '../src/engine/calendar';
import { nationalState } from '../src/game/national/nationalGame';

let fails = 0;
const ok = (c: unknown, l: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${l}`); if (!c) fails++; };
const wd = (d: string) => new Date(d + 'T00:00:00Z').getUTCDay();
const span = (w: { from: string; to: string }) => Math.round((Date.parse(w.to) - Date.parse(w.from)) / 864e5) + 1;

// 1) Fenster je Epoche
let eraA = true, eraB = true, eraC = true, eraD = true, inside = true, noTourney = true;
for (let y = 1975; y <= 2045; y++) {
  const ws = intlWindows(y);
  for (const w of ws) {
    if (!w.dates.every((d) => d >= w.from && d <= w.to) || w.to !== w.dates[w.dates.length - 1]) inside = false;
    for (const t of TOURNAMENTS.filter((t) => t.kind === 'WM' || t.kind === 'EM')) if (w.to >= t.start && w.from <= t.end) noTourney = false;
  }
  if (y < 1996) { if (!ws.every((w) => w.dates.length === 1 && wd(w.dates[0]) === 3 && !w.pause) || ws.length !== 5) eraA = false; }
  else if (y < 2014) {
    const dbl = ws.filter((w) => w.pause);
    if (!dbl.every((w) => w.dates.length === 2 && wd(w.dates[0]) === (y >= 2010 ? 5 : 6)) || dbl.length < 2 || !ws.filter((w) => !w.pause).every((w) => w.friendly)) eraB = false;
  } else if (y < 2026) { if (!ws.every((w) => w.pause && wd(w.from) === 1 && w.dates.length >= 2)) eraC = false; }
  else if (!(ws[0].dates.length === 4 && span(ws[0]) === 15 && ws[0].dates[0].slice(5, 7) === '09' && ws.every((w) => wd(w.from) === 1))) eraD = false;
}
ok(inside, 'Spieltermine liegen im Fenster, Fenster endet mit dem letzten Spiel');
ok(noTourney, 'kein Fenster während einer WM/EM');
ok(eraA, 'bis 1995/96: fünf einzelne Mittwochs-Termine, Liga spielt weiter');
ok(eraB, '1996/97–2013/14: Doppelspieltage Sa+Mi (ab 2010 Fr+Di) mit Ligapause, dazu Freundschafts-Mittwoche');
ok(eraC, '2014/15–2025/26: Woche des Fußballs Montag bis Dienstag');
ok(eraD, 'ab 2026/27: Sep/Okt-Fenster mit vier Spielen über 16 Tage');
// Beleg FIFA-Kalender 2025–2030 (Beginn der Fenster)
const starts = (y: number) => intlWindows(y).map((w) => w.from);
ok(starts(2027).join() === '2027-09-20,2027-11-08,2028-03-20', `2027/28 wie FIFA (20.9., 8.11., 20.3.; Juni entfällt: EM): ${starts(2027).join()}`);
ok(starts(2028).join() === '2028-09-18,2028-11-13,2029-03-19,2029-06-04', `2028/29 wie FIFA: ${starts(2028).join()}`);
ok(starts(2026)[0] === '2026-09-21' && starts(2026)[1] === '2026-11-09' && starts(2026).includes('2027-06-07'), `2026/27 wie FIFA (21.9., 9.11., Juni 7.6.): ${starts(2026).join()}`);
// Winter-WM 2022: Juni 2022 vier Spiele, Sep 2022 spät, kein Okt/Nov
const w22 = intlWindows(2022), w21 = intlWindows(2021);
ok(w22.length === 3 && w22[0].from === '2022-09-19' && !w22.some((w) => w.from.slice(5, 7) === '10' || w.from.slice(5, 7) === '11'), `2022/23: September spät, kein Oktober/November (${w22.map((w) => w.from).join()})`);
ok(w21[w21.length - 1].dates.length === 4 && w21[w21.length - 1].dates[0].startsWith('2022-06'), 'Juni 2022: vier Spiele');
ok(intlWindows(2034).every((w) => w.from.slice(5, 7) !== '11'), 'Winter-WM 2034: kein November-Fenster');
ok(intlWindows(2020).filter((w) => w.dates.length === 3).length === 3, '2020/21: Dreifach-Fenster Okt/Nov/Mär');
ok(intlWindows(1999).some((w) => w.dates[0] === '1999-09-04' && w.dates[1] === '1999-09-08'), 'Sep 1999: 4. + 8.9. (EM-Qualifikation 2000)');
ok(intlWindows(2010).some((w) => w.dates[0] === '2010-09-03' && w.dates[1] === '2010-09-07'), 'Sep 2010: 3. + 7.9. (Fr + Di)');

// 2) Liga (1. + 2. Ebene) und Europapokal meiden die Fenster
let lg = 0, eu = 0;
for (let y = 1975; y <= 2040; y++) {
  for (const tier of [1, 2]) lg += seasonSchedule(y, 34, tier).dates.filter(isIntlBreakDay).length + seasonSchedule(y, 38, tier).dates.filter(isIntlBreakDay).length;
  eu += [...euroFrameDates(y)].filter(isIntlBreakDay).length;
}
ok(lg === 0, `Ligaspieltage 1975–2040 nie im Fenster (${lg})`);
ok(eu === 0, `Europapokal-Termine 1975–2040 nie im Fenster (${eu})`);

// 3) Spielablauf: eine Saison je Epoche, eigene Pflichtspiele nie im Fenster, Nationalspieler weg
if (process.argv[2] !== 'kurz') {
  for (const startYear of [1987, 2010, 2027]) {
    const g = createNewGame({ managedClubId: 'muc', manager: { name: 'T', nationality: 'GER', birthYear: 1960, style: 'balanced', background: 'newcomer' } as any, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300, startYear } as any);
    (g as any).simAutoManage = true;
    let awaySeen = 0, awayAtMatch = 0;
    const own = (h: string, a: string) => h === 'muc' || a === 'muc';
    while (!CalendarEngine.isSeasonOver(g.calendar)) {
      processDay(g, HEADLESS_UI);
      const d = g.calendar.currentDate;
      const intl = Object.values(g.players).filter((p) => p.clubId === 'muc' && p.availability === 'international').length;
      if (intl) awaySeen++;
      const plays = g.fixtures.some((m) => m.date === d && own(m.homeClubId, m.awayClubId));
      if (plays && intl) awayAtMatch++;
    }
    const st = nationalState(g);
    const dates: string[] = [];
    for (const m of g.fixtures) if (own(m.homeClubId, m.awayClubId)) dates.push(m.date);
    for (const r of g.cup?.rounds ?? []) for (const t of r.ties ?? []) if (own(t.homeClubId, t.awayClubId)) dates.push(t.date);
    for (const cup of Object.values(g.euroCups ?? {})) for (const r of (cup as any)?.rounds ?? []) for (const t of r.ties ?? []) { dates.push(t.date); for (const l of t.legs ?? []) dates.push(l.date); }
    const clash = dates.filter((d) => st.windows.some((w) => w.dates.includes(d)));
    const y0 = startYear;
    ok(st.windows.length === intlWindows(y0).length && st.windows.every((w, i) => w.dates.join() === intlWindows(y0)[i].dates.join()), `${y0}/${y0 + 1}: Fenster wie im Kalender (${st.windows.length})`);
    ok(clash.length === 0, `${y0}/${y0 + 1}: kein Liga-/Pokal-/Europapokalspiel an einem Länderspieltag (${clash.join(' ')})`);
    ok(awaySeen > 0, `${y0}/${y0 + 1}: Nationalspieler des Vereins an ${awaySeen} Tagen abgestellt`);
    ok(awayAtMatch === 0, `${y0}/${y0 + 1}: abgestellte Spieler fehlen nie bei einem eigenen Ligaspiel (${awayAtMatch})`);
    ok(st.windows.every((w) => w.matches.length > 50), `${y0}/${y0 + 1}: in jedem Fenster spielen die Nationen`);
  }
}
console.log(fails ? `\n${fails} Prüfung(en) fehlgeschlagen` : '\nAlle Prüfungen bestanden');
process.exit(fails ? 1 : 0);
