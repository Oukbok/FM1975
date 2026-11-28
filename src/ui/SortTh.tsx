// =============================================================================
// Sortierbarer Spaltenkopf für `table.dtable` (Wunsch Pascal).
//  - Klick sortiert nach der Spalte, erneuter Klick dreht die Richtung um.
//  - Der Pfeil hat immer seinen Platz (unsichtbar, solange die Spalte nicht sortiert ist),
//    damit die beim ersten Erscheinen festgeschriebenen Spaltenbreiten (ui/stableTables.ts)
//    beim Umsortieren passen.
//  - Modulweite Komponente: Ein innerhalb der Ansicht definiertes `const Th = () => …` wäre
//    bei jedem Rendern ein neuer Typ – React baut die Kopfzellen dann neu auf und die
//    festgeschriebenen Breiten gehen verloren (Spalten springen).
// =============================================================================
import type { ReactNode } from 'react';

export interface SortState<K extends string> {
  sort: K;
  desc: boolean;
  onSort: (k: K) => void;
}

export function SortTh<K extends string>({ s, k, children, cls, title, pri, flex, mk }: {
  s: SortState<K>; k: K; children: ReactNode; cls?: string; title?: string; pri?: number; flex?: boolean;
  /** Aussehen der Transfermarkt-Tabellen (`.mk-sort`, Pfeil `.mk-sort-dir`). */
  mk?: boolean;
}) {
  const on = s.sort === k;
  if (mk) return (
    <th className={`mk-sort ${cls ?? ''} ${on ? 'on' : ''}`} title={title} data-pri={pri} data-flex={flex ? '' : undefined}
      onClick={() => s.onSort(k)} aria-sort={on ? (s.desc ? 'descending' : 'ascending') : undefined}>
      {children}{on ? <span className="mk-sort-dir">{s.desc ? '▼' : '▲'}</span> : null}
    </th>
  );
  return (
    <th className={`sortable ${cls ?? ''} ${on ? 'sorted' : ''}`} title={title} data-pri={pri} data-flex={flex ? '' : undefined}
      onClick={() => s.onSort(k)} aria-sort={on ? (s.desc ? 'descending' : 'ascending') : undefined}>
      {children}<span className={`sdir${on ? ' on' : ''}`} aria-hidden="true">{on && !s.desc ? '▴' : '▾'}</span>
    </th>
  );
}
