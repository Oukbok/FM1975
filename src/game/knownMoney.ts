// =============================================================================
// MARKTWERT, GEHALT UND MANNSCHAFTS-Ø FREMDER VEREINE ALS SCHÄTZUNG (Wunsch Pascal)
// -----------------------------------------------------------------------------
// „Marktwert und Gehalt fremder Spieler: überall Spannen, außer sie sind genau bekannt. Bei
// Spielern aus der eigenen Liga und internationalen Topspielern sollen die Werte sehr genau sein.“
//   Geld-Kenntnis m = 1 − (1 − k) × Liga × Präsenz: k = Kenntnis aus game/knowledge.ts, Liga = 0,3
//   für Vereine der eigenen Liga (Zahlen stehen in Zeitung/Kicker), sonst 1; Präsenz = 1 − kᵢ aus
//   der internationalen Präsenz (game/fameIndex.ts – Topspieler sind in den Medien).
//   Breite W = 1,0 × (0,93 − m)/0,9 (ab m 0,93 genau); Spanne um den wahren Wert mit fester Lage f
//   je Spieler: lo = v / (1 + f·W), hi = v × (1 + (1 − f)·W) – wahrer Wert immer drin, monoton.
// „Ø Stärke: ohne Spanne, aber mit Hinweis, dass es geschätzt ist, wenn der Großteil der Spieler
// der stärksten 11 unbekannt ist. Zeige den Durchschnitt der stärksten 11.“ → `bestEleven`.
// Nur Anzeige: Engine/KI lesen weiter die wahren Werte.
// =============================================================================
import type { Player } from '../types';
import type { Game } from './state';
import { h01, knowCtx, poolRowOf, type KnowCtx, type PoolRow } from './playerPool';
import { isOwn, knowledgeOf, KNOW, rowForPlayer, shownPlayer, spansOf } from './knowledge';
import { fameIndex, intlKnowledge, presenceOf } from './fameIndex';
import { worldPlayerWage, worldWageOf } from './worldPool';

/** Geschätzter Geldbetrag: wahrer Wert liegt immer in [lo, hi]; `mid` = Mitte (Sortierung, Summen). */
export interface MoneySpan { lo: number; hi: number; mid: number; exact: boolean }

/** Ab dieser Geld-Kenntnis genau. */
export const MONEY_EXACT = 0.93;
const LEAGUE_FACTOR = 0.3;
const WIDTH = 1.0;
/** Schmalere Spannen als genau zeigen. */
const MIN_WIDTH = 0.04;

const exactMoney = (v: number): MoneySpan => ({ lo: v, hi: v, mid: v, exact: true });

/** Geld-Kenntnis 0..1 (1 = eigener Spieler). */
export function moneyKnowledge(g: Game, r: PoolRow, k: number, ctx?: KnowCtx): number {
  if (k >= 0.999) return 1;
  const c = ctx ?? knowCtx(g);
  const league = c.leagueIds.has(r.clubId) ? LEAGUE_FACTOR : 1;
  const ki = intlKnowledge(presenceOf(c.fame ??= fameIndex(g), r.id, r.clubId, r.ov), c.year);
  return 1 - (1 - k) * league * (1 - ki);
}

/** Spanne um den wahren Betrag `v` bei Geld-Kenntnis m (fest je Spieler + `key`). */
export function moneyAround(id: string, key: string, v: number, m: number): MoneySpan {
  const w = WIDTH * Math.max(0, Math.min(1, (MONEY_EXACT - m) / 0.9));
  // unter ±2 % = praktisch genau (eigene Liga): ein Betrag statt „281–282 Tsd.“
  if (w < MIN_WIDTH || v <= 0) return exactMoney(v);
  const f = h01(`${id}|${key}`);
  const lo = v / (1 + f * w), hi = v * (1 + (1 - f) * w);
  return { lo, hi, mid: Math.sqrt(lo * hi), exact: false };
}

/** Wahrer Wert und Gehalt einer Zeile (Weltspieler: Gehalt nach Verein/Stärke/Jahr, game/worldPool.ts). */
export function trueMoney(g: Game, r: PoolRow, ctx?: KnowCtx): { value: number; wage: number } {
  const p = r.player;
  if (p?.contract?.weeklyWage != null) return { value: r.value, wage: p.contract.weeklyWage };
  // Listen (Spielerpool): Verein aus der Vereinsliste von poolRows – gleiche Daten, ohne je Zeile neu nachzuschlagen.
  const c = ctx?.clubs?.get(r.clubId);
  const year = Number(g.calendar.currentDate.slice(0, 4));
  return { value: r.value, wage: c ? worldWageOf(c, r.ov, year) : worldPlayerWage(g, r.clubId, r.ov, year) };
}

const rowOf = (g: Game, p: Player | string): PoolRow | undefined =>
  typeof p === 'string' ? (poolRowOf(g, p) ?? (g.players[p] ? rowForPlayer(g, g.players[p]) : undefined)) : rowForPlayer(g, p);

/** Marktwert und Gehalt einer Zeile bei Kenntnis k (Transfermarkt, Spielerinfo-Box). */
export function moneyOfRow(g: Game, r: PoolRow, k: number, ctx?: KnowCtx): { value: MoneySpan; wage: MoneySpan; m: number } {
  const t = trueMoney(g, r, ctx);
  const m = moneyKnowledge(g, r, k, ctx);
  return { value: moneyAround(r.id, 'mv', t.value, m), wage: moneyAround(r.id, 'wg', t.wage, m), m };
}

/** Marktwert eines Spielers – fremde als Spanne, eigene genau (Vertragswert). */
export function valueSpan(g: Game | null | undefined, p: Player, c?: KnowCtx): MoneySpan {
  if (!g || isOwn(g, p) || !p.clubId) return exactMoney(p.contract?.transferValue ?? 0);
  const r = rowOf(g, p);
  if (!r) return exactMoney(p.contract?.transferValue ?? 0);
  const ctx = c ?? knowCtx(g);
  return moneyOfRow(g, r, knowledgeOf(g, p, ctx), ctx).value;
}

/** Gehalt (Wochengehalt 1975-Basis) eines Spielers – fremde als Spanne, eigene genau. */
export function wageSpan(g: Game | null | undefined, p: Player, c?: KnowCtx): MoneySpan {
  const own = exactMoney(p.contract?.weeklyWage ?? 0);
  if (!g || isOwn(g, p) || !p.clubId) return own;
  const r = rowOf(g, p);
  if (!r) return own;
  const ctx = c ?? knowCtx(g);
  const m = moneyKnowledge(g, r, knowledgeOf(g, p, ctx), ctx);
  return moneyAround(r.id, 'wg', p.contract?.weeklyWage ?? trueMoney(g, r).wage, m);
}

/** Kaderwert und Gehaltssumme eines (fremden) Kaders als Spanne. */
export function squadMoney(g: Game, squad: Player[]): { value: MoneySpan; wages: MoneySpan } {
  const ctx = knowCtx(g);
  return { value: sumMoney(squad.map((p) => valueSpan(g, p, ctx))), wages: sumMoney(squad.map((p) => wageSpan(g, p, ctx))) };
}

/** Summe mehrerer Spannen (Kaderwert): Untergrenzen + Obergrenzen. */
export function sumMoney(xs: MoneySpan[]): MoneySpan {
  let lo = 0, hi = 0, mid = 0, exact = true;
  for (const s of xs) { lo += s.lo; hi += s.hi; mid += s.mid; exact &&= s.exact; }
  return { lo, hi, mid, exact };
}

// -----------------------------------------------------------------------------
// Ø Stärke der stärksten Elf
// -----------------------------------------------------------------------------
export interface ElevenEstimate {
  /** Ø Stärke der stärksten 11 (nach Schätzung, gerundet). */
  avg: number;
  /** Spieler in der Elf (≤ 11). */
  n: number;
  /** davon kaum bekannt (Kenntnis unter `KNOW.rough`). */
  vague: number;
  /** Mehrheit der Elf kaum bekannt → Zahl als „geschätzt“ kennzeichnen. */
  estimated: boolean;
  /** Tooltip-Text. */
  note: string;
}

/** Ø der stärksten Elf eines Kaders (fremde nach der Schätzung = Mitte der Spannen). */
export function bestEleven(g: Game | null | undefined, squad: Player[]): ElevenEstimate {
  const list = squad.filter((p) => p && (!p.isYouth || p.youthCall)).map((p) => (g ? shownPlayer(g, p) : p));
  const top = [...list].sort((a, b) => b.overall - a.overall).slice(0, 11);
  const n = top.length;
  const avg = n ? Math.round(top.reduce((s, p) => s + p.overall, 0) / n) : 0;
  const vague = g ? top.filter((p) => { const kp = spansOf(p); return !!kp && kp.k < KNOW.rough; }).length : 0;
  const estimated = n > 0 && vague * 2 > n;
  const note = n === 0 ? 'Keine Kaderdaten'
    : estimated ? `Geschätzt: ${vague} von ${n} Spielern der stärksten Elf kaum bekannt`
    : `Durchschnitt der stärksten ${n === 11 ? 'Elf' : `${n} Spieler`}${vague ? ` (${vague} kaum bekannt)` : ''}`;
  return { avg, n, vague, estimated, note };
}
