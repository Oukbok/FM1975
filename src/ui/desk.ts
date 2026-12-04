// =============================================================================
// TISCHPLATTE (Wunsch Pascal 12/2026): Holz als Seitenhintergrund hinter allen Seiten,
// darauf die Boxen als Papier (styles/31-desk.css). Sechs Hölzer, wählbar unter
// Einstellungen › Anzeige & Ton; Standard Nussbaum. Bilder: images/dossier/wood/<datei>.webp
// (+ <datei>-thumb.webp für die Auswahl). Gesetzt wird `data-desk` an <html>.
// =============================================================================
import { preloadImage } from './imagePreload';

export type DeskWood = 'nussbaum' | 'eiche' | 'mahagoni' | 'teak' | 'raeuchereiche' | 'kirschbaum';

export const DESK_DEFAULT: DeskWood = 'nussbaum';

export const DESK_WOODS: readonly { id: DeskWood; label: string; file: string }[] = [
  { id: 'nussbaum', label: 'Nussbaum', file: 'walnut' },
  { id: 'eiche', label: 'Alte Eiche', file: 'oak' },
  { id: 'mahagoni', label: 'Mahagoni', file: 'mahogany' },
  { id: 'teak', label: 'Teak', file: 'teak' },
  { id: 'raeuchereiche', label: 'Räuchereiche', file: 'smoked-oak' },
  { id: 'kirschbaum', label: 'Kirschbaum', file: 'cherry' },
];

const woodOf = (id: string | undefined) => DESK_WOODS.find((w) => w.id === id) ?? DESK_WOODS[0];

/** Adresse des Holzbildes – muss exakt der Adresse in styles/31-desk.css entsprechen. */
export const deskSrc = (id: string | undefined) => `assets/dossier/wood/${woodOf(id).file}.webp`;
export const deskThumb = (id: DeskWood) => `assets/dossier/wood/${woodOf(id).file}-thumb.webp`;

/** Gewähltes Holz an <html> setzen und vorladen (nur das gewählte – die anderen fünf bleiben ungeladen). */
export function applyDesk(id: string | undefined): void {
  if (typeof document === 'undefined') return;
  const w = woodOf(id);
  document.documentElement.dataset.desk = w.id;
  void preloadImage(deskSrc(w.id), { keep: true });
}
