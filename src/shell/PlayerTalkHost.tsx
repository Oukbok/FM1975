// Spielergespräch von überall (views/squad/talk/talkOpen.ts `openPlayerTalk`): hört auf das
// Ereignis und zeigt das Gesprächsbuch über der Seite – die Profile haben sich vorher
// geschlossen (ui/closeProfiles.ts, Wunsch Pascal: Aktion wechselt zur neuen Ansicht).
import { useEffect, useState } from 'react';
import type { Game } from '../game/state';
import { PLAYER_TALK_EVENT } from '../views/squad/talk/talkOpen';
import { LazyWin } from './LazyFallback';
import * as P from './lazyParts';

export default function PlayerTalkHost({ g, onChange }: { g: Game; onChange: () => void }) {
  const [pid, setPid] = useState<string | null>(null);
  useEffect(() => {
    const on = (e: Event) => { const id = (e as CustomEvent<string>).detail; if (id) setPid(id); };
    window.addEventListener(PLAYER_TALK_EVENT, on);
    return () => window.removeEventListener(PLAYER_TALK_EVENT, on);
  }, []);
  if (!pid || !g.players[pid]) return null;
  return <LazyWin><P.PlayerTalkModal key={pid} g={g} pid={pid} onClose={() => { setPid(null); onChange(); }} onChange={onChange} /></LazyWin>;
}
