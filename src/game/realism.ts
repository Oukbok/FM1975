// =============================================================================
// REALISMUS — eine gemeinsame Einstellung für alle historischen Lenkungen
// -----------------------------------------------------------------------------
// Wunsch Pascal (neuer Spielstart): Im Assistenten wählt man EINEN Realismusgrad –
//   historic – Historisch: Ligen (und auf Wunsch Vereine) folgen deutlich der echten Geschichte
//   standard – Lebendige Geschichte (Standard): nur kleine Auf-/Abwertung am Saisonende,
//              dazu Überraschungsländer (engine/leagueRep.ts `pickSurprises`)
//   free     – Frei: Start mit den echten Stärken des Jahres, danach zählen nur Ergebnisse
// und, getrennt, ob auch die VEREINE gelenkt werden („Ligen und Vereine“) oder nur die Ligen.
//
// Schnittstelle für andere Systeme (z. B. Investoren/Welt-Ökonomie): `realismOf(g)` liefert den
// Grad, `clubsFollowHistory(g)` ob Vereine gelenkt werden. Gespeichert wird optional `game.realism`;
// alte Spielstände leiten den Grad aus `leagueRepMode`/`historyMode` ab (kein Migrationsschritt nötig).
// Die Mechanik selbst bleibt in game/historicSteer.ts (Vereine) und engine/leagueRep.ts (Ligen).
// =============================================================================
import type { Game } from './state';
import type { HistoryMode } from './historicSteer';
import type { LeagueRepMode } from '../engine/leagueRep';
import type { NewGameOptions } from '../types';

export type Realism = 'historic' | 'standard' | 'free';
/** Was der Geschichte folgt: nur die Ligen oder Ligen und Vereine. */
export type RealismScope = 'leagues' | 'both';

export const REALISM_LEVELS: { id: Realism; label: string; short: string; desc: string; leagues: string; clubs: string }[] = [
  {
    id: 'historic', label: 'Historisch', short: 'Die Geschichte gibt den Takt vor',
    desc: 'Die Ligen werden jede Saison deutlich zu ihrem echten Ruf gezogen: Italien wird in den 90ern stark, England nach 2000. Wer davonzieht, verliert mindestens ein Viertel seines Vorsprungs.',
    leagues: 'Starke Lenkung zur echten Ligastärke',
    clubs: 'Die echten Großklubs der Zeit landen meist oben',
  },
  {
    id: 'standard', label: 'Lebendige Geschichte', short: 'Echter Verlauf mit Wendungen',
    desc: 'Die Welt folgt der Geschichte nur locker: Am Saisonende gibt es eine kleine Auf- oder Abwertung Richtung echtem Ruf. Drei Überraschungsländer entwickeln sich stärker oder schwächer als damals – welche, verrät dir das Spiel nicht.',
    leagues: 'Kleine Korrektur am Saisonende, drei Überraschungsländer',
    clubs: 'Großklubs haben Rückenwind, Überraschungen bleiben häufig',
  },
  {
    id: 'free', label: 'Frei', short: 'Ab dem Anpfiff zählen nur Ergebnisse',
    desc: 'Du startest mit den echten Stärken deines Startjahres. Danach greift niemand mehr ein: Ligen steigen und fallen nur mit ihren Europapokal-Ergebnissen, Vereine nur mit Erfolg, Geld und Glück.',
    leagues: 'Nur Europapokal-Ergebnisse zählen',
    clubs: 'Nur Erfolg, Geld und Glück zählen',
  },
];

const CLUB_MODE: Record<Realism, HistoryMode> = { historic: 'strong', standard: 'medium', free: 'off' };

/** Spieloptionen aus Realismus und Umfang (Assistent). Frei lenkt nie Vereine. */
export function realismOptions(level: Realism, scope: RealismScope): Pick<NewGameOptions, 'historyMode' | 'leagueRepMode' | 'realism'> {
  return { realism: level, leagueRepMode: level as LeagueRepMode, historyMode: scope === 'both' ? CLUB_MODE[level] : 'off' };
}

/** Realismusgrad eines Spiels (Schnittstelle für alle Systeme). */
export function realismOf(g: Pick<Game, 'realism' | 'leagueRepMode' | 'historyMode'>): Realism {
  if (g.realism) return g.realism;
  if (g.leagueRepMode) return g.leagueRepMode;
  return g.historyMode === 'strong' ? 'historic' : g.historyMode === 'medium' ? 'standard' : 'free';
}

/** Werden auch die Vereine historisch gelenkt? */
export const clubsFollowHistory = (g: Pick<Game, 'historyMode'>) => (g.historyMode ?? 'off') !== 'off';

export const realismLabel = (r: Realism) => REALISM_LEVELS.find((x) => x.id === r)?.label ?? r;
