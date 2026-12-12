// =============================================================================
// Mentor zuweisen & Charakter-Prägung im Spielablauf (engine/characterGrowth.ts;
// Doku docs/systems/players.md › Teil 4b). Nur der eigene Verein; KI-Vereine prägen
// ihre Jungen nicht gezielt (Harmonie-Mentor in engine/harmonyPersonal.ts wirkt für alle).
// =============================================================================
import type { Game } from './state';
import type { Player } from '../types';
import {
  applyCharacterRound, charChangeText, MENTOR_MAX_AGE, MENTOR_MIN_AGE, MENTOR_MIN_YOUNG, mentorCapacity, mentorFit,
  monthlyCharacterFor, youthCoachLevel, type MentorFit,
} from '../engine/characterGrowth';
import { memberLevel } from '../engine/coaching';
import { makeMessage, pushMessage } from '../engine/messages';
import { clubMgmt } from './clubMgmt';
import { personOf } from './person';

const own = (g: Game, p: Player | undefined): p is Player => !!p && p.clubId === g.managedClubId;
const playerOf = (g: Game, id: string): Player | undefined => g.players[id] ?? g.youthPlayers?.[id];

/** Junge Spieler des eigenen Vereins (Profis und Jugend), die einen Mentor haben können. */
export function mentees(g: Game): Player[] {
  const club = g.clubs[g.managedClubId];
  const out: Player[] = [];
  for (const id of club?.playerIds ?? []) { const p = g.players[id]; if (p && p.age <= MENTOR_MAX_AGE && p.age >= MENTOR_MIN_YOUNG) out.push(p); }
  for (const p of Object.values(g.youthPlayers ?? {})) if (own(g, p) && p.age <= MENTOR_MAX_AGE && p.age >= MENTOR_MIN_YOUNG) out.push(p);
  return out;
}

/** Wie viele Junge betreut dieser Spieler schon? */
export const menteeCount = (g: Game, mentorId: string): number => mentees(g).filter((p) => p.mentorId === mentorId).length;

/** Kann dieser Spieler einen Mentor bekommen? Sonst Grund. */
export function mentorBlocker(g: Game, p: Player): string | null {
  if (!own(g, p)) return 'Nur für eigene Spieler.';
  if (p.age > MENTOR_MAX_AGE || p.age < MENTOR_MIN_YOUNG) return `Mentoren gibt es für Spieler von ${MENTOR_MIN_YOUNG} bis ${MENTOR_MAX_AGE}.`;
  return null;
}

export interface MentorOption { p: Player; fit: MentorFit; load: number; cap: number }

/** Mögliche Mentoren aus dem Profikader, beste Eignung zuerst. */
export function mentorOptions(g: Game, young: Player): MentorOption[] {
  const club = g.clubs[g.managedClubId];
  const out: MentorOption[] = [];
  for (const id of club?.playerIds ?? []) {
    const m = g.players[id];
    if (!m || m.id === young.id || m.isYouth || m.age < MENTOR_MIN_AGE) continue;
    out.push({ p: m, fit: mentorFit(young, m), load: menteeCount(g, m.id), cap: mentorCapacity(m) });
  }
  return out.sort((a, b) => b.fit.score - a.fit.score);
}

/** Mentor setzen (null = keiner). Rückgabe: Fehlertext oder null. */
export function assignMentor(g: Game, youngId: string, mentorId: string | null): string | null {
  const young = playerOf(g, youngId);
  if (!young) return 'Spieler nicht gefunden.';
  const block = mentorBlocker(g, young);
  if (block) return block;
  if (!mentorId) { delete young.mentorId; return null; }
  const m = g.players[mentorId];
  if (!own(g, m) || m.isYouth || m.age < MENTOR_MIN_AGE) return 'Als Mentor kommen nur Profis ab 24 aus dem eigenen Kader in Frage.';
  if (young.mentorId !== m.id && menteeCount(g, m.id) >= mentorCapacity(m)) return `${m.lastName} betreut schon so viele Junge, wie er kann.`;
  young.mentorId = m.id;
  return null;
}

/** Monatlich: Prägung durch Mentor und Jugendtrainer sammeln; weggegangene Mentoren lösen. */
export function monthlyCharacter(g: Game, today: string): void {
  const year = Number(today.slice(0, 4));
  const coach = youthCoachLevel(clubMgmt(g).staff, (m) => memberLevel(m, year));
  for (const p of mentees(g)) {
    let mentor: Player | undefined = p.mentorId ? g.players[p.mentorId] : undefined;
    const gone = mentor;
    if (p.mentorId && !own(g, mentor)) {
      pushMessage(personOf(g).messages, makeMessage({
        date: today, category: 'training', from: 'Trainerstab',
        subject: `${p.lastName} hat keinen Mentor mehr`,
        shortText: `${gone?.fullName ?? 'Sein Mentor'} ist nicht mehr im Verein.`,
        bodyText: `${p.fullName} hat seinen Mentor verloren, weil ${gone?.fullName ?? 'dieser'} den Verein verlassen hat. Über das Rechtsklick-Menü kannst du ihm einen neuen zuweisen.`,
        relatedId: p.id,
      }));
      delete p.mentorId;
      mentor = undefined;
    }
    monthlyCharacterFor(p, mentor, coach);
  }
}

/** Jugendspieler (nicht in der Bewertungsrunde der Profis): Prägung zur Bewertung anwenden, eine Nachricht. */
export function youthCharacterRound(g: Game, today: string, label: string): void {
  const lines: string[] = [];
  for (const p of Object.values(g.youthPlayers ?? {})) {
    if (!own(g, p)) continue;
    for (const c of applyCharacterRound(p)) lines.push(`• ${p.fullName}: ${charChangeText(c)}`);
  }
  if (!lines.length) return;
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'training', from: 'Jugendabteilung',
    subject: `${label}: Charakter-Entwicklung in der Jugend`,
    shortText: lines.length === 1 ? 'Ein Jugendspieler hat sich im Charakter entwickelt.' : `${lines.length} Veränderungen im Charakter bei Jugendspielern.`,
    bodyText: `Mentoren und Jugendtrainer prägen die jungen Spieler:\n\n${lines.join('\n')}`,
  }));
}
