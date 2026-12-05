// Kalender › Vorschläge des Co-Trainers (Wunsch Pascal 12/2026, Mockup „M“): je ein kluger Termin
// für Trainingslager, Teambuilding und Freundschaftsspiel – aus freien Tagen, Abstand zu den
// Pflichtspielen, Form der letzten Spiele und dem Kontostand. Nur Rechnung, Anzeige in PlanCards.tsx.
import { ACTIVITY_DEFS, ActivityType, activityCostBase, activityIncomeBase, addDaysUTC } from '../../../data/activities';
import { campPhoto } from '../../../data/campImages';
import { CAMP_OPP_LABEL, CAMP_TRANSPORT_LABEL, campDestination } from '../../../data/campDestinations';
import { cityPhoto, stadiumPhoto } from '../../../data/prematchImages';
import { economyScale, yearOf } from '../../../engine/economy';
import { campYear, destinationsFor } from '../../../engine/trainingCamp';
import { recentForm } from '../../../game/clubProfile';
import type { Game } from '../../../game/state';
import { campObligation, campWindow, checkCampDates, ownBooking, quoteCamp } from '../../../game/trainingCampGame';
import { type CampBooking, type CampSeason, competitiveDays } from '../../../game/winterShared';
import type { StripEvent } from '../../../shell/CalendarStrip';
import { fmtCompactDM } from '../../../ui/format';
import { WD_LABELS } from './calendarShared';

const DAY = 86_400_000;
const diff = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / DAY);
/** „Do 21.11.“ */
export const shortDay = (iso: string) => `${WD_LABELS[(new Date(iso + 'T00:00:00Z').getUTCDay() + 6) % 7]} ${iso.slice(8, 10)}.${iso.slice(5, 7)}.`;
const plural = (n: number, one: string, many: string) => `${n === 1 ? 'ein' : n} ${n === 1 ? one : many}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Feiertage ohne Termine (Heiligabend bis 2. Weihnachtstag, Silvester, Neujahr). */
const HOLIDAY = new Set(['12-24', '12-25', '12-26', '12-31', '01-01']);
const FORM_WORD = { W: 'S', D: 'U', L: 'N' } as const;
/** Kurze Angaben unter der Begründung (Beschriftung, Wert). */
export type Fact = [string, string];

export interface ActivitySuggestion {
  type: Exclude<ActivityType, 'camp'>;
  date: string;
  /** Kurzzeile unter dem Titel, z. B. „Do 21.11. · zwei Tage vor München Rot“. */
  when: string;
  why: string;
  cost: number;
  income: number;
  effect: string;
  photo: string | null;
  facts: Fact[];
}

export interface CampSuggestion {
  season: CampSeason;
  destId: string;
  name: string;
  start: string;
  days: number;
  end: string;
  cost: number;
  why: string;
  photo: string | null;
  facts: Fact[];
  /** Schon gebucht (dann zeigt die Karte die Buchung). */
  booked?: CampBooking;
}

const effectOf = (t: ActivityType) => {
  const d = ACTIVITY_DEFS[t];
  return [d.fitness ? `Fitness +${d.fitness}` : '', d.form ? `Form +${d.form}` : '', d.morale ? 'Moral besser' : ''].filter(Boolean).join(' · ');
};

/** Foto der Karte je Aktivität: Stadtbild des Vereins (Teambuilding), kleines Stadion der Epoche (Testspiel). */
export function activityPhoto(g: Game, type: 'teambuilding' | 'friendly'): string | null {
  return type === 'teambuilding' ? cityPhoto(g.clubs[g.managedClubId].city) : stadiumPhoto('small', yearOf(g.calendar.currentDate));
}

/** Eigene Spieltage (Pflichtspiele + geplante Testspiele), sortiert. */
function matchDays(g: Game): string[] {
  const s = new Set(competitiveDays(g));
  for (const a of g.activities ?? []) if (a.type === 'friendly') s.add(a.startDate);
  return [...s].sort();
}

function opponentOn(dayEvents: Map<string, StripEvent[]>, iso: string): string | undefined {
  const ev = (dayEvents.get(iso) ?? []).find((e) => e.isMatch && e.clubId);
  return ev ? ev.line.replace(/\s*\([HA]\)$/, '') : undefined;
}

/** Vorschläge für Teambuilding und Freundschaftsspiel (je der erste passende freie Tag). */
export function suggestActivities(g: Game, blocked: Map<string, string>, dayEvents: Map<string, StripEvent[]>): ActivitySuggestion[] {
  const today = g.calendar.currentDate;
  const club = g.clubs[g.managedClubId];
  const scale = economyScale(yearOf(today));
  const matches = matchDays(g);
  const prevOf = (d: string) => [...matches].reverse().find((m) => m < d);
  const nextOf = (d: string) => matches.find((m) => m > d);
  const free: string[] = [];
  for (let i = 1; i <= 42; i++) { const d = addDaysUTC(today, i); if (!blocked.has(d) && !HOLIDAY.has(d.slice(5))) free.push(d); }
  const nextLabel = (d: string) => { const n = nextOf(d); return n ? `${shortDay(n)}${opponentOn(dayEvents, n) ? ' · ' + opponentOn(dayEvents, n) : ''}` : 'keins vor der Pause'; };
  const after = (cost: number, income: number) => fmtCompactDM(club.finances.balance - cost + income);
  const out: ActivitySuggestion[] = [];

  // Teambuilding: ein bis drei Tage vor dem nächsten Spiel, nicht am Tag nach einem Spiel.
  const tb = free.find((d) => { const n = nextOf(d); const p = prevOf(d); return !!n && diff(d, n) >= 1 && diff(d, n) <= 3 && (!p || diff(p, d) >= 2); });
  if (tb) {
    const n = nextOf(tb)!;
    const opp = opponentOn(dayEvents, n);
    const form = recentForm(g, club.id, 3);
    const winless = form.length >= 3 && !form.includes('W');
    const lost = form.length >= 2 && form.slice(-2).every((r) => r === 'L');
    out.push({
      type: 'teambuilding', date: tb,
      when: `${shortDay(tb)} · ${plural(diff(tb, n), 'Tag', 'Tage')} vor ${opp ?? 'dem nächsten Spiel'}`,
      why: winless ? 'Drei Spiele ohne Sieg: Die Moral braucht einen Schub.' : lost ? 'Zwei Niederlagen in Folge: Ein gemeinsamer Abend hebt die Stimmung.'
        : `Stärkt den Zusammenhalt vor dem Spiel${opp ? ` gegen ${opp}` : ''}.`,
      cost: Math.round(activityCostBase('teambuilding', 1) * scale), income: 0, effect: effectOf('teambuilding'),
      photo: activityPhoto(g, 'teambuilding'),
      facts: [['Letzte Spiele', form.length ? form.map((r) => FORM_WORD[r]).join(' ') : '–'], ['Nächstes Spiel', nextLabel(tb)], ['Konto danach', after(Math.round(activityCostBase('teambuilding', 1) * scale), 0)]],
    });
  }

  // Freundschaftsspiel: freier Tag mit möglichst viel Abstand zu beiden Pflichtspielen.
  const gapOk = (d: string, k: number) => { const n = nextOf(d); const p = prevOf(d); return (!n || diff(d, n) >= k) && (!p || diff(p, d) >= k); };
  const fr = free.find((d) => gapOk(d, 3)) ?? free.find((d) => gapOk(d, 2));
  if (fr) {
    const n = nextOf(fr); const p = prevOf(fr);
    const gaps = [p ? diff(p, fr) : 99, n ? diff(fr, n) : 99];
    const min = Math.min(...gaps);
    out.push({
      type: 'friendly', date: fr,
      when: `${shortDay(fr)} · ${min >= 7 ? 'spielfreie Woche' : `${cap(plural(min, 'Tag', 'Tage'))} Abstand zu den Pflichtspielen`}`,
      why: 'Spielpraxis für die Ersatzspieler und ein kleiner Erlös an der Kasse.',
      cost: 0, income: Math.round(activityIncomeBase('friendly') * scale), effect: effectOf('friendly'),
      photo: activityPhoto(g, 'friendly'),
      facts: [['Letztes Pflichtspiel', p ? shortDay(p) : '–'], ['Nächstes Pflichtspiel', n ? nextLabel(fr) : 'nach der Pause'], ['Konto danach', after(0, Math.round(activityIncomeBase('friendly') * scale))]],
    });
  }
  return out;
}

const WARM = new Set(['sueden', 'fern']);
const WHY: Record<string, string> = {
  warm: 'Im Süden trainiert der Kader voll statt auf gefrorenem Boden.',
  near: 'Günstig und nah, mit Halle für schlechtes Wetter.',
  alpen: 'Höhenluft und Ruhe für die Vorbereitung.',
  other: 'Ruhe und gute Plätze für die Vorbereitung.',
};

/** Vorschlag fürs nächste offene Trainingslager-Fenster (Winterpause, sonst Sommervorbereitung). */
export function suggestCamp(g: Game): CampSuggestion | null {
  const today = g.calendar.currentDate;
  const club = g.clubs[g.managedClubId];
  for (const s of ['winter', 'summer'] as CampSeason[]) {
    const w = campWindow(g, s);
    const booked = ownBooking(g, s);
    if (booked && !booked.done && booked.end >= today) {
      const d = campDestination(booked.destId);
      return { season: s, destId: booked.destId, name: d?.name ?? booked.destId, start: booked.start, days: diff(booked.start, booked.end) + 1, end: booked.end, cost: booked.cost, why: '', photo: campPhoto(booked.destId), facts: d ? [['Ort', `${d.place} (${d.country})`], ['Testspiele vor Ort', String(booked.tests)]] : [], booked };
    }
    if (booked || w.to < addDaysUTC(today, 12)) continue;
    // Erster gültiger Starttag mit der Standarddauer des Planers (Winter 7, Sommer 9 Tage).
    let days = s === 'winter' ? 7 : 9;
    let start = '';
    for (; days >= 5 && !start; days--) {
      for (let d = w.from > addDaysUTC(today, 7) ? w.from : addDaysUTC(today, 7); d <= w.to; d = addDaysUTC(d, 1)) {
        if (!checkCampDates(g, s, d, days).error) { start = d; break; }
      }
      if (start) break;
    }
    if (!start) continue;
    const year = campYear(g.season, s);
    const ob = campObligation(g, club, s);
    const budget = Math.max(0, club.finances.balance) * 0.03;
    const opts = destinationsFor(s, year, club.reputation, ob)
      .filter((x) => x.status.ok)
      .map((x) => ({ d: x.d, q: quoteCamp(g, x.d.id, s, start, days) }))
      .filter((x) => !x.q.error && x.q.cost <= club.finances.balance);
    if (!opts.length) continue;
    const prefer = (r: string) => (s === 'winter' ? WARM.has(r) : r === 'alpen' || r === 'mittelgebirge');
    const cheap = [...opts].sort((a, b) => a.q.cost - b.q.cost);
    const pick = cheap.find((x) => prefer(x.d.region) && x.q.cost <= budget && campPhoto(x.d.id))
      ?? cheap.find((x) => campPhoto(x.d.id)) ?? cheap[0];
    const r = pick.d.region;
    return {
      season: s, destId: pick.d.id, name: pick.d.name, start, days, end: pick.q.end, cost: pick.q.cost,
      why: WHY[WARM.has(r) && s === 'winter' ? 'warm' : r === 'alpen' ? 'alpen' : s === 'winter' ? 'near' : 'other'],
      photo: campPhoto(pick.d.id),
      facts: [['Anreise', `${CAMP_TRANSPORT_LABEL[pick.d.transport]}, ${pick.d.travelH} Std.`], ['Testspiele vor Ort', `2 gegen ${CAMP_OPP_LABEL[pick.d.opp]}`], ['Konto danach', fmtCompactDM(club.finances.balance - pick.q.cost)]],
    };
  }
  return null;
}
