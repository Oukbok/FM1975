// =============================================================================
// EINZEL-SCOUTING (Transfermarkt › Scouting, Wunsch Pascal)
// -----------------------------------------------------------------------------
// Aus dem Spielerpool schickst du einen Scout zu einem Spieler. Ein Auftrag dauert
// je nach Entfernung und Abteilung Tage bis Wochen und kostet Reisegeld (1975-Basis,
// gebucht beim Start). Danach liegt ein Bericht vor: Die Bekanntheit steigt auf
// 0,75–0,95 (Qualität der Scouts), Stärke/Potenzial/Wert werden damit fast genau.
// Berichte veralten mit 0,12 Bekanntheit je Jahr – Spieler verändern sich.
//
// Plätze: 1 + je Scouting-Mitarbeiter (Scout, Chefscout, internationaler Scout,
// Nachwuchskoordinator), höchstens 8. Auslandsreisen: vor 1993 ohne internationalen
// Scout teuer und lang; Video-/Datenanalysten verkürzen die Dauer.
// Warteschlange (Wunsch Pascal: mehrere Spieler auf einmal scouten): Aufträge
// ohne freien Scout warten in `queue` (höchstens MAX_QUEUE) und starten täglich,
// sobald ein Platz frei ist – Reisekosten erst beim Start.
// Dauer wählbar (Wunsch Pascal: „Bei Aufträgen für einzelne Spieler soll die Dauer auch
// wählbar sein“): 1/2/3/4/6 Wochen (`SCOUT_WEEKS`), Prognose = Ergebnis (`scoutTerms`,
// beim Start am Auftrag gespeichert): Beobachtungszeit = Dauer − Reise (Inland ½ Tag,
// Ausland 4 bzw. mit internationalem Scout 2 Tage) gegen die Standarddauer (`jobTerms`);
// Kenntnis 0,45 + (Standard − 0,45) × Abdeckung bis 1, darüber bis zu +0,08 (sättigend:
// 0,08 × (1 − e^(−(Abdeckung − 1)/1,5))), höchstens 0,97 bzw. Jugend 0,93; Kosten = Reise × (0,55 +
// 0,45 × Dauer/Standard). Ohne Wahl (Mehrfachauswahl, alte Aufträge) gilt die Standarddauer.
// Ein Bericht senkt nie vorhandenes Wissen (höherer Wert bleibt).
// Scouting-Ziel (Wunsch Pascal: „Statt Wochenwahl ein Balken in 10-%-Schritten, wie weit man den/die
// Spieler ca. scouten möchte; Minimum 50 %“): neue Aufträge wählen ein Ziel 50–100 % (`SCOUT_TARGETS`),
// der Bericht hat genau diese Kenntnis (100 % = 0,97 = „genau“). Dauer aus einer konvexen Aufwandskurve
// `effort(k) = −ln(1 − k/1,08)`: 50→60 % geht rund fünfmal schneller als 90→100 %. Geeicht an der
// Standardreise (`jobTerms`: von Kenntnis 0,3 auf die Berichtsqualität `stdK` der Abteilung) – gute
// Scouts sind schneller. Was man schon weiß, zählt (Start bei der heutigen Kenntnis). Mehrere Spieler
// (Mehrfachauswahl) übernimmt EIN Scout nacheinander (ein Platz, Gruppe `grp`): je Spieler länger,
// Reise je Verein einmal, weitere Spieler desselben Vereins brauchen 60 % der Beobachtung. Berichte
// kommen einzeln an, die Nachricht kommt, wenn der Scout zurück ist. Rechnung `scoutPlan`, Auftrag
// `orderScouting`; ältere Aufträge (`weeks` oder Standard) laufen unverändert weiter.
// =============================================================================
import { CalendarEngine } from '../engine/calendar';
import { economyScale, yearOf } from '../engine/economy';
import { book } from '../engine/finances';
import { makeMessage, pushMessage } from '../engine/messages';
import { staffEffectsOf } from './staffGame';
import { MERCH_CPI } from '../data/merchCatalog';
import type { Game } from './state';
import { clubMgmt } from './clubMgmt';
import { personOf } from './person';

export interface ScoutJob {
  /** Spieler-ID (voller Kader, Jugend oder Weltspieler). */
  id: string;
  name: string;
  clubName: string;
  abroad: boolean;
  youth: boolean;
  start: string;
  days: number;
  /** Reisekosten (1975-Basis). */
  cost: number;
  /** Gewählte Dauer in Wochen (fehlt = Standarddauer) und Kenntnis des Berichts (Prognose beim Start). */
  weeks?: number;
  k?: number;
  /** Scouting-Ziel 0,5–1 (neue Aufträge) und Gruppe mehrerer Spieler eines Scouts (ein Platz). */
  target?: number;
  grp?: string;
  /** eigener Anteil an der Gesamtdauer (Tage; beim Abbrechen rücken die Späteren vor) */
  seg?: number;
}
export interface ScoutReport { k: number; date: string }
export type ScoutArgs = {
  id: string; name: string; clubName: string; abroad: boolean; youth: boolean; /** gewählte Dauer (fehlt = Standard) */ weeks?: number;
  /** Scouting-Ziel 0,5–1 und Gruppe (vorgemerkte Mehrfachaufträge starten gemeinsam) */ target?: number; grp?: string;
};
export interface ScoutingState {
  v: 1; jobs: ScoutJob[]; reports: Record<string, ScoutReport>; /** wartende Aufträge */ queue?: ScoutArgs[];
  /** gekaufte Datenträger je Produkt/Region (game/scoutSoftware.ts); fehlt = keine */
  buys?: import('./scoutSoftware').SoftBuy[];
  /** laufende Abos (game/scoutSoftware.ts); fehlt = keine */
  subs?: import('./scoutSoftware').SoftSub[];
  /** Scouts im Ausland (game/scoutAbroad.ts); belegen je einen Platz */
  abroad?: import('./scoutAbroad').AbroadJob[];
  /** Länderwissen aus Auslandsreisen: Land → Bekanntheits-Zuschlag + Rückkehrdatum */
  areas?: Record<string, { k: number; date: string }>;
  /** abgeschlossene Auslandsreisen (die letzten 12) */
  abroadLog?: import('./scoutAbroad').AbroadDone[];
  /** Jugend eines Vereins scouten (game/youthScouting.ts); belegen je einen Platz */
  youthTrips?: import('./youthScouting').YouthTrip[];
  /** abgeschlossene Jugend-Sichtungen (die letzten 12) */
  youthLog?: import('./youthScouting').YouthTripDone[];
  /** fertige Spieler noch laufender Gruppen (Namen für die Sammelnachricht) */
  grpDone?: Record<string, string[]>;
}

/** Verbraucherpreise relativ zu 1975 (für Reisen, Software, Camps – nicht Fußballgeld). */
export function cpi(year: number): number {
  const t = MERCH_CPI;
  if (year <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (year <= t[i][0]) { const [y0, a] = t[i - 1], [y1, b] = t[i]; return a + (b - a) * (year - y0) / (y1 - y0); }
  const [yl, last] = t[t.length - 1];
  return last * Math.pow(1.02, year - yl);
}

const SCOUT_ROLES = ['scout_1975', 'chefscout', 'intl_scout', 'nachwuchskoord'];
const MAX_REPORTS = 600;
export const MAX_QUEUE = 40;
export const SCOUT_ROLE_IDS = SCOUT_ROLES;

/** belegte Plätze: Einzelaufträge + Scouts im Ausland + Jugend-Sichtungen */
export function busySlots(g: Game): number {
  const s = personOf(g).scouting;
  return s ? jobSlots(s.jobs) + (s.abroad?.length ?? 0) + (s.youthTrips?.length ?? 0) : 0;
}

/** Plätze der Einzelaufträge: eine Gruppe (ein Scout, mehrere Spieler) belegt einen. */
export function jobSlots(jobs: ScoutJob[]): number {
  return new Set(jobs.map((j) => j.grp ?? j.id)).size;
}

export function scoutingOf(g: Game): ScoutingState {
  return (personOf(g).scouting ??= { v: 1, jobs: [], reports: {} });
}

/** Gleichzeitige Aufträge. */
export function scoutSlots(g: Game): number {
  const staff = clubMgmt(g).hiredStaff ?? [];
  return Math.min(8, 1 + staff.filter((r) => SCOUT_ROLES.includes(r)).length);
}

/** Dauer (Tage) und Kosten (1975-Basis) eines Auftrags. */
export function jobTerms(g: Game, abroad: boolean, youth: boolean): { days: number; cost: number } {
  const year = yearOf(g.calendar.currentDate);
  const staff = clubMgmt(g).hiredStaff ?? [];
  const fx = staffEffectsOf(g).scouting ?? 0;
  const intl = staff.includes('intl_scout');
  let days = abroad ? (intl ? 18 : 28) : 10;
  if (youth) days += 4;
  days -= Math.round(fx * 40);
  if (staff.includes('videoanalyst')) days -= abroad ? 4 : 2;
  if (staff.includes('datenanalyst') || staff.includes('dateningenieur')) days = Math.round(days * 0.7);
  days = Math.max(4, days);
  // Reisekosten folgen den Verbraucherpreisen, nicht dem Fußballgeld (Preisschild in 1975-Basis = ÷ economyScale).
  const travel = (abroad ? (year < 1990 ? 5000 : 3500) * (intl ? 0.75 : 1) : 1200) * cpi(year) / economyScale(year);
  return { days, cost: Math.max(50, Math.round(travel / 50) * 50) };
}

/** Wählbare Dauer eines Einzelauftrags in Wochen. */
export const SCOUT_WEEKS = [1, 2, 3, 4, 6] as const;

/** Kenntnis eines Berichts nach der Standarddauer (Qualität der Abteilung). */
const stdK = (g: Game, youth: boolean) => Math.min(youth ? 0.9 : 0.95, 0.75 + (staffEffectsOf(g).scouting ?? 0) * 1.4);

export interface ScoutTerms {
  weeks: number | null; days: number; cost: number; nominal: number;
  /** Kenntnis des Berichts / heute / danach (höherer Wert bleibt) */
  k: number; now: number; after: number;
  /** Standarddauer (Tage) */
  std: number;
}

/**
 * Dauer, Kosten und Prognose (= Ergebnis) eines Auftrags; `weeks` fehlt = Standarddauer. `now` = heutige
 * Kenntnis (game/knowledge.ts `knowledgeOf`; sie ist das Maximum aus Bericht und übrigem Wissen, danach
 * also max(now, k)); ohne Angabe nur der vorhandene Bericht.
 */
export function scoutTerms(g: Game, a: Pick<ScoutArgs, 'id' | 'abroad' | 'youth'>, weeks?: number | null, now0?: number): ScoutTerms {
  const base = jobTerms(g, a.abroad, a.youth);
  const year = yearOf(g.calendar.currentDate);
  const k0 = stdK(g, a.youth);
  const now = Math.max(scoutReport(g, a.id) ?? 0, now0 ?? 0);
  let days = base.days, cost = base.cost, k = k0;
  if (weeks) {
    days = weeks * 7;
    const travel = a.abroad ? ((clubMgmt(g).hiredStaff ?? []).includes('intl_scout') ? 2 : 4) : 0.5;
    const cover = Math.max(0.5, days - travel) / Math.max(1, base.days - travel);
    k = Math.min(a.youth ? 0.93 : 0.97, Math.max(0.45, 0.45 + (k0 - 0.45) * Math.min(1, cover) + 0.08 * (1 - Math.exp(-Math.max(0, cover - 1) / 1.5))));
    cost = Math.max(50, Math.round((base.cost * (0.55 + 0.45 * days / base.days)) / 50) * 50);
  }
  k = Math.round(k * 1000) / 1000;
  return { weeks: weeks ?? null, days, cost, nominal: Math.round(cost * economyScale(year)), k, now, after: Math.max(now, k), std: base.days };
}

/** Wochen, die der Standarddauer am nächsten kommen (Vorauswahl). */
export function suggestedScoutWeeks(g: Game, abroad: boolean, youth: boolean): number {
  const d = jobTerms(g, abroad, youth).days;
  return [...SCOUT_WEEKS].sort((x, y) => Math.abs(x * 7 - d) - Math.abs(y * 7 - d) || y - x)[0];
}

/** Bekanntheit aus einem (veraltenden) Bericht, null ohne Bericht. */
export function scoutReport(g: Game, id: string): number | null {
  const r = personOf(g).scouting?.reports[id];
  if (!r) return null;
  const years = (Date.parse(g.calendar.currentDate) - Date.parse(r.date)) / (365.25 * 864e5);
  const k = r.k - Math.max(0, years) * 0.12;
  return k > 0.05 ? k : null;
}

// ----------------------------------------------------------------------------- Scouting-Ziel
/** Wählbare Ziele (Kenntnis nach dem Bericht, 10-%-Schritte, mindestens 50 %). */
export const SCOUT_TARGETS = [0.5, 0.6, 0.7, 0.8, 0.9, 1] as const;
export const DEFAULT_TARGET = 0.8;
/** Höchstens so viele Spieler übernimmt ein Scout in einem Auftrag. */
export const MAX_GROUP = 25;
const EFF_CAP = 1.08, PRIOR = 0.3, SAME_CLUB = 0.6, MIN_OBS = 1.5;
/** Aufwand bis Kenntnis k (konvex: die letzten Prozente kosten am meisten). */
const effort = (k: number) => -Math.log(1 - Math.max(0, Math.min(1, k)) / EFF_CAP);
/** Kenntnis eines Berichts mit Ziel t (100 % = 0,97, ab dort „genau“). */
export const targetK = (t: number) => (t >= 0.995 ? 0.97 : Math.round(t * 100) / 100);
const travelOf = (g: Game, abroad: boolean) => (abroad ? ((clubMgmt(g).hiredStaff ?? []).includes('intl_scout') ? 2 : 4) : 0.5);

export interface PlanRow {
  a: ScoutArgs; now: number; k: number; after: number;
  /** Beobachtungs-/Reisetage dieses Spielers, Ende ab Start (ganze Tage) */
  obs: number; travel: number; end: number;
  /** schon so gut bekannt, dass das Ziel nichts bringt */
  skip: boolean;
  cost: number;
}
export interface ScoutPlan { target: number; k: number; rows: PlanRow[]; days: number; cost: number; nominal: number; count: number }

/**
 * Dauer, Kosten und Ergebnis (= Prognose) eines Auftrags mit Ziel `target` für einen oder mehrere
 * Spieler. `nowOf` = heutige Kenntnis (game/knowledge.ts `knowledgeOf`); ohne nur der Bericht.
 * Ein Scout fährt die Spieler nacheinander ab, Vereine in der Reihenfolge ihres ersten Spielers.
 */
export function scoutPlan(g: Game, list: ScoutArgs[], target: number, nowOf?: (id: string) => number): ScoutPlan {
  const year = yearOf(g.calendar.currentDate);
  const k = targetK(target);
  const key = (a: ScoutArgs) => `${a.clubName}|${a.abroad ? 1 : 0}`;
  const order = [...new Set(list.map(key))];
  const sorted = [...list].sort((x, y) => order.indexOf(key(x)) - order.indexOf(key(y)));
  const rows: PlanRow[] = [];
  let cum = 0, cost = 0, last = '', count = 0;
  for (const a of sorted) {
    const now = Math.max(scoutReport(g, a.id) ?? 0, nowOf ? nowOf(a.id) : 0);
    if (k <= now + 0.005) { rows.push({ a, now, k, after: now, obs: 0, travel: 0, end: Math.ceil(cum), skip: true, cost: 0 }); continue; }
    const base = jobTerms(g, a.abroad, a.youth);
    const tr = travelOf(g, a.abroad);
    const obsStd = Math.max(1, base.days - tr);
    const rate = (effort(stdK(g, a.youth)) - effort(PRIOR)) / obsStd;
    const same = key(a) === last;
    const obs = Math.max(MIN_OBS, (effort(target) - effort(Math.min(now, target))) / rate) * (same ? SAME_CLUB : 1);
    const travel = same ? 0 : tr;
    last = key(a);
    cum += travel + obs;
    const c = (same ? 0 : base.cost * 0.55) + base.cost * 0.45 * Math.min(4, obs / obsStd);
    cost += c;
    count++;
    rows.push({ a, now, k, after: Math.max(now, k), obs, travel, end: Math.max(1, Math.ceil(cum)), skip: false, cost: c });
  }
  const total = count ? Math.max(50, Math.round(cost / 50) * 50) : 0;
  return { target, k, rows, days: count ? Math.max(1, Math.ceil(cum)) : 0, cost: total, nominal: Math.round(total * economyScale(year)), count };
}

/** Eine Gruppe (oder einen Spieler) mit Ziel losschicken; Fehlertext oder null. */
function startPlanned(g: Game, list: ScoutArgs[], target: number, nowOf?: (id: string) => number): string | null {
  const s = scoutingOf(g);
  if (busySlots(g) >= scoutSlots(g)) return `Alle ${scoutSlots(g)} Scouts sind unterwegs.`;
  const plan = scoutPlan(g, list.filter((a) => !activeJob(g, a.id)), target, nowOf);
  if (!plan.count) return 'Alle ausgewählten Spieler kennst du schon so gut.';
  const own = g.clubs[g.managedClubId];
  const today = g.calendar.currentDate;
  if (own.finances.balance < plan.nominal) return 'Für die Reise ist kein Geld in der Kasse.';
  const names = plan.rows.filter((r) => !r.skip).map((r) => r.a.name);
  book(own.finances, today, -plan.nominal, 'other', `Scouting: ${names.length === 1 ? names[0] : `${names.length} Spieler`}`, true);
  const first = plan.rows.find((r) => !r.skip)!;
  const grp = plan.count > 1 ? `${first.a.id}@${today}` : undefined;
  let prev = 0;
  for (const r of plan.rows) {
    if (r.skip) continue;
    const { weeks: _w, grp: _g, target: _t, ...rest } = r.a;
    s.jobs.push({ ...rest, start: today, days: r.end, cost: Math.round(r.cost), k: r.k, target, ...(grp ? { grp, seg: r.end - prev } : {}) });
    prev = r.end;
  }
  return null;
}

/**
 * Auftrag mit Scouting-Ziel für einen oder mehrere Spieler: sofort (ein freier Scout) oder vorgemerkt.
 * Rückgabe: 'started' | 'queued' | Fehlertext. Spieler mit laufendem/vorgemerktem Auftrag fallen heraus.
 */
export function orderScouting(g: Game, list: ScoutArgs[], target: number, nowOf?: (id: string) => number): 'started' | 'queued' | string {
  const s = scoutingOf(g);
  const t = SCOUT_TARGETS.find((x) => Math.abs(x - target) < 0.001) ?? DEFAULT_TARGET;
  const open = list.filter((a) => !activeJob(g, a.id) && queuedJob(g, a.id) < 0).slice(0, MAX_GROUP);
  if (!open.length) return list.length > 1 ? 'Für alle ausgewählten Spieler ist schon ein Scout unterwegs oder vorgemerkt.' : 'Ein Scout ist bereits unterwegs.';
  const plan = scoutPlan(g, open, t, nowOf);
  if (!plan.count) return open.length > 1 ? 'Alle ausgewählten Spieler kennst du schon so gut.' : 'Den kennst du schon so gut – wähle ein höheres Ziel.';
  const go = plan.rows.filter((r) => !r.skip).map((r) => r.a);
  if (busySlots(g) < scoutSlots(g)) return startPlanned(g, go, t, nowOf) ?? 'started';
  const q = (s.queue ??= []);
  if (q.length + go.length > MAX_QUEUE) return `Die Warteschlange ist voll (${MAX_QUEUE} Spieler).`;
  const grp = go.length > 1 ? `q${go[0].id}@${g.calendar.currentDate}` : undefined;
  for (const a of go) q.push({ ...a, weeks: undefined, target: t, ...(grp ? { grp } : {}) });
  return 'queued';
}

export function activeJob(g: Game, id: string): ScoutJob | undefined {
  return personOf(g).scouting?.jobs.find((j) => j.id === id);
}

export function queuedJob(g: Game, id: string): number {
  return (personOf(g).scouting?.queue ?? []).findIndex((q) => q.id === id);
}

export function jobProgress(g: Game, j: ScoutJob): number {
  const done = (Date.parse(g.calendar.currentDate) - Date.parse(j.start)) / 864e5;
  return Math.max(0, Math.min(1, done / j.days));
}

/** Auftrag erteilen. Rückgabe: Fehlertext oder null. */
export function startScouting(g: Game, job: ScoutArgs): string | null {
  const s = scoutingOf(g);
  if (activeJob(g, job.id)) return 'Ein Scout ist bereits unterwegs.';
  if (busySlots(g) >= scoutSlots(g)) return `Alle ${scoutSlots(g)} Scouts sind unterwegs. Mehr Scouting-Mitarbeiter = mehr Aufträge gleichzeitig.`;
  const own = g.clubs[g.managedClubId];
  const t = scoutTerms(g, job, job.weeks);
  const today = g.calendar.currentDate;
  const nominal = t.nominal;
  if (own.finances.balance < nominal) return 'Für die Reise ist kein Geld in der Kasse.';
  book(own.finances, today, -nominal, 'other', `Scouting: ${job.name}`, true);
  const { weeks, ...rest } = job;
  s.jobs.push({ ...rest, start: today, days: t.days, cost: t.cost, ...(weeks ? { weeks, k: t.k } : {}) });
  return null;
}

/** Auftrag erteilen oder – ohne freien Scout – vormerken. Rückgabe: 'started' | 'queued' | Fehlertext. */
export function queueScouting(g: Game, job: ScoutArgs): 'started' | 'queued' | string {
  const s = scoutingOf(g);
  if (activeJob(g, job.id)) return 'Ein Scout ist bereits unterwegs.';
  if (queuedJob(g, job.id) >= 0) return 'Der Spieler ist schon vorgemerkt.';
  if (busySlots(g) < scoutSlots(g)) {
    const err = startScouting(g, job);
    return err ?? 'started';
  }
  const q = (s.queue ??= []);
  if (q.length >= MAX_QUEUE) return `Die Warteschlange ist voll (${MAX_QUEUE} Spieler).`;
  q.push(job);
  return 'queued';
}

export function cancelScouting(g: Game, id: string): void {
  const s = personOf(g).scouting;
  if (!s) return;
  const j = s.jobs.find((x) => x.id === id);
  // Gruppe: die Späteren rücken um den Anteil des Abgebrochenen vor.
  if (j?.grp && j.seg) for (const o of s.jobs) if (o.grp === j.grp && o.days > j.days) o.days = Math.max(1, o.days - j.seg);
  s.jobs = s.jobs.filter((x) => x.id !== id);
  if (j?.grp && !s.jobs.some((o) => o.grp === j.grp) && s.grpDone) delete s.grpDone[j.grp];
  if (s.queue) s.queue = s.queue.filter((q) => q.id !== id);
}

/** Vorgemerkte Aufträge starten, solange Scouts frei sind und Geld da ist. */
function startQueued(g: Game, nowOf?: (id: string) => number): void {
  const s = personOf(g).scouting;
  if (!s?.queue?.length) return;
  while (s.queue.length && busySlots(g) < scoutSlots(g)) {
    const next = s.queue[0];
    if (next.target) {
      // Ziel-Auftrag (auch Gruppe): alle Spieler der Gruppe gemeinsam
      const part = next.grp ? s.queue.filter((q) => q.grp === next.grp) : [next];
      const go = part.filter((q) => !activeJob(g, q.id));
      const err = go.length ? startPlanned(g, go, next.target, nowOf) : null;
      if (err && /Geld/.test(err)) break; // kein Geld: warten
      s.queue = s.queue.filter((q) => !part.includes(q));
      continue;
    }
    if (activeJob(g, next.id)) { s.queue.shift(); continue; }
    if (startScouting(g, next)) break; // kein Geld: warten
    s.queue.shift();
  }
}

/** Täglich: fertige Aufträge abschließen. */
export function scoutingDaily(g: Game, today: string, nowOf?: (id: string) => number): void {
  const s = personOf(g).scouting;
  if (!s) return;
  if (!s.jobs.length) { startQueued(g, nowOf); return; }
  const done = s.jobs.filter((j) => CalendarEngine.addDays(j.start, j.days) <= today);
  if (!done.length) { startQueued(g, nowOf); return; }
  s.jobs = s.jobs.filter((j) => !done.includes(j));
  for (const j of done) {
    const k = j.k ?? stdK(g, j.youth);
    const had = scoutReport(g, j.id) ?? 0; // vorhandenes Wissen bleibt
    s.reports[j.id] = { k: Math.max(k, had), date: today };
    if (j.grp) {
      // Gruppe: Bericht still, eine Sammelnachricht, wenn der Scout zurück ist.
      const names = ((s.grpDone ??= {})[j.grp] ??= []);
      names.push(`${j.name} (${j.clubName})`);
      if (s.jobs.some((o) => o.grp === j.grp) || done.slice(done.indexOf(j) + 1).some((o) => o.grp === j.grp)) continue;
      delete s.grpDone[j.grp];
      if (!Object.keys(s.grpDone).length) delete s.grpDone;
      pushMessage(personOf(g).messages, makeMessage({
        date: today, category: 'transfer', from: 'Scouting', relatedId: j.id,
        subject: `Scoutingberichte: ${names.length} Spieler`,
        shortText: `Dein Scout ist zurück und hat ${names.length} Spieler beobachtet.`,
        bodyText: `Dein Scout ist zurück. Beobachtet hat er:\n${names.map((n) => `• ${n}`).join('\n')}\n\nStärke, Potenzial und Marktwert kennst du jetzt zu etwa ${Math.round((j.target ?? k) * 100)} % – die Berichte findest du unter Transfermarkt › Scouting und im Spielerpool (Filter „Gescoutet“).`,
      }));
      continue;
    }
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'transfer', from: 'Scouting', relatedId: j.id,
      subject: `Scoutingbericht: ${j.name}`,
      shortText: `Dein Scout hat ${j.name} (${j.clubName}) beobachtet.`,
      bodyText: `Dein Scout ist von ${j.clubName} zurück und hat ${j.name} mehrfach gesehen. Stärke, Potenzial und Marktwert sind jetzt ${j.target ? `zu etwa ${Math.round(j.target * 100)} % bekannt` : 'deutlich genauer eingeschätzt'} – du findest ihn unter Transfermarkt › Spielerpool (Filter „Gescoutet“) und unter Transfermarkt › Scouting.`,
    }));
  }
  startQueued(g, nowOf);
  const ids = Object.keys(s.reports);
  if (ids.length > MAX_REPORTS) {
    ids.sort((a, b) => s.reports[a].date.localeCompare(s.reports[b].date));
    for (const id of ids.slice(0, ids.length - MAX_REPORTS)) delete s.reports[id];
  }
}
