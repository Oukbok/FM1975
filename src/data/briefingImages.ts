// =============================================================================
// Bild-Slots des Saison-Briefings (Zentrale › Briefing, Wunsch Pascal: Archiv im
// Zeitungslayout mit Fotos je Ereignis)
// -----------------------------------------------------------------------------
// Je Ereignis einer Saison ein Foto unter `images/briefing/<jahr>-<titel-slug>.webp`
// (Schlüssel aus `briefingImageKey`), je Art von „Neu im Spiel“ eines unter
// `images/briefing/new/<art>.webp`, je Karte „Anders als heute“ eines unter `images/briefing/diff/<titel-slug>.webp`,
// je Epochen-Tipp „Typisch für die Zeit“ eines unter `images/briefing/tips/<titel-slug>.webp`,
// dazu Themenbilder je Jahrzehnt als Ersatz.
// Vorhandene Bilder stehen im erzeugten Verzeichnis data/photoIndex.ts
// (`node scripts/photo-index.mjs`) – nur Eingetragenes wird geladen; ohne Bild zeichnet die
// Seite einen ruhigen Ersatz mit Themen-Symbol. Vollständige Liste mit Motiven:
// docs/images/briefing.md (erzeugt mit `node scripts/run-ts.mjs scripts/briefing-image-list.ts`).
// Format: WebP 1280 × 720 px (16:9), keine echten Logos, Vereine, Personen oder Marken.
// =============================================================================

import { PHOTO_INDEX } from './photoIndex';
import { pickPhoto } from './pressPhotos';

const EVENT_PHOTOS = new Set(PHOTO_INDEX.briefing);
const KIND_PHOTOS = new Set(PHOTO_INDEX.briefingNew);
const CARD_PHOTOS = { diff: new Set(PHOTO_INDEX.briefingDiff), tips: new Set(PHOTO_INDEX.briefingTips) };

/** Themenbilder je Jahrzehnt (images/briefing/topics/<epoche>/<datei>[_NN].webp): Ersatz, wenn ein
 *  Ereignis kein eigenes Foto hat. Schlüssel = Thema aus data/briefings (`BRIEFING_TOPICS`). */
const TOPIC_FILES: Record<string, string> = {
  regeln: 'rules', liga: 'league', geld: 'money', taktik: 'tactics',
  medien: 'media', politik: 'politics', alltag: 'daily-life', kultur: 'culture',
};

/** Titel als Dateiname: klein, Umlaute ausgeschrieben, sonst nur a–z/0–9 und „-“. */
export function briefingSlug(title: string): string {
  return title.toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
}

/** Dateiname ohne Endung: „2015-torlinientechnik“. */
export function briefingImageKey(startYear: number, title: string): string {
  return `${startYear}-${briefingSlug(title)}`;
}

/** Foto eines Ereignisses; ohne eigenes Foto ein Themenbild aus dem Jahrzehnt (fest je Ereignis). */
export function briefingPhoto(key: string, topic?: string): string | null {
  if (EVENT_PHOTOS.has(key)) return `assets/briefing/${key}.webp`;
  const file = topic ? TOPIC_FILES[topic] : undefined;
  return file ? pickPhoto('topics', 'briefing/topics', parseInt(key.slice(0, 4), 10), [file], key) : null;
}

export function briefingKindPhoto(kind: string): string | null {
  return KIND_PHOTOS.has(kind) ? `assets/briefing/new/${kind}.webp` : null;
}

/** Karte „Neu im Spiel“ aus den Unterschieden zu heute (`diff`) oder den Epochen-Tipps (`tips`):
 *  eigenes Foto, sonst ein Themenbild des Jahrzehnts (fest je Karte). */
export function briefingCardPhoto(kind: 'diff' | 'tips', title: string, topic: string, year: number): string | null {
  const slug = briefingSlug(title);
  if (CARD_PHOTOS[kind].has(slug)) return `assets/briefing/${kind}/${slug}.webp`;
  const file = TOPIC_FILES[topic];
  return file ? pickPhoto('topics', 'briefing/topics', year, [file], `${kind}-${slug}`) : null;
}
