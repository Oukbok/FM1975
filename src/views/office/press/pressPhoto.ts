// =============================================================================
// Presse: Foto zum Aufmacher (Wunsch Pascal).
// Eigenes Spielerfoto aus dem Datensatz, sonst ein Pressefoto aus images/press/
// (data/pressPhotos.ts) passend zur Art des Artikels – fest je Artikel gewählt.
// Gedruckt wird immer schwarzweiß mit Raster (CSS .nz-photo).
// =============================================================================
import { pressPhoto, type PressMotif } from '../../../data/pressPhotos';
import type { PressStory } from '../../../game/press/types';

/** Motive je Artikelart, beste zuerst. */
function motifsFor(s: PressStory): PressMotif[] {
  const won = s.own && /Sieg|gewinnt|siegt|schlägt|schießt|Tore|feiert|jubel/i.test(`${s.headline} ${s.body[0] ?? ''}`);
  switch (s.kind) {
    case 'spiel': if (/Rote Karte|Platzverweis|Elfmeter|Schiedsrichter/i.test(`${s.headline} ${s.body[0] ?? ''}`)) return ['schiedsrichter'];
      return won ? ['torjubel', 'torschuss', 'kopfball'] : ['zweikampf', 'torschuss', 'kopfball', 'torwart'];
    case 'rekord': return ['torjubel', 'torschuss'];
    case 'spieltag': case 'tabelle': return ['abpfiff', 'fans', 'zweikampf'];
    case 'transfer': case 'geruecht': return ['vertrag'];
    case 'verletzung': return ['verletzung'];
    case 'trainer': return ['trainer', 'pressekonferenz', 'vorstand'];
    case 'pokal': case 'europa': return ['stadion', 'fans', 'zweikampf'];
    case 'jugend': return ['nachwuchs', 'training'];
    case 'kabine': return ['training'];
    case 'kommentar': return ['pressekonferenz', 'trainer'];
    case 'chronik': return ['pokal', 'stadion', 'fans'];
    case 'vorschau': return ['stadion', 'fans'];
    default: return ['fans', 'stadion', 'abpfiff'];
  }
}

/** Pressefoto zum Artikel (Pfad unter assets/press/) oder null, wenn es kein passendes gibt. */
export function motifPhoto(s: PressStory, year: number): string | null {
  return pressPhoto(year, motifsFor(s), s.id);
}

/** Preis der Zeitung je Epoche (nur Heimatland Deutschland; sonst leer). */
export function issuePrice(year: number): string {
  if (year >= 2002) return year >= 2016 ? '1,90 €' : year >= 2009 ? '1,40 €' : '1,00 €';
  return year >= 1995 ? '1,80 DM' : year >= 1988 ? '1,20 DM' : year >= 1982 ? '80 Pf' : '50 Pf';
}
