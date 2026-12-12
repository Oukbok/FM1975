// =============================================================================
// Länderprofil für Länder der Hintergrund-Kontinente (components/country/ContinentBoxes.tsx):
// Meister je Jahr (Platzierung der Saison), Vereine mit Stärke und Titeln,
// Kontinentalpokal. Nur gelesen – Daten aus game/continents.ts.
// =============================================================================
import type { Game } from './state';
import { seasonStartYear } from '../data/timeline';
import { CONTINENTS, CT_BY_KEY, SECOND_CUPS, ctClubActive, ctConfOf, cupEraOf, secondCupEraOf, type ContinentKey } from '../data/world/continents';
import { continentalWinners, ctStrengthAt, nationalRanking, nationalYears, secondCupWinners } from './continents';
import { icStateOf } from './intercontinental';

export interface CtProfileClub { id: string; /** Spielt in dieser Saison (sonst aufgelöst, nur wegen Titeln gelistet). */ active: boolean; strength: number; titles: number; cups: number; world: number; /** Titel in weiteren Kontinentalpokalen. */ cups2: number }
export interface CtProfile {
  conf: ContinentKey; confName: string; cupName: string | null;
  /** Jahr → Platzierung (bis zu vier IDs), neueste zuerst. */
  seasons: { year: number; ids: string[] }[];
  clubs: CtProfileClub[];
  /** Kontinentalpokal-Sieger aus diesem Land (gespielt + vor dem Start). */
  cupWins: { year: number; id: string; pre?: boolean }[];
  /** Siege in weiteren Kontinentalpokalen (Pokalsieger-/Zweitwettbewerbe) seit dem Start. */
  cup2Wins: { year: number; id: string; name: string }[];
  /** Weitere Kontinentalpokale der laufenden Saison (Namen). */
  cup2Names: string[];
}

export function continentProfile(g: Game, key: string): CtProfile | null {
  const c = CT_BY_KEY[key];
  if (!c) return null;
  const y = seasonStartYear(g.season);
  const conf = ctConfOf(c, y);
  const seasons = nationalYears(g).map((yr) => ({ year: yr, ids: nationalRanking(g, c.cc, yr) })).filter((s) => s.ids.length);
  const cupWins: CtProfile['cupWins'] = [];
  for (const k of Object.keys(CONTINENTS) as ContinentKey[]) {
    for (const w of continentalWinners(g, k)) if (w.w.startsWith(`w_ct_${c.cc}_`)) cupWins.push({ year: w.year, id: w.w, pre: w.pre });
  }
  cupWins.sort((a, b) => b.year - a.year);
  const cup2Wins: CtProfile['cup2Wins'] = [];
  for (const sc of SECOND_CUPS) {
    for (const w of secondCupWinners(g, sc.id)) if (w.w.startsWith(`w_ct_${c.cc}_`)) cup2Wins.push({ year: w.year, id: w.w, name: secondCupEraOf(sc.id, w.year)?.name ?? sc.label });
  }
  cup2Wins.sort((a, b) => b.year - a.year);
  const cup2Names = SECOND_CUPS.filter((sc) => sc.k === conf).map((sc) => secondCupEraOf(sc.id, y)?.name).filter((x): x is string => !!x);
  const worldTitles = new Map<string, number>();
  for (const a of icStateOf(g)?.archive ?? []) if (a.winner) worldTitles.set(a.winner, (worldTitles.get(a.winner) ?? 0) + 1);
  // Aktive Vereine und aufgelöste mit Titeln (z. B. USA nach dem Ende der Profiliga 1984).
  const clubs = c.clubs.map((cl) => ({ id: `w_ct_${c.cc}_${cl.key}`, active: ctClubActive(cl, y) }))
    .map(({ id, active }) => ({
      id, active, strength: ctStrengthAt(id, y),
      titles: seasons.filter((s) => s.ids[0] === id).length,
      cups: cupWins.filter((w) => w.id === id).length,
      world: worldTitles.get(id) ?? 0,
      cups2: cup2Wins.filter((w) => w.id === id).length,
    }))
    .filter((x) => x.active || x.titles || x.cups || x.world || x.cups2)
    .sort((a, b) => Number(b.active) - Number(a.active) || b.strength - a.strength || b.titles - a.titles);
  return { conf, confName: CONTINENTS[conf].name, cupName: cupEraOf(conf, y)?.name ?? null, seasons, clubs, cupWins, cup2Wins, cup2Names };
}
