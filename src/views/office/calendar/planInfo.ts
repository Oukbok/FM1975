// Kalender › gemeinsame Helfer der Planung (rechte Spalte PlanBoxes.tsx, Popup PlanModal.tsx):
// Datumstexte, Fotos je Art, Wirkungstext, offene Trainingslager-Fenster.
import { ACTIVITY_DEFS, type ActivityType, addDaysUTC } from '../../../data/activities';
import { campPhoto } from '../../../data/campImages';
import { cityPhoto, stadiumPhoto } from '../../../data/prematchImages';
import { yearOf } from '../../../engine/economy';
import type { Game } from '../../../game/state';
import { campWindow, ownBooking } from '../../../game/trainingCampGame';
import type { CampBooking, CampSeason } from '../../../game/winterShared';
import { MONTH_LABELS, WD_LABELS } from './calendarShared';

export const DAY_MS = 86_400_000;
export const dayDiff = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / DAY_MS);
/** „Do 21.11.“ */
export const shortDay = (iso: string) => `${WD_LABELS[(new Date(iso + 'T00:00:00Z').getUTCDay() + 6) % 7]} ${iso.slice(8, 10)}.${iso.slice(5, 7)}.`;
const dayNum = (iso: string) => Number(iso.slice(8, 10));
const mon = (iso: string) => MONTH_LABELS[Number(iso.slice(5, 7)) - 1];
/** „6.–13. Januar“ bzw. „28. Dezember – 3. Januar“; ein Tag: „6. Januar“. */
export const rangeLabel = (a: string, b: string) =>
  a === b ? `${dayNum(a)}. ${mon(a)}` : a.slice(0, 7) === b.slice(0, 7) ? `${dayNum(a)}.–${dayNum(b)}. ${mon(b)}` : `${dayNum(a)}. ${mon(a)} – ${dayNum(b)}. ${mon(b)}`;
export const inDays = (from: string, to: string) => { const n = dayDiff(from, to); return n <= 0 ? 'heute' : n === 1 ? 'morgen' : `in ${n} Tagen`; };

/** Wirkung einer Aktivität in Worten („Fitness +5 · Form +4“). */
export const effectOf = (t: ActivityType) => {
  const d = ACTIVITY_DEFS[t];
  return [d.fitness ? `Fitness +${d.fitness}` : '', d.form ? `Form +${d.form}` : '', d.morale ? 'Moral besser' : ''].filter(Boolean).join(' · ');
};

/** Foto je Aktivität: Stadtbild des Vereins (Teambuilding), kleines Stadion der Epoche (Testspiel). */
export function activityPhoto(g: Game, type: 'teambuilding' | 'friendly'): string | null {
  return type === 'teambuilding' ? cityPhoto(g.clubs[g.managedClubId].city) : stadiumPhoto('small', yearOf(g.calendar.currentDate));
}

export interface CampWindowInfo { season: CampSeason; from: string; to: string; booked?: CampBooking }
/** Trainingslager-Fenster der Saison, die noch kommen oder laufen (Winterpause, Sommervorbereitung). */
export function campWindows(g: Game): CampWindowInfo[] {
  const today = g.calendar.currentDate;
  const out: CampWindowInfo[] = [];
  for (const s of ['winter', 'summer'] as CampSeason[]) {
    const w = campWindow(g, s);
    const booked = ownBooking(g, s);
    if (booked && !booked.done && booked.end >= today) { out.push({ season: s, ...w, booked }); continue; }
    if (!booked && w.to >= addDaysUTC(today, 12)) out.push({ season: s, ...w });
  }
  return out;
}
/** Titelbild der Trainingslager-Box: gebuchtes Ziel, sonst ein typisches Ziel der Jahreszeit. */
export const campBoxPhoto = (w?: CampWindowInfo) => campPhoto(w?.booked?.destId ?? (w?.season === 'summer' ? 'tegernsee' : 'mallorca'));
