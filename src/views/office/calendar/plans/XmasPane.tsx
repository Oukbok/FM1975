// Kalender › Planen › Weihnachtsfeier (Wunsch Pascal 8.12.2026): Ort je Epoche (Vereinsheim bis Eventlocation,
// dazu die Feier mit den Fans mit Erlös), Gäste (Familien, Sponsoren) und Termin vom 1. bis 23. Dezember.
// Je wilder die Feier, desto mehr Stimmung – und desto größer die Gefahr eines Ausrutschers (game/clubTrips.ts).
import { useState } from 'react';
import { addDaysUTC } from '../../../../data/activities';
import { type XmasGuest, xmasDefs } from '../../../../data/clubTrips';
import { yearOf } from '../../../../engine/economy';
import { LEVEL, riskLevel, xmasCost, xmasGate, xmasInSeason, xmasPhoto, xmasRisk, xmasWindow } from '../../../../game/clubTrips';
import { fmtCompactDM, fmtDay } from '../../../../ui/format';
import { PlanDatePicker } from '../PlanDatePicker';
import { shortDay } from '../planInfo';
import { Foot, Frame, H4, Hero, Kv, Note, type PaneProps, Pick } from './planParts';

const GUESTS: { id: XmasGuest; label: string }[] = [{ id: 'family', label: 'Familien' }, { id: 'sponsors', label: 'Sponsoren und Vorstand' }];

export function XmasPane({ g, dayInfo, onClose, submit }: PaneProps) {
  const today = g.calendar.currentDate;
  const raw = xmasDefs(yearOf(today));
  // Wunsch Pascal 8.12.2026: Orte nach Kosten, günstigster oben
  const defs = [...raw].sort((a, b) => a.costBase - b.costBase);
  const [id, setId] = useState(raw[1].id);
  const [guests, setGuests] = useState<XmasGuest[]>([]);
  const [start, setStart] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const d = defs.find((x) => x.id === id) ?? defs[0];
  const cost = xmasCost(g, d, guests);
  const gate = xmasGate(g, d);
  const risk = riskLevel(xmasRisk(g, d, guests));
  const w = xmasWindow(g);
  const min = addDaysUTC(today, 1) > w.from ? addDaysUTC(today, 1) : w.from;
  const taken = xmasInSeason(g);
  const clash = start ? dayInfo(start).blocked ?? dayInfo(start).match : undefined;
  const error = taken ? `In dieser Saison ist die Feier schon geplant (${fmtDay(taken.startDate)}).` : !start ? 'Termin im Dezember wählen.'
    : clash ? `Am ${shortDay(start)} ist schon etwas: ${clash}.` : cost > g.clubs[g.managedClubId].finances.balance ? 'Kontostand zu niedrig.' : null;
  const toggle = (x: XmasGuest) => setGuests((cur) => (cur.includes(x) ? cur.filter((y) => y !== x) : [...cur, x]));
  const plan = () => {
    if (!start) return;
    const e = submit('xmas', start, 1, cost, { xmasId: d.id, guests, money: gate || undefined }, `Weihnachtsfeier: ${d.label}`);
    if (e) setErr(e); else onClose();
  };
  return (
    <Frame
      left={<>
        <H4 t="Wo feiern wir?" />
        <div className="pl8-list">
          {defs.map((x) => <Pick key={x.id} on={d.id === x.id} title={x.label} text={x.text} value={fmtCompactDM(xmasCost(g, x, guests))} onClick={() => { setErr(null); setId(x.id); }} />)}
        </div>
        <H4 t="Wer ist eingeladen?" sub="neben der Mannschaft und dem Trainerteam" />
        <div className="pl8-chips">
          {GUESTS.map((x) => {
            const on = guests.includes(x.id) || (x.id === 'family' && !!d.family);
            return <button key={x.id} type="button" className={`chk b3-s ${on ? 'on' : ''}`} aria-pressed={on} disabled={x.id === 'family' && d.family} onClick={() => toggle(x.id)}>{x.label}</button>;
          })}
        </div>
        <Hero photo={xmasPhoto(g, d.id)} small />
      </>}
      right={<>
        <H4 t="Was die Feier bringt" sub={d.label} />
        <Kv rows={[
          ['Teamstimmung', `+${d.mood}`],
          ['Zusammenhalt', `+${d.coh}`],
          ['Gefahr eines Ausrutschers', LEVEL[risk]],
          ...(d.fans ? [['Fan-Stimmung', `+${d.fans}`] as [string, string]] : []),
          ...(gate ? [['Erlös (Karten, Glühwein)', `+${fmtCompactDM(gate)}`] as [string, string]] : []),
          ['Kosten', fmtCompactDM(cost)],
        ]} />
        <Note neg={risk === 2}>{risk === 2 ? 'Eine wilde Nacht: Kommt etwas in die Zeitung, musst du reagieren. Familien als Gäste halbieren die Gefahr.' : guests.includes('sponsors') ? 'Die Sponsoren fühlen sich eingebunden – geht etwas schief, sind sie aber dabei.' : 'Am Abend fasst ein Bericht zusammen, wie die Feier ankam.'}</Note>
        <section className="cpl-sec">
          <H4 t="Termin" sub="1. bis 23. Dezember, an einem freien Tag" />
          <PlanDatePicker today={today} min={min} max={w.to < min ? min : w.to} start={start} days={1} dayInfo={dayInfo} valid={!clash} onPick={(x) => { setErr(null); setStart(x); }} />
        </section>
      </>}
      foot={<Foot main={`Weihnachtsfeier · ${d.label}${start ? ` · ${shortDay(start)}` : ''}`} sub={err ?? error ?? 'Einmal pro Saison. Kosten werden sofort gebucht.'} neg={!!(err ?? error)}>
        <button className="b3" onClick={onClose}>Abbrechen</button>
        <button className="b3 b3-primary" disabled={!!error} onClick={plan}>Einplanen</button>
      </Foot>}
    />
  );
}
