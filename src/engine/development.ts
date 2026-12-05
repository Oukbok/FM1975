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
import { declineMul, growthMul, matureShift, naturalDrift } from './attributeAging';
import { hashStr, mulberry32 } from './leagues';
import { applyProGem } from './gems';
import { Player, Club, AttributeKey, potentialToStars, clampStars } from '../types';
import { weightsFor, positionSuitability } from './positions';
import { mergeGains, pickGrowthKey, type AttrGain } from './attrGrowth';
import { attrCap, profOverallFactor } from './attrCaps';
import { updateScoutEstimate } from './scouting';
import { ageCeiling, declineShiftOf, maturityGrowth, POT_CAP, tempoFactor, unfoldedPotential, youngTop } from './talent';
import { addDevPoints, decompose, DevLog, logPart, newDevLog, RatingReason } from './devLog';
import { seasonExperience } from './experience';
import { explainRating, PayoutInfo } from './ratingReasons';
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
}

export type RatingType = 'small' | 'medium' | 'large';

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

/** Epochenfaktoren: Sportwissenschaft beschleunigt Entwicklung und verschiebt den Abbau. */
export function eraFactors(year: number): { growth: number; declineShift: number } {
  if (year < 1984) return { growth: 0.92, declineShift: 0 };
  if (year < 1993) return { growth: 0.96, declineShift: 0.5 };
  if (year < 2004) return { growth: 1.0, declineShift: 1 };
  if (year < 2014) return { growth: 1.05, declineShift: 1.5 };
  return { growth: 1.08, declineShift: 2.5 };
}

/**
 * Wöchentliche Grundlage der Trainingsarbeit (Protokoll/Begründung): das Tempo eines
 * 21-/22-Jährigen. Das Alter wirkt als Faktor darauf (baseWeeklyRate / TRAINING_BASE).
 */
export const TRAINING_BASE = 0.07;
/** Anteil der Trainingsarbeit an dieser Grundlage; der Rest ist natürliche Reifung. */
export const TRAINING_SHARE = 0.83;
/** Trainingsfaktor in einer Woche mit Verletzung (Reha statt Mannschaftstraining). */
export const INJURED_TRAINING = 0.35;

/** Wöchentliche Basisrate (OVR-Punkte) nach Alter. Negativ = Abbau. */
export function baseWeeklyRate(age: number, declineShift: number): number {
  const a = age - declineShift;
  // Höhepunkt im Mittel mit 25–28 (Wunsch Pascal: volle Fitness + genug Spielintelligenz):
  // bis 24 etwas langsamer als früher, dafür wachsen 25- bis 27-Jährige noch spürbar;
  // mit später einsetzendem Abbau (Epoche, Langlebigkeit) hält das Plateau bis höchstens 30.
  if (age <= 20) return 0.11;
  if (age <= 22) return 0.07;
  if (age <= 24) return 0.052;
  if (age <= 26) return 0.036;
  if (age <= 30 && a <= 27.5) return 0.022;
  if (age <= 30 && a <= 28.5) return 0.008;
  // Abbau im Alter deutlich steiler (Wunsch Pascal: Teambonus geht mit dem Formverlust).
  if (a <= 30) return -0.03;
  if (a <= 32) return -0.055;
  if (a <= 33) return -0.09;
  if (a <= 34) return -0.12;
  if (a <= 35) return -0.16;
  return -0.21;
}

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
// 1) WÖCHENTLICH: Punkte sammeln (alle Profis)
// -----------------------------------------------------------------------------
export function weeklyDevelopment(
  players: Record<string, Player>,
  clubs: Record<string, Club>,
  year: number,
  ctxFor: (club: Club) => ClubDevContext,
  /** Verein, dessen Kader die Ursachen mitprotokolliert (eigener Verein). */
  logClubId?: string,
): void {
  const era = eraFactors(year);
  eraOffset = eraEliteOffset(year);
  const ctxCache = new Map<string, ClubDevContext>();
  for (const p of Object.values(players)) {
    if (p.isYouth) continue;
    ensureDevFields(p);
    const d = p.development;
    // Protokoll nur für den eigenen Kader; Abgänge verlieren es.
    const logging = !!logClubId && p.clubId === logClubId;
    if (!logging) { if (d.devLog) delete d.devLog; }
    else if (!d.devLog) d.devLog = newDevLog(d.devPoints ?? 0, Math.abs(d.devPoints ?? 0) > 0.05);
    // Spielpraxis: Minuten seit letzter Woche in den gleitenden Wert einrechnen.
    const total = p.careerStats?.minutesPlayed ?? 0;
    const delta = Math.max(0, total - (d.lastMinutesSeen ?? total));
    d.lastMinutesSeen = total;
    d.recentMinutes = (d.recentMinutes ?? 0) * 0.88 + delta;

    const club = clubs[p.clubId];
    let ctx = club ? ctxCache.get(club.id) : undefined;
    if (club && !ctx) { ctx = ctxFor(club); ctxCache.set(club.id, ctx); }
    // Zweite Mannschaft: wer bei den Profis nicht spielt, sammelt dort (gewichtete) Minuten.
    if (p.age <= 23 && (ctx?.reserve || d.reserveMinutes)) {
      const before = d.reserveMinutes ?? 0;
      d.reserveMinutes = Math.round((before * 0.88 + (ctx?.reserve ? ctx.reserve(p, delta) : 0)) * 10) / 10;
      if (logging && d.devLog) d.devLog.res += Math.max(0, d.reserveMinutes - before * 0.88);
    } else if (d.reserveMinutes) d.reserveMinutes = 0;
    const training = ctx?.training ?? 0.9;
    const environment = ctx?.environment ?? 1;
    if (logging && d.devLog) {
      d.devLog.min += delta; d.devLog.weeks += 1;
      if (p.injury) d.devLog.inj += 7;
    }

    // Langlebigkeit verschiebt den Abbau je Spieler um bis zu ±1,5 Jahre (engine/talent.ts).
    const base = baseWeeklyRate(p.age, era.declineShift + declineShiftOf(p));
    let pts: number;
    let factors: [string, number][];
    if (base >= 0) {
      const pf = ctx?.playerFactor ? ctx.playerFactor(p) : 1;
      factors = [
        ['praxis', practiceFactor(p)], ['charakter', characterFactor(p)], ['tempo', tempoFactor(p)], // verdecktes Entwicklungstempo
        ['umfeld', environment], ['moral', moraleFactor(p)],
        ...potentialFactors(p), ['epoche', era.growth],
        ['reife', maturityGrowth(p)], // Frühreife: schneller bis 20, Spätentwickler holen mit 23–27 auf
        ['reifegrad', p.age <= 24 && p.overall >= ageCeiling(p, truePotential(p)) ? 0.3 : 1], // altersgerechter Reifegrad
        ['weltklasse', eliteBrake(p, training)], // die letzten Punkte zur Weltklasse sind die schwersten
        // Feinschliff: die letzten Punkte zum Potenzial nur unter guten Bedingungen.
        // Abstand inkl. der noch nicht ausgezahlten Punkte – sonst springt die nächste Bewertung über die Zone hinweg.
        ['feinschliff', finishFactor(reachablePotential(p) - (d.currentAbility ?? p.overall) - Math.max(0, d.devPoints ?? 0), training * pf, practiceFactor(p))],
        // Verletzt: kein Mannschaftstraining, nur Reha – in dieser Woche kaum Fortschritt.
        ['verletzt', p.injury ? INJURED_TRAINING : 1],
      ];
      pts = base * training * pf;
      for (const [, f] of factors) pts *= f;
      if (logging) {
        factors.unshift(...(ctx?.trainingParts ?? [['training', training] as [string, number]]));
        factors.push(...(ctx?.playerParts ? ctx.playerParts(p) : [['individuell', pf] as [string, number]]));
      }
    } else {
      // Abbau: gutes Training und Professionalität bremsen ihn (bis −35 %), stoppen ihn nicht.
      const brake = clamp(1 - (training - 0.9) * 0.6 - ((d.professionalism ?? 50) - 50) / 400, 0.65, 1.15);
      // Konkurrenzdruck an der Spitze: Ist die 1. Liga mit Weltklasse dicht besetzt (Bremse
      // früher), verlieren alternde Stars (≥ 83) schneller ihren Platz; fehlt Weltklasse,
      // halten sie sich länger (0,5- … 1,6-faches Tempo).
      const top = p.overall >= 83 ? clamp(1 - (eliteShift + eraOffset) * 0.12, 0.5, 1.6) : 1;
      // Trainerteam: starke Trainer bremsen den Abbau, schwache beschleunigen ihn (engine/coaching.ts).
      const lvl = coachLevelFor(p);
      const coach = lvl == null ? 1 : declineFactor(lvl, p.overall) * (p.age >= 30 ? coachingByClub?.get(p.clubId)?.old ?? 1 : 1);
      factors = [['abbau_bremse', brake], ['abbau_spitze', top], ['abbau_trainer', coach]];
      pts = base * brake * top * coach;
    }
    d.devPoints = (d.devPoints ?? 0) + pts;
    if (logging && d.devLog) {
      const base0 = baseWeeklyRate(p.age, era.declineShift);
      let head: number;
      let parts: [string, number][];
      if (base > 0) {
        // Wachstum (Wunsch Pascal: der Hauptanteil kommt aus dem Training): Grundlage ist die
        // wöchentliche Trainingsarbeit im Tempo eines 21-/22-Jährigen (TRAINING_BASE); das Alter
        // ist ein Faktor darauf – Jüngere lernen schneller (+), ab 23 langsamer (−).
        head = TRAINING_BASE;
        // Ein Teil der Grundlage ist natürliche Reifung (Körper, Spielverständnis), der Rest Trainingsarbeit
        // (Wunsch Pascal 12/2026: Training ≈ drei Viertel der Entwicklung).
        logPart(p, 'grundtraining', TRAINING_BASE * TRAINING_SHARE);
        logPart(p, 'reifung', TRAINING_BASE * (1 - TRAINING_SHARE));
        parts = decompose(TRAINING_BASE, [
          ...(base0 > 0 ? [['alter', base0 / TRAINING_BASE], ['langlebig', base / base0]] as [string, number][] : [['langlebig', base / TRAINING_BASE] as [string, number]]),
          ...factors,
        ]);
      } else {
        // Abbau: Grundtempo nach Alter (Epoche) + Verschiebung durch Langlebigkeit, dann die Faktoren.
        head = base;
        logPart(p, base0 >= 0 ? 'alter' : 'abbau', base0);
        logPart(p, 'langlebig', base - base0);
        parts = decompose(base, factors);
      }
      // Rundungsreste der Zerlegung dem größten Beitrag zuschlagen, damit die Summe exakt bleibt.
      let sum = head;
      for (const [, v] of parts) sum += v;
      const rest = pts - sum;
      if (parts.length) { let bi = 0; parts.forEach(([, v], i) => { if (Math.abs(v) > Math.abs(parts[bi][1])) bi = i; }); parts[bi][1] += rest; }
      else logPart(p, base > 0 ? 'grundtraining' : 'abbau', rest);
      for (const [k, v] of parts) logPart(p, k, v);
    }
  }
}

// -----------------------------------------------------------------------------
// 2) BEWERTUNGSRUNDE: Punkte auszahlen
// -----------------------------------------------------------------------------
const PAYOUT_SHARE: Record<RatingType, number> = { small: 0.5, medium: 0.7, large: 1 };
const MAX_STEP: Record<RatingType, number> = { small: 2, medium: 3, large: 6 };

/**
 * Verteilt eine OVR-Änderung auf die Attribute. Aufwertung nach Gründen (engine/attrGrowth.ts:
 * Training, Spiele auf Positionen, Alter, kleiner Rest) mit Deckeln und Punktkosten
 * (engine/attrCaps.ts); Abbau nach Alterskurve, zuerst physisch. Gibt die Zuwächse zurück.
 */
export function applyOverallChange(p: Player, change: number): AttrGain[] {
  const gains: AttrGain[] = [];
  if (change === 0) return gains;
  const w = weightsFor(p.naturalPosition) as Partial<Record<AttributeKey, number>>;
  const keys = Object.keys(w) as AttributeKey[];
  const target = p.overall + change;
  const pot = truePotential(p);
  // Schrittweise Punkte vergeben, bis die Positionsstärke das Ziel erreicht.
  let guard = 0;
  while (guard++ < 120) {
    const cur = positionSuitability(p, p.naturalPosition);
    if ((change > 0 && cur >= target) || (change < 0 && cur <= target)) break;
    let k: AttributeKey;
    if (change > 0) {
      const pick = pickGrowthKey(p, keys, w, pot, Math.random, gains);
      if (!pick) break;
      k = pick.k;
      gains.push({ k, d: 1, why: pick.why, pos: pick.pos });
    } else {
      // Abbau nach Alterskurve: ab Ende 20 vor allem Tempo und Kraft, Kopf und Erfahrung kaum/nie.
      const pool = keys.filter((key) => (p.attributes[key] ?? 0) > 5).map((key) => ({ key, s: (w[key] ?? 1) * declineMul(key, p.age) })).filter((x) => x.s > 0);
      const sum = pool.reduce((a, x) => a + x.s, 0);
      let r = Math.random() * sum;
      k = pool.length ? pool[pool.length - 1].key : keys[0];
      for (const x of pool) { r -= x.s; if (r <= 0) { k = x.key; break; } }
      if (!pool.length) break;
    }
    (p.attributes as any)[k] = clamp((p.attributes[k] ?? 50) + (change > 0 ? 1 : -1), 1, 99);
  }
  // Trainingsschwerpunkt: der Akkumulator wirkt nach, ältere Schwerpunkte verblassen.
  if (change > 0 && p.development.attributeProgress) {
    const acc = p.development.attributeProgress;
    for (const k of Object.keys(acc) as AttributeKey[]) acc[k] = Math.round((acc[k] ?? 0) * 5) / 10;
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

function applyRatingToPlayer(p: Player, type: RatingType, dateISO: string): { change: number; tag?: RatingResult['tag']; info: PayoutInfo; gains: AttrGain[] } {
  ensureDevFields(p);
  const d = p.development;
  let tag: RatingResult['tag'];

  // --- Entfaltung & Sonderfälle nur in der großen Runde ---
  if (type === 'large') {
    if (p.age <= 23) {
      const practice = practiceFactor(p);
      let du = 0;
      if (practice >= 1.15 && (d.professionalism ?? 50) >= 55) du += 1;
      if (practice >= 1.3 && p.form >= 65) du += 1;
      if (practice <= 0.75) du -= 1;
      if (p.injury && (p.injury.severity === 'severe' || p.injury.severity === 'critical')) du -= 1;
      // Entfaltung senkt das wahre Potenzial nie unter die schon erreichte Stärke.
      const floor = Math.max(-6, Math.min(d.unfold ?? 0, p.overall - (d.basePotential ?? p.overall)));
      d.unfold = clamp((d.unfold ?? 0) + clamp(du, -2, 2), floor, 6);
    }
    // Durchbruch: jung, viel Spielpraxis, Entfaltung im Plus.
    if (p.age <= 22 && (d.unfold ?? 0) >= 2 && practiceFactor(p) >= 1.2 && Math.random() < 0.08) {
      addDevPoints(p, 'durchbruch', 3 + Math.random() * 2);
      tag = 'Durchbruch';
    } else if (p.age >= 24 && p.age <= 27 && (d.ambition ?? 50) >= 80 && Math.random() < 0.03) {
      d.basePotential = Math.max(d.basePotential ?? p.overall, clamp((d.basePotential ?? p.overall) + 3, 30, POT_CAP));
      addDevPoints(p, 'spaetzuender', 3);
      tag = 'Spätzünder';
    } else if ((p.injury && p.injury.severity === 'critical') || (p.trainingLoad > 900 && Math.random() < 0.3)) {
      addDevPoints(p, 'knick', -3);
      tag = 'Knick';
    }
  }

  // Trainerteam (engine/coaching.ts): klar stärker als der junge Spieler → gelegentlich ein Schub;
  // kann es ihm nichts mehr beibringen → gelegentlich ein Abzug. Nicht in der kleinen Runde.
  if (type !== 'small') {
    const lvl = coachLevelFor(p);
    if (lvl != null) {
      if (reachablePotential(p) - p.overall >= 1.5 && Math.random() < pushChance(lvl, p.overall, p.age)) addDevPoints(p, 'trainer_schub', 1);
      else if (Math.random() < dragChance(lvl, p.overall, p.age)) addDevPoints(p, 'trainer_unter', -0.7);
    }
  }

  const pts = d.devPoints ?? 0;
  const share = PAYOUT_SHARE[type];
  // Kleine Unschärfe (±0,6), damit Runden nicht völlig vorhersagbar sind.
  const raw = pts * share + (Math.random() - 0.5) * 1.2;
  let change = Math.trunc(raw);
  const plain = Math.trunc(pts * share);
  const cap = MAX_STEP[type];
  let capped: PayoutInfo['capped'] = Math.abs(change) > cap ? 'max' : null;
  change = clamp(change, -cap, cap);
  // Nie über das wahre Potenzial wachsen (+1 Toleranz nur unterhalb davon, z. B. unter der Decke des Trainerteams).
  if (change > 0) {
    const raw = Math.min(reachablePotential(p) + 1, truePotential(p)) - p.overall;
    // Unter der Decke des Trainerteams zählen nur ganze Punkte (sonst rundet die Verteilung auf).
    const lim = Math.max(0, coachCutFor(p) > 0 ? Math.floor(raw) : raw);
    if (lim < change) {
      // Grenze des Potenzials – oder nur die Decke des Trainerteams?
      capped = Math.min(reachableFull(p) + 1, truePotential(p)) - p.overall >= change ? 'coach' : 'pot';
      change = lim;
    }
  }
  const close = !capped && change !== clamp(plain, -cap, cap);
  d.devPoints = pts - change;
  // Nicht ausgezahlte Reste begrenzen (keine endlose Ansammlung).
  d.devPoints = clamp(d.devPoints, -4, 4);

  // Für die Position unwichtige Werte folgen dem Alter und dem Training (ändert die Stärke nicht).
  let trainedDrift: AttributeKey[] = [];
  {
    const w = weightsFor(p.naturalPosition) as Partial<Record<AttributeKey, number>>;
    const weighted = new Set(Object.keys(w).filter((k) => (w[k as AttributeKey] ?? 0) > 0));
    for (const sp of p.secondaryPositions ?? []) for (const [k, v] of Object.entries(weightsFor(sp))) if ((v ?? 0) > 0) weighted.add(k);
    const drive = clamp(((d.professionalism ?? 50) + (p.attributes.workRate ?? 50)) / 200, 0, 1);
    const acc = d.attributeProgress ?? {};
    const accMax = Math.max(0, ...Object.values(acc).map((x) => x ?? 0));
    trainedDrift = naturalDrift(p, weighted, share, drive, Math.random, accMax >= 0.5 ? (k) => (acc[k] ?? 0) / accMax : undefined);
    matureShift(p, Object.keys(w) as AttributeKey[], w, share, () => positionSuitability(p, p.naturalPosition), Math.random, (k) => attrCap(p, k, truePotential(p)));
  }
  let gains: AttrGain[] = [];
  if (change !== 0) {
    gains = applyOverallChange(p, change);
    d.lastRatingChange = change;
    d.abilityHistory.push({ date: dateISO, ability: p.overall });
    if (d.abilityHistory.length > 40) d.abilityHistory.splice(0, d.abilityHistory.length - 40);
  } else {
    d.lastRatingChange = 0;
  }
  if (trainedDrift.length) gains = mergeGains([...gains, ...trainedDrift.map((k) => ({ k, d: 1, why: 'training' as const }))]);
  // Einsätze je Position zählen jeweils bis zur nächsten Bewertung (Grund „Spiele“).
  delete d.posMinutes;
  if (tag === 'Knick' && change >= 0) tag = undefined;
  if (tag === 'Durchbruch' && change < 3) tag = undefined;
  return { change, tag, gains, info: { change, pts, rest: d.devPoints, capped, cap, close, tag } };
}

/** Rest nach der Auszahlung als neues Protokoll; gleiche Richtung → Ursachen anteilig übernehmen. */
function carryLog(prev: DevLog | undefined, pts: number, rest: number): DevLog {
  const next = newDevLog(rest, false);
  if (!prev || prev.partial || Math.abs(rest) < 1e-9 || Math.sign(rest) !== Math.sign(pts) || Math.abs(rest) > Math.abs(pts)) return next;
  const f = rest / pts;
  next.start = prev.start * f;
  for (const [k, v] of Object.entries(prev.parts)) next.parts[k] = v * f;
  return next;
}

/**
 * Bewertungsrunde für ALLE Spieler. Ergebnisliste nur für den eigenen Verein
 * (für die Zeremonie). `scoutQuality` (0–1) steuert die Genauigkeit der
 * neuen Sterne-Einschätzung des eigenen Kaders.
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
): RatingResult[] {
  const managed = clubs[managedClubId];
  const managedIds = new Set(managed ? managed.playerIds : []);
  const results: RatingResult[] = [];
  for (const p of Object.values(players)) {
    if (p.isYouth) continue;
    const old = p.overall;
    // Verborgenes Juwel: der Knoten platzt zur Großen Bewertung (engine/gems.ts).
    const gemBurst = type === 'large' && applyProGem(p);
    const r = applyRatingToPlayer(p, type, dateISO);
    const change = r.change;
    const tag: RatingResult['tag'] = gemBurst ? 'Juwel' : r.tag;
    // Teambonus der Führungsspieler: nur hier verliehen/aufgewertet/verloren (Wunsch Pascal).
    const boost = teamBoostRound(p, mulberry32(hashStr(`tb|${p.id}|${dateISO}`)), type !== 'small');
    // Charakter-Entwicklung (Mentor, Jugendtrainer): nur hier und mit Grund (engine/characterGrowth.ts).
    const charWhy = charReasons(applyCharacterRound(p));
    if (type !== 'small') updateScoutEstimate(p, managedIds.has(p.id) ? scoutQuality : 0.2, managedIds.has(p.id));
    if (managedIds.has(p.id)) {
      const d = p.development;
      const why = explainRating(p, d.devLog, { ...r.info, tag }, Number(dateISO.slice(0, 4)));
      results.push({
        playerId: p.id, playerName: p.fullName, clubId: managedClubId, clubShort: managed?.shortName ?? '—',
        position: p.naturalPosition, age: p.age, oldOverall: old, newOverall: p.overall, change, isUserClub: true, tag,
        reasons: [...(boost ? [{ k: 'teambonus', v: 0, text: boostText(boost) }] : []), ...why.reasons, ...charWhy], generic: why.generic || undefined, boost: boost ?? undefined,
        gains: r.gains.length ? r.gains : undefined,
      });
      const log = d.ratingLog ?? (d.ratingLog = []);
      const exp = Math.round(p.attributes.experience ?? 0);
      const expWhy = experienceReason(p, log[log.length - 1]?.exp, exp);
      log.push({ date: dateISO, label, old, new: p.overall, change: p.overall - old, reasons: [...why.reasons, ...(expWhy ? [expWhy] : []), ...charWhy], generic: why.generic || undefined, tag, exp, gains: r.gains.length ? r.gains : undefined });
      if (log.length > 9) log.splice(0, log.length - 9);
      // Neue Aufzeichnung: der Rest der Punkte ist der Übertrag – anteilig mit seinen Ursachen.
      d.devLog = carryLog(d.devLog, r.info.pts, d.devPoints ?? 0);
    } else if (p.development.devLog) delete p.development.devLog;
  }
  // Spannung: erst die Kleinen, die größten Sprünge zuletzt.
  results.sort((a, b) => Math.abs(a.change) - Math.abs(b.change));
  return results;
}

/** Zeile im Bewertungsprotokoll: Erfahrung seit der letzten Bewertung (wirkt nicht auf die Stärke). */
function experienceReason(p: Player, before: number | undefined, now: number): RatingReason | null {
  if (before == null || now <= before) return null;
  const top = seasonExperience(p)[0]?.[0];
  return { k: 'erfahrung', v: 0, text: `Erfahrung ${before} → ${now}${top ? ` (vor allem ${top})` : ''}` };
}

/**
 * Trainer-Tendenzen vor einer Bewertungsrunde (eigener Verein). Ein schwacher
 * Stab irrt sich öfter (bis 30 %).
 */
export function ratingTendencies(players: Player[], staffQuality: number): { player: Player; up: boolean }[] {
  const err = clamp(0.3 - staffQuality * 0.25, 0.05, 0.3);
  const scored = players.filter((p) => !p.isYouth).map((p) => { ensureDevFields(p); return { p, pts: p.development.devPoints ?? 0 }; });
  scored.sort((a, b) => Math.abs(b.pts) - Math.abs(a.pts));
  return scored.slice(0, 5).filter((x) => Math.abs(x.pts) >= 0.8).map((x) => ({ player: x.p, up: Math.random() < err ? x.pts < 0 : x.pts > 0 }));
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
