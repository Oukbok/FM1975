// =============================================================================
// Länder & Ligen › Karteikarte eines Landes › Saison (Umbau 12/2026): die Ligen einer
// Saison als Listen mit Wappen statt ID-Textfeldern – Reihenfolge = Abschlusstabelle
// (Pfeile), Verein hinzufügen über die Vereinsauswahl mit Wappen, Pokal und Europapokal
// ebenso. Datenformat unverändert (`worldData[land].seasons[jahr]`, docs/specs/WORLD_DATA_SPEC.md).
// Für Tests: Wurzel `[data-act=wd-season]`, Listen `.ed-sl[data-tier]`, Einträge `.ed-sl-it[data-id]`.
// =============================================================================
import { markRemoved } from '../../../data/dataset/upgrade';
import Icon from '../../../components/Icon';
import type { Dataset } from '../../../data/dataset/schema';
import { euroCompName } from '../../../data/euroFormats';
import type { EuroCompId } from '../../../data/europe';
import { leagueLabel } from '../../../data/leagueNames';
import { COUNTRY_BY_CC, seasonLabelOf } from '../../../data/world/countries';
import type { EuroComp, SeasonRow } from '../../../data/world/types';
import { ClubLabel, ClubPicker } from '../../ClubPicker';

type Entry = NonNullable<Dataset['worldData']>[string];
type Tier = 't1' | 't2' | 't2b';
const EURO: { k: EuroComp; comp: EuroCompId; from: number; to: number }[] = [
  { k: 'ec', comp: 'ec', from: 1955, to: 1991 }, { k: 'cl', comp: 'ec', from: 1992, to: 9999 },
  { k: 'cwc', comp: 'cwc', from: 1960, to: 1998 }, { k: 'uefa', comp: 'uefa', from: 1971, to: 2008 },
  { k: 'el', comp: 'uefa', from: 2009, to: 9999 }, { k: 'ecl', comp: 'cwc', from: 2021, to: 9999 },
];

function TierList({ ds, cc, row, tier, label, onChange }: { ds: Dataset; cc: string; row: SeasonRow; tier: Tier; label: string; onChange: () => void }) {
  const ids = (tier === 't1' ? row.t1 : row[tier]) ?? [];
  const set = (next: string[]) => { if (tier === 't1') row.t1 = next; else if (next.length) row[tier] = next; else delete row[tier]; onChange(); };
  const move = (i: number, d: number) => { const n = [...ids]; [n[i], n[i + d]] = [n[i + d], n[i]]; set(n); };
  const inOther = (id: string) => (['t1', 't2', 't2b'] as Tier[]).some((t) => t !== tier && ((t === 't1' ? row.t1 : row[t]) ?? []).includes(id));
  return (
    <div className="ed-sl" data-tier={tier}>
      <div className="ed-sl-h"><span>{label}</span><em className={ids.length % 2 ? 'odd' : ''} title={ids.length % 2 ? 'ungerade Zahl – der Letzte fällt im Spiel weg' : undefined}>{ids.length} Vereine</em></div>
      <ol className="ed-sl-list">
        {ids.map((id, i) => (
          <li key={id} className="ed-sl-it" data-id={id}>
            <span className="ed-sl-n">{i + 1}.</span>
            <ClubLabel ds={ds} id={id} size={20} sub={false} />
            <span className="ed-sl-a">
              <button type="button" className="ed-ib" title="nach oben" aria-label="nach oben" disabled={!i} onClick={() => move(i, -1)}><Icon name="navDown" size={14} className="ed-up" /></button>
              <button type="button" className="ed-ib" title="nach unten" aria-label="nach unten" disabled={i === ids.length - 1} onClick={() => move(i, 1)}><Icon name="navDown" size={14} /></button>
              <button type="button" className="ed-ib danger" title="aus der Liga nehmen (der Verein bleibt erhalten)" aria-label="entfernen" onClick={() => set(ids.filter((x) => x !== id))}><Icon name="close" size={14} /></button>
            </span>
          </li>
        ))}
      </ol>
      <ClubPicker ds={ds} value={undefined} home={COUNTRY_BY_CC[cc]?.name} empty="Verein hinzufügen …" act={`wd-add-${tier}`}
        onPick={(id) => { if (!id || ids.includes(id)) return; if (inOther(id)) for (const t of ['t1', 't2', 't2b'] as Tier[]) { if (t === 't1') row.t1 = row.t1.filter((x) => x !== id); else if (row[t]) row[t] = row[t]!.filter((x) => x !== id); } set([...((tier === 't1' ? row.t1 : row[tier]) ?? []), id]); }} />
    </div>
  );
}

export function SeasonTab({ ds, cc, entry, year, setYear, onChange }: { ds: Dataset; cc: string; entry: Entry; year: number; setYear: (y: number) => void; onChange: () => void }) {
  const row = entry.seasons[year] as SeasonRow | undefined;
  const years = Object.keys(entry.seasons).map(Number).sort((a, b) => a - b);
  const prev = years.filter((y) => y < year).pop();
  const home = COUNTRY_BY_CC[cc]?.name;
  const nav = (
    <div className="ed-sn" data-act="wd-season-nav">
      <button type="button" className="ed-ib" aria-label="Saison zurück" title="Saison zurück" disabled={year <= 1975} onClick={() => setYear(year - 1)}><Icon name="navPrev" size={16} /></button>
      <b>{seasonLabelOf(year)}</b>
      <button type="button" className="ed-ib" aria-label="Saison vor" title="Saison vor" disabled={year >= 2025} onClick={() => setYear(year + 1)}><Icon name="navNext" size={16} /></button>
      <span className="ed-hint">{row ? 'Daten vorhanden' : 'keine Daten'}</span>
      {row && <button type="button" className="b3 b3-s ed-sn-del" data-act="wd-season-del" onClick={() => { delete entry.seasons[year]; markRemoved(ds, `season:${cc}:${year}`); onChange(); }}>Saison entfernen</button>}
    </div>
  );
  if (!row) {
    return (
      <div className="ed-wds" data-act="wd-season">
        {nav}
        <div className="ed-explain">Für {seasonLabelOf(year)} gibt es keine Daten. Ohne Daten nimmt das Spiel die nächstgelegene Saison (nach der letzten Saison wird fortgeschrieben).</div>
        <button type="button" className="b3 b3-s" data-act="wd-season-new" onClick={() => {
          if (ds.removed) ds.removed = ds.removed.filter((k) => k !== `season:${cc}:${year}`);
          const base = prev != null ? (entry.seasons[prev] as SeasonRow) : { t1: [] };
          entry.seasons[year] = { t1: [...base.t1], ...(base.t2 ? { t2: [...base.t2] } : {}), ...(base.t2b ? { t2b: [...base.t2b] } : {}) };
          onChange();
        }}><Icon name="plus" size={15} /> Saison anlegen{prev != null ? ` (Ligen aus ${seasonLabelOf(prev)})` : ''}</button>
      </div>
    );
  }
  const two = !!row.t2b?.length;
  const cupPick = (k: 'cup' | 'cupFinalist', label: string) => (
    <div className="ed-field"><span className="ed-label">{label}</span>
      <ClubPicker ds={ds} value={row[k]} home={home} empty="–" act={`wd-${k}`} onPick={(id) => { if (id) row[k] = id; else delete row[k]; onChange(); }} />
    </div>
  );
  return (
    <div className="ed-wds" data-act="wd-season">
      {nav}
      <div className={`ed-sl-cols ${two ? 'three' : ''}`}>
        <TierList ds={ds} cc={cc} row={row} tier="t1" label={leagueLabel(cc, 1, { year })} onChange={onChange} />
        <TierList ds={ds} cc={cc} row={row} tier="t2" label={two ? leagueLabel(cc, 2, { year, n: 2, i: 0 }) : leagueLabel(cc, 2, { year })} onChange={onChange} />
        {two && <TierList ds={ds} cc={cc} row={row} tier="t2b" label={leagueLabel(cc, 2, { year, n: 2, i: 1 })} onChange={onChange} />}
      </div>
      {!two && <button type="button" className="ed-link inl ed-sl-more" onClick={() => { row.t2b = []; onChange(); }}>2. Liga in zwei Staffeln teilen</button>}
      {two && !row.t2b?.length && null}
      <div className="ed-sec">Pokal</div>
      <div className="ed-form ed-wds-cup">{cupPick('cup', 'Pokalsieger')}{cupPick('cupFinalist', 'Finalist')}</div>
      <div className="ed-sec">Europapokal {seasonLabelOf(year)}</div>
      <div className="ed-wds-euro">
        {EURO.filter((e) => (year >= e.from && year <= e.to) || row.euro?.[e.k]?.length).map((e) => {
          const ids = row.euro?.[e.k] ?? [];
          const set = (next: string[]) => { row.euro ??= {}; if (next.length) row.euro[e.k] = next; else delete row.euro[e.k]; if (!Object.keys(row.euro).length) delete row.euro; onChange(); };
          return (
            <div key={e.k} className="ed-wds-ec" data-comp={e.k}>
              <span className="ed-label">{euroCompName(e.comp, year)}</span>
              <span className="ed-wds-chips">
                {ids.map((id) => (
                  <span key={id} className="ed-chip"><ClubLabel ds={ds} id={id} size={16} sub={false} />
                    <button type="button" className="ed-chip-x" aria-label="entfernen" title="entfernen" onClick={() => set(ids.filter((x) => x !== id))}><Icon name="close" size={12} /></button></span>
                ))}
                <ClubPicker ds={ds} value={undefined} home={home} empty="hinzufügen …" act={`wd-euro-${e.k}`} onPick={(id) => { if (id && !ids.includes(id)) set([...ids, id]); }} />
              </span>
            </div>
          );
        })}
      </div>
      <label className="ed-field"><span className="ed-label">Hinweis (nur für dich)</span>
        <input className="ed-in" dir="auto" value={row.note ?? ''} onChange={(e) => { if (e.target.value) row.note = e.target.value; else delete row.note; onChange(); }} /></label>
    </div>
  );
}
