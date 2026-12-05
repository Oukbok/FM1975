import { ACTIVITY_DEFS, activityCostBase, activityId, addDaysUTC, daysInRange } from '../../data/activities';
import { economyScale, yearOf } from '../../engine/economy';
import { book } from '../../engine/finances';
import { makeMessage, pushMessage } from '../../engine/messages';
import { Game } from '../../game/state';
import { buildDayEventsMap } from '../../shell/CalendarStrip';
import { Screen } from '../../shell/navigation';
import { DashPage } from '../../ui/DashPage';
import { InfoTip } from '../../ui/InfoTip';
import { fmtDM, fmtDay } from '../../ui/format';
import { useState } from 'react';
import Icon from '../../components/Icon';
import { ownCampDays, ownIndoorDays } from '../../game/winterShared';
import { CAL_GROUPS, calGroupOf, MONTH_LABELS, WD_LABELS, type CalGroup } from './calendar/calendarShared';
import { MonthGrid } from './calendar/MonthGrid';
import { MonthList } from './calendar/MonthList';
import { type PlanKind, PlanBoxes } from './calendar/PlanBoxes';
import { PlanModal } from './calendar/PlanModal';
import type { CampPlan } from './calendar/CampPlanPane';
import { activityPhoto, campBoxPhoto, campWindows } from './calendar/planInfo';
import { bookCamp } from '../../game/trainingCampGame';
import { allTournaments, setOwnIndoorDecision } from '../../game/indoorGame';
import { type IndoorDecision, indoorState } from '../../game/winterShared';
import { hallPhoto } from '../../data/indoorImages';
import { INDOOR_LAST_WINTER, winterYearOf } from '../../data/indoorHistory';
import { homeCountryOf } from '../../game/state';
import { clubTier } from '../../engine/economy';
import { leagueName } from '../../data/leagueNames';

// =============================================================================
// KALENDER — Ringblock frei auf der Tischplatte (Wunsch Pascal 12/2026, Mockup „M“): Monat als Raster
// (eigene Spiele als dunkelblaue Kacheln) oder Liste (alle Termine: Spiele, Auslosungen,
// Trainingslager, Halle, Transferfenster/-bilanz, Bewertungen, Ehrungen, Budget,
// Jugendwettbewerbe, Verträge; Quelle shell/CalendarStrip.tsx `buildDayEventsMap`,
// Klick → Seite des Termins); rechts vier Boxen zum Planen (calendar/PlanBoxes.tsx), Details im Popup
// (calendar/PlanModal.tsx): Trainingslager, Teambuilding, Freundschaftsspiel, Hallenturnier.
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
  for (const act of g.activities ?? []) {
    for (const d of daysInRange(act.startDate, act.endDate)) {
      if (!blocked.has(d)) blocked.set(d, ACTIVITY_DEFS[act.type].name);
    }
  }
  // Winter: Hallenturniere (zugesagt/offen) und gebuchte Trainingslager (game/winterShared.ts).
  const indoorDays = ownIndoorDays(g);
  const campDays = ownCampDays(g);
  for (const d of indoorDays.keys()) if (!blocked.has(d)) blocked.set(d, 'Hallenturnier');
  for (const d of campDays.keys()) if (!blocked.has(d)) blocked.set(d, 'Trainingslager');

  const scale = economyScale(yearOf(today));
  // Sprungziel eines Tages: das wichtigste Ereignis mit Ziel.
  const screenForDate = (iso: string): Screen | null => (dayEvents.get(iso) ?? []).find((e) => e.screen)?.screen ?? null;
  const clickDay = (iso: string) => { const target = screenForDate(iso); if (target) onGoto(target); };

  const flash = (t: string, ms = 4000) => { setMsg(t); setTimeout(() => setMsg((cur) => (cur === t ? null : cur)), ms); };
  /** Plant eine Aktivität (Kosten sofort gebucht); Fehlertext oder null. */
  const planActivity = (type: 'teambuilding' | 'friendly', start: string, nDays: number): string | null => {
    const def = ACTIVITY_DEFS[type];
    const cost = Math.round(activityCostBase(type, nDays) * scale);
    const selStart = start;
    const days = nDays;
    const plannedCost = cost;
    const planType = type;
    const end = addDaysUTC(selStart, days - 1);
    const range = daysInRange(selStart, end);
    if (selStart < today || !range.every((d) => !blocked.has(d))) {
      return 'Der gewählte Zeitraum kollidiert mit einem Spiel oder einer anderen Planung.';
    }
    if (club.finances.balance < plannedCost) {
      return 'Kontostand zu niedrig für diese Aktivität.';
    }
    const label = `${def.name} ${selStart.slice(8, 10)}.${selStart.slice(5, 7)}.`;
    if (plannedCost > 0) {
      book(club.finances, today, -plannedCost, 'other', `${def.name} (geplant)`, true);
    }
    (g.activities ?? (g.activities = [])).push({
      id: activityId(), type: planType, startDate: selStart, endDate: end,
      label, cost: plannedCost, applied: false,
    });
    pushMessage(g.messages, makeMessage({
      date: today, category: 'board', from: 'Trainerstab',
      subject: `${def.name} eingeplant`,
      shortText: `${def.name} vom ${fmtDay(selStart)} bis ${fmtDay(end)} geplant.`,
      bodyText: `Die Aktivität „${def.name}" ist eingeplant.\n\n`
        + `Zeitraum: ${fmtDay(selStart)} – ${fmtDay(end)} (${days} Tag(e))\n`
        + (plannedCost > 0 ? `Kosten (sofort gebucht): ${fmtDM(plannedCost)}\n` : 'Kosten: keine\n')
        + `\nDie Wirkung auf den Kader (Fitness/Form/Moral) tritt am Ende des Zeitraums ein.`,
    }));
    flash(`${def.name} am ${fmtDay(selStart)} eingeplant (${plannedCost > 0 ? fmtDM(plannedCost) : 'kostenlos'}).`);
    onChange();
    return null;
  };
  const bookPlannedCamp = (c: CampPlan): string | null => {
    const err = bookCamp(g, c.destId, c.season, c.start, c.days, c.tests, { focus: c.focus });
    if (err) return err;
    flash(`Trainingslager ${c.name} gebucht (${fmtDM(c.cost)}).`);
    onChange();
    return null;
  };
  const decideIndoor = (tid: string, d: IndoorDecision) => { const t = setOwnIndoorDecision(g, tid, d); onChange(); return t; };

  const cancelActivity = (id: string) => {
    const list = g.activities ?? [];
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

  const upcoming = (g.activities ?? []).filter((a) => a.endDate >= today).sort((a, b) => a.startDate.localeCompare(b.startDate));

  const monthDays = cells.filter((c): c is string => !!c);

  const ligaLabel = leagueName(homeCountryOf(g), clubTier(club));
  // Planung (rechte Spalte + Popup): Trainingslager-Fenster, Hallen-Einladungen, Tage im Popup-Kalender.
  const camps = campWindows(g);
  const ist = indoorState(g).current;
  const indoor = ist?.season === g.season ? allTournaments(ist).filter((t) => t.own !== undefined).sort((x, y) => x.date.localeCompare(y.date)) : [];
  const wy = winterYearOf(g.season);
  const indoorNote = indoor.length ? '' : today.slice(5, 7) >= '07' && today.slice(5, 7) < '11' && (homeCountryOf(g) !== 'ger' || wy <= INDOOR_LAST_WINTER)
    ? 'Die Einladungen kommen Anfang November.' : 'In diesem Winter keine Einladungen.';
  const photos: Record<PlanKind, string | null> = {
    camp: campBoxPhoto(camps.find((c) => c.booked) ?? camps[0]), teambuilding: activityPhoto(g, 'teambuilding'),
    friendly: activityPhoto(g, 'friendly'), indoor: hallPhoto(wy),
  };
  const matchDays = [...dayEvents].flatMap(([d, list]) => { const m = list.find((e) => e.isMatch && e.clubId); return m ? [{ date: d, label: m.line.replace(/s*([HA])$/, '') }] : []; })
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
                  <button key={x.key} className={`b3 cal-filter ${groups.has(x.key) ? 'on' : ''}`} aria-pressed={groups.has(x.key)} onClick={() => toggleGroup(x.key)}>{x.label}</button>
                ))}
                <span className="calm-sep" aria-hidden="true" />
                <button className={`b3 ${mode === 'raster' ? 'on' : ''}`} onClick={() => setMode('raster')}>Raster</button>
                <button className={`b3 ${mode === 'liste' ? 'on' : ''}`} onClick={() => setMode('liste')}>Liste</button>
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

      <PlanBoxes today={today} photos={photos} camps={camps} planned={upcoming} indoor={indoor} indoorNote={indoorNote} msg={msg}
        onOpen={setOpenKind} onCancel={cancelActivity} onCampPage={() => onGoto('trainingslager')} />
      {openKind && (
        <PlanModal g={g} kind={openKind} photo={photos[openKind]} windows={camps} indoor={indoor} dayInfo={dayInfo} matchDays={matchDays}
          onClose={() => setOpenKind(null)} onPlan={planActivity} onBookCamp={bookPlannedCamp} onIndoor={decideIndoor}
          onCampPage={() => { setOpenKind(null); onGoto('trainingslager'); }} onIndoorPage={() => { setOpenKind(null); onGoto('halle'); }} />
      )}
    </DashPage>
  );
}
