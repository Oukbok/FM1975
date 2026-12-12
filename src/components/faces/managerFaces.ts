// =============================================================================
// Profilbild des eigenen Managers (Spielstart › Charakter, Wunsch Pascal 8.12./12.12.2026).
// Galerie aus 40 Trainern: Männer 01–20, Frauen 21–40 (Satz 2, `MANAGER_FACE_SET`). Jede Person gibt es
// in 6 Jahrzehnt-Versionen `faces/manager/<jahrzehnt>/<nr>.webp` (immer etwa 45 Jahre, Frisur je Jahrzehnt),
// die 2020er zusätzlich mit Altersstufen `2020/<nr>-45|55|65|75`. Bis 2029 folgt das Bild der Mode des
// laufenden Jahrzehnts, ab 2030 bleibt der 2020er-Look und das Gesicht altert mit dem Manager.
// Gewählt wird die Person (`manager/<nr>`). Solange diese Bilder fehlen, dienen die
// Mitarbeitergesichter `faces/staff/<jahrzehnt>/<nr>` als Galerie (feste Version).
// Alternativ ein hochgeladenes eigenes Bild (Data-URL 512 × 600).
// Ohne Wahl gilt das gewürfelte Gesicht aus `avatarSeed`.
// =============================================================================
import { faceImageFor, faceImageOfKey, facePeople, type FaceImage } from './faceLookup';

/** Schlüssel eines hochgeladenen Managerbilds (wie OWN_PORTRAIT_KEY bei Spielern). */
export const MANAGER_UPLOAD_KEY = 'own';
const MANAGER_GROUP = 'manager';
/** Stand der Galerie, zu dem neue Spielstände ihr `faceKey` speichern (game/loadMigrations.ts `migrateManagerFaceSet`). */
export const MANAGER_FACE_SET = 2;
/** Männer 01–20, Frauen 21–40. */
const WOMEN_FROM = 21;
/** Ab diesem Jahr keine neue Mode mehr: 2020er-Look, das Gesicht altert. */
const AGEING_FROM = 2030;
const LAST_DECADE = 2020;

export interface ManagerFaceChoice { avatarSeed: string; faceKey?: string; faceUpload?: string; sex?: 'm' | 'w' }
/** Eintrag der Galerie: `key` wird gespeichert, `epoch` = Jahrzehnt (nur Ersatzgalerie). */
export interface ManagerFacePick { key: string; epoch?: number; nr: string }

const nearest = (list: number[], want: number) => list.reduce((b, e) => (Math.abs(e - want) < Math.abs(b - want) ? e : b), list[0]);

/** Galerie: die Trainer mit Jahrzehnt-Versionen, sonst Mitarbeitergesichter. */
export function managerFacePool(): ManagerFacePick[] {
  const own = facePeople(MANAGER_GROUP);
  if (own.length) return [...new Set(own.map((p) => p.nr))].map((nr) => ({ key: `${MANAGER_GROUP}/${nr}`, nr }));
  return facePeople('staff').map((p) => ({ key: p.key, epoch: p.epoch, nr: p.nr }));
}

/** Frau oder Mann laut Galerie-Nummer (Männer 01–20, Frauen 21–40); null = keine Galerie-Person. */
export function managerFaceSex(key: string | undefined): 'm' | 'w' | null {
  const m = key?.match(/^manager\/(\d{1,4})$/);
  return m ? (Number(m[1]) >= WOMEN_FROM ? 'w' : 'm') : null;
}

/** Galerie einer Seite (Mann/Frau); die Ersatzgalerie hat keine Trennung. */
export const managerFacesOf = (pool: ManagerFacePick[], sex: 'm' | 'w') =>
  pool.filter((p) => p.epoch || managerFaceSex(`${MANAGER_GROUP}/${p.nr}`) === sex);

/** Bild einer Galerie-Person für Alter und Spieljahr: bis 2029 die Version des Jahrzehnts (etwa 45),
 *  ab 2030 der 2020er-Look in der Altersstufe, die dem Alter des Managers am nächsten liegt. */
export function pickImage(key: string, age: number, year: number): FaceImage | null {
  const m = key.match(/^manager\/(\d{1,4})$/);
  if (!m) return faceImageOfKey(key, age);
  const eps = facePeople(MANAGER_GROUP).filter((p) => p.nr === m[1]).map((p) => p.epoch);
  if (!eps.length) return null;
  const epoch = year >= AGEING_FROM && eps.includes(LAST_DECADE) ? LAST_DECADE : nearest(eps, Math.floor(year / 10) * 10);
  return faceImageOfKey(`${MANAGER_GROUP}/${epoch}/${m[1]}`, year >= AGEING_FROM ? age : 45);
}

const hash = (str: string) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/** Person, die ohne Wahl aus dem Würfel-Saatwert kommt (für die Markierung in der Galerie):
 *  mit Managerbildern eine der Galerie-Personen, sonst das gewürfelte Mitarbeitergesicht. */
export function seedFaceKey(seed: string, year: number, sex: 'm' | 'w' = 'm'): string {
  const own = managerFacesOf(managerFacePool().filter((p) => !p.epoch), sex);
  if (own.length) return own[hash(`mgr-${seed}`) % own.length].key;
  const img = faceImageFor({ id: `mgr-${seed}`, staff: true, year });
  return img ? img.key.replace(/-\d{2}$/, '') : '';
}

/** Bild des Managers für ein Alter und Spieljahr; null = gezeichnetes Gesicht. */
export function managerFaceImage(c: ManagerFaceChoice, age: number, year: number): FaceImage | null {
  if (c.faceUpload) return { key: MANAGER_UPLOAD_KEY, src: c.faceUpload, mask: null };
  const key = c.faceKey || seedFaceKey(c.avatarSeed, year, c.sex);
  if (key.startsWith(`${MANAGER_GROUP}/`) || c.faceKey) {
    const img = pickImage(key, age, year);
    if (img) return img;
  }
  return faceImageFor({ id: `mgr-${c.avatarSeed}`, staff: true, year, age });
}
