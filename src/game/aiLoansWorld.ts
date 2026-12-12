// =============================================================================
// KI-LEIHEN IN DIE WELT (Wunsch Pascal 12/2026: „KI-Vereine sollen Spieler realistisch
// verleihen, auch ins Ausland, an Zweitligisten und an noch tiefer spielende Vereine“)
// -----------------------------------------------------------------------------
// Ziele einer KI-Leihe (game/aiLoans.ts `aiLoanRound`) nach Epoche (`loanDestMix`):
//   • liga     – kleinerer Verein der Spielerliga (bisheriger Weg, `loanTaker`),
//   • darunter – Verein eine Klasse tiefer im Heimatland (z. B. 2. Liga),
//   • tiefer   – Verein zwei und mehr Klassen tiefer (3. Liga, Regionalliga …),
//   • ausland  – Auslandsverein passender Stärke, Nachbarligen bevorzugt (`AFFINITY`).
// Vor 1990 fast nur im Land, ab 2005 gut ein Viertel ins Ausland.
// Der Spieler bleibt ein voller Spieler (`g.players`, Vertrag beim Stammverein), steht
// in keinem Kader, `clubId` = Weltverein, `loan.fromClubId` = Stammverein. Das Vereins-
// profil des Weltvereins zeigt ihn (worldPool.ts `worldSquadPreview`).
// Spielpraxis: sonntags in der Saison ein simuliertes Ligaspiel (`worldLoanMatchday`) nach
// Stärke gegen die Vereinsstärke – Einsätze/Minuten/Tore zählen für Entwicklung und Bilanz.
// 29.6. (`worldLoansSeasonEnd`): Kaufoption (Weltverein kauft → Weltspieler) oder Rückkehr;
// die Saisonbilanz beim Leihverein wird als eigene Station festgehalten.
// =============================================================================
import type { Club, Player } from '../types';
import { createEmptyStats, POSITION_GROUPS } from '../types';
import type { Game } from './state';
import { homeCountryKey, playerLevel } from './state';
import { yearOf } from '../engine/economy';
import { bookTransfer } from '../engine/finances';
import { recordTransfer } from '../engine/history';
import { closedForForeigners, eastClosed } from '../data/starRules';
import { COUNTRY_BY_KEY } from '../data/world/countries';
import { countryName, worldClubs, type WorldClubInfo } from './worldPool';
import { isDdrClub } from './ddrHome';
import { noteLoan } from './transferLog';
import { logWorldLoan } from './worldTransfers';
import type { LoanDeal } from '../engine/loanDeal';
import { makeMessage, pushMessage } from '../engine/messages';
import { nOf } from '../engine/textNum';
import { fmtPrice } from '../ui/format';
import { isHumanClub } from './humanData';
import { personOf } from './person';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export type LoanDest = 'liga' | 'darunter' | 'tiefer' | 'ausland';

/**
 * Anteile der Leihziele je Epoche (Größenordnung: vor 1990 Leihen fast nur innerhalb des
 * Landes, meist eine Klasse tiefer; ab den 90ern Nachbarligen; ab 2005 gut ein Viertel ins
 * Ausland, besonders Österreich/Schweiz/Niederlande/Belgien – docs/research/ai-loans.md).
 */
export function loanDestMix(year: number): Record<LoanDest, number> {
  if (year < 1990) return { liga: 0.3, darunter: 0.47, tiefer: 0.17, ausland: 0.06 };
  if (year < 2005) return { liga: 0.22, darunter: 0.42, tiefer: 0.16, ausland: 0.2 };
  return { liga: 0.14, darunter: 0.38, tiefer: 0.18, ausland: 0.3 };
}

/** Bevorzugte Leihländer je Heimatland (Nachbarn, Sprache, übliche Partnerligen); sonst Europa 0,4, Übersee 0,03. */
const AFFINITY: Record<string, Record<string, number>> = {
  Deutschland: { Oesterreich: 5, Schweiz: 5, Niederlande: 4, Belgien: 4, Daenemark: 2, England: 1.5, Schottland: 1.2, Luxemburg: 1, Polen: 1, Tschechien: 1, Tuerkei: 1 },
  England: { Schottland: 6, Wales: 2, Irland: 2, Nordirland: 1.5, Belgien: 2.5, Niederlande: 2 },
  Schottland: { England: 4, Nordirland: 2, Irland: 2 },
  Italien: { Schweiz: 3, Belgien: 2, Portugal: 1.5, Spanien: 1.5, Niederlande: 1.5 },
  Spanien: { Portugal: 4, Belgien: 2, Niederlande: 2, Frankreich: 1.5, Griechenland: 1 },
  Frankreich: { Belgien: 5, Schweiz: 3, Luxemburg: 2, Portugal: 1.5 },
  Niederlande: { Belgien: 6, Deutschland: 1.5 },
  Belgien: { Niederlande: 5, Frankreich: 2, Luxemburg: 2 },
  Portugal: { Spanien: 3, Zypern: 1.5 },
  Oesterreich: { Deutschland: 3, Schweiz: 2 },
  Schweiz: { Oesterreich: 2, Deutschland: 2, Frankreich: 1.5 },
};
const EUROPE = new Set(Object.values(COUNTRY_BY_KEY).map((c) => c.key));

export function affinity(home: string, land: string): number {
  return AFFINITY[home]?.[land] ?? (EUROPE.has(land) ? 0.4 : 0.03);
}

/** Je Leihrunde einmal: Weltvereine nach Zielart, Leihspieler je Weltverein. */
export interface WorldLoanCtx {
  year: number; home: string; level: number;
  darunter: WorldClubInfo[]; tiefer: WorldClubInfo[]; ausland: WorldClubInfo[];
  /** Leihspieler je Weltverein (höchstens zwei je Verein und Runde). */
  taken: Map<string, number>;
}

export function worldLoanCtx(g: Game, today: string): WorldLoanCtx {
  const year = yearOf(today);
  const home = homeCountryKey(g);
  const level = playerLevel(g);
  const ctx: WorldLoanCtx = { year, home, level, darunter: [], tiefer: [], ausland: [], taken: new Map() };
  for (const c of worldClubs(g).values()) {
    const sim = g.simClubs?.[c.id];
    if (sim) {
      if (sim.tier === level + 1) ctx.darunter.push(c);
      else if (sim.tier >= level + 2 && sim.tier < 100) ctx.tiefer.push(c);
    } else if (c.country !== home && !closedForForeigners(c.country, year) && !eastClosed(home, c.country, year)) ctx.ausland.push(c);
  }
  for (const p of Object.values(g.players)) if (p.loan && !g.clubs[p.clubId]) ctx.taken.set(p.clubId, (ctx.taken.get(p.clubId) ?? 0) + 1);
  return ctx;
}

/** Zielart würfeln (ohne „liga“, wenn `noLeague`). */
export function pickDest(year: number, r: () => number, noLeague = false): LoanDest {
  const mix = loanDestMix(year);
  const keys = (Object.keys(mix) as LoanDest[]).filter((k) => !(noLeague && k === 'liga'));
  let x = r() * keys.reduce((a, k) => a + mix[k], 0);
  for (const k of keys) { x -= mix[k]; if (x <= 0) return k; }
  return keys[keys.length - 1];
}

/**
 * Weltverein für eine Leihe: der Spieler soll dort spielen – Vereinsstärke etwa 2 unter seiner
 * Stärke (Bandbreite −8 … +3), höchstens zwei Leihspieler je Verein; im Ausland nach `AFFINITY`.
 */
export function worldLoanTaker(g: Game, ctx: WorldLoanCtx, p: Player, lender: Club, dest: Exclude<LoanDest, 'liga'>, r: () => number): WorldClubInfo | null {
  if (g.ddrHome && isDdrClub(g, lender.id)) return null; // DDR-Vereine: nur innerhalb der eigenen Liga
  const want = p.overall - 2;
  const list = ctx[dest];
  const opts: { c: WorldClubInfo; w: number }[] = [];
  let sum = 0;
  for (const c of list) {
    const d = c.strength - want;
    if (d < -6 || d > 5 || (ctx.taken.get(c.id) ?? 0) >= 2) continue;
    let w = Math.exp(-(d * d) / 12);
    if (dest === 'ausland') w *= affinity(ctx.home, c.country) * (c.level === 1 ? 1 : 0.7);
    if (w <= 0) continue;
    opts.push({ c, w }); sum += w;
  }
  if (!opts.length) return null;
  let x = r() * sum;
  for (const o of opts) { x -= o.w; if (x <= 0) return o.c; }
  return opts[opts.length - 1].c;
}

/** Anzeigename mit Land (Transferhistorie): „Utrecht Rot (Niederlande)“, Vereine im Heimatland ohne Land. */
export function worldLoanName(g: Game, c: WorldClubInfo): string {
  return g.simClubs?.[c.id] ? c.name : `${c.name} (${countryName(c.country)})`;
}

/** Leihe an einen Weltverein vollziehen (Vertrag bleibt beim Stammverein, der Leihverein zahlt das Gehalt). */
export function lendToWorld(g: Game, p: Player, from: Club, to: WorldClubInfo, today: string, until: string, o: { fee?: number; optionFee?: number; obligation?: LoanDeal['obligation'] } = {}): void {
  const s = p.seasonStats;
  const fee = o.fee ?? 0;
  from.playerIds = from.playerIds.filter((id) => id !== p.id);
  if (from.tactics?.startingXI?.includes(p.id)) from.tactics.startingXI = from.tactics.startingXI.filter((id) => id !== p.id);
  p.clubId = to.id;
  p.transferListed = false;
  p.loanListed = undefined;
  p.loan = {
    fromClubId: from.id, until, optionFee: o.optionFee ?? 0, wage: p.contract.weeklyWage, noOption: !o.optionFee || undefined,
    deal: { since: today, fee, share: 1, obligation: o.obligation, ov0: Math.round(p.overall), base: [s?.appearances ?? 0, s?.starts ?? 0, s?.minutesPlayed ?? 0, s?.goals ?? 0], acc: [0, 0, 0, 0] },
  };
  if (p.contract.expiryDate < until) p.contract.expiryDate = until;
  if (fee > 0) {
    from.finances.transferBudget += fee;
    bookTransfer(from, fee, false, `${p.fullName} (Leihgebühr)`, today, isHumanClub(g, from.id));
  }
  recordTransfer(p, from.name, worldLoanName(g, to), 0, today, 'loan');
  noteLoan(g, p.id);
  if (!g.simClubs?.[to.id]) logWorldLoan(g, today, p, from.name, to.id, fee, 'l');
}

/** Leihspieler, die gerade bei einem Weltverein spielen. */
export function worldLoanees(g: Game): Player[] {
  return Object.values(g.players).filter((p) => p.loan && p.clubId && !g.clubs[p.clubId]);
}

// -----------------------------------------------------------------------------
// Spielpraxis beim Weltverein
// -----------------------------------------------------------------------------
const GOALS90: Record<string, number> = { GK: 0, DEF: 0.04, MID: 0.12, ATT: 0.34 };

/** Saison der Weltligen grob: Mitte August bis Ende Mai, Winterpause 21.12.–25.1. */
function leagueSunday(today: string): boolean {
  if (new Date(`${today}T00:00:00Z`).getUTCDay() !== 0) return false;
  const md = today.slice(5);
  if (md >= '05-26' && md <= '08-09') return false;
  return !(md >= '12-21' || md <= '01-25');
}

/** Ein Ligaspiel für jeden Leihspieler bei einem Weltverein (sonntags in der Saison). */
export function worldLoanMatchday(g: Game, today: string, r: () => number = Math.random): void {
  if (!leagueSunday(today)) return;
  let clubs: Map<string, WorldClubInfo> | null = null;
  for (const p of Object.values(g.players)) {
    if (!p.loan || !p.clubId || g.clubs[p.clubId] || p.injury) continue;
    clubs ??= worldClubs(g);
    const c = clubs.get(p.clubId);
    if (!c) continue;
    const rel = p.overall - c.strength;
    const start = clamp(0.6 + rel * 0.07, 0.06, 0.93);
    const x = r();
    let min = 0;
    if (x < start) min = r() < 0.78 ? 90 : 60 + Math.floor(r() * 26);
    else if (x < start + (1 - start) * 0.45) min = 10 + Math.floor(r() * 30);
    if (!min) continue;
    const goals = r() < (GOALS90[POSITION_GROUPS[p.naturalPosition]] ?? 0.1) * (min / 90) * clamp(1 + rel * 0.05, 0.5, 1.6) ? 1 : 0;
    const note = clamp(5.1 + rel * 0.08 + (r() - 0.5) * 1.6 + goals * 0.6, 1, 9.5);
    for (const st of [p.seasonStats, p.careerStats]) {
      if (!st) continue;
      st.appearances += 1;
      if (x < start) st.starts += 1; else st.substituteAppearances += 1;
      st.minutesPlayed += min;
      st.goals += goals;
      st.ratingSum = (st.ratingSum ?? 0) + note;
      st.ratedMatches = (st.ratedMatches ?? 0) + 1;
      st.averageRating = Math.round((st.ratingSum / st.ratedMatches) * 100) / 100;
    }
  }
}

// -----------------------------------------------------------------------------
// Saisonende: Kaufoption oder Rückkehr
// -----------------------------------------------------------------------------
/** Teil der Saisonbilanz beim Leihverein als eigene Station (Vereinsname mit Land), Rest bleibt beim Stammverein. */
function closeLoanStation(g: Game, p: Player, c: WorldClubInfo | undefined): void {
  const s = p.seasonStats, b = p.loan?.deal?.base;
  if (!s || !c) return;
  const apps = s.appearances - (b?.[0] ?? 0), goals = s.goals - (b?.[3] ?? 0);
  if (apps <= 0) return;
  const h = (p.history ??= {} as NonNullable<Player['history']>);
  (h.stations ??= []).push({ season: g.season, clubId: c.id, clubName: worldLoanName(g, c), appearances: apps, goals, assists: 0, averageRating: s.averageRating });
  if (!b || b[0] === 0) { p.seasonStats = createEmptyStats(); return; }
  s.appearances = b[0]; s.starts = b[1]; s.minutesPlayed = b[2]; s.goals = b[3];
}

/**
 * 29.6.: Leihspieler bei Weltvereinen. Mit Kaufoption kauft der Weltverein, wenn der Spieler
 * Stammspieler war (Startelf-Anteil, Note) – dann spielt er als Weltspieler dort weiter
 * (`sell` = aiOffers.ts `sellAbroad`, ohne Kreisimport übergeben). Sonst Rückkehr.
 * Rückgabe: [Rückkehrer, gezogene Optionen].
 */
export function worldLoansSeasonEnd(g: Game, today: string, sell: (g: Game, p: Player, from: Club, toName: string, fee: number, date: string, buyer?: string) => void, r: () => number = Math.random): [number, number] {
  let back = 0, bought = 0;
  const clubs = worldClubs(g);
  for (const p of worldLoanees(g)) {
    const loan = p.loan!;
    if (loan.until > today) continue;
    const holder = clubs.get(p.clubId), parent = g.clubs[loan.fromClubId];
    const st = p.seasonStats, b = loan.deal?.base ?? [0, 0, 0, 0];
    const starts = (st?.starts ?? 0) - b[1], apps = (st?.appearances ?? 0) - b[0];
    const share = starts / 30;
    // Kaufpflicht (ab 2010): greift bei erfüllter Bedingung (Einsätze; Klassenerhalt beim Weltverein unbekannt → erfüllt).
    const ob = loan.deal?.obligation;
    const must = !!holder && !!parent && !!ob && (ob.cond !== 'apps' || apps >= (ob.apps ?? 20));
    const wants = must || (!!holder && !!parent && !loan.noOption && loan.optionFee > 0
      && r() < (share >= 0.55 ? 0.42 : apps >= 15 ? 0.12 : 0.02)); // Soll 20–35 % gezogen (docs/research/free-transfers.md)
    closeLoanStation(g, p, holder);
    if (wants && holder && parent) {
      p.loan = undefined;
      const fee = must ? ob!.fee : loan.optionFee;
      if (isHumanClub(g, parent.id)) pushMessage(personOf(g).messages, makeMessage({
        date: today, category: 'transfer', from: 'Sportdirektor', relatedId: p.id,
        subject: `${p.fullName} bleibt bei ${worldLoanName(g, holder)}`,
        shortText: `${must ? 'Die Kaufpflicht greift' : 'Die Kaufoption wird gezogen'}: ${fmtPrice(fee)} Ablöse.`,
        bodyText: `${worldLoanName(g, holder)} übernimmt ${p.fullName} nach der Leihe fest (${must ? 'Kaufpflicht' : 'Kaufoption'}, ${fmtPrice(fee)}). ${nOf(apps, 'Einsatz', 'Einsätze')} hat er dort gemacht.`,
      }));
      sell(g, p, parent, worldLoanName(g, holder), fee, today, holder.id);
      bought++;
      continue;
    }
    p.loan = undefined;
    p.contract.weeklyWage = loan.wage ?? p.contract.weeklyWage;
    if (!parent) { p.clubId = ''; continue; } // Stammverein nicht mehr in der Spielerliga: vereinslos
    if (!parent.playerIds.includes(p.id)) parent.playerIds.push(p.id);
    const fromName = holder ? worldLoanName(g, holder) : '';
    p.clubId = parent.id;
    recordTransfer(p, fromName, parent.name, 0, today, 'back');
    if (isHumanClub(g, parent.id)) pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'transfer', from: 'Sportdirektor', relatedId: p.id,
      subject: `${p.fullName} kehrt von der Leihe zurück`,
      shortText: `${nOf(apps, 'Einsatz', 'Einsätze')} für ${fromName || 'den Leihverein'}, Stärke jetzt ${Math.round(p.overall)}.`,
      bodyText: `Die Leihe an ${fromName || 'den Leihverein'} ist beendet. ${p.fullName} kam dort auf ${nOf(apps, 'Einsatz', 'Einsätze')} und steht wieder in unserem Kader.`,
    }));
    if (holder && !g.simClubs?.[holder.id]) logWorldLoan(g, today, p, parent.name, holder.id, 0, 'b');
    back++;
  }
  return [back, bought];
}
