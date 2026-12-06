// Eingebaute Laufbahnen der Starspieler (Kennung → Kurzform, siehe career.ts `parseCareer`).
// Recherche je Spieler (Wechsel, Datum, Ablöse in Euro wie bei Transfermarkt) und die Zuordnung
// echter Vereine zu Spiel-IDs: docs/research/legend-careers.md. Nur Vereins-IDs, nie Namen.
import { CAREERS_GER } from './careersGer';

export const BUILTIN_CAREERS: Record<string, string> = {
  ...CAREERS_GER,
};
