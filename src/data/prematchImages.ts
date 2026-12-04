// =============================================================================
// VORSCHAU „NÄCHSTES SPIEL“ – Bilder (Wunsch Pascal 12/2026, screens/prematch/).
// • Stadion hinter den Wappen: images/prematch/stadium/<epoche>-<typ>.webp, gewählt nach Jahr und
//   Stadion des Heimvereins (Kapazität, Laufbahn). Fehlt ein Bild: nächstältere Epoche desselben Typs,
//   dann ein anderer Typ, sonst das gezeichnete Stadion (PrematchStage.tsx).
// • Länderkarte: images/prematch/maps/<code>.webp (Code aus data/world/countries.ts, z. B. ger, eng) –
//   in ChatGPT aus einer berechneten Vorlage im Reliefstil umgestaltet (Vorlagen + Prompts:
//   scripts/prematch-map-templates.mjs). MAP_CALIBRATION hält die Projektion jeder Vorlage,
//   damit die Pins genau sitzen; ohne Bild zeichnet PrematchMap.tsx dieselbe Karte aus Natural Earth.
// • Stadtbild: images/prematch/cities/<stadt-slug>.webp, sonst das gezeichnete CitySkyline.
// Nur Bilder aus data/photoIndex.ts (scripts/photo-index.mjs) werden geladen – keine 404-Anfragen.
// =============================================================================
import { PHOTO_INDEX } from './photoIndex';
import { MAP_ALIAS, MAP_CALIBRATION_DATA, MAP_CONF, MAP_KEY } from './prematchMapCalibration';
import { COUNTRY_BY_KEY } from './world/countries';

export type StadiumKind = 'small' | 'track' | 'football' | 'arena';
export const STADIUM_EPOCHS = [1975, 1985, 1995, 2005, 2015, 2025] as const;

/** Stadiontyp für das Bühnenbild: klein, Schüssel mit Laufbahn, reines Fußballstadion, ab 2000 Arena. */
export function stadiumKindOf(capacity: number, track: boolean, year: number): StadiumKind {
  if (capacity > 0 && capacity < 20000) return 'small';
  if (track) return 'track';
  return year >= 2000 ? 'arena' : 'football';
}

/** Ersatzreihenfolge, wenn ein Typ in keiner Epoche ≤ Jahr vorliegt. */
const KIND_FALLBACK: Record<StadiumKind, StadiumKind[]> = {
  small: ['small', 'football', 'track', 'arena'],
  track: ['track', 'football', 'arena', 'small'],
  football: ['football', 'arena', 'track', 'small'],
  arena: ['arena', 'football', 'track', 'small'],
};

/** Bild für die Bühne oder null (dann gezeichnetes Stadion). */
export function stadiumPhoto(kind: StadiumKind, year: number): string | null {
  const have = new Set(PHOTO_INDEX.prematchStadium);
  if (!have.size) return null;
  const eras = [...STADIUM_EPOCHS].filter((e) => e <= Math.max(year, STADIUM_EPOCHS[0])).reverse();
  for (const k of KIND_FALLBACK[kind]) {
    for (const e of eras) if (have.has(`${e}-${k}`)) return `assets/prematch/stadium/${e}-${k}.webp`;
  }
  return null;
}

/**
 * Projektion einer Kartenvorlage (gleiche Formel wie PrematchMap):
 * x = (lon − lon0) · pxPerDegLon,  y = (lat1 − lat) · pxPerDegLat,  pxPerDegLon = pxPerDegLat · cos(phi0).
 * `view` = gezeigter Ausschnitt (x, y, Breite, Höhe in Bildpixeln).
 */
export interface MapCalibration {
  width: number; height: number; lon0: number; lat1: number; pxPerDegLon: number; pxPerDegLat: number;
  view: [number, number, number, number];
}

/** Vorlagen je Land (erzeugt von scripts/prematch-map-templates.mjs, Schlüssel = Ländercode). */
export const MAP_CALIBRATION: Record<string, MapCalibration> = MAP_CALIBRATION_DATA;

const HISTORIC_FALLBACK: Record<string, string> = { frg: 'ger', gdr: 'ger', yar: 'yem', ymd: 'yem' };

/**
 * Länderschlüssel („Deutschland“, „Schottland“ …) → Code der Landeskarte (Schottland → eng) oder null.
 * Deutschland vor der Einheit (3. 10. 1990) = Westdeutschland `frg` mit der DDR als Nachbarland.
 */
export function mapCountryOf(key: string | undefined, date?: string): string | null {
  let cc = key ? COUNTRY_BY_KEY[key]?.cc ?? MAP_KEY[key] : undefined;
  if (cc === 'ger' && date && date < '1990-10-03') cc = 'frg';
  // geteilte Staaten ohne fertiges Bild: lieber das gezeichnete Bild des Gesamtstaats als die Ersatzkarte
  if (cc && HISTORIC_FALLBACK[cc] && !mapImage(cc) && mapImage(HISTORIC_FALLBACK[cc])) cc = HISTORIC_FALLBACK[cc];
  if (!cc) return null;
  const m = MAP_ALIAS[cc] ?? cc;
  return MAP_CALIBRATION[m] ? m : null;
}

/** Gezeichnetes Kartenbild (ChatGPT-Fassung) zum Kartencode, falls vorhanden. */
export function mapImage(code: string): string | null {
  return PHOTO_INDEX.prematchMaps.includes(code) ? `assets/prematch/maps/${code}.webp` : null;
}

/** „Frankfurt (Oder)“ → „frankfurt-oder“, „Mönchengladbach“ → „moenchengladbach“. */
export function citySlug(city: string): string {
  return city.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/**
 * Regionen der allgemeinen Stadtbilder (je zehn, images/prematch/regions/<region>-NN.webp, Prompts
 * scripts/prematch-photo-prompts.mjs): Kartencode → Region. Nicht genannte Länder: nach Kontinent (REGION_BY_CONF).
 */
const PHOTO_REGIONS: Record<string, string[]> = {
  'west-europe': ['ger', 'frg', 'aut', 'sui', 'fra', 'bel', 'ned', 'lux', 'and', 'lie'],
  'british-isles': ['eng', 'sco', 'wal', 'nir', 'irl'],
  'north-europe': ['swe', 'nor', 'den', 'fin', 'isl', 'fro'],
  'south-europe': ['ita', 'esp', 'por', 'gre', 'mlt', 'cyp', 'smr', 'gib'],
  'east-europe': ['gdr', 'pol', 'tch', 'cze', 'svk', 'hun', 'rou', 'bul', 'yug', 'srb', 'cro', 'svn', 'bih', 'mkd', 'mne', 'kos', 'alb',
    'urs', 'rus', 'ukr', 'blr', 'mda', 'est', 'lva', 'ltu', 'geo', 'arm', 'aze'],
  'middle-east': ['tur', 'isr', 'ksa', 'irq', 'kuw', 'bhr', 'oma', 'yem', 'yar', 'ymd', 'jor', 'syr', 'lib', 'ple', 'qat', 'uae', 'irn'],
  'central-south-asia': ['kaz', 'uzb', 'tjk', 'tkm', 'kgz', 'afg', 'pak', 'ind', 'ban', 'sri', 'nep', 'bhu', 'mdv'],
  'east-asia': ['jpn', 'kor', 'prk', 'chn', 'hkg', 'mac', 'tpe', 'mng'],
  'north-africa': ['egy', 'mar', 'tun', 'alg', 'lby', 'sud', 'mtn'],
  'north-america': ['usa', 'can'],
  'south-america': ['bra', 'arg', 'uru', 'col', 'chi', 'par', 'ecu', 'per', 'bol', 'ven', 'sur', 'guy'],
};
const REGION_BY_CODE: Record<string, string> = Object.fromEntries(Object.entries(PHOTO_REGIONS).flatMap(([r, cs]) => cs.map((c) => [c, r])));
const REGION_BY_CONF: Record<string, string> = { eu: 'east-europe', af: 'subsahara-africa', as: 'southeast-asia', na: 'central-america-caribbean', sa: 'south-america', oc: 'oceania' };

/** Region der allgemeinen Stadtbilder zum Länderschlüssel (ohne Schlüssel: Deutschland). */
function photoRegionOf(countryKey: string | undefined): string {
  const key = countryKey ?? 'Deutschland';
  const code = COUNTRY_BY_KEY[key]?.cc ?? MAP_KEY[key];
  if (!code) return 'west-europe';
  return REGION_BY_CODE[code] ?? REGION_BY_CONF[MAP_CONF[code] ?? 'eu'] ?? 'west-europe';
}

/** Stadtbild: eigenes Bild der Stadt, sonst fest eines der zehn Bilder ihrer Region (gleiche Stadt = gleiches Bild), sonst null. */
export function cityPhoto(city: string, countryKey?: string): string | null {
  const s = citySlug(city);
  if (PHOTO_INDEX.prematchCities.includes(s)) return `assets/prematch/cities/${s}.webp`;
  const region = photoRegionOf(countryKey);
  const pool = PHOTO_INDEX.prematchRegions.filter((f) => f.startsWith(`${region}-`));
  if (!pool.length) return null;
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `assets/prematch/regions/${pool[h % pool.length]}.webp`;
}
