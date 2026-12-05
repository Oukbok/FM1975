// Kalender › Planungs-Popup › Trainingslager: Zustand des geführten Planers (plans/CampWizard.tsx) – Fenster,
// Starttag, Dauer, Ziel, Schwerpunkt, Testspiele und Angebot (game/trainingCampGame.ts `quoteCamp`).
import { useState } from 'react';
import {
  CAMP_LEAD_DAYS, type CampFocus, campYear, destinationsFor,
} from '../../../engine/trainingCamp';
import type { Game } from '../../../game/state';
import { campObligation, checkCampDates, quoteCamp } from '../../../game/trainingCampGame';
import type { CampSeason } from '../../../game/winterShared';
import { addDaysUTC } from '../../../data/activities';
import type { CampWindowInfo } from './planInfo';

export interface CampPlan { season: CampSeason; destId: string; start: string; days: number; tests: number; focus: CampFocus; cost: number; name: string }

export function Stepper({ value, min, max, unit, onChange }: { value: number; min: number; max: number; unit: [string, string]; onChange: (v: number) => void }) {
  return (
    <span className="cpl-step">
      <button className="b3 b3-icon b3-s" disabled={value <= min} onClick={() => onChange(value - 1)} aria-label="weniger">−</button>
      <b>{value} {value === 1 ? unit[0] : unit[1]}</b>
      <button className="b3 b3-icon b3-s" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="mehr">+</button>
    </span>
  );
}

export function useCampPlan(g: Game, windows: CampWindowInfo[]) {
  const open = windows.filter((w) => !w.booked);
  const [season, setSeason] = useState<CampSeason>(open[0]?.season ?? 'winter');
  const [destId, setDestId] = useState<string | null>(null);
  const [start, setStart] = useState<string | null>(null);
  const [days, setDays] = useState(season === 'winter' ? 7 : 9);
  const [tests, setTests] = useState(2);
  const [focus, setFocus] = useState<CampFocus>('ausgewogen');
  const club = g.clubs[g.managedClubId];
  const today = g.calendar.currentDate;
  const w = open.find((x) => x.season === season) ?? open[0];
  const min = w ? (w.from > addDaysUTC(today, CAMP_LEAD_DAYS) ? w.from : addDaysUTC(today, CAMP_LEAD_DAYS)) : today;
  const max = w?.to ?? today;
  const probe = start ?? min;
  const year = campYear(g.season, season);
  const dests = w ? destinationsFor(season, year, club.reputation, campObligation(g, club, season)) : [];
  const rows = dests.map((x) => ({ ...x, q: quoteCamp(g, x.d.id, season, probe, days, { focus }) }))
    .sort((a, b) => Number(b.status.ok) - Number(a.status.ok) || a.q.cost - b.q.cost);
  const sel = rows.find((r) => r.d.id === destId);
  const dateCheck = start ? checkCampDates(g, season, start, days) : null;
  const quote = sel && start ? quoteCamp(g, sel.d.id, season, start, days, { focus }) : null;
  const error = !start ? 'Starttag im Kalender wählen.' : dateCheck?.error ?? (!sel ? 'Ziel aus der Liste wählen.' : quote?.error)
    ?? (quote && quote.cost > club.finances.balance ? 'Kontostand zu niedrig.' : undefined);
  const plan: CampPlan | null = !error && sel && start && quote ? { season, destId: sel.d.id, start, days, tests, focus, cost: quote.cost, name: sel.d.name } : null;
  const switchSeason = (s: CampSeason) => { setSeason(s); setStart(null); setDestId(null); setDays(s === 'winter' ? 7 : 9); };
  return { open, season, switchSeason, w, min, max, rows, sel, destId, setDestId, start, setStart, days, setDays, tests, setTests, focus, setFocus, quote, dateCheck, error, plan, balance: club.finances.balance };
}
export type CampPlanState = ReturnType<typeof useCampPlan>;
