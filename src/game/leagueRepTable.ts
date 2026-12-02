// =============================================================================
// ANSEHEN ALLER LIGEN (Wunsch Pascal 11/2026: Wettbewerbe › Ligensystem › Ligaansehen)
// -----------------------------------------------------------------------------
// Eine Zeile je höchster Liga (Europa, Übersee, Heimatland): Ansehen 0–100 aus `WorldCountry.rep`
// (engine/leagueRep.ts bzw. game/overseasLeagues.ts), ohne Option „Entwicklung der Ligen“ bzw. für das
// Heimatland die historische Zielkurve (data/leagueReputation.ts); Veränderung zur Vorsaison und über
// fünf Saisons aus `repHist`, sonst aus der Kurve; Kaufkraft als Stufe (game/worldInvestors.ts).
// Nur Anzeige – liest den Spielstand.
// =============================================================================
import type { Game } from './state';
import { homeCountryKey } from './state';
import { seasonStartYear } from '../data/timeline';
import { repTargetAt } from '../data/leagueReputation';
import { COUNTRY_BY_KEY } from '../data/world/countries';
import { leagueName } from '../data/leagueNames';
import { activeInvestors, leaguePower } from './worldInvestors';
import { overseasRep } from './overseasLeagues';
import { homeLeagueRep } from './leagueRepGame';

export interface LeagueRepRow {
  key: string;
  /** Ländername für die Anzeige. */
  land: string;
  league: string;
  rep: number;
  /** Veränderung zur Vorsaison (null = unbekannt). */
  d1: number | null;
  /** Veränderung über fünf Saisons. */
  d5: number | null;
  /** Kaufkraft-Stufe 1–5. */
  money: 1 | 2 | 3 | 4 | 5;
  overseas: boolean;
  home: boolean;
}

export const MONEY_LABEL = ['', 'sehr gering', 'gering', 'mittel', 'hoch', 'sehr hoch'] as const;
const moneyStep = (v: number): LeagueRepRow['money'] => (v >= 1.6 ? 5 : v >= 1.1 ? 4 : v >= 0.7 ? 3 : v >= 0.45 ? 2 : 1);
const r1 = (v: number) => Math.round(v * 10) / 10;

export function leagueRepRows(g: Game): LeagueRepRow[] {
  const year = seasonStartYear(g.season);
  const homeKey = homeCountryKey(g);
  const out: LeagueRepRow[] = [];
  const add = (key: string, rep: number, hist: number[] | undefined, overseas: boolean, home: boolean) => {
    const h = hist ?? [];
    const curve = (y: number) => (overseas ? overseasRep(g, key, y) : repTargetAt(key, y));
    const d1 = h.length >= 2 ? rep - h[h.length - 2] : curve(year) - curve(year - 1);
    const d5 = h.length >= 6 ? rep - h[h.length - 6] : curve(year) - curve(year - 5);
    const cc = COUNTRY_BY_KEY[key]?.cc ?? key;
    out.push({ key, land: COUNTRY_BY_KEY[key]?.name ?? key, league: leagueName(cc, 1, year), rep: r1(rep), d1: r1(d1), d5: r1(d5), money: moneyStep(leaguePower(g, key, year)), overseas, home });
  };
  for (const c of Object.values(g.world?.countries ?? {})) {
    if (!c.active || c.name === homeKey || !c.tiers[0]?.length) continue;
    add(c.name, c.rep ?? (c.ovs ? overseasRep(g, c.name, year) : repTargetAt(c.name, year)), c.rep != null ? c.repHist : undefined, !!c.ovs, false);
  }
  add(homeKey, homeLeagueRep(g, year), undefined, false, true);
  return out.sort((a, b) => b.rep - a.rep || a.land.localeCompare(b.land, 'de'));
}

/** Aktive Investoren (Box neben der Tabelle). */
export const investorRows = (g: Game) => activeInvestors(g, seasonStartYear(g.season));
