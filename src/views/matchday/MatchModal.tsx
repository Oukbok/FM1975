// =============================================================================
// SPIELBERICHT – Einstieg. Alle Spiele zeigen den Bericht „Stadionfoto“
// (report/StadiumReport.tsx, Wunsch Pascal 12/2026). Eigene Spiele mit
// gespeichertem Ticker (game/matchTicker.ts, letzte TICKER_KEEP Spiele) zeigen
// dessen Szenen, sonst – fremde Spiele, ältere eigene Spiele, alte Spielstände –
// die Spielereignisse.
// =============================================================================
import { findMatch } from '../../game/ownMatch';
import { tickerFor } from '../../game/matchTicker';
import { Game } from '../../game/state';
import { StadiumReport } from './report/StadiumReport';

export function MatchModal({ g, matchId, onClose, onContinue }: { g: Game; matchId: string; onClose: () => void; onContinue?: () => void }) {
  const found = findMatch(g, matchId);
  if (!found || !found.match.result) return null;
  const m = found.match;
  if (!g.clubs[m.homeClubId] || !g.clubs[m.awayClubId]) return null;
  const ticker = tickerFor(g, m.date, m.homeClubId, m.awayClubId);
  return <StadiumReport g={g} match={m} label={found.label} ticker={ticker} onClose={onClose} onContinue={onContinue} />;
}
