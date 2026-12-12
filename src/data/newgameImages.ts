// =============================================================================
// Bild-Slots des Assistenten „Neues Spiel“ (Wunsch Pascal: Bilder lässt er generieren)
// -----------------------------------------------------------------------------
// Dateien unter `images/newgame/<datei>` (im Spiel `assets/newgame/<datei>`), Liste mit Motiv/Größe in
// docs/images/IMAGES.md (Abschnitt „Neues Spiel“). Bis ein Bild da ist, zeigt der Assistent einen
// gezeichneten Platzhalter. Nur hier eingetragene Dateien werden geladen (keine 404-Anfragen):
// neue Datei ablegen → Namen in `AVAILABLE` eintragen.
// Format: WebP. Epoche 1920 × 1080 (16:9, Motiv mittig, darf links/rechts beschnitten werden),
// Realismus 900 × 1200 (3:4), Land 1600 × 900 (16:9), Charakter-Hintergrund 1200 × 1600 (3:4).
// =============================================================================

/** Epochen-Bild alle 5 Jahre (1975, 1980 … 2025, 2030), Abschnitte in screens/newgame/eraFacts.ts. */
export const eraImageFile = (from: number) => `era-${from}.webp`;
/** Realismus-Karten. */
export const REALISM_IMAGE_FILES = { historic: 'realism-historic.webp', standard: 'realism-standard.webp', free: 'realism-free.webp' } as const;
/** Land (Heimatland-Schritt): `country-<code>.webp` mit Code aus data/world/countries.ts, z. B. country-ger.webp. */
export const countryImageFile = (cc: string) => `country-${cc}.webp`;
/** Hintergrund hinter dem Porträt im Schritt „Charakter“. */
export const CHARACTER_BG_FILE = 'character-office.webp';

/** Vorhandene Dateien (leer = überall Platzhalter). */
const AVAILABLE = new Set<string>([
  'character-office.webp',
  'country-alb.webp',
  'country-aut.webp',
  'country-bel.webp',
  'country-bul.webp',
  'country-cro.webp',
  'country-cyp.webp',
  'country-cze.webp',
  'country-den.webp',
  'country-eng.webp',
  'country-esp.webp',
  'country-fin.webp',
  'country-fra.webp',
  'country-gdr.webp',
  'country-ger.webp',
  'country-gre.webp',
  'country-hun.webp',
  'country-irl.webp',
  'country-isl.webp',
  'country-isr.webp',
  'country-ita.webp',
  'country-lux.webp',
  'country-mlt.webp',
  'country-ned.webp',
  'country-nir.webp',
  'country-nor.webp',
  'country-pol.webp',
  'country-por.webp',
  'country-rou.webp',
  'country-rus.webp',
  'country-sco.webp',
  'country-srb.webp',
  'country-sui.webp',
  'country-svk.webp',
  'country-swe.webp',
  'country-tch.webp',
  'country-tur.webp',
  'country-ukr.webp',
  'country-urs.webp',
  'country-wal.webp',
  'country-yug.webp',
  'era-1975.webp',
  'era-1980.webp',
  'era-1985.webp',
  'era-1990.webp',
  'era-1995.webp',
  'era-2000.webp',
  'era-2005.webp',
  'era-2010.webp',
  'era-2015.webp',
  'era-2020.webp',
  'era-2025.webp',
  'era-2030.webp',
  'realism-free.webp',
  'realism-historic.webp',
  'realism-standard.webp',
]);

export const hasNewGameImage = (file: string) => AVAILABLE.has(file);
export const newGameImage = (file: string): string | null => (AVAILABLE.has(file) ? `assets/newgame/${file}` : null);
