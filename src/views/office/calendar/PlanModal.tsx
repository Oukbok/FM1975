// =============================================================================
// Kalender › Planungs-Popup (Wunsch Pascal 12/2026): öffnet sich aus einer der vier Boxen rechts
// (PlanBoxes.tsx). Feste Größe (`modal modal-xl` + `mx-head`/`mx-body`/`mx-foot`, CSS 28-calplan.css):
// links Bild und Beschreibung bzw. die Zielliste (Trainingslager) oder die Einladungen (Halle),
// rechts Termin (Monatsblatt PlanDatePicker.tsx), Dauer und Optionen, unten Zusammenfassung und Knopf.
// =============================================================================
import { type ReactNode, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ACTIVITY_DEFS, activityCostBase, activityIncomeBase, addDaysUTC, daysInRange } from '../../../data/activities';
import { economyScale, yearOf } from '../../../engine/economy';
import { indoorShort } from '../../../game/indoorNews';
import type { Game } from '../../../game/state';
import type { IndoorDecision, IndoorTournament } from '../../../game/winterShared';
import { modalHost } from '../../../ui/modalHost';
import { fmtCompactDM, fmtDM } from '../../../ui/format';
import { type CampPlan, CampDestList, CampOptions, Stepper, campSummary, useCampPlan } from './CampPlanPane';
import type { PlanKind } from './PlanBoxes';
import { type PickDay, PlanDatePicker } from './PlanDatePicker';
import { type CampWindowInfo, dayDiff, effectOf, rangeLabel, shortDay } from './planInfo';

const TITLE: Record<PlanKind, string> = { camp: 'Trainingslager planen', teambuilding: 'Teambuilding planen', friendly: 'Freundschaftsspiel planen', indoor: 'Hallenturniere' };
const LEAD: Record<'teambuilding' | 'friendly', string> = {
  teambuilding: 'Ein Abend auf der Kegelbahn, ein Ausflug oder ein gemeinsames Essen: Die Mannschaft rückt zusammen. Am besten ein bis drei Tage vor einem wichtigen Spiel und nicht direkt nach einem Spiel.',
  friendly: 'Ein Testspiel an einem freien Termin bringt Spielpraxis für die Ersatzspieler und einen kleinen Erlös. Mit drei oder mehr Tagen Abstand zu den Pflichtspielen bleibt die Mannschaft frisch.',
};

type Props = {
  g: Game; kind: PlanKind; photo: string | null; windows: CampWindowInfo[]; indoor: IndoorTournament[];
  dayInfo: (iso: string) => PickDay; matchDays: { date: string; label: string }[];
  onClose: () => void;
  onPlan: (type: 'teambuilding' | 'friendly', start: string, days: number) => string | null;
  onBookCamp: (p: CampPlan) => string | null;
  onIndoor: (tid: string, d: IndoorDecision) => string;
  onCampPage: () => void; onIndoorPage: () => void;
};

export function PlanModal(p: Props) {
  const { kind, onClose } = p;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return createPortal(
    <div className="modal-overlay cpl-overlay" onClick={onClose}>
      <div className={`modal modal-xl cpl-modal cpl-${kind}`} role="dialog" aria-label={TITLE[kind]} onClick={(e) => e.stopPropagation()}>
        <div className="mx-head cpl-head">
          <div><div className="mx-sub">Kalender · Planen</div><h2>{TITLE[kind]}</h2></div>
          <button className="modal-close" onClick={onClose} aria-label="Schließen">×</button>
        </div>
        {kind === 'camp' ? <CampContent {...p} /> : kind === 'indoor' ? <IndoorContent {...p} /> : <ActivityContent {...p} type={kind} />}
      </div>
    </div>,
    modalHost(),
  );
}

function Frame({ left, right, foot }: { left: ReactNode; right: ReactNode; foot: ReactNode }) {
  return (
    <>
      <div className="mx-body cpl-body">
        <section className="cpl-left">{left}</section>
        <section className="cpl-right sb-keep">{right}</section>
      </div>
      <div className="mx-foot cpl-foot">{foot}</div>
    </>
  );
}

function CampContent({ g, windows, dayInfo, onClose, onBookCamp, onCampPage }: Props) {
  const [err, setErr] = useState<string | null>(null);
  const s = useCampPlan(g, windows);
  const sum = campSummary(s);
  return (
    <Frame left={<><h4 className="cpl-h">Ziel</h4><CampDestList s={s} /></>} right={<CampOptions s={s} today={g.calendar.currentDate} dayInfo={dayInfo} />}
      foot={<>
        <span className="cpl-sum"><b>{sum.line}</b>{(err ?? sum.err) && <i className={s.error || err ? 'neg' : ''}>{err ?? sum.err}</i>}</span>
        <button className="b3" onClick={onCampPage}>Großer Planer</button>
        <button className="b3" onClick={onClose}>Abbrechen</button>
        <button className="b3 b3-primary" disabled={!s.plan} onClick={() => { const e = onBookCamp(s.plan!); if (e) setErr(e); else onClose(); }}>Buchen</button>
      </>} />
  );
}

function IndoorContent({ g, photo, indoor, onClose, onIndoor, onIndoorPage }: Props) {
  const [note, setNote] = useState<string | null>(null);
  return (
    <Frame
      left={<HeroLeft photo={photo} lead="Hallenturniere in der Winterpause: Antrittsgeld, Fans und Spielpraxis für die Reservisten. Dagegen stehen harter Boden und Bande, müde Spieler und eine kürzere Pause. Wer oft absagt, verärgert die Veranstalter und wird seltener eingeladen." facts={[]} />}
      right={<><h4 className="cpl-h">Einladungen</h4><IndoorList g={g} list={indoor} today={g.calendar.currentDate} onIndoor={(t, d) => setNote(onIndoor(t, d))} /></>}
      foot={<>
        <span className="cpl-sum">{note && <b>{note}</b>}</span>
        <button className="b3" onClick={onIndoorPage}>Zur Seite Halle</button>
        <button className="b3 b3-primary" onClick={onClose}>Fertig</button>
      </>} />
  );
}

function ActivityContent({ g, photo, dayInfo, matchDays, onClose, onPlan, type }: Props & { type: 'teambuilding' | 'friendly' }) {
  const [err, setErr] = useState<string | null>(null);
  const a = useActivityPlan(g, type, dayInfo, matchDays);
  return (
    <Frame left={<HeroLeft photo={photo} lead={LEAD[type]} facts={a.facts} />}
      right={<>
        <section className="cpl-sec">
          <h4>Termin <span>frei wählbar bis {shortDay(a.max)}</span></h4>
          <PlanDatePicker today={g.calendar.currentDate} min={a.min} max={a.max} start={a.start} days={a.days} dayInfo={dayInfo} valid={!a.clash} onPick={(d) => { setErr(null); a.setStart(d); }} />
        </section>
        {type === 'teambuilding' && (
          <section className="cpl-sec cpl-inline">
            <h4>Dauer</h4><Stepper value={a.days} min={ACTIVITY_DEFS.teambuilding.minDays} max={ACTIVITY_DEFS.teambuilding.maxDays} unit={['Tag', 'Tage']} onChange={a.setDays} />
          </section>
        )}
        <section className="cpl-sec">
          <h4>Abstand zu den Spielen</h4>
          <div className="cpl-kv">{a.context.map(([k, v]) => <span key={k}><i>{k}</i><b>{v}</b></span>)}</div>
        </section>
      </>}
      foot={<>
        <span className="cpl-sum"><b>{a.line}</b>{(err ?? a.error) && <i className="neg">{err ?? a.error}</i>}</span>
        <button className="b3" onClick={onClose}>Abbrechen</button>
        <button className="b3 b3-primary" disabled={!!a.error} onClick={() => { const e = onPlan(type, a.start!, a.days); if (e) setErr(e); else onClose(); }}>Einplanen</button>
      </>} />
  );
}

function HeroLeft({ photo, lead, facts }: { photo: string | null; lead: string; facts: [string, string][] }) {
  return (
    <>
      <div className="cpl-hero" style={photo ? { backgroundImage: `url('${photo}')` } : undefined} />
      <p className="cpl-lead">{lead}</p>
      {!!facts.length && <div className="cpl-kv">{facts.map(([k, v]) => <span key={k}><i>{k}</i><b>{v}</b></span>)}</div>}
    </>
  );
}

/** Teambuilding/Freundschaftsspiel: Termin, Dauer, Kosten, Abstand zu den Spielen. */
function useActivityPlan(g: Game, type: 'teambuilding' | 'friendly', dayInfo: (iso: string) => PickDay, matchDays: { date: string; label: string }[]) {
  const today = g.calendar.currentDate;
  const def = ACTIVITY_DEFS[type];
  const [start, setStart] = useState<string | null>(null);
  const [days, setDays] = useState(1);
  const scale = economyScale(yearOf(today));
  const cost = Math.round(activityCostBase(type, days) * scale);
  const income = Math.round(activityIncomeBase(type) * scale);
  const balance = g.clubs[g.managedClubId].finances.balance;
  const min = addDaysUTC(today, 1);
  const max = addDaysUTC(today, 120);
  const end = start ? addDaysUTC(start, days - 1) : null;
  const clash = start ? daysInRange(start, end!).find((d) => dayInfo(d).blocked) : undefined;
  const error = !start ? 'Starttag im Kalender wählen.' : clash ? `Am ${shortDay(clash)} ist schon etwas geplant: ${dayInfo(clash).match ?? dayInfo(clash).blocked}.` : cost > balance ? 'Kontostand zu niedrig.' : undefined;
  const prev = start ? [...matchDays].reverse().find((m) => m.date < start) : undefined;
  const next = end ? matchDays.find((m) => m.date > end) : undefined;
  const gap = (a: string, b: string, w: string) => { const n = dayDiff(a, b); return ` · ${n === 1 ? '1 Tag' : `${n} Tage`} ${w}`; };
  const context: [string, string][] = [
    ['Letztes Spiel', prev ? `${shortDay(prev.date)} · ${prev.label}${start ? gap(prev.date, start, 'vorher') : ''}` : '–'],
    ['Nächstes Spiel', next ? `${shortDay(next.date)} · ${next.label}${end ? gap(end, next.date, 'danach') : ''}` : '–'],
  ];
  const facts: [string, string][] = [
    ['Wirkung', effectOf(type) || '–'],
    [income > 0 ? 'Erlös' : 'Kosten', income > 0 ? `+${fmtDM(income)}` : `${fmtDM(Math.round(activityCostBase(type, 1) * scale))} je Tag`],
    ['Wann wirkt es', 'am letzten Tag, auf den ganzen Kader'],
    ['Kontostand', fmtCompactDM(balance)],
  ];
  const line = start ? `${def.name} · ${days > 1 ? rangeLabel(start, end!) : shortDay(start)} · ${income > 0 ? `Erlös +${fmtDM(income)}` : fmtDM(cost)}` : def.name;
  return { start, setStart, days, setDays, min, max, clash, error, context, facts, line };
}

const DEC_LABEL = (t: IndoorTournament) => t.own === null ? 'Einladung offen' : t.own === 'decline' ? 'abgesagt' : 'zugesagt';
function IndoorList({ g, list, today, onIndoor }: { g: Game; list: IndoorTournament[]; today: string; onIndoor: (tid: string, d: IndoorDecision) => void }) {
  if (!list.length) return <p className="cpl-lead">In diesem Winter liegen keine Einladungen vor.</p>;
  return (
    <div className="cpl-indoor sb-keep">
      {list.map((t) => {
        const editable = !t.done && t.date > today;
        return (
          <div key={t.id} className={`cpl-inv ${t.own === null ? 'open' : ''}`}>
            <span className="cpl-inv-d"><b>{shortDay(t.date)}</b>{t.days > 1 && <i>2 Tage</i>}</span>
            <span className="cpl-inv-t">
              <b>{t.kind === 'masters' || t.kind === 'abroad' ? t.name : t.city}</b>
              <i>{t.hall}{t.kind !== 'masters' ? ` · ${t.clubIds.map((id) => indoorShort(g, id)).join(', ')}` : ''}</i>
            </span>
            <span className="cpl-inv-s">{t.done ? 'gespielt' : DEC_LABEL(t)}</span>
            {editable && (
              <span className="cpl-inv-b">
                <button className={`rad b3-s ${t.own && t.own !== 'decline' ? 'on' : ''}`} onClick={() => onIndoor(t.id, 'mix')}>Zusage</button>
                <button className={`rad b3-s ${t.own === 'decline' ? 'on' : ''}`} onClick={() => onIndoor(t.id, 'decline')}>Absage</button>
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
