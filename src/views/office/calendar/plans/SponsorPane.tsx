// Kalender › Planen › Sponsorentermin (Wunsch Pascal 12/2026): die bestehenden Sponsoren äußern sich zu Leistung
// und Erwartungen; der Termin steigert das Interesse neuer Firmen (game/sponsorGame.ts `sponsorDayOffers`).
// Einmal pro Saison; im Januar erinnert der Kaufmännische Leiter, falls noch offen. Links unten „Was ein Termin bringt“
// (Mockup 12, Wunsch Pascal 8.12.2026): Interesse der Firmen jetzt und die Wirkung jeder Terminart im Vergleich.
import { useMemo, useState } from 'react';
import { addDaysUTC } from '../../../../data/activities';
import { SPONSOR_KINDS, type SponsorKind, fanVisitCands, nominal, sponsorDayInSeason, sponsorInterest, sponsorVoices } from '../../../../game/calendarPlans';
import { fmtCompactDM, fmtDay } from '../../../../ui/format';
import { PlanDatePicker } from '../PlanDatePicker';
import { shortDay } from '../planInfo';
import { Bar, Face, Foot, Frame, H4, Kv, Note, type PaneProps, Pick } from './planParts';

export function SponsorPane({ g, dayInfo, onClose, submit }: PaneProps) {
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
        <H4 t="Was die Sponsoren sagen" />
        <div className="pl8-list pl8-scroll sb-keep">
          {voices.map((v) => (
            <div key={v.partner} className="pl8-sp">
              <span className="pl8-spk"><i>{v.slot}</i><b>{v.partner}</b></span>
              <span className="pl8-sps"><Bar v={v.score} tone={v.score < 45 ? 'neg' : v.score >= 60 ? 'pos' : ''} /><i>{v.mood}</i></span>
              <p>{v.text}</p>
            </div>
          ))}
          {!voices.length && <span className="calx-none">Noch keine Sponsoren unter Vertrag – umso wichtiger, dass Firmen uns kennenlernen.</span>}
        </div>
        <Gain interest={interest} kind={kind} setKind={setKind} cost={(c) => fmtCompactDM(nominal(g, c))} extra={pids.length >= 3} />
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
        <Kv rows={[['Neue Interessenten', interest.free.length ? leadWord(k.offers + (pids.length >= 3 ? 1 : 0)) : 'keine freien Flächen'], ['Bestehende Partner', 'fühlen sich betreut'], ['Kosten', fmtCompactDM(cost)]]} />
        {k.tired && <Note>Die Spieler sind nach dem Gala-Abend etwas müde.</Note>}
      </>}
      foot={<Foot main={`${k.label}${start ? ` · ${shortDay(start)}` : ''}`} sub={err ?? error ?? 'Einmal pro Saison. Ist bis Januar nichts geplant, erinnert dich der Kaufmännische Leiter.'} neg={!!(err ?? error)}>
        <button className="b3" onClick={onClose}>Abbrechen</button>
        <button className="b3 b3-primary" disabled={!!error} onClick={plan}>Einplanen</button>
      </Foot>}
    />
  );
}

/** Was ein Termin bringt: ohne Termin und die drei Arten nebeneinander, gewählte Art hervorgehoben (Kopf anklickbar). */
function Gain({ interest, kind, setKind, cost, extra }: {
  interest: ReturnType<typeof sponsorInterest>; kind: SponsorKind; setKind: (k: SponsorKind) => void; cost: (base: number) => string; extra: boolean;
}) {
  const none = !interest.free.length;
  const row = (label: string, base: string, f: (x: (typeof SPONSOR_KINDS)[number]) => string) => [
    <span key={`${label}l`} className="l">{label}</span>,
    <span key={`${label}0`}>{base}</span>,
    ...SPONSOR_KINDS.map((x) => <span key={label + x.id} className={x.id === kind ? 'on' : ''}>{f(x)}</span>),
  ];
  return (
    <div className="pl8-gain">
      <H4 t="Was ein Termin bringt" />
      <p>
        Bekanntheit regional {fameWord(interest.regional)}, national {fameWord(interest.national)}. {none ? 'Alle Werbeflächen sind belegt – neue Interessenten können wir gerade nicht aufnehmen.' : `Ohne Termin meldet sich nur ab und zu eine Firma. Frei: ${interest.free.join(', ')}.`}
        {interest.open > 0 && ' Es liegen schon Angebote vor.'}
      </p>
      <div className="pl8-gtab">
        <span className="l h" /><span className="h">ohne</span>
        {SPONSOR_KINDS.map((x) => <button key={x.id} type="button" className={`h ${x.id === kind ? 'on' : ''}`} onClick={() => setKind(x.id)}>{x.short}</button>)}
        {row('Neue Interessenten', none ? '–' : 'selten', (x) => (none ? '–' : leadWord(x.offers + (extra ? 1 : 0))))}
        {row('Angebotswert', 'normal', (x) => (x.boost >= 0.1 ? 'höher' : x.boost >= 0.05 ? 'etwas höher' : 'minimal höher'))}
        {row('Bekanntheit', '–', (x) => (x.reg + x.nat >= 3 ? 'steigt deutlich' : x.reg + x.nat >= 2 ? 'steigt' : 'steigt leicht'))}
        {row('Kosten', '–', (x) => cost(x.costBase))}
      </div>
      <p className="pl8-gain-s">Mit drei oder vier Spielern melden sich mehr Interessenten. Ihre Angebote liegen einige Wochen unter Finanzen › Sponsoren.</p>
    </div>
  );
}

/** Wörter statt Zahlen (Wunsch Pascal 8.12.2026: sonst lässt sich zu viel ausrechnen). */
const leadWord = (n: number) => (n <= 1 ? 'vereinzelt' : n === 2 ? 'wenige' : n <= 4 ? 'einige' : 'viele');
const fameWord = (v: number) => (v >= 80 ? 'sehr hoch' : v >= 60 ? 'hoch' : v >= 40 ? 'mittel' : v >= 20 ? 'gering' : 'kaum');
