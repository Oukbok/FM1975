// Kalender › Planen › Benefizspiel (Wunsch Pascal 12/2026): für einen guten Zweck oder für einen finanziell
// bedrohten Verein. Rechts Gegner (verzichtet auf die Gage), Termin und erwarteter Erlös. Höchstens einmal pro Saison.
import { useMemo, useState } from 'react';
import { addDaysUTC } from '../../../../data/activities';
import { benefitCauses, benefitMoney, benefitPartners, needyClubs } from '../../../../game/calendarPlans';
import { fmtCompactDM } from '../../../../ui/format';
import { PlanDatePicker } from '../PlanDatePicker';
import { shortDay } from '../planInfo';
import { Foot, Frame, H4, Hero, Kv, type PaneProps, Pick, Radios } from './planParts';

export function BenefitPane({ g, photo, dayInfo, onClose, submit }: PaneProps) {
  const today = g.calendar.currentDate;
  const me = g.clubs[g.managedClubId];
  const causes = useMemo(() => benefitCauses(g), [g]);
  const needy = useMemo(() => needyClubs(g), [g, today]);
  const partners = useMemo(() => benefitPartners(g), [g]);
  const [target, setTarget] = useState<string>(`c:${causes[0]?.id}`);
  const [oppId, setOppId] = useState(partners[0]?.id ?? '');
  const [start, setStart] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const opp = g.clubs[oppId];
  const cause = causes.find((c) => `c:${c.id}` === target);
  const club = needy.find((n) => `k:${n.club.id}` === target);
  const name = cause?.name ?? club?.club.name ?? '';
  const { gate, cost } = opp ? benefitMoney(g, opp) : { gate: 0, cost: 0 };
  const clash = start ? dayInfo(start).blocked ?? (dayInfo(start).match ? 'Spiel' : undefined) : undefined;
  const error = !opp ? 'Gegner wählen.' : !name ? 'Empfänger wählen.' : !start ? 'Termin im Kalender wählen.' : clash ? `Am ${shortDay(start)} ist schon etwas: ${clash}.` : null;
  const plan = () => {
    if (!start || !opp) return;
    const e = submit('benefit', start, 1, 0, { oppId, cause: cause?.name, forClubId: club?.club.id, money: -cost }, `Benefizspiel für ${name}`);
    if (e) setErr(e); else onClose();
  };
  return (
    <Frame
      left={<>
        <H4 t="Für einen guten Zweck" />
        <div className="pl8-list">
          {causes.map((c) => <Pick key={c.id} on={target === `c:${c.id}`} icon={c.icon} title={c.name} text={c.text} value={c.fx} onClick={() => setTarget(`c:${c.id}`)} />)}
        </div>
        <H4 t="Oder für einen Verein in Not" sub="der Erlös hilft bei der Lizenz" />
        <div className="pl8-list">
          {needy.map((n) => <Pick key={n.club.id} on={target === `k:${n.club.id}`} crest={n.club} title={n.club.name} text={`${n.league} · ${fmtCompactDM(n.debt)} im Minus`} value={n.note} onClick={() => setTarget(`k:${n.club.id}`)} />)}
          {!needy.length && <span className="calx-none">Gerade steht kein Verein im Land finanziell am Abgrund.</span>}
        </div>
      </>}
      right={<>
        <Hero photo={photo} small />
        <section className="cpl-sec">
          <H4 t="Gegner" sub="verzichtet auf die Gage" />
          <Radios value={oppId} onChange={setOppId} options={partners.map((c) => ({ v: c.id, label: c.name }))} />
        </section>
        <section className="cpl-sec">
          <H4 t="Termin" sub="ein freier Tag, am besten am Wochenende" />
          <PlanDatePicker today={today} min={addDaysUTC(today, 7)} max={addDaysUTC(today, 150)} start={start} days={1} dayInfo={dayInfo} valid={!clash} onPick={(d) => { setErr(null); setStart(d); }} />
        </section>
        <Kv rows={[
          ['Erlös für den Empfänger', `ca. ${fmtCompactDM(gate)}`],
          ['Eigene Kosten', `ca. ${fmtCompactDM(cost)} (Stadion, Ordner)`],
          ['Wirkung', club ? 'Fans + · Ansehen + · der Verein ist dankbar' : 'Fans ++ · Ansehen + · Vorstand zufrieden'],
        ]} />
      </>}
      foot={<Foot main={`Benefizspiel für ${name || '…'}${opp ? ` · ${me.name} – ${opp.name}` : ''}${start ? ` · ${shortDay(start)}` : ''}`} sub={err ?? error ?? 'Der Erlös geht vollständig an den Empfänger.'} neg={!!(err ?? error)}>
        <button className="b3" onClick={onClose}>Abbrechen</button>
        <button className="b3 b3-primary" disabled={!!error} onClick={plan}>Einplanen</button>
      </Foot>}
    />
  );
}
