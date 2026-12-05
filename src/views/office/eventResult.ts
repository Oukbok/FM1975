import { InboxMessage } from '../../types';

/**
 * Getroffene Entscheidung als eine kurze farbige Zeile (Wunsch Pascal 12/2026):
 * grün = Annahme/Positives, blau = neutral, rot = Ablehnung/Negatives.
 * Der volle Ergebnistext bleibt als Erklärung beim Darüberfahren erhalten.
 */
export type EventTone = 'ok' | 'info' | 'no';

const OK_IDS = new Set(['accept', 'annehmen', 'ja', 'erlauben', 'erfuellen', 'freigeben', 'kaufen', 'leihen', 'mix', 'confirm', 'vertrag', 'halten', 'erhoehen', 'pate', 'sprachkurs']);
const NO_IDS = new Set(['ablehnen', 'absage', 'decline', 'nein', 'verbieten', 'entlassen', 'strafe', 'ruege', 'liste', 'let']);
const OK_LABEL = /^(Annehmen|Zusagen|Zustimmen|Erlauben|Verlängern|Freigeben|Gern|Aufgebot bestätigen|Kaufoption)/;
const NO_LABEL = /^(Ablehnen|Absagen|Lieber nicht|Jetzt nicht|Verbieten|Trainer entlassen)/;

export function eventResult(msg: InboxMessage): { tone: EventTone; text: string } {
  const full = (msg.resultText ?? '').trim();
  const id = msg.eventRef?.resolved;
  const choice = id ? msg.choices?.find((c) => c.id === id) : undefined;
  if (choice) {
    const tone: EventTone = OK_IDS.has(choice.id) || OK_LABEL.test(choice.label) ? 'ok'
      : NO_IDS.has(choice.id) || NO_LABEL.test(choice.label) ? 'no' : 'info';
    const auto = full.startsWith('Ohne Rückmeldung');
    return { tone, text: `${auto ? 'Ohne Rückmeldung' : 'Entschieden'}: ${choice.label}` };
  }
  // Ohne gewählten Knopf (erledigt, hinfällig …): erster Satz, Ton aus dem Text.
  const first = full.split(/(?<=\.)\s|\s[–—]\s/)[0].replace(/\.$/, '');
  const tone: EventTone = /^Erledigt|unterschrieben|^Du wechselst/.test(full) ? 'ok'
    : /abgelehnt|entlassen|gescheitert/i.test(full) ? 'no' : 'info';
  return { tone, text: first };
}
