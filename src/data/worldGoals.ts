// =============================================================================
// Torniveau der Auslandsligen je Land und Jahrzehnt (Tore je Spiel der 1. Liga).
// Das schlanke Poisson-Modell der Welt (engine/world.ts `worldMatchGoals`) kennt nur die
// Vereinsstärke; ohne diesen Faktor fielen überall ≈ 2,8 Tore – auch in der Serie A der
// 70er/80er (echt ≈ 2,05). Wirkt auf beide Erwartungswerte gleich (Kräfteverhältnisse bleiben).
//
// Quellen (ausgewertet 12/2026, alle Erstligaspiele je Jahrzehnt):
//  - engsoccerdata (J. Curley, github.com/jalapic/engsoccerdata, data-raw/*.csv): England, Italien,
//    Spanien, Frankreich (bis 2015), Niederlande, Deutschland ab 1970; Portugal, Belgien, Schottland,
//    Griechenland, Türkei ab 1994 (football-data.co.uk).
//  - Stichproben: Serie A 1985/86 495 Tore in 240 Spielen = 2,06; 1986/87 1,93
//    (https://en.wikipedia.org/wiki/1985%E2%80%9386_Serie_A); Ligue 1 2022/23 1067 Tore = 2,81
//    (https://en.wikipedia.org/wiki/2022%E2%80%9323_Ligue_1).
// Länder ohne Zahlen: Mittel der fünf großen Ligen je Jahrzehnt (`OTHER`).
// =============================================================================

/** Tore je Spiel der 1. Liga: Jahrzehnte 1970, 1980, 1990, 2000, 2010, 2020. */
const LEVEL: Record<string, number[]> = {
  England: [2.54, 2.65, 2.62, 2.59, 2.75, 2.93],
  Italien: [2.04, 2.10, 2.56, 2.60, 2.71, 2.73],
  Spanien: [2.46, 2.47, 2.57, 2.66, 2.72, 2.56],
  Frankreich: [2.92, 2.47, 2.29, 2.28, 2.48, 2.75],
  Niederlande: [2.82, 3.16, 3.00, 2.97, 3.15, 3.03],
  Deutschland: [3.34, 3.24, 2.86, 2.85, 2.95, 3.14],
  Portugal: [2.56, 2.57, 2.51, 2.44, 2.57, 2.60],
  Belgien: [2.56, 2.57, 3.05, 2.83, 2.81, 2.91],
  Schottland: [2.56, 2.57, 2.71, 2.66, 2.67, 2.71],
  Griechenland: [2.56, 2.57, 2.75, 2.48, 2.31, 2.47],
  Tuerkei: [2.56, 2.57, 2.89, 2.78, 2.74, 2.85],
};
const OTHER = [2.56, 2.57, 2.61, 2.62, 2.76, 2.80];

/**
 * Tore je Spiel, die das Modell ohne Faktor im Mittel einer Liga liefert (gemessen mit
 * `GOALS=1 node scripts/sim.mjs`, tests/simGoals.ts). Faktor = Soll / dieser Wert.
 */
export const WORLD_MODEL_GOALS = 2.72;

/** Soll-Tore je Spiel einer Auslandsliga im Jahr `year` (zwischen den Jahrzehnt-Mitten linear). */
export function worldGoalTarget(country: string, year: number): number {
  const row = LEVEL[country] ?? OTHER;
  const x = (year - 1975) / 10; // 0 = Mitte der 70er
  if (x <= 0) return row[0];
  if (x >= row.length - 1) return row[row.length - 1];
  const i = Math.floor(x), f = x - i;
  return row[i] * (1 - f) + row[i + 1] * f;
}

/** Faktor auf die Erwartungstore beider Mannschaften (1 = Modell unverändert). */
export function worldGoalFactor(country: string, year: number): number {
  return worldGoalTarget(country, year) / WORLD_MODEL_GOALS;
}
