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
import { delegatedTo, taskLevel, whoLabel } from '../delegation';
import { markHeld } from './build';
import { ensureEnvironment } from '../environmentGame';
import { makeMessage, pushMessage } from '../../engine/messages';
import { personOf } from '../person';

export type { PcMode } from './build';
export { pressFreq, pressFreqOf, setPressFreq, type PressFreq } from './freq';
export type { PressConference } from './types';

/** Fällige Pressekonferenz (nach dem Spiel zuerst) oder null. Verfällt eine vorgemerkte Runde, wird sie gelöscht. */
export function dueConference(g: Game, due: OwnMatchInfo | null, mode: PcMode = pressFreq(g)): PressConference | null {
  if (mode === 'off') return null;
  if (personOf(g).nationalOnly || !g.clubs[g.managedClubId]) return null;
  const st = pcState(g);
  if (st.pendingPost) {
    const post = postConference(g, mode);
    if (post) return delegated(g, post) ? null : post;
    st.pendingPost = undefined;
  }
  const pre = due ? preConference(g, due, mode) : null;
  return pre && delegated(g, pre) ? null : pre;
}

/**
 * Unwichtige Pressetermine übernimmt auf Wunsch der Co-Trainer (game/delegation.ts):
 * Runde gilt als gehalten, keine Antworten; je nach seiner Öffentlichkeitsarbeit etwas Mediendruck.
 */
function delegated(g: Game, c: PressConference): boolean {
  if (c.major) return false;
  const co = delegatedTo(g, 'press');
  if (!co) return false;
  markHeld(g, c, c.questions.map((q) => q.askKey ?? `${q.id}.q`));
  const st = pcState(g);
  st.skipped = (st.skipped ?? 0) + 1;
  const lvl = taskLevel(co, 'press');
  const env = ensureEnvironment(g);
  env.mediaPressure = Math.max(0, Math.min(100, env.mediaPressure + (lvl >= 80 ? 0 : lvl >= 65 ? 1 : 2)));
  pushMessage(personOf(g).messages, makeMessage({
    date: g.calendar.currentDate, category: 'media', from: whoLabel(co),
    subject: `Pressetermin übernommen: ${c.title}`,
    shortText: c.sub,
    bodyText: `Ich war für dich bei der Pressekonferenz (${c.sub}). ${lvl >= 80 ? 'Die Journalisten waren zufrieden, es gab keine Schlagzeilen.' : lvl >= 65 ? 'Ein paar Reporter hätten lieber dich gesprochen, große Wellen gab es aber nicht.' : 'Ganz glücklich war die Presse nicht, dass du gefehlt hast.'}\n\nKleine Pressetermine übernehme ich weiter, große bleiben bei dir (Trainerteam › Aufgaben).`,
  }));
  return true;
}

/** Ist eine Runde nach dem Spiel vorgemerkt? (billig, ohne Aufbau) */
export const hasPendingPost = (g: Game): boolean => !!personOf(g).pressConf && !!pcState(g).pendingPost;
