// =============================================================================
// „n scouten“ für angehakte Zeilen der Spielerlisten (Wunsch Pascal: mehrere Spieler
// gleichzeitig zum Scouten auswählen) – öffnet das Scouting-Fenster mit allen
// (components/scouting/ScoutOrder.tsx). Eigene Spieler und laufende Aufträge fallen heraus.
// =============================================================================
import { openScoutOrder } from './ScoutOrder';
import { scoutArgs } from '../playerMenu/PlayerContextMenu';
import { activeJob, MAX_GROUP, queuedJob } from '../../game/scoutingGame';
import type { Game } from '../../game/state';

export function ScoutBulkButton({ g, ids, clear }: { g: Game; ids: string[]; clear?: () => void }) {
  const players = ids.filter((id) => !activeJob(g, id) && queuedJob(g, id) < 0)
    .map((id) => scoutArgs(g, id)).filter((a): a is NonNullable<typeof a> => !!a).slice(0, MAX_GROUP);
  const off = !players.length;
  return (
    <button type="button" className="dchip b3-s" disabled={off} aria-disabled={off}
      title={off ? 'Für die angehakten Spieler läuft schon ein Auftrag (oder es sind deine eigenen).' : `Einen Scout zu ${players.length} Spieler${players.length === 1 ? '' : 'n'} schicken – Ziel und Dauer im Fenster`}
      onClick={() => openScoutOrder({ players, done: (m) => { if (m) clear?.(); } })}>
      {players.length || ids.length} scouten
    </button>
  );
}
