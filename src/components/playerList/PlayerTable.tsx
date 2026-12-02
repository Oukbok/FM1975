// =============================================================================
// Spielertabelle für eigene Listen nach dem Design-Vorbild Transfermarkt (views/transfers/
// MarketTable.tsx, Paket 5 „Alle Spielertabellen wie im Transfermarkt“, Wunsch Pascal 12/2026).
// Dieselbe Optik (`.mk.pl` + `.pl-table`, CSS 28-playerlist.css): Zeile, Kopf, Schrift, Bilder,
// Abstände × --pl-scale; Spalten fest über `.pl-w-*`, die Spielerspalte nimmt den Rest.
// Zeilen bauen ihre Zellen aus components/playerList/PlayerListCells.tsx (PlayerCell, PosCell …).
//
// Spalten werden beschrieben (`PlCol`): Kopf, Breitenklasse, Zelle, optional Sortierwert.
// Klick auf einen Spaltenkopf: erste Richtung (`desc` = höchster Wert zuerst) → umgekehrt →
// Grundsortierung (`initialSort`, sonst Reihenfolge von `rows`). Bedienung wie im Transfermarkt: Klick wählt
// (`onSelect`) bzw. öffnet (`onOpen`), Doppelklick öffnet bei Auswahl, Pfeil hoch/runter wechselt;
// `data-pid` am `tr` für das Rechtsklick-Menü. Keine Zeilentönung – Zustände stehen als Text in
// der Unterzeile oder als Signal in einer eigenen Spalte.
// =============================================================================
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { usePlayerListKeys } from './PlayerListCells';

export interface PlCol<T> {
  k: string;
  head: ReactNode;
  /** Breitenklasse `pl-w-*` (28-playerlist.css); `pl-w-player` = Rest */
  w: string;
  /** zusätzliche Klasse für Kopf und Zelle (`ctr`, `num`, `nowrap` …) */
  cls?: string;
  /** Sortierwert; ohne = Spalte nicht sortierbar */
  sort?: (r: T) => number | string;
  /** erster Klick: höchster Wert zuerst */
  desc?: boolean;
  /** Erklärung am Spaltenkopf (Tooltip) */
  help?: string;
  /** Zelle fängt Klicks selbst (Auswahlliste, Knopf) – Zeile wählt dann nicht */
  stop?: boolean;
  cell: (r: T) => ReactNode;
}
export interface PlSort { k: string; dir: 1 | -1 }

export function PlayerTable<T>({ rows, rowId, cols, selectedId, onSelect, onOpen, rowCls, initialSort = null, tie, className = '', bar, empty }: {
  rows: T[]; rowId: (r: T) => string; cols: PlCol<T>[];
  selectedId?: string | null;
  /** Klick wählt die Zeile (Info-Box daneben); Doppelklick öffnet dann `onOpen`. */
  onSelect?: (id: string) => void;
  /** Klick (ohne `onSelect`) bzw. Doppelklick öffnet das Profil. */
  onOpen?: (id: string) => void;
  rowCls?: (r: T) => string;
  initialSort?: PlSort | null;
  /** Gleichstand beim Sortieren (Standard: Grundreihenfolge) */
  tie?: (a: T, b: T) => number;
  className?: string;
  /** Kopfleiste über der Tabelle (wie „118 Spieler gefunden“ im Transfermarkt) */
  bar?: ReactNode;
  /** Text bei leerer Liste */
  empty?: ReactNode;
}) {
  const [sort, setSort] = useState<PlSort | null>(initialSort);
  const shown = useMemo(() => {
    const col = sort && cols.find((c) => c.k === sort.k);
    if (!col?.sort) return rows;
    const idx = new Map(rows.map((r, i) => [r, i]));
    const f = col.sort;
    return [...rows].sort((a, b) => {
      const va = f(a), vb = f(b);
      const c = typeof va === 'string' ? va.localeCompare(String(vb), 'de') : va - (vb as number);
      return c * sort!.dir || (tie ? tie(a, b) : 0) || idx.get(a)! - idx.get(b)!;
    });
  }, [rows, cols, sort, tie]);
  const ids = useMemo(() => shown.map(rowId), [shown, rowId]);
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  usePlayerListKeys(ids, selectedId, onSelect, bodyRef);
  const click = (c: PlCol<T>) => {
    if (!c.sort) return;
    const first: 1 | -1 = c.desc ? -1 : 1;
    setSort((s) => (s?.k !== c.k ? { k: c.k, dir: first } : s.dir === first ? { k: c.k, dir: (-first) as 1 | -1 } : initialSort));
  };
  return (
    <div className={`mk pl own ${onSelect ? 'side' : ''} ${className}`}>
      {bar && <div className="mk-bar">{bar}</div>}
      <div className="mk-scroll">
        <table className="dtable mk-table pl-table">
          <thead><tr>
            {cols.map((c) => (
              <th key={c.k} className={`${c.w} ${c.cls ?? ''} ${c.sort ? 'mk-sort' : ''} ${sort?.k === c.k ? 'on' : ''}`} data-flex={c.w === 'pl-w-player' ? '' : undefined}
                title={c.help} onClick={() => click(c)}>
                {c.head}{sort?.k === c.k ? <span className="mk-sort-dir">{sort.dir === -1 ? '▼' : '▲'}</span> : null}
              </th>
            ))}
          </tr></thead>
          <tbody ref={bodyRef}>
            {shown.map((r) => {
              const id = rowId(r);
              return (
                <tr key={id} data-pid={id} className={`clickable ${selectedId === id ? 'sel' : ''} ${rowCls?.(r) ?? ''}`}
                  onClick={() => (onSelect ?? onOpen)?.(id)} onDoubleClick={onSelect && onOpen ? () => onOpen(id) : undefined}
                  aria-selected={onSelect ? selectedId === id : undefined}>
                  {cols.map((c) => (
                    <td key={c.k} className={`${c.cls ?? ''} ${c.w === 'pl-w-player' ? 'pl-c-player' : ''}`} onClick={c.stop ? (e) => e.stopPropagation() : undefined}>{c.cell(r)}</td>
                  ))}
                </tr>
              );
            })}
            {!shown.length && empty && <tr className="pl-empty"><td colSpan={cols.length}>{empty}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
