import type { Dataset } from '../../data/dataset/schema';
import { Cell, type Col } from '../TableEditor';
import { CAREER_END, sortedCareer, stationDate, type LegendDef, type LegendStation } from '../../data/legends';
import { starClubName } from '../starIo';

// =============================================================================
// Laufbahn eines Starspielers im Editor (Wunsch Pascal 12/2026, data/legends/career.ts):
// je Station Datum, Verein, Ablöse (Euro wie bei Transfermarkt), Art (fest/Leihe/Rückkehr),
// Vertrag bis, Jugend. Gilt nur bis zum Spielstart – danach schreibt das Spiel weiter.
// =============================================================================
const KIND_OPTS = [{ value: 'loan', label: 'Leihe' }, { value: 'back', label: 'Rückkehr von Leihe' }];

export function LegendCareer({ ds, l, listId, onChange }: { ds: Dataset; l: LegendDef; listId: string; onChange: () => void }) {
  const list = (l.career ??= []);
  const add = () => {
    const last = list[list.length - 1];
    const y = last ? Number(stationDate(last.from).slice(0, 4)) + 2 : Number(l.birth.slice(0, 4)) + 18;
    list.push({ from: `${y}-07-01`, club: last?.club ?? '' });
    onChange();
  };
  const del = (i: number) => { list.splice(i, 1); onChange(); }; // leere Liste bleibt stehen = „keine Laufbahn“ (sonst füllt completeLegends die eingebaute wieder auf)
  const sort = () => { l.career = sortedCareer(list); onChange(); };
  const col = (key: string, label: string, extra: Partial<Col> = {}): Col => ({ key, label, ...extra });
  return (
    <div className="ed-career" data-act="legend-career">
      {list.map((s, i) => (
        <div key={i} className="ed-career-st" data-rowid={`st${i}`}>
          <div className="ed-career-row">
            <label><span>Ab</span><Cell row={s as unknown as Record<string, unknown>} col={col('from', 'Ab')} onChange={onChange} /></label>
            <label className="wide"><span>Verein</span><Cell row={s as unknown as Record<string, unknown>} col={col('club', 'Verein', { listId })} onChange={onChange} /></label>
            <button className="ed-mini danger" title="Station entfernen" onClick={() => del(i)}>×</button>
          </div>
          <div className="ed-career-row">
            <label><span>Ablöse €</span><Cell row={s as unknown as Record<string, unknown>} col={col('fee', 'Ablöse', { type: 'number', optional: true })} onChange={onChange} /></label>
            <label><span>Art</span><Cell row={s as unknown as Record<string, unknown>} col={col('kind', 'Art', { type: 'select', options: KIND_OPTS, optional: true, emptyLabel: 'Wechsel' })} onChange={onChange} /></label>
          </div>
          <div className="ed-career-row">
            <label><span>Vertrag bis</span><Cell row={s as unknown as Record<string, unknown>} col={col('to', 'Vertrag bis', { optional: true })} onChange={onChange} /></label>
            <label className="ed-career-yo"><Cell row={s as unknown as Record<string, unknown>} col={col('youth', 'Jugend', { type: 'bool' })} onChange={onChange} /><span>Jugend</span></label>
          </div>
          <div className="ed-career-name">{stationLabel(ds, s)}</div>
        </div>
      ))}
      <div className="ed-career-row">
        <button className="ed-btn" data-act="career-add" onClick={add}>Station hinzufügen</button>
        {list.length > 1 && <button className="ed-btn" data-act="career-sort" onClick={sort}>Nach Datum sortieren</button>}
      </div>
    </div>
  );
}

function stationLabel(ds: Dataset, s: LegendStation): string {
  if (s.club === CAREER_END) return 'Karriereende';
  if (!s.club) return 'Verein fehlt';
  const n = starClubName(ds, s.club);
  return n ? n : `Unbekannte Vereins-ID „${s.club}“`;
}
