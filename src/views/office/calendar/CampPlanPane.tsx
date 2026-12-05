// Kalender › Planungs-Popup › Trainingslager: Ziel aus der Liste wählen (Foto, Region, Wetter, Preis),
// rechts Fenster, Starttag, Dauer, Schwerpunkt und Testspiele. Gebucht wird über game/trainingCampGame.ts
// `bookCamp` (Unterkunft = Standard des Ziels; Unterkunft, Programm und Reisegruppe im großen Planer).
import { useState } from 'react';
import Icon from '../../../components/Icon';
import { campPhoto } from '../../../data/campImages';
import { CAMP_CLIMATE, CAMP_REGION_LABEL, CAMP_TRANSPORT_LABEL } from '../../../data/campDestinations';
import {
  CAMP_FOCUS, CAMP_FOCUS_ORDER, CAMP_LEAD_DAYS, CAMP_MAX_DAYS, CAMP_MIN_DAYS, type CampFocus, campYear, destinationsFor,
} from '../../../engine/trainingCamp';
import type { Game } from '../../../game/state';
import { campObligation, checkCampDates, quoteCamp } from '../../../game/trainingCampGame';
import type { CampSeason } from '../../../game/winterShared';
import Seg from '../../../ui/Seg';
import { fmtCompactDM, fmtDM } from '../../../ui/format';
import { addDaysUTC } from '../../../data/activities';
import { type PickDay, PlanDatePicker } from './PlanDatePicker';
import { type CampWindowInfo, rangeLabel } from './planInfo';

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

/** Linke Seite: Zielliste. */
export function CampDestList({ s }: { s: CampPlanState }) {
  const month = Number((s.start ?? s.min).slice(5, 7)) - 1;
  return (
    <div className="cpl-dests sb-keep">
      {s.rows.map(({ d, status, q }) => {
        const photo = campPhoto(d.id);
        const ok = status.ok && !q.error?.startsWith('Sponsor');
        return (
          <button key={d.id} type="button" className={`cpl-dest ${s.destId === d.id ? 'on' : ''}`} disabled={!ok} onClick={() => s.setDestId(d.id)}
            title={ok ? `${d.place} (${d.country})` : status.reason ?? q.error}>
            {photo ? <span className="cpl-dph" style={{ backgroundImage: `url('${photo}')` }} /> : <span className="cpl-dph cpl-dph-ic"><Icon name="weather" size={20} /></span>}
            <span className="cpl-dtx">
              <b>{d.name}</b>
              <i>{ok ? `${CAMP_REGION_LABEL[d.region] === CAMP_CLIMATE[d.climate].label ? '' : `${CAMP_REGION_LABEL[d.region]} · `}${CAMP_CLIMATE[d.climate].label}, ca. ${CAMP_CLIMATE[d.climate].temp[month]} °C · ${CAMP_TRANSPORT_LABEL[d.transport]} ${d.travelH} Std.` : status.reason ?? q.error}</i>
            </span>
            <span className="cpl-dcost">{ok ? `ca. ${fmtCompactDM(q.cost)}` : ''}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Rechte Seite: Fenster, Termin, Dauer, Schwerpunkt, Testspiele. */
export function CampOptions({ s, today, dayInfo }: { s: CampPlanState; today: string; dayInfo: (iso: string) => PickDay }) {
  return (
    <>
      {s.open.length > 1 && (
        <section className="cpl-sec">
          <h4>Zeitfenster</h4>
          <Seg<CampSeason> value={s.season} fill onChange={s.switchSeason}
            options={s.open.map((x) => ({ v: x.season, label: `${x.season === 'winter' ? 'Winterpause' : 'Sommervorbereitung'} · ${rangeLabel(x.from, x.to)}` }))} />
        </section>
      )}
      <section className="cpl-sec">
        <h4>Termin <span>{s.w ? `${s.season === 'winter' ? 'Winterpause' : 'Sommervorbereitung'}: ${rangeLabel(s.min, s.max)}` : ''}</span></h4>
        <PlanDatePicker key={s.season} today={today} min={s.min} max={s.max} start={s.start} days={s.days} dayInfo={dayInfo}
          valid={!!s.start && !s.dateCheck?.error} onPick={s.setStart} />
      </section>
      <section className="cpl-sec cpl-inline">
        <h4>Dauer</h4><Stepper value={s.days} min={CAMP_MIN_DAYS} max={CAMP_MAX_DAYS} unit={['Tag', 'Tage']} onChange={s.setDays} />
        <h4>Testspiele vor Ort</h4><Stepper value={s.tests} min={0} max={4} unit={['Spiel', 'Spiele']} onChange={s.setTests} />
      </section>
      <section className="cpl-sec">
        <h4>Schwerpunkt</h4>
        <div className="cpl-chips">
          {CAMP_FOCUS_ORDER.map((f) => <button key={f} type="button" className={`rad b3-s ${s.focus === f ? 'on' : ''}`} onClick={() => s.setFocus(f)}>{CAMP_FOCUS[f].label}</button>)}
        </div>
        <p className="cpl-note">{CAMP_FOCUS[s.focus].text}</p>
      </section>
    </>
  );
}

/** Zusammenfassung im Fuß. */
export function campSummary(s: CampPlanState): { line: string; err?: string } {
  if (s.error) return { line: s.sel ? s.sel.d.name : 'Trainingslager', err: s.error };
  const q = s.quote!;
  return {
    line: `${s.sel!.d.name} · ${rangeLabel(s.start!, q.end)} · ${fmtDM(q.cost)}${q.surcharge ? ' (mit Aufschlag, kurzfristig)' : ''} · Konto danach ${fmtCompactDM(s.balance - q.cost)}`,
    err: s.dateCheck?.indoorConflict?.length ? `Offene Hallen-Einladung wird abgesagt: ${s.dateCheck.indoorConflict.join(', ')}` : undefined,
  };
}
