// =============================================================================
// KONTINENTALPOKALE AUSSERHALB EUROPAS – Modus und Startplätze je Epoche (Wunsch Pascal 12/2026:
// „Kontinentalpokale außerhalb Europas umsetzen“ – Teilnehmer aus den echten Tabellen der
// Weltligen, Modus je Epoche historisch). Gespielt in game/continentalCup.ts.
// -----------------------------------------------------------------------------
// `size` = höchstens so viele Teilnehmer (Meister zuerst, dann Platzierte nach Stärke);
// zu viele → Qualifikationsrunden (die Stärksten haben Freilose) bis zur Gruppenphase
// bzw. zum K.-o.-Teil (`ko`). Startplätze `slots` je Land (Kürzel wie data/world/leagues),
// Gäste `guest`. Vorbilder, Quellen und Vereinfachungen: docs/research/continents.md.
// =============================================================================
import type { CtCupEra } from './types';

const SA = 'Südamerika-Pokal der Landesmeister';
/** Copa Libertadores: Brasilien/Argentinien bekommen ab 2000 mehr Plätze, Mexiko als Gast 1998–2016. */
export const SA_CUPS: CtCupEra[] = [
  {
    from: 1960, to: 1987, name: SA, size: 21, legs: 2, finalLegs: 2, slots: { d: 2 }, holder: 'grp2',
    grp: { n: 5, per: 4, adv: 1, pair: true }, grp2: { n: 2, per: 3 },
    mode: 'Je Land Meister und Vizemeister. Erste Runde: fünf Gruppen zu vier Teams (je zwei Länder), Hin- und Rückspiel. Die Gruppensieger und der Titelverteidiger spielen in zwei Halbfinalgruppen zu drei Teams, deren Sieger das Finale mit Hin- und Rückspiel',
  },
  {
    from: 1988, to: 1997, name: SA, size: 21, legs: 2, finalLegs: 2, slots: { d: 2 }, holder: 'ko',
    grp: { n: 5, per: 4, adv: 3, pair: true },
    mode: 'Je Land zwei Teams. Fünf Gruppen zu vier Teams (je zwei Länder), die ersten drei und der Titelverteidiger im Achtelfinale; K.-o. mit Hin- und Rückspiel bis zum Finale',
  },
  {
    from: 1998, to: 1999, name: SA, size: 23, legs: 2, finalLegs: 2, slots: { d: 2 }, guest: { mex: 2 }, holder: 'ko',
    grp: { n: 5, per: 4, adv: 3, pair: true },
    mode: 'Je Land zwei Teams, dazu zwei Gäste aus Mexiko (Ausscheidung mit Venezuela). Fünf Gruppen zu vier Teams, die ersten drei und der Titelverteidiger im Achtelfinale; K.-o. mit Hin- und Rückspiel',
  },
  {
    from: 2000, to: 2004, name: SA, size: 35, legs: 2, finalLegs: 2, slots: { d: 3, c: { bra: 4, arg: 4 } }, guest: { mex: 2 },
    grp: { n: 8, per: 4, adv: 2 },
    mode: 'Brasilien und Argentinien je vier Teams, die übrigen Länder drei, Mexiko zwei als Gast. Ausscheidungsrunde, acht Gruppen zu vier Teams, die ersten zwei im Achtelfinale; K.-o. mit Hin- und Rückspiel',
  },
  {
    from: 2005, to: 2016, name: SA, size: 39, legs: 2, finalLegs: 2, slots: { d: 3, c: { bra: 5, arg: 5 } }, guest: { mex: 3 },
    grp: { n: 8, per: 4, adv: 2 },
    mode: 'Brasilien und Argentinien je fünf Teams, die übrigen Länder drei, Mexiko drei als Gast. Erste Runde für die schwächeren Teams, acht Gruppen zu vier Teams, Achtelfinale bis Finale mit Hin- und Rückspiel',
  },
  {
    from: 2017, to: 2018, name: SA, size: 47, legs: 2, finalLegs: 2, slots: { d: 4, c: { bra: 7, arg: 6 } },
    grp: { n: 8, per: 4, adv: 2 },
    mode: 'Brasilien sieben, Argentinien sechs, die übrigen Länder je vier Teams. Drei Qualifikationsrunden, acht Gruppen zu vier Teams, Achtelfinale bis Finale mit Hin- und Rückspiel',
  },
  {
    from: 2019, to: 9999, name: SA, size: 47, legs: 2, finalLegs: 1, slots: { d: 4, c: { bra: 7, arg: 6 } },
    grp: { n: 8, per: 4, adv: 2 },
    mode: 'Brasilien sieben, Argentinien sechs, die übrigen Länder je vier Teams. Drei Qualifikationsrunden, acht Gruppen zu vier Teams, Achtelfinale bis Halbfinale mit Hin- und Rückspiel, Finale in einem Spiel an neutralem Ort',
  },
];

const NA = 'Pokal der Landesmeister Nord- und Mittelamerikas';
const NA_2009 = { mex: 4, usa: 3, can: 1, crc: 2, hon: 2, slv: 2, gua: 2, pan: 2, jam: 1, tri: 1, pur: 1, hai: 1 };
/** CONCACAF: lange reines K.-o. mit Zonenrunden, 2009–2017 mit Gruppen, ab 2024 27 Teams. */
export const NA_CUPS: CtCupEra[] = [
  {
    from: 1962, to: 1997, name: NA, size: 32, legs: 2, finalLegs: 2, skip: [], ko: 16,
    slots: { d: 1, c: { mex: 2, crc: 2, hon: 2, slv: 2, gua: 2 } },
    mode: 'Meister aller Länder, aus Mexiko und Mittelamerika auch die Vizemeister. Zonenrunden, dann K.-o. mit Hin- und Rückspiel bis zum Finale',
  },
  {
    from: 1998, to: 2008, name: NA, size: 24, legs: 2, finalLegs: 2, skip: [2001], ko: 8,
    slots: { d: 0, c: { mex: 2, usa: 2, crc: 2, hon: 2, slv: 2, gua: 2, pan: 1, can: 1, jam: 1, tri: 1, hai: 1, pur: 1 } },
    mode: 'Je zwei Teams aus Mexiko, den USA und Mittelamerika, dazu die Besten der Karibik. Qualifikation, Viertelfinale bis Finale mit Hin- und Rückspiel',
  },
  {
    from: 2009, to: 2012, name: NA, size: 24, legs: 2, finalLegs: 2, slots: { d: 0, c: NA_2009 },
    grp: { n: 4, per: 4, adv: 2 },
    mode: '24 Teams (Mexiko vier, USA drei). Vorrunde, vier Gruppen zu vier Teams, Viertelfinale bis Finale mit Hin- und Rückspiel',
  },
  {
    from: 2013, to: 2017, name: NA, size: 24, legs: 2, finalLegs: 2, slots: { d: 0, c: NA_2009 },
    grp: { n: 8, per: 3, adv: 1 },
    mode: '24 Teams in acht Gruppen zu drei, die Gruppensieger im Viertelfinale; K.-o. mit Hin- und Rückspiel',
  },
  {
    from: 2018, to: 2023, name: NA, size: 16, legs: 2, finalLegs: 2, ko: 16,
    slots: { d: 0, c: { mex: 4, usa: 3, can: 1, crc: 2, hon: 2, pan: 1, gua: 1, slv: 1, jam: 1 } },
    mode: '16 Teams im K.-o. mit Hin- und Rückspiel vom Achtelfinale bis zum Finale',
  },
  {
    from: 2024, to: 9999, name: NA, size: 27, legs: 2, finalLegs: 1, ko: 16,
    slots: { d: 0, c: { mex: 5, usa: 5, can: 2, crc: 2, hon: 2, pan: 2, gua: 2, slv: 1, nca: 1, jam: 1, tri: 1, sur: 1, dom: 1, hai: 1 } },
    mode: '27 Teams (Mexiko und USA je fünf). Erste Runde, Achtelfinale bis Halbfinale mit Hin- und Rückspiel, Finale in einem Spiel',
  },
];

const AF_TOP = { egy: 2, mar: 2, tun: 2, alg: 2, nga: 2, rsa: 2, cmr: 2, civ: 2, gha: 2, cod: 2, ang: 2, sud: 2 };
/** Afrika: Pokal der Landesmeister (nur Meister, reines K.-o.), ab 1997 Meisterliga mit Gruppen. */
export const AF_CUPS: CtCupEra[] = [
  {
    from: 1964, to: 1996, name: 'Afrika-Pokal der Landesmeister', size: 56, legs: 2, finalLegs: 2, ko: 16, slots: { d: 1 },
    mode: 'Die Meister aller Länder und der Titelverteidiger. K.-o. mit Hin- und Rückspiel: Vorrunden, Achtelfinale bis Finale',
  },
  {
    from: 1997, to: 2000, name: 'Afrikanische Meisterliga', size: 64, legs: 2, finalLegs: 2, slots: { d: 1, c: AF_TOP },
    grp: { n: 2, per: 4, adv: 1 },
    mode: 'Meister aller Länder, aus den stärksten Ländern auch die Vizemeister. Zwei K.-o.-Runden, dann zwei Gruppen zu vier Teams; die Gruppensieger spielen das Finale mit Hin- und Rückspiel',
  },
  {
    from: 2001, to: 2016, name: 'Afrikanische Meisterliga', size: 64, legs: 2, finalLegs: 2, slots: { d: 1, c: AF_TOP },
    grp: { n: 2, per: 4, adv: 2 },
    mode: 'Meister aller Länder, aus den stärksten Ländern auch die Vizemeister. K.-o.-Runden, zwei Gruppen zu vier Teams, Halbfinale und Finale mit Hin- und Rückspiel',
  },
  {
    from: 2017, to: 2019, name: 'Afrikanische Meisterliga', size: 64, legs: 2, finalLegs: 2, slots: { d: 1, c: AF_TOP },
    grp: { n: 4, per: 4, adv: 2 },
    mode: 'Meister aller Länder, aus den zwölf stärksten Ländern auch die Vizemeister. Zwei K.-o.-Runden, vier Gruppen zu vier Teams, Viertelfinale bis Finale mit Hin- und Rückspiel',
  },
  {
    from: 2020, to: 2022, name: 'Afrikanische Meisterliga', size: 64, legs: 2, finalLegs: 1, slots: { d: 1, c: AF_TOP },
    grp: { n: 4, per: 4, adv: 2 },
    mode: 'Zwei K.-o.-Runden, vier Gruppen zu vier Teams, Viertel- und Halbfinale mit Hin- und Rückspiel, Finale in einem Spiel',
  },
  {
    from: 2023, to: 9999, name: 'Afrikanische Meisterliga', size: 64, legs: 2, finalLegs: 2, slots: { d: 1, c: AF_TOP },
    grp: { n: 4, per: 4, adv: 2 },
    mode: 'Meister aller Länder, aus den zwölf stärksten Ländern auch die Vizemeister. Zwei K.-o.-Runden, vier Gruppen zu vier Teams, Viertelfinale bis Finale mit Hin- und Rückspiel',
  },
];

/** Westasien (Zonen der Gruppenphase 2013–2023 und der Ligaphase ab 2024). */
export const AS_WEST = new Set(['ksa', 'irn', 'qat', 'uae', 'irq', 'kuw', 'bhr', 'oma', 'yem', 'yar', 'ymd', 'jor', 'syr', 'lib', 'ple', 'ind', 'uzb', 'tjk', 'tkm', 'kgz', 'afg', 'pak', 'ban', 'sri', 'nep', 'bhu', 'mdv']);
const AS_2003 = { jpn: 2, kor: 2, chn: 2, ksa: 2, irn: 2, qat: 2, uae: 2, uzb: 2, kuw: 2, tha: 2, idn: 2, vie: 2, syr: 2, bhr: 2, aus: 2 };
const AS_2009 = { jpn: 4, kor: 4, chn: 4, ksa: 4, irn: 4, uae: 4, qat: 4, uzb: 2, aus: 2, tha: 1, idn: 1, ind: 1, irq: 1, jor: 1 };
/** Asien: Meisterturnier 1967–1971, Pokal der Landesmeister 1985/86–2001/02, Meisterliga ab 2002/03 (Jahr = Endjahr). */
export const AS_CUPS: CtCupEra[] = [
  {
    from: 1967, to: 1971, name: 'Asien-Pokal der Landesmeister', size: 8, legs: 1, finalLegs: 1, ko: 8, slots: { d: 1 },
    mode: 'Meisterturnier: die Meister im K.-o. mit einem Spiel',
  },
  {
    from: 1986, to: 2002, name: 'Asien-Pokal der Landesmeister', size: 40, legs: 1, finalLegs: 1, slots: { d: 1 },
    grp: { n: 2, per: 4, adv: 2, legs: 1, neutral: true, zones: true },
    mode: 'Die Meister aller Länder. Qualifikation in Zonen, Endrunde an einem Ort: zwei Gruppen zu vier Teams, Halbfinale und Finale in einem Spiel',
  },
  {
    from: 2003, to: 2008, name: 'Asiatische Meisterliga', size: 30, legs: 2, finalLegs: 2, slots: { d: 0, c: AS_2003 }, holder: 'ko',
    grp: { n: 7, per: 4, adv: 1 },
    mode: 'Meister und Vizemeister der stärksten Länder. Sieben Gruppen zu vier Teams, die Gruppensieger und der Titelverteidiger im Viertelfinale; K.-o. mit Hin- und Rückspiel',
  },
  {
    from: 2009, to: 2019, name: 'Asiatische Meisterliga', size: 37, legs: 2, finalLegs: 2, slots: { d: 0, c: AS_2009 }, koLegs: { 16: 1 },
    grp: { n: 8, per: 4, adv: 2, zones: true },
    mode: 'Bis zu vier Teams je Land. Play-offs, acht Gruppen zu vier Teams (West und Ost getrennt), Achtelfinale in einem Spiel, Viertelfinale bis Finale mit Hin- und Rückspiel',
  },
  {
    from: 2020, to: 2022, name: 'Asiatische Meisterliga', size: 41, legs: 2, finalLegs: 1, slots: { d: 0, c: AS_2009 }, koLegs: { 16: 1, 8: 1, 4: 1 },
    grp: { n: 10, per: 4, adv: 1, legs: 2, zones: true },
    mode: 'Gruppen in Turnierform (West und Ost getrennt), danach K.-o. in einem Spiel bis zum Finale',
  },
  {
    from: 2023, to: 2023, name: 'Asiatische Meisterliga', size: 37, legs: 2, finalLegs: 2, slots: { d: 0, c: AS_2009 },
    grp: { n: 8, per: 4, adv: 2, zones: true },
    mode: 'Acht Gruppen zu vier Teams (West und Ost getrennt), Achtelfinale bis Finale mit Hin- und Rückspiel',
  },
  {
    from: 2024, to: 9999, name: 'Asiatische Elite-Meisterliga', size: 24, legs: 2, finalLegs: 1, koLegs: { 8: 1, 4: 1 },
    slots: { d: 0, c: { ksa: 3, jpn: 3, kor: 3, qat: 3, uae: 3, irn: 2, chn: 2, uzb: 1, aus: 1, tha: 1, mas: 1, irq: 1 } },
    grp: { n: 2, per: 12, adv: 8, legs: 1, games: 8, zones: true },
    mode: '24 Teams in zwei Ligaphasen zu zwölf (West und Ost, acht Spiele je Team), die ersten acht im Achtelfinale mit Hin- und Rückspiel; Endrunde an einem Ort mit Viertelfinale bis Finale in einem Spiel',
  },
];

/** Ozeanien: einzelne Turniere 1987/1999/2001, jährlich ab 2005 (2020/21 ausgefallen). */
export const OC_CUPS: CtCupEra[] = [
  {
    from: 1987, to: 1987, name: 'Ozeanien-Meisterliga', size: 8, legs: 1, finalLegs: 1, ko: 8, slots: { d: 1 },
    mode: 'Meisterturnier im K.-o. mit einem Spiel',
  },
  {
    from: 1999, to: 2001, name: 'Ozeanien-Meisterliga', size: 10, legs: 1, finalLegs: 1, years: [1999, 2001], slots: { d: 1 },
    grp: { n: 2, per: 4, adv: 2, legs: 1, neutral: true },
    mode: 'Meisterturnier an einem Ort: zwei Gruppen zu vier Teams, Halbfinale und Finale in einem Spiel',
  },
  {
    from: 2005, to: 2006, name: 'Ozeanien-Meisterliga', size: 8, legs: 1, finalLegs: 1, slots: { d: 1 },
    grp: { n: 2, per: 4, adv: 2, legs: 1, neutral: true },
    mode: 'Turnier an einem Ort: zwei Gruppen zu vier Teams, Halbfinale und Finale in einem Spiel',
  },
  {
    from: 2007, to: 2013, name: 'Ozeanien-Meisterliga', size: 8, legs: 2, finalLegs: 2, slots: { d: 1 },
    grp: { n: 2, per: 4, adv: 1 },
    mode: 'Zwei Gruppen zu vier Teams mit Hin- und Rückspiel, die Gruppensieger spielen das Finale mit Hin- und Rückspiel',
  },
  {
    from: 2014, to: 9999, name: 'Ozeanien-Meisterliga', size: 18, legs: 1, finalLegs: 1, skip: [2020, 2021],
    slots: { d: 1, c: { nzl: 2, fij: 2, tah: 2, ncl: 2, png: 2, sol: 2, van: 2 } },
    grp: { n: 4, per: 4, adv: 2, legs: 1, neutral: true },
    mode: 'Qualifikation der kleinen Länder, Endrunde an einem Ort: vier Gruppen zu vier Teams, Viertelfinale bis Finale in einem Spiel',
  },
];
