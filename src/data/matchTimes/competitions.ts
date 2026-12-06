// =============================================================================
// MATCH TIMES – cups, European cups, super cups, world club cups, indoor, youth
// and national teams (built-in tables, local time unless `central`)
// -----------------------------------------------------------------------------
// Sources (research December 2026):
//  [UCL]  90min.de „Warum es verschiedene Anstoßzeiten in der Champions League gibt“, nau.ch
//         „Champions League künftig um 18.55 Uhr und 21.00 Uhr“ (2018), UEFA Reglement Art. 25:
//         Meisterliga einheitlich 20.45 Uhr MEZ bis 2017/18, 2018/19–2023/24 18.55 + 21.00 Uhr,
//         seit 2024/25 18.45 + 21.00 Uhr; Endspiel seit 2010 samstags, ab 2026 18.00 Uhr.
//  [UEL]  UEFA (newsid 2546985): Europa League 2009–2018 19.00 + 21.05 Uhr, 2018/19 18.55 + 21.00,
//         seit 2021/22 18.45 + 21.00 Uhr donnerstags; Conference League 2021–2024 zusätzlich 16.30 Uhr.
//  [EC]   Europapokale bis Anfang der 90er mittwochs, Anstoß nach Landessitte des Gastgebers
//         (Flutlicht 19.30–21.00 Uhr) – im Spiel: Abendzeit der Heimliga (`hostTime`).
//  [DFB]  DFB-Pokal: Runden unter der Woche, heute Di/Mi 18.00 + 20.45 Uhr, Endspiel Berlin
//         samstags 20.00 Uhr; FA Cup samstags 15.00 Uhr (Endspiel 2011–2021 17.15/17.30 Uhr).
//  [WC]   Spielpläne der Weltmeisterschaften/Europameisterschaften (Ortszeit der Spielorte).
// Values without a source are assumptions (wiki „Anstoßzeiten & Spieltage“).
// =============================================================================
import { K, K1, eras, type MatchTimes, type TimesEra } from './types';

// --- European cups ------------------------------------------------------------
export const EURO_TIMES: Record<'ec' | 'cwc' | 'uefa', TimesEra[]> = {
  ec: eras(
    [1955, 1991, { kickoffs: K('wed 20:00'), final: K1('wed 20:15'), hostTime: true }],
    [1992, 1993, { kickoffs: K('wed 20:15'), final: K1('wed 20:30'), hostTime: true }],
    [1994, 1997, { kickoffs: K('tue 20:45, wed 20:45'), final: K1('wed 20:45'), central: true }],
    [1998, 2009, { kickoffs: K('tue 20:45, wed 20:45'), final: K1('wed 20:45'), central: true }],
    [2010, 2017, { kickoffs: K('tue 20:45, wed 20:45'), final: K1('sat 20:45'), central: true }],
    [2018, 2023, { kickoffs: K('tue 18:55, tue 21:00 x3, wed 18:55, wed 21:00 x3'), final: K1('sat 21:00'), central: true }],
    [2024, 2024, { kickoffs: K('tue 18:45, tue 21:00 x3, wed 18:45, wed 21:00 x3'), final: K1('sat 21:00'), central: true }],
    [2025, 9999, { kickoffs: K('tue 18:45, tue 21:00 x3, wed 18:45, wed 21:00 x3'), final: K1('sat 18:00'), central: true }],
  ),
  cwc: eras(
    [1960, 1991, { kickoffs: K('wed 20:00'), final: K1('wed 20:15'), hostTime: true }],
    [1992, 2020, { kickoffs: K('thu 20:00'), final: K1('wed 20:15'), hostTime: true }],
    [2021, 2023, { kickoffs: K('thu 16:30, thu 18:45 x3, thu 21:00 x3'), final: K1('wed 21:00'), central: true }],
    [2024, 9999, { kickoffs: K('thu 18:45, thu 21:00'), final: K1('wed 21:00'), central: true }],
  ),
  uefa: eras(
    [1955, 1991, { kickoffs: K('wed 20:00'), final: K1('wed 20:00'), hostTime: true }],
    [1992, 1998, { kickoffs: K('tue 20:00, wed 20:00'), final: K1('wed 20:00'), hostTime: true }],
    [1999, 2008, { kickoffs: K('thu 20:00'), final: K1('wed 20:45'), hostTime: true }],
    [2009, 2017, { kickoffs: K('thu 19:00, thu 21:05'), final: K1('wed 20:45'), central: true }],
    [2018, 2020, { kickoffs: K('thu 18:55, thu 21:00'), final: K1('wed 21:00'), central: true }],
    [2021, 9999, { kickoffs: K('thu 18:45, thu 21:00'), final: K1('wed 21:00'), central: true }],
  ),
};
export const UEFA_SUPER_TIMES = eras(
  [1972, 1997, { kickoffs: K('tue 20:00, wed 20:00'), hostTime: true }],
  [1998, 2012, { kickoffs: K('fri 20:45'), central: true }],
  [2013, 9999, { kickoffs: K('wed 21:00, tue 21:00'), central: true }],
);

// --- National cups (cup of the home country) -------------------------------------
export const CUP_TIMES: Record<string, TimesEra[]> = {
  ger: eras(
    [1963, 1985, { kickoffs: K('wed 19:30'), final: K1('sat 15:30') }],
    [1986, 1996, { kickoffs: K('tue 20:00, wed 20:00'), final: K1('sat 17:00') }],
    [1997, 2004, { kickoffs: K('tue 20:00, wed 20:00'), final: K1('sat 20:00') }],
    [2005, 2017, { kickoffs: K('tue 19:00, tue 20:30, wed 19:00, wed 20:30'), final: K1('sat 20:00') }],
    [2018, 2021, { kickoffs: K('tue 18:30, tue 20:45, wed 18:30, wed 20:45'), final: K1('sat 20:00') }],
    [2022, 9999, { kickoffs: K('tue 18:00, tue 20:45, wed 18:00, wed 20:45'), final: K1('sat 20:00') }],
  ),
  gdr: eras([1949, 1990, { kickoffs: K('wed 17:00, sat 15:00'), final: K1('sat 14:00') }]),
  eng: eras(
    [1963, 2010, { kickoffs: K('sat 15:00 x4, tue 19:45'), final: K1('sat 15:00') }],
    [2011, 2021, { kickoffs: K('sat 15:00 x3, sat 12:30, sun 14:00, tue 19:45'), final: K1('sat 17:30') }],
    [2022, 9999, { kickoffs: K('sat 15:00 x3, sat 12:15, sun 14:00, tue 19:45'), final: K1('sat 15:00') }],
  ),
  ita: eras(
    [1963, 2003, { kickoffs: K('wed 20:30'), final: K1('wed 20:30') }],
    [2004, 9999, { kickoffs: K('tue 21:00, wed 21:00, thu 21:00'), final: K1('wed 21:00') }],
  ),
  esp: eras(
    [1963, 2003, { kickoffs: K('wed 20:30'), final: K1('sat 21:00') }],
    [2004, 9999, { kickoffs: K('tue 19:00, tue 21:00, wed 19:00, wed 21:00, thu 21:00'), final: K1('sat 22:00') }],
  ),
  fra: eras(
    [1963, 1997, { kickoffs: K('sat 20:00, sun 15:00, wed 20:00'), final: K1('sat 20:30') }],
    [1998, 9999, { kickoffs: K('sat 18:00, sun 15:00, tue 21:00, wed 21:00'), final: K1('sat 21:00') }],
  ),
  ned: eras([1963, 9999, { kickoffs: K('tue 20:00, wed 20:00, thu 20:00'), final: K1('sun 14:30') }]),
};
/** Final of a national cup without own table. */
export const CUP_FINAL_DEFAULT = K1('sat 18:00');

// --- Super cups (key of data/superCups.ts) --------------------------------------------
export const SUPER_TIMES: Record<string, TimesEra[]> = {
  Deutschland: eras(
    [1975, 2009, { kickoffs: K('sat 20:15, tue 20:00') }],
    [2010, 9999, { kickoffs: K('sat 20:30') }],
  ),
  England: eras(
    [1963, 2001, { kickoffs: K('sat 15:00') }],
    [2002, 9999, { kickoffs: K('sun 15:00') }],
  ),
  Italien: eras([1988, 9999, { kickoffs: K('sat 20:45, sun 20:45') }]),
  Spanien: eras([1975, 9999, { kickoffs: K('sun 22:00, wed 22:00') }]),
  Frankreich: eras([1995, 9999, { kickoffs: K('sat 21:00, sun 21:00') }]),
};
export const SUPER_DEFAULT: MatchTimes = { kickoffs: K('sat 20:00, sun 20:00') };

// --- World club cups (local time of the venue) ------------------------------------------
export const IC_TIMES: Record<string, TimesEra[]> = {
  weltpokal: eras(
    [1960, 1979, { kickoffs: K('tue 20:00, wed 20:00'), hostTime: true }],
    [1980, 9999, { kickoffs: K('sun 12:00, tue 19:20') }],
  ),
  klubwm: eras(
    [1999, 2024, { kickoffs: K('wed 19:30, thu 19:30, sat 20:00, sun 18:00') }],
    [2025, 9999, { kickoffs: K('sat 15:00, sat 21:00, sun 15:00, sun 18:00, mon 21:00, tue 15:00, wed 21:00') }],
  ),
  intercup: eras([1960, 9999, { kickoffs: K('sat 19:00, sun 19:00') }]),
};

// --- Indoor, youth --------------------------------------------------------------------
export const HALLE_TIMES: TimesEra[] = eras([1960, 9999, { kickoffs: K('fri 18:00, sat 14:00, sat 19:00, sun 14:00'), final: K1('sun 17:30') }]);
export const YOUTH_TIMES: Record<string, TimesEra[]> = {
  u19: eras([1960, 2002, { kickoffs: K('sun 11:00, sat 15:00') }], [2003, 9999, { kickoffs: K('sun 11:00, sat 13:00, sun 13:00') }]),
  u17: eras([1960, 9999, { kickoffs: K('sun 11:00, sat 13:00') }]),
  pokal: eras([1960, 9999, { kickoffs: K('sat 14:00, sun 11:00'), final: K1('sat 12:00') }]),
  ddr: eras([1960, 9999, { kickoffs: K('sun 10:30') }]),
  uyl: eras([1960, 9999, { kickoffs: K('tue 14:00, tue 16:00, wed 14:00, wed 16:00'), central: true }]),
};

// --- National teams (local time of the venue; `any` = day of the tournament schedule) -----
export const NAT_TIMES: Record<string, TimesEra[]> = {
  wm: eras(
    [1930, 1973, { kickoffs: K('any 15:00, any 19:30') }],
    [1974, 1977, { kickoffs: K('any 16:00, any 19:30') }],
    [1978, 1981, { kickoffs: K('any 13:45, any 16:45, any 19:15') }],
    [1982, 1985, { kickoffs: K('any 17:15, any 21:00') }],
    [1986, 1989, { kickoffs: K('any 12:00, any 16:00') }],
    [1990, 1993, { kickoffs: K('any 17:00, any 21:00') }],
    [1994, 1997, { kickoffs: K('any 12:30, any 16:00, any 19:30') }],
    [1998, 2001, { kickoffs: K('any 14:30, any 17:30, any 21:00') }],
    [2002, 2005, { kickoffs: K('any 15:30, any 18:00, any 20:30') }],
    [2006, 2009, { kickoffs: K('any 15:00, any 18:00, any 21:00') }],
    [2010, 2013, { kickoffs: K('any 13:30, any 16:00, any 20:30') }],
    [2014, 2017, { kickoffs: K('any 13:00, any 16:00, any 17:00, any 19:00') }],
    [2018, 2021, { kickoffs: K('any 15:00, any 18:00, any 21:00') }],
    [2022, 2025, { kickoffs: K('any 13:00, any 16:00, any 19:00, any 22:00') }],
    [2026, 2029, { kickoffs: K('any 12:00, any 15:00, any 18:00, any 21:00') }],
    [2030, 9999, { kickoffs: K('any 18:00, any 21:00') }],
  ),
  em: eras(
    [1960, 1987, { kickoffs: K('any 20:00') }],
    [1988, 1991, { kickoffs: K('any 15:30, any 20:15') }],
    [1992, 1995, { kickoffs: K('any 17:15, any 20:15') }],
    [1996, 1999, { kickoffs: K('any 15:00, any 18:00, any 19:30') }],
    [2000, 2015, { kickoffs: K('any 18:00, any 20:45') }],
    [2016, 9999, { kickoffs: K('any 15:00, any 18:00, any 21:00') }],
  ),
  nl: eras([2018, 9999, { kickoffs: K('thu 20:45, fri 20:45, sat 18:00, sat 20:45, sun 18:00, sun 20:45, mon 20:45, tue 20:45'), central: true }]),
  friendly: eras(
    [1960, 1997, { kickoffs: K('wed 20:00 x3, sat 15:30') }],
    [1998, 2017, { kickoffs: K('wed 20:45 x2, sat 20:45, tue 20:45'), central: true }],
    [2018, 9999, { kickoffs: K('thu 20:45, fri 20:45, sat 18:00, sat 20:45, sun 18:00, sun 20:45, mon 20:45, tue 20:45'), central: true }],
  ),
};
/** Other tournaments (continental championships, youth world cups …). */
export const NAT_DEFAULT: MatchTimes = { kickoffs: K('any 16:00, any 20:00') };
