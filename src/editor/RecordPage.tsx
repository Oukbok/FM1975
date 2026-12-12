import { ReactNode, useRef, useState } from 'react';
import Icon from '../components/Icon';
import { useNavTarget } from './nav';
import { applyCsv, downloadText, toCsv } from './csv';
import { Cell, Col, duplicateRow } from './TableEditor';
import { CardSec } from './sections/LegendCard';

// =============================================================================
// Liste + Karteikarte für einfache Datensatz-Listen (Umbau 12/2026, Bereiche „Regeln & Welt“):
// links eine sortierte, durchsuchbare Liste, rechts die Karte des gewählten Eintrags mit Feldern
// in Abschnitten (Spaltenbeschreibung `Col` wie im TableEditor). Neu/Duplizieren/Löschen nur, wo
// der Bereich `makeRow` angibt. Für Tests: Zeilen `tr[data-rowid]`, Karte `.ed-rpcard`,
// Knöpfe `rp-new`, `rp-dup`, `rp-del`, `rp-search`, `csv-export`, `csv-import`.
// =============================================================================
export interface ListCol<T> { label: string; cls?: string; num?: boolean; render: (r: T) => ReactNode }
export interface FieldGroup { title: string; cols: Col[]; explain?: ReactNode }

interface Props<T> {
  memoKey: string;
  rows: T[];
  idOf: (r: T) => string;
  titleOf: (r: T) => string;
  subOf?: (r: T) => ReactNode;
  searchOf: (r: T) => string;
  listTitle: string;
  noun: [string, string];
  listCols: ListCol<T>[];
  groups: FieldGroup[] | ((r: T) => FieldGroup[]);
  explain: ReactNode;
  hint?: ReactNode;
  sortBy?: (a: T, b: T) => number;
  makeRow?: () => T;
  onChange: () => void;
  /** Spalten für CSV-Export/-Import (Standard: alle Felder der Karte, Kennung zuerst). */
  csvCols?: Col[];
  csvName: string;
  extra?: (r: T) => ReactNode;
}

const memos: Record<string, { id: string; q: string }> = {};
const WIDE = new Set(['longtext', 'list', 'multi']);

export function RecordPage<T extends object>(p: Props<T>) {
  const target = useNavTarget();
  const [st, setSt] = useState(() => ({ ...(memos[p.memoKey] ?? { id: '', q: '' }), ...(target?.id ? { id: target.id } : {}) }));
  const set = (x: Partial<typeof st>) => setSt((s) => (memos[p.memoKey] = { ...s, ...x }));
  const fileRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState('');
  const ql = st.q.trim().toLowerCase();
  const order = p.rows.map((r, i) => ({ r, i }));
  if (p.sortBy) order.sort((a, b) => p.sortBy!(a.r, b.r) || a.i - b.i);
  const shown = order.filter(({ r }) => !ql || p.searchOf(r).toLowerCase().includes(ql));
  const cur = p.rows.find((r) => p.idOf(r) === st.id) ?? shown[0]?.r ?? p.rows[0];
  const groups = cur ? (typeof p.groups === 'function' ? p.groups(cur) : p.groups) : [];
  const add = (row: T) => { p.rows.push(row); p.onChange(); set({ id: p.idOf(row), q: '' }); };
  const del = () => {
    if (!cur) return;
    const at = p.rows.indexOf(cur);
    p.rows.splice(at, 1);
    p.onChange();
    set({ id: p.rows[Math.min(at, p.rows.length - 1)] ? p.idOf(p.rows[Math.min(at, p.rows.length - 1)]) : '' });
  };
  const csvCols = (): Col[] => {
    if (p.csvCols) return p.csvCols;
    const all = (typeof p.groups === 'function' ? (p.rows[0] ? p.groups(p.rows[0]) : []) : p.groups).flatMap((g) => g.cols);
    const id = all.filter((c) => ['id', 'key'].includes(c.key));
    return [...id, ...all.filter((c) => !id.includes(c))];
  };
  const exportCsv = () => downloadText(`${p.csvName}.csv`, toCsv(shown.map(({ r }) => r), csvCols()));
  const importCsv = async (f?: File) => {
    if (!f) return;
    const r = applyCsv(p.rows, csvCols(), await f.text(), p.makeRow);
    setNote(`CSV: ${r.updated} geändert, ${r.added} neu${r.skipped ? `, ${r.skipped} übersprungen` : ''}${r.bad.length ? ` – ${r.bad.join(' · ')}` : ''}`);
    p.onChange();
  };
  return (
    <div className={`ed-rec ed-rp ed-rp-${p.memoKey}`}>
      <div className="ed-box ed-rec-list">
        <div className="ed-box-h"><span className="ed-box-t">{p.listTitle}</span></div>
        <div className="ed-box-b">
          <div className="ed-fbar ed-rp-fbar">
            <label className="ed-fsearch"><Icon name="search" size={15} />
              <input value={st.q} placeholder="Suchen" data-act="rp-search" onChange={(e) => set({ q: e.target.value })} /></label>
            {p.makeRow && <button type="button" className="b3 b3-s" data-act="rp-new" onClick={() => add(p.makeRow!())}><Icon name="plus" size={15} /> Neu</button>}
          </div>
          <div className="ed-fcount"><b>{shown.length}</b> {shown.length === 1 ? p.noun[0] : p.noun[1]}{p.hint && <span className="ed-hint">· {p.hint}</span>}</div>
          <div className="ed-tscroll">
            <table className="ed-table ed-rows ed-rp-list">
              <colgroup>{p.listCols.map((c, i) => <col key={i} className={c.cls} />)}</colgroup>
              <thead><tr>{p.listCols.map((c, i) => <th key={i} className={c.num ? 'num' : undefined}>{c.label}</th>)}</tr></thead>
              <tbody>
                {shown.map(({ r, i }) => (
                  <tr key={`${p.idOf(r)}-${i}`} data-rowid={p.idOf(r)} className={r === cur ? 'sel' : ''} onClick={() => set({ id: p.idOf(r) })}>
                    {p.listCols.map((c, j) => <td key={j} className={c.num ? 'num' : undefined}>{c.render(r)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="ed-lfoot ed-rp-foot">
            <span className="ed-hint">{note}</span>
            <button type="button" className="b3 b3-s" data-act="csv-export" title="Sichtbare Einträge als CSV (Semikolon, für Tabellenprogramme)" onClick={exportCsv}>CSV-Export</button>
            <button type="button" className="b3 b3-s" data-act="csv-import" title="CSV einlesen: Einträge mit bekannter ID werden geändert, neue angehängt" onClick={() => fileRef.current?.click()}>CSV-Import</button>
            <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void importCsv(f); }} />
          </div>
        </div>
      </div>
      <div className="ed-box ed-rec-card">
        {cur ? (
          <div className="ed-card2 ed-rpcard" key={p.rows.indexOf(cur)}>
            <div className="ed-chead">
              <div className="ed-chead-t">
                <div className="ed-chead-n">{p.titleOf(cur) || '(ohne Namen)'}</div>
                {p.subOf && <div className="ed-chead-s">{p.subOf(cur)}</div>}
              </div>
              {p.makeRow && (
                <div className="ed-rp-acts">
                  <button type="button" className="b3 b3-s" data-act="rp-dup" onClick={() => add(duplicateRow(p.rows, cur))}>Duplizieren</button>
                  <button type="button" className="b3 b3-s" data-act="rp-del" onClick={del}>Löschen</button>
                </div>
              )}
            </div>
            <div className="ed-cbody">
              <div className="ed-explain">{p.explain}</div>
              {groups.map((g) => (
                <CardSec key={g.title} title={g.title}>
                  {g.explain && <div className="ed-hint ed-rp-gx">{g.explain}</div>}
                  <div className="ed-rp-form">
                    {g.cols.map((c) => (
                      <label key={c.key} className={`ed-field ${WIDE.has(c.type ?? 'text') ? 'wide' : ''} ${c.type === 'bool' ? 'isbool' : ''}`}>
                        <span className="ed-label">{c.label}</span>
                        <Cell row={cur as Record<string, unknown>} col={c} onChange={p.onChange} />
                        {c.hint && <span className="ed-hint">{c.hint}</span>}
                      </label>
                    ))}
                  </div>
                </CardSec>
              ))}
              {p.extra?.(cur)}
            </div>
          </div>
        ) : <div className="ed-empty">Keine Einträge.</div>}
      </div>
    </div>
  );
}
