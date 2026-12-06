// =============================================================================
// NATIONAL CUPS – types (data of the national cup of every country, by era).
// Data files in English (modding, rule Pascal 12/2026); displayed names are invented
// but local in style (real cup names/brands are banned like real club names, test:realnames).
// =============================================================================

/**
 * One period of a national cup. Fields not given are inherited from the previous era of the
 * same country (`null` switches a feature off again).
 * Rounds are counted from the final: 0 = final, 1 = semi-finals, 2 = quarter-finals,
 * 3 = last 16, 4 = last 32, 5 = last 64.
 */
export interface CupEra {
  /** First season (start year, 1992 = 1992/93). */
  from: number;
  /** false = no national cup in this period. */
  held?: boolean;
  /** Local name of the cup (invented, no real names). */
  name?: string;
  /** Real size of the field incl. preliminary rounds (approximate). In the game at most `CUP_FIELD_CAP` clubs play. */
  teams?: number;
  /** How many professional/top tiers take part (1 = top flight only). */
  tiers?: number;
  /** Clubs below these tiers (amateurs, regional winners) take part. */
  amateurs?: boolean;
  /** Seeded clubs entering late: [number of best top-flight clubs, round (from the final) in which they enter]. */
  seeds?: [number, number] | null;
  /** Two-legged rounds (from the final): [first, last], e.g. [9, 1] = every round except the final. */
  two?: [number, number] | null;
  /** Replay after a draw in all rounds with index (from the final) >= this value; 0 = final too. null = no replays. */
  replay?: number | null;
  /** Replays until a winner is found (old English rule); in the game at most two replays, then penalties. */
  repeat?: boolean;
  /** City of the fixed final venue; absent = changing neutral venue. */
  venue?: string | null;
  /** Lower-tier club has home advantage (draw rule). */
  lowerHome?: boolean;
  /** Historical group stage (the game plays it as knockout rounds). */
  groups?: boolean;
  /** Short German note for the display (special rules of the era). */
  note?: string;
}

/** Resolved era (all inherited fields filled). */
export interface CupFormat {
  key: string;
  from: number;
  to: number;
  held: boolean;
  name: string;
  teams: number;
  tiers: number;
  amateurs: boolean;
  seeds: [number, number] | null;
  two: [number, number] | null;
  replay: number | null;
  repeat: boolean;
  venue: string | null;
  lowerHome: boolean;
  groups: boolean;
  note?: string;
  /** Data for this country exists (false = default rule of its region). */
  researched: boolean;
}

/** League cup (second national cup of the professional clubs). */
export interface LeagueCupEra extends CupEra {
  /** Winner's European place in this era (game: none – kept as information). */
  euro?: boolean;
}
