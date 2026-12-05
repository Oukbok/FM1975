// Kalender › rechte Spalte (Wunsch Pascal 12/2026, Mockup „M“): drei Vorschlagskarten des Co-Trainers
// mit Foto, Termin, Begründung, Kosten/Erlös, Wirkung und Knopf – Trainingslager, Teambuilding,
// Freundschaftsspiel. Schon Geplantes zeigt die Karte als „eingeplant“ mit Storno. „Selbst planen“
// tauscht die Karten gegen die freie Planung (children). Rechnung: planSuggestions.ts.
import type { ReactNode } from 'react';
import Icon from '../../../components/Icon';
import type { IconName } from '../../../components/iconPaths';
import { ACTIVITY_DEFS, type PlannedActivity } from '../../../data/activities';
import { fmtCompactDM } from '../../../ui/format';
import { MONTH_LABELS } from './calendarShared';
import { type ActivitySuggestion, type CampSuggestion, type Fact, shortDay } from './planSuggestions';

const inDays = (from: string, to: string) => { const n = Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86_400_000); return n <= 0 ? 'heute' : n === 1 ? 'morgen' : `in ${n} Tagen`; };
const dayNum = (iso: string) => Number(iso.slice(8, 10));
const mon = (iso: string) => MONTH_LABELS[Number(iso.slice(5, 7)) - 1];
/** „6.–13. Januar“ bzw. „28. Dezember – 3. Januar“. */
export const rangeLabel = (a: string, b: string) =>
  a.slice(0, 7) === b.slice(0, 7) ? `${dayNum(a)}.–${dayNum(b)}. ${mon(b)}` : `${dayNum(a)}. ${mon(a)} – ${dayNum(b)}. ${mon(b)}`;

function Card({ photo, icon, kicker, title, when, why, facts, money, moneyPos, effect, actions, done }: {
  photo: string | null; icon: IconName; kicker: string; title: string; when: string; why: string;
  facts?: Fact[]; money?: string; moneyPos?: boolean; effect?: string; actions: ReactNode; done?: boolean;
}) {
  return (
    <div className={`calx-card${done ? ' done' : ''}`}>
      {photo ? <div className="calx-ph" style={{ backgroundImage: `url('${photo}')` }} /> : <div className="calx-ph calx-ph-ic"><Icon name={icon} size={36} /></div>}
      <div className="calx-cb">
        <span className="calx-k">{kicker}</span>
        <b className="calx-ct">{title}</b>
        <span className="calx-when">{when}</span>
        <span className="calx-why">{why}</span>
        {!!facts?.length && <span className="calx-facts">{facts.map(([k, v]) => <span key={k}><i>{k}</i><b>{v}</b></span>)}</span>}
        <div className="calx-foot">
          {money && <span className={`calx-money${moneyPos ? ' pos' : ''}`}>{money}</span>}
          {effect && <span className="calx-eff">{effect}</span>}
          <span className="calx-act">{actions}</span>
        </div>
      </div>
    </div>
  );
}

export function PlanCards({ today, photoOf, camp, acts, planned, planMode, msg, onPlan, onBookCamp, onCancel, onCampPage, onSelf, children }: {
  today: string; photoOf: (t: 'teambuilding' | 'friendly') => string | null; camp: CampSuggestion | null; acts: ActivitySuggestion[]; planned: PlannedActivity[];
  planMode: boolean; msg: string | null;
  onPlan: (s: ActivitySuggestion) => void; onBookCamp: (c: CampSuggestion) => void; onCancel: (id: string) => void;
  onCampPage: () => void; onSelf: () => void; children?: ReactNode;
}) {
  const campCard = camp?.booked ? (
    <Card photo={camp.photo} icon="weather" kicker={`Trainingslager · gebucht`} title={camp.name} done facts={camp.facts}
      when={`${rangeLabel(camp.start, camp.end)} · ${camp.days} Tage`} why="Unterkunft, Plätze und Reise sind gebucht."
      money={fmtCompactDM(camp.cost)} actions={<button className="b3" onClick={onCampPage}>Ansehen</button>} />
  ) : camp ? (
    <Card photo={camp.photo} icon="weather" kicker="Trainingslager" title={camp.name}
      when={`${rangeLabel(camp.start, camp.end)} · ${camp.days} Tage ${camp.season === 'winter' ? 'in der Winterpause' : 'in der Vorbereitung'}`}
      why={camp.why} facts={camp.facts} money={`ca. ${fmtCompactDM(camp.cost)}`} effect="Fitness, Form, Zusammenhalt"
      actions={<><button className="b3" onClick={onCampPage}>Anpassen</button><button className="b3 b3-primary" onClick={() => onBookCamp(camp)}>Buchen</button></>} />
  ) : (
    <Card photo={null} icon="weather" kicker="Trainingslager" title="Gerade kein Fenster offen"
      when="Lager gibt es in der Winterpause und in der Sommervorbereitung." why="Ziele, Unterkunft und Programm wählst du im Planer."
      actions={<button className="b3" onClick={onCampPage}>Zum Planer</button>} />
  );

  const actCard = (type: 'teambuilding' | 'friendly') => {
    const icon: IconName = type === 'teambuilding' ? 'talk' : 'matchball';
    const kicker = type === 'teambuilding' ? 'Teambuilding' : 'Freundschaftsspiel';
    const p = planned.find((a) => a.type === type && a.endDate >= today);
    const s = acts.find((a) => a.type === type);
    if (p) {
      const running = p.startDate <= today;
      return (
        <Card key={type} photo={photoOf(type)} icon={icon} kicker={`${kicker} · eingeplant`} done
          title={type === 'teambuilding' ? `Teamabend am ${shortDay(p.startDate)}` : `Testspiel am ${shortDay(p.startDate)}`}
          when={`${p.startDate === p.endDate ? '1 Tag' : `bis ${shortDay(p.endDate)}`} · ${running ? 'läuft' : inDays(today, p.startDate)}`}
          why={running ? 'Läuft gerade.' : p.cost > 0 ? 'Die Kosten sind schon gebucht und werden beim Storno erstattet.' : 'Der Erlös kommt am Spieltag.'}
          money={p.cost > 0 ? fmtCompactDM(p.cost) : undefined}
          actions={!running ? <button className="b3" onClick={() => onCancel(p.id)}>Stornieren</button> : null} />
      );
    }
    if (!s) {
      return (
        <Card key={type} photo={null} icon={icon} kicker={kicker} title="Kein passender Tag frei"
          when="In den nächsten sechs Wochen" why="Alle freien Tage liegen zu dicht an einem Pflichtspiel."
          actions={<button className="b3" onClick={onSelf}>Selbst planen</button>} />
      );
    }
    return (
      <Card key={type} photo={s.photo} icon={icon} kicker={kicker}
        title={type === 'teambuilding' ? `Teamabend am ${shortDay(s.date)}` : `Testspiel am ${shortDay(s.date)}`}
        when={s.when} why={s.why} facts={s.facts}
        money={s.income > 0 ? `Erlös +${fmtCompactDM(s.income)}` : `ca. ${fmtCompactDM(s.cost)}`} moneyPos={s.income > 0}
        effect={s.effect} actions={<button className="b3 b3-primary" onClick={() => onPlan(s)}>Einplanen</button>} />
    );
  };

  return (
    <div className="calx-side">
      <div className="calx-head">
        <span>{planMode ? `${ACTIVITY_DEFS.friendly.name} oder Teambuilding planen` : 'Vorschläge des Co-Trainers'}</span>
        {!planMode && <button className="b3" onClick={onSelf}>Selbst planen</button>}
      </div>
      {msg && <div className="calx-msg">{msg}</div>}
      {planMode ? children : <>{campCard}{actCard('teambuilding')}{actCard('friendly')}</>}
    </div>
  );
}
