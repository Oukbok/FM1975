// =============================================================================
// MATCH TIMES – leagues per country, tier and era (local time of the country)
// -----------------------------------------------------------------------------
// Sources (research December 2026):
//  [DSFS] DSFS „Bundesliga – Statistische Auswertungen Zeiten“ (2024): Samstag 15.30 Uhr
//         als Regelzeit seit 1963/64, englische Wochen 20 Uhr, 2015/16 die fünf Regelzeiten
//         Fr 20.30 / Sa 15.30 / Sa 18.30 / So 15.30 / So 17.30; Montagsspiele 2017/18–2020/21.
//  [BL]   bundesliga.com „Anstoßzeiten 2021/22“: Sonntag 19.30 Uhr neu, keine Montagsspiele mehr,
//         2. Liga Sa 13.00 + Sa 20.30, So 13.30, Fr 18.30 (bundesliga.com „Samstagmittag 13 Uhr“).
//  [DFL]  data/matchCalendarRules.ts (Fernsehvertrag 1992: Fr/Sa/So, 2. Liga Montagsspiel ab 1993/94).
//  [ENG]  Football League/Premier League: Samstag 15.00 Uhr (Blackout-Regel), Live-Spiele im
//         Fernsehen seit 1983 (Sonntag/Freitag), Premier League 1992 So 16.00 + Mo 20.00, später
//         Sa 12.45/12.30 und 17.15/17.30, So 13.30/14.00 und 16.00/16.30; englische Wochen 19.45 Uhr.
//  [ITA]  Serie A: Sonntag 14.30–16.00 Uhr je nach Jahreszeit (hier 15.00), Anticipo Sa und
//         Posticipo So 20.30 seit 1993/94, später 20.45, Mittagsspiel So 12.30 seit 2012/13,
//         Spieltag über Fr–Mo seit 2022/23.
//  [ESP]  Primera División: Sonntag 17.00 Uhr, Fernsehspiel am Samstagabend seit Mitte der 80er,
//         Spieltag Fr–Mo mit 14.00/16.15/18.30/21.00 seit 2014/15.
//  [FRA]  Division 1: Samstagabend 20.00 Uhr, Ligue 1 ab 2002 Sa 19.00 (Multiplex) + So 17.00/21.00,
//         ab 2012 Fr 20.45, seit 2020 So 13.00/15.00/17.05/20.45.
//  [NED]  Eredivisie: Sonntag 14.30 Uhr, Samstagabend 19.45/20.45, Sonntag 12.15/16.45; Eerste
//         Divisie freitags 20.00 Uhr.
// Where no source gives a slot, the value is an assumption close to the usual practice
// (marked „Annahme“ in the wiki); everything can be changed in the editor.
// =============================================================================
import { K, eras, type MatchTimes, type TimesEra } from './types';

const sat1530: MatchTimes = { kickoffs: K('sat 15:30'), midweek: K('wed 20:00') };

/** Built-in tables: country code → tier (1, 2, 3) → eras. */
export const LEAGUE_TIMES: Record<string, Record<number, TimesEra[]>> = {
  ger: {
    1: eras(
      [1963, 1985, sat1530],
      [1986, 1991, { kickoffs: K('sat 15:30'), midweek: K('tue 20:00, wed 20:00') }],
      [1992, 2005, { kickoffs: K('fri 20:00 x2, sat 15:30 x5, sun 17:30 x2'), midweek: K('tue 20:00, wed 20:00') }],
      [2006, 2008, { kickoffs: K('fri 20:30, sat 15:30 x6, sun 17:00 x2'), midweek: K('tue 20:00, wed 20:00') }],
      [2009, 2016, { kickoffs: K('fri 20:30, sat 15:30 x5, sat 18:30, sun 15:30, sun 17:30'), midweek: K('tue 20:00, wed 20:00') }],
      [2017, 2020, { kickoffs: K('fri 20:30 x6, sat 15:30 x30, sat 18:30 x6, sun 13:30, sun 15:30 x5, sun 18:00 x5, mon 20:30'), midweek: K('tue 18:30, tue 20:30, wed 18:30, wed 20:30') }],
      [2021, 9999, { kickoffs: K('fri 20:30, sat 15:30 x5, sat 18:30, sun 15:30, sun 17:30, sun 19:30'), midweek: K('tue 18:30, tue 20:30, wed 18:30, wed 20:30') }],
    ),
    2: eras(
      [1963, 1991, { kickoffs: K('sat 15:30'), midweek: K('tue 19:30, wed 19:30') }],
      [1992, 2005, { kickoffs: K('fri 19:00 x2, sat 15:30 x2, sun 15:00 x4, mon 20:15'), midweek: K('tue 19:00, wed 19:00') }],
      [2006, 2016, { kickoffs: K('fri 18:00 x3, sat 13:00 x2, sun 13:30 x3, mon 20:15'), midweek: K('tue 17:30, tue 19:00, wed 17:30, wed 19:00') }],
      [2017, 2020, { kickoffs: K('fri 18:30 x2, sat 13:00 x3, sun 13:30 x3, mon 20:30'), midweek: K('tue 18:30, tue 20:30, wed 18:30, wed 20:30') }],
      [2021, 9999, { kickoffs: K('fri 18:30 x2, sat 13:00 x3, sat 20:30, sun 13:30 x3'), midweek: K('tue 18:30, tue 20:30, wed 18:30, wed 20:30') }],
    ),
    3: eras(
      [1963, 2007, { kickoffs: K('sat 15:00'), midweek: K('wed 19:00') }],
      [2008, 9999, { kickoffs: K('fri 19:00, sat 14:00 x6, sun 13:00 x2, sun 16:30'), midweek: K('tue 19:00, wed 19:00') }],
    ),
  },
  gdr: {
    1: eras([1949, 1990, { kickoffs: K('sat 15:00'), midweek: K('wed 17:00, wed 19:00') }]),
    2: eras([1949, 1990, { kickoffs: K('sat 15:00'), midweek: K('wed 17:00') }]),
  },
  eng: {
    1: eras(
      [1963, 1982, { kickoffs: K('sat 15:00'), midweek: K('tue 19:30, wed 19:30') }],
      [1983, 1991, { kickoffs: K('sat 15:00 x10, sun 16:00'), midweek: K('tue 19:45, wed 19:45') }],
      [1992, 2003, { kickoffs: K('sat 15:00 x7, sun 16:00 x2, mon 20:00'), midweek: K('tue 19:45, wed 19:45, wed 20:00') }],
      [2004, 2012, { kickoffs: K('sat 12:45, sat 15:00 x5, sat 17:15, sun 13:30, sun 16:00, mon 20:00'), midweek: K('tue 19:45, wed 19:45, wed 20:00') }],
      [2013, 2018, { kickoffs: K('sat 12:45, sat 15:00 x5, sat 17:30, sun 13:30, sun 16:00, mon 20:00'), midweek: K('tue 19:45, tue 20:00, wed 19:45, wed 20:00') }],
      [2019, 9999, { kickoffs: K('fri 20:00, sat 12:30, sat 15:00 x4, sat 17:30, sun 14:00 x2, sun 16:30, mon 20:00'), midweek: K('tue 19:30, tue 20:00, wed 19:30, wed 20:00') }],
    ),
    2: eras(
      [1963, 1999, { kickoffs: K('sat 15:00'), midweek: K('tue 19:45, wed 19:45') }],
      [2000, 9999, { kickoffs: K('fri 19:45, sat 12:30, sat 15:00 x8, sat 17:30, sun 12:00'), midweek: K('tue 19:45, wed 19:45') }],
    ),
  },
  sco: {
    1: eras(
      [1963, 1997, { kickoffs: K('sat 15:00'), midweek: K('tue 19:30, wed 19:30') }],
      [1998, 9999, { kickoffs: K('sat 15:00 x4, sun 12:00, sun 15:00'), midweek: K('tue 19:45, wed 19:45') }],
    ),
  },
  ita: {
    1: eras(
      [1963, 1992, { kickoffs: K('sun 15:00'), midweek: K('wed 20:30') }],
      [1993, 2003, { kickoffs: K('sat 20:30, sun 15:00 x7, sun 20:30'), midweek: K('wed 20:30') }],
      [2004, 2011, { kickoffs: K('sat 18:00, sat 20:45, sun 15:00 x7, sun 20:45'), midweek: K('wed 20:45') }],
      [2012, 2021, { kickoffs: K('sat 18:00, sat 20:45, sun 12:30, sun 15:00 x4, sun 18:00, sun 20:45, mon 20:45'), midweek: K('tue 20:45, wed 18:30, wed 20:45') }],
      [2022, 9999, { kickoffs: K('fri 20:45, sat 15:00, sat 18:00, sat 20:45, sun 12:30, sun 15:00 x2, sun 18:00, sun 20:45, mon 20:45'), midweek: K('tue 18:30, tue 20:45, wed 18:30, wed 20:45') }],
    ),
    2: eras(
      [1963, 2003, { kickoffs: K('sun 15:00'), midweek: K('wed 20:30') }],
      [2004, 9999, { kickoffs: K('fri 20:45, sat 15:00 x7, sat 17:15, mon 20:45'), midweek: K('tue 20:30, wed 20:30') }],
    ),
  },
  esp: {
    1: eras(
      [1963, 1983, { kickoffs: K('sun 17:00'), midweek: K('wed 20:30') }],
      [1984, 1996, { kickoffs: K('sat 20:30, sun 17:00 x8'), midweek: K('wed 20:30') }],
      [1997, 2009, { kickoffs: K('sat 20:00, sun 17:00 x7, sun 21:00'), midweek: K('wed 21:00') }],
      [2010, 2013, { kickoffs: K('sat 18:00, sat 20:00, sat 22:00, sun 12:00, sun 17:00 x2, sun 19:00, sun 21:00, mon 21:00'), midweek: K('tue 21:00, wed 21:00') }],
      [2014, 9999, { kickoffs: K('fri 21:00, sat 14:00, sat 16:15, sat 18:30, sat 21:00, sun 14:00, sun 16:15, sun 18:30, sun 21:00, mon 21:00'), midweek: K('tue 19:00, tue 21:30, wed 19:00, wed 21:30') }],
    ),
    2: eras(
      [1963, 2009, { kickoffs: K('sun 17:00'), midweek: K('wed 20:30') }],
      [2010, 9999, { kickoffs: K('fri 21:00, sat 16:00, sat 18:30, sat 21:00, sun 12:00, sun 16:00, sun 18:30, sun 21:00, mon 21:00'), midweek: K('tue 19:00, wed 21:00') }],
    ),
  },
  fra: {
    1: eras(
      [1963, 1993, { kickoffs: K('sat 20:00'), midweek: K('tue 20:00, wed 20:00') }],
      [1994, 2001, { kickoffs: K('fri 20:30, sat 20:00 x7, sun 17:00'), midweek: K('tue 20:00, wed 20:00') }],
      [2002, 2011, { kickoffs: K('sat 17:00, sat 19:00 x6, sun 17:00, sun 21:00'), midweek: K('tue 19:00, wed 21:00') }],
      [2012, 2019, { kickoffs: K('fri 20:45, sat 17:00, sat 20:00 x5, sun 14:00, sun 17:00, sun 21:00'), midweek: K('tue 19:00, wed 21:00') }],
      [2020, 9999, { kickoffs: K('fri 21:00, sat 17:00, sat 21:00, sun 13:00, sun 15:00 x3, sun 17:05, sun 20:45'), midweek: K('tue 19:00, wed 21:00') }],
    ),
    2: eras(
      [1963, 1997, { kickoffs: K('sat 20:00'), midweek: K('tue 20:00') }],
      [1998, 9999, { kickoffs: K('fri 20:00 x7, sat 15:00, sat 19:00, mon 20:45'), midweek: K('tue 20:00') }],
    ),
  },
  ned: {
    1: eras(
      [1963, 1996, { kickoffs: K('sun 14:30'), midweek: K('wed 20:00') }],
      [1997, 2019, { kickoffs: K('sat 18:45, sat 19:45, sat 20:45, sun 12:15, sun 14:30 x3, sun 16:45'), midweek: K('tue 20:45, wed 20:45') }],
      [2020, 9999, { kickoffs: K('fri 20:00, sat 16:30, sat 18:45, sat 20:00, sat 21:00, sun 12:15, sun 14:30 x2, sun 16:45'), midweek: K('tue 18:45, wed 21:00') }],
    ),
    2: eras(
      [1963, 1989, { kickoffs: K('sun 14:30'), midweek: K('wed 20:00') }],
      [1990, 9999, { kickoffs: K('fri 20:00 x8, sat 16:30, sun 14:30'), midweek: K('tue 20:00') }],
    ),
  },
  por: {
    1: eras(
      [1963, 1997, { kickoffs: K('sun 16:00'), midweek: K('wed 21:00') }],
      [1998, 9999, { kickoffs: K('fri 20:15, sat 18:00, sat 20:30, sun 15:30 x2, sun 18:00, sun 20:30, mon 20:15'), midweek: K('tue 19:00, wed 21:15') }],
    ),
  },
  bel: {
    1: eras(
      [1963, 1993, { kickoffs: K('sat 20:00, sun 15:00 x3'), midweek: K('wed 20:00') }],
      [1994, 9999, { kickoffs: K('fri 20:30, sat 16:00, sat 18:15, sat 20:45 x2, sun 13:30, sun 16:00, sun 18:30'), midweek: K('tue 20:30, wed 20:45') }],
    ),
  },
  aut: {
    1: eras(
      [1963, 1997, { kickoffs: K('sat 15:30 x3, sun 15:30'), midweek: K('tue 19:30, wed 19:30') }],
      [1998, 9999, { kickoffs: K('sat 17:00 x3, sun 14:30, sun 17:00'), midweek: K('tue 19:00, wed 20:30') }],
    ),
  },
  sui: {
    1: eras(
      [1963, 1997, { kickoffs: K('sat 20:00 x2, sun 14:30 x2'), midweek: K('wed 20:00') }],
      [1998, 9999, { kickoffs: K('sat 18:00 x2, sat 20:30, sun 14:15, sun 16:30'), midweek: K('wed 19:30, wed 20:30') }],
    ),
  },
  tur: {
    1: eras(
      [1963, 1996, { kickoffs: K('sun 15:00 x3, sat 15:00'), midweek: K('wed 15:00') }],
      [1997, 9999, { kickoffs: K('fri 20:00, sat 16:00, sat 19:00 x2, sun 13:30, sun 16:00, sun 19:00 x2, mon 20:00'), midweek: K('tue 19:00, wed 19:00') }],
    ),
  },
  gre: {
    1: eras(
      [1963, 1996, { kickoffs: K('sun 15:00 x3, sun 17:00'), midweek: K('wed 17:00') }],
      [1997, 9999, { kickoffs: K('sat 17:00, sat 19:30, sun 16:00 x2, sun 18:30, sun 20:30, mon 19:30'), midweek: K('wed 19:30') }],
    ),
  },
};

/** Regional fallbacks for countries without an own table. */
const EUROPE_WEST = eras(
  [1963, 1994, { kickoffs: K('sat 15:00 x2, sun 15:00 x2'), midweek: K('wed 19:30') }],
  [1995, 9999, { kickoffs: K('fri 19:30, sat 16:00 x2, sat 18:30, sun 14:00, sun 16:00 x2, sun 18:30'), midweek: K('tue 19:00, wed 19:30') }],
);
/** Eastern Europe and the Soviet Union: afternoon games, many on weekdays. */
const EUROPE_EAST = eras(
  [1963, 1991, { kickoffs: K('sat 15:00, sun 15:00 x2'), midweek: K('wed 16:00, wed 18:00') }],
  [1992, 9999, { kickoffs: K('fri 18:00, sat 14:00, sat 17:00 x2, sun 14:00, sun 17:00 x2, mon 18:00'), midweek: K('tue 18:00, wed 19:00') }],
);
/** Scandinavia: summer season, Sunday afternoon, Monday evening since the 90s. */
const NORDIC = eras(
  [1963, 1993, { kickoffs: K('sun 15:00 x3, sat 15:00'), midweek: K('wed 19:00') }],
  [1994, 9999, { kickoffs: K('sat 16:00, sun 15:00 x2, sun 17:30, mon 19:00'), midweek: K('wed 19:00') }],
);
/** South America: Sunday afternoon, Wednesday/Thursday evening. */
const SOUTH_AMERICA = eras(
  [1963, 1999, { kickoffs: K('sun 16:00 x3, sat 17:00'), midweek: K('wed 21:00') }],
  [2000, 9999, { kickoffs: K('sat 17:00, sat 19:00, sun 16:00 x3, sun 18:30, mon 20:00'), midweek: K('wed 21:30, thu 20:00') }],
);
/** Rest of the world: weekend afternoon/evening. */
const WORLD = eras([1963, 9999, { kickoffs: K('fri 19:00, sat 17:00 x2, sun 17:00 x2'), midweek: K('wed 19:00') }]);

const NORDIC_CC = new Set(['swe', 'nor', 'den', 'fin', 'isl', 'fro']);
const EAST_CC = new Set(['urs', 'rus', 'ukr', 'blr', 'yug', 'srb', 'cro', 'svn', 'bih', 'mkd', 'mne', 'tch', 'cze', 'svk', 'pol', 'hun', 'rou', 'bul', 'alb',
  'est', 'lva', 'ltu', 'mda', 'geo', 'arm', 'aze', 'kaz']);
const WEST_CC = new Set(['wal', 'nir', 'irl', 'lux', 'cyp', 'mlt', 'isr', 'and', 'smr', 'lie', 'gib']);
const SA_CC = new Set(['bra', 'arg', 'uru', 'chi', 'par', 'per', 'col', 'ecu', 'bol', 'ven']);

/** Built-in league times (null only for nonsense input). */
export function leagueTimesBase(cc: string, tier: number, y: number): MatchTimes {
  const own = LEAGUE_TIMES[cc];
  if (own) {
    const t = Math.min(tier, 3);
    const list = own[t] ?? own[t - 1] ?? own[1];
    const hit = list.find((e) => y >= e.from && y <= e.to) ?? list[list.length - 1];
    if (hit) return hit.t;
  }
  const list = NORDIC_CC.has(cc) ? NORDIC : EAST_CC.has(cc) ? EUROPE_EAST : WEST_CC.has(cc) || isEuropean(cc) ? EUROPE_WEST : SA_CC.has(cc) ? SOUTH_AMERICA : WORLD;
  return (list.find((e) => y >= e.from && y <= e.to) ?? list[list.length - 1]).t;
}

let europeCcs: Set<string> | null = null;
/** Set by index.ts (European country codes from data/world/countries.ts – no import cycle here). */
export function setEuropeanCcs(ccs: string[]): void { europeCcs = new Set(ccs); }
const isEuropean = (cc: string) => !!europeCcs?.has(cc);

/** Country → hours ahead of Central European Time (for UEFA central kick-offs). */
export const CET_OFFSET: Record<string, number> = {
  eng: -1, sco: -1, wal: -1, nir: -1, irl: -1, por: -1, isl: -1, fro: -1,
  fin: 1, est: 1, lva: 1, ltu: 1, gre: 1, cyp: 1, tur: 1, bul: 1, rou: 1, mda: 1, ukr: 1, isr: 1, blr: 1,
  urs: 2, rus: 2, geo: 3, arm: 3, aze: 3, kaz: 4,
};
