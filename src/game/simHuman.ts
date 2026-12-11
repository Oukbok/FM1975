// =============================================================================
// Test-Autopilot wie ein Mensch (tests/simManager*.ts, MANAGER=1, Test-Vorlagen):
// Der eigene Verein läuft in der Simulation (`simAutoManage`), bekommt mit
// `simHuman` aber die Angebote, Anfragen und Ereignisse eines Menschen ins Postfach
// (Angebote für eigene Spieler, Leihanfragen, Berater, Abwerben von Mitarbeitern,
// Vereinsereignisse, Jugend-Rekrutierung). Der Autopilot entscheidet sie
// (tests/simManagerInbox.ts). Im Spiel ist keins der beiden Flaggen gesetzt.
// =============================================================================
import type { Game } from './state';

type G = Game & { simAutoManage?: boolean; simHuman?: boolean };

/** Reine KI-Simulation: Postfach-Ereignisse eines Menschen bleiben aus. */
export const simAiOnly = (g: Game): boolean => !!(g as G).simAutoManage && !(g as G).simHuman;
