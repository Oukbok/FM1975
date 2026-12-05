// =============================================================================
// SPIELERBERATER — eigene Personen mit Charakter, Provision und Verhältnis zu dir
// -----------------------------------------------------------------------------
// Wunsch Pascal 12/2026: Berater sind keine anonyme Stimme mehr, sondern
// Personen. Ihr Einfluss wächst über die Epochen (data/agents.ts): 1975 wenige
// Anwälte, in den 80ern Manager, ab 1994 lizenzierte Spielervermittler, nach
// Bosman viele Berater und Agenturen, ab 2010 einige Superberater.
//
// Spielstand: `g.agents` (optional). Der Pool wird einmal je Kalenderjahr
// nachgezogen (`ensureAgents`): Berater gehen in Rente, neue kommen, kleine
// Berater wachsen zu Agenturen und Superberatern. Wer einen Spieler vertritt,
// steht fest (`clients`), sobald der Spieler mit dir zu tun hat; sonst wird es
// deterministisch aus der Spieler-ID gerechnet (kein Speicher je Weltspieler).
// Ob ein Spieler überhaupt einen Berater hat, regelt weiter
// engine/playerWishes.ts `hasAgent`.
//
// Wirkung (nur Rechnung, Werte in `agentTerms`):
// - Forderung: gierige und mächtige Berater eröffnen höher.
// - Provision: Satz der Epoche × Art (Superberater × 1,6) × Gier.
// - Geduld und Bluffs: Druck und Seriosität.
// - Verhältnis zu dir (−100 … +100): gute Beziehung = günstiger und geduldiger,
//   schlechte = teurer; ein Superberater mit zerrüttetem Verhältnis schickt
//   seine Spieler gar nicht erst zu dir (game/transferRefusal.ts).
// Doku: docs/systems/agents.md.
// =============================================================================
import { AGENCY_PATTERNS, AGENT_KINDS, AgentKind, agentEraPower, agentTargets } from '../data/agents';
import { makeName, originNat, pickOrigin } from '../data/origins';
import { yearOf } from '../engine/economy';
import { agentShare, hasAgent } from '../engine/playerWishes';
import { hash01 } from '../engine/transferMarket';
import type { Player } from '../types';
import type { Game } from './state';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Eigener, fester Zufall (verbraucht kein Math.random; Neuladen ergibt denselben Pool). */
function seededRng(key: string): () => number {
  let a = 2166136261;
  for (let i = 0; i < key.length; i++) a = Math.imul(a ^ key.charCodeAt(i), 16777619);
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export interface AgentNote { d: string; delta: number; text: string }

export interface Agent {
  id: string;
  name: string;
  nat: string;
  born: number;
  kind: AgentKind;
  /** Agentur (ab 1994). */
  agency?: string;
  /** Charakter 0–100. */
  gier: number;
  druck: number;
  serioes: number;
  netzwerk: number;
  since: number;
  /** Jahr des Rückzugs (fehlt = aktiv). */
  until?: number;
  /** Nur alte Stände (Teil 1, 12/2026): Verhältnis lag am Berater; `ensureAgents` zieht es in den Schreibtisch des Managers um. */
  rel?: number;
  log?: AgentNote[];
}

/**
 * Alles, was einem menschlichen Manager gehört (Projektregel 12/2026: gebündelt je Manager,
 * Vorbereitung Mehrspieler): Verhältnis zu jedem Berater, Verlauf, gemeinsame Deals,
 * Angebote im laufenden Fenster, Beraterwechsel seiner Spieler.
 */
export interface AgentDesk {
  /** Berater-ID → Verhältnis (−100 … +100). */
  rel: Record<string, number>;
  /** Berater-ID → letzte Ereignisse (neueste zuletzt, höchstens 12). */
  log: Record<string, AgentNote[]>;
  /** Berater-ID → Anzahl gemeinsamer Abschlüsse (Wechsel, Verlängerungen). */
  deals: Record<string, number>;
  /** Angebote im laufenden Transferfenster (game/agentOffers.ts). */
  offers?: { key: string; n: number; pids: string[] };
  /** Spieler-ID → Tag des Beraterwechsels (game/agentTalk.ts). */
  switched?: Record<string, string>;
  /** Spieler-ID → Verhandlungsbonus nach dem Beraterwechsel bis zu diesem Tag. */
  boost?: Record<string, string>;
}

export interface AgentWorld {
  v: 1;
  /** Jahr, bis zu dem der Pool nachgezogen ist. */
  year: number;
  seq: number;
  list: Agent[];
  /** Spieler-ID → Berater-ID (nur Spieler, die mit dir zu tun hatten). */
  clients: Record<string, string>;
  /** Manager-Schlüssel → Daten des menschlichen Managers (`deskOf`). */
  desks?: Record<string, AgentDesk>;
}

/** Schlüssel des menschlichen Managers (heute einer; Mehrspieler später je Manager). */
export const managerKey = (_g: Game): string => 'm0';

/** Schreibtisch des Managers: Verhältnis, Verlauf, Deals (legt ihn bei Bedarf an). */
export function deskOf(g: Game): AgentDesk {
  const w = ensureAgents(g);
  const ds = (w.desks ??= {});
  return (ds[managerKey(g)] ??= { rel: {}, log: {}, deals: {} });
}

/** Dein Verhältnis zu einem Berater (−100 … +100). */
export function relOf(g: Game, a: Agent | null | undefined): number {
  return a ? deskOf(g).rel[a.id] ?? 0 : 0;
}
/** Anzahl gemeinsamer Abschlüsse mit einem Berater. */
export function dealsWith(g: Game, a: Agent | null | undefined): number {
  return a ? deskOf(g).deals[a.id] ?? 0 : 0;
}

// -----------------------------------------------------------------------------
// Pool
// -----------------------------------------------------------------------------
const roll = (r: () => number, [lo, hi]: [number, number]) => Math.round(lo + r() * (hi - lo));

function agencyName(kind: AgentKind, first: string, last: string, r: () => number): string | undefined {
  if (kind !== 'berater' && kind !== 'agentur' && kind !== 'super') return undefined;
  if (kind === 'berater' && r() < 0.45) return undefined; // viele kleine Berater arbeiten allein
  const pats = AGENCY_PATTERNS[kind];
  return pats[Math.floor(r() * pats.length)].replace('{n}', last).replace('{i}', `${first[0]}${last[0]}`.toUpperCase());
}

function makeAgent(w: AgentWorld, kind: AgentKind, year: number, r: () => number, since = year): Agent {
  const def = AGENT_KINDS[kind];
  const age = kind === 'super' ? 42 + Math.floor(r() * 16) : kind === 'anwalt' ? 38 + Math.floor(r() * 22) : 30 + Math.floor(r() * 24);
  const foreign = year >= 1996 && r() < (kind === 'super' ? 0.6 : 0.18);
  const origin = pickOrigin(Math.max(1975, year - age + 22), r, !foreign);
  const n = makeName(origin, r, year - age);
  const doctor = kind === 'anwalt' && r() < 0.4;
  const name = `${doctor ? 'Dr. ' : ''}${n.firstName} ${n.lastName}`;
  w.seq += 1;
  const id = `ag${w.seq}`;
  return {
    id, name, nat: originNat(origin, year, id), born: year - age, kind,
    agency: agencyName(kind, n.firstName, n.lastName, r),
    gier: roll(r, def.gier), druck: roll(r, def.druck), serioes: roll(r, def.serioes), netzwerk: roll(r, def.netzwerk),
    since,
  };
}

export const activeAgents = (w: AgentWorld): Agent[] => w.list.filter((a) => a.until === undefined);

function countByKind(w: AgentWorld): Record<AgentKind, number> {
  const c: Record<AgentKind, number> = { anwalt: 0, manager: 0, berater: 0, agentur: 0, super: 0 };
  for (const a of activeAgents(w)) c[a.kind]++;
  return c;
}

/** Aufstieg: ein Berater wächst zur Agentur / zum Superberater (Charakter rückt in die neue Spanne). */
function promote(a: Agent, kind: AgentKind, r: () => number): void {
  const def = AGENT_KINDS[kind];
  a.kind = kind;
  a.gier = Math.max(a.gier, def.gier[0]);
  a.druck = Math.max(a.druck, def.druck[0]);
  a.netzwerk = Math.max(a.netzwerk, roll(r, def.netzwerk));
  if (!a.agency || kind === 'super') {
    const [first, ...rest] = a.name.replace('Dr. ', '').split(' ');
    a.agency = agencyName(kind, first, rest.join(' ') || first, () => 0.99 * r());
  }
}

function fill(w: AgentWorld, year: number, r: () => number, initial: boolean): void {
  const target = agentTargets(year);
  const have = countByKind(w);
  // Aufstiege zuerst (Geschichten: aus dem kleinen Berater wird ein Superberater).
  if (!initial) {
    for (const [from, to] of [['agentur', 'super'], ['berater', 'agentur'], ['manager', 'berater']] as [AgentKind, AgentKind][]) {
      let need = target[to] - have[to];
      const pool = activeAgents(w).filter((a) => a.kind === from && year - a.born < 62).sort((a, b) => b.netzwerk - a.netzwerk);
      for (const a of pool) {
        if (need <= 0) break;
        if (to === 'berater' ? r() < 0.5 : a.netzwerk >= (to === 'super' ? 70 : 50)) { promote(a, to, r); have[from]--; have[to]++; need--; }
      }
    }
  }
  for (const kind of Object.keys(target) as AgentKind[]) {
    for (let i = have[kind]; i < target[kind]; i++) w.list.push(makeAgent(w, kind, year, r, initial ? year - Math.floor(r() * 12) : year));
  }
}

function stepYear(w: AgentWorld, year: number): void {
  const r = seededRng(`agents|${year}|${w.seq}`);
  const target = agentTargets(year);
  const have = countByKind(w);
  for (const a of activeAgents(w)) {
    a.netzwerk = clamp(a.netzwerk + Math.round((r() - 0.45) * 6), 0, 100);
    const over = have[a.kind] > target[a.kind];
    if (year - a.born >= 68 || r() < 0.03 || (over && r() < 0.3)) { a.until = year; have[a.kind]--; }
  }
  fill(w, year, r, false);
  // Beziehungen kühlen ohne Kontakt langsam ab (je Manager).
  for (const d of Object.values(w.desks ?? {})) for (const id of Object.keys(d.rel)) { d.rel[id] = Math.round(d.rel[id] * 0.85); if (!d.rel[id]) delete d.rel[id]; }
  // Alte Rentner und verwaiste Mandate aufräumen.
  w.list = w.list.filter((a) => a.until === undefined || year - a.until <= 10);
  const active = new Set(activeAgents(w).map((a) => a.id));
  for (const [pid, aid] of Object.entries(w.clients)) if (!active.has(aid)) delete w.clients[pid];
  w.year = year;
}

/** Teil-1-Stände: Verhältnis/Verlauf vom Berater in den Schreibtisch des Managers (idempotent). */
function migrateAgentDesk(g: Game, w: AgentWorld): void {
  if (!w.list.some((a) => a.rel !== undefined || a.log)) return;
  const d = ((w.desks ??= {})[managerKey(g)] ??= { rel: {}, log: {}, deals: {} });
  for (const a of w.list) {
    if (a.rel) d.rel[a.id] = a.rel;
    if (a.log?.length) d.log[a.id] = a.log;
    delete a.rel; delete a.log;
  }
}

/** Pool anlegen bzw. bis zum aktuellen Jahr nachziehen. */
export function ensureAgents(g: Game): AgentWorld {
  const year = yearOf(g.calendar.currentDate);
  let w = g.agents;
  if (!w) {
    w = { v: 1, year, seq: 0, list: [], clients: {} };
    fill(w, year, seededRng(`agents|start|${g.managedClubId}|${year}`), true);
    g.agents = w;
    cache = null;
    return w;
  }
  migrateAgentDesk(g, w);
  if (w.year < year) {
    for (let y = w.year + 1; y <= year; y++) stepYear(w, y);
    cache = null;
  }
  return w;
}

// -----------------------------------------------------------------------------
// Wer vertritt wen?
// -----------------------------------------------------------------------------
let cache: { w: AgentWorld; year: number; n: number; byId: Map<string, Agent>; picks: Map<string, string> } | null = null;

function tierWeight(a: Agent, ovr: number): number {
  const fit = a.kind === 'super' ? (ovr >= 84 ? 6 : ovr >= 80 ? 2 : 0)
    : a.kind === 'agentur' ? (ovr >= 78 ? 3 : ovr >= 72 ? 2 : 0.5)
    : (ovr >= 84 && (a.kind === 'berater' || a.kind === 'anwalt') ? 0.6 : 1);
  return fit * (0.5 + a.netzwerk / 100);
}

function lookup(w: AgentWorld): NonNullable<typeof cache> {
  if (!cache || cache.w !== w || cache.year !== w.year || cache.n !== w.list.length) {
    cache = { w, year: w.year, n: w.list.length, byId: new Map(w.list.map((a) => [a.id, a])), picks: new Map() };
  }
  return cache;
}

export function agentById(g: Game, id: string | undefined): Agent | undefined {
  if (!id || !g.agents) return undefined;
  return lookup(g.agents).byId.get(id);
}

/** Der Berater eines Spielers (oder null, wenn er selbst verhandelt). Eigene Spieler werden fest zugeordnet. */
export function agentFor(g: Game, p: Player): Agent | null {
  const year = yearOf(g.calendar.currentDate);
  if (!hasAgent(p, year)) return null;
  const w = ensureAgents(g);
  const c = lookup(w);
  const bound = c.byId.get(w.clients[p.id]);
  if (bound && bound.until === undefined) return bound;
  let id = c.picks.get(`${p.id}|${p.overall}`);
  if (!id) {
    const act = activeAgents(w);
    const weights = act.map((a) => tierWeight(a, p.overall));
    const sum = weights.reduce((s, x) => s + x, 0);
    if (sum <= 0) return null;
    let x = hash01(`${p.id}|agentpick`) * sum;
    let i = 0;
    while (i < act.length - 1 && x >= weights[i]) { x -= weights[i]; i++; }
    id = act[i].id;
    c.picks.set(`${p.id}|${p.overall}`, id);
  }
  if (p.clubId === g.managedClubId) w.clients[p.id] = id;
  return c.byId.get(id) ?? null;
}

/** Spieler fest an seinen Berater binden (Gespräch begonnen, Vertrag unterschrieben). */
export function bindAgent(g: Game, p: Player): Agent | null {
  const a = agentFor(g, p);
  if (a && g.agents) g.agents.clients[p.id] = a.id;
  return a;
}

/** Spieler eines Beraters: alle Spieler des Spielstands (Seite „Berater“, Tests). */
export function clientsOf(g: Game, a: Agent): Player[] {
  return Object.values(g.players).filter((p) => agentFor(g, p)?.id === a.id);
}

// -----------------------------------------------------------------------------
// Wirkung
// -----------------------------------------------------------------------------
/** Einfluss 0–1: Netzwerk × Epoche. */
export function agentPower(a: Agent, year: number): number {
  return clamp(a.netzwerk / 100 * agentEraPower(year), 0, 1);
}

export interface AgentTerms {
  /** Faktor der Eröffnungsforderung auf sein Mindestgehalt. */
  askF: number;
  /** Provisionssatz (Anteil eines Jahresgehalts je Vertragsjahr). */
  feeShare: number;
  /** Verschiebung der Start-Geduld (Punkte). */
  patience: number;
  /** Wahrscheinlichkeit eines Bluffs („andere Vereine sind interessiert“). */
  bluff: number;
}

/**
 * Werte eines Beraters für ein Gespräch. `rel` = dein Verhältnis zu ihm (`relOf`; 0, wenn es nicht um deinen Verein geht).
 * `mode` renew = Verlängerung (etwas niedriger, wie bisher). `h` = fester Zufall des Spielers 0–1.
 */
export function agentTerms(a: Agent, year: number, rel: number, mode: 'transfer' | 'renew', h: number): AgentTerms {
  const pow = agentPower(a, year);
  const base = mode === 'renew' ? 1.1 + a.gier / 100 * 0.1 + h * 0.02 + pow * 0.03 : 1.12 + a.gier / 100 * 0.12 + h * 0.03 + pow * 0.04;
  return {
    askF: base * (1 - rel / 1500),
    feeShare: agentShare(year) * AGENT_KINDS[a.kind].fee * (0.8 + a.gier / 250) * (1 - rel / 500),
    patience: Math.round(rel / 10 - (a.druck - 50) / 8),
    bluff: clamp(0.08 + a.druck / 300 + (100 - a.serioes) / 350, 0, 0.75),
  };
}

/** „sein Anwalt Dr. Krüger“ – Bezeichnung im Gespräch (Kleinschreibung am Anfang). */
export function agentRef(a: Agent | null, year: number): string {
  const word = !a ? (year < 1985 ? 'sein Anwalt' : year < 1994 ? 'sein Manager' : 'sein Berater')
    : a.kind === 'anwalt' ? 'sein Anwalt' : a.kind === 'manager' ? 'sein Manager' : 'sein Berater';
  if (!a) return word;
  const last = a.name.split(' ').slice(-1)[0];
  return `${word} ${a.name.startsWith('Dr. ') ? 'Dr. ' : ''}${last}`;
}

/** Bezeichnung der Art je Epoche (Liste, Profil). */
export function agentKindLabel(a: Agent): string {
  return AGENT_KINDS[a.kind].label;
}

/** Verhältnis zu dir verschieben und merken. */
export function noteAgent(g: Game, a: Agent | null, delta: number, text: string): void {
  if (!a || !delta) return;
  const d = deskOf(g);
  d.rel[a.id] = clamp(Math.round((d.rel[a.id] ?? 0) + delta), -100, 100);
  const log = (d.log[a.id] ??= []);
  log.push({ d: g.calendar.currentDate, delta, text });
  if (log.length > 12) log.splice(0, log.length - 12);
}

/** Gemeinsamer Abschluss (Wechsel/Verlängerung): zählt für Angebote (game/agentOffers.ts). */
export function noteDeal(g: Game, a: Agent | null): void {
  if (!a) return;
  const d = deskOf(g);
  d.deals[a.id] = (d.deals[a.id] ?? 0) + 1;
}

/** Verhältnis-Änderung über den Spieler (praktisch für Gespräche). */
export function noteAgentOf(g: Game, p: Player, delta: number, text: string): void {
  noteAgent(g, agentFor(g, p), delta, text);
}

/** Zerrüttetes Verhältnis zu einem mächtigen Berater: er bringt seine Spieler nicht zu dir. */
export function agentBlocks(g: Game, p: Player): Agent | null {
  const a = agentFor(g, p);
  if (!a) return null;
  const pow = agentPower(a, yearOf(g.calendar.currentDate));
  return relOf(g, a) <= -60 && pow >= 0.7 ? a : null;
}
