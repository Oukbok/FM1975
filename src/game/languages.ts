// =============================================================================
// Gesprochene Sprachen und Sprachkurs (Wunsch Pascal 12/2026)
// =============================================================================
// Ein Spieler spricht seine Muttersprache (engine/dressingRoom.ts `languageOf`)
// und lernt die Landessprache seines Vereins mit den Jahren im Land – dieselbe
// Rechnung wie die Harmonie (engine/harmonyPersonal.ts `speaks`: Anpassungs-
// fähigkeit, Merkmal Sprachtalent, verwandte Sprachen starten weiter vorn).
// Sprachkurs (Spielerprofil › Allgemein oder Kabinen-Nachricht): einmalige
// Kosten, danach lernt er 60 % schneller, bis er die Sprache spricht.
// Gelernte Sprachen merkt sich `Player.languages` (bleiben nach Wechseln im Land
// erhalten); `Player.langCourse` = Beginn des laufenden Kurses. Beide optional.
// Wöchentlich (`languagesWeekly`): eigener Kader – wer die Sprache gerade gelernt
// hat, bekommt sie eingetragen, dazu eine Nachricht in der Zentrale.
// =============================================================================
import type { Player } from '../types';
import type { Game } from './state';
import { languageOf } from '../engine/dressingRoom';
import { dayNo, joinedDay } from '../engine/harmony';
import { languageOfNat, speaks } from '../engine/harmonyPersonal';
import { economyScale, yearOf } from '../engine/economy';
import { book } from '../engine/finances';
import { makeMessage, pushMessage } from '../engine/messages';
import { homeNat } from './registrationGame';
import { personOf } from './person';

/** Kosten eines Sprachkurses in 1975-Basis (wie die Kabinen-Nachricht „Neuzugang findet keinen Anschluss“). */
export const LANG_COURSE_COST = 2000;
/** Lerntempo im Kurs: 60 % schneller. */
export const LANG_COURSE_SPEED = 0.6;

/** Landessprache des Vereins (Heimatland des Spielstands). */
export const clubLanguage = (g: Game): string => languageOfNat(homeNat(g));

/** Jahre im Land wie in der Harmonie (Zeit im Verein + 0,6 je früherer Station) plus Kurs-Bonus. */
export function langYears(g: Game, p: Player, today = g.calendar.currentDate): number {
  const club = p.clubId ? g.clubs[p.clubId] : undefined;
  const t = dayNo(today);
  const join = Math.min(t, joinedDay(p, club?.harmony?.t0 ?? t));
  const base = Math.max(0, (t - join) / 365.25) + (p.history?.stations?.filter((s) => s.clubId !== p.clubId).length ?? 0) * 0.6;
  const course = p.langCourse ? Math.max(0, (t - dayNo(p.langCourse)) / 365.25) * LANG_COURSE_SPEED : 0;
  return base + course;
}

export interface LanguageStatus {
  /** Muttersprache. */
  mother: string;
  /** Weitere Sprachen, die er spricht (gelernt). */
  learned: string[];
  /** Landessprache des Vereins, die er noch lernt (fehlt = spricht sie). */
  learning?: string;
  /** Fortschritt 0–1 in der Landessprache. */
  progress: number;
  /** Laufender Sprachkurs seit (ISO). */
  course?: string;
}

/** Sprachen eines Spielers aus Sicht deines Vereins. */
export function languageStatus(g: Game | undefined, p: Player): LanguageStatus {
  const mother = languageOf(p);
  const learned = (p.languages ?? []).filter((l) => l !== mother);
  if (!g) return { mother, learned, progress: 1 };
  const land = clubLanguage(g);
  if (land === mother || learned.includes(land)) return { mother, learned, progress: 1 };
  const progress = speaks(p, land, langYears(g, p));
  if (progress >= 1) return { mother, learned: [...learned, land], progress: 1 };
  return { mother, learned, learning: land, progress, course: p.langCourse };
}

/** Kann der Spieler auf einen Sprachkurs geschickt werden? (eigener Kader, Sprache noch nicht gelernt, kein Kurs) */
export function canBookCourse(g: Game | undefined, p: Player): boolean {
  if (!g || p.clubId !== g.managedClubId || p.langCourse) return false;
  return !!languageStatus(g, p).learning;
}

/** Sprachkurs buchen: einmalige Kosten, ab heute schnelleres Lernen. */
export function bookLanguageCourse(g: Game, p: Player): boolean {
  if (!canBookCourse(g, p)) return false;
  const today = g.calendar.currentDate;
  const club = g.clubs[g.managedClubId];
  p.langCourse = today;
  book(club.finances, today, -Math.round(LANG_COURSE_COST * economyScale(yearOf(today))), 'other', `Sprachkurs ${p.lastName}`, true);
  return true;
}

/** Wöchentlich: eigener Kader – gelernte Landessprache eintragen, Kurs beenden, Nachricht in der Zentrale. */
export function languagesWeekly(g: Game, today = g.calendar.currentDate): void {
  const club = g.clubs[g.managedClubId];
  if (!club) return;
  const land = clubLanguage(g);
  for (const id of club.playerIds) {
    const p = g.players[id];
    if (!p || languageOf(p) === land || p.languages?.includes(land)) continue;
    const now = speaks(p, land, langYears(g, p, today));
    if (now < 1) continue;
    // Nur wer die Schwelle in dieser Woche überschritten hat, bekommt eine Nachricht
    // (alte Spielstände: wer längst spricht, wird still eingetragen).
    const before = speaks(p, land, langYears(g, p, addDays(today, -7)));
    const course = !!p.langCourse;
    p.languages = [...(p.languages ?? []), land];
    delete p.langCourse;
    if (before >= 1) continue;
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'general', from: 'Co-Trainer', relatedId: p.id,
      subject: `${p.fullName} spricht jetzt ${land}`,
      shortText: course ? 'Der Sprachkurs hat sich gelohnt.' : 'Er verständigt sich mühelos mit allen.',
      bodyText: `${p.fullName} hat ${land} gelernt${course ? ' – der Sprachkurs hat sich gelohnt' : ''}. Er versteht die Ansprachen in der Kabine, verständigt sich auf dem Platz ohne Umwege und findet leichter Anschluss an seine Mitspieler.`,
    }));
  }
}

function addDays(iso: string, d: number): string {
  return new Date(Date.parse(iso + 'T00:00:00Z') + d * 86400000).toISOString().slice(0, 10);
}
