// =============================================================================
// Vereine › Liste (Umbau 12/2026): nur lesen, feste Filter Suche / Land / Saison / Liga.
// Jedes Land der Weltdaten gleich behandelt (international); Namen wie im Spiel in
// Landessprache. Bearbeitet wird in der Karteikarte rechts (ClubCard.tsx).
// Für Tests: Zeilen `.ed-club-list tbody tr[data-rowid]`, Filter `[data-act=club-search|club-country|club-year|club-tier]`.
// =============================================================================
import { useState } from 'react';
import ClubCrest from '../../../components/ClubCrest';
import Icon from '../../../components/Icon';
import { CountryFlag } from '../../../components/competition/CountryFlag';
import type { Dataset } from '../../../data/dataset/schema';
import { COUNTRY_BY_CC, seasonLabelOf } from '../../../data/world/countries';
import type { Club } from '../../../types';
import Select from '../../../ui/Select';
import { SortTh, useSort } from '../../TableEditor';
import { BulkBar, useMarks, type BulkField } from '../../BulkBar';
import { viewOf, writeBack } from './ClubCard';
import { cityOf, clubCountries, deleteClub, setTier, colorsOf, rowsOf, seasonYears, shortOf, shownName, tierIn, tierName, type ClubRow, type Tier } from './model';

const PAGE = 150;
export const ALL = '*';
export interface ClubFilter { q: string; cc: string; year: number; tier: string }
export const DEFAULT_FILTER: ClubFilter = { q: '', cc: 'ger', year: 1975, tier: '' };
const TIER_OPTS = [
  { value: '', label: 'Alle Vereine' }, { value: 't1', label: '1. Liga' }, { value: 't2', label: '2. Liga' }, { value: 'none', label: 'Ohne Liga' },
];
const TIER_RANK: Record<string, number> = { t1: 0, t2: 1, t2b: 2, '': 3 };

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Vorschau-Objekt für <ClubCrest> (eigenes Wappen aus dem Datensatz zuerst). */
export function crestOf(ds: Dataset, r: ClubRow): Club {
  return { id: r.id, name: shownName(r), shortName: shortOf(r), city: cityOf(r), colors: colorsOf(r), customCrest: ds.crests?.[r.id] } as unknown as Club;
}

/** Jahre für den Saison-Filter: Saisons des Landes, bei „Alle Länder“ alle Saisons. */
export function yearsFor(ds: Dataset, cc: string): number[] {
  if (cc !== ALL) { const y = seasonYears(ds.worldData?.[cc]); return y.length ? y : [1975]; }
  return [...new Set(Object.values(ds.worldData ?? {}).flatMap((e) => seasonYears(e)))].sort((a, b) => a - b);
}

/** Vereine im Filter, sortiert nach Liga der Saison, Tabellenplatz und Name (Standard-Reihenfolge der Liste). */
export function orderRows(ds: Dataset, base: ClubRow[], filter: ClubFilter, year: number) {
  const words = norm(filter.q).split(/\s+/).filter(Boolean);
  const list = base.map((r) => ({ r, ...tierIn(ds.worldData?.[r.cc]?.seasons[year], r.id), name: shownName(r) })).filter((x) => {
    if (filter.tier === 'none' ? x.tier !== '' : filter.tier === 't2' ? x.tier !== 't2' && x.tier !== 't2b' : filter.tier && x.tier !== filter.tier) return false;
    if (words.length) {
      const hay = norm(`${x.name} ${x.r.rc?.name ?? ''} ${shortOf(x.r)} ${cityOf(x.r)} ${x.r.id} ${COUNTRY_BY_CC[x.r.cc]?.name ?? ''}`);
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  return list.sort((a, b) => TIER_RANK[a.tier] - TIER_RANK[b.tier] || a.place - b.place || a.name.localeCompare(b.name, undefined));
}

const TIER_SET = [{ value: 't1', label: '1. Liga' }, { value: 't2', label: '2. Liga' }, { value: 't2b', label: '2. Liga, 2. Staffel' }, { value: 'none', label: 'keine Liga' }];

/** Felder der Massenänderung (Mockup 10); schreiben wie die Karteikarte (Weltdaten + Startverein). */
function bulkFields(ds: Dataset, year: number, lockStart: boolean): BulkField<ClubRow>[] {
  const viewNum = (k: 'capacity' | 'founded', label: string, min: number, max: number, step: number): BulkField<ClubRow> => ({
    key: k, label, num: { min, max, step, fmt: (v) => v.toLocaleString('de-DE') },
    get: (r) => { const v = viewOf(r)[k]; return v == null ? undefined : Number(v); },
    set: (r, v) => { const v0 = viewOf(r); writeBack(r, { ...v0, [k]: Number(v) }, v0); },
  });
  const out = [viewNum('capacity', 'Plätze im Stadion', 1000, 150000, 1000), viewNum('founded', 'Gegründet', 1850, 2025, 1)];
  if (!lockStart) out.unshift({
    key: 'tier', label: `Liga ${seasonLabelOf(year)}`, options: TIER_SET,
    get: (r) => tierIn(ds.worldData?.[r.cc]?.seasons[year], r.id).tier || 'none',
    set: (r, v) => { ds.worldData ??= {}; const e = (ds.worldData[r.cc] ??= { clubs: [], seasons: {} }); setTier(e, year, r.id, (v === 'none' ? '' : v) as Tier); },
  });
  return out;
}

export function ClubList({ ds, sel, onSelect, filter, setFilter, onAdd, onBulk, onBulkDeleted }: {
  ds: Dataset; sel: string | null; onSelect: (r: ClubRow) => void;
  filter: ClubFilter; setFilter: (f: ClubFilter) => void; onAdd: () => void;
  onBulk: () => void; onBulkDeleted: () => void;
}) {
  const [all, setAll] = useState(false);
  const { sort, toggle, sorted } = useSort();
  const ccs = clubCountries(ds);
  const years = yearsFor(ds, filter.cc);
  const year = years.includes(filter.year) ? filter.year : years.find((y) => y >= 1975) ?? years[0];
  const many = filter.cc === ALL;
  const set = (f: Partial<ClubFilter>) => { setAll(false); setFilter({ ...filter, ...f }); };

  // Ohne Zwischenspeicher: der Datensatz wird an Ort und Stelle geändert (≈ 2.000 Vereine, schnell genug).
  const base = many ? ccs.flatMap((cc) => rowsOf(ds, cc)) : rowsOf(ds, filter.cc);
  const shown = sorted(orderRows(ds, base, filter, year), (x, k) => {
    if (k === 'name') return x.name;
    if (k === 'short') return shortOf(x.r);
    if (k === 'city') return cityOf(x.r);
    if (k === 'land') return COUNTRY_BY_CC[x.r.cc]?.name ?? x.r.cc;
    if (k === 'tier') return TIER_RANK[x.tier] * 1000 + x.place;
    return '';
  });
  const page = all || shown.findIndex((x) => x.r.id === sel) >= PAGE ? shown : shown.slice(0, PAGE);
  const active = !!filter.q || !!filter.tier;
  const keyOf = (r: ClubRow) => `${r.cc}:${r.id}`;
  const { marks, toggle: mark, allOn, toggleAll, clear } = useMarks(shown.map((x) => keyOf(x.r)));
  const marked = shown.filter((x) => marks.has(keyOf(x.r))).map((x) => x.r);
  // Liga 1975/76 der Startvereine nur über die Startaufstellung der Karteikarte.
  const lockStart = year === 1975 && (many || filter.cc === 'ger' || filter.cc === 'gdr');

  return (
    <>
      <div className="ed-fbar f4" data-act="club-filter">
        <label className="ed-fsearch"><Icon name="search" size={15} />
          <input value={filter.q} placeholder="Name, Stadt, Kürzel" onChange={(e) => set({ q: e.target.value })} data-act="club-search" />
        </label>
        <Select className="ed-sel" value={filter.cc} onChange={(v) => set({ cc: v })} data-act="club-country"
          options={[{ value: ALL, label: 'Alle Länder' }, ...ccs.map((cc) => ({ value: cc, label: COUNTRY_BY_CC[cc]?.name ?? cc }))]} />
        <Select className="ed-sel" value={String(year)} onChange={(v) => set({ year: Number(v) })} data-act="club-year"
          options={years.map((y) => ({ value: String(y), label: seasonLabelOf(y) }))} title="Saison" />
        <Select className="ed-sel" value={filter.tier} onChange={(v) => set({ tier: v })} data-act="club-tier" options={TIER_OPTS} />
      </div>
      <div className="ed-fcount">
        <b>{base.length}</b><span>Vereine{many ? ' in allen Ländern' : ` in ${COUNTRY_BY_CC[filter.cc]?.name ?? filter.cc}`}{active ? ` · ${shown.length} im Filter` : ''}</span>
        {active && <button type="button" className="ed-link" onClick={() => set({ q: '', tier: '' })}>Filter zurücksetzen</button>}
        {!active && !marked.length && <span className="ed-hint ed-mark-hint">Kästchen markiert, Umschalt+Klick einen Bereich</span>}
      </div>
      <div className="ed-tscroll">
        <table className={`ed-table ed-rows ed-club-list ${many ? 'many' : ''}`}>
          <colgroup><col className="c-mk" /><col /><col className="c-short" /><col className="c-city" />{many && <col className="c-land" />}<col className="c-tier" /><col className="c-col" /></colgroup>
          <thead>
            <tr>
              <th className="ed-mk"><button type="button" className={`chk ${allOn ? 'on' : ''}`} aria-label="alle im Filter markieren" title="alle im Filter markieren" data-act="mark-all" onClick={toggleAll} /></th>
              <SortTh k="name" label="Verein" sort={sort} onSort={toggle} />
              <SortTh k="short" label="Kürzel" sort={sort} onSort={toggle} />
              <SortTh k="city" label="Stadt" sort={sort} onSort={toggle} />
              {many && <SortTh k="land" label="Land" sort={sort} onSort={toggle} />}
              <SortTh k="tier" label={`Liga ${seasonLabelOf(year)}`} sort={sort} onSort={toggle} />
              <th>Farben</th>
            </tr>
          </thead>
          <tbody>
            {page.map((x) => {
              const c = colorsOf(x.r);
              const def = COUNTRY_BY_CC[x.r.cc];
              return (
                <tr key={`${x.r.cc}-${x.r.id}`} data-rowid={x.r.id} data-tier={x.tier} className={`${x.r.id === sel ? 'sel' : ''} ${marks.has(keyOf(x.r)) ? 'marked' : ''}`} onClick={() => onSelect(x.r)}>
                  <td className="ed-mk" onClick={(e) => { e.stopPropagation(); mark(keyOf(x.r), e.shiftKey); }}><button type="button" className={`chk ${marks.has(keyOf(x.r)) ? 'on' : ''}`} aria-label="markieren" data-act="mark" /></td>
                  <td><span className="ed-nm"><ClubCrest club={crestOf(ds, x.r)} size={26} /><span className="ed-nm-t">{x.name}</span></span></td>
                  <td>{shortOf(x.r)}</td>
                  <td>{cityOf(x.r)}</td>
                  {many && <td title={def?.name}><span className="ed-land"><CountryFlag country={def?.key ?? ''} height={12} noLink /><span className="ed-land-n">{def?.name}</span></span></td>}
                  <td>{x.tier ? <span className="ed-tierc"><span>{tierName(x.r.cc, x.tier, year, ds.worldData?.[x.r.cc])}</span><em>{x.place}.</em></span> : <span className="ed-dim">–</span>}</td>
                  <td><span className="ed-swatch" style={{ background: c.primary }} /><span className="ed-swatch" style={{ background: c.secondary }} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!shown.length && <div className="ed-empty">Kein Verein passt zum Filter.</div>}
        {page.length < shown.length && <button type="button" className="b3 b3-s ed-more" data-act="table-more" onClick={() => setAll(true)}>Alle {shown.length} zeigen</button>}
      </div>
      {marked.length > 0 && <BulkBar rows={marked} fields={bulkFields(ds, year, lockStart)} noun={['Verein', 'Vereine']} onApply={onBulk} onClear={clear}
        onDelete={() => { for (const r of marked) deleteClub(ds, r); clear(); onBulkDeleted(); }} />}
      <div className="ed-lfoot" hidden={marked.length > 0}>
        <button type="button" className="b3 b3-s" data-act="club-add" onClick={onAdd} disabled={many} title={many ? 'Erst ein Land wählen' : undefined}><Icon name="plus" size={15} /> Neuer Verein</button>
        <span className="ed-hint">Sortiert nach Liga und Tabellenplatz; Klick öffnet die Karteikarte.</span>
      </div>
    </>
  );
}
