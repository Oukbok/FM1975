// =============================================================================
// MANAGER-FÄHIGKEITEN — Zustand je Manager (game.humans[id].skills, Mehrspieler-Regel)
// -----------------------------------------------------------------------------
// Stufen, Punktekonto (jeder Punkt mit Rang und ggf. Bereich), Erfahrung (XP),
// erreichte Meilensteine. Startstufen: alle 2, dazu Startpunkte nach
// Schwierigkeitsgrad, im Spielstart frei verteilt (ManagerProfile.skills).
// Alte Spielstände: `migrateManagerSkills` (loadMigrations) legt den Zustand an,
// verteilt nichts und trägt bereits gewonnene Titel als Meilensteine nach.
// =============================================================================
import { humanData, humanDataPeek, HUMAN_ID } from '../humanData';
import type { Game } from '../state';
import {
  AREA_OF, MGR_BASE, MGR_MAX, MGR_SKILLS, RANK_CAP, START_POINTS,
  type MgrArea, type MgrSkill, type PointRank,
} from './skills';
import { personOf } from '../person';

export interface MgrPoint {
  rank: PointRank;
  /** Nur in diesem Bereich einsetzbar (Meilenstein mit Bereich); fehlt = frei. */
  area?: MgrArea;
  /** Herkunft (Meilenstein-ID oder „xp“/„start“). */
  src: string;
  date: string;
}

/** Ein Grund für neue Punkte (Fenster beim Punktgewinn). */
export interface MgrPointNews {
  /** Meilenstein-ID oder „xp“. */
  src: string;
  /** Anzahl Punkte (Erfahrung kann mehrere bringen). */
  n: number;
  date: string;
}

export interface MgrSkillState {
  v: 1;
  lv: Record<MgrSkill, number>;
  bank: MgrPoint[];
  /** Erfahrung seit dem letzten Erfahrungspunkt. */
  xp: number;
  /** Bisher aus Erfahrung verdiente Punkte (der nächste Balken wird länger). */
  xpPts: number;
  /** Erreichte Meilensteine: ID → Datum. */
  ms: Record<string, string>;
  /** Schon gezählte Titel (`<verein>|<art>|<saison>`). */
  seen: string[];
  /** Eigene Pflichtspiele als Manager. */
  games: number;
  /** Erstligasaison zuletzt gesehen (Aufstieg erkennen). */
  tier?: number;
  /** Konto war im Minus (Meilenstein „Raus aus den Schulden“). */
  wasNeg?: boolean;
  /** Stadionkapazität beim Amtsantritt im aktuellen Verein. */
  cap0?: { club: string; cap: number };
  /** Spielzeiten mit Europapokal bzw. Transferplus (Meilensteine über mehrere Jahre). */
  track?: { euro?: string[]; tplus?: string[] };
  /** Neue Punkte, die noch im Fenster „Neuer Fähigkeitspunkt“ gezeigt werden (shell/usePopupQueue.ts). */
  news?: MgrPointNews[];
  /** Protokoll (neueste zuerst, höchstens 40). */
  log: { d: string; t: string }[];
}

export function blankLevels(): Record<MgrSkill, number> {
  return Object.fromEntries(MGR_SKILLS.map((k) => [k, MGR_BASE])) as Record<MgrSkill, number>;
}

/** Startpunkte nach Schwierigkeitsgrad. */
export function startPointsFor(diff: string | undefined): number {
  return START_POINTS[(diff === 'easy' || diff === 'hard' ? diff : 'normal') as keyof typeof START_POINTS];
}

/** Gültige Startverteilung (Spielstart): alle Stufen 2…Startgrenze, Summe der Zusätze ≤ Startpunkte. */
export function sanitizeStart(lv: Partial<Record<MgrSkill, number>> | undefined, points: number): Record<MgrSkill, number> {
  const out = blankLevels();
  let left = points;
  for (const k of MGR_SKILLS) {
    const want = Math.max(MGR_BASE, Math.min(RANK_CAP.start, Math.round(lv?.[k] ?? MGR_BASE)));
    const add = Math.min(left, want - MGR_BASE);
    out[k] = MGR_BASE + add;
    left -= add;
  }
  return out;
}

export function spentOf(lv: Record<MgrSkill, number>): number {
  return MGR_SKILLS.reduce((s, k) => s + (lv[k] - MGR_BASE), 0);
}

/** Zustand lesen ohne anzulegen. */
export function mgrSkillsPeek(g: Game, id = HUMAN_ID): MgrSkillState | undefined {
  return humanDataPeek(g, id)?.skills;
}

/** Zustand anlegen: Spielstart mit Verteilung aus dem Assistenten, sonst alle 2 und volle Startpunkte auf dem Konto. */
export function ensureMgrSkills(g: Game, id = HUMAN_ID): MgrSkillState {
  const h = humanData(g, id);
  if (h.skills?.v === 1) return h.skills;
  const pts = startPointsFor(g.difficulty);
  const chosen = personOf(g).manager?.skills;
  const lv = chosen ? sanitizeStart(chosen as Partial<Record<MgrSkill, number>>, pts) : blankLevels();
  const left = pts - spentOf(lv);
  const today = g.calendar.currentDate;
  const st: MgrSkillState = {
    v: 1, lv, bank: Array.from({ length: Math.max(0, left) }, () => ({ rank: 'start' as const, src: 'start', date: today })),
    xp: 0, xpPts: 0, ms: {}, seen: [], games: 0, log: [],
  };
  h.skills = st;
  return st;
}

export function mgrLog(st: MgrSkillState, d: string, t: string): void {
  st.log.unshift({ d, t });
  if (st.log.length > 40) st.log.length = 40;
}

/** Kann dieser Punkt auf diese Fähigkeit? */
export function pointFits(p: MgrPoint, k: MgrSkill, level: number): boolean {
  if (p.area && AREA_OF[k] !== p.area) return false;
  return level < Math.min(MGR_MAX, RANK_CAP[p.rank]);
}

const RANK_ORDER: PointRank[] = ['start', 'xp', 'bronze', 'silver', 'gold', 'platinum'];

/**
 * Bester Punkt für eine Fähigkeit: der mit der niedrigsten Grenze, die noch reicht,
 * bereichsgebundene vor freien – so bleiben die wertvollen Punkte übrig.
 */
export function pickPoint(st: MgrSkillState, k: MgrSkill): number {
  const lvl = st.lv[k];
  let best = -1;
  let bestKey = Infinity;
  st.bank.forEach((p, i) => {
    if (!pointFits(p, k, lvl)) return;
    const key = RANK_ORDER.indexOf(p.rank) * 2 + (p.area ? 0 : 1);
    if (key < bestKey) { bestKey = key; best = i; }
  });
  return best;
}

/** Einen Punkt auf eine Fähigkeit setzen (true = gesetzt). Vergebene Punkte bleiben (kein Umverteilen). */
export function spendPoint(g: Game, k: MgrSkill, index?: number): boolean {
  const st = ensureMgrSkills(g);
  const i = index ?? pickPoint(st, k);
  const p = st.bank[i];
  if (!p || !pointFits(p, k, st.lv[k])) return false;
  st.bank.splice(i, 1);
  st.lv[k] += 1;
  return true;
}

/** Punkte, die gerade auf eine Fähigkeit passen. */
export function fittingPoints(st: MgrSkillState, k: MgrSkill): number {
  return st.bank.filter((p) => pointFits(p, k, st.lv[k])).length;
}

/** Stufe einer Fähigkeit des Menschen (ohne Zustand: neutral). */
export function mgrLevel(g: Game, k: MgrSkill): number {
  return mgrSkillsPeek(g)?.lv[k] ?? 4;
}

/** Punkt gutschreiben. */
export function grantPoint(st: MgrSkillState, p: MgrPoint): void {
  st.bank.push(p);
}

/** Neue Punkte für das Fenster „Neuer Fähigkeitspunkt“ (leer = nichts zu zeigen). */
export function pendingSkillNews(g: Game, id = HUMAN_ID): MgrPointNews[] | undefined {
  const n = mgrSkillsPeek(g, id)?.news;
  return n?.length ? n : undefined;
}

/** Fenster geschlossen: Vormerkung löschen (die Punkte bleiben auf dem Konto). */
export function clearSkillNews(g: Game, id = HUMAN_ID): void {
  const st = mgrSkillsPeek(g, id);
  if (st) delete st.news;
}
