// =============================================================================
// ENTWICKLUNG DER LIGEN — Spielstand-Anbindung des Ligarufs (engine/leagueRep.ts)
// -----------------------------------------------------------------------------
// Beim Spielstart wählbar (optionales Feld `game.leagueRepMode`) – im Assistenten zusammen mit
// historyMode über die eine Frage „Historische Entwicklung“ (screens/newgame/draft.ts HISTORIC_LEVELS):
//   historic – Ligen folgen grob der echten Geschichte (Zielkurve data/leagueReputation.ts)
//   standard – „Lebendige Geschichte“: kleine Auf-/Abwertung am Saisonende + Überraschungsländer
//   free     – Ligen entwickeln sich nur aus den eigenen Europapokal-Ergebnissen
// Fehlt das Feld (alte Spielstände), bleibt alles wie bisher: Landesniveau aus
// COUNTRY_TRENDS (data/worldSeed.ts), kein Ligaruf.
// =============================================================================
import type { Game } from './state';
import { homeCountryKey } from './state';
import { initLeagueRep, seasonLeagueRep, type LeagueRepMode } from '../engine/leagueRep';
import { compressRep, repTargetAt } from '../data/leagueReputation';
import { dominanceBonus, HOME_TITLE_KEY } from '../engine/leagueRepTitles';

export type { LeagueRepMode };

export const LEAGUE_REP_MODES: { id: LeagueRepMode; label: string; desc: string }[] = [
  {
    id: 'historic', label: 'Historisch',
    desc: 'Die Ligen folgen grob der echten Geschichte. Liegt ein Land am Saisonende über seinem historischen Ruf, verliert es mindestens ein Viertel des Vorsprungs (20 Punkte darüber = mindestens 5 weniger) – liegt es darunter, holt es genauso auf. Erfolge zählen, aber nur auf Zeit.',
  },
  {
    id: 'standard', label: 'Lebendige Geschichte',
    desc: 'Die Ligen folgen der Geschichte nur locker: Am Saisonende gibt es höchstens eine kleine Auf- oder Abwertung (bis 2 Ruf-Punkte) Richtung echtem Ruf. Dazu entwickeln sich drei Überraschungsländer stärker oder schwächer als in der Geschichte.',
  },
  {
    id: 'free', label: 'Frei',
    desc: 'Kein Eingriff von außen: Der Ruf entsteht nur aus den Europapokal-Ergebnissen. Wer in der Fünfjahreswertung steigt, wird stärker, bekommt mehr Startplätze und kann oben bleiben – 2026 können ganz andere Länder zu den Top 5 gehören.',
  },
];

export const leagueRepModeOf = (g: Pick<Game, 'leagueRepMode'>): LeagueRepMode | null => g.leagueRepMode ?? null;
export const leagueRepLabel = (m: LeagueRepMode | undefined | null) => LEAGUE_REP_MODES.find((x) => x.id === m)?.label ?? 'Aus';

/** Spielstart: Ligaruf aller Hintergrund-Länder anlegen (nur mit gewählter Option). */
export function startLeagueRep(g: Game, year: number): void {
  if (!g.leagueRepMode || !g.world) return;
  initLeagueRep(g.world, year, g.leagueRepMode, g.youthSalt ?? '');
}

/** Rückruf für advanceWorldSeason (game/season.ts); ohne Option undefined = bisheriges Verhalten. */
export function leagueRepHook(g: Game): ((endYear: number) => void) | undefined {
  const mode = g.leagueRepMode;
  if (!mode) return undefined;
  return (endYear) => { if (g.world) seasonLeagueRep(g.world, endYear, mode, homeCountryKey(g)); };
}

/** Anzeige: Ligaruf, historischer Wert und Veränderung zur Vorsaison eines Hintergrund-Landes. */
export function leagueRepInfo(g: Game, key: string, year: number): { rep: number; hist: number; delta: number | null } | null {
  const c = g.world?.countries[key];
  if (!g.leagueRepMode || c?.rep == null) return null;
  const h = c.repHist ?? [];
  const prev = h.length >= 2 ? h[h.length - 2] : h.length === 1 ? c.repStart ?? null : null;
  return { rep: c.rep, hist: repTargetAt(key, year), delta: prev == null ? null : c.rep - prev };
}

/** Alte Spielstände: unbekannter Wert → Feld entfernen (= bisheriges Verhalten). */
export function migrateLeagueRep(g: Game): void {
  if (g.leagueRepMode && g.leagueRepMode !== 'free' && g.leagueRepMode !== 'standard' && g.leagueRepMode !== 'historic') delete g.leagueRepMode;
  // Skala 11/2026 (beste Liga ≈ 90, 100 nur über Dominanz): alte Rufwerte stauchen. Das Landesniveau
  // rechnet mit expandRep und bleibt dadurch genau gleich (expandRep(compressRep(v)) = v).
  const w = g.world;
  if (w && w.repV !== 2) {
    for (const c of Object.values(w.countries)) {
      if (c.rep != null) c.rep = Math.round(compressRep(c.rep) * 10) / 10;
      if (c.repStart != null) c.repStart = Math.round(compressRep(c.repStart) * 10) / 10;
      if (c.repHist) c.repHist = c.repHist.map((v) => Math.round(compressRep(v) * 10) / 10);
    }
    w.repV = 2;
  }
}

/** Ansehen des Heimatlands (Tabelle Ligaansehen): Zielkurve + Dominanz seiner Vereine im Europapokal. */
export function homeLeagueRep(g: Game, year: number): number {
  return Math.min(100, repTargetAt(homeCountryKey(g), year) + dominanceBonus(g.world, HOME_TITLE_KEY));
}
