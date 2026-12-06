// =============================================================================
// Heimatpokal im Modus des Heimatlandes (Wunsch Pascal 12/2026: „Landespokale sind individuell
// pro Land unterschiedlich“). Format aus data/nationalCups (`homeCup`): Feldgröße (höchstens
// `CUP_FIELD_CAP`), beteiligte Ebenen, Amateure, Gesetzte mit spätem Einstieg, Hin- und Rückspiel.
//
// Feld: alle Vereine der beteiligten Ebenen (volle Vereine der eigenen Liga + Sim-Vereine der
// übrigen Ligen), dazu Amateure (erzeugte Amateurvereine, tiefere Ligen, Vereins-Pool) im Anteil
// des echten Wettbewerbs. Ohne Gesetzte eine Zweierpotenz (keine Freilose), mit Gesetzten so viele
// Ungesetzte, dass beim Einstieg genau die Runde voll wird. Spiele ohne zwei volle Vereine laufen
// im Schnellmodell (game/homeCupPlay.ts), gegen den eigenen Verein wird ein Gastverein angelegt.
// =============================================================================
import { CUP_FIELD_CAP, homeCup, homeCupCountry, isTwoLegged, type CupFormat } from '../data/nationalCups';
import { cupField } from '../engine/worldReserves';
import { createCup } from '../engine/cup';
import { isPoolClub } from './clubPool';
import { clubStrength, scheduleDraws } from './cupDraw';
import { addCupCalendarEvents } from './competitions';
import type { CupState } from '../types';
import type { Game } from './state';

export interface HomeCupField { pros: string[]; amateurs: string[]; seeded: string[]; seedRound?: number; fmt: CupFormat }

const level = (tier: number) => tier % 100;
const pow2Below = (n: number) => { let p = 1; while (p * 2 <= n) p *= 2; return p; };

/**
 * Teilnehmerfeld des Heimatpokals. `full` = volle Vereine der Spielerliga (Reihenfolge der Tabelle),
 * `amFull` = erzeugte Amateurvereine mit Kader (zuerst verwendet).
 */
export function homeCupField(g: Game, year: number, full: string[], amFull: string[]): HomeCupField {
  const key = homeCupCountry();
  const base = homeCup(year);
  // Land ohne Pokal in dieser Zeit: das Spiel braucht trotzdem einen – kleines Feld der 1. Liga.
  const fmt: CupFormat = base.held ? base : { ...base, held: true, teams: 32, tiers: 1, amateurs: true, seeds: null, two: null };
  const ddr = !!g.ddrHome;
  const home = (t: number) => (ddr ? t >= 100 && t < 200 : t < 100);
  const pd = g.leagues.playerDivision;
  const byLevel = new Map<number, string[]>();
  const add = (t: number, ids: string[]) => { if (!home(t)) return; const l = level(t); byLevel.set(l, [...(byLevel.get(l) ?? []), ...ids]); };
  add(pd.tier, full);
  for (const d of g.leagues.otherDivisions) add(d.tier, d.clubIds);
  const str = (id: string) => clubStrength(g, id);
  const levels = [...byLevel.keys()].sort((a, b) => a - b);
  const pros: string[] = [];
  for (const l of levels) {
    if (l > fmt.tiers) continue;
    const ids = byLevel.get(l)!;
    pros.push(...(l === 1 ? ids : [...ids].sort((a, b) => str(b) - str(a))));
  }
  const taken = new Set(pros);
  const amPool: string[] = [];
  if (fmt.amateurs) {
    for (const id of amFull) if (!taken.has(id)) { amPool.push(id); taken.add(id); }
    const rest: string[] = [];
    for (const l of levels) if (l > fmt.tiers) rest.push(...byLevel.get(l)!.filter((id) => !taken.has(id)));
    for (const s of Object.values(g.simClubs ?? {})) if (isPoolClub(s) && home(s.tier) && !taken.has(s.id) && !rest.includes(s.id)) rest.push(s.id);
    amPool.push(...rest.sort((a, b) => str(b) - str(a)));
  }
  const okPros = new Set(cupField(key, year, pros)); // B-Teams nur nach Landesregel (engine/worldReserves.ts)
  const prosOk = pros.filter((id) => okPros.has(id));
  const cap = Math.max(4, Math.min(CUP_FIELD_CAP, fmt.teams));
  // Anteil der Amateure wie im echten Wettbewerb (Feld minus Vereine der beteiligten Ebenen).
  const share = fmt.amateurs ? Math.max(0.2, Math.min(0.6, (fmt.teams - prosOk.length) / Math.max(1, fmt.teams))) : 0;
  const t1 = (byLevel.get(1) ?? []).length;
  const pick = (proList: string[], size: number): { pros: string[]; ams: string[] } => {
    // Die 1. Liga ist immer ganz dabei (soweit das Feld reicht), danach Amateure im Anteil.
    let amN = Math.min(amPool.length, Math.round(size * share), Math.max(0, size - Math.min(size, t1, proList.length)));
    const proN = Math.min(proList.length, size - amN);
    if (proN + amN < size) amN = Math.min(amPool.length, size - proN);
    return { pros: proList.slice(0, proN), ams: amPool.slice(0, amN) };
  };
  const mid = g.managedClubId;
  const ensureOwn = (f: { pros: string[]; ams: string[] }, seeded: string[]) => {
    if (seeded.includes(mid) || f.pros.includes(mid) || f.ams.includes(mid)) return;
    const list = f.pros.length ? f.pros : f.ams;
    list[list.length - 1] = mid;
  };
  // Gesetzte mit spätem Einstieg (z. B. Italien: die besten acht ab dem Achtelfinale).
  if (fmt.seeds && fmt.seeds[0] >= 1) {
    const [S, r] = fmt.seeds;
    const top = (byLevel.get(1) ?? []).filter((id) => okPros.has(id));
    const m = 2 ** (r + 1) - S;
    if (m >= 1 && top.length > S) {
      const seeded = [...top].sort((a, b) => str(b) - str(a)).slice(0, S);
      const restPros = prosOk.filter((id) => !seeded.includes(id));
      let u = m;
      while (u * 2 <= Math.min(cap - S, restPros.length + amPool.length)) u *= 2;
      if (u > m) {
        const f = pick(restPros, u);
        if (f.pros.length + f.ams.length === u) {
          ensureOwn(f, seeded);
          return { pros: [...seeded, ...f.pros], amateurs: f.ams, seeded, seedRound: r, fmt };
        }
      }
    }
  }
  const n = Math.max(2, pow2Below(Math.min(cap, prosOk.length + amPool.length)));
  const f = pick(prosOk, n);
  ensureOwn(f, []);
  return { pros: f.pros, amateurs: f.ams, seeded: [], fmt };
}

/** Pokal anlegen (Feld, Termine, Kalender, Ziehungstermine) im Modus des Heimatlandes. */
export function createHomeCup(
  g: Game, year: number, full: string[], amFull: string[],
  leagueDates: Set<string>, seed: number, earliest: string, euroWeeks?: Set<string>,
): CupState {
  const f = homeCupField(g, year, full, amFull);
  const cup = createCup(f.pros, f.amateurs, leagueDates, seed, earliest, g.managedClubId, true, euroWeeks, {
    seeded: f.seeded, seedRound: f.seedRound, twoLegs: (ri, total) => isTwoLegged(f.fmt, ri, total),
  });
  addCupCalendarEvents(g.calendar, cup, leagueDates, euroWeeks);
  // Auslosung erst am historischen Termin (game/cupDraw.ts).
  scheduleDraws(cup, 'cup', g.calendar);
  return cup;
}

/**
 * Spielstart: Den vorläufig angelegten Pokal (noch nichts gelost) durch den Pokal im Modus des
 * Landes ersetzen – erst jetzt stehen Pool und tiefere Ligen fest.
 */
export function rebuildHomeCup(g: Game, full: string[], amFull: string[], leagueDates: Set<string>, seed: number, euroWeeks?: Set<string>): void {
  if (!g.cup || g.cup.rounds.some((r) => r.drawn)) return;
  g.calendar.events = g.calendar.events.filter((e) => !(e.type === 'cup_matchday' || (e.type === 'cup_draw' && !e.euroComp)));
  const year = Number(g.cup.season.slice(0, 4));
  g.cup = createHomeCup(g, year, full, amFull, leagueDates, seed, g.calendar.seasonStartDate, euroWeeks);
}
