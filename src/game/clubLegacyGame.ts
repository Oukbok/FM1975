// =============================================================================
// Strahlkraft (Vereinserbe) im Spielablauf: Faktor je Verein aus der Vereinshistorie
// (`game.clubRecords`, Endplätze + Titel) – Rechnung und Regeln engine/clubLegacy.ts.
// Kein eigenes Spielstandfeld: neu gerechnet beim Spielstart, beim Laden und nach
// jedem Saisonwechsel (nach `recordSeasonEnd`). Gleiche Regel für alle Vereine.
// =============================================================================
import { LEGACY_DECAY, LEGACY_TITLE_PTS, PRE_START_WEIGHT, legacyFactorOf, legacySeasonPoints, setLegacyTable } from '../engine/clubLegacy';
import { reachIndex, setReachMedian } from '../engine/sponsorship';
import { isLeagueClub } from '../engine/clubEconomy';
import { recordBook } from './clubRecords';
import { Game } from './state';

const startOfSeason = (s: string) => Number(s.slice(0, 4));

/** Erbe-Punkte aller Vereine mit Historie, Stand Beginn der Saison `nowYear`. */
export function legacyPointsAll(g: Game, nowYear: number): Record<string, number> {
  const book = recordBook(g);
  const out: Record<string, number> = {};
  if (!book) return out;
  const start = g.startYear ?? 1975;
  const w = (y: number) => (y < start ? PRE_START_WEIGHT : 1) * Math.pow(LEGACY_DECAY, Math.max(0, nowYear - 1 - y));
  for (const [id, list] of Object.entries(book.seasons)) {
    let L = 0;
    for (const [season, tier, place, size] of list) {
      const y = startOfSeason(season);
      if (y >= nowYear) continue;
      L += legacySeasonPoints(tier, place, size) * w(y);
    }
    if (L > 0) out[id] = L;
  }
  for (const [id, list] of Object.entries(book.titles)) {
    for (const [kind, season] of list) {
      const p = LEGACY_TITLE_PTS[kind];
      const y = startOfSeason(season);
      if (!p || y >= nowYear) continue;
      out[id] = (out[id] ?? 0) + p * w(y);
    }
  }
  return out;
}

/** Faktoren neu setzen (newGame, Laden, Saisonwechsel). */
export function bindLegacy(g: Game, nowYear?: number): void {
  const now = nowYear ?? startOfSeason(g.season);
  const pts = legacyPointsAll(g, now);
  // Bezug: Median der Vereine derselben Ebene in der letzten Saison (1. Liga gegen 1. Liga,
  // ein abgestiegener Großklub gegen die 2. Liga) – der Median jeder Ebene bleibt bei 1.
  const book = recordBook(g);
  const byTier: Record<number, number[]> = {};
  const tierOf: Record<string, number> = {};
  for (const [id, list] of Object.entries(book?.seasons ?? {})) {
    const last = list[list.length - 1];
    if (!last || startOfSeason(last[0]) !== now - 1) continue;
    tierOf[id] = last[1];
    (byTier[last[1]] ??= []).push(pts[id] ?? 0);
  }
  const med = (xs: number[]) => { const t = [...xs].sort((a, b) => a - b); return t.length ? (t[(t.length - 1) >> 1] + t[t.length >> 1]) / 2 : 0; };
  const refs: Record<number, number> = {};
  for (const [t, xs] of Object.entries(byTier)) refs[Number(t)] = med(xs);
  const fx: Record<string, number> = {};
  for (const [id, t] of Object.entries(tierOf)) {
    const f = legacyFactorOf(pts[id] ?? 0, refs[t] ?? 0);
    if (Math.abs(f - 1) > 1e-6) fx[id] = Math.round(f * 1000) / 1000;
  }
  setLegacyTable(fx, pts);
}

/**
 * Reichweiten-Bezug des Sponsorings (engine/sponsorship.ts `sponsorPull`): Median der KI-Vereine
 * der Spielerliga, nur wenn sie die 1. Liga ist (sonst bleibt der feste Bezug Ruf 74). Marken der
 * KI ändern sich nur beim Saisonwechsel – gesetzt bei Spielbeginn, beim Laden und zum Saisonstart.
 */
export function bindReachRef(g: Game): void {
  if ((g.leagues?.playerDivision?.tier ?? 1) !== 1) { setReachMedian({}); return; }
  const year = startOfSeason(g.season);
  const ai = Object.values(g.clubs).filter((c) => isLeagueClub(c) && c.id !== g.managedClubId);
  if (ai.length < 6) { setReachMedian({}); return; }
  const med = (xs: number[]) => { const t = [...xs].sort((a, b) => a - b); return (t[(t.length - 1) >> 1] + t[t.length >> 1]) / 2; };
  setReachMedian({
    regional: med(ai.map((c) => reachIndex(c, year, 'regional'))),
    national: med(ai.map((c) => reachIndex(c, year, 'national'))),
    global: med(ai.map((c) => reachIndex(c, year, 'global'))),
  });
}
