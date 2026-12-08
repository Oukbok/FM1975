// =============================================================================
// Entwicklungs-Engine 2.0
// -----------------------------------------------------------------------------
// 1) Jede Woche sammelt JEDER Profi verdeckt Entwicklungspunkte:
//      Fortschritt = Basis(Alter) · Training · Spielpraxis · Charakter · Umfeld
//                    · Abstand zum Potenzial · Epoche
//    Ab ~29 Jahren kommt Abbau dazu (Epoche verschiebt den Beginn).
// 2) In den Bewertungsrunden (Herbst, Winter, Saisonende) werden die Punkte
//    ausgezahlt: auf die für die Position wichtigen Attribute verteilt, die
//    Gesamtstärke ergibt sich daraus. Dazu Durchbrüche, Spätzünder, Knicke.
// 3) Das wahre Potenzial (Grundpotenzial + Entfaltung) ist verdeckt; die Sterne
//    sind eine Scout-Einschätzung mit Spanne (siehe engine/scouting.ts).
// 4) Das Trainerteam steht jedem Spieler gegenüber (engine/coaching.ts): Niveau unter dem
//    Potenzial → die letzten Punkte bleiben liegen; Niveau klar über dem Spieler → er lernt
//    schneller; in den Bewertungsrunden gelegentlich Schub bzw. Abzug.
// Alle Vereine nutzen dieselbe Formel – nur Training/Spielzeit/Trainerteam unterscheiden sich.
// =============================================================================
import { applyCharacterRound, charReasons } from './characterGrowth';
import { boostText, notePeak, teamBoostRound, type BoostChange } from './teamBoost';
import { bodyAge, declineMul, growthMul, matureShift, naturalDrift } from './attributeAging';
import { baseWeeklyRate, eraFactors, GK_AGE_SHIFT } from './ageCurve';
import { hashStr, mulberry32 } from './leagues';
import { applyProGem } from './gems';
import { Player, Club, AttributeKey, potentialToStars, clampStars } from '../types';
import { weightsFor, positionSuitability } from './positions';
import { mergeGains, pickGrowthKey, type AttrGain } from './attrGrowth';
import { attrCap, profOverallFactor } from './attrCaps';
import { updateScoutEstimate } from './scouting';
import { ageCeiling, declineShiftOf, maturityGrowth, POT_CAP, tempoFactor, unfoldedPotential, youngTop } from './talent';
import { addDevPoints, DevLog, newDevLog, RatingReason } from './devLog';
import { creditStrength, trainWeek, type AttrChange } from './attrTraining';
import { candidates, periodOf, rollEvents, snapshotOf, type Period, type RatingEvent } from './ratingEvents';
import { ATTRIBUTE_LABELS_DE } from '../types';
import { seasonExperience } from './experience';
import { coachPotCut, declineFactor, dragChance, pushChance, teachFactor } from './coaching';

/** Ergebnis der Leistungsbewertung je Spieler (auch bei change === 0). */
export interface RatingResult {
  playerId: string;
  playerName: string;
  clubId: string;
  clubShort: string;
  position: string;
  age: number;
  oldOverall: number;
  newOverall: number;
  change: number;
  isUserClub: boolean;
  /** Besonderes Ergebnis für die Einblendung. */
  tag?: 'Durchbruch' | 'Spätzünder' | 'Knick' | 'Juwel';
  /** Begründung aus dem Entwicklungs-Protokoll (engine/ratingReasons.ts), nach Gewicht sortiert. */
  reasons?: RatingReason[];
  /** Kein vollständiges Protokoll (alter Spielstand, Neuzugang): allgemeine Begründung. */
  generic?: boolean;
  /** Teambonus neu/aufgewertet/verloren (engine/teamBoost.ts). */
  boost?: BoostChange;
  /** Wobei er besser geworden ist (Werte mit Grund, engine/attrGrowth.ts). */
  gains?: AttrGain[];
  /** Eingetretene Ereignisse (höchstens zwei, engine/ratingEvents.ts). */
  events?: RatingEvent[];
}

export type RatingType = 'small' | 'medium' | 'large' | 'wm';

// -----------------------------------------------------------------------------
// Hilfen & Migration
// -----------------------------------------------------------------------------
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Ergänzt fehlende 2.0-Felder (alte Spielstände, alte Generatoren). */
export function ensureDevFields(p: Player): void {
  const d = p.development;
  if (d.basePotential == null) d.basePotential = Math.max(p.overall, d.potentialAbility ?? p.overall);
  if (d.unfold == null) d.unfold = 0;
  if (d.professionalism == null) fillCharacter(p);
  if (d.devPoints == null) d.devPoints = 0;
  if (d.recentMinutes == null) d.recentMinutes = 0;
  if (d.lastMinutesSeen == null) d.lastMinutesSeen = p.careerStats?.minutesPlayed ?? 0;
  if (d.scoutBias == null) d.scoutBias = ((hash(p.id + 's') % 5) - 2) / 4;
}

/** Ersatz für fehlende Konstanz/Nervenstärke = Werte, mit denen die Match-Engine rechnet (engine/match/skills.ts). */
export const CONSISTENCY_FALLBACK = 60;
export const BIG_MATCH_FALLBACK = 55;

/**
 * Fehlende Charakterwerte fest setzen (alte Spielstände; beim Laden über
 * game/loadMigrations.ts, sonst in `ensureDevFields`): Professionalität/Ehrgeiz/
 * Anpassungsfähigkeit aus der Spieler-ID, Konstanz/Nervenstärke = Engine-Ersatz.
 * Vorhandene Werte bleiben unverändert. Rückgabe: ob etwas gesetzt wurde.
 */
export function fillCharacter(p: Player): boolean {
  const d = p.development;
  if (!d) return false;
  let changed = false;
  const h = hash(p.id);
  if (d.professionalism == null) { d.professionalism = 30 + (h % 60); changed = true; }
  if (d.ambition == null) { d.ambition = 30 + ((h >> 7) % 60); changed = true; }
  if (d.adaptability == null) { d.adaptability = 30 + ((h >> 13) % 60); changed = true; }
  if (d.consistency == null) { d.consistency = CONSISTENCY_FALLBACK; changed = true; }
  if (d.bigMatchTemperament == null) { d.bigMatchTemperament = BIG_MATCH_FALLBACK; changed = true; }
  return changed;
}

function hash(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Wahres (verdecktes) Potenzial. */
export function truePotential(p: Player): number {
  ensureDevFields(p);
  return unfoldedPotential(p);
}

// Epochenfaktoren und Grundrate je Alter: eine Kurve für das laufende Spiel und den Spielstart (engine/ageCurve.ts).
export { baseWeeklyRate, eraFactors } from './ageCurve';

/**
 * Wöchentliche Grundlage der Trainingsarbeit (Protokoll/Begründung): das Tempo eines
 * 21-/22-Jährigen. Das Alter wirkt als Faktor darauf (baseWeeklyRate / TRAINING_BASE).
 */
export const TRAINING_BASE = 0.07;
/** Anteil der Trainingsarbeit an dieser Grundlage; der Rest ist natürliche Reifung. */
export const TRAINING_SHARE = 0.83;
/** Trainingsfaktor in einer Woche mit Verletzung (Reha statt Mannschaftstraining). */
export const INJURED_TRAINING = 0.35;

// -----------------------------------------------------------------------------
// Faktoren
// -----------------------------------------------------------------------------
export interface ClubDevContext {
  /** 0.75 … 1.35: Trainingsqualität (Anlagen, Stab, Plan). */
  training: number;
  /** 0.9 … 1.1: Umfeld (Unruhe im Verein, Erfolg). */
  environment: number;
  /** Optional: individueller Faktor je Spieler (Spezialtrainer, Förderspieler, Philosophie). */
  playerFactor?: (p: Player) => number;
  /** Optional (Protokoll eigener Kader): `training` zerlegt in Ursachen, Produkt = training. */
  trainingParts?: [string, number][];
  /** Optional (Protokoll eigener Kader): `playerFactor` zerlegt in Ursachen, Produkt = playerFactor(p). */
  playerParts?: (p: Player) => [string, number][];
  /**
   * Optional: gewichtete Wochenminuten in der zweiten Mannschaft für junge Profis
   * (game/youthInvest.ts). `proMinutes` = Profi-Minuten dieser Woche.
   */
  reserve?: (p: Player, proMinutes: number) => number;
}

/** Trainingsfaktor eines Vereins. Eigener Verein erhält zusätzlich den Stab-/Plan-Bonus. */
export function clubTrainingFactor(club: Club, extra = 0): number {
  const inf = club.infrastructure;
  const tc = inf?.trainingCenter ?? 1;
  const perf = inf?.performanceCenter ?? 1;
  const rep = club.reputation ?? 60;
  // Anlagen bis +0,20, Leistungszentrum bis +0,08, Vereinsgröße (Trainerstab-Proxy) bis +0,10
  const f = 0.88 + (tc - 1) * 0.05 + (perf - 1) * 0.02 + clamp((rep - 55) / 300, 0, 0.1) + extra;
  return clamp(f, 0.75, 1.35);
}

function practiceFactor(p: Player): number {
  // recentMinutes ≈ gleitende Minuten der letzten ~8 Wochen; 540 ≈ 6 volle Spiele.
  // Junge Profis (≤ 23) sammeln zusätzlich Praxis in der zweiten Mannschaft (gewichtet).
  const reserve = p.age <= 23 ? p.development.reserveMinutes ?? 0 : 0;
  const r = clamp(((p.development.recentMinutes ?? 0) + reserve) / 540, 0, 1);
  return 0.6 + r * 0.8;
}

function characterFactor(p: Player): number {
  const d = p.development;
  // Einsatzwille (Attribut) zählt mit: früh hoch möglich, treibt die Entwicklung (Wunsch Pascal).
  const v = ((d.professionalism ?? 50) * 0.45 + (d.ambition ?? 50) * 0.3 + (p.attributes.workRate ?? 50) * 0.25) / 100; // 0..1
  return 0.7 + v * 0.6;
}

function moraleFactor(p: Player): number {
  return { very_low: 0.88, low: 0.94, okay: 1, good: 1.04, excellent: 1.08 }[p.morale] ?? 1;
}

/**
 * Erreichbares Potenzial: Ist die Spitze der 1. Liga dicht besetzt (Bremse
 * früher), bleiben Weltklasse-Kandidaten (Potenzial ≥ 85) bis zu 2,5 Punkte
 * unter ihrem Potenzial – die Konkurrenz um die Spitze ist größer. Fehlt
 * Weltklasse, wachsen Spieler mit Potenzial ab 82 bis zu 2 Punkte darüber hinaus.
 */
function reachableFull(p: Player): number {
  const pot = truePotential(p);
  const s = eliteShift + eraOffset;
  if (s < 0) return pot >= 85 ? Math.max(84, pot + s * 0.5) : pot;
  return pot >= 82 ? pot + Math.min(2, s * 0.4) : pot;
}

/**
 * Trainerteam je Verein (gesetzt von game/coachingGame.ts `bindCoaching`): Niveau für
 * Feldspieler/Torhüter und Faktor auf den Abbau der Älteren. Ohne Eintrag (Tests,
 * Vereine außerhalb der Ligen) wirkt kein Trainerteam.
 */
export interface ClubCoaching { level: number; gk: number; old?: number }
let coachingByClub: Map<string, ClubCoaching> | null = null;
export function setClubCoaching(m: Map<string, ClubCoaching> | null): void { coachingByClub = m; }
export const clubCoachingOf = (clubId: string): ClubCoaching | undefined => coachingByClub?.get(clubId);
/** Niveau des Trainerteams, das diesem Spieler gegenübersteht (null = keins hinterlegt). */
export function coachLevelFor(p: Player): number | null {
  const c = coachingByClub?.get(p.clubId);
  return c ? (p.naturalPosition === 'TW' ? c.gk : c.level) : null;
}
/** Punkte Potenzial, die der Spieler unter seinem Trainerteam nicht erreicht (0 = keine Grenze). */
export function coachCutFor(p: Player): number {
  const lvl = coachLevelFor(p);
  return lvl == null ? 0 : coachPotCut(truePotential(p), lvl);
}

/** Erreichbares Potenzial unter dem heutigen Trainerteam. */
function reachablePotential(p: Player): number {
  return reachableFull(p) - coachCutFor(p);
}

function distanceOf(gap: number): number {
  if (gap <= 0) return 0;
  // Weiche Bremse: die letzten Punkte sind am schwersten (nur mit sehr guten Bedingungen erreichbar).
  const f = Math.min(1, gap / 10);
  return gap < 2 ? f * 0.35 : f;
}
/**
 * Feinschliff (Wunsch Pascal: das Potenzial erreicht man nur mit etwas Glück und/oder sehr
 * guten Trainingsbedingungen): Auf den letzten drei Punkten zum erreichbaren Potenzial zählt vor
 * allem die Trainingsqualität (Anlagen, Trainerteam, individuelle Förderung; `training` ≈ 0,9
 * schwach … 1,0 Durchschnitt … 1,3 sehr gut), dazu die Spielpraxis (`practice` 0,6–1,4).
 * Ab 1,5 Punkten Abstand gilt der volle Faktor: Durchschnittstraining (1,0) bleibt fast stehen, gutes (1,1) ≈ ein Drittel
 * (die letzten Punkte kommen dann fast nur mit Glück – knappe Bewertung, Schub, Durchbruch),
 * sehr gutes Training mit Stammplatz ohne Bremse.
 */
export const FINISH_GAP = 3;
export function finishFactor(gap: number, training: number, practice: number): number {
  if (gap >= FINISH_GAP) return 1;
  const f = clamp((training - 1) / 0.3, 0.04, 1) * clamp((practice - 0.7) / 0.6, 0.15, 1);
  const w = clamp((FINISH_GAP - gap) / 1.5, 0, 1);
  return 1 - w * (1 - f);
}

export function distanceFactor(p: Player): number {
  return distanceOf(reachablePotential(p) - (p.development.currentAbility ?? p.overall));
}

/**
 * Weltklasse-Bremse: Ab ELITE_FROM wird jeder weitere Punkt deutlich schwerer
 * (je Punkt −15 %, mindestens 20 % Tempo). Ausnahmetalente (wahres Potenzial
 * über 88) spüren sie später – bis zu 5 Punkte –, weil die Weltklasse für sie
 * noch nicht „die letzten Punkte“ sind.
 * Das Liga-Gleichgewicht (game/leagueBalance.ts) verschiebt den Beginn um
 * −5 … +4 Punkte, wenn die 1. Liga zu viele oder zu wenige Spieler ≥ 85 hat.
 */
const ELITE_FROM = 82;
let eliteShift = 0;
/**
 * Epochen-Ausgleich der Bremse (Vorsteuerung): Mit dem Startkader altern die
 * ersten Stars bis Mitte der 80er heraus, ab 2000 entwickeln Sportwissenschaft
 * und Leistungszentren deutlich mehr Spitzenspieler. Ohne Ausgleich gäbe es
 * 1985–1994 nur ~6 und 2005–2014 ~17 Spieler ≥ 85 (Simulation, 4 Läufe).
 */
let eraOffset = 0;
export function eraEliteOffset(year: number): number {
  if (year < 1983) return 0;
  if (year < 1993) return 1.5;
  if (year < 2002) return -0.5;
  if (year < 2015) return -2;
  return -1.8;
}
export function setEliteShift(points: number): void { eliteShift = clamp(points, -5, 4); }
/** Ausgangszustand für ein neues/geladenes Spiel (game/resetModuleState.ts): kein Trainerteam, keine Bremsen-Verschiebung. */
export function resetDevelopmentState(): void { coachingByClub = null; eliteShift = 0; eraOffset = 0; }
export function eliteBrake(p: Player, training = 1): number {
  // Spitzentraining (große Vereine, gute Anlagen) schiebt die Bremse bis zu 3 Punkte nach hinten:
  // Weltklasse reift eher bei den Spitzenvereinen – der Abstand zu den Kellerkindern bleibt spürbar.
  const talentRoom = clamp((truePotential(p) - 88) * 0.5, 0, 5);
  // Eine spätere Bremse (zu wenige 85er in der Liga) hilft nur bis 88 – die Weltspitze bleibt rar.
  const total = eliteShift + eraOffset;
  const shift = p.overall >= 88 ? Math.min(0, total) : total;
  const over = p.overall - (ELITE_FROM + shift + clamp((training - 0.9) * 8, 0, 3) + talentRoom);
  // Wand der Weltspitze (Wunsch Pascal, Maßstab EA FC: Nr. 1 der Welt 91–93, Nr. 10 ~89):
  // ab 88 – bei sehr großem Potenzial ab Potenzial − 3 – kostet jeder Punkt fast die Hälfte
  // des Tempos. 90+ bleibt wenigen vorbehalten, 93+ den Starspielern der Geschichte.
  const wall = Math.pow(0.55, Math.max(0, p.overall - Math.max(88, truePotential(p) - 3)))
    // Junge Spieler: kurz vor der Höchststärke ihres Alters (engine/talent.ts youngTop) wird es zäh.
    * Math.pow(0.5, Math.max(0, p.overall - (youngTop(p.age) - 2)));
  // Professionalität deckelt die Spitze (engine/attrCaps.ts): ohne sie kein Weltstar.
  const prof = profOverallFactor(p);
  if (over <= 0) return wall * prof;
  return Math.max(0.2, 1 - over * 0.15) * wall * prof;
}

/**
 * Abstand zum Potenzial, getrennt nach Ursache: `potenzial` = Abstand zum eigenen
 * Leistungsvermögen, `trainerdecke` = was das Trainerteam davon abschneidet,
 * `trainerniveau` = Lerntempo aus dem Abstand Trainerteam − Spieler.
 */
function potentialFactors(p: Player): [string, number][] {
  const cur = p.development.currentAbility ?? p.overall;
  const full = distanceOf(reachableFull(p) - cur);
  const lvl = coachLevelFor(p);
  if (lvl == null) return [['potenzial', full]];
  const cut = distanceOf(reachablePotential(p) - cur);
  return [['potenzial', full], ['trainerdecke', full > 0 ? cut / full : 1], ['trainerniveau', teachFactor(lvl, p.overall)]];
}

// -----------------------------------------------------------------------------
// 1) WÖCHENTLICH: Training von unten (alle Profis, engine/attrTraining.ts)
// -----------------------------------------------------------------------------
/**
 * Wochenschritt aller Profis: Reiz aus Training und Einsatzminuten füllt das Konto jedes Werts,
 * ganze Punkte zahlen sofort aus (Wunsch Pascal 12/2026). Talent, Charakter, Trainingsqualität,
 * Trainerteam, Potenzial und Weltklasse-Bremse wirken als Lernfaktor; Alter, Epoche und
 * Langlebigkeit über den Bedarf. Gibt die sichtbaren Änderungen des eigenen Kaders zurück.
 */
export function weeklyDevelopment(
  players: Record<string, Player>,
  clubs: Record<string, Club>,
  year: number,
  ctxFor: (club: Club) => ClubDevContext,
  /** Eigener Verein: täglicher Reiz aus dem Trainingsplan, Protokoll der Änderungen. */
  logClubId?: string,
  /** Datum der Woche (Protokoll, Saisonwechsel der Sättigung). */
  today = `${year}-01-01`,
): Map<string, AttrChange[]> {
  const era = eraFactors(year);
  eraOffset = eraEliteOffset(year);
  const ctxCache = new Map<string, ClubDevContext>();
  const seasonY = Number(today.slice(5, 7)) >= 7 ? Number(today.slice(0, 4)) : Number(today.slice(0, 4)) - 1;
  const out = new Map<string, AttrChange[]>();
  for (const p of Object.values(players)) {
    if (p.isYouth) continue;
    ensureDevFields(p);
    const d = p.development;
    if (d.devLog) delete d.devLog;
    const own = !!logClubId && p.clubId === logClubId;
    // Spielpraxis: Minuten seit letzter Woche.
    const total = p.careerStats?.minutesPlayed ?? 0;
    const delta = Math.max(0, total - (d.lastMinutesSeen ?? total));
    d.lastMinutesSeen = total;
    d.recentMinutes = (d.recentMinutes ?? 0) * 0.88 + delta;

    const club = clubs[p.clubId];
    let ctx = club ? ctxCache.get(club.id) : undefined;
    if (club && !ctx) { ctx = ctxFor(club); ctxCache.set(club.id, ctx); }
    // Zweite Mannschaft: wer bei den Profis nicht spielt, sammelt dort (gewichtete) Minuten.
    let reserveWeek = 0;
    if (p.age <= 23 && (ctx?.reserve || d.reserveMinutes)) {
      const before = d.reserveMinutes ?? 0;
      d.reserveMinutes = Math.round((before * 0.88 + (ctx?.reserve ? ctx.reserve(p, delta) : 0)) * 10) / 10;
      reserveWeek = Math.max(0, d.reserveMinutes - before * 0.88);
    } else if (d.reserveMinutes) d.reserveMinutes = 0;
    if (d.tSY !== seasonY) { delete d.tS; d.tSY = seasonY; }
    const training = ctx?.training ?? 0.9;
    const environment = ctx?.environment ?? 1;
    // Individuelle Förderung (Spezialtrainer, Förderspieler …) ohne den groben Planfaktor – den Plan
    // bildet beim eigenen Verein der echte Reiz der Einheiten ab.
    const pf = ctx?.playerParts ? ctx.playerParts(p).filter(([k]) => k !== 'plan').reduce((f, [, x]) => f * x, 1) : ctx?.playerFactor ? ctx.playerFactor(p) : 1;
    const lvl = coachLevelFor(p);
    const reach = reachablePotential(p);
    const learn = training * pf * characterFactor(p) * tempoFactor(p) * environment * moraleFactor(p)
      * era.growth * maturityGrowth(p)
      * (p.age <= 24 && p.overall >= ageCeiling(p, truePotential(p)) ? 0.3 : 1)
      * eliteBrake(p, training)
      * (lvl == null ? 1 : teachFactor(lvl, p.overall))
      * finishFactor(reach - (d.currentAbility ?? p.overall), training * pf, practiceFactor(p));
    // Abbau: gutes Training und Professionalität bremsen ihn, starke Trainer ebenso.
    const brake = clamp(1 - (training - 0.9) * 0.6 - ((d.professionalism ?? 50) - 50) / 400, 0.65, 1.15);
    const top = p.overall >= 83 ? clamp(1 - (eliteShift + eraOffset) * 0.12, 0.5, 1.6) : 1;
    const coach = lvl == null ? 1 : declineFactor(lvl, p.overall) * (p.age >= 30 ? coachingByClub?.get(p.clubId)?.old ?? 1 : 1);
    // Einmalige Gutschriften (Trainingslager, Halle, Mentor …) zahlen in dieser Woche auf die Werte aus.
    const credit = d.devPoints ? creditStrength(p, d.devPoints, today, own) : [];
    d.devPoints = 0;
    const ch = credit.concat(trainWeek(p, {
      minutes: delta, reserve: reserveWeek, learn, decline: brake * top * coach, reach,
      ageShift: era.declineShift + declineShiftOf(p), ai: !own, date: today, log: own,
    }));
    if (ch.length) {
      refreshOverall(p);
      if (own) out.set(p.id, ch);
    }
  }
  return out;
}

// -----------------------------------------------------------------------------
// 2) BEWERTUNGSRUNDE: nur Ereignisse (engine/ratingEvents.ts)
// -----------------------------------------------------------------------------
/**
 * Verteilt eine OVR-Änderung auf die Attribute (nur noch beim Erzeugen von Spielern,
 * engine/careerShape.ts): Aufwertung nach Gründen mit Deckeln und Punktkosten, Abbau nach Alterskurve.
 */
export function applyOverallChange(p: Player, change: number, rnd: () => number = Math.random): AttrGain[] {
  const gains: AttrGain[] = [];
  if (change === 0) return gains;
  const w = weightsFor(p.naturalPosition) as Partial<Record<AttributeKey, number>>;
  const keys = Object.keys(w) as AttributeKey[];
  const target = p.overall + change;
  const pot = truePotential(p);
  let guard = 0;
  while (guard++ < 120) {
    const cur = positionSuitability(p, p.naturalPosition);
    if ((change > 0 && cur >= target) || (change < 0 && cur <= target)) break;
    let k: AttributeKey;
    if (change > 0) {
      const pick = pickGrowthKey(p, keys, w, pot, rnd, gains);
      if (!pick) break;
      k = pick.k;
      gains.push({ k, d: 1, why: pick.why, pos: pick.pos });
    } else {
      const pool = keys.filter((key) => (p.attributes[key] ?? 0) > 5).map((key) => ({ key, s: (w[key] ?? 1) * declineMul(key, bodyAge(p)) })).filter((x) => x.s > 0);
      const sum = pool.reduce((a, x) => a + x.s, 0);
      let r = rnd() * sum;
      k = pool.length ? pool[pool.length - 1].key : keys[0];
      for (const x of pool) { r -= x.s; if (r <= 0) { k = x.key; break; } }
      if (!pool.length) break;
    }
    (p.attributes as any)[k] = clamp((p.attributes[k] ?? 50) + (change > 0 ? 1 : -1), 1, 99);
  }
  refreshOverall(p);
  return mergeGains(gains);
}

/** Gesamtstärke und Positionswerte aus den Attributen neu berechnen. */
export function refreshOverall(p: Player): void {
  p.overall = positionSuitability(p, p.naturalPosition);
  p.development.currentAbility = p.overall;
  notePeak(p);
  const ratings: Partial<Record<string, number>> = { [p.naturalPosition]: p.overall };
  for (const pos of p.secondaryPositions ?? []) ratings[pos] = positionSuitability(p, pos);
  p.positionRatings = ratings as Player['positionRatings'];
}

/** Entfaltung des Potenzials zum Saisonende (Spielpraxis, Professionalität, schwere Verletzung). */
function unfoldRound(p: Player): void {
  const d = p.development;
  if (p.age > 23) return;
  const practice = practiceFactor(p);
  let du = 0;
  if (practice >= 1.15 && (d.professionalism ?? 50) >= 55) du += 1;
  if (practice >= 1.3 && p.form >= 65) du += 1;
  if (practice <= 0.75) du -= 1;
  if (p.injury && (p.injury.severity === 'severe' || p.injury.severity === 'critical')) du -= 1;
  const floor = Math.max(-6, Math.min(d.unfold ?? 0, p.overall - (d.basePotential ?? p.overall)));
  d.unfold = clamp((d.unfold ?? 0) + clamp(du, -2, 2), floor, 6);
}

/** Optionen der Runde: nur bestimmte Spieler (WM-Runde) mit Turnierdaten, Tabellenlage je Verein. */
export interface RatingRoundOpts {
  only?: Map<string, { apps: number; goals: number; res?: string }>;
  tableLow?: (clubId: string) => number;
  rnd?: () => number;
}

/**
 * Bewertungsrunde für ALLE Spieler (bzw. nur `opts.only`): höchstens zwei Ereignisse je Spieler,
 * dazu Teambonus, Charakter, Scout-Einschätzung, Entfaltung (Saisonende) und verborgene Juwelen.
 * Ergebnisliste nur für den eigenen Verein (für die Zeremonie).
 */
export function runRatingCeremony(
  players: Record<string, Player>,
  clubs: Record<string, Club>,
  managedClubId: string,
  type: RatingType,
  dateISO: string,
  scoutQuality = 0.5,
  /** Anlass für das Protokoll im Spielerprofil, z. B. „Winter-Bewertung“. */
  label = 'Bewertung',
  opts: RatingRoundOpts = {},
): RatingResult[] {
  const managed = clubs[managedClubId];
  const managedIds = new Set(managed ? managed.playerIds : []);
  const results: RatingResult[] = [];
  const seasonY = Number(dateISO.slice(5, 7)) >= 7 ? Number(dateISO.slice(0, 4)) : Number(dateISO.slice(0, 4)) - 1;
  const round: Period['round'] = type === 'wm' ? 'wm' : type === 'large' ? 'season' : 'winter';
  const year = Number(dateISO.slice(0, 4));
  eraOffset = eraEliteOffset(year);
  // Pflichtspiele je Verein im Zeitraum = höchste Einsatzzahl im Kader.
  const games = new Map<string, number>();
  if (round !== 'wm') for (const c of Object.values(clubs)) {
    let mx = 0;
    for (const id of c.playerIds) {
      const p = players[id]; if (!p) continue;
      const snap = p.development.evSnap;
      const a = p.seasonStats.appearances - (snap && snap.y === seasonY ? snap.appearances ?? 0 : 0);
      if (a > mx) mx = a;
    }
    games.set(c.id, mx);
  }
  for (const p of Object.values(players)) {
    if (p.isYouth) continue;
    const t = opts.only?.get(p.id);
    if (opts.only && !t) continue;
    ensureDevFields(p);
    const d = p.development;
    const old = p.overall;
    const club = clubs[p.clubId];
    const rnd = opts.rnd ?? mulberry32(hashStr(`ev|${p.id}|${dateISO}`));
    const events: RatingEvent[] = [];
    if (round === 'season') unfoldRound(p);
    // Verborgenes Juwel: der Knoten platzt zur Saison-Bewertung (engine/gems.ts).
    if (round === 'season' && applyProGem(p)) {
      const ch = creditStrength(p, d.devPoints ?? 0, dateISO, managedIds.has(p.id));
      d.devPoints = 0;
      const fx = ch.map((c) => [c.k, c.to - c.v, c.v] as [AttributeKey, number, number]);
      if (fx.length) events.push({ key: 'juwel', name: 'Der Knoten ist geplatzt', good: true, chance: 100, why: 'Ein verborgenes Talent kommt zum Vorschein.', fx });
    }
    const per = periodOf(p, club, seasonY, round, games.get(p.clubId) ?? 0, opts.tableLow ? opts.tableLow(p.clubId) : 0.5);
    if (t) { per.tApps = t.apps; per.tGoals = t.goals; per.tRes = t.res; }
    const reach = reachablePotential(p);
    const cand = candidates(p, per, truePotential(p));
    events.push(...rollEvents(p, cand, reach, rnd).slice(0, Math.max(0, 2 - events.length)));
    if (round !== 'wm') d.evSnap = snapshotOf(p, club, seasonY);
    refreshOverall(p);
    // Teambonus der Führungsspieler, Charakter-Entwicklung und Scouts: nur in den festen Runden.
    const boost = round === 'wm' ? null : teamBoostRound(p, mulberry32(hashStr(`tb|${p.id}|${dateISO}`)), true);
    const charWhy = round === 'wm' ? [] : charReasons(applyCharacterRound(p));
    if (round !== 'wm') updateScoutEstimate(p, managedIds.has(p.id) ? scoutQuality : 0.2, managedIds.has(p.id));
    const change = p.overall - old;
    d.lastRatingChange = change;
    if (change !== 0) {
      d.abilityHistory.push({ date: dateISO, ability: p.overall });
      if (d.abilityHistory.length > 40) d.abilityHistory.splice(0, d.abilityHistory.length - 40);
    }
    if (managedIds.has(p.id)) {
      const reasons: RatingReason[] = [
        ...(boost ? [{ k: 'teambonus', v: 0, text: boostText(boost) }] : []),
        ...events.map((e) => ({ k: `ev:${e.key}`, v: 0, text: `${e.name}: ${e.fx.map(([k, , n]) => `${ATTRIBUTE_LABELS_DE[k] ?? k} ${n > 0 ? '+' : '−'}${Math.abs(n)}`).join(', ')}` })),
        ...charWhy,
      ];
      results.push({
        playerId: p.id, playerName: p.fullName, clubId: managedClubId, clubShort: managed?.shortName ?? '—',
        position: p.naturalPosition, age: p.age, oldOverall: old, newOverall: p.overall, change, isUserClub: true,
        reasons, boost: boost ?? undefined, events,
      });
      const log = d.ratingLog ?? (d.ratingLog = []);
      const exp = Math.round(p.attributes.experience ?? 0);
      const expWhy = experienceReason(p, log[log.length - 1]?.exp, exp);
      log.push({ date: dateISO, label, old, new: p.overall, change, reasons: [...reasons, ...(expWhy ? [expWhy] : [])], exp, events });
      if (log.length > 9) log.splice(0, log.length - 9);
    }
  }
  // Spannung: erst die Kleinen, die größten Sprünge zuletzt.
  results.sort((a, b) => (a.events?.length ?? 0) - (b.events?.length ?? 0) || Math.abs(a.change) - Math.abs(b.change));
  return results;
}

/** Zeile im Bewertungsprotokoll: Erfahrung seit der letzten Bewertung (wirkt nicht auf die Stärke). */
function experienceReason(p: Player, before: number | undefined, now: number): RatingReason | null {
  if (before == null || now <= before) return null;
  const top = seasonExperience(p)[0]?.[0];
  return { k: 'erfahrung', v: 0, text: `Erfahrung ${before} → ${now}${top ? ` (vor allem ${top})` : ''}` };
}

/**
 * Vorschau eine Woche vor der Runde: der Co-Trainer nennt die Spieler mit der höchsten
 * Ereignis-Chance (aus derselben Kandidatenliste wie die Runde). Ein schwaches Trainerteam
 * übersieht eher etwas.
 */
export function ratingTendencies(players: Player[], club: Club | undefined, dateISO: string, round: 'winter' | 'season', staffQuality: number, tableLow = 0.5): { player: Player; up: boolean; name: string; chance: number }[] {
  const seasonY = Number(dateISO.slice(5, 7)) >= 7 ? Number(dateISO.slice(0, 4)) : Number(dateISO.slice(0, 4)) - 1;
  let games = 0;
  for (const p of players) {
    const snap = p.development?.evSnap;
    games = Math.max(games, p.seasonStats.appearances - (snap && snap.y === seasonY ? snap.appearances ?? 0 : 0));
  }
  const seen = clamp(0.55 + staffQuality * 0.45, 0.55, 1);
  const out: { player: Player; up: boolean; name: string; chance: number }[] = [];
  for (const p of players) {
    if (p.isYouth) continue;
    ensureDevFields(p);
    const per = periodOf(p, club, seasonY, round, games, tableLow);
    const best = candidates(p, per, truePotential(p)).sort((a, b) => b.chance - a.chance)[0];
    if (!best || best.chance < 15) continue;
    if (hashStr(`tend|${p.id}|${dateISO}`) % 100 >= seen * 100) continue;
    out.push({ player: p, up: best.good, name: best.name, chance: best.chance });
  }
  return out.sort((a, b) => b.chance - a.chance).slice(0, 5);
}

/** Aktualisiert das Alter aller Spieler zum aktuellen Datum (UTC). */
export function updateAges(players: Record<string, Player>, currentDateISO: string): void {
  const now = new Date(currentDateISO + 'T00:00:00Z');
  // Schneller Weg ohne Date-Objekte (täglich für alle Spieler): nur für eindeutige Daten „JJJJ-MM-TT“
  // mit Tag ≤ 28 (immer gültig) – sonst wie bisher über Date (normalisiert z. B. den 30.2.).
  const ny = now.getUTCFullYear(), nmd = (now.getUTCMonth() + 1) * 100 + now.getUTCDate();
  for (const p of Object.values(players)) {
    const d = p.dateOfBirth;
    if (typeof d === 'string' && d.length === 10 && d[4] === '-' && d[7] === '-') {
      const y = +d.slice(0, 4), m = +d.slice(5, 7), day = +d.slice(8, 10);
      if (y >= 1000 && m >= 1 && m <= 12 && day >= 1 && day <= 28) { p.age = ny - y - (nmd < m * 100 + day ? 1 : 0); continue; }
    }
    const dob = new Date(p.dateOfBirth + 'T00:00:00Z');
    let age = now.getUTCFullYear() - dob.getUTCFullYear();
    const m = now.getUTCMonth() - dob.getUTCMonth();
    if (m < 0 || (m === 0 && now.getUTCDate() < dob.getUTCDate())) age--;
    p.age = age;
  }
}

/** Sterne aus einem Potenzialwert (für Anzeigen). */
export function starsFor(potential: number): number {
  return clampStars(potentialToStars(potential));
}
