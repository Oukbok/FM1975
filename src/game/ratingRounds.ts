/**
 * Termine der Auf-/Abwertungsrunden (Konzept Entwicklung 12/2026):
 *  - Winter-Bewertung am 02.01.
 *  - Saison-Bewertung nach allen regulären Vereinswettbewerben (Liga, Landespokal,
 *    Europapokal); Weltpokal und andere Zusatzspiele kommen danach.
 *  - WM-Runde nur für Turnierteilnehmer (game/nationalTeams…, siehe wmRatingRound).
 * Die Herbst-Runde gibt es nicht mehr.
 */
import { CalendarEngine } from '../engine/calendar';
import { Game } from './state';
import type { CalendarEvent, CupState } from '../types';

/** Saison-Bewertung? (alte Stände: „Große Saison-Bewertung“) */
export const isSeasonRound = (ev: CalendarEvent): boolean => /Saison/.test(ev.description ?? '');
/** Alte Herbst-Runde (seit 12/2026 ohne Wirkung). */
export const isAutumnRound = (ev: CalendarEvent): boolean => /Herbst/.test(ev.description ?? '');

function cupOpen(c: CupState | null | undefined, today: string): boolean {
  for (const r of c?.rounds ?? []) {
    if (!r.ties?.length) { if (r.date && r.date >= today && !c?.winnerClubId) return true; continue; }
    if (r.ties.some((t) => !t.played && t.date >= today)) return true;
  }
  return false;
}

/** Laufen heute oder später noch reguläre Vereinsspiele (Liga, Landespokal, Europapokal)? */
export function regularCompsOpen(g: Game, today: string): boolean {
  if (g.fixtures.some((m) => m.status === 'scheduled' && m.date >= today)) return true;
  if (cupOpen(g.cup, today)) return true;
  for (const c of Object.values(g.euroCups ?? {})) if (cupOpen(c, today)) return true;
  return false;
}

/**
 * Saison-Bewertung verschieben, solange noch reguläre Spiele offen sind (täglich um einen Tag),
 * höchstens bis zwei Tage vor Saisonende. Gibt true zurück, wenn verschoben wurde.
 */
export function postponeSeasonRound(g: Game, ev: CalendarEvent, today: string): boolean {
  const end = g.calendar.events.find((e) => e.type === 'season_end' && e.date >= today)?.date;
  const latest = end ? CalendarEngine.addDays(end, -2) : null;
  if (latest && today >= latest) return false;
  if (!regularCompsOpen(g, today)) return false;
  ev.processed = false;
  ev.date = CalendarEngine.addDays(today, 1);
  return true;
}

/** Tabellenlage je Verein (0 = oben, 1 = unten; ohne Tabelle 0,5). */
export function tableLowFn(g: Game): (clubId: string) => number {
  const rows = g.table?.rows ?? [];
  const pos = new Map<string, number>();
  rows.forEach((r, i) => pos.set(r.clubId, rows.length > 1 ? i / (rows.length - 1) : 0.5));
  return (id) => pos.get(id) ?? 0.5;
}

/** Alte Stände: offene Herbst-Runden streichen, Entwicklungspunkte des alten Modells verfallen. */
export function migrateDevModel(g: Game): void {
  if (g.devModel === 2) return;
  g.calendar.events = g.calendar.events.filter((e) => !(e.type === 'rating_update' && !e.processed && isAutumnRound(e)));
  for (const p of Object.values(g.players)) {
    const d = p.development;
    if (d) d.devPoints = 0;
  }
  g.devModel = 2;
}
