// =============================================================================
// Profilbild des eigenen Managers (Spielstart › Charakter, Wunsch Pascal 8.12.2026).
// Galerie aus 15 Trainern (10 Männer, 5 Frauen), jede Person in 6 Jahrzehnt-Versionen
// `faces/manager/<jahrzehnt>/<nr>.webp` (Prompt im Projektordner manager-faces/): das Bild
// folgt der Mode des laufenden Jahrzehnts, das Gesicht bleibt gleich. Gewählt wird
// die Person (`manager/<nr>`). Solange diese Bilder fehlen, dienen die
// Mitarbeitergesichter `faces/staff/<jahrzehnt>/<nr>` als Galerie (feste Version).
// Alternativ ein hochgeladenes eigenes Bild (Data-URL 512 × 600).
// Ohne Wahl gilt wie bisher das gewürfelte Gesicht aus `avatarSeed`.
// =============================================================================
import { faceImageFor, faceImageOfKey, facePeople, type FaceImage } from './faceLookup';

/** Schlüssel eines hochgeladenen Managerbilds (wie OWN_PORTRAIT_KEY bei Spielern). */
export const MANAGER_UPLOAD_KEY = 'own';
const MANAGER_GROUP = 'manager';

export interface ManagerFaceChoice { avatarSeed: string; faceKey?: string; faceUpload?: string }
/** Eintrag der Galerie: `key` wird gespeichert, `epoch` = Jahrzehnt (nur Ersatzgalerie). */
export interface ManagerFacePick { key: string; epoch?: number; nr: string }

const nearest = (list: number[], want: number) => list.reduce((b, e) => (Math.abs(e - want) < Math.abs(b - want) ? e : b), list[0]);

/** Galerie: die Trainer mit Jahrzehnt-Versionen, sonst Mitarbeitergesichter. */
export function managerFacePool(): ManagerFacePick[] {
  const own = facePeople(MANAGER_GROUP);
  if (own.length) return [...new Set(own.map((p) => p.nr))].map((nr) => ({ key: `${MANAGER_GROUP}/${nr}`, nr }));
  return facePeople('staff').map((p) => ({ key: p.key, epoch: p.epoch, nr: p.nr }));
}

/** Bild einer Galerie-Person für Alter und Spieljahr (Managerbilder: Version des Jahrzehnts). */
export function pickImage(key: string, age: number, year: number): FaceImage | null {
  const m = key.match(/^manager\/(\d{1,4})$/);
  if (!m) return faceImageOfKey(key, age);
  const eps = facePeople(MANAGER_GROUP).filter((p) => p.nr === m[1]).map((p) => p.epoch);
  return eps.length ? faceImageOfKey(`${MANAGER_GROUP}/${nearest(eps, year)}/${m[1]}`, age) : null;
}

const hash = (str: string) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/** Person, die ohne Wahl aus dem Würfel-Saatwert kommt (für die Markierung in der Galerie):
 *  mit Managerbildern eine der Galerie-Personen, sonst das gewürfelte Mitarbeitergesicht. */
export function seedFaceKey(seed: string, year: number): string {
  const own = managerFacePool().filter((p) => !p.epoch);
  if (own.length) return own[hash(`mgr-${seed}`) % own.length].key;
  const img = faceImageFor({ id: `mgr-${seed}`, staff: true, year });
  return img ? img.key.replace(/-\d{2}$/, '') : '';
}

/** Bild des Managers für ein Alter und Spieljahr; null = gezeichnetes Gesicht. */
export function managerFaceImage(c: ManagerFaceChoice, age: number, year: number): FaceImage | null {
  if (c.faceUpload) return { key: MANAGER_UPLOAD_KEY, src: c.faceUpload, mask: null };
  const key = c.faceKey || seedFaceKey(c.avatarSeed, year);
  if (key.startsWith(`${MANAGER_GROUP}/`) || c.faceKey) {
    const img = pickImage(key, age, year);
    if (img) return img;
  }
  return faceImageFor({ id: `mgr-${c.avatarSeed}`, staff: true, year, age });
}
