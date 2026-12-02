// =============================================================================
// Fünfjahreswertung beim Spielstart: echte Länderkoeffizienten der fünf Vorsaisons
// (data/coefHistory.ts, Quelle kassiesa.net). Ohne sie stand die Wertung beim Start leer und
// die Länder wurden fünf Jahre lang nach ihrem Ligaruf gereiht (Wunsch Pascal 12/2026).
// =============================================================================
import { COEF_LAST_REAL, methodOf, realCoef } from '../data/coefHistory';
import type { WorldState } from './worldTypes';

/** Länder, die erst nach 1990 eine eigene Wertung haben: führende Nullen = noch keine Wertung („–“). */
const LATE = new Set(['Israel', 'Ukraine', 'Kroatien', 'Slowakei', 'Tschechien', 'Serbien']);

/** Werte der fünf Saisons vor `startYear` (älteste zuerst); [] = keine Daten. */
export function realCoefWindow(key: string, startYear: number): number[] {
  const m = methodOf(Math.min(startYear, COEF_LAST_REAL + 1));
  const out: (number | null)[] = [];
  for (let s = startYear - 5; s < startYear; s++) {
    if (s <= COEF_LAST_REAL) { out.push(realCoef(key, s, m)); continue; }
    // Saison noch nicht abgeschlossen (Start 2027): Schätzung = Ø der letzten fünf echten Saisons.
    const prev: number[] = [];
    for (let p = COEF_LAST_REAL - 4; p <= COEF_LAST_REAL; p++) { const v = realCoef(key, p, methodOf(COEF_LAST_REAL + 1)); if (v != null) prev.push(v); }
    out.push(prev.length ? Math.floor((prev.reduce((a, b) => a + b, 0) / prev.length) * 1000) / 1000 : null);
  }
  // Nur zusammenhängende Werte am Ende behalten (fehlend bzw. vor der eigenen Wertung = „–“).
  let i = out.length;
  while (i > 0 && out[i - 1] != null) i--;
  let vals = out.slice(i) as number[];
  if (LATE.has(key)) { let k = 0; while (k < vals.length && vals[k] === 0) k++; vals = vals.slice(k); }
  return vals;
}

/** Setzt die Fünfjahreswertung aller Länder (und des Heimatlandes `homeKey`) auf die echten Werte. */
export function seedCoefficients(w: WorldState, startYear: number, homeKey: string): void {
  for (const c of Object.values(w.countries)) {
    if (!c.active) continue;
    const v = realCoefWindow(c.name, startYear);
    if (v.length) c.coef = v;
  }
  const home = realCoefWindow(homeKey, startYear);
  if (home.length) w.germanCoef = home;
}
