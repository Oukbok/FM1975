// Kalender › Planen › Fanclubbesuche (Wunsch Pascal 12/2026): Topspieler besuchen Fanclubs. Kein Training an dem
// Tag, dafür mehr Ansehen bei den Fans; die sprechen Probleme an oder loben. Wirkt auf die Moral der Spieler.
// Am Tag fasst ein Fenster alles zusammen (PlanResultModal.tsx).
import { useMemo, useState } from 'react';
import { addDaysUTC } from '../../../../data/activities';
import { fanVisitCands, lastFanVisit, nominal } from '../../../../game/calendarPlans';
import { fmtCompactDM, fmtDay } from '../../../../ui/format';
import { PlanDatePicker } from '../PlanDatePicker';
import { dayDiff, shortDay } from '../planInfo';
import { Face, Foot, Frame, H4, Hero, Kv, Note, type PaneProps } from './planParts';

export function FanVisitPane({ g, photo, dayInfo, onClose, submit }: PaneProps) {
  const today = g.calendar.currentDate;
  const cands = useMemo(() => fanVisitCands(g), [g]);
  const [pids, setPids] = useState<string[]>(cands.slice(0, 4).map((p) => p.id));
  const [start, setStart] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const last = lastFanVisit(g);
  const cost = nominal(g, 300 * pids.length);
  const recent = last && start ? dayDiff(last.startDate, start) < 60 : false;
  const clash = start ? dayInfo(start).blocked ?? (dayInfo(start).match ? 'Spiel' : undefined) : undefined;
  const error = !pids.length ? 'Mindestens einen Spieler wählen.' : !start ? 'Termin im Kalender wählen.' : clash ? `Am ${shortDay(start)} ist schon etwas: ${clash}.` : null;
  const toggle = (id: string) => setPids((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= 5 ? cur : [...cur, id]));
  const plan = () => {
    if (!start) return;
    const e = submit('fanvisit', start, 1, cost, { pids }, `Fanclubbesuche (${pids.length} Spieler)`);
    if (e) setErr(e); else onClose();
  };
  return (
    <Frame
      left={<>
        <Hero photo={photo} small />
        <p className="cpl-lead">Ein Tag ohne Training: Die Spieler fahren zu den Fanclubs in der Region, geben Autogramme und hören zu. Die Fans danken es mit Treue, sprechen aber auch an, was sie stört.</p>
        <Kv rows={[['Letzter Besuch', last ? fmtDay(last.startDate) : 'noch nie'], ['Wirkung', 'Fan-Stimmung + · Ansehen in der Region +'], ['Training', 'fällt aus (Frische +3)']]} />
        <Note neg={recent}>{recent ? 'Der letzte Besuch ist weniger als zwei Monate her – die Wirkung wäre nur halb so groß.' : 'Am Abend fasst ein Bericht zusammen, wie es lief.'}</Note>
      </>}
      right={<>
        <H4 t="Wer fährt hin?" sub="zwei bis fünf Spieler, Stars wirken am meisten" />
        <div className="pl8-list pl8-scroll pl8-scroll-min sb-keep">
          {cands.map((p) => (
            <button key={p.id} type="button" className={`pl8-pr chk ${pids.includes(p.id) ? 'on' : ''}`} aria-pressed={pids.includes(p.id)} onClick={() => toggle(p.id)}>
              <Face p={p} size={36} /><span><b>{p.fullName}</b><i>{p.naturalPosition} · {p.age} Jahre · Stärke {p.overall}</i></span>
            </button>
          ))}
        </div>
        <section className="cpl-sec">
          <H4 t="Termin" sub="ein freier Tag" />
          <PlanDatePicker today={today} min={addDaysUTC(today, 2)} max={addDaysUTC(today, 120)} start={start} days={1} dayInfo={dayInfo} valid={!clash} onPick={(d) => { setErr(null); setStart(d); }} />
        </section>
      </>}
      foot={<Foot main={`Fanclubbesuche · ${pids.length} Spieler${start ? ` · ${shortDay(start)}` : ''}`} sub={err ?? error ?? `Kosten ${fmtCompactDM(cost)} (Bus, Geschenke)`} neg={!!(err ?? error)}>
        <button className="b3" onClick={onClose}>Abbrechen</button>
        <button className="b3 b3-primary" disabled={!!error} onClick={plan}>Einplanen</button>
      </Foot>}
    />
  );
}
