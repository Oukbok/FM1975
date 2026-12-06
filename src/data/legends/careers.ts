// Eingebaute Laufbahnen der Starspieler (Kennung → Kurzform, siehe career.ts `parseCareer`).
// Recherche je Spieler (Wechsel, Datum, Ablöse in Euro wie bei Transfermarkt) und die Zuordnung
// echter Vereine zu Spiel-IDs: docs/research/legend-careers.md. Nur Vereins-IDs, nie Namen.
import { CAREERS_GER } from './careersGer';
import { CAREERS_EUROPE } from './careersEurope';
import { CAREERS_WORLD } from './careersWorld';

export const BUILTIN_CAREERS: Record<string, string> = {
  ...CAREERS_GER,
  ...CAREERS_EUROPE,
  ...CAREERS_WORLD,
};
