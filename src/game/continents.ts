// =============================================================================
// KONTINENTE AUSSERHALB EUROPAS – leichte Hintergrund-Simulation (Wunsch Pascal).
// -----------------------------------------------------------------------------
// Ziel: Teilnehmer für Weltpokal/Klub-WM (game/intercontinental.ts) mit minimaler
// Rechenzeit und minimalem Speicher.
//   • Saisonergebnis je Land = Endtabelle der Weltliga (game/overseasLeagues.ts, alle Länder
//     außerhalb Europas mit 1. Liga); ohne Tabelle (Spielstart) gewichtete Ziehung nach Stärke.
//     Gespeichert die ersten Plätze als Zeichenkette je Jahr (Kontinentalvereine als Index,
//     Städtevereine als Kürzel).
//   • Kontinentalpokal je Kontinent im Modus der Epoche (data/world/continents/cupFormats.ts,
//     Ablauf game/continentalCup.ts: Qualifikation, Gruppen, K.-o.), historische Lenkung über
//     die echten Sieger (Option „Historische Entwicklung der Vereine“: Aus/Historisch/Streng).
// Zeitachse (Kalenderjahre wie in Südamerika/Afrika/Asien): beim Saisonwechsel in
// die Saison y/y+1 wird die Meisterschaft des Jahres y−1 und der Kontinentalpokal
// des Jahres y ausgespielt (dessen Sieger spielt im Dezember y den Weltpokal).
// Optionales Feld `game.continents`; fehlt es (alte Spielstände), wird es beim Laden
// bzw. am nächsten Saisonwechsel angelegt (`ensureContinents`).
// =============================================================================
import type { Game } from './state';
import { seasonStartYear } from '../data/timeline';
import { hashStr, mulberry32 } from '../engine/leagues';
import {
  CONTINENTS, CONTINENT_KEYS, CT_BY_CC, CT_COUNTRIES, ctClub, ctClubActive, ctConfOf, ctLeagueActive, ctSlots, ctStrength, cupEraOf,
  SECOND_CUPS, SECOND_CUP_BY_ID, secondCupEraOf, type ContinentKey, type CtClub, type CtCountry, type CtCupEra,
} from '../data/world/continents';
import { CT_STEER } from '../data/world/continents/intercontinental';
import { AS_WEST } from '../data/world/continents/cupFormats';
import { LEAGUE_BY_CC, LEAGUE_DEFS, leagueClubsOf, leagueCtCountry, leagueDefActive, type LeagueDef } from '../data/world/leagues';
import { ctGoals, cupDropouts, cupTeamIds, playContinentalCup, type CtCupRecord } from './continentalCup';

export { ctGoals, cupTeamIds, type CtCupRecord };
export interface ContinentsState {
  v: 1;
  /** Zuletzt ausgespielter Kontinentalpokal (Jahr). */
  y: number;
  /** Platzierungen je Jahr: „bra:3.0.5.1|arg:…“ (Index der Vereine in den Daten, die ersten vier). */
  nat: Record<number, string>;
  cups: Record<number, Partial<Record<ContinentKey, CtCupRecord>>>;
  /** Weitere Kontinentalpokale (Pokalsieger-/Zweitwettbewerbe, data/world/continents/secondCups.ts) je Jahr und ID; fehlt in alten Ständen. */
  c2?: Record<number, Record<string, CtCupRecord>>;
}
type G = Game & { continents?: ContinentsState };

/** Baum-Details nur für die letzten Jahre (danach Sieger/Finale). */
const DETAIL_YEARS = 8;

export function continentsState(g: Game): ContinentsState | undefined { return (g as G).continents; }

// -----------------------------------------------------------------------------
// Stärke
// -----------------------------------------------------------------------------
const formOf = (id: string, year: number) => (mulberry32(hashStr(`ctf|${id}|${year}`))() - 0.5) * 4;

/** Stärke eines Kontinentalvereins im Jahr inkl. Saisonform (±2, fest). */
export function ctStrengthAt(id: string, year: number): number {
  const r = ctClub(id);
  return r ? ctStrength(r.club, year) + formOf(id, year) : 60;
}
/** Stärke im Spielstand: Übersee-Vereine mit Liga (game/overseasLeagues.ts) inkl. Investor-Zuschlag, sonst die Daten. */
export function ctStrengthIn(g: Game, id: string, year: number): number {
  const e = g.euroClubs?.[id];
  return e && g.world?.countries[e.country]?.ovs ? e.strength + formOf(id, year) : ctStrengthAt(id, year);
}
/** Stärke für Auslosungen/Schnellsimulation (game/cupDraw.ts `clubStrength`). */
export function continentalStrength(g: Game, id: string): number {
  return ctStrengthIn(g, id, seasonStartYear(g.season));
}

// -----------------------------------------------------------------------------
// Meisterschaft je Land (gewichtete Ziehung)
// -----------------------------------------------------------------------------
function gauss(r: () => number): number { return Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(2 * Math.PI * r()); }

/** Länder außerhalb Europas mit Liga (Kontinentaldaten zuerst, dann data/world/leagues), je Land einmal. */
interface CupLand { cc: string; key: string; ct?: CtCountry; def?: LeagueDef; country: CtCountry }
let LANDS: CupLand[] | null = null;
function lands(): CupLand[] {
  if (LANDS) return LANDS;
  const out: CupLand[] = CT_COUNTRIES.map((c) => ({ cc: c.cc, key: c.key, ct: c, def: LEAGUE_DEFS.find((d) => d.cc === c.cc), country: c }));
  for (const d of LEAGUE_DEFS) {
    if (d.conf === 'eu' || CT_BY_CC[d.cc]) continue;
    const country = leagueCtCountry(d);
    if (country) out.push({ cc: d.cc, key: d.key, def: d, country });
  }
  return (LANDS = out);
}
const landConf = (l: CupLand, year: number): ContinentKey => ctConfOf(l.country, year);
const landActive = (l: CupLand, year: number): boolean => (l.ct ? ctLeagueActive(l.ct, year) : !!l.def && leagueDefActive(l.def, year));

/** Vereine eines Landes für die Ziehung (ohne Tabelle). */
const landClubs = (l: CupLand): CtClub[] => (l.def ? leagueClubsOf(l.def) : l.ct!.clubs);

function rankLand(l: CupLand, year: number, n: number): string[] {
  const r = mulberry32(hashStr(`ctn|${l.cc}|${year}`));
  return landClubs(l)
    .map((cl) => ({ id: `w_ct_${l.cc}_${cl.key}`, on: ctClubActive(cl, year) && ctStrength(cl, year) > 0, v: ctStrength(cl, year) + formOf(`w_ct_${l.cc}_${cl.key}`, year) + gauss(r) * 2.6 }))
    .filter((x) => x.on)
    .sort((a, b) => b.v - a.v)
    .slice(0, n)
    .map((x) => x.id);
}

/** Städtevereine eines Landes (Index = Kürzel „s<n>“; Städte werden nur hinten angehängt). */
const fillersOf = (cc: string): CtClub[] => {
  const d = LEAGUE_BY_CC[cc];
  return d ? leagueClubsOf(d).slice(CT_BY_CC[cc]?.clubs.length ?? 0) : [];
};
/** Kürzel in der Zeichenkette: Kontinentalverein = Index, Städteverein = „s“ + Index, sonst das Vereinskürzel. */
function tokenOf(cc: string, id: string): string {
  const ref = ctClub(id);
  if (ref && ref.idx >= 0 && ref.cc === cc) return String(ref.idx);
  const key = id.slice(`w_ct_${cc}_`.length);
  const i = fillersOf(cc).findIndex((cl) => cl.key === key);
  return i >= 0 ? `s${i}` : key;
}
function idOfToken(cc: string, tok: string): string | undefined {
  if (/^\d+$/.test(tok)) { const c = CT_BY_CC[cc]?.clubs[Number(tok)]; return c ? `w_ct_${cc}_${c.key}` : undefined; }
  if (/^s\d+$/.test(tok)) { const c = fillersOf(cc)[Number(tok.slice(1))]; return c ? `w_ct_${cc}_${c.key}` : undefined; }
  return tok ? `w_ct_${cc}_${tok}` : undefined;
}

/** Plätze, die im Kontinentalpokal des Folgejahres zählen (mindestens vier, für die Anzeige). */
function keepOf(l: CupLand, year: number): number {
  const conf = landConf(l, year + 1);
  const era = cupEraOf(conf, year + 1);
  let n = (era ? slotsOf(era, l, year + 1) : 0) + 1;
  // Weitere Kontinentalpokale: Plätze hinter dem Meisterpokal (Pokalsieger = Ziehung unter den nächsten vier).
  for (const c of SECOND_CUPS) {
    const e = secondCupEraOf(c.id, year + 1);
    if (!e || (e.entry !== 'next' && e.entry !== 'cup')) continue;
    const m = c.k === conf ? slotsOf(e, l, year + 1) : e.guest?.[l.cc] ?? 0;
    if (m > 0) n += m + (e.entry === 'cup' ? 3 : 0);
  }
  return Math.min(12, Math.max(4, n));
}

function playNational(g: Game, st: ContinentsState, year: number): void {
  if (st.nat[year] != null) return;
  const parts: string[] = [];
  const label = `${year}/${String((year + 1) % 100).padStart(2, '0')}`;
  const tables = g.world?.history.find((h) => h.season === label)?.tables;
  for (const l of lands()) {
    if (!landActive(l, year)) continue;
    const n = keepOf(l, year);
    // Weltliga mit Spieltagen (game/overseasLeagues.ts): Endtabelle der Saison year/year+1 (Kalenderjahr-Ligen: Jahr year).
    const wc = g.world?.countries[l.key];
    const table = wc?.ovs === l.cc ? tables?.[l.key] : undefined;
    const ids = table?.length ? table.slice(0, n) : rankLand(l, year, n);
    if (ids.length) parts.push(`${l.cc}:${ids.map((id) => tokenOf(l.cc, id)).join('.')}`);
  }
  st.nat[year] = parts.join('|');
}

/** Platzierung (Vereins-IDs, die ersten Plätze) eines Landes im Jahr; leer = keine Liga/kein Datum. */
export function nationalRanking(g: Game, cc: string, year: number): string[] {
  const s = continentsState(g)?.nat[year];
  if (!s) return [];
  const head = `${cc}:`;
  const at = s.startsWith(head) ? 0 : s.indexOf(`|${head}`) + 1;
  if (at === 0 && !s.startsWith(head)) return [];
  const end = s.indexOf('|', at);
  return s.slice(at + cc.length + 1, end < 0 ? undefined : end).split('.').filter(Boolean).map((x) => idOfToken(cc, x)).filter((x): x is string => !!x);
}
export const nationalChampion = (g: Game, cc: string, year: number): string | undefined => nationalRanking(g, cc, year)[0];

/** Jahre mit gespeicherter Meisterschaft (absteigend). */
export function nationalYears(g: Game): number[] {
  return Object.keys(continentsState(g)?.nat ?? {}).map(Number).sort((a, b) => b - a);
}

// -----------------------------------------------------------------------------
// Kontinentalpokal (Modus je Epoche, game/continentalCup.ts)
// -----------------------------------------------------------------------------
function steerBonus(g: Game): number { return CT_STEER[g.historyMode ?? 'off'] ?? 0; }

/** Startplätze eines Landes in der Epoche (Südafrika erst nach der Isolation). */
function slotsOf(era: CtCupEra, l: CupLand, year: number): number {
  if (l.ct?.cupFrom && year < l.ct.cupFrom) return 0;
  if (!era.slots) return l.ct ? ctSlots(l.ct, year) : 1;
  return era.slots.c?.[l.cc] ?? era.slots.d;
}

const isActiveClub = (id: string, year: number): boolean => { const c = ctClub(id); return !!c && ctClubActive(c.club, year); };

function fieldFor(g: Game, st: ContinentsState, k: ContinentKey, year: number, era: CtCupEra): { field: string[]; late?: string } {
  const steerId = CONTINENTS[k].winners[year];
  const champs = new Set<string>();
  const ids: string[] = [];
  for (const l of lands()) {
    const own = landConf(l, year) === k;
    const n = own ? slotsOf(era, l, year) : era.guest?.[l.cc] ?? 0;
    if (n <= 0) continue;
    const rk = nationalRanking(g, l.cc, year - 1).slice(0, n);
    if (rk[0]) champs.add(rk[0]);
    ids.push(...rk);
  }
  // Titelverteidiger: steigt später ein (Modus) oder bekommt einen Platz im Feld.
  let holder = st.cups[year - 1]?.[k]?.w;
  if (holder && !isActiveClub(holder, year)) holder = undefined;
  const lateHolder = !!era.holder && !!holder;
  if (lateHolder && ids.includes(holder!)) ids.splice(ids.indexOf(holder!), 1);
  if (holder && !lateHolder && !ids.includes(holder)) ids.push(holder);
  // Historische Lenkung: der echte Sieger des Jahres ist dabei (statt des schwächsten seines Landes).
  if (steerBonus(g) > 0 && steerId && steerId !== holder && !ids.includes(steerId) && isActiveClub(steerId, year)) {
    const cc = ctClub(steerId)!.cc;
    const same = ids.filter((id) => ctClub(id)?.cc === cc && !champs.has(id));
    const out = same.reduce<string | null>((m, id) => (!m || ctStrengthIn(g, id, year) < ctStrengthIn(g, m, year) ? id : m), null);
    if (out) ids.splice(ids.indexOf(out), 1);
    ids.push(steerId);
  }
  // Meister zuerst, dann nach Stärke; Titelverteidiger und gelenkter Sieger immer im Feld.
  const must = new Set([holder, steerId].filter((x): x is string => !!x));
  ids.sort((a, b) => Number(must.has(b)) - Number(must.has(a)) || Number(champs.has(b)) - Number(champs.has(a)) || ctStrengthIn(g, b, year) - ctStrengthIn(g, a, year));
  const size = era.size - (lateHolder ? 1 : 0);
  return { field: ids.slice(0, size), late: lateHolder ? holder : undefined };
}

function playCup(g: Game, st: ContinentsState, k: ContinentKey, year: number): void {
  const era = cupEraOf(k, year);
  if (!era || st.cups[year]?.[k]) return;
  const { field, late } = fieldFor(g, st, k, year, era);
  const steer = CONTINENTS[k].winners[year];
  const bonus = steerBonus(g);
  const rec = playContinentalCup({
    era, year, field, late,
    str: (id) => ctStrengthIn(g, id, year) + (id === steer ? bonus : 0),
    country: (id) => ctClub(id)?.cc ?? '',
    zone: (id) => (AS_WEST.has(ctClub(id)?.cc ?? '') ? 0 : 1),
    r: mulberry32(hashStr(`ctc|${k}|${year}`)),
  });
  if (rec) (st.cups[year] ??= {})[k] = rec;
}

// -----------------------------------------------------------------------------
// Weitere Kontinentalpokale (Pokalsieger-/Zweitwettbewerbe, data/world/continents/secondCups.ts)
// -----------------------------------------------------------------------------
/** Feld eines weiteren Kontinentalpokals: nach `entry` aus den Platzierungen, ohne die Teams des Meisterpokals. */
function secondFieldFor(g: Game, st: ContinentsState, id: string, year: number, era: CtCupEra): string[] {
  const def = SECOND_CUP_BY_ID[id];
  const k = def.k;
  const main = st.cups[year]?.[k];
  const taken = new Set(main ? cupTeamIds(main) : []);
  const firsts = new Set<string>();
  const ids: string[] = [];
  const add = (x: string | undefined) => { if (x && !taken.has(x) && !ids.includes(x) && isActiveClub(x, year)) ids.push(x); };
  if (era.entry === 'former') {
    for (const w of continentalWinners(g, k)) if (w.year < year) add(w.w);
  } else {
    for (const l of lands()) {
      const n = landConf(l, year) === k ? slotsOf(era, l, year) : era.guest?.[l.cc] ?? 0;
      if (n <= 0) continue;
      let pool: string[];
      if (era.entry === 'big') {
        pool = landClubs(l).map((cl) => `w_ct_${l.cc}_${cl.key}`).filter((x) => isActiveClub(x, year))
          .sort((a, b) => ctStrengthIn(g, b, year) - ctStrengthIn(g, a, year));
      } else {
        pool = nationalRanking(g, l.cc, year - 1).filter((x) => !taken.has(x));
        if (era.entry === 'cup' && pool.length > 1) {
          // Pokalsieger: der echte Sieger des Landespokals der Vorsaison (game/worldCups.ts, Modus je Land:
          // data/nationalCups); hatte das Land keinen Pokal oder spielt der Sieger schon im Meisterpokal,
          // feste Ziehung unter den nächsten vier (Gewichte 4/3/2/1), dann die übrigen Plätze.
          const label = `${year - 1}/${String(year % 100).padStart(2, '0')}`;
          const won = g.world?.history.find((h) => h.season === label)?.cupWinners?.[l.key];
          const r = mulberry32(hashStr(`ctp|${id}|${l.cc}|${year}`))() * 10;
          const i = r < 4 ? 0 : r < 7 ? 1 : r < 9 ? 2 : 3;
          const pick = won && !taken.has(won) && isActiveClub(won, year) ? won : pool[Math.min(i, pool.length - 1)];
          pool = [pick, ...pool.filter((x) => x !== pick)];
        }
      }
      const before = ids.length;
      for (const x of pool) { if (ids.length - before >= n) break; add(x); }
      if (ids[before]) firsts.add(ids[before]);
    }
  }
  for (const x of cupDropouts(main, era.drop, (id) => ctStrengthIn(g, id, year))) if (!ids.includes(x)) ids.push(x);
  // Historische Lenkung: der echte Sieger ist dabei, falls er nicht im Meisterpokal spielt.
  const steer = def.winners[year] ? `w_ct_${def.winners[year]}` : undefined;
  if (steerBonus(g) > 0 && steer && !taken.has(steer)) add(steer);
  const must = new Set(steer ? [steer] : []);
  ids.sort((a, b) => Number(must.has(b)) - Number(must.has(a)) || Number(firsts.has(b)) - Number(firsts.has(a)) || ctStrengthIn(g, b, year) - ctStrengthIn(g, a, year));
  return ids.slice(0, era.size);
}

function playSecondCups(g: Game, st: ContinentsState, year: number): void {
  for (const c of SECOND_CUPS) {
    const era = secondCupEraOf(c.id, year);
    if (!era || st.c2?.[year]?.[c.id]) continue;
    const field = secondFieldFor(g, st, c.id, year, era);
    const steer = c.winners[year] ? `w_ct_${c.winners[year]}` : undefined;
    const bonus = steerBonus(g);
    const rec = playContinentalCup({
      era, year, field,
      str: (id) => ctStrengthIn(g, id, year) + (id === steer ? bonus : 0),
      country: (id) => ctClub(id)?.cc ?? '',
      zone: (id) => (AS_WEST.has(ctClub(id)?.cc ?? '') ? 0 : 1),
      r: mulberry32(hashStr(`ct2|${c.id}|${year}`)),
    });
    if (rec) ((st.c2 ??= {})[year] ??= {})[c.id] = rec;
  }
}

export function secondCupRecord(g: Game, id: string, year: number): CtCupRecord | undefined {
  return continentsState(g)?.c2?.[year]?.[id];
}
/** Siegerliste eines weiteren Kontinentalpokals (nur gespielte Jahre: alle beginnen nach 1975 bzw. im Startjahr). */
export function secondCupWinners(g: Game, id: string): { year: number; w: string; ru?: string; sc?: string }[] {
  const out: { year: number; w: string; ru?: string; sc?: string }[] = [];
  for (const [y, c] of Object.entries(continentsState(g)?.c2 ?? {})) { const x = c[id]; if (x) out.push({ year: Number(y), w: x.w, ru: x.ru, sc: x.sc }); }
  return out.sort((a, b) => b.year - a.year);
}

/** Sieger des Kontinentalpokals (Spiel bzw. vor dem Spielstart die echten Sieger). */
export function continentalWinner(g: Game, k: ContinentKey, year: number): string | undefined {
  return continentsState(g)?.cups[year]?.[k]?.w;
}
export function continentalRecord(g: Game, k: ContinentKey, year: number): CtCupRecord | undefined {
  return continentsState(g)?.cups[year]?.[k];
}

/** Siegerliste eines Kontinents: gespielte Jahre, davor die echten Sieger (`pre`). */
export function continentalWinners(g: Game, k: ContinentKey): { year: number; w: string; ru?: string; sc?: string; pre?: boolean }[] {
  const st = continentsState(g);
  const out = new Map<number, { year: number; w: string; ru?: string; sc?: string; pre?: boolean }>();
  const first = st ? Math.min(...Object.keys(st.cups).map(Number), st.y + 1) : 9999;
  for (const [y, id] of Object.entries(CONTINENTS[k].winners)) if (Number(y) < first) out.set(Number(y), { year: Number(y), w: id, pre: true });
  for (const [y, c] of Object.entries(st?.cups ?? {})) { const x = c[k]; if (x) out.set(Number(y), { year: Number(y), w: x.w, ru: x.ru, sc: x.sc }); }
  return [...out.values()].sort((a, b) => b.year - a.year);
}

// -----------------------------------------------------------------------------
// Ablauf
// -----------------------------------------------------------------------------
/** Ein Jahr fortschreiben: Meisterschaft y−1, Kontinentalpokale y. */
function step(g: Game, st: ContinentsState, year: number): void {
  playNational(g, st, year - 2);
  playNational(g, st, year - 1);
  for (const k of CONTINENT_KEYS) playCup(g, st, k, year);
  playSecondCups(g, st, year);
  st.y = year;
}

function prune(st: ContinentsState): void {
  // Ältere Meisterschaften: nur noch der Meister je Land.
  // Ältere Meisterschaften: nach 3 Jahren nur noch die Länder der Kontinentaldaten (Länderprofil) mit
  // den ersten vier, nach 20 Jahren nur deren Meister. Die übrigen Länder führt die Welt-Historie.
  for (const y of Object.keys(st.nat).map(Number)) {
    const keep = y < st.y - 20 ? 1 : y < st.y - 3 ? 4 : 0;
    if (!keep) continue;
    const parts = st.nat[y].split('|').filter((p) => CT_BY_CC[p.slice(0, p.indexOf(':'))]).map((p) => p.split('.').slice(0, keep).join('.'));
    st.nat[y] = parts.join('|');
  }
  for (const y of Object.keys(st.cups).map(Number)) {
    if (y > st.y - DETAIL_YEARS) continue;
    for (const rec of Object.values(st.cups[y])) if (rec) { delete rec.t; delete rec.r; delete rec.q; delete rec.g; delete rec.g2; }
  }
  for (const y of Object.keys(st.c2 ?? {}).map(Number)) {
    if (y > st.y - DETAIL_YEARS) continue;
    for (const rec of Object.values(st.c2![y])) { delete rec.t; delete rec.r; delete rec.q; delete rec.g; delete rec.g2; }
  }
}

/**
 * Hintergrund bis zur Saison mit Startjahr `year` fortschreiben (Spielstart, Laden,
 * Saisonwechsel). Idempotent; alte Spielstände holen höchstens die laufende Saison nach.
 */
export function ensureContinents(g: Game, year = seasonStartYear(g.season)): ContinentsState {
  const gg = g as G;
  if (!gg.continents) gg.continents = { v: 1, y: year - 1, nat: {}, cups: {} };
  const st = gg.continents;
  for (let y = Math.max(st.y + 1, year - 3); y <= year; y++) step(g, st, y);
  // Ältere Stände ohne weitere Kontinentalpokale: das laufende Jahr nachholen (idempotent).
  if (!st.c2?.[st.y]) playSecondCups(g, st, st.y);
  prune(st);
  return st;
}

/** Länder eines Kontinents (Anzeige). */
export function countriesOf(k: ContinentKey, year: number): CtCountry[] {
  return CT_COUNTRIES.filter((c) => ctConfOf(c, year) === k);
}
export { CT_BY_CC };
