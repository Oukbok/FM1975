// =============================================================================
// Nachrichtenbilder der Zentrale je Absender (Wunsch Pascal: Bilder wechseln je Jahrzehnt –
// Brief und Telex in den 70ern, Fax, PC, Laptop, Tablet …).
// Fotos unter `images/news/<epoche>/<kategorie>[_NN].webp`, Verzeichnis `data/photoIndex.ts`
// (`node scripts/photo-index.mjs`). Bildvorgaben: Prompt im Projektordner bilder/ (Teil B).
// =============================================================================
import type { InboxMessage } from '../types';
import { pickPhoto } from './pressPhotos';

export type NewsKind =
  | 'inbox' | 'board-room' | 'sporting-director' | 'medical' | 'academy' | 'scouting' | 'office'
  | 'construction' | 'marketing' | 'federation' | 'fan-relations' | 'chronicle' | 'private';

/** Absender (Feld `from`) → Bildkategorie; Prüfung der Reihe nach, erster Treffer zählt. */
const SENDERS: [RegExp, NewsKind][] = [
  [/Arzt|Physio|Reha|Medizin/i, 'medical'],
  [/Jugend|Amateur|Nachwuchs|Internat/i, 'academy'],
  [/Scout/i, 'scouting'],
  [/Sportdirektor|Teammanager|Spielausschuss|Mannschaftsrat|Trainerstab|Co-Trainer/i, 'sporting-director'],
  [/Vorstand|Präsident|Mitgliederversammlung|Aufsichtsrat/i, 'board-room'],
  [/Geschäftsstelle|Finanz|Lizenz|Buchhaltung|Kasse|money/i, 'office'],
  [/Bau|Platzwart|Stadionbetrieb/i, 'construction'],
  [/Vermarktung|Marketing|Sponsor|Fanshop|Medienabteilung/i, 'marketing'],
  [/Verband|Kommission|Weltverband|Ligaverband|Polizei|Sportgericht/i, 'federation'],
  [/Fan/i, 'fan-relations'],
  [/Chronik|Briefing/i, 'chronicle'],
  [/Privat/i, 'private'],
];

export function newsKindOf(m: InboxMessage): NewsKind {
  for (const [re, k] of SENDERS) if (re.test(m.from)) return k;
  if (m.category === 'milestone') return 'chronicle';
  if (m.category === 'board') return 'board-room';
  return 'inbox';
}

/** Nachrichtenbild zur Absender-Kategorie, sonst null (dann ggf. „inbox“ als allgemeines Bild). */
export function newsPhotoFor(m: InboxMessage, opts?: { fallbackInbox?: boolean }): string | null {
  const year = +m.date.slice(0, 4);
  const kind = newsKindOf(m);
  if (kind === 'inbox' && !opts?.fallbackInbox) return null;
  return pickPhoto('news', 'news', year, [kind], `${m.id}|${m.date}`)
    ?? (opts?.fallbackInbox ? pickPhoto('news', 'news', year, ['inbox'], `${m.id}|${m.date}`) : null);
}
