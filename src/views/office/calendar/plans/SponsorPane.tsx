// Kalender › Planen › Sponsorentermin (Wunsch Pascal 12/2026): die bestehenden Sponsoren äußern sich zu Leistung
// und Erwartungen; der Termin steigert das Interesse neuer Firmen (game/sponsorGame.ts `sponsorDayOffers`).
// Einmal pro Saison; im Januar erinnert der Kaufmännische Leiter, falls noch offen. Aufbau „Foto-Kopf“ (Mockup 6, Wahl
// Pascal 8.12.2026): links Foto mit der Wirkung der gewählten Art in Worten (keine Zahlen außer Kosten), darunter die
// Partner als Tabelle (Zitat beim Hover); rechts Art, Gäste und Kalender ohne Scrollen.
import { useMemo, useState } from 'react';
import { addDaysUTC } from '../../../../data/activities';
import { SPONSOR_KINDS, type SponsorKind, fanVisitCands, nominal, sponsorDayInSeason, sponsorInterest, sponsorVoices } from '../../../../game/calendarPlans';
import { fmtCompactDM, fmtDay } from '../../../../ui/format';
import { PlanDatePicker } from '../PlanDatePicker';
import { shortDay } from '../planInfo';
import { Bar, Face, Foot, Frame, H4, Note, type PaneProps, Pick } from './planParts';

export function SponsorPane({ g, photo, dayInfo, onClose, submit }: PaneProps) {
  const today = g.calendar.currentDate;
  const voices = useMemo(() => sponsorVoices(g), [g]);
  const interest = useMemo(() => sponsorInterest(g), [g]);
  const players = useMemo(() => fanVisitCands(g).slice(0, 6), [g]);
  const [kind, setKind] = useState<SponsorKind>('golf');
  const [pids, setPids] = useState<string[]>(players.slice(0, 3).map((p) => p.id));
  const [start, setStart] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const k = SPONSOR_KINDS.find((x) => x.id === kind)!;
  const cost = nominal(g, k.costBase);
  const taken = sponsorDayInSeason(g);
  const seasonEnd = `${Number(g.season.slice(0, 4)) + 1}-06-30`;
  const clash = start ? dayInfo(start).blocked ?? (dayInfo(start).match ? 'Spiel' : undefined) : undefined;
  const error = taken ? `In dieser Saison gab es schon einen Sponsorentermin (${fmtDay(taken.startDate)}).` : !start ? 'Termin im Kalender wählen.' : clash ? `Am ${shortDay(start)} ist schon etwas: ${clash}.` : cost > g.clubs[g.managedClubId].finances.balance ? 'Kontostand zu niedrig.' : null;
  const toggle = (id: string) => setPids((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= 4 ? cur : [...cur, id]));
  const plan = () => {
    if (!start) return;
    const e = submit('sponsorday', start, 1, cost, { kind, pids }, `Sponsorentermin: ${k.label}`);
    if (e) setErr(e); else onClose();
  };
  return (
    <Frame
      left={<>
        <div className="pl8-sd-hero" style={photo ? { backgroundImage: `url('${photo}')` } : undefined}>
          <div>
            <b>{k.label}</b>
            <span>{effectLine(k, interest.free.length > 0, pids.length >= 3)}</span>
          </div>
        </div>
        <p className="pl8-sd-lead">
          Bekanntheit regional {fameWord(interest.regional)}, national {fameWord(interest.national)}. {interest.free.length ? `Frei: ${interest.free.join(', ')}.` : 'Alle Werbeflächen sind belegt.'}
          {interest.open > 0 && ' Es liegen schon Angebote vor.'}
        </p>
        <H4 t="Was die Sponsoren sagen" />
        <div className="pl8-sd-tab sb-keep">
          <span className="h">Partner</span><span className="h">Fläche</span><span className="h r">Stimmung</span>
          {voices.map((v) => [
            <span key={`${v.partner}n`} title={v.text}><b>{v.partner}</b></span>,
            <span key={`${v.partner}s`} className="s" title={v.text}>{v.slot}</span>,
            <span key={`${v.partner}m`} className="r" title={v.text}><Bar v={v.score} tone={v.score < 45 ? 'neg' : v.score >= 60 ? 'pos' : ''} /><i>{v.mood}</i></span>,
          ])}
          {!voices.length && <span className="calx-none">Noch keine Sponsoren unter Vertrag – umso wichtiger, dass Firmen uns kennenlernen.</span>}
        </div>
      </>}
      right={<>
        <H4 t="Art des Termins" />
        <div className="pl8-list">
          {SPONSOR_KINDS.map((x) => <Pick key={x.id} on={kind === x.id} title={x.label} text={x.text} value={fmtCompactDM(nominal(g, x.costBase))} onClick={() => setKind(x.id)} />)}
        </div>
        <H4 t="Wer kommt mit?" sub="bis zu vier Spieler" />
        <div className="pl8-guests">
          {players.map((p) => (
            <button key={p.id} type="button" className={`pl8-guest chk ${pids.includes(p.id) ? 'on' : ''}`} aria-pressed={pids.includes(p.id)} onClick={() => toggle(p.id)}>
              <Face p={p} size={38} /><b>{p.lastName}</b>
            </button>
          ))}
        </div>
        <section className="cpl-sec">
          <H4 t="Termin" sub="einmal pro Saison" />
          <PlanDatePicker today={today} min={addDaysUTC(today, 5)} max={seasonEnd > addDaysUTC(today, 5) ? seasonEnd : addDaysUTC(today, 60)} start={start} days={1} dayInfo={dayInfo} valid={!clash} onPick={(d) => { setErr(null); setStart(d); }} />
        </section>
        {k.tired && <Note>Die Spieler sind nach dem Gala-Abend etwas müde.</Note>}
      </>}
      foot={<Foot main={`${k.label}${start ? ` · ${shortDay(start)}` : ''}`} sub={err ?? error ?? 'Einmal pro Saison. Ist bis Januar nichts geplant, erinnert dich der Kaufmännische Leiter.'} neg={!!(err ?? error)}>
        <button className="b3" onClick={onClose}>Abbrechen</button>
        <button className="b3 b3-primary" disabled={!!error} onClick={plan}>Einplanen</button>
      </Foot>}
    />
  );
}

/** Wörter statt Zahlen (Wunsch Pascal 8.12.2026: sonst lässt sich zu viel ausrechnen). */
const leadWord = (n: number) => (n <= 1 ? 'vereinzelt' : n === 2 ? 'wenige' : n <= 4 ? 'einige' : 'viele');
const fameWord = (v: number) => (v >= 80 ? 'sehr hoch' : v >= 60 ? 'hoch' : v >= 40 ? 'mittel' : v >= 20 ? 'gering' : 'kaum');
const offerWord = (boost: number) => (boost >= 0.1 ? 'Angebote höher' : boost >= 0.05 ? 'Angebote etwas höher' : 'Angebote minimal höher');
const fameGain = (n: number) => (n >= 3 ? 'Bekanntheit steigt deutlich' : n >= 2 ? 'Bekanntheit steigt' : 'Bekanntheit steigt leicht');
/** Wirkung der gewählten Art in einer Zeile, ohne Zahlen. */
function effectLine(k: (typeof SPONSOR_KINDS)[number], free: boolean, extra: boolean): string {
  const lead = free ? `${leadWord(k.offers + (extra ? 1 : 0))} neue Interessenten` : 'keine freien Werbeflächen';
  return [lead, offerWord(k.boost), fameGain(k.reg + k.nat), 'Partner fühlen sich betreut'].join(' · ');
}
