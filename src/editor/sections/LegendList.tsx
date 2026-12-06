// =============================================================================
// Starspieler › Liste (Umbau 12/2026, Mockup 2): nur lesen, Tabelle im Stil der
// Spielerlisten (feine Linie + leichter Zebrastreifen), Filter an festen Plätzen.
// Bearbeitet wird in der Karteikarte rechts (LegendCard.tsx).
// Für Tests: Zeilen `.ed-table tbody tr[data-rowid]` (Sterne in `data-stars`), „Alle zeigen“
// `[data-act=table-more]`, Spaltenköpfe sortieren.
// =============================================================================
import { useMemo, useState } from 'react';
import Icon from '../../components/Icon';
import { PosTag } from '../../components/PosBadge';
import { StarRating } from '../../components/StarRating';
import type { Dataset } from '../../data/dataset/schema';
import type { LegendDef } from '../../data/legends';
import Select from '../../ui/Select';
import { ALL_POSITIONS } from '../../types';
import { ClubLabel } from '../ClubPicker';
import { SortTh, useSort } from '../TableEditor';
import { clubRef } from '../clubRef';
import { BulkBar, useMarks, type BulkField } from '../BulkBar';
import { clubAtStart, legendCountry, LegendFace, LegendFlag, starNum } from './legendBits';

const PAGE = 150;
const DECADES = [1920, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010];
const STAR_FILTER = [
  { value: '', label: 'Sterne' }, { value: '5', label: '5 Sterne' }, { value: '4.5', label: 'ab 4,5 Sterne' },
  { value: '4', label: 'ab 4 Sterne' }, { value: '3', label: 'ab 3 Sterne' }, { value: '-3', label: 'unter 3 Sterne' },
];

export interface ListFilter { q: string; country: string; pos: string; decade: string; stars: string; kind?: string }
export const EMPTY_FILTER: ListFilter = { q: '', country: '', pos: '', decade: '', stars: '', kind: '' };
/** Starspieler oder Kaderspieler der echten Kader ab 2022 (`squad`). */
const KIND_FILTER = [{ value: '', label: 'Alle' }, { value: 'star', label: 'Starspieler' }, { value: 'squad', label: 'Kaderspieler' }];

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const FOOT = [{ value: 'right', label: 'rechts' }, { value: 'left', label: 'links' }, { value: 'both', label: 'beidfüßig' }];

/** Felder der Massenänderung (Mockup 10). Sterne ziehen das Potenzial mit (`changed` in Legends.tsx). */
function bulkFields(countries: string[]): BulkField<LegendDef>[] {
  return [
    { key: 'stars', label: 'Sterne', num: { min: 0.5, max: 5, step: 0.5, fmt: (v) => `${String(v).replace('.', ',')} ★` }, get: (l) => (l.stars != null ? starNum(l.stars) : undefined), set: (l, v) => { l.stars = Number(v); } },
    { key: 'height', label: 'Größe (cm)', num: { min: 150, max: 210, step: 1 }, get: (l) => l.height, set: (l, v) => { l.height = Number(v); } },
    { key: 'spawnYear', label: 'Erscheinungsjahr', num: { min: 1900, max: 2100, step: 1 }, get: (l) => l.spawnYear, set: (l, v) => { l.spawnYear = Number(v); } },
    { key: 'country', label: 'Land', options: countries.map((c) => ({ value: c, label: legendCountry(c) })), get: (l) => l.country, set: (l, v) => { l.country = String(v); } },
    { key: 'pos', label: 'Position', options: (ALL_POSITIONS as string[]).map((p) => ({ value: p, label: p })), get: (l) => l.pos, set: (l, v) => { l.pos = v as LegendDef['pos']; } },
    { key: 'foot', label: 'Fuß', options: FOOT, get: (l) => l.foot, set: (l, v) => { l.foot = v as LegendDef['foot']; } },
  ];
}

export function LegendList({ ds, rows, sel, onSelect, startYear, filter, setFilter, onAdd, onBulk, onBulkDelete }: {
  ds: Dataset; rows: LegendDef[]; sel: number | null; onSelect: (i: number) => void; startYear: number;
  filter: ListFilter; setFilter: (f: ListFilter) => void; onAdd: () => void;
  onBulk: () => void; onBulkDelete: (ids: Set<string>) => void;
}) {
  const [all, setAll] = useState(false);
  const { sort, toggle, sorted } = useSort();
  const set = (k: keyof ListFilter, v: string) => setFilter({ ...filter, [k]: v });
  const countries = useMemo(() => [...new Set(rows.map((l) => l.country))].sort((a, b) => legendCountry(a).localeCompare(legendCountry(b), 'de')), [rows]);

  const shown = useMemo(() => {
    const words = norm(filter.q).split(/\s+/).filter(Boolean);
    const st = filter.stars ? Number(filter.stars) : 0;
    const dec = filter.decade ? Number(filter.decade) : 0;
    const idx = rows.map((l, i) => ({ l, i })).filter(({ l }) => {
      if (filter.kind && (filter.kind === 'squad') !== !!l.squad) return false;
      if (filter.country && l.country !== filter.country) return false;
      if (filter.pos && l.pos !== filter.pos && !((l.pos2 ?? []) as string[]).includes(filter.pos)) return false;
      if (dec) { const y = Number(l.birth?.slice(0, 4)); if (!(y >= dec && y < dec + 10)) return false; }
      if (st > 0 && starNum(l.stars) < st) return false;
      if (st < 0 && starNum(l.stars) >= -st) return false;
      if (words.length) {
        const hay = norm(`${l.firstName} ${l.lastName} ${l.id} ${legendCountry(l.country)} ${clubRef(ds, clubAtStart(l, startYear).id)?.name ?? ''}`);
        if (!words.every((w) => hay.includes(w))) return false;
      }
      return true;
    });
    return sorted(idx, ({ l }, k) => {
      if (k === 'name') return `${l.lastName} ${l.firstName}`;
      if (k === 'country') return legendCountry(l.country);
      if (k === 'stars') return starNum(l.stars);
      if (k === 'club') return clubRef(ds, clubAtStart(l, startYear).id)?.name ?? '';
      return (l as unknown as Record<string, unknown>)[k];
    });
  }, [rows, filter, sort, ds, startYear, sorted]);
  // Gewählter Eintrag (z. B. nach einem Sprung aus der Suche) liegt hinter Zeile 150: alle zeigen.
  const page = all || shown.findIndex((x) => x.i === sel) >= PAGE ? shown : shown.slice(0, PAGE);
  const active = Object.values(filter).some(Boolean);
  const { marks, toggle: mark, allOn, toggleAll, clear } = useMarks(shown.map((x) => x.l.id));
  const marked = rows.filter((l) => marks.has(l.id));

  return (
    <>
      <div className="ed-fbar f6" data-act="legend-filter">
        <label className="ed-fsearch"><Icon name="search" size={15} />
          <input value={filter.q} placeholder="Name, Land, Verein" onChange={(e) => set('q', e.target.value)} data-act="legend-search" />
        </label>
        <Select className="ed-sel ed-f-country" value={filter.country} onChange={(v) => set('country', v)} data-act="legend-country"
          options={[{ value: '', label: 'Land' }, ...countries.map((c) => ({ value: c, label: legendCountry(c) }))]} />
        <Select className="ed-sel ed-f-pos" value={filter.pos} onChange={(v) => set('pos', v)} data-act="legend-pos"
          options={[{ value: '', label: 'Position' }, ...(ALL_POSITIONS as string[]).map((p) => ({ value: p, label: p }))]} />
        <Select className="ed-sel ed-f-dec" value={filter.decade} onChange={(v) => set('decade', v)} data-act="legend-decade"
          options={[{ value: '', label: 'Jahrgang' }, ...DECADES.map((d) => ({ value: String(d), label: `${d}er` }))]} />
        <Select className="ed-sel ed-f-stars" value={filter.stars} onChange={(v) => set('stars', v)} data-act="legend-stars" options={STAR_FILTER} />
        <Select className="ed-sel ed-f-kind" value={filter.kind ?? ''} onChange={(v) => set('kind', v)} data-act="legend-kind" options={KIND_FILTER} />
      </div>
      <div className="ed-fcount">
        <b>{rows.length}</b><span>Starspieler{active ? ` · ${shown.length} im Filter` : ''}</span>
        {!marked.length && <span className="ed-hint ed-mark-hint">Kästchen markiert, Umschalt+Klick einen Bereich</span>}
        {active && <button type="button" className="ed-link" onClick={() => setFilter(EMPTY_FILTER)}>Filter zurücksetzen</button>}
      </div>
      <div className="ed-tscroll">
        <table className="ed-table ed-rows ed-legend-list">
          <colgroup><col className="c-mk" /><col /><col className="c-pos" /><col className="c-land" /><col className="c-jg" /><col className="c-st" /><col className="c-club" /></colgroup>
          <thead>
            <tr>
              <th className="ed-mk"><button type="button" className={`chk ${allOn ? 'on' : ''}`} aria-label="alle im Filter markieren" title="alle im Filter markieren" data-act="mark-all" onClick={toggleAll} /></th>
              <SortTh k="name" label="Name" sort={sort} onSort={toggle} />
              <SortTh k="pos" label="Pos." sort={sort} onSort={toggle} />
              <SortTh k="country" label="Land" sort={sort} onSort={toggle} />
              <SortTh k="birth" label="Jg." sort={sort} onSort={toggle} />
              <SortTh k="stars" label="Sterne" sort={sort} onSort={toggle} />
              <SortTh k="club" label={`Verein ${startYear}`} sort={sort} onSort={toggle} />
            </tr>
          </thead>
          <tbody>
            {page.map(({ l, i }) => {
              const at = clubAtStart(l, startYear);
              return (
                <tr key={`${l.id}-${i}`} data-rowid={l.id} data-stars={l.stars ?? ''} className={`${i === sel ? 'sel' : ''} ${marks.has(l.id) ? 'marked' : ''}`} onClick={() => onSelect(i)}>
                  <td className="ed-mk" onClick={(e) => { e.stopPropagation(); mark(l.id, e.shiftKey); }}><button type="button" className={`chk ${marks.has(l.id) ? 'on' : ''}`} aria-label="markieren" data-act="mark" /></td>
                  <td><span className="ed-nm"><LegendFace ds={ds} l={l} size={30} /><span className="ed-nm-t">{l.firstName} {l.lastName}</span></span></td>
                  <td><PosTag pos={l.pos} compact /></td>
                  <td title={legendCountry(l.country)}><span className="ed-land"><LegendFlag code={l.country} /><span className="ed-land-n">{legendCountry(l.country)}</span><span className="ed-land-c">{l.country}</span></span></td>
                  <td className="num">{l.birth?.slice(0, 4)}</td>
                  <td>{l.stars != null ? <StarRating lo={starNum(l.stars)} hi={starNum(l.stars)} size={14} label="Sterne" plain /> : <span className="ed-dim">–</span>}</td>
                  <td>{at.id ? <ClubLabel ds={ds} id={at.id} size={20} sub={false} />
                    : <span className="ed-dim">{at.how === 'young' ? 'noch nicht dabei' : at.how === 'end' ? 'Karriere beendet' : 'nach Regeln'}</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!shown.length && <div className="ed-empty">Kein Starspieler passt zum Filter.</div>}
        {page.length < shown.length && <button type="button" className="b3 b3-s ed-more" data-act="table-more" onClick={() => setAll(true)}>Alle {shown.length} zeigen</button>}
      </div>
      {marked.length > 0 && <BulkBar rows={marked} fields={bulkFields(countries)} noun={['Starspieler', 'Starspieler']} onApply={onBulk} onClear={clear}
        onDelete={() => { onBulkDelete(new Set(marked.map((l) => l.id))); clear(); }} />}
      <div className="ed-lfoot" hidden={marked.length > 0}>
        <button type="button" className="b3 b3-s" data-act="legend-add" onClick={onAdd}><Icon name="plus" size={15} /> Neuer Starspieler</button>
        <span className="ed-hint">Klick auf eine Zeile öffnet die Karteikarte.</span>
      </div>
    </>
  );
}
