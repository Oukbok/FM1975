// =============================================================================
// Pressekonferenz in der Fensterkette (game/pressConf/, screens/pressConf/):
// nach allen anderen Pausen-Fenstern, vor der Vorschau „Nächstes Spiel“.
// Vor dem Spiel: am Spieltag. Nach dem Spiel: sobald der Spielbericht zu ist.
// Unter Playwright nur mit window.__FM_PRESS__ (sonst laufen Oberflächentests unverändert).
// =============================================================================
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { AppSettings } from '../engine/save';
import { dueConference, hasPendingPost } from '../game/pressConf';
import type { OwnMatchInfo } from '../game/ownMatch';
import type { Game } from '../game/state';

export function usePressConf(g: Game, settings: AppSettings, due: OwnMatchInfo | null, free: boolean, setRunning: (r: boolean) => void) {
  const [seq, setSeq] = useState(0);
  const mode = settings.pressConf ?? 'normal';
  const allowedHere = !navigator.webdriver || !!(window as { __FM_PRESS__?: boolean }).__FM_PRESS__;
  const pending = hasPendingPost(g);
  const date = g.calendar.currentDate;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const conf = useMemo(() => (allowedHere && free ? dueConference(g, due, mode) : null), [g, due?.matchId, mode, date, pending, seq, free, allowedHere]);
  useEffect(() => { if (conf) setRunning(false); }, [conf]);
  const close = useCallback(() => setSeq((n) => n + 1), []);
  return { conf, close };
}
