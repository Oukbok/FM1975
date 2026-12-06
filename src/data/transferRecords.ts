// =============================================================================
// REKORDKURVE DER ABLÖSESUMMEN (Spitzenablöse eines Jahres, nominal in EUR)
// -----------------------------------------------------------------------------
// Grundlage: Recherche in docs/research/transfer-records.md (Weltrekorde und
// Spitzentransfers je Jahr, Bundesliga-Rekordzugänge). Die Stützwerte sind
// GEGLÄTTET: Ausreißer wie der 222-Mio.-Transfer 2017 heben die Kurve nur
// teilweise an. Im Spiel ist die Kurve eine weiche Obergrenze – sie kann
// durchbrochen werden, die Spitzenablösen einer Saison liegen im Schnitt aber
// darunter (engine/transferMarket.ts).
//
// world   = Spitzenablöse international (große Auslandsvereine)
// germany = Spitzenablöse eines deutschen Vereins (Zugang) – zugleich Maßstab der Marktwerte aller Spieler.
// Seit 12/2026 (Wunsch Pascal) fallen beide Kurven nie: Einbrüche (nach 2001, Corona 2020/21) bleiben als
// Plateau stehen. Andere Heimatländer: `HOME_FEE_FACTORS` (Spitzenablöse der Heimatliga im Verhältnis zu
// Deutschland, je Epoche) – wirkt auf das, was Vereine der Heimatliga höchstens zahlen, nicht auf Marktwerte.
// Werte vor 2001 für Deutschland sind Schätzungen aus Einzelangaben
// (1976 erster Millionentransfer, 2001 Rekord mit 50 Mio. DM).
// Ab 2027 fiktive Fortschreibung im Gleichschritt mit der Wirtschafts-Basis (engine/economy.ts economyScale;
// früher fest +3,5 % pro Jahr – die Basis wächst nach 2030 nur ≈ 2 %, bis 2075 hätte sich die Spitzenablöse
// gemessen am Umsatz der Vereine verdoppelt, docs/research/balance-100.md).
// =============================================================================

import { economyScale } from '../engine/economy';
export interface FeeAnchor { year: number; world: number; germany: number }

const M = 1_000_000;

/** Geglättete Stützwerte (EUR nominal). Vom Datensatz änderbar (economy.transferRecords). */
export const TRANSFER_RECORD_ANCHORS: FeeAnchor[] = [
  { year: 1975, world: 3.6 * M, germany: 0.4 * M },
  { year: 1976, world: 4.1 * M, germany: 0.51 * M },
  { year: 1980, world: 5.0 * M, germany: 1.0 * M },
  { year: 1984, world: 9.0 * M, germany: 1.4 * M },
  { year: 1990, world: 12 * M, germany: 3.0 * M },
  { year: 1992, world: 17 * M, germany: 3.8 * M },
  { year: 1996, world: 20 * M, germany: 6.0 * M },
  { year: 1998, world: 32 * M, germany: 9.0 * M },
  { year: 2000, world: 55 * M, germany: 14 * M },
  { year: 2001, world: 60 * M, germany: 18 * M },
  { year: 2004, world: 60 * M, germany: 18 * M },
  { year: 2007, world: 60 * M, germany: 25 * M },
  { year: 2009, world: 85 * M, germany: 30 * M },
  { year: 2013, world: 100 * M, germany: 40 * M },
  { year: 2016, world: 105 * M, germany: 43 * M },
  { year: 2017, world: 130 * M, germany: 45 * M },
  { year: 2019, world: 130 * M, germany: 70 * M },
  { year: 2021, world: 130 * M, germany: 70 * M },
  { year: 2023, world: 130 * M, germany: 80 * M },
  { year: 2025, world: 140 * M, germany: 80 * M },
  { year: 2026, world: 142 * M, germany: 82 * M },
];

/** Ungeglättete Spitzenablösen einzelner Jahre (EUR, gerundet) – nur zur Anzeige/Doku. */
export const TRANSFER_RECORD_RAW: [number, number][] = [
  [1975, 3.6], [1976, 4.1], [1982, 6.5], [1984, 9.7], [1987, 9.0], [1990, 11.8], [1992, 18.3], [1996, 19],
  [1997, 28], [1998, 32], [1999, 46], [2000, 62], [2001, 75], [2002, 46], [2006, 44], [2008, 42], [2009, 94],
  [2011, 58], [2013, 100], [2014, 81], [2015, 75], [2016, 105], [2017, 222], [2018, 180], [2019, 127], [2020, 81],
  [2021, 117.5], [2022, 95], [2023, 121], [2025, 145],
];


/**
 * Spitzenablöse der Heimatliga im Verhältnis zu Deutschland, je Land (cc) als `[abJahr, faktor]`.
 * Grundlage: höchste Zugänge der Ligen (England Fernández 121 Mio. € 2023, Spanien Félix 127 Mio. € 2019,
 * Frankreich Neymar 222 Mio. € 2017, Italien Ronaldo 100 Mio. € 2018, Türkei Osimhen 75 Mio. € 2025; kleinere Ligen ≈ 5–30 Mio. €) gegen Deutschland
 * (Kane ≈ 100 Mio. € 2023). Länder ohne Eintrag: aus dem Niveau des Landes (game/ddrHome.ts `applyHomeModules`).
 * Vom Datensatz änderbar (economy.homeFeeFactors).
 */
// Nur Länder, die Heimatland sein können (Weltdaten + erste Ligen in data/world/leagues).
export const HOME_FEE_FACTORS: Record<string, [number, number][]> = {
  ger: [[1975, 1]],
  eng: [[1975, 1.2], [1992, 1.2], [2010, 1.35]],
  esp: [[1975, 1.3]],
  ita: [[1975, 1.3], [2005, 1.0]],
  fra: [[1975, 0.7], [2011, 1.4]],
  ned: [[1975, 0.5], [1996, 0.3]],
  por: [[1975, 0.35]],
  bel: [[1975, 0.3], [1996, 0.2]],
  tur: [[1975, 0.15], [2000, 0.3], [2025, 0.45]],
  rus: [[1975, 0.1], [2005, 0.4], [2022, 0.2]],
  sco: [[1975, 0.4], [1996, 0.12]],
  aut: [[1975, 0.15], [1996, 0.1]],
  sui: [[1975, 0.15], [1996, 0.12]],
  gre: [[1975, 0.15], [2000, 0.12]],
  qat: [[1975, 0.02], [2005, 0.25]],
  uae: [[1975, 0.02], [2005, 0.15]],
};
const BUILTIN_HOME_FEE = JSON.stringify(HOME_FEE_FACTORS);
/** Eingebaute Faktoren (für Editor/Datensatz). */
export const builtinHomeFeeFactors = (): Record<string, [number, number][]> => JSON.parse(BUILTIN_HOME_FEE);
/** Datensatz: Faktoren je Land ersetzen/ergänzen (leer = eingebaut). */
export function setHomeFeeFactors(over?: Record<string, [number, number][]>): void {
  for (const k of Object.keys(HOME_FEE_FACTORS)) delete HOME_FEE_FACTORS[k];
  Object.assign(HOME_FEE_FACTORS, builtinHomeFeeFactors(), over ?? {});
}

let homeCc = 'ger';
let homeFallback = 1;
/** Heimatland setzen (game/ddrHome.ts); `fallback` gilt, wenn das Land keinen Eintrag hat. */
export function setHomeFeeCountry(cc: string, fallback: number): void { homeCc = cc; homeFallback = fallback; }
/** Faktor der Heimatliga (oder eines Landes) im Jahr X. */
export function homeFeeFactor(year: number, cc = homeCc): number {
  const l = HOME_FEE_FACTORS[cc];
  if (!l?.length) return cc === homeCc ? homeFallback : 1;
  let f = l[0][1];
  for (const [y, v] of [...l].sort((a, b) => a[0] - b[0])) if (year >= y) f = v;
  return f;
}
/** Faktor aus dem Niveau eines Landes (Deutschland 1975 = 68): je 4 Punkte weniger die Hälfte. */
export const levelFeeFactor = (level: number): number => Math.max(0.02, Math.min(0.5, Math.pow(2, (level - 68) / 4)));

/** Spitzenablöse eines Vereins der Heimatliga (EUR nominal). */
export function homeRecordFeeEUR(year: number): number { return recordFeeEUR(year, 'germany') * homeFeeFactor(year); }

/** Spitzenablöse (EUR nominal) eines Jahres – log-linear interpoliert, danach fortgeschrieben. */
export function recordFeeEUR(year: number, scope: 'world' | 'germany'): number {
  const a = TRANSFER_RECORD_ANCHORS;
  if (year <= a[0].year) return a[0][scope];
  for (let i = 0; i < a.length - 1; i++) {
    if (year >= a[i].year && year <= a[i + 1].year) {
      const t = (year - a[i].year) / (a[i + 1].year - a[i].year);
      return a[i][scope] * Math.pow(a[i + 1][scope] / a[i][scope], t);
    }
  }
  const last = a[a.length - 1];
  return last[scope] * economyScale(year) / economyScale(last.year);
}
