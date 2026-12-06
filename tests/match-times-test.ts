// Spieltage & Anstoßzeiten (data/matchTimes): Tabellen, Umrechnung MEZ → Ortszeit,
// Abendzeit des Gastgebers vor den zentralen Zeiten, Verteilung des Spieltags,
// Datensatz-Überschreibung wirkt auf Kalender-Tage. Aufruf: npm run test:matchtimes
import { cleanCompetitions, setCompetitionOverrides } from '../src/data/competitions/overrides';
import { cupFinalDay, cupRoundDays, midweekDays, weekendSplit } from '../src/data/matchCalendarRules';
import { daysOf, kickoffTime, leagueTimes, matchTimesAt, matchTimesBase, setMatchTimesHome } from '../src/data/matchTimes';
import { competitionDefs, defaultPeriods } from '../src/data/competitions/registry';

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FEHLER'} ${name}: ${JSON.stringify(got)}${ok ? '' : ` (erwartet ${JSON.stringify(want)})`}`);
};
const at = (comp: string, date: string, host: string, y: number, final = false) =>
  kickoffTime(matchTimesAt(comp, y), { date, key: 'x', hostCc: host, final }, y);

setMatchTimesHome('ger');
// Europapokal
eq('Landesmeister 1980 in Deutschland (Mi, Abendzeit)', at('ec', '1980-10-22', 'ger', 1980), '20:00');
eq('Landesmeister 1980 in England (Mi 19.30)', at('ec', '1980-10-22', 'eng', 1980), '19:30');
eq('Meisterliga 2010 Deutschland 20.45', at('ec', '2010-10-20', 'ger', 2010), '20:45');
eq('Meisterliga 2010 England 19.45 Ortszeit', at('ec', '2010-10-20', 'eng', 2010), '19:45');
eq('Meisterliga 2019 Spielzeiten', [...new Set(matchTimesAt('ec', 2019).kickoffs.map((k) => k.time))], ['18:55', '21:00']);
eq('Meisterliga 2024 Spielzeiten', [...new Set(matchTimesAt('ec', 2024).kickoffs.map((k) => k.time))], ['18:45', '21:00']);
eq('Meisterliga-Endspiel 2015 Samstag 20.45', at('ec', '2016-06-04', 'ger', 2015, true), '20:45');
eq('Kontinental-Liga 2012 donnerstags', daysOf(matchTimesAt('uefa', 2012).kickoffs), [4]);
eq('Europa-Pokal 1985 mittwochs', daysOf(matchTimesAt('uefa', 1985).kickoffs), [3]);
// Liga
eq('Deutschland 1975 nur samstags', weekendSplit(1975, 1), [0, 1, 0, 0]);
eq('Deutschland 2009 Freitag 1/9', Math.round(weekendSplit(2009, 1)[0] * 9), 1);
eq('Liga 1975 Sa 15.30', kickoffTime(leagueTimes('ger', 1, 1975), { date: '1975-08-16', key: 'a' }, 1975), '15:30');
eq('Liga 2021 So drei Zeiten', [...new Set(leagueTimes('ger', 1, 2021).kickoffs.filter((k) => k.day === 'sun').map((k) => k.time))], ['15:30', '17:30', '19:30']);
eq('Englische Woche 1975 mittwochs', midweekDays(1975), [3]);
eq('Italien 1980 sonntags', daysOf(leagueTimes('ita', 1, 1980).kickoffs), [0]);
setMatchTimesHome('ita');
eq('Heimat Italien 1980: Spieltag sonntags', weekendSplit(1980, 1), [0, 0, 1, 0]);
setMatchTimesHome('ger');
// Landespokal
eq('Pokal 1975 mittwochs', cupRoundDays(1975), [3]);
eq('Pokal 1990 Di/Mi', cupRoundDays(1990), [2, 3]);
eq('Pokalendspiel samstags', cupFinalDay(1990), 6);
eq('FA Cup (England) samstags', daysOf(matchTimesBase('cup', 1980, 'eng').kickoffs)[0], 6);
// Datensatz
setCompetitionOverrides({ 'cup:Deutschland': [{ from: 1960, to: 9999, kickoffs: [{ day: 'sat', time: '15:30' }, { day: 'xyz', time: '99:00' }], final: { day: 'sun', time: '16:00' } }],
  ec: [{ from: 1960, to: 9999, kickoffs: [{ day: 'tue', time: '20:30' }], central: true }] });
eq('Datensatz: Pokal samstags', cupRoundDays(1980), [6]);
eq('Datensatz: Endspiel sonntags', cupFinalDay(1980), 0);
eq('Datensatz: Landesmeister dienstags 20.30 MEZ → England 19.30', at('ec', '1980-10-21', 'eng', 1980), '19:30');
eq('Datensatz bereinigt ungültige Zeilen', cleanCompetitions({ cup: [{ from: 1960, to: 9999, kickoffs: [{ day: 'mon', time: '7:5' }, { day: 'mon', time: '19:30', weight: 0 }] }] }).cup?.[0].kickoffs, [{ day: 'mon', time: '19:30' }]);
setCompetitionOverrides({});
eq('ohne Datensatz wieder Standard', cupRoundDays(1980), [3]);
// Jeder Wettbewerb hat Zeiten
const empty = competitionDefs().filter((d) => defaultPeriods(d).some((p) => !matchTimesBase(d.id, Math.max(p.from, 1975)).kickoffs.length)).map((d) => d.id);
eq('alle Wettbewerbe mit Anstoßzeiten', empty, []);

console.log(fails ? `\n${fails} Fehler` : '\nAlles in Ordnung.');
if (fails) process.exit(1);
