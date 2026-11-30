// =============================================================================
// Achsen mit geraden Schritten für Finanzgraphen (Wunsch Pascal: keine krummen Werte
// wie „585,33 Mio. €“, sondern 5 Mio., 10 Mio. … 250 Mio., 500 Mio. – nichts abgeschnitten).
// Gerechnet wird in der ANGEZEIGTEN Währung (nominale DM × `perDM`), sonst wären runde
// DM-Werte in Euro wieder krumm. Schritte 1 / 2 / 2,5 / 5 × 10^n.
// =============================================================================
import { currencyAt } from '../engine/economy';
import { _displayYear } from './format';

/** Runder Schritt (1/2/2,5/5 × 10^n), mindestens `raw`. */
export function niceStep(raw: number): number {
  if (!(raw > 0)) return 1;
  const mag = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw * (1 - 1e-9)) ?? 10 * mag;
}

export interface NiceAxis {
  /** Teilstriche in den Einheiten des Aufrufers (bei Geld: nominal), aufsteigend ab 0 bzw. Minimum. */
  ticks: number[];
  /** Oberes Ende der Achse (= letzter Teilstrich). */
  max: number;
  /** Unteres Ende der Achse (= erster Teilstrich, 0 bei rein positiven Werten). */
  min: number;
}

/** Achse von min (≤ 0) bis max mit etwa `want` Abschnitten; `factor` = Anzeige-Einheiten je Wert. */
export function niceAxis(maxV: number, want = 4, factor = 1, minV = 0): NiceAxis {
  const hi = Math.max(0, maxV) * factor, lo = Math.min(0, minV) * factor;
  const step = niceStep(Math.max(hi - lo, 1e-9) / Math.max(1, want));
  const top = Math.max(step, Math.ceil(hi / step - 1e-9) * step);
  const bottom = Math.floor(lo / step + 1e-9) * step;
  const ticks: number[] = [];
  for (let v = bottom; v <= top + step * 1e-6; v += step) ticks.push(Math.round(v / step) * step / factor);
  return { ticks, max: top / factor, min: bottom / factor };
}

/** Geldachse: rund in der Anzeige-Währung des laufenden Spieljahrs. */
export function moneyAxis(maxNominal: number, want = 4, minNominal = 0): NiceAxis {
  return niceAxis(maxNominal, want, currencyAt(_displayYear).perDM, minNominal);
}

const num = (v: number) => v.toLocaleString('de-DE', { maximumFractionDigits: 2 });

/** Achsenbeschriftung ohne überflüssige Nachkommastellen: „0“, „750 Tsd. €“, „7,5 Mio. €“, „1,25 Mrd. €“. */
export function fmtAxisMoney(nominal: number): string {
  const c = currencyAt(_displayYear);
  const v = nominal * c.perDM, a = Math.abs(v);
  if (a < 0.5) return '0';
  const sign = v < 0 ? '−' : '';
  if (a >= 1e12) return `${sign}${num(a / 1e12)} Bio. ${c.unit}`;
  if (a >= 1e9) return `${sign}${num(a / 1e9)} Mrd. ${c.unit}`;
  if (a >= 1e6) return `${sign}${num(a / 1e6)} Mio. ${c.unit}`;
  if (a >= 1e3) return `${sign}${num(a / 1e3)} Tsd. ${c.unit}`;
  return `${sign}${num(a)} ${c.unit}`;
}

/** Zahl über einer Balkenspitze (Wunsch Pascal): eine Nachkommastelle, Einheit darunter („875,3“ / „Mio“). */
export function barTopLabel(nominal: number): { num: string; unit: string } {
  const v = Math.abs(nominal * currencyAt(_displayYear).perDM);
  const one = (x: number) => x.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  if (v >= 1e12) return { num: one(v / 1e12), unit: 'Bio' };
  if (v >= 1e9) return { num: one(v / 1e9), unit: 'Mrd' };
  if (v >= 1e5) return { num: one(v / 1e6), unit: 'Mio' };
  return { num: Math.round(v / 1e3).toLocaleString('de-DE'), unit: 'Tsd' };
}

/** Breite (px) für die längste Beschriftung bei Schriftgröße `fs` – damit links nichts abgeschnitten wird. */
export function axisLabelWidth(labels: string[], fs: number): number {
  return Math.ceil(Math.max(0, ...labels.map((l) => l.length)) * fs * 0.6) + 12;
}
