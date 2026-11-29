// =============================================================================
// FAKTEN FÜR DIE ARBEITSERLAUBNIS AUS DEM SPIELSTAND (Regeln: engine/workPermit.ts)
// -----------------------------------------------------------------------------
// • Länderspiele: Aufzeichnung game/national/intlRecord.ts; reicht sie noch nicht über den
//   Bezugszeitraum (Spielbeginn, alter Spielstand), wird der Rest aus der aktuellen
//   Nominierung geschätzt (Startelf ≈ 85 %, übriges Aufgebot ≈ 35 % der Pflichtspiele).
// • Weltrangliste: Ø aus aktueller Ausgabe und den beiden letzten Jahresenden.
// • Abgebender Verein: Ligaband 1–6 aus der Fünfjahreswertung (Rang 1–5 = Band 1, 6–10 = 2,
//   11–15 = 3, 16–20 = 4, 21–28 = 5; 2. Ligen Rang 1 → 2, Rang 2–5 → 4), andere Kontinente fest
//   nach der FA-Liste (Brasilien/Argentinien/Mexiko 3 …). Ligaminuten = Platz im Kader nach
//   Stärke wie die Saisonzeilen der Weltspieler (game/worldScorers.ts: Stammelf, Ergänzung, Rest).
// • Europapokal: Teilnahme und weitester Fortschritt in der laufenden Saison (g.euroCups).
// • Ablöse/Gehalt: Marktwert bzw. Marktgehalt gegen alle Spieler der eigenen 1. Liga.
// Zwischenspeicher je Tag (resetPermitFacts in resetModuleState).
// =============================================================================
import type { Game } from './state';
import type { Player } from '../types';
import type { PermitFacts } from '../engine/workPermit';
import { needsWorkPermit, workPermitOf, type PermitOpts } from '../engine/registration';
import { nationFor, pickSquad, startingXI } from './national/pool';
import { rankingOf } from './national/ranking';
import { intlShare } from './national/intlRecord';
import { WP_FIELD as W, worldClubInfo } from './worldPool';
import { countryRanking, germanRank, isForeignId } from '../engine/world';
import { worldPlacesOf } from '../engine/worldPlaces';
import { ctClub, isContinentalId } from '../data/world/continents';
import { inEuroCup } from './euroFixture';
import { wageForOverall } from '../engine/economy';

interface DayCache {
  key: string;
  squads: Map<string, { ov: number; gk: boolean; id: string }[]>;
  nat: Map<string, { xi: Set<string>; sq: Set<string> }>;
  ref: { fee: number[]; ov: number[]; wageAvg: number } | null;
  ranks: Map<string, number>;
}
let cache: DayCache | null = null;
/** Zwischenspeicher leeren (game/resetModuleState.ts). */
export function resetPermitFacts(): void { cache = null; }
function day(g: Game): DayCache {
  const key = `${g.calendar.currentDate}|${g.season}`;
  if (cache?.key !== key) cache = { key, squads: new Map(), nat: new Map(), ref: null, ranks: new Map() };
  return cache;
}

/** Relativer Marktwert (Formel wie engine/clubEconomy.ts `baseMarketValue`, ohne Rundung). */
export function feeValue(ov: number, age: number, pot: number): number {
  const ageF = age < 21 ? 1.5 : age < 24 ? 1.4 : age < 29 ? 1.15 : age < 32 ? 0.7 : 0.35;
  return Math.pow(2, (ov - 80) / 5) * ageF * (1 + Math.max(0, Math.min(25, pot - ov)) / 30);
}

const yearOf = (iso: string) => Number(iso.slice(0, 4));

/** Vereine der höchsten Liga des Heimatlands. */
function homeTopIds(g: Game): string[] {
  if ((g.leagues?.playerDivision?.tier ?? 1) === 1) return (g.table?.rows ?? []).map((r) => r.clubId);
  return g.leagues?.otherDivisions?.find((d) => d.tier === 1)?.clubIds ?? [];
}
/** Kader eines Vereins (Stärke/Torwart), volle Kader oder Weltspieler. */
function squadOf(g: Game, id: string): { ov: number; gk: boolean; id: string }[] {
  const c = day(g);
  if (!c.squads.size) {
    for (const w of g.worldPool?.p ?? []) {
      if (w[W.youth]) continue;
      const l = c.squads.get(w[W.club]);
      const e = { ov: w[W.ov], gk: w[W.pos] === 'TW', id: w[W.id] };
      if (l) l.push(e); else c.squads.set(w[W.club], [e]);
    }
    c.squads.set('', []);
  }
  const full = g.clubs[id];
  if (full && full.playerIds.length >= 11) {
    let l = c.squads.get(`f:${id}`);
    if (!l) { l = full.playerIds.map((pid) => g.players[pid]).filter(Boolean).map((p) => ({ ov: p.overall, gk: p.naturalPosition === 'TW', id: p.id })); c.squads.set(`f:${id}`, l); }
    return l;
  }
  return c.squads.get(id) ?? [];
}

/** Geschätzter Anteil der Ligaminuten nach dem Platz im Kader (ohne den Spieler selbst). */
export function minuteShare(g: Game, clubId: string, p: Player): number {
  const sq = squadOf(g, clubId).filter((x) => x.id !== p.id);
  if (!sq.length) return 0.5;
  const gk = p.naturalPosition === 'TW';
  if (gk) return sq.filter((x) => x.gk && x.ov > p.overall).length === 0 ? 0.9 : 0.05;
  const better = sq.filter((x) => !x.gk && x.ov > p.overall).length;
  return better < 10 ? 0.85 : better < 15 ? 0.3 : 0.06;
}

function natStatus(g: Game, nat: string, today: string): { xi: Set<string>; sq: Set<string> } {
  const c = day(g);
  let s = c.nat.get(nat);
  if (!s) {
    const sq = pickSquad(g, nat, today);
    s = { xi: new Set(startingXI(sq).map((x) => x.id)), sq: new Set(sq.map((x) => x.id)) };
    c.nat.set(nat, s);
  }
  return s;
}

/** Ø Platz der Weltrangliste (aktuelle Ausgabe + die beiden letzten Jahresenden). */
export function avgRank(g: Game, nat: string, year: number): number | null {
  const R = rankingOf(g);
  if (!R || !R.rk[nat]) return null;
  const h = R.hist[nat] ?? [];
  const vals = [R.rk[nat], h[year - 1 - R.hy], h[year - 2 - R.hy]].filter((x): x is number => !!x && x > 0);
  return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
}

const bandOfRank = (r: number) => (r <= 5 ? 1 : r <= 10 ? 2 : r <= 15 ? 3 : r <= 20 ? 4 : r <= 28 ? 5 : 6);
const tierBand = (r: number, tier: number) => (tier <= 1 ? bandOfRank(r) : tier === 2 ? (r === 1 ? 2 : r <= 5 ? 4 : 6) : 6);
/** Andere Kontinente nach der FA-Liste (2021, Änderungen 2023). */
function ctBand(cc: string, year: number): number {
  if (['bra', 'arg', 'mex'].includes(cc)) return 3;
  if (cc === 'usa') return year >= 2023 ? 3 : 4;
  if (cc === 'col') return 4;
  if (['uru', 'chi'].includes(cc)) return 5;
  if (cc === 'chn') return year >= 2023 ? 6 : 5;
  if (['jpn', 'kor'].includes(cc)) return year >= 2023 ? 5 : 6;
  return 6;
}
/** Rang eines Landes (Schlüssel der Hintergrund-Welt) in der Fünfjahreswertung, Heimatland eingereiht. */
function coefRank(g: Game, key: string, year: number): number {
  const c = day(g);
  if (!c.ranks.size && g.world) {
    const home = germanRank(g.world, year);
    countryRanking(g.world, year).forEach((x, i) => c.ranks.set(x.name, i + 1 + (i + 1 >= home ? 1 : 0)));
    c.ranks.set('', home);
  }
  return c.ranks.get(key) ?? 30;
}

/** Tabellenebene eines Vereins des Heimatlands. */
function homeTier(g: Game, id: string): number {
  if ((g.table?.rows ?? []).some((r) => r.clubId === id)) return g.leagues?.playerDivision?.tier ?? 1;
  const d = g.leagues?.otherDivisions?.find((x) => x.clubIds.includes(id));
  return d?.tier ?? g.simClubs?.[id]?.tier ?? 3;
}

interface ClubFacts { name: string; band: number | null; finish: PermitFacts['finish']; tier: number }
function clubFacts(g: Game, id: string, year: number): ClubFacts {
  if (!id) return { name: '', band: null, finish: null, tier: 0 };
  if (isContinentalId(id)) { const r = ctClub(id); return { name: r?.club.name ?? id, band: r ? ctBand(r.cc, year) : 6, finish: 'mid', tier: 1 }; }
  if (!isForeignId(id)) {
    const tier = homeTier(g, id);
    const lvl = tier >= 100 ? 6 : tierBand(coefRank(g, '', year), tier);
    return { name: g.clubs[id]?.name ?? g.simClubs?.[id]?.name ?? id, band: lvl, finish: 'mid', tier };
  }
  const info = worldClubInfo(g, id);
  if (!info) return { name: g.euroClubs?.[id]?.name ?? id, band: 6, finish: 'mid', tier: 1 };
  const band = tierBand(coefRank(g, info.country, year), info.level);
  const pl = worldPlacesOf(g.world, id).filter((x) => x.year < year).pop();
  let finish: PermitFacts['finish'] = 'mid';
  if (pl && pl.year === year - 1) {
    if (pl.tier === 1) finish = pl.pos === 1 ? 'title' : pl.pos <= 4 ? 'cc1g' : pl.pos <= 6 ? 'cc2g' : pl.pos > pl.size - 3 ? 'rel' : 'mid';
    else finish = pl.pos <= 3 ? 'promo' : 'mid';
  }
  return { name: info.name, band, finish, tier: info.level };
}

/** Europapokal des Vereins in der laufenden Saison: Wettbewerb und weitester Fortschritt. */
function euroOf(g: Game, id: string, year: number): { cc: 0 | 1 | 2 | 3; stage: number } {
  for (const [k, band] of [['ec', 1], ['uefa', 2], ['cwc', year >= 1999 ? 3 : 2]] as const) {
    const cup = g.euroCups?.[k];
    if (!cup || !inEuroCup(cup, id)) continue;
    let stage = 0;
    for (const r of cup.rounds) {
      const inR = r.entrants?.includes(id) || r.ties.some((t) => t.homeClubId === id || t.awayClubId === id) || r.groups?.some((x) => x.ids.includes(id));
      if (!inR) continue;
      const n = r.name;
      const s = /^Finale/.test(n) ? 10 : /Halbfinale/.test(n) ? 9 : /Viertelfinale/.test(n) ? 8 : /Achtelfinale/.test(n) ? 7
        : r.groups?.length || /Gruppe|Ligaphase|Liga-Phase/.test(n) ? 5 : /Qualifikation|Vorrunde|Play-off/.test(n) ? 0 : 6;
      stage = Math.max(stage, s);
    }
    if (cup.winnerClubId === id) stage = 10;
    return { cc: band as 1 | 2 | 3, stage };
  }
  return { cc: 0, stage: 0 };
}

/** Vergleichswerte der eigenen 1. Liga (Marktwert, Stärke, Ø Marktgehalt). */
function reference(g: Game, year: number): { fee: number[]; ov: number[]; wageAvg: number } {
  const c = day(g);
  if (c.ref) return c.ref;
  const fee: number[] = [], ov: number[] = [];
  for (const id of homeTopIds(g)) {
    const full = g.clubs[id];
    if (full && full.playerIds.length >= 11) {
      for (const pid of full.playerIds) { const p = g.players[pid]; if (p) { fee.push(feeValue(p.overall, p.age, p.development?.basePotential ?? p.overall)); ov.push(p.overall); } }
    }
  }
  const top = new Set(homeTopIds(g));
  if (fee.length < 50) for (const w of g.worldPool?.p ?? []) if (!w[W.youth] && top.has(w[W.club])) { fee.push(feeValue(w[W.ov], year - w[W.born], w[W.pot])); ov.push(w[W.ov]); }
  fee.sort((a, b) => a - b); ov.sort((a, b) => a - b);
  const wageAvg = ov.length ? ov.reduce((a, o) => a + wageForOverall(o, year), 0) / ov.length : wageForOverall(72, year);
  c.ref = { fee, ov, wageAvg };
  return c.ref;
}
const below = (arr: number[], v: number) => { if (!arr.length) return 0.5; let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] < v) lo = m + 1; else hi = m; } return lo / arr.length; };

/** Letzter Verein eines vereinslosen Spielers (Wechselverlauf bzw. Stationen). */
function lastClubOf(p: Player): string {
  const t = p.history?.transfers;
  if (t?.length) return t[t.length - 1].toClub ?? '';
  const st = p.history?.stations;
  return st?.length ? st[st.length - 1].clubId : '';
}

/** ESC-Plätze des kaufenden Vereins: belegt / höchstens (Premier League + Championship 4, darunter 2). */
function escSlots(g: Game, buyer: string): [number, number] {
  const club = g.clubs[buyer];
  if (!club) return [0, 0];
  const used = club.playerIds.filter((id) => g.players[id]?.permit?.r === 'esc' && g.players[id]?.permit?.c === buyer).length;
  return [used, homeTier(g, buyer) <= 2 ? 4 : 2];
}

/** Alle Fakten eines Spielers für die Entscheidung der Arbeitserlaubnis. */
export function permitFactsFor(g: Game, p: Player, year: number, opts: PermitOpts = {}): PermitFacts {
  const today = g.calendar.currentDate;
  const nat = nationFor(p.nationality, yearOf(today));
  const months = year >= 2015 && p.age <= 21 ? 12 : 24;
  let comp = 0, apps = 0, est = false;
  if (nat) {
    const r = intlShare(g, nat, p.id, today, months);
    comp = r.comp; apps = r.apps;
    const span = Math.round(months * 30.44);
    const miss = span - r.covered;
    if (miss > 20) {
      const rate = r.covered >= 120 && r.comp ? r.comp / r.covered : 8 / 365;
      const cu = Math.round(rate * miss);
      if (cu > 0) {
        const s = natStatus(g, nat, today);
        const recent = !!p.intl?.last && yearOf(today) - Number(p.intl.last) <= 1;
        const s0 = s.xi.has(p.id) ? 0.85 : s.sq.has(p.id) ? 0.35 : recent ? 0.1 : 0;
        comp += cu; apps += Math.round(s0 * cu); est = true;
      }
    }
  }
  const seller = opts.seller ?? (p.clubId || lastClubOf(p));
  const cf = clubFacts(g, seller, year);
  const euro = seller ? euroOf(g, seller, year) : { cc: 0 as const, stage: 0 };
  const ref = reference(g, year);
  const [escUsed, escMax] = escSlots(g, opts.buyer ?? g.managedClubId);
  return {
    nat, rank: nat ? avgRank(g, nat, yearOf(today)) : null, comp, apps, months, est, caps: p.intl?.caps ?? 0, age: p.age,
    club: cf.name, band: cf.band, minutes: seller ? minuteShare(g, seller, p) : 0, cc: euro.cc, ccStage: euro.stage, finish: cf.finish,
    feePct: below(ref.fee, feeValue(p.overall, p.age, p.development?.basePotential ?? p.overall)), wagePct: below(ref.ov, p.overall),
    wageRatio: wageForOverall(p.overall, year) / ref.wageAvg, escUsed, escMax,
  };
}

/**
 * Wechsel ins Heimatland (Empfänger an recordTransfer, game/transferLog.ts): erteilte Erlaubnis am
 * Spieler merken – Anzeige „seit 2005: …“, ESC-Platz zählt beim aufnehmenden Verein.
 */
export function notePermitTransfer(g: Game, p: Player, from: string, to: string, date: string): void {
  if (!to || isForeignId(to) || (from && !isForeignId(from)) || !g.clubs[to]) return;
  const year = Number(g.season.slice(0, 4)) || yearOf(date);
  if (!needsWorkPermit(p, year)) return;
  const wp = workPermitOf(p, year, { ignoreHeld: true, seller: from, buyer: to });
  if (wp.ok) p.permit = { y: yearOf(date), r: wp.route, t: wp.short, c: to };
}
