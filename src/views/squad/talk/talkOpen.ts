// Öffnet das Spielergespräch (PlayerTalkModal) von überall – Spielerprofil, Rechtsklick-Menü,
// Popups. Offene Profile schließen sich (ui/closeProfiles.ts), das Gesprächsbuch zeigt
// `PlayerTalkHost` (in shell/GameShell.tsx eingehängt).
import { closeAllProfiles } from '../../../ui/closeProfiles';

export const PLAYER_TALK_EVENT = 'fm:player-talk';

export function openPlayerTalk(pid: string): void {
  if (typeof window === 'undefined') return;
  closeAllProfiles();
  window.dispatchEvent(new CustomEvent<string>(PLAYER_TALK_EVENT, { detail: pid }));
}
