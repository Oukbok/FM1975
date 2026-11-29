// =============================================================================
// INVESTOREN IM AUSLAND & KAUFKRAFT DER WELTVEREINE (Wunsch Pascal 11/2026)
// -----------------------------------------------------------------------------
// Daten/Quellen: data/worldInvestors.ts. Optionales `game.worldInvest` (fehlt = noch keiner).
// • Zum Einstiegsjahr (Saisonwechsel bzw. Spielstart nach dem Jahr) wird der Investor platziert:
//   Option „Historische Entwicklung der Vereine“ Historisch/Streng → historischer Verein (fehlt er
//   oder ist es dein Verein: attraktivster Verein seines Landes); Frei → attraktivster Verein der
//   Welt zu diesem Zeitpunkt (Ansehen × Kaufkraft der Liga × Größe × Zufall; dein Verein nie, KI-Vereine
//   deiner Liga ja), Ligaprogramme bleiben mit `homeStay` im Land. Vor dem Spielstart liegende
//   Einstiege gelten wie in echt.
// • Wirkung je Saison (nur solange aktiv): Weltverein → Größe/Stärke steigen (`investorWorld` nach der
//   Saisonrechnung), Übersee-Verein → Stärke-Zuschlag (`investorStrengthBonus`), voller KI-Verein deiner
//   Liga → Geld vor dem KI-Haushalt + Ruf (`investorHomeMoney`), Sim-Verein → Stärke.
// • Kaufkraft `clubPower` (Liga × Größe × Investor) lenkt die Transfers der Welt (game/worldTransfers.ts,
//   game/starMarket.ts): reiche Vereine ziehen Stars an, arme verkaufen eher; Grenze je Verein wächst mit
//   der Kaufkraft statt fester Höchstzahl.
// =============================================================================
import type { Game } from './state';
import { homeCountryKey } from './state';
import { INVESTORS, leagueEconAt, type InvestorDef } from '../data/worldInvestors';
import { historyModeOf } from './historicSteer';
import { book } from '../engine/finances';
import { isLeagueClub, lastRevenue } from '../engine/clubEconomy';
import { playerLevel } from './state';
import { makeMessage, pushMessage } from '../engine/messages';
import { repTargetAt } from '../data/leagueReputation';
import { hashStr, mulberry32 } from '../engine/leagues';

/** Platzierter Investor: Vereine (Spiel-IDs), erste/letzte Saison, Ligaprogramm im Heimatland aktiv. */
export interface InvestorPlace { c: string[]; y: number; e?: number; h?: 1 }
export interface WorldInvestState { v: 1; a: Record<string, InvestorPlace | 0> }
type G = Game & { worldInvest?: WorldInvestState };

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const stateOf = (g: Game): WorldInvestState => ((g as G).worldInvest ??= { v: 1, a: {} });
export const investState = (g: Game): WorldInvestState | undefined => (g as G).worldInvest;

const activeAt = (p: InvestorPlace, year: number) => year >= p.y && (p.e == null || year <= p.e);
const DEF = new Map(INVESTORS.map((d) => [d.id, d]));

/** Aktive Investoren eines Vereins im Jahr. */
function placesOf(g: Game, id: string, year: number): [InvestorDef, InvestorPlace][] {
  const st = investState(g);
  if (!st) return [];
  const out: [InvestorDef, InvestorPlace][] = [];
  for (const [k, p] of Object.entries(st.a)) if (p && activeAt(p, year) && p.c.includes(id)) out.push([DEF.get(k)!, p]);
  return out.filter((x) => x[0]);
}

/** Kaufkraft-Faktor durch Investoren (1 = keiner); wächst in den ersten Jahren auf den vollen Wert. */
export function investorMult(g: Game, id: string, year: number): number {
  let m = 1;
  for (const [d, p] of placesOf(g, id, year)) m *= 1 + (d.mult - 1) * Math.min(1, (year - p.y + 1) / 3);
  return m;
}

/** Stärke-Zuschlag eines Übersee-Vereins (game/overseasLeagues.ts): bis ≈ +3,5 je Kaufkraftpunkt über 1. */
export function investorStrengthBonus(g: Game, id: string, year: number): number {
  return (investorMult(g, id, year) - 1) * 3.5;
}

/** Ligaprogramm (China, Saudi-Arabien) eines Landes: Zuschlag auf Kaufkraft und Ansehen der ganzen Liga. */
export function leagueProgram(g: Game, key: string, year: number): { econ: number; rep: number } {
  const st = investState(g);
  let econ = 0, rep = 0;
  for (const d of INVESTORS) {
    const p = st?.a[d.id];
    if (!d.league || d.country !== key || !p || !p.h || !activeAt(p, year)) continue;
    const ramp = Math.min(1, (year - p.y + 1) / 2);
    econ += d.league.econ * ramp; rep += d.league.rep * ramp;
  }
  return { econ, rep };
}

/** Kaufkraft einer Liga im Jahr inkl. Ligaprogramm. */
export const leaguePower = (g: Game, key: string, year: number): number => leagueEconAt(key, year) + leagueProgram(g, key, year).econ;

/** Kaufkraft eines Vereins der Welt (Liga × Größe × Investor; 2. Ebene halb). Typisch 0,2 … 2,5, Spitzenklub einer großen Liga ≈ 1,5. */
export function clubPower(g: Game, c: { id: string; country: string; level: number; strength: number }, year: number): number {
  const key = c.country === 'Deutschland' && g.simClubs?.[c.id] ? homeCountryKey(g) : c.country;
  const size = g.world?.meta[c.id]?.size ?? clamp((c.strength - 50) / 35, 0.05, 0.95);
  return leaguePower(g, key, year) * (0.35 + size) * investorMult(g, c.id, year) * (c.level === 1 ? 1 : 0.5);
}

// -----------------------------------------------------------------------------
// Platzierung
// -----------------------------------------------------------------------------
/** Spiel-ID eines historischen Vereins (Weltverein `w_<id>`, Heimatverein `<id>`, Kontinentalverein `w_ct_…`); null = nicht im Spiel. */
function gameIdOf(g: Game, rid: string): string | null {
  if (rid.startsWith('w_ct_')) return g.euroClubs?.[rid] && g.world?.countries[g.euroClubs[rid].country]?.tiers[0].includes(rid) ? rid : null;
  if (g.clubs[rid] && isLeagueClub(g.clubs[rid])) return rid;
  if (g.simClubs?.[rid]) return rid;
  const w = `w_${rid}`;
  return g.euroClubs?.[w] && g.world?.meta[w] ? w : null;
}

interface Cand { id: string; key: string; size: number; top: boolean }

/** Kandidaten: 1. Ligen der Welt + KI-Vereine deiner Liga (nie dein Verein, keine schon belegten). */
function candidates(g: Game, taken: Set<string>, onlyKey?: string): Cand[] {
  const out: Cand[] = [];
  const home = homeCountryKey(g);
  for (const c of Object.values(g.world?.countries ?? {})) {
    if (!c.active || (onlyKey && c.name !== onlyKey)) continue;
    const t1 = c.tiers[0];
    const order = c.lastTable.length ? c.lastTable : t1;
    for (const id of t1) {
      if (taken.has(id) || id === g.managedClubId) continue;
      out.push({ id, key: c.name, size: g.world!.meta[id]?.size ?? 0.4, top: order.indexOf(id) >= 0 && order.indexOf(id) < 2 });
    }
  }
  if (!onlyKey || onlyKey === home) {
    const league = Object.values(g.clubs).filter((c) => isLeagueClub(c) && !c.guest && c.id !== g.managedClubId && !taken.has(c.id));
    const ranked = [...league].sort((a, b) => (b.reputation ?? 0) - (a.reputation ?? 0));
    for (const c of league) out.push({ id: c.id, key: home, size: clamp((c.reputation ?? 50) / 100, 0.1, 0.95), top: ranked.indexOf(c) < 2 });
  }
  return out;
}

/** Attraktivster Kandidat (Ansehen² × Kaufkraft × Größe; die zwei Größten des Landes seltener – Investoren kaufen Aufstrebende). */
function bestTarget(g: Game, cands: Cand[], year: number, r: () => number): string | null {
  let best: string | null = null, bs = -1;
  for (const c of cands) {
    const rep = (g.world?.countries[c.key]?.rep ?? repTargetAt(c.key, year)) / 100;
    if (rep < 0.5) continue;
    const s = rep * rep * leaguePower(g, c.key, year) * (0.5 + c.size) * (c.top ? 0.55 : 1) * (0.6 + r() * 0.8);
    if (s > bs) { bs = s; best = c.id; }
  }
  return best;
}

function nameOf(g: Game, id: string): string {
  return g.clubs[id]?.name ?? g.simClubs?.[id]?.name ?? g.euroClubs?.[id]?.name ?? id;
}

/** Investor platzieren (siehe Kopf). `start` = vor dem Spielstart eingestiegen (immer wie in echt, keine Nachricht). */
function place(g: Game, d: InvestorDef, year: number, start: boolean): InvestorPlace | 0 {
  const st = stateOf(g);
  const r = mulberry32(hashStr(`invest|${d.id}|${g.youthSalt ?? ''}|${g.managedClubId}`));
  const taken = new Set(Object.values(st.a).flatMap((p) => (p && activeAt(p, year) ? p.c : [])));
  const free = !start && historyModeOf(g) === 'off';
  const span = d.to != null ? d.to - d.year : undefined;
  const hist = d.clubs.map((rid) => gameIdOf(g, rid)).filter((id): id is string => !!id && id !== g.managedClubId && !taken.has(id));
  let c: string[] = [];
  let h: 1 | undefined;
  if (!free || (d.homeStay != null && r() < d.homeStay)) {
    c = hist.length ? hist : [bestTarget(g, candidates(g, taken, d.country), year, r)].filter((x): x is string => !!x);
    h = d.league && c.length ? 1 : undefined;
  } else {
    const t = bestTarget(g, candidates(g, taken), year, r);
    if (t) c = [t];
  }
  if (!c.length) return 0;
  const p: InvestorPlace = { c, y: start ? d.year : year, ...(span != null ? { e: (start ? d.year : year) + span } : {}), ...(h ? { h } : {}) };
  if (!start) {
    const names = c.map((id) => nameOf(g, id)).join(', ');
    const where = free && !hist.includes(c[0]) ? ` Diesmal trifft es ${names}.` : ` Neuer Eigentümer: ${names}.`;
    pushMessage(g.messages, makeMessage({
      date: g.calendar.currentDate, category: 'milestone', from: 'Fußball-Chronik', subject: 'Neues Geld im Weltfußball',
      shortText: `${d.label}.${where}`, bodyText: `${d.label}.${where} Mit dem neuen Geld kann der Verein deutlich höhere Gehälter und Ablösen zahlen – Stars wechseln eher dorthin.`, actionRequired: false,
    }));
  }
  return p;
}

/**
 * Saisonwechsel bzw. Spielstart (`start`): fällige Investoren platzieren. `year` = Startjahr der Saison.
 * Spielstart: alle bis dahin eingestiegenen (noch aktiven) wie in echt, Investoren nach dem Startjahr später.
 */
export function investorSeason(g: Game, year: number, start = false): void {
  if (!g.world || !g.euroClubs) return;
  // Älterer Spielstand ohne Investoren: beim ersten Saisonwechsel wie ein Spielstart (Einstiege bis dahin wie in echt).
  if (!investState(g)) start = true;
  const st = stateOf(g);
  for (const d of INVESTORS) {
    if (st.a[d.id] !== undefined) continue;
    if (start ? d.year > year : d.year !== year) {
      if (!start && d.year < year) st.a[d.id] = 0; // verpasst (alter Spielstand): nicht nachholen
      continue;
    }
    if (start && d.to != null && d.to < year) { st.a[d.id] = 0; continue; }
    st.a[d.id] = place(g, d, year, start);
  }
}

/** Weltvereine mit Investor: Größe und Stärke steigen (nach advanceWorldSeason; Übersee-Vereine über overseasStrength). */
export function investorWorld(g: Game, year: number): void {
  const st = investState(g), w = g.world, euro = g.euroClubs;
  if (!st || !w || !euro) return;
  for (const p of Object.values(st.a)) {
    if (!p || !activeAt(p, year)) continue;
    for (const id of p.c) {
      const m = w.meta[id], e = euro[id];
      if (!m || !e || id.startsWith('w_ct_')) continue;
      const k = investorMult(g, id, year) - 1;
      m.home = Math.max(m.home, clamp(0.85 + k * 0.05, 0, 0.97));
      m.size = clamp(m.size + (0.95 - m.size) * 0.3, 0, 1);
      e.strength = Math.round(clamp(e.strength + k * 0.8, 40, 86));
    }
    for (const id of p.c) { const s = g.simClubs?.[id]; if (s && id !== g.managedClubId) s.strength = Math.round(clamp(s.strength + (investorMult(g, id, year) - 1) * 1.2, 38, 90)); }
  }
}

/** Saisonstart (vor dem KI-Haushalt): volle KI-Vereine mit Investor bekommen Geld (Anteil des Liga-Medianumsatzes) und Ruf. */
export function investorHomeMoney(g: Game, year: number, date: string): void {
  const st = investState(g);
  if (!st) return;
  const ids = new Set(Object.values(st.a).flatMap((p) => (p && activeAt(p, year) ? p.c : [])));
  const league = Object.values(g.clubs).filter(isLeagueClub);
  const mine = league.filter((c) => ids.has(c.id) && c.id !== g.managedClubId);
  if (!mine.length) return;
  const tier = playerLevel(g);
  const revs = league.map((c) => lastRevenue(c, year, tier)).sort((a, b) => a - b);
  const med = revs[revs.length >> 1] ?? 0;
  for (const c of mine) {
    const k = investorMult(g, c.id, year) - 1;
    const amount = Math.round(med * 0.6 * k);
    if (amount > 0) book(c.finances, date, amount, 'other', 'Investor: Kapitalerhöhung', false);
    c.reputation = Math.round(clamp((c.reputation ?? 60) + 2 * k, 20, 92));
  }
}

/** Anzeige (Wiki/Statistik): aktive Investoren im Jahr mit Vereinsnamen. */
export function activeInvestors(g: Game, year: number): { id: string; label: string; clubs: string[]; since: number }[] {
  const st = investState(g);
  if (!st) return [];
  return INVESTORS.flatMap((d) => { const p = st.a[d.id]; return p && activeAt(p, year) ? [{ id: d.id, label: d.label, clubs: p.c.map((id) => nameOf(g, id)), since: p.y }] : []; });
}
