// Kalender › Planen › Teambuilding (Wunsch Pascal 12/2026): Ziel und Aktivität wählen; rechts, wie viel die
// Mannschaft verträgt (im Schnitt zwei Events je Halbjahr, ab dem dritten sinkt die Wirkung) und der Termin.
// Das Ergebnis zeigt am Tag ein Fenster (PlanResultModal.tsx).
import { useState } from 'react';
import { addDaysUTC } from '../../../../data/activities';
import { yearOf } from '../../../../engine/economy';
import {
  TB_GOALS, type TBGoal, type TBIdea, goalReason, halfOf, monShort, nextHalfStart, nominal, tbFactor, tbIdeas, tbInHalf,
} from '../../../../game/calendarPlans';
import { fmtCompactDM, fmtDay } from '../../../../ui/format';
import { PlanDatePicker } from '../PlanDatePicker';
import { rangeLabel, shortDay } from '../planInfo';
import { Foot, Frame, H4, Hero, Kv, Note, type PaneProps } from './planParts';

export function TeamPane({ g, photo, dayInfo, onClose, submit }: PaneProps) {
  const today = g.calendar.currentDate;
  const ideas = tbIdeas(yearOf(today));
  const [goal, setGoal] = useState<TBGoal>('zusammenhalt');
  const [idea, setIdea] = useState<TBIdea>('abend');
  const [start, setStart] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const def = ideas.find((x) => x.id === idea)!;
  const cost = nominal(g, def.costBase);
  const probe = start ?? addDaysUTC(today, 1);
  const before = tbInHalf(g, probe);
  const n = before.length + 1;
  const f = tbFactor(n);
  const end = start ? addDaysUTC(start, def.days - 1) : null;
  const clashDay = start ? [start, end!].find((d) => dayInfo(d).blocked || dayInfo(d).match) : undefined;
  const error = !start ? 'Termin im Kalender wählen.' : clashDay ? `Am ${shortDay(clashDay)} ist schon etwas: ${dayInfo(clashDay).match ?? dayInfo(clashDay).blocked}.` : cost > g.clubs[g.managedClubId].finances.balance ? 'Kontostand zu niedrig.' : null;
  const goalLabel = TB_GOALS.find((x) => x.id === goal)!.label;
  const plan = () => {
    if (!start) return;
    const e = submit('teambuilding', start, def.days, cost, { goal, idea }, `Teambuilding: ${def.label}`);
    if (e) setErr(e); else onClose();
  };
  const hint = n >= 3 ? `Tipp: Ab dem ${fmtDay(nextHalfStart(probe))} zählt das neue Halbjahr, dann wirkt das Event wieder voll.` : null;
  return (
    <Frame
      left={<>
        <H4 t="Ziel des Events" />
        <div className="pl8-goals">
          {TB_GOALS.map((x) => (
            <button key={x.id} type="button" className={`pl8-goal ${goal === x.id ? 'on' : ''}`} onClick={() => setGoal(x.id)} aria-pressed={goal === x.id}>
              <b>{x.label}</b><span>{goalReason(g, x.id)}</span><i>{x.fx}</i>
            </button>
          ))}
        </div>
        <H4 t="Was machen wir?" />
        <div className="pl8-list">
          {ideas.map((x) => (
            <button key={x.id} type="button" className={`pl8-idea ${idea === x.id ? 'on' : ''}`} onClick={() => setIdea(x.id)} aria-pressed={idea === x.id}>
              <b>{x.label}</b><i>{x.days === 1 ? '1 Tag' : `${x.days} Tage`} · {fmtCompactDM(nominal(g, x.costBase))}{x.risk ? ' · Verletzungsgefahr beim Skifahren' : ''}</i>
            </button>
          ))}
        </div>
        <Hero photo={photo} small />
      </>}
      right={<>
        <H4 t="Wie viel verträgt die Mannschaft?" sub={`Halbjahr ${halfOf(probe).endsWith('1') ? 'Januar–Juni' : 'Juli–Dezember'}`} />
        <div className="pl8-sat">
          {before.map((a) => <span key={a.id} className="used"><b>{monShort(a.startDate)}</b><i>{a.label.replace(/^Teambuilding: /, '')}</i></span>)}
          <span className={n >= 3 ? 'next' : 'ok'}><b>{start ? monShort(start) : '?'}</b><i>dieses Event</i></span>
        </div>
        <Note neg={n >= 3}>Im Schnitt passen der Mannschaft <b>zwei Events pro Halbjahr</b>. {n <= 2 ? `Das wäre das ${n === 1 ? 'erste' : 'zweite'} – es wirkt voll.` : `Das wäre schon das ${n}. – es wirkt nur noch etwa ${Math.round(f * 100)} %${n >= 4 ? ', und manche Routiniers sind genervt' : ''}.`}</Note>
        <Kv rows={[['Wirkung bei diesem Event', `≈ ${Math.round(f * 100)} %`], ['Kosten', fmtCompactDM(cost)], ['Neues Halbjahr ab', fmtDay(nextHalfStart(probe))]]} />
        <section className="cpl-sec">
          <H4 t="Termin" sub="am besten ein bis drei Tage vor einem wichtigen Spiel" />
          <PlanDatePicker today={today} min={addDaysUTC(today, 1)} max={addDaysUTC(today, 150)} start={start} days={def.days} dayInfo={dayInfo} valid={!clashDay} onPick={(d) => { setErr(null); setStart(d); }} />
        </section>
      </>}
      foot={<Foot main={`${goalLabel} · ${def.label}${start ? ` · ${def.days > 1 ? rangeLabel(start, end!) : shortDay(start)}` : ''}`} sub={err ?? error ?? hint} neg={!!(err ?? error ?? hint)}>
        <button className="b3" onClick={onClose}>Abbrechen</button>
        <button className="b3 b3-primary" disabled={!!error} onClick={plan}>Einplanen</button>
      </Foot>}
    />
  );
}
