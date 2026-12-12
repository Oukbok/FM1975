// =============================================================================
// Anzeigedaten der Spielertabelle im Transfermarkt (Wunsch Pascal, Vorbild EA FM):
// je Spieler Schätzung (game/playerPool.ts: Bekanntheit → Spannen), Sterne für
// Fähigkeit und Potenzial (sicherer Teil + geschätzter Teil), Spannen für
// Transferwert und Gehalt, Empfehlung gegen den eigenen Kader, Info-Etiketten.
// Nur gelesen – nichts wird am Spielstand geändert.
// =============================================================================
import type { Player } from '../types';
import { potentialToStars } from '../types';
import { positionGroup } from '../engine/positions';
import type { Game } from './state';
import { knowCtx, poolRows, type Estimate, type PoolRow } from './playerPool';
import { isOwn, knowledgeOfRow, rowForPlayer, starSpan, viewOfRow } from './knowledge';
import { moneyOfRow } from './knownMoney';
import { scoutReport } from './scoutingGame';

export interface StarRange { lo: number; hi: number }
export interface Recommendation { grade: string; text: string; tone: 1 | 2 | 3 | 4 | 5 | 0 }
export interface MarketInfo {
  k: number;
  est: Estimate;
  ability: StarRange;
  potential: StarRange;
  value: [number, number];
  wage: [number, number];
  /** Aktuelles Gehalt (Wochengehalt 1975-Basis): Vertrag bzw. bei Weltspielern das Marktgehalt. */
  cur: number;
  rec: Recommendation;
  tags: string[];
  scouted: boolean;
}

const q4 = (x: number) => Math.round(x * 4) / 4;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const starsOf = (ov: number) => clamp(q4(potentialToStars(ov)), 0.5, 5);
const months = (from: string, to: string) => {
  const a = new Date(from + 'T00:00:00Z'), b = new Date(to + 'T00:00:00Z');
  return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
};

/** Startelf-Plätze je Mannschaftsteil (Richtwert für die Empfehlung). */
const STARTERS: Record<string, number> = { GK: 1, DEF: 4, MID: 4, ATT: 2 };

/** Empfehlung: geschätzte Stärke gegen den eigenen Kader im selben Mannschaftsteil. */
type OwnDepth = Map<string, { best: number; last: number }>;
/** Eigener Kader je Mannschaftsteil: bester Spieler und letzter Startelf-Platz. */
function ownDepth(g: Game): OwnDepth {
  const by = new Map<string, number[]>();
  for (const id of g.clubs[g.managedClubId]?.playerIds ?? []) {
    const x = g.players[id];
    if (!x) continue;
    const k = positionGroup(x.naturalPosition);
    (by.get(k) ?? by.set(k, []).get(k)!).push(x.overall);
  }
  const out: OwnDepth = new Map();
  for (const k of Object.keys(STARTERS)) {
    const xs = (by.get(k) ?? []).sort((a, b) => b - a);
    out.set(k, { best: xs[0] ?? 0, last: xs[(STARTERS[k] ?? 2) - 1] ?? 0 });
  }
  return out;
}

// Gleiche Empfehlungen, Sternspannen und Etiketten teilen sich ein Objekt (Leistung 12/2026: der Spielerpool
// hält Marktdaten für ≈ 150 000 Spieler – vorher je Zeile eigene, inhaltsgleiche Kleinobjekte). Nur lesen.
const REC = {
  scout: { grade: '–', text: 'Scouting erforderlich', tone: 0 },
  key: { grade: '1+', text: 'Schlüsselspieler', tone: 5 },
  now: { grade: '1', text: 'Sofort Leistungsträger', tone: 5 },
  reg: { grade: '2+', text: 'Stammspieler', tone: 4 },
  xi: { grade: '2', text: 'Kandidat für die Startelf', tone: 4 },
  talent: { grade: '2-', text: 'Großes Talent', tone: 4 },
  depth: { grade: '3', text: 'Ergänzung für die Breite', tone: 3 },
  later: { grade: '3-', text: 'Talent für später', tone: 3 },
  none: { grade: '4', text: 'Keine Verstärkung', tone: 1 },
} satisfies Record<string, Recommendation>;
const STAR_RANGES = new Map<number, StarRange>();
const starRange = (lo: number, hi: number): StarRange => {
  const key = lo * 1000 + hi;
  let r = STAR_RANGES.get(key);
  if (!r) { r = { lo, hi }; STAR_RANGES.set(key, r); }
  return r;
};
const NO_TAGS: string[] = [];
const YOUTH_TAGS: string[] = ['Jugend'];

function recommend(depth: OwnDepth, p: { pos: Player['naturalPosition']; age: number }, est: Estimate | null, k: number): Recommendation {
  if (!est || k < 0.22) return REC.scout;
  const d = depth.get(positionGroup(p.pos)) ?? { best: 0, last: 0 };
  const best = d.best, lastStarter = d.last;
  const ov = est.ov;
  const young = p.age <= 21 && est.st >= 3.75;
  if (ov >= best + 3) return REC.key;
  if (ov >= best) return REC.now;
  if (ov >= lastStarter + 3) return REC.reg;
  if (ov >= lastStarter) return REC.xi;
  if (young) return REC.talent;
  if (ov >= lastStarter - 5) return REC.depth;
  if (p.age <= 23 && est.st >= 3.25) return REC.later;
  return REC.none;
}

/** Marktdaten je Zeile des Spielerpools (volle Spieler und Weltspieler). */
export function marketInfoRows(g: Game, rows: PoolRow[]): Map<string, MarketInfo> {
  const ctx = knowCtx(g);
  ctx.clubs = poolRows(g).clubs;
  const depth = ownDepth(g);
  const today = g.calendar.currentDate;
  const out = new Map<string, MarketInfo>();
  for (const r of rows) {
    const p = r.player;
    // Ein Wissenssystem (game/knowledge.ts): dieselbe Kenntnis und Spanne wie Profil, Infokarte, Kader.
    const k = p && isOwn(g, p) ? 1 : knowledgeOfRow(ctx, r);
    const est = viewOfRow(r, k);
    const ability = starRange(starsOf(est.ovLo), starsOf(est.ovHi));
    const [potLo, potHi] = starSpan(est);
    const potential = starRange(potLo, potHi);
    // Marktwert/Gehalt (Wunsch Pascal): Spanne um den wahren Wert, eigene Liga und Topspieler sehr
    // genau – dieselbe Rechnung wie Profil/Infokarte/Vereinsprofil (game/knownMoney.ts).
    const money = moneyOfRow(g, r, k, ctx);
    const value: [number, number] = [money.value.lo, money.value.hi];
    const wage: [number, number] = [money.wage.lo, money.wage.hi];
    let tags: string[] = NO_TAGS;
    if (p) {
      tags = [];
      const m = months(today, p.contract.expiryDate);
      if (m <= 6) tags.push('Ablösefrei bald');
      else if (m <= 12) tags.push('Vertrag endet');
      if (p.transferListed) tags.push('Transferliste');
      // Auf dem Markt ohne Transferliste: unzufrieden (< 60) und daher abwerbbar (engine/transfers.ts getAvailablePlayers)
      else if (p.contract.satisfaction < 60 && p.clubId !== g.managedClubId) tags.push('Wechselwillig');
      if ((p.intl?.caps ?? 0) >= 5) tags.push('Nationalspieler');
      if (p.loan) tags.push('Leihe');
    }
    if (r.youth) { if (tags === NO_TAGS) tags = YOUTH_TAGS; else tags.push('Jugend'); }
    else if (tags.length === 0) tags = NO_TAGS;
    out.set(r.id, { k, est, ability, potential, value, wage, cur: money.wage.mid, rec: recommend(depth, { pos: r.pos, age: r.age }, est, k), tags, scouted: k >= 0.7 || scoutReport(g, r.id) != null });
  }
  return out;
}

/** Zeilen des Spielerpools zu vollen Spielern (Transfermarkt, Beobachtung); außerhalb des Pools wie game/knowledge.ts. */
export function rowsFor(g: Game, list: Player[]): PoolRow[] {
  return list.map((p) => rowForPlayer(g, p));
}

/** Kurzform der Etiketten für die Info-Spalte. */
export const TAG_SHORT: Record<string, string> = { 'Ablösefrei bald': 'Frei', 'Vertrag endet': 'Vtr', Transferliste: 'Liste', Wechselwillig: 'Will weg', Nationalspieler: 'Nat', Leihe: 'Leihe', Jugend: 'Jgd' };
