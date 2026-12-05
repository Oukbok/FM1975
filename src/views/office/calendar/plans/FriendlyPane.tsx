// Kalender › Planen › Freundschaftsspiel (Wunsch Pascal 12/2026): links die Vereine, die gerade einen Gegner suchen,
// mit ihrem Deal; rechts Termin, Spielform (auch ungewöhnlich: 2 × 60 Min. mit zwei Teams …) und Deal.
import { useMemo, useState } from 'react';
import ClubCrest from '../../../../components/ClubCrest';
import { addDaysUTC } from '../../../../data/activities';
import {
  DEAL_LABEL, DEAL_TEXT, FORMAT_LABEL, FORMAT_TEXT, type FriendlyDeal, type FriendlyFormat, friendlyMoney, friendlyOffers,
} from '../../../../game/calendarPlans';
import { fmtCompactDM } from '../../../../ui/format';
import { PlanDatePicker } from '../PlanDatePicker';
import { dayDiff, shortDay } from '../planInfo';
import { Bar, Foot, Frame, H4, Kv, Note, type PaneProps, Radios } from './planParts';

type Filter = 'alle' | 't1' | 't2' | 'tief';
const FORMATS: FriendlyFormat[] = ['f90', 'f2x60', 'f3x30', 'f90pen'];

export function FriendlyPane({ g, dayInfo, matchDays, onClose, submit }: PaneProps) {
  const today = g.calendar.currentDate;
  const me = g.clubs[g.managedClubId];
  const offers = useMemo(() => friendlyOffers(g), [g, today]);
  const [filter, setFilter] = useState<Filter>('alle');
  const [sel, setSel] = useState(offers[0]?.club.id ?? '');
  const [deal, setDeal] = useState<FriendlyDeal>(offers[0]?.deals[0] ?? 'return');
  const [format, setFormat] = useState<FriendlyFormat>(today.slice(5, 7) >= '06' && today.slice(5, 7) <= '08' || today.slice(5, 7) === '01' ? 'f2x60' : 'f90');
  const [start, setStart] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const tierOf = (lg: string) => (lg.startsWith('1.') ? 't1' : lg.startsWith('2.') ? 't2' : 'tief');
  const shown = offers.filter((o) => filter === 'alle' || tierOf(o.league) === filter);
  const o = offers.find((x) => x.club.id === sel);
  const pickOpp = (id: string) => { const x = offers.find((y) => y.club.id === id); setSel(id); if (x && !x.deals.includes(deal)) setDeal(x.deals[0]); };
  const m = o ? friendlyMoney(g, o, deal) : { money: 0, home: true };
  const clash = start ? dayInfo(start).blocked ?? (dayInfo(start).match ? 'Spiel' : undefined) : undefined;
  const next = start ? matchDays.find((x) => x.date > start) : undefined;
  const prev = start ? [...matchDays].reverse().find((x) => x.date < start) : undefined;
  const error = !o ? 'Gegner wählen.' : !start ? 'Termin im Kalender wählen.' : clash ? `Am ${shortDay(start)} ist schon etwas: ${clash}.` : m.money < 0 && -m.money > me.finances.balance ? 'Kontostand zu niedrig.' : null;
  const line = o ? `${m.home ? `${me.name} – ${o.club.name}` : `${o.club.name} – ${me.name}`}${start ? ` · ${shortDay(start)}` : ''} · ${FORMAT_LABEL[format]}` : 'Freundschaftsspiel';
  const plan = () => {
    if (!o || !start) return;
    const e = submit('friendly', start, 1, 0, { oppId: o.club.id, deal, format, home: m.home, money: m.money }, `Testspiel gegen ${o.club.name}`);
    if (e) setErr(e); else onClose();
  };
  return (
    <Frame
      left={<>
        <H4 t="Gegner" sub="bereit für ein Spiel" />
        <Radios value={filter} onChange={setFilter} options={[{ v: 'alle', label: 'Alle' }, { v: 't1', label: '1. Liga' }, { v: 't2', label: '2. Liga' }, { v: 'tief', label: 'Darunter' }]} />
        <div className="pl8-list pl8-scroll sb-keep">
          {shown.map((x) => (
            <button key={x.club.id} type="button" className={`pl8-opp ${x.club.id === sel ? 'on' : ''}`} onClick={() => pickOpp(x.club.id)}>
              <ClubCrest club={x.club} size={38} />
              <span className="pl8-ot"><b>{x.club.name}{x.top && <em>Topspiel</em>}</b><i>{x.league}</i></span>
              <span className="pl8-od"><b>{x.deals.map((d) => DEAL_LABEL[d]).join(' · ')}</b><i>{x.deals.includes('pay') || x.deals.includes('gage') ? `Gage ${fmtCompactDM(x.fee)}` : 'ohne Gage'}</i></span>
              <span className="pl8-os"><Bar v={x.strength} /><i>Ansehen</i></span>
            </button>
          ))}
          {!shown.length && <span className="calx-none">Gerade sucht hier niemand einen Gegner.</span>}
        </div>
      </>}
      right={<>
        {o && <div className="pl8-sel"><ClubCrest club={o.club} size={52} /><div><b>{o.club.name}</b><span>{m.home ? `Bei uns in ${me.city ?? me.name}` : `Auswärts in ${o.club.city ?? o.club.name}`} · {o.league}</span></div></div>}
        <section className="cpl-sec">
          <H4 t="Termin" sub={`frei wählbar bis ${shortDay(addDaysUTC(today, 120))}`} />
          <PlanDatePicker today={today} min={addDaysUTC(today, 3)} max={addDaysUTC(today, 120)} start={start} days={1} dayInfo={dayInfo} valid={!clash} onPick={(d) => { setErr(null); setStart(d); }} />
        </section>
        <section className="cpl-sec">
          <H4 t="Spielform" sub="in der Vorbereitung auch ungewöhnlich" />
          <Radios value={format} onChange={setFormat} cols={2} options={FORMATS.map((f) => ({ v: f, label: FORMAT_LABEL[f] }))} />
          <Note>{FORMAT_TEXT[format]}</Note>
        </section>
        {o && (
          <section className="cpl-sec">
            <H4 t="Deal" />
            <Radios value={deal} onChange={setDeal} options={o.deals.map((d) => ({ v: d, label: DEAL_LABEL[d] }))} />
            <Note>{DEAL_TEXT[deal]}</Note>
          </section>
        )}
        <Kv rows={[
          ['Erwartet', m.money >= 0 ? `+${fmtCompactDM(m.money)}` : fmtCompactDM(m.money)],
          ['Letztes Spiel davor', prev && start ? `${shortDay(prev.date)} · ${dayDiff(prev.date, start)} Tage vorher` : '–'],
          ['Nächstes Spiel', next && start ? `${shortDay(next.date)} · ${dayDiff(start, next.date)} Tage danach` : '–'],
        ]} />
      </>}
      foot={<Foot main={line} sub={err ?? error ?? `Erlös ${m.money >= 0 ? '+' : ''}${fmtCompactDM(m.money)} · ${DEAL_LABEL[deal]}`} neg={!!(err ?? error)}>
        <button className="b3" onClick={onClose}>Abbrechen</button>
        <button className="b3 b3-primary" disabled={!!error} onClick={plan}>Anfrage senden</button>
      </Foot>}
    />
  );
}
