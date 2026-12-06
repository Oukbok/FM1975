import { useMemo, useRef, useState } from 'react';
import Icon from '../../components/Icon';
import { CountryFlag } from '../../components/competition/CountryFlag';
import { Dataset } from '../../data/dataset/schema';
import { markRemoved } from '../../data/dataset/upgrade';
import { AMATEUR_REGIONS, type AmateurRegion, type AmateurTown } from '../../data/world/amateurTowns';
import { COUNTRY_BY_CC, WORLD_COUNTRIES } from '../../data/world/countries';
import Select from '../../ui/Select';
import { BulkBar, useMarks, type BulkField } from '../BulkBar';
import { applyCsv, downloadText, toCsv } from '../csv';
import type { Col } from '../TableEditor';
import { useNavTarget } from '../nav';
import { CardSec } from './LegendCard';
import { builtinPools, editPool, poolOf, poolStatus, takenTowns, townSig } from './pool/model';

// =============================================================================
// AMATEUR-POOL JE LAND (Umbau 12/2026, Wunsch Pascal: „wie Vereine“, für jedes Land änderbar).
// Links alle Länder mit Zahl der Orte und Bedarf, rechts die Karteikarte eines Landes: Orte in
// Reihenfolge (die ersten werden zuerst Vereine), Deutschland mit Region. Datensatz-Feld
// `amateurPools` (data/dataset/amateurPools.ts), im Spiel: data/world/deepTowns.ts, data/poolTowns.ts.
// Für Tests: Länderzeilen `tr[data-cc]`, Karte `.ed-plcard`, Orte `tr[data-town]`, `[data-act=pl-*]`.
// =============================================================================
let memo = { cc: 'ger', q: '', tq: '' };

function CountryList({ ds, cc, q, setQ, onSelect }: { ds: Dataset; cc: string; q: string; setQ: (q: string) => void; onSelect: (cc: string) => void }) {
  const ql = q.trim().toLowerCase();
  const rows = WORLD_COUNTRIES.filter((d) => !ql || d.name.toLowerCase().includes(ql) || d.cc === ql);
  const low = WORLD_COUNTRIES.filter((d) => !poolStatus(ds, d.cc).ok).length;
  return (
    <>
      <div className="ed-fbar">
        <label className="ed-fsearch"><Icon name="search" size={15} />
          <input value={q} placeholder="Land suchen" data-act="pl-search" onChange={(e) => setQ(e.target.value)} /></label>
      </div>
      <div className="ed-fcount"><b>{rows.length}</b> Länder{low > 0 && <span className="ed-hint">· {low} mit zu wenigen Orten</span>}</div>
      <div className="ed-tscroll">
        <table className="ed-table ed-rows ed-pl-list">
          <colgroup><col /><col className="c-n" /><col className="c-n" /><col className="c-st" /></colgroup>
          <thead><tr><th>Land</th><th className="num">Orte</th><th className="num">Richtwert</th><th>Stand</th></tr></thead>
          <tbody>
            {rows.map((d) => {
              const s = poolStatus(ds, d.cc);
              return (
                <tr key={d.cc} data-cc={d.cc} className={d.cc === cc ? 'sel' : ''} onClick={() => onSelect(d.cc)}>
                  <td><span className="ed-land"><CountryFlag country={d.key} height={14} noLink /><span className="ed-nm-t">{d.name}</span></span></td>
                  <td className="num">{s.free}</td>
                  <td className="num">{s.target}</td>
                  <td><span className={`ed-pl-st ${s.ok ? 'ok' : 'low'}`}>{s.ok ? 'reicht' : 'zu wenig'}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="ed-lfoot"><span className="ed-hint">Orte = freie Orte ohne Verein in den Ligadaten. Richtwert = Bedarf der tiefsten Ligaebenen plus Reserve.</span></div>
    </>
  );
}

function AddTowns({ onAdd }: { onAdd: (towns: string[]) => void }) {
  const [v, setV] = useState('');
  const add = () => { const t = v.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean); if (t.length) { onAdd(t); setV(''); } };
  return (
    <div className="ed-pl-add">
      <input className="ed-input" value={v} placeholder="Ort eintragen – mehrere mit Komma trennen" data-act="pl-add-input"
        onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add(); }} />
      <button type="button" className="b3 b3-s" data-act="pl-add" disabled={!v.trim()} onClick={add}><Icon name="plus" size={15} /> Hinzufügen</button>
    </div>
  );
}

export function PoolSection({ ds, onChange }: { ds: Dataset; onChange: () => void }) {
  const target = useNavTarget();
  const [st, setSt] = useState(() => (target?.cc ? { ...memo, cc: target.cc, tq: target.id ?? '' } : memo));
  const set = (p: Partial<typeof memo>) => setSt((s) => (memo = { ...s, ...p }));
  const d = COUNTRY_BY_CC[st.cc] ?? WORLD_COUNTRIES[0];
  const cc = d.cc;
  const ger = cc === 'ger';
  const list = poolOf(ds, cc);
  const taken = useMemo(() => takenTowns(ds, cc), [ds, cc, list.length]);
  const s = poolStatus(ds, cc);
  const tq = st.tq.trim().toLowerCase();
  const shown = list.map((t, i) => ({ t, i })).filter(({ t }) => !tq || t.town.toLowerCase().includes(tq));
  const { marks, toggle: mark, allOn, toggleAll, clear } = useMarks(shown.map((x) => x.t.town));
  const marked = marks.size ? editPool(ds, cc).filter((t) => marks.has(t.town)) : [];
  const builtinList = builtinPools()[cc] ?? [];
  const custom = !!ds.amateurPools?.[cc] && JSON.stringify(ds.amateurPools[cc]) !== JSON.stringify(builtinList);

  const edit = (fn: (l: AmateurTown[]) => void) => { fn(editPool(ds, cc)); onChange(); };
  const remove = (towns: string[]) => edit((l) => {
    const gone = new Set(towns);
    for (const t of towns) markRemoved(ds, `pool:${cc}:${t}`);
    l.splice(0, l.length, ...l.filter((t) => !gone.has(t.town)));
  });
  const add = (towns: string[]) => edit((l) => {
    const have = new Set(l.map((t) => t.town.toLowerCase()));
    for (const town of towns) {
      if (have.has(town.toLowerCase())) continue;
      have.add(town.toLowerCase());
      l.push(ger ? { town, region: 'west' } : { town });
      if (ds.removed) ds.removed = ds.removed.filter((k) => k !== `pool:${cc}:${town}`);
    }
  });
  const move = (i: number, dir: -1 | 1) => edit((l) => { const j = i + dir; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; });
  const reset = () => { if (ds.amateurPools) delete ds.amateurPools[cc]; if (ds.removed) ds.removed = ds.removed.filter((k) => !k.startsWith(`pool:${cc}:`)); clear(); onChange(); };

  // CSV (englische Spalten wie im Datensatz: town;region) für Tabellenprogramme.
  const cols: Col[] = [{ key: 'town', label: 'Ort' }, ...(ger ? [{ key: 'region', label: 'Region', type: 'select' as const, options: AMATEUR_REGIONS }] : [])];
  const fileRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState('');
  const exportCsv = () => downloadText(`amateur-pool-${cc}.csv`, toCsv(list, cols));
  const importCsv = async (f?: File) => {
    if (!f) return;
    const text = await f.text();
    const l = editPool(ds, cc);
    const r = applyCsv(l, cols, text, (): AmateurTown => (ger ? { town: '', region: 'west' } : { town: '' }));
    l.splice(0, l.length, ...l.filter((t) => t.town.trim()));
    for (const t of l) if (ds.removed) ds.removed = ds.removed.filter((k) => k !== `pool:${cc}:${t.town}`);
    setNote(`CSV: ${r.updated} geändert, ${r.added} neu${r.bad.length ? ` – ${r.bad.join(' · ')}` : ''}`);
    onChange();
  };

  const bulkFields: BulkField<AmateurTown>[] = ger
    ? [{ key: 'region', label: 'Region', options: AMATEUR_REGIONS, get: (t) => t.region, set: (t, v) => { t.region = v as AmateurRegion; } }]
    : [];

  return (
    <div className="ed-rec ed-pool">
      <div className="ed-box ed-rec-list">
        <div className="ed-box-h"><span className="ed-box-t">Länder</span></div>
        <div className="ed-box-b">
          <CountryList ds={ds} cc={cc} q={st.q} setQ={(q) => set({ q })} onSelect={(c) => { clear(); set({ cc: c, tq: '' }); }} />
        </div>
      </div>
      <div className="ed-box ed-rec-card">
        <div className="ed-card2 ed-plcard" key={cc}>
          <div className="ed-chead">
            <span className="ed-chead-crest"><CountryFlag country={d.key} height={40} noLink /></span>
            <div className="ed-chead-t">
              <div className="ed-chead-n">Amateur-Pool {d.name}</div>
              <div className="ed-chead-s"><span>{list.length} Orte, davon {s.free} ohne Verein</span>{custom && <span className="ed-tag">geändert</span>}</div>
              <div className="ed-chead-c"><span className={`ed-pl-st ${s.ok ? 'ok' : 'low'}`}>{s.ok ? 'reicht für das Ligasystem' : `zu wenig: Richtwert ${s.target}`}</span></div>
            </div>
          </div>
          <div className="ed-cbody">
            <CardSec title="Wofür">
              <div className="ed-explain">
                {ger
                  ? <>Unterhalb der untersten Liga liegt ein Pool an Amateurvereinen, aus dem Aufsteiger nachrücken. Reformen wie neue Regionalligen holen viele Pool-Vereine in die Pyramide; dann entstehen neue Amateurvereine aus diesen Orten – der Reihe nach, nur Orte ohne Verein im Spiel. Die Region bestimmt die Staffel (Nord/West/Süd) bzw. den DDR-Pool.</>
                  : <>Unter den echten Vereinen des Landes entstehen erfundene Vereine aus diesen Orten: für die tieferen Ligen ({s.need ? `bis zu ${s.need} Vereine in Ebene 3/4` : `${d.name} spielt mit zwei Ebenen`}) und als Nachschub, wenn Ligen wachsen. Der Verein heißt wie der Ort in Landesform; Orte mit Verein in den Ligadaten werden übersprungen.</>}
              </div>
              <dl className="ed-facts">
                <div><dt>Orte im Pool</dt><dd data-act="pl-count">{list.length}</dd></div>
                <div><dt>davon ohne Verein</dt><dd>{s.free}</dd></div>
                <div><dt>Bedarf Ebene 3/4</dt><dd>{s.need || '–'}</dd></div>
                <div><dt>Richtwert</dt><dd>{s.target}</dd></div>
              </dl>
            </CardSec>
            <CardSec title="Orte">
              <AddTowns onAdd={add} />
              <div className="ed-fbar ed-pl-fbar">
                <label className="ed-fsearch"><Icon name="search" size={15} />
                  <input value={st.tq} placeholder="Ort suchen" data-act="pl-town-search" onChange={(e) => set({ tq: e.target.value })} /></label>
                <button type="button" className="b3 b3-s" data-act="csv-export" title="Orte als CSV (Semikolon, für Tabellenprogramme)" onClick={exportCsv}>CSV-Export</button>
                <button type="button" className="b3 b3-s" data-act="csv-import" title="CSV einlesen: bekannte Orte werden geändert, neue angehängt" onClick={() => fileRef.current?.click()}>CSV-Import</button>
                <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void importCsv(f); }} />
                <button type="button" className="b3 b3-s" data-act="pl-reset" disabled={!custom} onClick={reset}>Eingebaute Liste wiederherstellen</button>
              </div>
              {note && <div className="ed-note">{note}</div>}
              <table className="ed-table ed-rows ed-pl-towns">
                <colgroup><col className="c-mk" /><col className="c-i" /><col />{ger && <col className="c-reg" />}<col className="c-x" /><col className="c-a" /></colgroup>
                <thead><tr>
                  <th className="ed-mk"><button type="button" className={`chk ${allOn ? 'on' : ''}`} aria-label="alle im Filter markieren" data-act="mark-all" onClick={toggleAll} /></th>
                  <th className="num">#</th><th>Ort</th>{ger && <th>Region</th>}<th>Im Spiel</th><th />
                </tr></thead>
                <tbody>
                  {shown.map(({ t, i }) => {
                    const has = taken.has(townSig(cc, t.town));
                    return (
                      <tr key={t.town} data-town={t.town} className={`${marks.has(t.town) ? 'marked' : ''} ${has ? 'off' : ''}`}>
                        <td className="ed-mk" onClick={(e) => mark(t.town, e.shiftKey)}><button type="button" className={`chk ${marks.has(t.town) ? 'on' : ''}`} aria-label="markieren" data-act="mark" /></td>
                        <td className="num ed-dim">{i + 1}</td>
                        <td className="ed-nm-t">{t.town}</td>
                        {ger && <td><Select className="ed-sel ed-sel-s" value={t.region ?? 'west'} options={AMATEUR_REGIONS} data-act="pl-region"
                          onChange={(v) => edit((l) => { const x = l.find((y) => y.town === t.town); if (x) x.region = v as AmateurRegion; })} /></td>}
                        <td className="ed-dim">{has ? 'hat schon Verein' : 'frei'}</td>
                        <td className="ed-pl-a">
                          <button type="button" className="ed-ib" title="nach oben" aria-label="nach oben" disabled={!i || !!tq} onClick={() => move(i, -1)}><Icon name="navDown" size={14} className="ed-up" /></button>
                          <button type="button" className="ed-ib" title="nach unten" aria-label="nach unten" disabled={i === list.length - 1 || !!tq} onClick={() => move(i, 1)}><Icon name="navDown" size={14} /></button>
                          <button type="button" className="ed-ib danger" title="Ort aus dem Pool löschen" aria-label="entfernen" onClick={() => remove([t.town])}><Icon name="close" size={14} /></button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!shown.length && <div className="ed-empty">{list.length ? 'Kein Ort passt zur Suche.' : 'Noch keine Orte – das Spiel nimmt dann zweite Vereine bestehender Städte („Stadt Blau“).'}</div>}
            </CardSec>
          </div>
          {marked.length > 0 && <BulkBar rows={marked} fields={bulkFields} noun={['Ort', 'Orte']} onApply={onChange} onDelete={() => { remove(marked.map((t) => t.town)); clear(); }} onClear={clear} />}
        </div>
      </div>
    </div>
  );
}
