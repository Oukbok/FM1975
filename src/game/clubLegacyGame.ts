// =============================================================================
// Strahlkraft (Vereinserbe) im Spielablauf: Faktor je Verein aus der Vereinshistorie
// (`game.clubRecords`, Endplätze + Titel) – Rechnung und Regeln engine/clubLegacy.ts.
// Kein eigenes Spielstandfeld: neu gerechnet beim Spielstart, beim Laden und nach
// jedem Saisonwechsel (nach `recordSeasonEnd`). Gleiche Regel für alle Vereine.
// =============================================================================
import { LEGACY_DECAY, LEGACY_TITLE_PTS, PRE_START_WEIGHT, legacyFactorOf, legacySeasonPoints, setLegacyTable } from '../engine/clubLegacy';
import { reachIndex, setReachMedian } from '../engine/sponsorship';
import { isLeagueClub } from '../engine/clubEconomy';
import { brandRatio, setBrandRatioMedian } from '../engine/clubBrand';
import { recordBook } from './clubRecords';
import { Game } from './state';
import { isHumanClub } from './humanData';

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
 * Bezüge der Vermarktung zum Saisonstart (engine/sponsorship.ts `sponsorPull`, engine/clubBrand.ts
 * `commercialMultiplier`): Median der KI-Vereine der Spielerliga, nur wenn sie die 1. Liga ist (sonst
 * feste Bezüge). Gespeichert im optionalen `game.finRef`, damit ein geladener Stand mit denselben Werten
 * weiterläuft (Ruf/Marke der KI ändern sich auch während der Saison leicht). `recompute` = neu messen
 * (Spielbeginn, Saisonstart); beim Laden werden gespeicherte Werte übernommen, fehlende einmal gemessen.
 */
export function bindReachRef(g: Game, recompute = true): void {
  if (recompute || !g.finRef) g.finRef = measureRef(g);
  const r = g.finRef;
  setBrandRatioMedian(r?.ratio ?? 1);
  setReachMedian(r ? { regional: r.reg, national: r.nat, global: r.glob } : {});
}

function measureRef(g: Game): Game['finRef'] {
  if ((g.leagues?.playerDivision?.tier ?? 1) !== 1) return undefined;
  const year = startOfSeason(g.season);
  const ai = Object.values(g.clubs).filter((c) => isLeagueClub(c) && !isHumanClub(g, c.id));
  if (ai.length < 6) return undefined;
  const med = (xs: number[]) => { const t = [...xs].sort((a, b) => a - b); return (t[(t.length - 1) >> 1] + t[t.length >> 1]) / 2; };
  const r3 = (v: number) => Math.round(v * 1000) / 1000;
  return {
    ratio: r3(med(ai.map((c) => brandRatio(c, year)))),
    reg: r3(med(ai.map((c) => reachIndex(c, year, 'regional')))),
    nat: r3(med(ai.map((c) => reachIndex(c, year, 'national')))),
    glob: r3(med(ai.map((c) => reachIndex(c, year, 'global')))),
  };
}
