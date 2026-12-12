// =============================================================================
// FINGERABDRUCK EINES LAUFS (Mehrspieler-Umbau, docs/systems/multiplayer.md): spielt ein neues Spiel mit
// festem Zufall n Tage und gibt Hash-Werte aus. Unsichtbare Umbauten prüfen: auf main und auf dem Zweig
// laufen lassen, die Zeilen müssen gleich sein.
//   node scripts/run-ts.mjs tests/state-hash.ts [tage=60]   (AUTO=1 Autopilot, YEAR=2005, CLUB=fra)
// Teile unten stammen aus tests/newgame-repro.ts.
// =============================================================================
// (Ursprung:) „Neues Spiel“ reproduzierbar: Mehrere neue Spiele im selben Prozess (wie mehrere
// Spiele in einer Browser-Sitzung) müssen bei gleichen Optionen und gleichem
// Zufallsstartwert exakt gleich verlaufen – unabhängig davon, welches Spiel vorher
// lief (Modul-Zustand wird von game/resetModuleState.ts zurückgesetzt) und
// unabhängig von der Uhrzeit (IDs kommen aus dem Spielstand, engine/idSeq.ts).
//   npm run test:newgame-repro [tage=60]
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { processDay, DayUi } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { loadGameSync as loadGame, saveGameSync as saveGame } from '../src/engine/save';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { Game } from '../src/game/state';
import { createHash } from 'node:crypto';
import { clubMgmt } from '../src/game/clubMgmt';
import { personOf } from '../src/game/person';

// --- Umgebung: localStorage, verstellbare Uhr, fester Zufall -----------------
const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() { return store.size; },
  clear: () => store.clear(),
};
const RealDate = Date;
let NOW = RealDate.UTC(2026, 0, 1);
/** Gefälschte Uhr: `new Date()`/`Date.now()` liefern NOW, das jeder Lauf anders setzt (und das weiterläuft). */
(globalThis as any).Date = class extends RealDate {
  constructor(...a: any[]) { if (a.length) super(...(a as [any])); else super(NOW); }
  static now() { return (NOW += 7); }
};
let seed = 1;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const DAYS = Math.max(10, Number(process.argv[2]) || 60);
let fails = 0;
const ok = (c: boolean, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };

const ui: DayUi = {
  onOwnMatch: () => {}, onRatingCeremony: () => {}, onSeasonEnd: () => {}, onOwnMatchDue: () => {},
  onCupDraw: (d) => d.involvesMe, onCampEnd: () => true, onTransferWindow: () => true, onIndoorShow: () => false,
};
function tick(g: Game): void {
  if (!processDay(g, ui)) {
    const due = findOwnMatchDue(g);
    if (due) { quickSimOwnMatch(g, due); processDay(g, ui); }
  }
}

const mgr = { name: 'Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any;
interface Opts { club: string; year?: number }
function build(o: Opts, rngSeed: number, now: number): Game {
  seed = rngSeed; NOW = now;
  const g = createNewGame({
    managedClubId: o.club, manager: mgr, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
    ...(o.year ? { startYear: o.year } : {}),
  } as any);
  (g as any).simAutoManage = true; // Entscheidungen/Angebote automatisch (wie test:season)
  return g;
}
/** Bündel je Person/Verein (Mehrspieler 12/2026) wieder flach legen, damit Stände vor und nach dem Umbau vergleichbar sind. */
const PERSON = ['manager', 'career', 'private', 'privateOff', 'nationalJob', 'nationalOffer', 'nationalDeclined', 'nationalSackable', 'nationalOnly',
  'promiseTrust', 'scouting', 'watchlist', 'watchLists', 'savedTactics', 'savedLineups', 'pressConf', 'transferTalks', 'loanTalks', 'staffTalks', 'sponsorTalks', 'messages'];
const CLUB = ['staff', 'hiredStaff', 'trainingPlan', 'trainingFocus', 'budget', 'marketing', 'marketingFx', 'marketingBrand', 'activities', 'planResults',
  'environment', 'youthCamps', 'foerderSpieler', 'youthNotes', 'youthProTraining', 'youthApproaches', 'devReportSnapshot'];
function flatten(p: any): any {
  if (p.mgmt) { for (const b of Object.values(p.mgmt) as any[]) Object.assign(p, b); delete p.mgmt; }
  const h = p.humans?.h1;
  if (h) {
    for (const k of PERSON) if (k in h) { p[k] = h[k]; delete h[k]; }
    if (!Object.keys(h).length) delete p.humans.h1;
    if (!Object.keys(p.humans).length) delete p.humans;
  }
  return p;
}
/** JSON mit sortierten Schlüsseln (Reihenfolge der Felder zählt nicht). */
const canon = (x: unknown): string => JSON.stringify(x, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v));
const plain = (g: Game) => flatten(JSON.parse(JSON.stringify(g)));
const sha = (x: unknown) => createHash('sha1').update(canon(x)).digest('hex').slice(0, 12);

/** Fingerabdruck: Gesamtstand + lesbare Teile (Tabelle, Kontostände, Stärken, Transfers, IDs). */
function fingerprint(g: Game) {
  const p = plain(g) as Game;
  const ids = {
    msgs: (p as any).messages.map((m) => m.id),
    events: p.calendar.events.map((e) => e.id),
    tx: Object.values(p.clubs).flatMap((c: any) => (c.finances?.transactions ?? []).map((t: any) => t.id)),
    staff: ((p as any).staff ?? []).map((s: any) => s.id),
    players: Object.keys(p.players).length + Object.keys(p.youthPlayers).length,
  };
  return {
    date: p.calendar.currentDate,
    all: sha(p),
    table: sha(p.table.rows.map((r) => [r.clubId, r.points, r.goalsFor, r.goalsAgainst])),
    money: sha(Object.values(p.clubs).map((c) => [c.id, Math.round(c.finances.balance)])),
    strength: sha(Object.values(p.players).map((x) => [x.id, x.overall, x.potential])),
    transfers: sha(Object.values(p.players).map((x) => [x.id, x.clubId, x.history?.transfers?.length ?? 0])),
    ids: sha(ids),
    raw: p,
  };
}
type FP = ReturnType<typeof fingerprint>;
function firstDiff(a: unknown, b: unknown, path = ''): string | null {
  if (a === b) return null;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') {
    if (typeof a === 'number' && typeof b === 'number' && Number.isNaN(a) && Number.isNaN(b)) return null;
    return `${path}: ${JSON.stringify(a)?.slice(0, 70)} ≠ ${JSON.stringify(b)?.slice(0, 70)}`;
  }
  for (const k of new Set([...Object.keys(a as object), ...Object.keys(b as object)])) {
    const d = firstDiff((a as any)[k], (b as any)[k], `${path}.${k}`);
    if (d) return d;
  }
  return null;
}
function same(a: FP, b: FP, what: string): void {
  const parts = (['table', 'money', 'strength', 'transfers', 'ids'] as const).filter((k) => a[k] !== b[k]);
  const d = a.all === b.all ? null : firstDiff(a.raw, b.raw);
  ok(a.all === b.all, `${what}: identisch (${a.date}, ${a.all})${d ? ` – abweichend ${parts.join('/') || 'sonst'}: ${d}` : ''}`);
}

function play(o: Opts, rngSeed: number, now: number): FP {
  const g = build(o, rngSeed, now);
  for (let i = 0; i < DAYS; i++) tick(g);
  return fingerprint(g);
}


const auto = process.env.AUTO === '1';
const g = build({ club: process.env.CLUB || 'fra', ...(process.env.YEAR ? { year: Number(process.env.YEAR) } : {}) }, 4711, RealDate.UTC(2026, 0, 1));
if (!auto) delete (g as any).simAutoManage;
// GUARD=1: alte flache Felder (Person/Verein) dürfen nicht mehr gelesen werden – jeder Zugriff wirft (Mehrspieler-Umbau).
if (process.env.GUARD === '1') {
  for (const k of [...PERSON, ...CLUB]) if (!(k in g)) Object.defineProperty(g, k, { get() { throw new Error(`alter Zugriff auf g.${k}`); }, set() { throw new Error(`alter Schreibzugriff auf g.${k}`); }, enumerable: false });
}
for (let i = 0; i < DAYS; i++) tick(g);
const fp = fingerprint(g);
console.log('HASH', fp.date, fp.all, fp.table, fp.money, fp.strength, fp.transfers, fp.ids);
