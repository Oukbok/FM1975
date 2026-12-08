// =============================================================================
// ERFOLGE – Ablage und Steam-Abgleich (Oberfläche).
// -----------------------------------------------------------------------------
// Erfolge gehören dem Spieler, nicht einem Spielstand (wie bei Steam): Ablage in
// localStorage `fm1975_achievements` = { [Steam-Schlüssel]: { at, game?, club? } }.
// `noteAchievements(g)` prüft den Spielstand (game/achievements/check.ts), legt
// neue Erfolge ab, schaltet sie bei Steam frei (engine/steamBridge.ts) und meldet
// sie an die Anzeige (`onAchievement`, Hinweis unten rechts in GameShell).
// `syncAchievementsToSteam()` (App-Start) holt bei Steam nach, was ohne Steam
// erreicht wurde. Ohne localStorage (Node, Tests) tut alles nichts.
// =============================================================================
import type { Game } from '../game/state';
import { scanAchievements } from '../game/achievements/check';
import { ACH_BY_API, ACHIEVEMENTS, type AchievementDef } from '../game/achievements/list';
import { steamUnlock } from '../engine/steamBridge';

const KEY = 'fm1975_achievements';

export interface AchievementRecord {
  /** Zeitpunkt (ISO, UTC). */
  at: string;
  /** Spieldatum beim Freischalten. */
  game?: string;
  /** Verein beim Freischalten. */
  club?: string;
}

export function achievementRecords(): Record<string, AchievementRecord> {
  try {
    const raw = localStorage.getItem(KEY);
    const x = raw ? JSON.parse(raw) : {};
    return x && typeof x === 'object' ? x : {};
  } catch { return {}; }
}

function writeRecords(r: Record<string, AchievementRecord>): void {
  try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* voll/gesperrt */ }
}

type Listener = (a: AchievementDef[]) => void;
const listeners = new Set<Listener>();

/** Neu freigeschaltete Erfolge melden (Hinweis im Spiel). */
export function onAchievement(cb: Listener): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

/** Letzte Prüfung je Spielstand (Datum), damit derselbe Tag nicht zweimal gerechnet wird. */
let lastKey = '';

/** Spielstand prüfen, neue Erfolge ablegen, bei Steam freischalten und melden. */
export function noteAchievements(g: Game): AchievementDef[] {
  if (typeof localStorage === 'undefined' || !g?.calendar) return [];
  const key = `${g.managedClubId}|${g.calendar.currentDate}|${g.season}`;
  if (key === lastKey) return [];
  lastKey = key;
  let earned: Set<string>;
  try { earned = scanAchievements(g).earned; } catch { return []; }
  const rec = achievementRecords();
  const fresh = [...earned].filter((k) => !rec[k] && ACH_BY_API[k]);
  if (!fresh.length) return [];
  const at = new Date().toISOString();
  const club = g.clubs[g.managedClubId]?.name;
  for (const k of fresh) rec[k] = { at, game: g.calendar.currentDate, ...(club ? { club } : {}) };
  writeRecords(rec);
  void steamUnlock(fresh);
  const defs = fresh.map((k) => ACH_BY_API[k]);
  for (const cb of listeners) cb(defs);
  return defs;
}

/** Beim Start: bei Steam nachholen, was ohne Steam (oder offline) freigeschaltet wurde. */
export function syncAchievementsToSteam(): void {
  const keys = Object.keys(achievementRecords()).filter((k) => ACH_BY_API[k]);
  if (keys.length) void steamUnlock(keys);
}

/** Für die Liste: Fortschritt im laufenden Spiel (Zähl-Erfolge). */
export function achievementProgress(g: Game | null): Record<string, number> {
  if (!g) return {};
  try { return scanAchievements(g).progress; } catch { return {}; }
}

/** Anteil freigeschalteter Erfolge. */
export function achievementTally(): { have: number; all: number } {
  const rec = achievementRecords();
  return { have: ACHIEVEMENTS.filter((a) => rec[a.api]).length, all: ACHIEVEMENTS.length };
}

/** Nur für Tests. */
export function resetAchievementCheck(): void { lastKey = ''; }
