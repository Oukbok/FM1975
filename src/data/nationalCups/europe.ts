// =============================================================================
// NATIONAL CUPS – Europe (keys = country keys of data/world/countries.ts / LEAGUE_DEFS).
// Research and sources: docs/research/national-cups.md. Names invented but local in style.
// Rounds are counted from the final (0 = final, 1 = semi-finals, 2 = quarter-finals, 3 = last 16 …).
// =============================================================================
import type { CupEra } from './types';

export const EUROPE_CUPS: Record<string, CupEra[]> = {
  Deutschland: [
    { from: 1975, name: 'Landespokal', teams: 128, tiers: 2, amateurs: true, replay: 0, lowerHome: true, note: 'Wiederholungsspiel beim Gast, auch im Finale' },
    { from: 1977, replay: 1, note: 'Wiederholungsspiel bis zum Halbfinale, Finale mit Elfmeterschießen' },
    { from: 1982, teams: 64 },
    { from: 1985, venue: 'Berlin', note: 'Wiederholungsspiel bis zum Halbfinale, Finale fest in Berlin' },
    { from: 1991, replay: null, note: 'Verlängerung und Elfmeterschießen im ersten Spiel, Finale fest in Berlin' },
  ],
  DDR: [
    { from: 1975, name: 'FDGB-Pokal', teams: 76, tiers: 2, amateurs: true, venue: 'Berlin' },
  ],
  England: [
    { from: 1975, name: 'Albion Cup', teams: 450, tiers: 4, amateurs: true, seeds: [44, 5], replay: 0, repeat: true, venue: 'London', note: 'Wiederholungsspiele, bis ein Sieger feststeht – auch im Finale' },
    { from: 1991, repeat: false, note: 'Ein Wiederholungsspiel, danach Elfmeterschießen; Finale mit Wiederholung' },
    { from: 1999, replay: 2, note: 'Wiederholungsspiele bis zum Viertelfinale; Halbfinale und Finale an einem Tag entschieden' },
    { from: 2000, venue: 'Cardiff' },
    { from: 2006, venue: 'London' },
    { from: 2016, replay: 3, note: 'Wiederholungsspiele bis zur fünften Hauptrunde' },
    { from: 2019, replay: 4, note: 'Wiederholungsspiele nur noch bis zur vierten Hauptrunde' },
    { from: 2024, replay: null, note: 'Keine Wiederholungsspiele mehr ab der ersten Hauptrunde' },
  ],
  Italien: [
    { from: 1975, name: 'Coppa Nazionale', teams: 36, tiers: 2, groups: true, two: [2, 0], note: 'Vorrunde in Gruppen, danach Hin- und Rückspiel bis zum Finale' },
    { from: 1989, teams: 48, groups: false, two: [9, 0], note: 'Alle Runden mit Hin- und Rückspiel, auch das Finale' },
    { from: 2007, teams: 78, tiers: 3, seeds: [8, 3], two: [1, 1], venue: 'Rom', note: 'Die besten acht steigen im Achtelfinale ein; Halbfinale mit Hin- und Rückspiel, Finale in Rom' },
    { from: 2021, teams: 44, tiers: 2 },
  ],
  Spanien: [
    { from: 1975, name: 'Copa Nacional', teams: 120, tiers: 4, amateurs: true, seeds: [6, 3], two: [9, 1], note: 'Alle Runden mit Hin- und Rückspiel, Finale ein Spiel auf neutralem Platz' },
    { from: 2019, teams: 125, seeds: [4, 4], two: [1, 1], lowerHome: true, venue: 'Sevilla', note: 'Ein Spiel beim klassentieferen Verein, nur das Halbfinale mit Hin- und Rückspiel' },
  ],
  Frankreich: [
    { from: 1975, name: 'Coupe Nationale', teams: 4000, tiers: 3, amateurs: true, seeds: [20, 5], lowerHome: true, venue: 'Paris', note: 'Offen für alle Vereine; die Klubs der 1. Liga steigen in der Runde der letzten 64 ein, Finale in Paris' },
  ],
  Niederlande: [
    { from: 1975, name: 'Nationale Beker', teams: 60, tiers: 2, amateurs: true },
    { from: 1981, two: [0, 0], note: 'Finale mit Hin- und Rückspiel' },
    { from: 1983, two: null },
    { from: 1988, venue: 'Rotterdam', note: 'Finale fest in Rotterdam' },
    { from: 2000, teams: 90, seeds: [4, 3], note: 'Europapokal-Starter steigen später ein, Finale fest in Rotterdam' },
  ],
  Portugal: [
    { from: 1975, name: 'Taça Nacional', teams: 150, tiers: 3, amateurs: true, seeds: [16, 5], replay: 0, venue: 'Lissabon', note: 'Wiederholungsspiel bei Unentschieden, Finale in Lissabon' },
    { from: 2002, replay: null, note: 'Verlängerung und Elfmeterschießen, Finale in Lissabon' },
    { from: 2010, two: [1, 1], note: 'Halbfinale mit Hin- und Rückspiel, Finale in Lissabon' },
  ],
  Belgien: [
    { from: 1975, name: 'Landsbeker', teams: 300, tiers: 3, amateurs: true, seeds: [18, 4], two: [1, 1], venue: 'Brüssel', note: 'Klubs der 1. Liga steigen in der Runde der letzten 32 ein; Halbfinale mit Hin- und Rückspiel' },
  ],
  Schottland: [
    { from: 1975, name: 'Caledonian Cup', teams: 70, tiers: 3, amateurs: true, replay: 1, venue: 'Glasgow', note: 'Wiederholungsspiele bis zum Halbfinale, Finale in Glasgow' },
    { from: 1998, seeds: [12, 4], replay: 3, note: 'Klubs der 1. Liga steigen in der Runde der letzten 32 ein; Wiederholungsspiele nur in frühen Runden' },
    { from: 2022, replay: null },
  ],
  Wales: [{ from: 1975, name: 'Cwpan Cenedlaethol', teams: 120, tiers: 2, amateurs: true }],
  Nordirland: [{ from: 1975, name: 'Province Cup', teams: 100, tiers: 2, amateurs: true, venue: 'Belfast' }],
  Irland: [
    { from: 1975, name: 'Corn Náisiúnta', teams: 40, tiers: 2, amateurs: true, replay: 0, venue: 'Dublin', note: 'Wiederholungsspiel bei Unentschieden, auch im Finale' },
    { from: 2007, replay: null },
  ],
  Oesterreich: [
    { from: 1975, name: 'Staatspokal', teams: 64, tiers: 2, amateurs: true, lowerHome: true, two: [0, 0], note: 'Finale mit Hin- und Rückspiel' },
    { from: 1984, two: null },
    { from: 1986, two: [0, 0] },
    { from: 1989, two: null, venue: 'Wien', note: 'Ein Spiel je Runde' },
    { from: 2009, venue: 'Klagenfurt' },
  ],
  Schweiz: [
    { from: 1975, name: 'Eidgenössischer Pokal', teams: 64, tiers: 2, amateurs: true, lowerHome: true, venue: 'Bern', note: 'Unterklassige Vereine spielen zu Hause, Finale in Bern' },
    { from: 1998, venue: 'Basel' },
    { from: 2008, venue: 'Bern' },
  ],
  Luxemburg: [{ from: 1975, name: 'Coupe Grand-Ducale', teams: 100, tiers: 2, amateurs: true, venue: 'Luxemburg' }],
  Schweden: [
    { from: 1975, name: 'Nationalcupen', teams: 64, tiers: 2, amateurs: true },
    { from: 2013, groups: true, note: 'Gruppenphase im Winter, danach K.-o.-Runden' },
  ],
  Norwegen: [{ from: 1975, name: 'Landscupen', teams: 128, tiers: 2, amateurs: true, venue: 'Oslo', note: 'Finale traditionell im Spätherbst in Oslo' }],
  Daenemark: [{ from: 1975, name: 'Rigspokalen', teams: 100, tiers: 2, amateurs: true, venue: 'Kopenhagen' }],
  Finnland: [{ from: 1975, name: 'Kansallinen Cup', teams: 100, tiers: 2, amateurs: true }],
  Island: [{ from: 1975, name: 'Landsbikarinn', teams: 40, tiers: 2, amateurs: true, venue: 'Reykjavík' }],
  Sowjetunion: [{ from: 1975, name: 'Kubok Sojusa', teams: 48, tiers: 2, venue: 'Moskau' }],
  Russland: [{ from: 1992, name: 'Kubok Strany', teams: 100, tiers: 3, amateurs: true }],
  Ukraine: [{ from: 1992, name: 'Kubok Derzhavy', teams: 60, tiers: 3 }],
  Jugoslawien: [{ from: 1975, name: 'Savezni Kup', teams: 48, tiers: 2, amateurs: true, venue: 'Belgrad' }],
  Serbien: [{ from: 1992, name: 'Narodni Kup', teams: 32, tiers: 2, amateurs: true, venue: 'Belgrad' }],
  Kroatien: [
    { from: 1992, name: 'Kup Lijepe Naše', teams: 48, tiers: 2, amateurs: true, two: [0, 0], note: 'Finale mit Hin- und Rückspiel' },
    { from: 2015, two: null },
  ],
  Tschechoslowakei: [{ from: 1975, name: 'Federální pohár', teams: 64, tiers: 2, amateurs: true, note: 'Sieger der tschechischen und der slowakischen Runde spielen im Finale' }],
  Tschechien: [{ from: 1993, name: 'Národní pohár', teams: 120, tiers: 3, amateurs: true }],
  Slowakei: [{ from: 1993, name: 'Národný pohár', teams: 100, tiers: 3, amateurs: true }],
  Polen: [
    { from: 1975, name: 'Puchar Narodowy', teams: 64, tiers: 2, amateurs: true, lowerHome: true },
    { from: 2014, two: [1, 1], venue: 'Warschau', note: 'Finale fest in Warschau' },
  ],
  Ungarn: [{ from: 1975, name: 'Nemzeti Kupa', teams: 120, tiers: 2, amateurs: true, venue: 'Budapest' }],
  Rumaenien: [
    { from: 1975, name: 'Cupa Națională', teams: 64, tiers: 2, amateurs: true, venue: 'Bukarest' },
    { from: 2022, groups: true, note: 'Gruppenphase vor dem Viertelfinale' },
  ],
  Bulgarien: [{ from: 1975, name: 'Narodna Kupa', teams: 48, tiers: 2, amateurs: true, venue: 'Sofia' }],
  Albanien: [{ from: 1975, name: 'Kupa Kombëtare', teams: 32, tiers: 2, two: [9, 1], venue: 'Tirana', note: 'Runden mit Hin- und Rückspiel, Finale ein Spiel' }],
  Griechenland: [
    { from: 1975, name: 'Ethniko Kypello', teams: 64, tiers: 3, amateurs: true, venue: 'Athen' },
    { from: 2000, two: [2, 1], note: 'Viertel- und Halbfinale mit Hin- und Rückspiel' },
  ],
  Tuerkei: [
    { from: 1975, name: 'Ulusal Kupa', teams: 64, tiers: 2, two: [9, 0], note: 'Runden und Finale mit Hin- und Rückspiel' },
    { from: 1999, two: [2, 1], note: 'Finale ein Spiel' },
    { from: 2012, teams: 160, tiers: 4, amateurs: true, groups: true, two: null, note: 'Gruppenphase nach den ersten K.-o.-Runden' },
    { from: 2019, groups: false, two: [2, 2] },
  ],
  Zypern: [{ from: 1975, name: 'Pankyprio Kypello', teams: 32, tiers: 2, two: [2, 1], venue: 'Nikosia' }],
  Malta: [{ from: 1975, name: 'Trofew Nazzjonali', teams: 40, tiers: 2, venue: 'Ta’ Qali' }],
  Israel: [{ from: 1992, name: 'Gvia Leumit', teams: 120, tiers: 3, amateurs: true }],
};
