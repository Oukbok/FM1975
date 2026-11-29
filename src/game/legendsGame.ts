// =============================================================================
// Ausnahmetalente der Fußballgeschichte – stiller Ablauf (keine Nachrichten,
// keine Markierung). Liste: data/legends/ (Datensatz-Feld `legendsV2`),
// Erzeugung: game/legendFactory.ts. Wiki erwähnt nur die Option beim Spielstart.
//
// Wege ins Spiel (je Eintrag fest aus Spielstand-Salz + Kennung):
//  • Deutschland (BRD, nach 1990 auch DDR-Jahrgänge): ab 15 als Jugendspieler
//    beim eingestellten Verein bzw. – ohne Vorgabe – bei einem Verein der
//    Spielerliga, gewichtet nach Ausbildungsqualität (Akademie-Stufe hoch 2,5).
//    Wer 1975 schon 18 ist, steht im Startkader; 15–17-Jährige in der Jugend.
//  • DDR-Jahrgänge vor der Wende: wechseln zum 1.7.1990 als Profi in den Westen.
//  • Ausland (keine vollen Kader außerhalb der Spielerliga): wächst unsichtbar
//    im Heimatland auf und wechselt mit 18–22 (frühreif früher) bzw. – knapp die
//    Hälfte – erst mit 23–27 als Profi zu einem Verein der Spielerliga; 1975
//    bereits 20-Jährige gleich im Startkader. Ziel mild nach Ruf gewichtet, Vereine
//    mit Legenden seltener (Verteilung über die Liga), nie der eigene Verein.
//  • Verein verlässt die Spielerliga (Abstieg): Legenden wechseln vorher still zu
//    einem verbleibenden Verein (sonst gingen sie mit dem Kader verloren).
// Alte Spielstände (ohne `legends2`) bekommen keine Legenden.
// =============================================================================
import { playerLevel } from './state';
import { DDR_OPEN_DATE } from './ddrHome';
import type { Club, Player, Position } from '../types';
import type { Game } from './state';
import { LEGENDS, type LegendDef } from '../data/legends';
import { ageOn, legendPlayerId, makeLegendPro, makeLegendYouth, seededRng } from './legendFactory';
import { natAt } from '../data/nationEras';
import { domesticRulesFor } from '../data/registrationRules';
import { countsAsForeign, isNational, isNonEuropean, matchForeignCap } from '../engine/registration';
import { isLeagueClub } from '../engine/clubEconomy';
import { academyLevelOf } from '../engine/youthAcademy';
import { recordTransfer } from '../engine/history';
import { bookTransfer } from '../engine/finances';
import { economyScale } from '../engine/economy';
import { GROUP_OF } from '../engine/aiManager';
import { legendPotential } from '../engine/talent';

export interface LegendsState {
  on: boolean;
  /** Erschienene bzw. entfallene Einträge: Kennung → Spieler-ID ('-' = entfallen). */
  done: Record<string, string>;
}

const START = '1975-07-01';
const REUNIFY = 1990;

type Route = { kind: 'youth' } | { kind: 'pro'; from: string } | { kind: 'wait' } | { kind: 'skip' };

function salt(g: Game): string { return g.youthSalt ?? '|'; }

/** Vereine mit vollem Kader (Spielerliga), ohne Pokal-Amateure/Auslandsgäste. */
function fullClubs(g: Game): Club[] {
  return Object.values(g.clubs).filter((c) => isLeagueClub(c) && c.playerIds.length >= 11);
}

function pickWeighted(list: Club[], w: (c: Club) => number, rng: () => number): Club | undefined {
  const ws = list.map((c) => Math.max(0.001, w(c)));
  let r = rng() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r <= 0) return list[i]; }
  return list[list.length - 1];
}
export const youthWeight = (c: Club) => Math.pow(academyLevelOf(c), 2.5);
/** Ruf zählt, aber mild: Spitzenvereine (Ruf 85) etwa dreimal so oft wie Mittelklasse (Ruf 55). */
export const proWeight = (c: Club) => 0.5 + Math.max(0, (c.reputation ?? 50) - 45) / 15;
/** Vereine, die schon Ausnahmetalente haben, sind seltener Ziel (Verteilung über die Liga). */
function spread(g: Game, w: (c: Club) => number): (c: Club) => number {
  const ids = legendIds(g);
  const n = new Map<string, number>();
  for (const id of ids) { const p = g.players[id] ?? g.youthPlayers[id]; if (p) n.set(p.clubId, (n.get(p.clubId) ?? 0) + 1); }
  return (c) => w(c) / (1 + 1.5 * (n.get(c.id) ?? 0));
}

const isDomestic = (def: LegendDef) => def.country === 'GER' || (def.country === 'DDR' && Number(def.birth.slice(0, 4)) + 15 >= REUNIFY + 1);

/**
 * Wechselalter eines Auslands-Talents (fest je Spielstand): gut die Hälfte kommt jung
 * (18–22, frühreif früher), die übrigen erst im besten Alter (23–27) – wie die Stars,
 * die früher nach ein paar Jahren in der Heimat in die Bundesliga wechselten.
 */
export function joinAge(def: LegendDef, s: string): number {
  const rng = seededRng(`${def.id}|${s}|join`);
  const late = rng() < 0.45, r = rng();
  if (late) return 23 + Math.floor(r * 5);
  return Math.max(18, Math.min(22, Math.round(20 - def.maturity * 1.5 + (r - 0.5) * 2.4)));
}

/** Weg eines Eintrags an einem 1. Juli. */
export function routeOf(def: LegendDef, date: string, s: string, start: boolean): Route {
  const age = ageOn(def.birth, date);
  // Fest eingestelltes Erscheinungsjahr (Editor): ab dann – jung in die Jugend, sonst als Profi.
  if (def.spawnYear) {
    const year = Number(date.slice(0, 4));
    if (year < def.spawnYear) return { kind: 'wait' };
    if (age > 36) return { kind: 'skip' };
    if (age < 15) return { kind: 'wait' };
    return age < 18 ? { kind: 'youth' } : { kind: 'pro', from: isDomestic(def) ? '' : def.country === 'DDR' ? 'DDR' : 'Ausland' };
  }
  if (age > 34) return { kind: 'skip' };
  if (isDomestic(def)) {
    if (start && age >= 18) return { kind: 'pro', from: '' };
    if (age >= 15 && age <= 19) return { kind: 'youth' };
    return age < 15 ? { kind: 'wait' } : { kind: 'skip' };
  }
  const year = Number(date.slice(0, 4));
  if (def.country === 'DDR') return year >= REUNIFY ? { kind: 'pro', from: 'DDR' } : { kind: 'wait' };
  if (start && age >= 20) return { kind: 'pro', from: 'Ausland' };
  return age >= joinAge(def, s) ? { kind: 'pro', from: 'Ausland' } : { kind: 'wait' };
}

/** DDR-Talent bei DDR-Start: wie ein einheimisches Talent (Startkader ab 18, sonst über die Jugend). */
function ddrRoute(def: LegendDef, date: string, start: boolean): Route {
  const age = ageOn(def.birth, date);
  if (age > 34) return { kind: 'skip' };
  if (start && age >= 18) return { kind: 'pro', from: '' };
  if (age >= 15 && age <= 19) return { kind: 'youth' };
  return age < 15 ? { kind: 'wait' } : { kind: 'skip' };
}

/** Herkunftsverein für die Transferhistorie (Auslandsverein des Landes bzw. DDR-Verein). */
function fromName(g: Game, def: LegendDef, rng: () => number): string {
  if (def.country === 'DDR') {
    const ddr = Object.values(g.simClubs ?? {}).filter((c) => (c as { ddr?: boolean }).ddr || c.id.startsWith('ddr-'));
    if (ddr.length) return ddr[Math.floor(rng() * ddr.length)].name;
  }
  const names: Record<string, string> = { NED: 'Niederlande', FRA: 'Frankreich', ITA: 'Italien', ESP: 'Spanien', ENG: 'England', SCO: 'Schottland', POR: 'Portugal', BEL: 'Belgien', DEN: 'Daenemark', SWE: 'Schweden', POL: 'Polen', CZE: 'Tschechoslowakei', BUL: 'Bulgarien', CRO: 'Jugoslawien', UKR: 'Sowjetunion', RUS: 'Sowjetunion', YUG: 'Jugoslawien', ROU: 'Rumaenien', HUN: 'Ungarn', NIR: 'England', IRL: 'England', AUT: 'Oesterreich', SUI: 'Schweiz', TUR: 'Tuerkei', GRE: 'Griechenland' };
  const land = names[def.country];
  const eu = land ? Object.values(g.euroClubs ?? {}).filter((c) => c.country === land) : [];
  return eu.length ? eu[Math.floor(rng() * eu.length)].name : 'Ausland';
}

/** Schwächster Spieler der Positionsgruppe, der für ein Ausnahmetalent im Startkader geht (Kadergröße bleibt). */
function weakestOf(g: Game, club: Club, pos: Position, skip?: string): Player | undefined {
  const grp = GROUP_OF[pos];
  const cand = club.playerIds.map((id) => g.players[id]).filter((x): x is Player => !!x && x.id !== skip && GROUP_OF[x.naturalPosition] === grp && !legendIds(g).has(x.id));
  cand.sort((a, b) => a.overall - b.overall);
  return cand.length >= 2 ? cand[0] : undefined;
}
/** Schwächsten Spieler derselben Positionsgruppe streichen (nur Startkader: Kadergröße bleibt). */
function dropWeakest(g: Game, club: Club, p: Player): void {
  const w = weakestOf(g, club, p.naturalPosition, p.id);
  if (!w) return;
  club.playerIds = club.playerIds.filter((id) => id !== w.id);
  delete g.players[w.id];
}

/** Saison (Startjahr) zu einem Datum: ab 1. Juli die neue Saison. */
const seasonYearOf = (date: string) => Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) >= 7 ? 0 : 1);

/**
 * Ausländerregel der Saison (data/registrationRules.ts, engine/registration.ts): Darf der
 * Verein den Profi `p` noch aufnehmen, ohne die Regel zu brechen? Gezählt wird der Profikader
 * nach dem Einsetzen (`drop` = Spieler, der beim Startkader dafür geht): höchstens so viele
 * Ausländer wie im Spielberichtsbogen erlaubt, die Grenze für Nicht-Europäer unter Vertrag
 * und – ab 2006 – keine Unterschreitung der Pflichtzahl einheimischer Lizenzspieler.
 */
export function foreignRoom(g: Game, club: Club, p: Player, year: number, drop?: Player): boolean {
  const squad = club.playerIds.map((pid) => g.players[pid]).filter((x): x is Player => !!x && x.id !== drop?.id && x.id !== p.id);
  const r = domesticRulesFor(year);
  const cap = matchForeignCap(year);
  if (cap != null && countsAsForeign(p, year) && squad.filter((x) => countsAsForeign(x, year)).length >= cap) return false;
  if (r.contractNonEurope != null && isNonEuropean(p, year) && squad.filter((x) => isNonEuropean(x, year)).length >= r.contractNonEurope) return false;
  if (r.minNational != null && drop && isNational(drop, year) && !isNational(p, year)
    && squad.filter((x) => isNational(x, year)).length < r.minNational) return false;
  return true;
}

/** Wie `foreignRoom` für ein noch nicht erzeugtes Ausnahmetalent (Neuzugang ohne Stationen im Land). */
export function legendRoom(g: Game, club: Club, def: LegendDef, date: string, s: string, start: boolean): boolean {
  const year = seasonYearOf(date);
  const id = legendPlayerId(def, club.id, s, false, Number(date.slice(0, 4)));
  const nat = def.country === 'DDR' ? 'GER' : natAt(def.country, Number(date.slice(0, 4)), id);
  const probe = { id, nationality: nat, naturalPosition: def.pos, history: { stations: [] } } as unknown as Player;
  return foreignRoom(g, club, probe, year, start ? weakestOf(g, club, def.pos) : undefined);
}

let idCache: { g: Game; n: number; set: Set<string> } | null = null;
/** Zwischenspeicher leeren (game/resetModuleState.ts). */
export function clearLegendCache(): void { idCache = null; }
/** Spieler-IDs aller erschienenen Legenden. */
export function legendIds(g: Game): Set<string> {
  const d = g.legends2?.done ?? {};
  const n = Object.keys(d).length;
  if (idCache && idCache.g === g && idCache.n === n) return idCache.set;
  const set = new Set(Object.values(d).filter((x) => x !== '-'));
  idCache = { g, n, set };
  return set;
}

function spawnOne(g: Game, def: LegendDef, date: string, start: boolean): void {
  const st = g.legends2!;
  const s = salt(g);
  // DDR-Start (game/ddrHome.ts): bis zur Wende sind DDR-Talente Einheimische; alle anderen kommen nicht vor dem Mauerfall.
  const ddrH = !!g.ddrHome;
  if (ddrH && def.country !== 'DDR' && date < DDR_OPEN_DATE) return;
  const route = ddrH && def.country === 'DDR' ? ddrRoute(def, date, start) : routeOf(def, date, s, start);
  if (route.kind === 'wait') return;
  if (route.kind === 'skip') { st.done[def.id] = '-'; return; }
  const rng = seededRng(`${def.id}|${s}|${date}`);
  const clubs = fullClubs(g);
  if (!clubs.length) return;
  const fixed = def.club ? g.clubs[def.club] : undefined;
  const meets = !!fixed && clubs.includes(fixed) && clubMeets(g, fixed, def) && (fixed.id !== g.managedClubId || !!def.ownOk || route.kind === 'youth')
    && (route.kind === 'youth' || legendRoom(g, fixed, def, date, s, start)); // Ausländerregel: sonst ein anderer Verein
  // Bedingung nicht erfüllt + „warten“: bis 23 jedes Jahr neu prüfen, dann zufällig.
  if (def.club && !meets && def.clubIf?.fallback === 'wait' && ageOn(def.birth, date) < 23) return;
  const fixedOk = meets;
  if (route.kind === 'youth') {
    // Vorgegebener Verein spielt (noch) nicht in der Spielerliga: bis 17 warten, dann gewichtet.
    if (def.club && !fixedOk && ageOn(def.birth, date) < 17) return;
    const club = fixedOk ? fixed! : pickWeighted(clubs, spread(g, youthWeight), rng)!;
    const p = makeLegendYouth(def, { clubId: club.id, date, salt: s, academyLevel: academyLevelOf(club) });
    g.youthPlayers[p.id] = p;
    club.youthPlayerIds.push(p.id);
    st.done[def.id] = p.id;
    return;
  }
  // Profi: Startkader bzw. stiller Wechsel nach Deutschland – nie zum eigenen Verein, nur wo die
  // Ausländerregel der Saison noch Platz lässt. Passt kein Verein, kommt er ein Jahr später wieder in Frage.
  const others = clubs.filter((c) => c.id !== g.managedClubId);
  const pool = (others.length ? others : clubs).filter((c) => legendRoom(g, c, def, date, s, start));
  if (!fixedOk && !pool.length) return;
  const club = fixedOk ? fixed! : pickWeighted(pool, spread(g, proWeight), rng)!;
  const p = makeLegendPro(def, { clubId: club.id, date, salt: s }, start ? rng() : rng() * 0.6);
  g.players[p.id] = p;
  club.playerIds.push(p.id);
  st.done[def.id] = p.id;
  if (start) { dropWeakest(g, club, p); return; }
  const year = Number(date.slice(0, 4));
  const fee = Math.max(0, Math.min(club.finances.transferBudget, Math.round(p.contract.transferValue * 0.8 / 5000) * 5000));
  if (fee > 0) { club.finances.transferBudget -= fee; bookTransfer(club, fee, true, p.fullName, date, false); }
  recordTransfer(p, route.from === 'DDR' || route.from === 'Ausland' ? fromName(g, def, rng) : route.from, club.name, Math.round(fee * economyScale(year)), date);
}

/**
 * Alte Spielstände: erschienene Ausnahmetalente bekommen ihre feste Spitze nachgetragen
 * (`development.potCap`, sonst hoben Entfaltung/Spätzünder sie über ihr Potenzial).
 */
export function migrateLegendCaps(g: Game): void {
  const done = g.legends2?.done;
  if (!done) return;
  for (const def of LEGENDS) {
    const pid = done[def.id];
    const p = pid && pid !== '-' ? g.players[pid] ?? g.youthPlayers[pid] : undefined;
    if (p?.development && p.development.potCap == null) p.development.potCap = legendPotential(def.potential);
  }
}

/** Liga-Ebene eines Vereins (1 = oberste Liga des Heimatlandes); unbekannt = 9. */
function tierOf(g: Game, clubId: string): number {
  const L = g.leagues;
  if (g.table.rows.some((r) => r.clubId === clubId)) return playerLevel(g);
  if (L) for (const d of L.otherDivisions) if (d.table?.rows.some((r) => r.clubId === clubId)) return d.tier;
  return 9;
}

/** Bedingungen des Editors für den vorgegebenen Verein (Ansehen, oberste Liga). */
export function clubMeets(g: Game, c: Club, def: LegendDef): boolean {
  const k = def.clubIf;
  if (!k) return true;
  const rep = c.reputation ?? 50;
  if (k.minRep != null && rep < k.minRep) return false;
  if (k.maxRep != null && rep > k.maxRep) return false;
  if (k.tier1 && tierOf(g, c.id) !== 1) return false;
  return true;
}

function spawnDue(g: Game, date: string, start: boolean): void {
  const st = g.legends2;
  if (!st?.on) return;
  for (const def of LEGENDS) if (!st.done[def.id]) spawnOne(g, def, date, start);
}

/** Spielstart: Zustand anlegen und die Jahrgänge bis 1975 einsetzen. */
export function initLegends(g: Game, on: boolean): void {
  g.legends2 = { on, done: {} };
  spawnDue(g, g.calendar?.currentDate?.slice(0, 10) || START, true);
}

/** Täglich (wirksam nur am 1. Juli): neue Jahrgänge und fällige Wechsel. */
export function legendsDaily(g: Game, today: string): void {
  if (!g.legends2?.on || today.slice(5) !== '07-01') return;
  spawnDue(g, today, false);
}

/**
 * Saisonwechsel: Legenden in Vereinen, die die Spielerliga verlassen, wechseln vorher
 * still zu einem verbleibenden Verein (Jugend nach Ausbildungsqualität, Profis nach Ruf).
 * `stay` = Vereine der neuen Spielerliga.
 */
export function rescueLegends(g: Game, stay: Set<string>, date: string): void {
  if (!g.legends2?.on) return;
  const targets = Object.values(g.clubs).filter((c) => stay.has(c.id) && isLeagueClub(c) && c.id !== g.managedClubId);
  if (!targets.length) return;
  for (const pid of legendIds(g)) {
    const youth = g.youthPlayers[pid], pro = g.players[pid];
    const p = youth ?? pro;
    if (!p || stay.has(p.clubId) || !g.clubs[p.clubId] || p.loan) continue;
    const from = g.clubs[p.clubId];
    const rng = seededRng(`${pid}|${salt(g)}|rescue|${date}`);
    // Profis nur zu Vereinen, bei denen die Ausländerregel Platz lässt (sonst wie bisher alle Ziele).
    const roomy = youth ? targets : targets.filter((c) => foreignRoom(g, c, pro!, seasonYearOf(date)));
    const to = pickWeighted(roomy.length ? roomy : targets, spread(g, youth ? youthWeight : proWeight), rng)!;
    if (youth) {
      from.youthPlayerIds = from.youthPlayerIds.filter((id) => id !== pid);
      to.youthPlayerIds.push(pid);
    } else {
      from.playerIds = from.playerIds.filter((id) => id !== pid);
      to.playerIds.push(pid);
      p.shirtNumber = 0;
      recordTransfer(p, from.name, to.name, 0, date);
    }
    p.clubId = to.id;
  }
}
