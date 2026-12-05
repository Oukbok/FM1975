// Kalender › Planen › Jugendsichtungstag (Wunsch Pascal 12/2026): einmal im Jahr die Talente der Region aufs
// Gelände holen. Einzugsgebiet, Jahrgänge, Aufwand, Termin; im Januar erinnert der Jugendleiter, falls noch offen.
import { useState } from 'react';
import { addDaysUTC } from '../../../../data/activities';
import { YOUTH_AREAS, YOUTH_EFFORT, type YouthAges, nominal, plansOf, youthDayInYear, youthDayOutlook } from '../../../../game/calendarPlans';
import { fmtCompactDM, fmtDay } from '../../../../ui/format';
import { PlanDatePicker } from '../PlanDatePicker';
import { shortDay } from '../planInfo';
import { Foot, Frame, H4, Hero, Kv, Note, type PaneProps, Radios } from './planParts';

export function YouthDayPane({ g, photo, dayInfo, onClose, submit }: PaneProps) {
  const today = g.calendar.currentDate;
  const [area, setArea] = useState(1);
  const [ages, setAges] = useState<YouthAges>('alle');
  const [effort, setEffort] = useState(1);
  const [start, setStart] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const last = plansOf(g, 'youthday').filter((a) => a.applied).sort((a, b) => b.startDate.localeCompare(a.startDate))[0];
  const cost = nominal(g, YOUTH_EFFORT[effort].costBase);
  const out = youthDayOutlook(g, area, effort, ages);
  const year = (start ?? addDaysUTC(today, 7)).slice(0, 4);
  const taken = youthDayInYear(g, year);
  const clash = start ? dayInfo(start).blocked ?? (dayInfo(start).match ? 'Spiel' : undefined) : undefined;
  const error = !start ? 'Termin im Kalender wählen.' : taken ? `${year} gab es schon einen Sichtungstag (${fmtDay(taken.startDate)}).` : clash ? `Am ${shortDay(start)} ist schon etwas: ${clash}.` : cost > g.clubs[g.managedClubId].finances.balance ? 'Kontostand zu niedrig.' : null;
  const plan = () => {
    if (!start) return;
    const e = submit('youthday', start, 1, cost, { area, ages, effort }, `Jugendsichtungstag (${YOUTH_AREAS[area]})`);
    if (e) setErr(e); else onClose();
  };
  return (
    <Frame
      left={<>
        <Hero photo={photo} small />
        <p className="cpl-lead">Einmal im Jahr laden wir die Talente der Region auf unser Gelände ein. Jugendtrainer und Scouts schauen sich jeden an; die Besten bekommen einen Platz in der Akademie.</p>
        <H4 t="Letztes Mal" sub={last ? fmtDay(last.startDate) : 'noch nie'} />
        <Kv rows={last ? [['Ergebnis', last.label.replace(/^Jugendsichtungstag:?\s*/, '') || '–'], ['Einzugsgebiet', YOUTH_AREAS[last.plan?.area ?? 1]]] : [['Ergebnis', '–']]} />
        <Note>Ein Sichtungstag pro Kalenderjahr. Ist bis Januar nichts geplant, erinnert dich der Jugendleiter.</Note>
      </>}
      right={<>
        <section className="cpl-sec"><H4 t="Einzugsgebiet" /><Radios value={area} onChange={setArea} options={YOUTH_AREAS.map((l, i) => ({ v: i, label: l }))} /></section>
        <section className="cpl-sec"><H4 t="Jahrgänge" /><Radios value={ages} onChange={setAges} options={[{ v: 'u13', label: 'U13' }, { v: 'u15', label: 'U15' }, { v: 'u17', label: 'U17' }, { v: 'alle', label: 'alle' }]} /></section>
        <section className="cpl-sec"><H4 t="Aufwand" /><Radios value={effort} onChange={setEffort} options={YOUTH_EFFORT.map((x, i) => ({ v: i, label: x.label }))} /></section>
        <section className="cpl-sec">
          <H4 t="Termin" sub="Wochenende ohne Spiel" />
          <PlanDatePicker today={today} min={addDaysUTC(today, 7)} max={addDaysUTC(today, 200)} start={start} days={1} dayInfo={dayInfo} valid={!clash && !taken} onPick={(d) => { setErr(null); setStart(d); }} />
        </section>
        <Kv rows={[['Erwartete Teilnehmer', `ca. ${out.people}`], ['Chance auf ein Talent', out.chance], ['Kosten', fmtCompactDM(cost)], ['Nebenbei', 'Fans in der Region +']]} />
      </>}
      foot={<Foot main={`Jugendsichtungstag${start ? ` · ${shortDay(start)}` : ''} · ${YOUTH_AREAS[area]}`} sub={err ?? error ?? `Zählt für ${year}.`} neg={!!(err ?? error)}>
        <button className="b3" onClick={onClose}>Abbrechen</button>
        <button className="b3 b3-primary" disabled={!!error} onClick={plan}>Einplanen</button>
      </Foot>}
    />
  );
}
