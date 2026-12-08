// Kalender › Planen › Sommertournee (Wunsch Pascal 8.12.2026): Einladungen je Epoche und Ruf, von der Provinztour
// bis zur Asien-Tour. Links die Einladungen mit Antrittsgeld, rechts Risiken und Termin im Sommerfenster.
// Einmal pro Saison; Wirkung und Ergebnis-Fenster am letzten Tag (game/clubTrips.ts `finishTour`).
import { useMemo, useState } from 'react';
import { addDaysUTC } from '../../../../data/activities';
import { yearOf } from '../../../../engine/economy';
import { LEVEL, tourInSeason, tourOffers, tourPhoto, tourWindow } from '../../../../game/clubTrips';
import { fmtCompactDM, fmtDay } from '../../../../ui/format';
import { PlanDatePicker } from '../PlanDatePicker';
import { rangeLabel, shortDay } from '../planInfo';
import { Foot, Frame, H4, Hero, Kv, Note, type PaneProps, Pick } from './planParts';

export function TourPane({ g, dayInfo, onClose, submit }: PaneProps) {
  const today = g.calendar.currentDate;
  const year = yearOf(today);
  const offers = useMemo(() => tourOffers(g), [g]);
  const [id, setId] = useState<string>(offers[offers.length - 1]?.def.id ?? '');
  const [start, setStart] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const o = offers.find((x) => x.def.id === id) ?? offers[0];
  const w = tourWindow(g);
  const min = addDaysUTC(today, 1) > w.from ? addDaysUTC(today, 1) : w.from;
  const taken = tourInSeason(g);
  const days = o?.days ?? 1;
  const end = start ? addDaysUTC(start, days - 1) : null;
  const clashDay = start ? Array.from({ length: days }, (_, i) => addDaysUTC(start, i)).find((d) => dayInfo(d).blocked || dayInfo(d).match) : undefined;
  const late = !!end && end > w.to;
  const error = !o ? 'In dieser Saison lädt niemand ein.' : taken ? `In dieser Saison ist schon eine Tournee geplant (${fmtDay(taken.startDate)}).`
    : !start ? 'Starttag im Kalender wählen.' : clashDay ? `Am ${shortDay(clashDay)} ist schon etwas: ${dayInfo(clashDay).match ?? dayInfo(clashDay).blocked}.`
      : late ? `Die Reise muss bis ${fmtDay(w.to)} zurück sein (eine Woche vor dem ersten Spiel).` : null;
  const plan = () => {
    if (!start || !o) return;
    const e = submit('tour', start, days, 0, { tourId: o.def.id, money: o.fee }, `Sommertournee: ${o.name}`);
    if (e) setErr(e); else onClose();
  };
  return (
    <Frame
      left={<>
        <H4 t="Einladungen" sub={`Saison ${g.season}`} />
        <div className="pl8-list">
          {offers.map((x) => (
            <Pick key={x.def.id} on={o?.def.id === x.def.id} title={x.name} text={`${x.where} · ${x.days} Tage, ${x.games} Spiele`} value={fmtCompactDM(x.fee)} onClick={() => { setErr(null); setId(x.def.id); }} />
          ))}
          {!offers.length && <span className="calx-none">Kein Veranstalter hat eingeladen.</span>}
        </div>
        {o && <Hero photo={tourPhoto(o.def, year)} small />}
      </>}
      right={<>
        <H4 t="Chancen und Risiken" sub={o?.name} />
        {o && <Kv rows={[
          ['Antrittsgeld', fmtCompactDM(o.fee)],
          ['Verletzungsgefahr', LEVEL[o.injRisk]],
          ['Reisemüdigkeit', LEVEL[o.tired]],
          ['Ansehen im Ausland', o.intl ? `+${o.intl}` : 'kaum'],
          ['Fans daheim', o.fansHome > 0 ? 'freuen sich' : o.fansHome < -2 ? 'murren über Kommerz' : o.fansHome < 0 ? 'etwas skeptisch' : 'egal'],
          ['Zusammenhalt', 'steigt'],
        ]} />}
        <Note neg={!!o && (o.injRisk === 2 || o.tired === 2)}>
          {o?.def.opp === 'amateur' ? 'Holperplätze und übermotivierte Gegner: Die Verletzungsgefahr ist höher als bei normalen Testspielen.'
            : o && o.tired === 2 ? 'Lange Flüge, Zeitverschiebung und Hitze: Die Spieler kommen müde zurück. Mit Abstand zum ersten Spiel planen.'
              : 'Zwischenfälle sind möglich: Ein Veranstalter zahlt nicht alles, ein Spiel fällt aus, ein Spieler fällt negativ auf – oder es wird ein voller Erfolg.'}
        </Note>
        <section className="cpl-sec">
          <H4 t="Termin" sub={`Vorbereitung ${rangeLabel(w.from, w.to)}`} />
          <PlanDatePicker today={today} min={min} max={w.to < min ? min : w.to} start={start} days={days} dayInfo={dayInfo} valid={!clashDay && !late} onPick={(d) => { setErr(null); setStart(d); }} />
        </section>
      </>}
      foot={<Foot main={`${o?.name ?? 'Sommertournee'}${start && end ? ` · ${rangeLabel(start, end)}` : ''}`} sub={err ?? error ?? 'Das Antrittsgeld kommt am letzten Tag. Einmal pro Saison.'} neg={!!(err ?? error)}>
        <button className="b3" onClick={onClose}>Abbrechen</button>
        <button className="b3 b3-primary" disabled={!!error} onClick={plan}>Zusagen</button>
      </Foot>}
    />
  );
}
