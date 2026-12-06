// =============================================================================
// LEAGUE CUPS – second national cup of the league clubs (only where it existed).
// Germany's league cup (1997–2007) runs as pre-season cup in data/superCups.ts (format 'six').
// Sources and simplifications: docs/research/national-cups.md.
// =============================================================================
import type { LeagueCupEra } from './types';

export const LEAGUE_CUPS: Record<string, LeagueCupEra[]> = {
  England: [
    { from: 1975, name: 'Floodlight Cup', teams: 92, tiers: 4, two: [1, 1], replay: 0, repeat: true, venue: 'London', note: 'Alle 92 Ligavereine; Halbfinale mit Hin- und Rückspiel, Wiederholungsspiele bis ins Finale' },
    { from: 1997, replay: null, note: 'Alle 92 Ligavereine; Halbfinale mit Hin- und Rückspiel' },
    { from: 2000, venue: 'Cardiff' },
    { from: 2007, venue: 'London' },
  ],
  Schottland: [
    { from: 1975, name: 'Thistle Cup', teams: 38, tiers: 3, groups: true, two: [2, 1], venue: 'Glasgow', note: 'Vorrunde in Gruppen, Viertel- und Halbfinale mit Hin- und Rückspiel' },
    { from: 1983, groups: false, two: null, note: 'Ein Spiel je Runde, Finale in Glasgow' },
    { from: 2016, groups: true, note: 'Vorrunde in Gruppen im Sommer, danach ein Spiel je Runde' },
  ],
  Frankreich: [
    { from: 1975, held: false },
    { from: 1994, held: true, name: 'Coupe des Professionnels', teams: 44, tiers: 3, venue: 'Paris', note: 'Nur Profivereine, ein Spiel je Runde' },
    { from: 2020, held: false },
  ],
  Portugal: [
    { from: 1975, held: false },
    { from: 2007, held: true, name: 'Taça dos Clubes', teams: 34, tiers: 2, groups: true, note: 'Gruppenphase, Endrunde der letzten vier an einem Ort' },
  ],
  Spanien: [
    { from: 1975, held: false },
    { from: 1982, held: true, name: 'Copa de Verano', teams: 18, tiers: 1, two: [9, 0], note: 'Nach Saisonende, alle Runden mit Hin- und Rückspiel' },
    { from: 1986, held: false },
  ],
  Japan: [{ from: 1976, name: 'Riigu Kappu', teams: 20, tiers: 1, groups: true, two: [1, 1], venue: 'Tokio' }],
  Suedkorea: [{ from: 1975, held: false }, { from: 1986, held: true, name: 'Rigeu Keop', teams: 12, tiers: 1, groups: true }, { from: 2012, held: false }],
};
