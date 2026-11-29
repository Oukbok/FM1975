// =============================================================================
// INTERNATIONALE PRÄSENZ (Wunsch Pascal: „Top-Clubs kennt man wie Vereine, die in der
// Champions League spielen und oft in den Medien sind; international bekannte Spieler
// haben einen sehr hohen Bekanntheitsgrad“)
// -----------------------------------------------------------------------------
// Je Spieler ein Wert 0..1, wie sichtbar er weltweit ist – Eingang in die Kenntnis
// (game/playerPool.ts `knowledge`). Bausteine (je Spieltag einmal gerechnet):
//   Verein   Größe (Hintergrund-Welt `world.meta.size` bzw. Ruf), Stärke, Europapokal
//            (laufende Saison + vier archivierte: Teilnahme, erreichte Runden, Titel;
//            Landesmeister-Wettbewerb zählt am meisten).
//   Spieler  Stärke im Weltvergleich (Rang unter allen Erwachsenen: Top 20 = 1),
//            Nationalspieler (Länderspiele bzw. Platz im Kader der besten 23 seiner
//            Nation, gewichtet mit der Stärke der Nation), Auszeichnungen der letzten
//            Jahre (Kristallstern, Goldener Schuh, Elf der Saison).
//   Epoche   `intlEra`: 70er wenig Bilder (Zeitung, Europapokal im Radio), ab 1990
//            Fernsehen, ab 2005 Internet – ein Weltstar ist ab etwa 1985 praktisch genau
//            bekannt, ein Spieler eines kleinen Auslandsvereins bleibt wenig bekannt.
// Nur Anzeige: liest den Spielstand, schreibt nichts; Engine/KI nutzen es nicht.
// =============================================================================
import type { Game } from './state';
import type { CupState } from '../types';
import { ensureWorldPool, worldClubs, WP_FIELD as W } from './worldPool';
import { leagueArchive, type ArchCup } from './leagueArchive';
import { goldenBallState } from './goldenBallGame';
import { extraAwardsState } from './extraAwardsGame';
import { worldTeamsOf } from './worldAwardsGame';
import { NATION_BY_CODE, baseStrength } from '../data/nationalTeams';
import { seasonLabel } from '../engine/calendar';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const lerp = (y: number, pts: [number, number][]) => {
  if (y <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) { const [x0, a] = pts[i - 1], [x1, b] = pts[i]; return a + ((b - a) * (y - x0)) / (x1 - x0); }
  return pts[pts.length - 1][1];
};

/**
 * Medien je Epoche für international sichtbare Spieler: `cap` = höchste Kenntnis allein aus
 * der Präsenz (1975 0,85 → ab 1985 0,97 = genau), `base` = wie viel auch halb bekannte Spieler
 * davon haben (1975 0,45 → Fernsehen 1990 0,7 → Internet 2005 0,85 → 2015 1).
 */
export function intlEra(year: number): { cap: number; base: number } {
  return { cap: lerp(year, [[1975, 0.85], [1985, 0.97]]), base: lerp(year, [[1975, 0.45], [1990, 0.7], [2005, 0.85], [2015, 1]]) };
}

/** Kenntnis allein aus der internationalen Präsenz P (0..1) im Jahr. */
export function intlKnowledge(presence: number, year: number): number {
  const e = intlEra(year);
  return e.cap * presence * (e.base + (1 - e.base) * presence);
}

export interface FameIndex {
  /** Bekanntheit des Vereins 0..1 (Größe, Stärke, Europapokal). */
  club: Map<string, number>;
  /** Europapokal-Präsenz 0..1 je Verein. */
  euro: Map<string, number>;
  /** Nationalspieler 0..1 (Weltspieler und Spieler ohne Länderspiel-Statistik: Kaderplatz). */
  nat: Map<string, number>;
  /** Auszeichnungen 0..1. */
  award: Map<string, number>;
  /** Stärke-Schwellen im Weltvergleich: Platz 20, 400, 2000 der Erwachsenen. */
  ov20: number; ov400: number; ov2000: number;
  year: number;
}

const COMP_W: Record<string, number> = { ec: 1, cwc: 0.75, uefa: 0.65 };
const RECENCY = [1, 0.75, 0.55, 0.4, 0.3];

/** Wie weit kam jeder Verein in einem archivierten Wettbewerb (Zahl der Runden, in denen er steht)? */
function archRounds(c: ArchCup, add: (id: string, rounds: number, won: boolean) => void): void {
  const n = new Map<string, number>();
  for (const r of c.rounds) {
    const seen = new Set<string>();
    for (const t of r.t) { seen.add(t[0]); seen.add(t[1]); }
    for (const gr of r.g ?? []) for (const row of gr.r) seen.add(row[0]);
    for (const id of seen) n.set(id, (n.get(id) ?? 0) + 1);
  }
  for (const [id, k] of n) add(id, k, c.winner === id);
}
function liveRounds(c: CupState, add: (id: string, rounds: number, won: boolean) => void): void {
  const n = new Map<string, number>(c.participantIds.map((id) => [id, 0]));
  for (const r of c.rounds) {
    const seen = new Set<string>();
    for (const t of r.ties) { seen.add(t.homeClubId); seen.add(t.awayClubId); }
    for (const gr of (r as { groups?: { clubIds?: string[] }[] }).groups ?? []) for (const id of gr.clubIds ?? []) seen.add(id);
    for (const id of seen) if (id) n.set(id, (n.get(id) ?? 0) + 1);
  }
  for (const [id, k] of n) add(id, Math.max(1, k), c.winnerClubId === id);
}

let cache: { key: string; idx: FameIndex } | null = null;
/** Zwischenspeicher leeren (game/resetModuleState.ts). */
export function clearFameCache(): void { cache = null; }

/** Präsenz-Index des Spieltags (zwischengespeichert). */
export function fameIndex(g: Game): FameIndex {
  const wp = ensureWorldPool(g);
  const key = `${g.calendar.currentDate}|${g.managedClubId}|${Object.keys(g.players).length}|${wp.p.length}|${wp.next}|${g.season}`;
  if (cache?.key === key) return cache.idx;
  const year = Number(g.calendar.currentDate.slice(0, 4));
  const sy = Number(g.season.slice(0, 4));

  // --- Europapokal: laufende Saison + vier archivierte ------------------------------------
  const euroRaw = new Map<string, number>();
  const seasonAdd = (rec: number, comp: string) => (id: string, rounds: number, won: boolean) => {
    const cw = COMP_W[comp] ?? 0.6;
    const v = cw * (0.45 + 0.1 * Math.min(5, rounds)) + (won ? 0.3 * cw : 0);
    euroRaw.set(id, (euroRaw.get(id) ?? 0) + RECENCY[rec] * v);
  };
  let rec = 0;
  const live = g.euroCups;
  if (live && Object.values(live).some((c) => c && c.season === g.season)) {
    for (const comp of ['ec', 'cwc', 'uefa'] as const) { const c = live[comp]; if (c && c.season === g.season) liveRounds(c, seasonAdd(0, comp)); }
    rec = 1;
  }
  const arch = (leagueArchive(g)?.seasons ?? []).filter((s) => s.season < g.season).slice(-(RECENCY.length - rec)).reverse();
  arch.forEach((s, i) => { for (const comp of ['ec', 'cwc', 'uefa'] as const) { const c = s.cups[comp]; if (c) archRounds(c, seasonAdd(rec + i, comp)); } });
  const euro = new Map<string, number>();
  for (const [id, v] of euroRaw) euro.set(id, clamp(v / 1.5, 0, 1));

  // --- Vereine ------------------------------------------------------------------------------
  const club = new Map<string, number>();
  const clubOf = (id: string, base: number) => { const e = euro.get(id) ?? 0; club.set(id, clamp(1 - (1 - base * 0.85) * (1 - e), 0, 1)); };
  for (const c of worldClubs(g).values()) {
    if (c.level !== 1) { club.set(c.id, (euro.get(c.id) ?? 0) * 0.8); continue; }
    const size = g.world?.meta?.[c.id]?.size ?? 0.5;
    clubOf(c.id, 0.6 * clamp((c.strength - 68) / 14, 0, 1) + 0.4 * clamp((size - 0.5) / 0.45, 0, 1));
  }
  for (const c of Object.values(g.clubs)) if (!club.has(c.id)) clubOf(c.id, clamp((c.reputation - 70) / 20, 0, 1));

  // --- Stärke im Weltvergleich und Nationalspieler -----------------------------------------
  type Cand = { id: string; nat: string; ov: number; caps?: number; last?: number; tourn?: number };
  const adults: Cand[] = [];
  for (const p of Object.values(g.players)) {
    if (!p.clubId || p.isYouth || p.age < 17 || p.age > 38) continue;
    adults.push({ id: p.id, nat: p.nationality, ov: p.overall, caps: p.intl?.caps, last: Number(p.intl?.last) || 0, tourn: p.intl?.tourn?.length ?? 0 });
  }
  for (const w of wp.p) {
    if (w[W.youth]) continue;
    const age = sy - w[W.born];
    if (age < 17 || age > 37) continue;
    adults.push({ id: w[W.id], nat: w[W.nat], ov: w[W.ov] });
  }
  const ovs = adults.map((c) => c.ov).sort((a, b) => b - a);
  const at = (i: number) => ovs[Math.min(ovs.length - 1, i)] ?? 60;
  const ov20 = at(19), ov400 = at(399), ov2000 = at(1999);

  const nat = new Map<string, number>();
  const byNat = new Map<string, Cand[]>();
  for (const c of adults) { const l = byNat.get(c.nat); if (l) l.push(c); else byNat.set(c.nat, [c]); }
  for (const [code, list] of byNat) {
    const def = NATION_BY_CODE[code];
    const weight = def ? clamp((baseStrength(def, year) - 60) / 24, 0.25, 1) : 0.25;
    list.sort((a, b) => b.ov - a.ov);
    list.slice(0, 23).forEach((c, i) => nat.set(c.id, weight * (i < 11 ? 1 : 0.75)));
  }
  // Länderspiele (volle Spieler): zählen, wenn sie mehr sagen als der Kaderplatz.
  for (const c of adults) {
    if (!c.caps) continue;
    const recent = c.last && c.last >= year - 2 ? 1 : 0.5;
    const v = clamp(c.caps / 25 + (c.tourn ? 0.25 : 0), 0, 1) * recent;
    if (v > (nat.get(c.id) ?? 0)) nat.set(c.id, v);
  }

  // --- Auszeichnungen ----------------------------------------------------------------------
  const award = new Map<string, number>();
  const give = (id: string | undefined, v: number) => { if (id && v > (award.get(id) ?? 0)) award.set(id, v); };
  for (const y of goldenBallState(g)?.years ?? []) {
    if (y.year < year - 3) continue;
    y.top.forEach((e, i) => give(e.p, i < 3 ? 0.95 : i < 10 ? 0.8 : 0.6));
  }
  const recentSeasons = new Set([seasonLabel(sy - 1), seasonLabel(sy - 2)]);
  const ea = extraAwardsState(g);
  for (const s of ea?.shoe ?? []) if (recentSeasons.has(s.s)) s.top.slice(0, 3).forEach((e) => give(e.p, 0.6));
  for (const s of ea?.xi ?? []) if (recentSeasons.has(s.s)) for (const r of s.x) give(r[3], 0.55);
  for (const s of recentSeasons) for (const t of worldTeamsOf(g, s)) for (const id of t.ids ?? []) give(id, 0.55);

  const idx: FameIndex = { club, euro, nat, award, ov20, ov400, ov2000, year };
  cache = { key, idx };
  return idx;
}

/** Internationale Präsenz eines Spielers 0..1 (Verein, Stärke, Nationalteam, Auszeichnungen). */
export function presenceOf(f: FameIndex, id: string, clubId: string, ov: number): number {
  const C = f.club.get(clubId) ?? 0;
  const N = f.nat.get(id) ?? 0;
  const A = f.award.get(id) ?? 0;
  const S = clamp((ov - f.ov400) / Math.max(3, f.ov20 - f.ov400), 0, 1);
  const S2 = clamp((ov - f.ov2000) / Math.max(3, f.ov20 - f.ov2000), 0, 1);
  const pStar = Math.pow(S, 1.2) * (0.55 + 0.45 * Math.max(C, N));
  const pClub = 0.6 * C * (0.4 + 0.6 * S2);
  const pNat = 0.65 * N;
  return 1 - (1 - pStar) * (1 - pClub) * (1 - pNat) * (1 - A);
}
