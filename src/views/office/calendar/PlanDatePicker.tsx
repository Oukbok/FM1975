// Kalender › Planungs-Popup: Monatsblatt zur Wahl des Starttags (PlanModal.tsx). Zeigt eigene Spiele und
// andere Termine, sperrt belegte Tage und Tage außerhalb des erlaubten Zeitraums, markiert den gewählten
// Zeitraum (rot, wenn er mit einem Termin kollidiert). CSS: 28-calplan.css (`.cpd-*`).
import { useState } from 'react';
import Icon from '../../../components/Icon';
import { addDaysUTC } from '../../../data/activities';
import { MONTH_LABELS, WD_LABELS } from './calendarShared';

export interface PickDay { blocked?: string; match?: string }

export function PlanDatePicker({ today, min, max, start, days, dayInfo, valid, onPick }: {
  today: string; min: string; max: string; start: string | null; days: number;
  dayInfo: (iso: string) => PickDay; valid: boolean; onPick: (iso: string) => void;
}) {
  const first = (start ?? min).slice(0, 7);
  const [ym, setYm] = useState(first);
  const y = Number(ym.slice(0, 4));
  const m = Number(ym.slice(5, 7)) - 1;
  const shift = (d: number) => { const t = new Date(Date.UTC(y, m + d, 1)); setYm(`${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}`); };
  const lead = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
  const n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(lead).fill(null)];
  for (let d = 1; d <= n; d++) cells.push(`${ym}-${String(d).padStart(2, '0')}`);
  while (cells.length % 7) cells.push(null);
  const end = start ? addDaysUTC(start, days - 1) : null;

  return (
    <div className="cpd">
      <div className="cpd-hd">
        <button className="b3 b3-icon b3-s" onClick={() => shift(-1)} disabled={ym <= min.slice(0, 7)} aria-label="Vormonat"><Icon name="navPrev" size={14} /></button>
        <b>{MONTH_LABELS[m]} {y}</b>
        <button className="b3 b3-icon b3-s" onClick={() => shift(1)} disabled={ym >= max.slice(0, 7)} aria-label="Folgemonat"><Icon name="navNext" size={14} /></button>
      </div>
      <div className="cpd-wd">{WD_LABELS.map((w) => <span key={w}>{w}</span>)}</div>
      <div className="cpd-grid">
        {cells.map((iso, i) => {
          if (!iso) return <span key={`b${i}`} className="cpd-c cpd-out" />;
          const info = dayInfo(iso);
          const outside = iso < min || iso > max;
          const pickable = !outside && !info.blocked;
          const inRange = !!start && !!end && iso >= start && iso <= end;
          const cls = ['cpd-c'];
          if (outside) cls.push('cpd-off');
          if (info.blocked) cls.push(info.match ? 'cpd-match' : 'cpd-busy');
          if (iso === today) cls.push('cpd-today');
          if (inRange) cls.push(valid ? 'cpd-sel' : 'cpd-bad');
          if (iso === start) cls.push('cpd-first');
          if (pickable) cls.push('cpd-pick');
          return (
            <button key={iso} type="button" className={cls.join(' ')} disabled={!pickable} onClick={() => onPick(iso)}
              title={info.match ?? info.blocked ?? (outside ? 'Außerhalb des möglichen Zeitraums' : 'Als Starttag wählen')}>
              <span className="cpd-n">{Number(iso.slice(8, 10))}</span>
              {(info.match || info.blocked) && <span className="cpd-t">{info.match ?? info.blocked}</span>}
              {iso === today && <span className="cpd-now">Heute</span>}
            </button>
          );
        })}
      </div>
      <div className="cpd-legend">
        <span><i className="cpd-k cpd-k-match" />Spiel</span>
        <span><i className="cpd-k cpd-k-busy" />belegt</span>
        <span><i className="cpd-k cpd-k-sel" />dein Zeitraum</span>
        <span><i className="cpd-k cpd-k-now" />heute</span>
      </div>
    </div>
  );
}
