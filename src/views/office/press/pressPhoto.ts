// =============================================================================
// Presse: Foto zum Aufmacher (Entwurf „Klassisch · Fraktur-Kopf“, Wunsch Pascal).
// Eigenes Spielerfoto aus dem Datensatz, sonst ein Pressefoto aus images/press/
// (data/pressPhotos.ts) passend zur Art des Artikels – fest je Artikel gewählt.
// Gedruckt wird immer schwarzweiß mit Raster (CSS .nz-photo).
// =============================================================================
import { PRESS_FILES, PRESS_PHOTOS, PRESS_VARIANTS, type PressMotif } from '../../../data/pressPhotos';
import type { PressStory } from '../../../game/press/types';

/** Motive je Artikelart, beste zuerst. */
function motifsFor(s: PressStory): PressMotif[] {
  const won = s.own && /Sieg|gewinnt|siegt|schlägt|schießt|Tore|feiert|jubel/i.test(`${s.headline} ${s.body[0] ?? ''}`);
  switch (s.kind) {
    case 'spiel': return won ? ['torjubel', 'torschuss', 'kopfball'] : ['zweikampf', 'torschuss', 'kopfball', 'torwart'];
    case 'rekord': return ['torjubel', 'torschuss'];
    case 'spieltag': case 'tabelle': return ['abpfiff', 'fans', 'zweikampf'];
    case 'transfer': case 'geruecht': return ['vertrag'];
    case 'verletzung': return ['verletzung'];
    case 'trainer': return ['vorstand'];
    case 'pokal': case 'europa': return ['stadion', 'fans', 'zweikampf'];
    case 'jugend': case 'kabine': return ['training'];
    case 'vorschau': return ['stadion', 'fans'];
    default: return ['fans', 'stadion', 'abpfiff'];
  }
}

const hash = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };

/** Pressefoto zum Artikel (Pfad unter assets/press/) oder null, wenn es kein passendes gibt. */
export function motifPhoto(s: PressStory, year: number): string | null {
  const eras = Object.keys(PRESS_PHOTOS).map(Number).filter((e) => e <= year).sort((a, b) => b - a);
  const wanted = motifsFor(s);
  for (const era of eras) {
    const have = wanted.filter((m) => PRESS_PHOTOS[era].includes(m));
    if (!have.length) continue;
    const motif = have[hash(s.id) % have.length];
    const v = hash(`v|${s.id}`) % (1 + (PRESS_VARIANTS[`${era}:${motif}`] ?? 0));
    return `assets/press/${era}/${PRESS_FILES[motif]}${v ? `_${String(v).padStart(2, '0')}` : ''}.webp`;
  }
  return null;
}

/** Preis der Zeitung je Epoche (nur Heimatland Deutschland; sonst leer). */
export function issuePrice(year: number): string {
  if (year >= 2002) return year >= 2016 ? '1,90 €' : year >= 2009 ? '1,40 €' : '1,00 €';
  return year >= 1995 ? '1,80 DM' : year >= 1988 ? '1,20 DM' : year >= 1982 ? '80 Pf' : '50 Pf';
}
