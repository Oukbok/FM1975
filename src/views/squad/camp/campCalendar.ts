// =============================================================================
// TRAININGSLAGER-PLANER – Termine im Kalender von Schritt 1 (Zeitraum). Liest die
// vorhandenen Termine aus derselben Quelle wie die Kalenderseite (shell/CalendarStrip.ts
// `buildDayEventsMap`) und ordnet sie Arten mit eigener Farbe zu. Gesperrt (Konflikt) ist
// ein Tag genau dann, wenn auch die Buchung ihn ablehnt (game/trainingCampGame.ts
// `checkCampDates`: Pflichtspiele, zugesagte Hallenturniere); Länderspiele, Testspiele
// und offene Hallen-Einladungen sind nur Hinweise.
// =============================================================================
import { buildDayEventsMap } from '../../../shell/CalendarStrip';
import type { Game } from '../../../game/state';
import { competitiveDays, daysBetween, ownIndoorDays } from '../../../game/winterShared';
import { fmtDay } from '../../../ui/format';

export type CampDayCat = 'liga' | 'pokal' | 'euro' | 'land' | 'halle' | 'test' | 'info';

/** Kurzname und Legendentext je Art (Reihenfolge = Legende). */
export const CAMP_DAY_CATS: { cat: CampDayCat; short: string; label: string }[] = [
  { cat: 'liga', short: 'Liga', label: 'Ligaspiel' },
  { cat: 'pokal', short: 'Pokal', label: 'Pokal' },
  { cat: 'euro', short: 'EC', label: 'Europapokal' },
  { cat: 'land', short: 'LS', label: 'Länderspiele' },
  { cat: 'halle', short: 'Halle', label: 'Hallenturnier' },
  { cat: 'test', short: 'Test', label: 'Testspiel' },
];

export interface CampDayEvent { cat: CampDayCat; short: string; line: string }
export interface CampDay {
  events: CampDayEvent[];
  /** Lager kann diesen Tag nicht einschließen (Pflichtspiel, zugesagte Halle). */
  blocked: boolean;
  /** Termin, der ins Lager fallen darf, aber Folgen hat (Länderspiel, Testspiel, offene Halle). */
  hint?: string;
}

function catOf(kind: string | undefined, isMatch: boolean): CampDayCat | null {
  switch (kind) {
    case 'Liga': return isMatch ? 'liga' : null;
    case 'Pokal': return 'pokal';
    case 'Europapokal': return 'euro';
    case 'Länderspiel': return 'land';
    case 'Halle': return 'halle';
    case 'Testspiel': return 'test';
    case 'Auslosung': case 'Transfers': case 'Bewertung': case 'Ehrung': case 'Saison': return 'info';
    default: return null; // Jugend, Verträge, Scouting … sind im Lager-Kalender nur Rauschen.
  }
}

/** Alle Tage mit Terminen (eigener Verein) für den Lager-Kalender. */
export function campDayMap(g: Game): Map<string, CampDay> {
  const busy = competitiveDays(g);
  const indoor = ownIndoorDays(g, true);
  const out = new Map<string, CampDay>();
  const get = (d: string) => {
    let x = out.get(d);
    if (!x) { x = { events: [], blocked: false }; out.set(d, x); }
    return x;
  };
  for (const [date, list] of buildDayEventsMap(g)) {
    for (const e of list) {
      const cat = catOf(e.kind, e.isMatch);
      if (!cat) continue;
      const day = get(date);
      if (day.events.some((x) => x.cat === cat)) continue;
      const short = CAMP_DAY_CATS.find((c) => c.cat === cat)?.short ?? '';
      const line = e.isMatch && e.comp ? `${e.comp}: ${e.line}` : e.line;
      day.events.push({ cat, short, line });
    }
  }
  for (const d of busy) {
    const day = get(d);
    day.blocked = true;
    if (!day.events.some((x) => x.cat === 'liga' || x.cat === 'pokal' || x.cat === 'euro')) day.events.unshift({ cat: 'pokal', short: 'Spiel', line: 'Pflichtspiel' });
  }
  for (const [d, t] of indoor) {
    const day = get(d);
    if (t.own && t.own !== 'decline') day.blocked = true;
    else day.hint = `Offene Hallen-Einladung (${t.name}) wird bei der Buchung abgesagt`;
  }
  for (const day of out.values()) {
    if (day.blocked || day.hint) continue;
    if (day.events.some((x) => x.cat === 'land')) day.hint = 'Länderspiele: Nationalspieler fehlen im Lager';
    else if (day.events.some((x) => x.cat === 'test')) day.hint = 'Geplantes Testspiel fällt in das Lager';
  }
  // Infos (Auslosung, Transferfenster …) nur als Punkt, nicht als Etikett – Spiele gehen vor.
  for (const day of out.values()) {
    const order = (c: CampDayCat) => (c === 'info' ? 9 : CAMP_DAY_CATS.findIndex((x) => x.cat === c));
    day.events.sort((a, b) => order(a.cat) - order(b.cat));
  }
  return out;
}

export interface RangeReport {
  /** Gesperrte Tage im Zeitraum (wie checkCampDates). */
  conflicts: { date: string; line: string }[];
  /** Hinweise im Zeitraum (zusammengefasst je Text). */
  hints: { from: string; to: string; text: string }[];
  /** Erstes Pflichtspiel nach der Rückkehr (Erholungstage). */
  next?: { date: string; line: string; rest: number };
}

/** Was liegt im gewählten Lagerzeitraum, was kommt danach? */
export function rangeReport(map: Map<string, CampDay>, start: string, end: string): RangeReport {
  const rep: RangeReport = { conflicts: [], hints: [] };
  if (!start || !end) return rep;
  for (const d of daysBetween(start, end)) {
    const day = map.get(d);
    if (!day) continue;
    if (day.blocked) rep.conflicts.push({ date: d, line: day.events.find((e) => e.cat !== 'info')?.line ?? 'Pflichttermin' });
    else if (day.hint) {
      const last = rep.hints[rep.hints.length - 1];
      if (last && last.text === day.hint) last.to = d; else rep.hints.push({ from: d, to: d, text: day.hint });
    }
  }
  const after = [...map.entries()].filter(([d, x]) => d > end && x.blocked).sort((a, b) => (a[0] < b[0] ? -1 : 1))[0];
  if (after) {
    const rest = Math.round((Date.parse(after[0] + 'T00:00:00Z') - Date.parse(end + 'T00:00:00Z')) / 86_400_000) - 1;
    rep.next = { date: after[0], line: after[1].events.find((e) => e.cat !== 'info')?.line ?? 'Pflichtspiel', rest };
  }
  return rep;
}

export const spanText = (from: string, to: string) => (from === to ? fmtDay(from) : `${fmtDay(from)} – ${fmtDay(to)}`);
