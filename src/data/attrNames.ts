// Namen der Fähigkeiten, wie das Spielerprofil sie zeigt (components/player/shared.tsx `ATTR_DE`).
// Hier, damit auch Spiel und Editor sie lesen können (z. B. Paradewerte der Starspieler).
import type { AttributeKey } from '../types';
import { ATTRIBUTE_LABELS_DE } from '../types';
import { tx } from '../i18n';

/** Seit 12/2026 überall dieselben Namen wie `ATTRIBUTE_LABELS_DE` (Spielerwerte 2.0). */
export const PROFILE_ATTR_DE: Record<AttributeKey, string> = ATTRIBUTE_LABELS_DE;

/** Frühere Profilnamen (vor 12/2026), damit ältere Datensätze sie weiter verwenden können. */
const OLD_NAMES: Partial<Record<AttributeKey, string[]>> = {
  strength: ['Robustheit'], shooting: ['Torriecher', 'Torschuss'], longShots: ['Fernschüsse', 'Distanzschuss'],
  longPassing: ['Lange Pässe', 'Langer Ball'], marking: ['Manndeckung'], interceptions: ['Abfangen', 'Antizipation'],
  vision: ['Kreativität (alt)'], composure: ['Nervenstärke'], decisions: ['Entscheidung'], flair: ['Genius'],
  kicking: ['Abschlag'], aerialReach: ['Strafraumbeherrschung', 'Strafraum'], communication: ['Kommandostärke'],
  agility: ['Agilität'], workRate: ['Arbeitseinsatz'], corners: ['Eckbälle'],
};

/** Wert aus Schlüssel oder Namen (Profil oder Liste, Groß-/Kleinschreibung egal); null = unbekannt. */
export function attrKeyOf(name: string): AttributeKey | null {
  const n = name.trim().toLowerCase();
  if (!n) return null;
  const keys = Object.keys(PROFILE_ATTR_DE) as AttributeKey[];
  return keys.find((k) => k.toLowerCase() === n)
    ?? keys.find((k) => PROFILE_ATTR_DE[k].toLowerCase() === n)
    ?? keys.find((k) => OLD_NAMES[k]?.some((x) => x.toLowerCase() === n))
    ?? null;
}

/** Anzeigename einer Fähigkeit in der aktuellen Sprache. Doppeldeutige Wörter („Abschluss“,
 *  „Übersicht“) stehen im Wörterbuch als „Wort@attr“. Nur für die Anzeige, nie für Spielstände. */
export const attrLabel = (k: AttributeKey): string => tx(PROFILE_ATTR_DE[k] ?? k, 'attr');
