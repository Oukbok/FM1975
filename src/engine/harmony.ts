// =============================================================================
// HARMONIE ZWISCHEN SPIELERN (Wunsch Pascal: Verbindungen zu den Nachbarn in der
// Aufstellung – beruhend auf Zwischenmenschlichem und darauf, wie lange Spieler
// schon zusammen spielen, auch bei früheren Vereinen)
// -----------------------------------------------------------------------------
// Je Paar ein Wert 0–100 aus drei Bausteinen (je 0–100):
//   50 % Zusammenspiel · 20 % gemeinsame Vergangenheit · 30 % Persönliches
//
// ZUSAMMENSPIEL  gemeinsame Pflichtspiel-Minuten im jetzigen Verein, gerechnet in
//   „Spielen“ (90 Minuten). Minuten als direkte Nachbarn (engine/lineupLinks.ts)
//   zählen doppelt. Sättigung 1 − e^(−Spiele/20): 10 Spiele ≈ 39 %, 30 ≈ 78 %,
//   60 ≈ 95 % (als Nachbarn in der halben Zeit). Gemeinsames Training zählt wenig,
//   aber stetig (ein Monat im selben Kader ≈ ein halbes Spiel, höchstens 10),
//   jedes gemeinsame Trainingslager der letzten zwei Jahre 1,5 Spiele (höchstens
//   drei Lager). Wer länger als fünf Monate nicht zusammen spielt, verliert langsam
//   (≈ ein Drittel je Jahr) – nie unter das, was die gemeinsame Vergangenheit
//   hergibt (drei Spiele je gemeinsamem Jahr, höchstens 24).
// VERGANGENHEIT  gemeinsame Jahre: im jetzigen Verein, bei früheren Vereinen (aus
//   den Saison-Stationen `history.stations`, gewichtet nach Einsätzen), dieselbe
//   Jugend (+1,5 Jahre), gemeinsame Länderspiele (bis +3 Jahre).
//   Wert 1 − e^(−Jahre/3,5): 1 Jahr 25, 3 Jahre 58, 6 Jahre 82.
// PERSÖNLICHES   engine/harmonyPersonal.ts (Sprache, Mentor, Charakter,
//   Konkurrenz) plus Ereignisse: Freundschaft und Streit.
//
// STUFEN (Anzeige nur als Wort): Blind ≥ 85 · Gut ≥ 65 · Okay ≥ 45 · Fremd < 45,
//   und Reibung bei aktivem Streit oder Persönlichem unter 20 – egal wie der Rest ist.
//
// WIRKUNG (Wunsch Pascal: „Gute Chemie stärkt beide Spieler um bis zu 3 %“): jede
//   Nachbar-Verbindung gibt beiden Spielern einen Stärke-Faktor – Blind +3 %,
//   Gut +1,5 %, Okay 0, Fremd −1 %, Reibung −3 %, dazwischen stetig nach Wert
//   (`linkBoost`). Der Faktor eines Spielers ist der Mittelwert über seine
//   Verbindungen, begrenzt auf ±3 % (`playerBoosts`); er wirkt in der Match-Engine
//   auf alle seine Aktionen (engine/match/state.ts). Bei Reibung kommen Pässe
//   zwischen den beiden etwas seltener an (engine/match/attack.ts).
//
// SPEICHER (optional `Club.harmony`, schlank): nur Paare mit gemeinsamer Spielzeit,
//   Schlüssel aus zwei Kader-Nummern („3.7“), Wert = drei ganze Zahlen. Vergangenheit
//   und Persönliches werden nie gespeichert, sondern aus vorhandenen Daten gerechnet.
//   Verlässt ein Spieler den Verein, werden seine Paare gelöscht – die gemeinsamen
//   Jahre stehen in den Saison-Stationen beider Spieler und zählen von dort weiter.
//
// Reine Rechnung. Ablauf, Ereignisse, Nachrichten, Migration: game/harmonyGame.ts.
// =============================================================================
import type { Club, Player } from '../types';
import { originClubOf } from './persona';
import { hash01 } from './transferMarket';
import { HarmonyFactor, languageOfNat, personalFactors, personalValue } from './harmonyPersonal';

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

// --- Spielstand-Teil ------------------------------------------------------------
/** Anlass eines Ereignisses. Freundschaft: zimmer, erfolg, abend · Streit: kritik, neid, rangelei. */
export type HarmonyCause = 'zimmer' | 'erfolg' | 'abend' | 'kritik' | 'neid' | 'rangelei';
/** Freundschaft (`k: 'f'`) oder Streit (`k: 's'`) zwischen zwei Spielern. */
export interface HarmonyEvent {
  a: string;
  b: string;
  k: 'f' | 's';
  c: HarmonyCause;
  /** Tag des Ereignisses (Tage seit 1.1.1970). */
  d: number;
  /** Streit: letzter Tag, an dem er noch schwelt. */
  u?: number;
}
/** Paar-Eintrag: [gemeinsame Spiele × 10, davon als Nachbarn × 10, letzter gemeinsamer Einsatz (Tag)]. */
export type PairTuple = [number, number, number];
export interface HarmonyStore {
  v: 1;
  /** Tag, ab dem der Verein gemeinsame Minuten mitschreibt (Tage seit 1.1.1970). */
  t0: number;
  /** Kader-Nummern: Position in der Liste = Nummer des Spielers; '' = frei. */
  r: string[];
  /** Paare mit gemeinsamer Spielzeit: „kleinere.größere“ Kader-Nummer → Eintrag. */
  p: Record<string, PairTuple>;
  /** Freundschaften und Streit. */
  e?: HarmonyEvent[];
  /** Trainingslager der letzten zwei Jahre (Tag der Rückkehr). */
  c?: number[];
  /** Zähler der Saison: [Saisonjahr, Nachrichten, Freundschaften, Streit]. */
  n?: [number, number, number, number];
}

/** Tage seit 1.1.1970 zu einem ISO-Datum (UTC). */
export function dayNo(iso: string): number {
  return Math.floor(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000);
}
export const isoOfDay = (d: number): string => new Date(d * 86400000).toISOString().slice(0, 10);

export const emptyHarmony = (today: string): HarmonyStore => ({ v: 1, t0: dayNo(today), r: [], p: {} });
export const validHarmony = (s: HarmonyStore | undefined): s is HarmonyStore => !!s && s.v === 1 && Array.isArray(s.r) && !!s.p;

// --- Landessprache (Modul-Zustand, gesetzt von game/harmonyGame.ts `bindHarmony`) --
let LAND = 'Deutsch';
/** Sprache des Heimatlands aus dessen Länderkürzel; ohne Angabe Deutsch. */
export function setHarmonyLand(nat?: string): void { LAND = nat ? languageOfNat(nat) : 'Deutsch'; }

// --- Kader-Nummern ---------------------------------------------------------------
const idxCache = new WeakMap<string[], Map<string, number>>();
function indexOf(s: HarmonyStore, id: string): number {
  let m = idxCache.get(s.r);
  if (!m) { m = new Map(); s.r.forEach((x, i) => { if (x) m!.set(x, i); }); idxCache.set(s.r, m); }
  const i = m.get(id);
  return i != null && s.r[i] === id ? i : -1;
}
function indexFor(s: HarmonyStore, id: string): number {
  let i = indexOf(s, id);
  if (i >= 0) return i;
  i = s.r.indexOf('');
  if (i < 0) i = s.r.length;
  s.r[i] = id;
  idxCache.get(s.r)?.set(id, i);
  return i;
}
const pairKey = (i: number, j: number) => (i < j ? `${i}.${j}` : `${j}.${i}`);
/** Gespeicherter Eintrag eines Paars (oder undefined). */
export function pairTuple(s: HarmonyStore, a: string, b: string): PairTuple | undefined {
  const i = indexOf(s, a), j = indexOf(s, b);
  return i < 0 || j < 0 ? undefined : s.p[pairKey(i, j)];
}

// --- Sättigung und Abbau ---------------------------------------------------------
/** Spiele bis zur e-Schwelle der Sättigung. */
export const PLAY_TAU = 20;
/** Zusammenspiel (0–100) aus „Spielen“. */
export const playSaturation = (games: number): number => 100 * (1 - Math.exp(-Math.max(0, games) / PLAY_TAU));
/** Tage ohne gemeinsamen Einsatz, ab denen das Zusammenspiel nachlässt … */
export const IDLE_GRACE = 150;
/** … und Zeitkonstante des Abbaus in Tagen (≈ ein Drittel je Jahr). */
export const IDLE_TAU = 900;
export const TRAIN_DAYS_PER_GAME = 60;
export const TRAIN_CAP = 10;
export const CAMP_GAMES = 1.5;
export const CAMP_MAX = 3;
export const CAMP_KEEP_DAYS = 730;
const idleFactor = (idle: number) => (idle <= IDLE_GRACE ? 1 : Math.exp(-(idle - IDLE_GRACE) / IDLE_TAU));

/**
 * Gemeinsame Minuten eines Pflichtspiels verbuchen (engine/match/finish.ts).
 * @param mins   gemeinsame Minuten auf dem Platz
 * @param nbMins davon als direkte Nachbarn
 */
export function addPairMinutes(s: HarmonyStore, a: string, b: string, mins: number, nbMins: number, day: number): void {
  if (mins <= 0) return;
  const k = pairKey(indexFor(s, a), indexFor(s, b));
  const t = s.p[k];
  if (!t) { s.p[k] = [Math.round(mins / 9), Math.round(nbMins / 9), day]; return; }
  const f = idleFactor(day - t[2]);
  t[0] = Math.round(t[0] * f + mins / 9);
  t[1] = Math.round(t[1] * f + nbMins / 9);
  t[2] = day;
}
/** Vorbelegung eines Paars (neues Spiel, alter Spielstand): nie kleiner machen. */
export function seedPair(s: HarmonyStore, a: string, b: string, games: number, nbGames: number, day: number): void {
  if (games < 0.5) return;
  const k = pairKey(indexFor(s, a), indexFor(s, b));
  const t = s.p[k];
  if (!t) s.p[k] = [Math.round(games * 10), Math.round(nbGames * 10), day];
}
/**
 * Abgänge austragen: Paare und Ereignisse von Spielern, die nicht mehr im Kader stehen, löschen
 * (ihre gemeinsamen Jahre stehen in den Saison-Stationen). Alte Trainingslager und beendeter Streit entfallen.
 */
export function pruneHarmony(s: HarmonyStore, squad: readonly string[], day: number): void {
  const here = new Set(squad);
  const gone = new Set<number>();
  s.r.forEach((id, i) => { if (id && !here.has(id)) gone.add(i); });
  if (gone.size) {
    for (const k of Object.keys(s.p)) {
      const dot = k.indexOf('.');
      if (gone.has(+k.slice(0, dot)) || gone.has(+k.slice(dot + 1))) delete s.p[k];
    }
    for (const i of gone) s.r[i] = '';
    while (s.r.length && s.r[s.r.length - 1] === '') s.r.pop();
    idxCache.delete(s.r);
  }
  if (s.e) {
    s.e = s.e.filter((e) => here.has(e.a) && here.has(e.b) && (e.k === 'f' || (e.u ?? 0) >= day));
    if (!s.e.length) delete s.e;
  }
  if (s.c) {
    s.c = s.c.filter((c) => day - c < CAMP_KEEP_DAYS);
    if (!s.c.length) delete s.c;
  }
}

// --- Vereinszugehörigkeit -------------------------------------------------------
/**
 * Tag, seit dem der Spieler beim jetzigen Verein ist: letzter fester Wechsel (Leihe und Rückkehr
 * übersprungen), sonst Eintritt in die Jugend, sonst Jahr aus der ID nachträglich erzeugter Spieler,
 * sonst eine feste Annahme vor `t0` (je nach Alter ein bis neun Jahre, nie vor dem 17. Geburtstag).
 */
export function joinedDay(p: Player, t0: number): number {
  const n = p.history?.transfers?.length ?? 0;
  const hit = joinCache.get(p);
  if (hit && hit.n === n && hit.t0 === t0 && hit.y === p.youthJoined && hit.s === p.clubSince) return hit.d;
  const d = joinedDayRaw(p, t0);
  joinCache.set(p, { n, t0, y: p.youthJoined, s: p.clubSince, d });
  return d;
}
const joinCache = new WeakMap<Player, { n: number; t0: number; y?: string; s?: string; d: number }>();
function joinedDayRaw(p: Player, t0: number): number {
  const tr = p.history?.transfers;
  if (tr?.length) {
    for (let i = tr.length - 1; i >= 0; i--) {
      if (tr[i].kind === 'back') { i--; continue; } // Rückkehr + die Leihe davor überspringen
      return dayNo(tr[i].date);
    }
  }
  if (p.clubSince) return dayNo(p.clubSince);
  if (p.youthJoined) return dayNo(p.youthJoined);
  const m = /_r(\d{4})_/.exec(p.id);
  if (m) return dayNo(`${m[1]}-07-01`);
  const born = +p.dateOfBirth.slice(0, 4) || 1950;
  const ageAtT0 = new Date(t0 * 86400000).getUTCFullYear() - born;
  const years = clamp(Math.min(ageAtT0 - 17, 1 + Math.floor(hash01(`hjoin|${p.id}`) * clamp(ageAtT0 - 18, 1, 9))), 0, 12);
  // Wechsel finden zum 1. Juli statt (Spielerprofil › Historie zeigt das Datum, Wunsch Pascal 12/2026).
  const raw = t0 - Math.round(years * 365.25);
  const july = dayNo(`${new Date((raw + 183) * 86400000).getUTCFullYear()}-07-01`);
  return Math.min(t0, july);
}

// --- Bausteine -------------------------------------------------------------------
export interface HarmonyCtx {
  club: Club;
  /** Heute (ISO). */
  today: string;
  /** Stehen beide in der Elf? (Dann keine Konkurrenz um den Platz.) */
  bothPlay?: boolean;
  /** Vereinsnamen für die Begründung früherer Stationen (optional). */
  clubName?: (clubId: string) => string | undefined;
}
export type HarmonyGrade = 'blind' | 'gut' | 'okay' | 'fremd' | 'reibung';
export const GRADE_LABEL: Record<HarmonyGrade, string> = { blind: 'Blind', gut: 'Gut', okay: 'Okay', fremd: 'Fremd', reibung: 'Reibung' };
export const GRADE_INFO: Record<HarmonyGrade, string> = {
  blind: 'Verstehen sich blind.', gut: 'Gut aufeinander abgestimmt.', okay: 'Kommen miteinander zurecht.',
  fremd: 'Kennen die Laufwege des anderen noch nicht.', reibung: 'Zwischen den beiden knirscht es.',
};
export const HARMONY_WEIGHTS = { play: 0.5, past: 0.2, personal: 0.3 } as const;

export interface PairHarmony {
  /** Gesamtwert 0–100 (nicht anzeigen – nur die Stufe). */
  value: number;
  grade: HarmonyGrade;
  /** Bausteine je 0–100. */
  parts: { play: number; past: number; personal: number };
  /** Ein bis drei kurze Sätze, wichtigste Ursache zuerst. */
  reasons: string[];
  /** Aktiver Streit zwischen den beiden. */
  feud: boolean;
  /** Stärke-Faktor dieser Verbindung für beide Spieler (−0,03 … +0,03). */
  boost: number;
}

const WORDS = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const yearsText = (y: number) => (y <= 12 ? `${WORDS[y]} ${y === 1 ? 'Jahr' : 'Jahre'}` : `${y} Jahre`);
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const monthOf = (day: number) => MONTHS[new Date(day * 86400000).getUTCMonth()];

const FEUD_TEXT: Record<string, string> = { kritik: 'Streit nach öffentlicher Kritik', neid: 'Streit ums Gehalt', rangelei: 'Streit nach einer Rangelei im Training' };
const FRIEND_TEXT: Record<string, string> = {
  zimmer: 'Seit dem Trainingslager befreundet – sie teilten sich das Zimmer.',
  erfolg: 'Der gemeinsame Erfolg hat die beiden zusammengeschweißt.',
  abend: 'Seit einem Mannschaftsabend gute Freunde.',
};

/** Aktive Ereignisse eines Paars. */
export function pairEvents(s: HarmonyStore | undefined, a: string, b: string, day: number): HarmonyEvent[] {
  if (!s?.e) return [];
  return s.e.filter((e) => ((e.a === a && e.b === b) || (e.a === b && e.b === a)) && (e.k === 'f' || (e.u ?? 0) >= day));
}

const youthCache = new WeakMap<Player, string>();
/** Verein, aus dessen Jugend der Spieler kommt ('' = keiner). */
function youthClubOf(p: Player): string {
  let v = youthCache.get(p);
  if (v === undefined) { const o = originClubOf(p.id); v = o.homegrown ? o.clubId ?? '' : ''; youthCache.set(p, v); }
  return v;
}

interface Past { value: number; years: number; clubYears: number; formerYears: number; formerClub?: string; youth: boolean; nat: boolean }
function pastOf(a: Player, b: Player, club: Club, day: number, join: number): Past {
  const clubYears = Math.max(0, (day - join) / 365.25);
  let formerYears = 0, formerClub: string | undefined, best = 0;
  const sa = a.history?.stations, sb = b.history?.stations;
  if (sa?.length && sb?.length) {
    const by: Record<string, number> = {};
    for (const x of sa) {
      if (x.clubId === club.id) continue;
      for (const y of sb) {
        if (y.season !== x.season || y.clubId !== x.clubId) continue;
        const w = clamp(Math.min(x.appearances, y.appearances) / 20, 0.25, 1);
        formerYears += w;
        by[x.clubId] = (by[x.clubId] ?? 0) + w;
        if (by[x.clubId] > best) { best = by[x.clubId]; formerClub = x.clubName; }
      }
    }
  }
  const oa = youthClubOf(a), ob = youthClubOf(b);
  const youth = !!oa && oa === ob && Math.abs(+a.dateOfBirth.slice(0, 4) - +b.dateOfBirth.slice(0, 4)) <= 3;
  const ca = a.intl?.caps ?? 0, cb = b.intl?.caps ?? 0;
  const nat = ca >= 3 && cb >= 3 && a.nationality === b.nationality;
  const years = clubYears + formerYears + (youth ? 1.5 : 0) + (nat ? Math.min(3, Math.min(ca, cb) / 12) : 0);
  return { value: 100 * (1 - Math.exp(-years / 3.5)), years, clubYears, formerYears, formerClub, youth, nat };
}

/** Jahre im Land für die Sprache: Zeit im Verein plus frühere Saisons (grob: jede Station zählt). */
function yearsInLand(p: Player, day: number, join: number): number {
  // Sprachkurs (game/languages.ts): lernt ab Kursbeginn 60 % schneller.
  const course = p.langCourse ? Math.max(0, (day - dayNo(p.langCourse)) / 365.25) * 0.6 : 0;
  return Math.max(0, (day - join) / 365.25) + (p.history?.stations?.filter((s) => s.clubId !== p.clubId).length ?? 0) * 0.6 + course;
}

/** Stärke-Faktor einer Verbindung aus Wert und Stufe: stetig durch Fremd −1 %, Okay 0, Gut +1,5 %, Blind +3 %; Reibung −3 %. */
export function linkBoost(value: number, friction: boolean): number {
  if (friction) return -0.03;
  const pts: [number, number][] = [[25, -0.01], [55, 0], [75, 0.015], [92, 0.03]];
  if (value <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (value <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (value - x0) / (x1 - x0); }
  }
  return 0.03;
}
export const gradeOf = (value: number, friction: boolean): HarmonyGrade =>
  friction ? 'reibung' : value >= 85 ? 'blind' : value >= 65 ? 'gut' : value >= 45 ? 'okay' : 'fremd';

/**
 * Harmonie zweier Spieler desselben Vereins. `withReasons` = false spart die Sätze (Match-Engine).
 * Ohne Speicher am Verein (`club.harmony` fehlt) wird das Zusammenspiel aus der gemeinsamen Zeit geschätzt.
 */
export function harmonyOf(a: Player, b: Player, ctx: HarmonyCtx, withReasons = true): PairHarmony {
  const s = validHarmony(ctx.club.harmony) ? ctx.club.harmony : undefined;
  const day = dayNo(ctx.today);
  const t0 = s?.t0 ?? day;
  const ja = joinedDay(a, t0), jb = joinedDay(b, t0);
  const join = Math.min(day, Math.max(ja, jb));
  const past = pastOf(a, b, ctx.club, day, join);

  // Zusammenspiel
  const t = s ? pairTuple(s, a.id, b.id) : undefined;
  const f = t ? idleFactor(day - t[2]) : 1;
  const tracked = t ? (t[0] + t[1]) / 10 * f : s ? 0 : past.clubYears * 12;
  const floor = Math.min(24, 3 * past.years);
  const train = Math.min(TRAIN_CAP, (day - join) / TRAIN_DAYS_PER_GAME);
  let camps = 0;
  if (s?.c) for (const c of s.c) if (c >= join && day - c < CAMP_KEEP_DAYS) camps++;
  const play = playSaturation(Math.max(tracked, floor) + train + Math.min(CAMP_MAX, camps) * CAMP_GAMES);

  // Persönliches
  const dr = ctx.club.dressingRoom;
  const fs: HarmonyFactor[] = personalFactors({
    a, b, land: LAND, yearsA: yearsInLand(a, day, ja), yearsB: yearsInLand(b, day, jb),
    captainId: dr?.captainId ?? ctx.club.tactics?.captainId, bothPlay: ctx.bothPlay,
  });
  let feud = false, feudText = '';
  for (const e of pairEvents(s, a.id, b.id, day)) {
    if (e.k === 'f') {
      const yrs = (day - e.d) / 365.25;
      fs.push({ key: 'freund', pts: Math.round(clamp(18 - yrs * 10 / 3, 8, 18)), text: FRIEND_TEXT[e.c] ?? FRIEND_TEXT.abend });
    } else if (!feud) {
      feud = true;
      const left = clamp(((e.u ?? day) - day) / Math.max(1, (e.u ?? day) - e.d), 0, 1);
      feudText = `${FEUD_TEXT[e.c] ?? 'Streit'} im ${monthOf(e.d)}.`;
      fs.push({ key: 'streit', pts: -Math.round(10 + 20 * left), text: feudText });
    }
  }
  // Kabinen-Streit des eigenen Vereins (engine/dressingRoom.ts) gilt ebenso.
  if (!feud && dr?.conflicts) {
    for (const c of dr.conflicts) {
      if (((c.a === a.id && c.b === b.id) || (c.a === b.id && c.b === a.id)) && c.until >= ctx.today) {
        feud = true;
        feudText = `Streit in der Kabine im ${monthOf(dayNo(c.since))}.`;
        fs.push({ key: 'streit', pts: -25, text: feudText });
        break;
      }
    }
  }
  const personal = personalValue(fs);
  const W = HARMONY_WEIGHTS;
  const value = Math.round(W.play * play + W.past * past.value + W.personal * personal);
  const friction = feud || personal < 20;
  const out: PairHarmony = {
    value, grade: gradeOf(value, friction), parts: { play: Math.round(play), past: Math.round(past.value), personal },
    reasons: [], feud, boost: linkBoost(value, friction),
  };
  if (!withReasons) return out;

  // Begründung: gewichtete Kandidaten, wichtigste zuerst
  const cands: { w: number; text: string }[] = [];
  const games = t ? Math.round(t[0] / 10) : 0, nb = t ? Math.round(t[1] / 10) : 0;
  const cy = past.clubYears >= 0.75 ? Math.max(1, Math.floor(past.clubYears + 0.05)) : 0;
  const how = nb >= games * 0.5 && nb >= 3 ? 'nebeneinander' : 'zusammen';
  const shown = how === 'nebeneinander' ? nb : games;
  let playText: string;
  if (games >= 3) {
    playText = cy >= 1 ? `${cap(yearsText(cy))} gemeinsam im Verein, ${shown} Spiele ${how}.` : `Erst seit Kurzem im selben Verein, aber schon ${shown} Spiele ${how}.`;
    if (t && f < 0.9) playText = `Lange nicht mehr zusammen gespielt – früher ${shown} Spiele ${how}.`;
  } else if (cy >= 2) playText = `${cap(yearsText(cy))} im selben Kader, aber kaum zusammen auf dem Platz.`;
  else if (past.clubYears < 0.25) playText = 'Kennen sich erst seit wenigen Wochen.';
  else playText = 'Haben noch kaum zusammen gespielt.';
  cands.push({ w: Math.abs(W.play * (play - 55)) + 2, text: playText });
  if (past.formerYears >= 0.75) {
    const fy = Math.max(1, Math.round(past.formerYears));
    cands.push({ w: W.past * past.value * 0.6 + 3, text: `Kennen sich aus ${fy === 1 ? 'einem gemeinsamen Jahr' : `${WORDS[fy] ?? fy} gemeinsamen Jahren`}${past.formerClub ? ` bei ${past.formerClub}` : ' bei einem früheren Verein'}.` });
  }
  if (past.youth) cands.push({ w: 5, text: 'Kommen aus derselben Jugend.' });
  if (past.nat) cands.push({ w: 4.5, text: 'Spielen auch in der Nationalelf zusammen.' });
  for (const x of fs) cands.push({ w: x.key === 'streit' ? 99 : Math.abs(W.personal * x.pts) + (x.pts < 0 ? 1.5 : 1), text: x.text });
  if (!feud && personal < 20) cands.push({ w: 98, text: 'Die beiden können einfach nicht miteinander.' });
  cands.sort((x, y) => y.w - x.w);
  out.reasons = cands.slice(0, 3).map((c) => c.text);
  return out;
}

// --- Aufstellung -----------------------------------------------------------------
/** Faktor je Spieler aus seinen Verbindungen: Mittelwert der Verbindungs-Faktoren, begrenzt auf ±3 %. */
export function playerBoosts(links: readonly { a: string; b: string; boost: number }[]): Record<string, number> {
  const sum: Record<string, number> = {}, n: Record<string, number> = {};
  for (const l of links) {
    for (const id of [l.a, l.b]) { sum[id] = (sum[id] ?? 0) + l.boost; n[id] = (n[id] ?? 0) + 1; }
  }
  const out: Record<string, number> = {};
  for (const id in sum) out[id] = 1 + clamp(sum[id] / n[id], -0.03, 0.03);
  return out;
}
/** Logit-Abzug für Pässe zwischen zwei Spielern mit Reibung (≈ 4 Prozentpunkte weniger Pässe kommen an). */
export const FRICTION_PASS_BIAS = -0.2;
