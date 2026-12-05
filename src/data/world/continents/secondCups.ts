// =============================================================================
// WEITERE KONTINENTALPOKALE AUSSERHALB EUROPAS (Wunsch Pascal 12/2026: „Pokalsieger-Wettbewerbe
// außerhalb Europas ergänzen“) – Pokalsieger- und Zweitwettbewerbe neben den Meisterpokalen
// (cupFormats.ts), je ab dem echten Einführungsjahr und im Modus der Epoche. Gespielt in
// game/continents.ts (`playSecondCups`) über denselben Ablauf game/continentalCup.ts.
// -----------------------------------------------------------------------------
// Teilnehmer `entry` (Vereinfachung, Weltligen haben keine Landespokale):
//   next   – die Bestplatzierten, die nicht im Meisterpokal des Jahres stehen
//   cup    – „Pokalsieger“: ein fest ausgeloster Verein unter den vier Bestplatzierten ohne
//            Meisterpokal-Platz (weitere Plätze wie `next`)
//   former – alle früheren Sieger des Meisterpokals (Supercup der Sieger)
//   big    – Einladung: die stärksten Vereine des Landes (Vereine der Daten)
// `drop`: Absteiger aus dem Meisterpokal desselben Jahres (Gruppendritte `g3`, Verlierer der
// letzten Qualifikationsrunde: die `q` stärksten). Namen neutral (keine Verbands-/Wettbewerbsnamen),
// Vorbilder und Quellen in docs/research/continents.md. Kein Wettbewerb in Ozeanien:
// dort gab es außer einem einmaligen Turnier 2014 keinen Zweitwettbewerb.
// IDs `id` sind Teil des Spielstands (`continents.c2`): nie umbenennen.
// =============================================================================
import type { ContinentKey, CtCupEra } from './types';

export interface CtSecondCup {
  /** Schlüssel im Spielstand und in der Auswahl (Wettbewerbe › International › Welt). */
  id: string;
  k: ContinentKey;
  /** Name in der Auswahl (Name der letzten Epoche). */
  label: string;
  eras: CtCupEra[];
  /** Echte Sieger aus den Vereinen der Daten (Jahr → ID ohne „w_ct_“), nur für die historische Lenkung. */
  winners: Record<number, string>;
}

const CWC_SA = 'Pokal der Südamerika-Sieger';
const SA_VB = 'Südamerikanischer Verbandspokal';
const SA_SUD = 'Südamerika-Pokal';
const AF_CWC = 'Afrika-Pokal der Pokalsieger';
const AF_VB = 'Afrikanischer Verbandspokal';
const AF_CC = 'Afrika-Pokal';
const AS_CWC = 'Asien-Pokal der Pokalsieger';
const NA_CWC = 'Pokal der Pokalsieger Nord- und Mittelamerikas';
const NA_LG = 'Mittelamerika-Liga';
const NA_CA = 'Mittelamerika-Pokal';

/** Afrika: die zwölf stärksten Länder bekommen ab 2004 einen zweiten Platz (wie AF_TOP im Meisterpokal). */
const AF_TOP2 = { egy: 2, mar: 2, tun: 2, alg: 2, nga: 2, rsa: 2, cmr: 2, civ: 2, gha: 2, cod: 2, ang: 2, sud: 2 };
/** Asien-Pokal (Länder ohne feste Meisterliga-Plätze). */
const AS_DEV = { syr: 2, jor: 2, lib: 2, kuw: 2, bhr: 2, oma: 2, yem: 2, irq: 2, ind: 2, mdv: 2, hkg: 2, sin: 2, mas: 2, idn: 2, vie: 2, tkm: 2, tjk: 2, kgz: 2, mya: 2, ban: 1, uzb: 1, tha: 1, pak: 0 };
const AS_DEV17 = { ...AS_DEV, tha: 0, uzb: 0, phi: 2, mya: 2, cam: 1, lao: 1, tpe: 1, prk: 1, mac: 1, mng: 1, nep: 1, bhu: 1, sri: 1, ple: 2, pak: 1 };

const w = (o: Record<number, string>) => o;

export const SECOND_CUPS: CtSecondCup[] = [
  // ------------------------------------------------------------------ Südamerika
  {
    id: 'sa_sc', k: 'sa', label: CWC_SA,
    eras: [{
      from: 1988, to: 1997, name: CWC_SA, size: 20, legs: 2, finalLegs: 2, ko: 16, entry: 'former',
      mode: 'Alle früheren Sieger des Südamerika-Pokals der Landesmeister. K.-o. mit Hin- und Rückspiel bis zum Finale',
    }],
    winners: w({ 1988: 'arg_rac', 1989: 'arg_boc', 1990: 'par_oli', 1991: 'bra_cru', 1992: 'bra_cru', 1993: 'bra_spf', 1994: 'arg_ind', 1995: 'arg_ind', 1996: 'arg_vel', 1997: 'arg_riv' }),
  },
  {
    id: 'sa_vb', k: 'sa', label: SA_VB,
    eras: [{
      from: 1992, to: 1999, name: SA_VB, size: 16, legs: 2, finalLegs: 2, ko: 16, entry: 'next',
      slots: { d: 1, c: { bra: 4, arg: 3, uru: 2 } },
      mode: '16 Teams, die nicht im Pokal der Landesmeister stehen (Brasilien vier, Argentinien drei). K.-o. mit Hin- und Rückspiel vom Achtelfinale bis zum Finale',
    }],
    winners: w({ 1992: 'bra_cam', 1993: 'bra_bot', 1994: 'bra_spf', 1995: 'arg_cen', 1996: 'arg_lan', 1997: 'bra_cam', 1998: 'bra_san', 1999: 'arg_tal' }),
  },
  {
    id: 'sa_su', k: 'sa', label: 'Pokal des Südens',
    eras: [{
      from: 1998, to: 2001, name: 'Pokal des Südens', size: 20, legs: 2, finalLegs: 2, entry: 'big',
      slots: { d: 0, c: { bra: 7, arg: 5, uru: 3, chi: 3, par: 2 } },
      grp: { n: 5, per: 4, adv: 1 },
      mode: 'Einladungsturnier der großen Vereine aus Brasilien, Argentinien, Uruguay, Chile und Paraguay. Fünf Gruppen zu vier Teams, die Gruppensieger und die drei besten Zweiten im Viertelfinale; K.-o. mit Hin- und Rückspiel',
    }],
    winners: w({ 1998: 'bra_pal', 1999: 'bra_flm', 2000: 'bra_vas', 2001: 'arg_slo' }),
  },
  {
    id: 'sa_no', k: 'sa', label: 'Pokal des Nordens',
    eras: [
      {
        from: 1998, to: 1999, name: 'Pokal des Nordens', size: 12, legs: 2, finalLegs: 2, entry: 'big',
        slots: { d: 0, c: { col: 3, ecu: 3, per: 3, ven: 2, bol: 1 } },
        grp: { n: 4, per: 3, adv: 1 },
        mode: 'Einladungsturnier der großen Vereine aus Kolumbien, Ecuador, Peru, Venezuela und Bolivien. Vier Gruppen zu drei Teams, die Gruppensieger im Halbfinale; K.-o. mit Hin- und Rückspiel',
      },
      {
        from: 2000, to: 2001, name: 'Pokal des Nordens', size: 16, legs: 2, finalLegs: 2, entry: 'big',
        slots: { d: 0, c: { col: 3, ecu: 3, per: 2, ven: 2, bol: 2 } }, guest: { mex: 2, usa: 1, crc: 1 },
        grp: { n: 4, per: 4, adv: 1 },
        mode: 'Einladungsturnier der Andenländer, dazu Gäste aus Mexiko, den USA und Costa Rica. Vier Gruppen zu vier Teams, die Gruppensieger im Halbfinale; K.-o. mit Hin- und Rückspiel',
      },
    ],
    winners: w({ 1998: 'col_anc', 1999: 'col_ame', 2000: 'col_anc', 2001: 'col_mil' }),
  },
  {
    id: 'sa_sp', k: 'sa', label: SA_SUD,
    eras: [
      {
        from: 2002, to: 2002, name: SA_SUD, size: 20, legs: 2, finalLegs: 2, ko: 16, entry: 'next',
        slots: { d: 2, c: { bra: 0, arg: 4 } },
        mode: 'Erste Ausgabe ohne Brasilien: die Bestplatzierten ohne Platz im Pokal der Landesmeister. Vorrunden nach Ländern, Achtelfinale bis Finale mit Hin- und Rückspiel',
      },
      {
        from: 2003, to: 2004, name: SA_SUD, size: 34, legs: 2, finalLegs: 2, ko: 16, entry: 'next',
        slots: { d: 2, c: { bra: 8, arg: 6 } },
        mode: 'Brasilien acht, Argentinien sechs, die übrigen Länder je zwei Teams. Vorrunden nach Ländern, Achtelfinale bis Finale mit Hin- und Rückspiel',
      },
      {
        from: 2005, to: 2008, name: SA_SUD, size: 36, legs: 2, finalLegs: 2, ko: 16, entry: 'next',
        slots: { d: 2, c: { bra: 8, arg: 6 } }, guest: { mex: 2 },
        mode: 'Wie zuvor, dazu zwei Gäste aus Mexiko. Vorrunden, Achtelfinale bis Finale mit Hin- und Rückspiel',
      },
      {
        from: 2009, to: 2016, name: SA_SUD, size: 47, legs: 2, finalLegs: 2, ko: 32, entry: 'next',
        slots: { d: 4, c: { bra: 8, arg: 6 } },
        mode: '47 Teams (Brasilien acht, Argentinien sechs, die übrigen Länder je vier). Erste Runde nach Ländern, dann K.-o. mit Hin- und Rückspiel vom Sechzehntelfinale bis zum Finale',
      },
      {
        from: 2017, to: 2018, name: SA_SUD, size: 54, legs: 2, finalLegs: 2, ko: 32, entry: 'next',
        slots: { d: 4, c: { bra: 6, arg: 6 } }, drop: { g3: true, q: 2 },
        mode: '44 Teams aus den Ligen, dazu die Gruppendritten und Qualifikations-Verlierer des Pokals der Landesmeister. Reines K.-o. mit Hin- und Rückspiel bis zum Finale',
      },
      {
        from: 2019, to: 2020, name: SA_SUD, size: 54, legs: 2, finalLegs: 1, ko: 32, entry: 'next',
        slots: { d: 4, c: { bra: 6, arg: 6 } }, drop: { g3: true, q: 2 },
        mode: '44 Teams aus den Ligen, dazu die Absteiger aus dem Pokal der Landesmeister. K.-o. mit Hin- und Rückspiel, Finale in einem Spiel an neutralem Ort',
      },
      {
        from: 2021, to: 9999, name: SA_SUD, size: 56, legs: 2, finalLegs: 1, entry: 'next',
        slots: { d: 4, c: { bra: 6, arg: 6 } }, drop: { g3: true, q: 4 },
        grp: { n: 8, per: 4, adv: 2 },
        mode: '44 Teams aus den Ligen (erste Runde unter Landsleuten), dazu Absteiger aus dem Pokal der Landesmeister. Acht Gruppen zu vier Teams; die Gruppenzweiten spielen gegen dessen Gruppendritte um das Achtelfinale. K.-o. mit Hin- und Rückspiel, Finale in einem Spiel',
      },
    ],
    winners: w({
      2002: 'arg_slo', 2003: 'per_cie', 2004: 'arg_boc', 2005: 'arg_boc', 2006: 'mex_pac', 2008: 'bra_int', 2009: 'ecu_ldu', 2010: 'arg_ind',
      2011: 'chi_uch', 2012: 'bra_spf', 2013: 'arg_lan', 2014: 'arg_riv', 2017: 'arg_ind', 2018: 'bra_cap', 2019: 'ecu_idv', 2021: 'bra_cap',
      2022: 'ecu_idv', 2023: 'ecu_ldu', 2024: 'arg_rac', 2025: 'arg_lan',
    }),
  },
  // ------------------------------------------------------------------ Afrika
  {
    id: 'af_pp', k: 'af', label: AF_CWC,
    eras: [{
      from: 1975, to: 2003, name: AF_CWC, size: 48, legs: 2, finalLegs: 2, ko: 16, entry: 'cup', slots: { d: 1 },
      mode: 'Die Pokalsieger aller Länder. K.-o. mit Hin- und Rückspiel: Vorrunden, Achtelfinale bis Finale',
    }],
    winners: w({
      1975: 'cmr_ton', 1976: 'nga_iba', 1977: 'nga_enu', 1979: 'cmr_can', 1980: 'cod_maz', 1981: 'cmr_udo', 1984: 'egy_ahl', 1985: 'egy_ahl',
      1986: 'egy_ahl', 1992: 'civ_afs', 1993: 'egy_ahl', 1994: 'cod_dcm', 1995: 'alg_jsk', 1997: 'tun_ess', 1998: 'tun_est', 1999: 'civ_afs',
      2000: 'egy_zam', 2001: 'rsa_kai', 2002: 'mar_wyd', 2003: 'tun_ess',
    }),
  },
  {
    id: 'af_vb', k: 'af', label: AF_VB,
    eras: [{
      from: 1992, to: 2003, name: AF_VB, size: 40, legs: 2, finalLegs: 2, ko: 16, entry: 'next', slots: { d: 1 },
      mode: 'Die besten Vereine ohne Platz im Pokal der Landesmeister bzw. der Pokalsieger (meist die Vizemeister). K.-o. mit Hin- und Rückspiel bis zum Finale',
    }],
    winners: w({ 1992: 'nga_iba', 1995: 'tun_ess', 1997: 'tun_est', 1998: 'tun_css', 1999: 'tun_ess', 2000: 'alg_jsk', 2001: 'alg_jsk', 2002: 'alg_jsk', 2003: 'mar_raj' }),
  },
  {
    id: 'af_cp', k: 'af', label: AF_CC,
    eras: [
      {
        from: 2004, to: 2008, name: AF_CC, size: 64, legs: 2, finalLegs: 2, entry: 'cup', slots: { d: 1, c: AF_TOP2 }, drop: { q: 8 },
        grp: { n: 2, per: 4, adv: 1 },
        mode: 'Pokalsieger und Ligadritte, dazu die Verlierer der letzten Qualifikationsrunde der Afrikanischen Meisterliga. K.-o.-Runden, zwei Gruppen zu vier Teams, die Gruppensieger spielen das Finale mit Hin- und Rückspiel',
      },
      {
        from: 2009, to: 2016, name: AF_CC, size: 64, legs: 2, finalLegs: 2, entry: 'cup', slots: { d: 1, c: AF_TOP2 }, drop: { q: 8 },
        grp: { n: 2, per: 4, adv: 2 },
        mode: 'Pokalsieger und Ligadritte, dazu Absteiger aus der Afrikanischen Meisterliga. K.-o.-Runden, zwei Gruppen zu vier Teams, Halbfinale und Finale mit Hin- und Rückspiel',
      },
      {
        from: 2017, to: 2019, name: AF_CC, size: 64, legs: 2, finalLegs: 2, entry: 'cup', slots: { d: 1, c: AF_TOP2 }, drop: { q: 16 },
        grp: { n: 4, per: 4, adv: 2 },
        mode: 'Pokalsieger und Ligadritte, dazu Absteiger aus der Afrikanischen Meisterliga. K.-o.-Runden, vier Gruppen zu vier Teams, Viertelfinale bis Finale mit Hin- und Rückspiel',
      },
      {
        from: 2020, to: 2022, name: AF_CC, size: 64, legs: 2, finalLegs: 1, entry: 'cup', slots: { d: 1, c: AF_TOP2 }, drop: { q: 16 },
        grp: { n: 4, per: 4, adv: 2 },
        mode: 'K.-o.-Runden, vier Gruppen zu vier Teams, Viertel- und Halbfinale mit Hin- und Rückspiel, Finale in einem Spiel',
      },
      {
        from: 2023, to: 9999, name: AF_CC, size: 64, legs: 2, finalLegs: 2, entry: 'cup', slots: { d: 1, c: AF_TOP2 }, drop: { q: 16 },
        grp: { n: 4, per: 4, adv: 2 },
        mode: 'Pokalsieger und Ligadritte, dazu Absteiger aus der Afrikanischen Meisterliga. K.-o.-Runden, vier Gruppen zu vier Teams, Viertelfinale bis Finale mit Hin- und Rückspiel',
      },
    ],
    winners: w({
      2004: 'gha_hoo', 2005: 'mar_far', 2006: 'tun_ess', 2007: 'tun_css', 2008: 'tun_css', 2013: 'tun_css', 2014: 'egy_ahl', 2015: 'tun_ess',
      2016: 'cod_maz', 2017: 'cod_maz', 2018: 'mar_raj', 2019: 'egy_zam', 2020: 'mar_ber', 2021: 'mar_raj', 2022: 'mar_ber', 2024: 'egy_zam', 2025: 'mar_ber',
    }),
  },
  // ------------------------------------------------------------------ Asien (Jahr = Endjahr der Saison)
  {
    id: 'as_pp', k: 'as', label: AS_CWC,
    eras: [{
      from: 1991, to: 2002, name: AS_CWC, size: 24, legs: 2, finalLegs: 2, ko: 16, entry: 'cup', slots: { d: 1 },
      mode: 'Die Pokalsieger der Länder. K.-o. mit Hin- und Rückspiel bis zum Finale',
    }],
    winners: w({ 1991: 'irn_per', 1992: 'jpn_yfm', 1993: 'jpn_yfm', 1994: 'ksa_qad', 1997: 'ksa_hil', 1998: 'ksa_nas', 1999: 'ksa_itt', 2000: 'jpn_shi', 2001: 'ksa_shb', 2002: 'ksa_hil' }),
  },
  {
    id: 'as_cp', k: 'as', label: 'Asiatische Meisterliga 2',
    eras: [
      {
        from: 2004, to: 2008, name: 'Asien-Pokal', size: 24, legs: 2, finalLegs: 2, entry: 'cup', slots: { d: 0, c: AS_DEV },
        grp: { n: 4, per: 4, adv: 2 },
        mode: 'Meister und Pokalsieger der Länder ohne feste Plätze in der Asiatischen Meisterliga. Vier Gruppen zu vier Teams, Viertelfinale bis Finale mit Hin- und Rückspiel',
      },
      {
        from: 2009, to: 2016, name: 'Asien-Pokal', size: 34, legs: 2, finalLegs: 1, koLegs: { 16: 1 }, entry: 'cup', slots: { d: 0, c: AS_DEV }, drop: { q: 4 },
        grp: { n: 8, per: 4, adv: 2, zones: true },
        mode: 'Länder ohne feste Meisterliga-Plätze, dazu die Verlierer der Meisterliga-Ausscheidung. Acht Gruppen zu vier Teams (West und Ost), Achtelfinale in einem Spiel, Viertel- und Halbfinale mit Hin- und Rückspiel, Finale in einem Spiel',
      },
      {
        from: 2017, to: 2024, name: 'Asien-Pokal', size: 40, legs: 2, finalLegs: 1, koLegs: { 16: 1 }, entry: 'cup', slots: { d: 0, c: AS_DEV17 }, skip: [2020], drop: { q: 4 },
        grp: { n: 8, per: 4, adv: 2, zones: true },
        mode: '36 Teams in fünf Zonen (West, Süd, Zentral, Südost, Ost) mit eigenen Gruppen und Zonen-Endspielen, danach Halbfinale zwischen den Zonen und Finale in einem Spiel',
      },
      {
        from: 2025, to: 9999, name: 'Asiatische Meisterliga 2', size: 40, legs: 2, finalLegs: 1, entry: 'next',
        slots: { d: 0, c: { ksa: 1, jpn: 1, kor: 1, qat: 1, uae: 1, irn: 1, chn: 1, aus: 1, uzb: 2, tha: 2, mas: 2, irq: 2, jor: 2, ind: 1, kuw: 1, bhr: 1, oma: 1, sin: 1, idn: 1, vie: 1, phi: 1, hkg: 1, tjk: 1, tkm: 1 } },
        grp: { n: 8, per: 4, adv: 2, zones: true },
        mode: '32 Teams in acht Gruppen zu vier (West und Ost getrennt): aus den stärksten Ländern die Besten ohne Platz in der Elite-Meisterliga, aus den übrigen die Meister. Achtelfinale bis Halbfinale mit Hin- und Rückspiel, Finale in einem Spiel',
      },
    ],
    winners: w({ 2026: 'jpn_gam' }),
  },
  // ------------------------------------------------------------------ Nord- und Mittelamerika
  {
    id: 'na_pp', k: 'na', label: NA_CWC,
    eras: [{
      from: 1991, to: 1995, name: NA_CWC, size: 16, legs: 2, finalLegs: 1, ko: 8, years: [1991, 1993, 1994, 1995], entry: 'cup',
      slots: { d: 0, c: { mex: 1, crc: 1, hon: 1, slv: 1, gua: 1, pan: 1, nca: 1, blz: 1, jam: 1, tri: 1, hai: 1, sur: 1, cub: 1, dom: 1, pur: 1, usa: 1 } },
      mode: 'Die Pokalsieger der Länder. Zonenrunden in Mittelamerika und der Karibik, danach K.-o. bzw. Endrunde, Finale in einem Spiel. 1992 nicht ausgetragen, ab 1996 nicht mehr zu Ende gespielt',
    }],
    winners: w({ 1993: 'mex_mty' }),
  },
  {
    id: 'na_ml', k: 'na', label: NA_CA,
    eras: [
      {
        from: 2017, to: 2019, name: NA_LG, size: 16, legs: 2, finalLegs: 2, ko: 16, entry: 'next',
        slots: { d: 0, c: { crc: 2, hon: 2, pan: 2, gua: 2, slv: 2, nca: 1, blz: 1, jam: 1, tri: 1, hai: 1, dom: 1 } },
        mode: '16 Teams aus Mittelamerika und der Karibik. K.-o. mit Hin- und Rückspiel vom Achtelfinale bis zum Finale; die Besten erreichen den Pokal der Landesmeister',
      },
      {
        from: 2020, to: 2022, name: NA_LG, size: 22, legs: 2, finalLegs: 2, ko: 16, entry: 'next',
        slots: { d: 0, c: { crc: 3, hon: 3, pan: 3, gua: 3, slv: 3, nca: 2, blz: 1, jam: 1, tri: 1, hai: 1, dom: 1 } },
        mode: '22 Teams aus Mittelamerika und der Karibik. Vorrunde, dann K.-o. mit Hin- und Rückspiel vom Achtelfinale bis zum Finale',
      },
      {
        from: 2023, to: 9999, name: NA_CA, size: 20, legs: 2, finalLegs: 2, entry: 'next',
        slots: { d: 0, c: { crc: 4, hon: 4, pan: 4, gua: 3, slv: 3, nca: 1, blz: 1 } },
        grp: { n: 4, per: 5, adv: 2, legs: 1 },
        mode: '20 Teams aus Mittelamerika. Vier Gruppen zu fünf Teams (einfache Runde), die ersten zwei im Viertelfinale; K.-o. mit Hin- und Rückspiel bis zum Finale',
      },
    ],
    winners: w({ 2018: 'crc_her', 2019: 'crc_sap', 2020: 'crc_ala', 2023: 'crc_ala', 2024: 'crc_ala' }),
  },
];

export const SECOND_CUP_BY_ID: Record<string, CtSecondCup> = Object.fromEntries(SECOND_CUPS.map((c) => [c.id, c]));

/** Epoche eines weiteren Kontinentalpokals im Jahr (null = nicht ausgetragen). */
export function secondCupEraOf(id: string, year: number): CtCupEra | null {
  const e = SECOND_CUP_BY_ID[id]?.eras.find((c) => year >= c.from && year <= c.to);
  if (!e || e.skip?.includes(year) || (e.years && !e.years.includes(year))) return null;
  return e;
}
