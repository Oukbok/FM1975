import { ACTIVITY_DEFS, type ActivityType, daysInRange } from '../../data/activities';
import { Game } from '../../game/state';
import { buildDayEventsMap } from '../../shell/CalendarStrip';
import { Screen } from '../../shell/navigation';
import { DashPage } from '../../ui/DashPage';
import { InfoTip } from '../../ui/InfoTip';
import Seg from '../../ui/Seg';
import { useState } from 'react';
import Icon from '../../components/Icon';
import { ownCampDays, ownIndoorDays } from '../../game/winterShared';
import { type PlanMeta, planEvent, planPhoto } from '../../game/calendarPlans';
import { book } from '../../engine/finances';
import { fmtDM } from '../../ui/format';
import { campWindows } from './calendar/planInfo';
import { CAL_GROUPS, calGroupOf, MONTH_LABELS, WD_LABELS, type CalGroup } from './calendar/calendarShared';
import { MonthGrid } from './calendar/MonthGrid';
import { MonthList } from './calendar/MonthList';
import { type PlanKind, PlanBoxes } from './calendar/PlanBoxes';
import { PlanModal } from './calendar/PlanModal';
import { homeCountryOf } from '../../game/state';
import { clubTier } from '../../engine/economy';
import { leagueName } from '../../data/leagueNames';
import { clubMgmt } from '../../game/clubMgmt';

// =============================================================================
// KALENDER — Ringblock frei auf der Tischplatte (Wunsch Pascal 12/2026, Mockup „M“): Monat als Raster
// (eigene Spiele als dunkelblaue Kacheln) oder Liste (alle Termine: Spiele, Auslosungen,
// Trainingslager, Halle, Transferfenster/-bilanz, Bewertungen, Ehrungen, Budget,
// Jugendwettbewerbe, Verträge; Quelle shell/CalendarStrip.tsx `buildDayEventsMap`,
// Klick → Seite des Termins); rechts acht Kacheln zum Planen (calendar/PlanBoxes.tsx), Details im Popup
// (calendar/PlanModal.tsx, calendar/plans/*.tsx); Spiellogik game/calendarPlans.ts + calendarPlanFinish.ts.
// =============================================================================
export { MONTH_LABELS, WD_LABELS };

type CalMode = 'raster' | 'liste';
const MODE_KEY = 'fm1975.calendarMode';
const readMode = (): CalMode => { try { return localStorage.getItem(MODE_KEY) === 'liste' ? 'liste' : 'raster'; } catch { return 'raster'; } };

export function CalendarView({ g, onChange, onGoto }: { g: Game; onChange: () => void; onGoto: (s: Screen) => void }) {
  const club = g.clubs[g.managedClubId];
  const today = g.calendar.currentDate;
  const todayY = Number(today.slice(0, 4));
  const todayM = Number(today.slice(5, 7)) - 1;
  const [viewY, setViewY] = useState(todayY);
  const [viewM, setViewM] = useState(todayM);
  const [msg, setMsg] = useState<string | null>(null);
  const [openKind, setOpenKind] = useState<PlanKind | null>(null);
  const [mode, setModeRaw] = useState<CalMode>(readMode);
  const setMode = (m: CalMode) => { setModeRaw(m); try { localStorage.setItem(MODE_KEY, m); } catch { /* egal */ } };

  // Gemeinsame Quelle mit dem Kalender-Overlay (shell/CalendarOverlay.tsx): alle Termine je Tag,
  // wichtigster zuerst, mit Sprungziel `screen`.
  const dayEvents = buildDayEventsMap(g);
  // Filter (Wunsch Pascal): 1. Mannschaft / Jugend / Sonstiges, standardmäßig alles an; gilt für Raster und Liste.
  const [groups, setGroups] = useState<Set<CalGroup>>(() => new Set(CAL_GROUPS.map((x) => x.key)));
  const toggleGroup = (k: CalGroup) => setGroups((cur) => { const n = new Set(cur); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const shownEvents = new Map([...dayEvents].map(([d, list]) => [d, list.filter((e) => groups.has(calGroupOf(e)))] as const).filter(([, list]) => list.length > 0));

  // Blockierte Tage (Pflichtspiele + Pokal + bereits geplante Aktivitäten).
  const blocked = new Map<string, string>(); // iso → Grund
  for (const ev of g.calendar.events) {
    if (ev.type === 'matchday' || ev.type === 'cup_matchday') {
      blocked.set(ev.date, ev.type === 'matchday' ? 'Ligaspiel' : 'Pokalspiel');
    }
  }
  for (const act of clubMgmt(g).activities ?? []) {
    for (const d of daysInRange(act.startDate, act.endDate)) {
      if (!blocked.has(d)) blocked.set(d, ACTIVITY_DEFS[act.type].name);
    }
  }
  // Winter: Hallenturniere (zugesagt/offen) und gebuchte Trainingslager (game/winterShared.ts).
  const indoorDays = ownIndoorDays(g);
  const campDays = ownCampDays(g);
  for (const d of indoorDays.keys()) if (!blocked.has(d)) blocked.set(d, 'Hallenturnier');
  for (const d of campDays.keys()) if (!blocked.has(d)) blocked.set(d, 'Trainingslager');

  // Sprungziel eines Tages: das wichtigste Ereignis mit Ziel.
  const screenForDate = (iso: string): Screen | null => (dayEvents.get(iso) ?? []).find((e) => e.screen)?.screen ?? null;
  const clickDay = (iso: string) => { const target = screenForDate(iso); if (target) onGoto(target); };

  const flash = (t: string, ms = 4000) => { setMsg(t); setTimeout(() => setMsg((cur) => (cur === t ? null : cur)), ms); };
  /** Plant einen Termin aus einem Popup (game/calendarPlans.ts `planEvent`); Fehlertext oder null. */
  const submit = (type: ActivityType, start: string, days: number, cost: number, plan: PlanMeta, label: string): string | null => {
    const err = planEvent(g, type, start, days, cost, plan, label, (d) => blocked.get(d) ?? (matchOn.has(d) ? 'Spiel' : undefined));
    if (err) return err;
    flash(`${label} eingeplant${cost > 0 ? ` (${fmtDM(cost)})` : ''}.`);
    onChange();
    return null;
  };
  const openPlan = (k: PlanKind) => { if (k === 'camp' && !camps.some((c) => !c.booked)) { onGoto('trainingslager'); return; } setOpenKind(k); };

  const cancelActivity = (id: string) => {
    const list = clubMgmt(g).activities ?? [];
    const idx = list.findIndex((a) => a.id === id);
    if (idx < 0) return;
    const act = list[idx];
    if (act.applied || act.startDate <= today) {
      flash('Bereits laufende oder abgeschlossene Aktivitäten können nicht storniert werden.', 3500);
      return;
    }
    // Kosten erstatten (Planung rückgängig).
    if (act.cost > 0) book(club.finances, today, act.cost, 'other', `Storno ${ACTIVITY_DEFS[act.type].name}`, true);
    list.splice(idx, 1);
    flash(act.cost > 0 ? 'Aktivität storniert, Kosten erstattet.' : 'Aktivität storniert.', 3500);
    onChange();
  };

  // Monatsraster aufbauen (Mo=0).
  const firstOfMonth = new Date(Date.UTC(viewY, viewM, 1));
  const startWd = (firstOfMonth.getUTCDay() + 6) % 7; // Mo=0..So=6
  const daysInMonth = new Date(Date.UTC(viewY, viewM + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < startWd; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${viewY}-${String(viewM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }

  const prevMonth = () => { if (viewM === 0) { setViewM(11); setViewY(viewY - 1); } else setViewM(viewM - 1); };
  const nextMonth = () => { if (viewM === 11) { setViewM(0); setViewY(viewY + 1); } else setViewM(viewM + 1); };

  const monthDays = cells.filter((c): c is string => !!c);

  const ligaLabel = leagueName(homeCountryOf(g), clubTier(club));
  // Planung (rechte Spalte + Popup): Trainingslager-Fenster, Tage im Popup-Kalender.
  const camps = campWindows(g);
  const matchDays = [...dayEvents].flatMap(([d, list]) => { const m = list.find((e) => e.isMatch); return m ? [{ date: d, label: m.line.replace(/\s*\([HA]\)$/, '') }] : []; })
    .sort((x, y) => x.date.localeCompare(y.date));
  const matchOn = new Map(matchDays.map((m) => [m.date, m.label]));
  const dayInfo = (iso: string) => ({ blocked: blocked.get(iso) ?? (matchOn.has(iso) ? 'Spiel' : undefined), match: matchOn.get(iso) });

  return (
    <DashPage rows={1} className="calx">
      <div className="calx-left">
        <div className="calx-ring">
          <div className="calx-sheet">
            <div className="calx-hd">
              <h2 className="calx-month">{MONTH_LABELS[viewM]} <b>{viewY}</b></h2>
              <InfoTip k="spielplan" />
              <span className="calx-ctrl">
                {CAL_GROUPS.map((x) => (
                  <button key={x.key} className={`chk cal-filter ${groups.has(x.key) ? 'on' : ''}`} aria-pressed={groups.has(x.key)} onClick={() => toggleGroup(x.key)}>{x.label}</button>
                ))}
                <span className="calm-sep" aria-hidden="true" />
                <Seg size="s" value={mode} onChange={setMode} aria-label="Ansicht" options={[{ v: 'raster', label: 'Raster' }, { v: 'liste', label: 'Liste' }]} />
                <span className="calm-sep" aria-hidden="true" />
                <button className="b3 b3-icon" onClick={prevMonth} title="Vormonat" aria-label="Vormonat"><Icon name="navPrev" size={16} /></button>
                <button className="b3" onClick={() => { setViewY(todayY); setViewM(todayM); }} disabled={viewY === todayY && viewM === todayM}>Heute</button>
                <button className="b3 b3-icon" onClick={nextMonth} title="Folgemonat" aria-label="Folgemonat"><Icon name="navNext" size={16} /></button>
              </span>
            </div>
            {mode === 'liste' ? (
              <div className="calx-scroll"><MonthList g={g} days={monthDays} dayEvents={shownEvents} onGoto={onGoto} /></div>
            ) : (
              <MonthGrid g={g} cells={cells} today={today} dayEvents={shownEvents} planMode={false} onDay={clickDay} ligaLabel={ligaLabel}
                stateOf={(iso) => ({ blockedReason: blocked.get(iso), free: iso >= today && !blocked.has(iso), selectable: false })} />
            )}
          </div>
        </div>
      </div>

      <PlanBoxes g={g} camps={camps} msg={msg} onOpen={openPlan} onCancel={cancelActivity} />
      {openKind && (
        <PlanModal g={g} kind={openKind} photo={planPhoto(g, openKind)} windows={camps} dayInfo={dayInfo} matchDays={matchDays}
          onClose={() => setOpenKind(null)} submit={submit} onBooked={(t) => { flash(t); onChange(); }}
          onCampPage={() => { setOpenKind(null); onGoto('trainingslager'); }} />
      )}
    </DashPage>
  );
}
