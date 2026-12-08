// =============================================================================
// PRESSEKONFERENZEN — Einstieg für die Oberfläche (Fensterkette)
// Vor dem Spiel: am Spieltag vor der Vorschau „Nächstes Spiel“.
// Nach dem Spiel: nach dem Spielbericht, wenn `afterOwnMatch` eine Runde vorgemerkt hat.
// =============================================================================
import type { OwnMatchInfo } from '../ownMatch';
import type { Game } from '../state';
import { postConference, preConference, type PcMode } from './build';
import { pcState } from './facts';
import { pressFreq } from './freq';
import type { PressConference } from './types';

export type { PcMode } from './build';
export { pressFreq, pressFreqOf, setPressFreq, type PressFreq } from './freq';
export type { PressConference } from './types';

/** Fällige Pressekonferenz (nach dem Spiel zuerst) oder null. Verfällt eine vorgemerkte Runde, wird sie gelöscht. */
export function dueConference(g: Game, due: OwnMatchInfo | null, mode: PcMode = pressFreq(g)): PressConference | null {
  if (mode === 'off') return null;
  if (g.nationalOnly || !g.clubs[g.managedClubId]) return null;
  const st = pcState(g);
  if (st.pendingPost) {
    const post = postConference(g, mode);
    if (post) return post;
    st.pendingPost = undefined;
  }
  return due ? preConference(g, due, mode) : null;
}

/** Ist eine Runde nach dem Spiel vorgemerkt? (billig, ohne Aufbau) */
export const hasPendingPost = (g: Game): boolean => !!g.pressConf && !!pcState(g).pendingPost;
