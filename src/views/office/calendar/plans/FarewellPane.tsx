// Kalender › Planen › Abschiedsspiel (Wunsch Pascal 12/2026): nur für verdiente Spieler – viele Spiele für den
// Verein, mindestens fünf Jahre im Club, höchstens sechs Monate Restvertrag und angekündigtes Karriereende
// (game/calendarPlans.ts `farewellCands`, `retireAnnounceMonthly`). Gesperrt erklärt die Kachel per Hover, warum.
import { useState } from 'react';
import Icon from '../../../../components/Icon';
import { addDaysUTC } from '../../../../data/activities';
import {
  FAREWELL_APPS, FAREWELL_MONTHS, FAREWELL_YEARS, type FarewellCand, type FarewellOpp, type FarewellSplit, farewellCands, farewellGate,
} from '../../../../game/calendarPlans';
import { fmtCompactDM, fmtDay } from '../../../../ui/format';
import { PlanDatePicker } from '../PlanDatePicker';
import { shortDay } from '../planInfo';
import { Face, Foot, Frame, H4, Hero, Kv, Note, type PaneProps, Radios } from './planParts';

const SPLIT: Record<FarewellSplit, string> = { player: 'ganz für den Spieler (Tradition)', half: 'halb Spieler, halb Jugend', club: 'für den Verein' };
const OPP: Record<FarewellOpp, string> = { mates: 'Weggefährten-Elf', select: 'Auswahl der Liga', club: 'Lieblingsgegner' };

export function FarewellPane({ g, photo, dayInfo, onClose, submit }: PaneProps) {
  const today = g.calendar.currentDate;
  const me = g.clubs[g.managedClubId];
  const cands = farewellCands(g).filter((c) => c.ok);
  const [pid, setPid] = useState(cands[0]?.p.id ?? '');
  const [split, setSplit] = useState<FarewellSplit>('player');
  const [opp, setOpp] = useState<FarewellOpp>('mates');
  const [start, setStart] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const c = cands.find((x) => x.p.id === pid) as FarewellCand | undefined;
  if (!c) return <Frame left={<Note>Gerade erfüllt kein Spieler die Bedingungen.</Note>} right={null} foot={<Foot main="Abschiedsspiel"><button className="b3 b3-primary" onClick={onClose}>Schließen</button></Foot>} />;
  const p = c.p;
  const gate = farewellGate(g, opp);
  const share = split === 'club' ? 1 : split === 'half' ? 0.5 : 0;
  const max = p.contract.expiryDate < addDaysUTC(today, 14) ? addDaysUTC(today, 30) : p.contract.expiryDate;
  const clash = start ? dayInfo(start).blocked ?? (dayInfo(start).match ? 'Spiel' : undefined) : undefined;
  const error = !start ? 'Termin im Kalender wählen.' : clash ? `Am ${shortDay(start)} ist schon etwas: ${clash}.` : null;
  const crit: [string, string, string][] = [
    ['Spiele für den Verein', String(c.apps), `mind. ${FAREWELL_APPS}`],
    ['Jahre im Verein', String(c.years), `mind. ${FAREWELL_YEARS}`],
    ['Restvertrag', `${c.monthsLeft} Monate`, `höchstens ${FAREWELL_MONTHS}`],
    ['Karriereende angekündigt', p.retireAnnounced ? `am ${fmtDay(p.retireAnnounced)}` : '–', 'nötig'],
  ];
  const plan = () => {
    if (!start) return;
    const e = submit('farewell', start, 1, 0, { pid, split, opp, money: Math.round(gate * share) }, `Abschiedsspiel ${p.fullName}`);
    if (e) setErr(e); else onClose();
  };
  return (
    <Frame
      left={<>
        <div className="pl8-hero2">
          <Face p={p} size={96} />
          <div><span className="pl8-k">Verdienter Spieler</span><b>{p.fullName}</b><span>{p.naturalPosition} · {p.age} Jahre · {c.years} Jahre im Verein</span><span>{c.apps} Spiele · {c.goals} Tore</span></div>
        </div>
        {cands.length > 1 && <Radios value={pid} onChange={setPid} options={cands.map((x) => ({ v: x.p.id, label: x.p.fullName }))} />}
        <H4 t="Bedingungen" />
        <div className="pl8-crit">{crit.map(([k, v, need]) => <span key={k}><Icon name="check" size={16} /><b>{k}</b><i>{v}</i><em>{need}</em></span>)}</div>
        <Note>Ältere Spieler kündigen ihr Karriereende im letzten Vertragsjahr an. Erst dann ist ein Abschiedsspiel möglich.</Note>
        <Hero photo={photo} small />
      </>}
      right={<>
        <section className="cpl-sec"><H4 t="Gegner" /><Radios value={opp} onChange={setOpp} options={(Object.keys(OPP) as FarewellOpp[]).map((k) => ({ v: k, label: OPP[k] }))} /></section>
        <section className="cpl-sec">
          <H4 t="Termin" sub={`bis Vertragsende ${fmtDay(p.contract.expiryDate)}`} />
          <PlanDatePicker today={today} min={addDaysUTC(today, 7)} max={max} start={start} days={1} dayInfo={dayInfo} valid={!clash} onPick={(d) => { setErr(null); setStart(d); }} />
        </section>
        <section className="cpl-sec"><H4 t="Erlös" /><Radios value={split} onChange={setSplit} options={(Object.keys(SPLIT) as FarewellSplit[]).map((k) => ({ v: k, label: SPLIT[k] }))} /></section>
        <Kv rows={[['Erwartete Zuschauer', `ca. ${me.stadium.capacity.toLocaleString('de-DE')} · ausverkauft`], ['Erlös', `ca. ${fmtCompactDM(gate)}`], ['Wirkung', split === 'club' ? 'Fans + · Kabine +' : 'Fans ++ · Kabine + · Ansehen +']]} />
      </>}
      foot={<Foot main={`${me.name} – ${OPP[opp]}${start ? ` · ${shortDay(start)}` : ''}`} sub={err ?? error ?? `Erlös ca. ${fmtCompactDM(gate)}: ${SPLIT[split]}`} neg={!!(err ?? error)}>
        <button className="b3" onClick={onClose}>Abbrechen</button>
        <button className="b3 b3-primary" disabled={!!error} onClick={plan}>Einplanen</button>
      </Foot>}
    />
  );
}
