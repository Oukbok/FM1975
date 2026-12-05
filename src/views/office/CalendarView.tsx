import { ACTIVITY_DEFS, ActivityType, activityCostBase, activityId, activityIncomeBase, addDaysUTC, daysInRange } from '../../data/activities';
import { economyScale, yearOf } from '../../engine/economy';
import { book } from '../../engine/finances';
import { makeMessage, pushMessage } from '../../engine/messages';
import { Game } from '../../game/state';
import { buildDayEventsMap } from '../../shell/CalendarStrip';
import { Screen } from '../../shell/navigation';
import { DashPage, KV } from '../../ui/DashPage';
import { InfoTip } from '../../ui/InfoTip';
import { fmtDM, fmtDay } from '../../ui/format';
import { useState } from 'react';
import Icon from '../../components/Icon';
import { ownCampDays, ownIndoorDays } from '../../game/winterShared';
import { CAL_GROUPS, calGroupOf, MONTH_LABELS, WD_LABELS, type CalGroup } from './calendar/calendarShared';
import { MonthGrid } from './calendar/MonthGrid';
import { MonthList } from './calendar/MonthList';
import { PlanCards } from './calendar/PlanCards';
import { type ActivitySuggestion, type CampSuggestion, activityPhoto, suggestActivities, suggestCamp } from './calendar/planSuggestions';
import { bookCamp } from '../../game/trainingCampGame';
import { homeCountryOf } from '../../game/state';
import { clubTier } from '../../engine/economy';
import { leagueName } from '../../data/leagueNames';

// =============================================================================
// KALENDER — Ringblock frei auf der Tischplatte (Wunsch Pascal 12/2026, Mockup „M“): Monat als Raster
// (eigene Spiele als dunkelblaue Kacheln) oder Liste (alle Termine: Spiele, Auslosungen,
// Trainingslager, Halle, Transferfenster/-bilanz, Bewertungen, Ehrungen, Budget,
// Jugendwettbewerbe, Verträge; Quelle shell/CalendarStrip.tsx `buildDayEventsMap`,
// Klick → Seite des Termins); rechts Vorschläge des Co-Trainers (calendar/PlanCards.tsx) und freie Planung.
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
  const [planType, setPlanType] = useState<ActivityType>('friendly');
  const [planDays, setPlanDays] = useState(5);
  const [selStart, setSelStart] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  // Planungsmodus: nur wenn aktiv, wählt ein Klick im Kalender einen Starttag für
  // eine Aktivität. Standardmäßig AUS → ein einfacher Klick springt zum Event.
  const [planMode, setPlanMode] = useState(false);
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

  const def = ACTIVITY_DEFS[planType];
  const days = planType === 'friendly' ? 1 : Math.max(def.minDays, Math.min(def.maxDays, planDays));
  const scale = economyScale(yearOf(today));
  const plannedCost = Math.round(activityCostBase(planType, days) * scale);
  const plannedIncome = Math.round(activityIncomeBase(planType) * scale);

  // Kandidaten-Tage der aktuellen Planung (für Vorschau-Markierung).
  const previewDays = new Set<string>();
  let previewValid = false;
  let previewEnd = '';
  if (selStart) {
    previewEnd = addDaysUTC(selStart, days - 1);
    const range = daysInRange(selStart, previewEnd);
    previewValid = selStart >= today && range.every((d) => !blocked.has(d));
    for (const d of range) previewDays.add(d);
  }

  const dayIsFree = (iso: string) => iso >= today && !blocked.has(iso);

  // Sprungziel eines Tages: das wichtigste Ereignis mit Ziel.
  const screenForDate = (iso: string): Screen | null => (dayEvents.get(iso) ?? []).find((e) => e.screen)?.screen ?? null;

  const clickDay = (iso: string) => {
    // Planungsmodus: Klick wählt einen freien Starttag für die Aktivität.
    if (planMode) {
      if (!dayIsFree(iso)) return;
      setSelStart(iso);
      setMsg(null);
      return;
    }
    // Normalmodus: einfacher Klick springt zum jeweiligen Event des Tages.
    const target = screenForDate(iso);
    if (target) onGoto(target);
  };

  const startPlanning = () => { setPlanMode(true); setSelStart(null); setMsg(null); };
  const cancelPlanning = () => { setPlanMode(false); setSelStart(null); setMsg(null); };

  const flash = (t: string, ms = 4000) => { setMsg(t); setTimeout(() => setMsg((cur) => (cur === t ? null : cur)), ms); };
  const confirmPlan = () => {
    if (!selStart) { setMsg('Bitte zuerst einen freien Starttag im Kalender wählen.'); return; }
    if (planActivity(planType, selStart, days)) setPlanMode(false);
  };
  /** Plant eine Aktivität (Kosten sofort gebucht); true bei Erfolg. */
  const planActivity = (type: ActivityType, start: string, nDays: number): boolean => {
    const def = ACTIVITY_DEFS[type];
    const cost = Math.round(activityCostBase(type, nDays) * scale);
    const selStart = start;
    const days = nDays;
    const plannedCost = cost;
    const planType = type;
    const end = addDaysUTC(selStart, days - 1);
    const range = daysInRange(selStart, end);
    if (selStart < today || !range.every((d) => !blocked.has(d))) {
      setMsg('Der gewählte Zeitraum kollidiert mit einem Spiel oder einer anderen Planung.');
      return false;
    }
    if (club.finances.balance < plannedCost) {
      setMsg('Kontostand zu niedrig für diese Aktivität.');
      return false;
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
    setSelStart(null);
    flash(`${def.name} am ${fmtDay(selStart)} eingeplant (${plannedCost > 0 ? fmtDM(plannedCost) : 'kostenlos'}).`);
    onChange();
    return true;
  };
  const planSuggestion = (s: ActivitySuggestion) => { planActivity(s.type, s.date, 1); };
  const bookSuggestedCamp = (c: CampSuggestion) => {
    const err = bookCamp(g, c.destId, c.season, c.start, c.days, 2);
    if (err) { flash(err, 5000); return; }
    flash(`Trainingslager ${c.name} gebucht (${fmtDM(c.cost)}).`);
    onChange();
  };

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
  const campSugg = planMode ? null : suggestCamp(g);
  // Vorgeschlagenes Lager hält seine Tage frei, damit kein Testspiel hineinfällt.
  const blockedSugg = new Map(blocked);
  if (campSugg && !campSugg.booked) for (const d of daysInRange(campSugg.start, campSugg.end)) if (!blockedSugg.has(d)) blockedSugg.set(d, 'Trainingslager');
  const actSugg = planMode ? [] : suggestActivities(g, blockedSugg, dayEvents);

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
            {planMode && <div className="calx-note">Klicke einen freien Tag als Starttag an.</div>}
            {mode === 'liste' && !planMode ? (
              <div className="calx-scroll"><MonthList g={g} days={monthDays} dayEvents={shownEvents} onGoto={onGoto} /></div>
            ) : (
              <MonthGrid g={g} cells={cells} today={today} dayEvents={shownEvents} planMode={planMode} onDay={clickDay} ligaLabel={ligaLabel}
                stateOf={(iso) => ({
                  blockedReason: blocked.get(iso), free: dayIsFree(iso), selectable: planMode && dayIsFree(iso),
                  preview: previewDays.has(iso) ? (previewValid ? 'ok' : 'bad') : undefined,
                })} />
            )}
          </div>
        </div>
      </div>

      <PlanCards today={today} photoOf={(t) => activityPhoto(g, t)} camp={campSugg} acts={actSugg} planned={upcoming} planMode={planMode} msg={msg}
        onPlan={planSuggestion} onBookCamp={bookSuggestedCamp} onCancel={cancelActivity}
        onCampPage={() => onGoto('trainingslager')} onSelf={startPlanning}>
        <div className="calx-plan">
          <div className="dbtnrow">
            {(['friendly', 'teambuilding'] as ActivityType[]).map((t) => (
              <button key={t} className={`b3 ${planType === t ? 'on' : ''}`} onClick={() => { setPlanType(t); setSelStart(null); }}>
                {ACTIVITY_DEFS[t].name}
              </button>
            ))}
          </div>
          <div className="dnote">{def.desc}</div>
          {planType !== 'friendly' && (
            <label className="cal-days">
              Dauer: <b>{days}</b> Tag(e)
              <input type="range" min={def.minDays} max={def.maxDays} step={1} value={days}
                onChange={(e) => setPlanDays(Number(e.target.value))} />
            </label>
          )}
          <KV k="Kosten" v={plannedCost > 0 ? fmtDM(plannedCost) : 'keine'} />
          {plannedIncome > 0 && <KV k="Erlös" v={`+${fmtDM(plannedIncome)}`} color="var(--pos)" />}
          <KV k="Wirkung" v={[def.fitness ? `Fitness +${def.fitness}` : '', def.form ? `Form +${def.form}` : '', def.morale ? 'Moral besser' : ''].filter(Boolean).join(' · ') || '—'} />
          <KV k="Zeitraum" v={selStart ? `${fmtDay(selStart)} – ${fmtDay(previewEnd)}${previewValid ? '' : ' (belegt)'}` : 'Starttag im Kalender wählen'} color={selStart && !previewValid ? 'var(--neg)' : undefined} />
          <div className="calx-plan-btns">
            <button className="b3" onClick={cancelPlanning}>Abbrechen</button>
            <button className="b3 b3-primary" disabled={!selStart || !previewValid} onClick={confirmPlan}>Einplanen</button>
          </div>
        </div>
      </PlanCards>
    </DashPage>
  );
}
