// =============================================================================
// HÄUFIGKEIT DER PRESSEKONFERENZEN (Wunsch Pascal 12/2026, Einstellungen › Fenster & Shows):
// Aus / Gelegentlich (Standard) / Häufig. Gehört dem menschlichen Manager und liegt
// deshalb in `game.humans[id].pressFreq` (game/humanData.ts). Alte Spielstände ohne
// Wert laufen auf „Gelegentlich“ (= die Taktung bis 12/2026).
// =============================================================================
import type { Game } from '../state';
import { humanData, humanDataPeek } from '../humanData';

export type PressFreq = 'off' | 'occasional' | 'frequent';
export const PRESS_FREQ_DEFAULT: PressFreq = 'occasional';

/** Taktung je Stufe: Abstände in Tagen, Obergrenzen je Saison, Anteil Ligaspiele mit Alltagsrunde (%). */
export interface PressPace {
  minorGap: number; minorCap: number;
  majorGap: number; majorCap: number;
  normalGap: number; normalCap: number;
  everydayPct: number;
}
export const PRESS_PACE: Record<Exclude<PressFreq, 'off'>, PressPace> = {
  occasional: { minorGap: 14, minorCap: 5, majorGap: 5, majorCap: 7, normalGap: 18, normalCap: 4, everydayPct: 50 },
  frequent: { minorGap: 7, minorCap: 10, majorGap: 3, majorCap: 12, normalGap: 7, normalCap: 12, everydayPct: 85 },
};

/** Liest einen gespeicherten Wert, auch die alten Einstellungen „normal“/„gross“/„aus“. */
export function pressFreqOf(v: string | undefined | null): PressFreq {
  if (v === 'off' || v === 'aus') return 'off';
  if (v === 'frequent') return 'frequent';
  return 'occasional';
}

/** Stufe des Menschen in diesem Spielstand. */
export const pressFreq = (g: Game): PressFreq => pressFreqOf(humanDataPeek(g)?.pressFreq);

/** Stufe setzen (Einstellungen im Spiel, neues Spiel). */
export function setPressFreq(g: Game, f: PressFreq): void { humanData(g).pressFreq = f; }

/** Taktung zur Stufe (aus = Werte von „Gelegentlich“, `allowed` sperrt vorher). */
export const pressPace = (f: PressFreq): PressPace => PRESS_PACE[f === 'off' ? 'occasional' : f];
