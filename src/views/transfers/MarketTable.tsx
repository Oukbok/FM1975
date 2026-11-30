// =============================================================================
// Spielertabelle für Transfermarkt, Spielerpool und Beobachtung – eine Tabelle, drei Orte
// (Wunsch Pascal 11/2026, freigegebenes Mockup: „So soll jetzt der Transfermarkt und auch der
// Spielerpool angezeigt werden“). Design-Vorbild aller Spielerlisten, Bausteine in
// components/playerList/PlayerListCells.tsx (CLAUDE.md „Design-Vorbild Spielerlisten“).
// Spalten: Auswahl · Spieler (Gesicht, Info-Knopf, Name, darunter Hauptposition) · Alter ·
// Nat. (Flagge) · Verein (Wappen, Name, darunter Land · Liga) · Pos. (≤ 2 Etiketten + „+N“) ·
// Stärke (Zahl/Spanne) · Potenzial (Sterne mit Spanne) · Marktwert (Spanne) · Gehalt/Jahr ·
// Empf. (Kreis) · Kenntnisse (Balken). Kein Rang, kein Verhandeln-Knopf: verhandelt wird über die
// Spielerinfo-Box rechts (Transfermarkt, Spielerpool). Beobachtung (`compact`, ohne Box) behält
// ihre Aktionsspalte (`action`) und lässt das Gehalt weg.
// Spaltenname „Marktwert“ an allen drei Orten: die Zahl ist überall dieselbe Schätzung des Stabs
// (game/knownMoney.ts) – was der Verein wirklich verlangt, zeigt die Spielerinfo-Box als „Ablöse“.
// Zeilen = PoolRow (volle Spieler und Weltspieler), Werte aus game/marketView.ts. Spaltenköpfe
// sortieren – intern oder, mit `sort`/`onSort`, beim Aufrufer (Spielerpool: Seiten über die ganze
// Liste). `onSelect`: Klick wählt die Zeile (Pfeil hoch/runter wechselt), Doppelklick öffnet das
// Profil, beim Öffnen ist der erste Spieler gewählt. Strg/Umschalt markiert mehrere (Rechtsklick-Menü
// über `data-pid`/`data-pidsel`, `bulk` = Aktionen dafür in der Kopfzeile, z. B. „n scouten“).
// Kleine Flächen: Spalten mit `data-pri` fallen weg (ui/stableTables.ts) – zuerst Gehalt, dann Pos.
// CSS: 28-playerlist.css (`.pl-*`), 28-market.css (`.mk-*`).
// =============================================================================
import Short from '../../ui/Short';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { ClubCell, PlayerCell, PosCell, RecCircle, StrengthValue, usePlayerListKeys } from '../../components/playerList/PlayerListCells';
import { NatFlagTip } from '../../components/competition/CountryFlag';
import { KnowledgeBar, StarRating } from '../../components/StarRating';
import { knowWord, poolRows, type PoolRow } from '../../game/playerPool';
import { marketInfoRows, type MarketInfo } from '../../game/marketView';
import type { Game } from '../../game/state';
import { worldPreviewPlayer } from '../../game/worldPool';
import { fmtPriceRange, fmtWageRange, wageHead } from '../../ui/format';
import { InfoTip } from '../../ui/InfoTip';
import { useMultiSelect } from '../../ui/useMultiSelect';
import { clubObj, leagueLabel } from './pool/poolParts';

export type MarketSortKey = 'name' | 'age' | 'ability' | 'potential' | 'value' | 'wage' | 'cur' | 'rec' | 'know';
export interface MarketSort { k: MarketSortKey; dir: 1 | -1 }
const REC_ORDER: Record<string, number> = { '1+': 8, '1': 7, '2+': 6, '2': 5, '2-': 4, '3': 3, '3-': 2, '4': 1, '–': 0 };

/** Sortierwert einer Zeile (auch für den Spielerpool, der selbst sortiert). */
export function marketSortValue(k: MarketSortKey, r: PoolRow, m: MarketInfo): number | string {
  switch (k) {
    case 'name': return r.name;
    case 'age': return r.age;
    case 'ability': return m.est.ov;
    case 'potential': return m.potential.lo + m.potential.hi;
    case 'value': return m.value[0] + m.value[1];
    case 'wage': return m.wage[0] + m.wage[1];
    case 'cur': return m.cur;
    case 'rec': return REC_ORDER[m.rec.grade] ?? 0;
    case 'know': return m.k;
  }
}
export function sortRows(rows: PoolRow[], info: Map<string, MarketInfo>, s: MarketSort): PoolRow[] {
  return [...rows].sort((a, b) => {
    const va = marketSortValue(s.k, a, info.get(a.id)!), vb = marketSortValue(s.k, b, info.get(b.id)!);
    return (typeof va === 'string' ? va.localeCompare(vb as string) : va - (vb as number)) * s.dir;
  });
}
/** Klick auf einen Spaltenkopf: absteigend → aufsteigend → Grundsortierung (null). */
const nextSort = (s: MarketSort | null, k: MarketSortKey): MarketSort | null => (s?.k === k ? (s.dir === -1 ? { k, dir: 1 } : null) : { k, dir: k === 'name' ? 1 : -1 });

export function MarketTable({ g, rows, onOpen, action, compact = false, extra, info: infoIn, sort: sortIn, onSort, selectedId, onSelect, count, scoutToggle = true, bulk }: {
  g: Game; rows: PoolRow[]; onOpen: (id: string) => void;
  /** Aktionsspalte rechts (nur Beobachtung: Verhandeln + Verschieben – dort gibt es keine Spielerinfo-Box) */
  action?: (r: PoolRow) => ReactNode;
  /** Beobachtung: schmalere Box ohne Spielerinfo – ohne Gehalt */
  compact?: boolean;
  /** Zusatz rechts in der Kopfzeile (z. B. Bedarf, Hinweis) */
  extra?: ReactNode;
  /** Liste ist schon gefiltert (Suche, Filter, Mannschaftsteil) – nur noch für Aufrufer, die es setzen */
  filtered?: boolean;
  /** vorberechnete Marktdaten (Transfermarkt, Spielerpool) */
  info?: Map<string, MarketInfo>;
  /** Sortierung beim Aufrufer (dann wird hier nicht sortiert); `null` = Grundsortierung des Aufrufers */
  sort?: MarketSort | null; onSort?: (s: MarketSort | null) => void;
  selectedId?: string | null;
  /** Zeile wählen (Spielerinfo-Box): Klick wählt, Doppelklick öffnet `onOpen`. */
  onSelect?: (id: string) => void;
  /** Trefferzahl, wenn `rows` nur eine Seite davon ist */
  count?: number;
  /** Schalter „Nur gescoutete Spieler“ (Spielerpool hat dafür einen eigenen Reiter) */
  scoutToggle?: boolean;
  /** Aktionen für die angehakten Zeilen, rechts in der Kopfzeile. */
  bulk?: (ids: string[], clear: () => void) => ReactNode;
}) {
  const [onlyScouted, setOnlyScouted] = useState(false);
  const [sortOwn, setSortOwn] = useState<MarketSort | null>(null);
  const sort = onSort ? sortIn ?? null : sortOwn;
  const setSort = onSort ?? setSortOwn;
  const info = useMemo(() => infoIn ?? marketInfoRows(g, rows), [infoIn, g, rows, g.calendar.currentDate]);
  const shown = useMemo(() => {
    const xs = onlyScouted ? rows.filter((r) => info.get(r.id)?.scouted) : rows;
    return !onSort && sort ? sortRows(xs, info, sort) : xs;
  }, [rows, info, onlyScouted, sort, onSort]);
  const world = useMemo(() => poolRows(g).clubs, [g, g.calendar.currentDate]);
  const ids = useMemo(() => shown.map((r) => r.id), [shown]);
  const ms = useMultiSelect(ids);
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  usePlayerListKeys(ids, selectedId, onSelect, bodyRef);

  // Spalten-Wichtigkeit (data-pri, ui/stableTables.ts): höchste Zahl fällt auf kleiner Fläche zuerst weg.
  const th = (k: MarketSortKey, label: ReactNode, cls = '', pri?: number) => (
    <th className={`mk-sort ${cls} ${sort?.k === k ? 'on' : ''}`} data-pri={pri} data-flex={k === 'name' ? '' : undefined} onClick={() => setSort(nextSort(sort, k))}>
      {label}{sort?.k === k ? <span className="mk-sort-dir">{sort.dir === -1 ? '▼' : '▲'}</span> : null}
    </th>
  );
  const total = count ?? shown.length;

  return (
    <div className={`mk pl ${compact ? 'compact' : ''} ${onSelect ? 'side' : ''}`}>
      <div className="mk-bar">
        <span className="mk-count"><b>{total.toLocaleString('de-DE')}</b><span>Spieler gefunden</span></span>
        {scoutToggle && (
          <label className="mk-only-wrap">
            <span>Nur gescoutete Spieler</span>
            <button type="button" className={`toggle mk-only ${onlyScouted ? 'on' : ''}`} aria-pressed={onlyScouted} aria-label="Nur gescoutete Spieler" onClick={() => setOnlyScouted((v) => !v)} />
          </label>
        )}
        {ms.count > 0 && <span className="muted">{ms.count} ausgewählt</span>}
        {bulk && ms.count > 0 && <span className="mk-bulk">{bulk(shown.filter((r) => ms.has(r.id)).map((r) => r.id), ms.clear)}</span>}
        <span className="mk-extra">{extra}</span>
      </div>
      <div className="mk-scroll">
        <table className="dtable mk-table pl-table" {...ms.attr}>
          <thead><tr>
            <th className="mk-c-check pl-w-check" />
            {th('name', 'Spieler', 'pl-w-player')}
            {th('age', 'Alter', 'ctr pl-w-age')}
            <th className="ctr pl-w-nat">Nat.</th>
            <th className="pl-w-club">Verein</th>
            <th className="pl-w-pos" data-pri={3}>Pos.</th>
            {th('ability', <>Stärke<InfoTip k="faehigkeitSterne" /></>, 'num pl-w-ov')}
            {th('potential', <><Short s="Pot.">Potenzial</Short><InfoTip k="potenzial" /></>, 'pl-w-pot')}
            {th('value', <><Short s="Wert">Marktwert</Short><InfoTip k="marktwert" /></>, 'pl-w-money')}
            {!compact && th('wage', wageHead(), 'pl-w-money', 4)}
            {th('rec', <>Empf.<InfoTip k="empfehlung" /></>, 'ctr pl-w-rec')}
            {th('know', <span aria-label="Kenntnisse" title="Kenntnisse" />, 'ctr mk-c-know pl-w-know', 2)}
            {action && <th className="pl-w-act" />}
          </tr></thead>
          <tbody ref={bodyRef}>
            {shown.map((r) => {
              const c = clubObj(g, r.clubId, world);
              const m = info.get(r.id)!;
              const sel = ms.has(r.id);
              return (
                <tr key={r.id} data-pid={r.id} className={`clickable ${sel ? 'msel' : selectedId === r.id ? 'sel' : ''}`}
                  onMouseDown={ms.onMouseDown} onClick={(e) => { if (!ms.click(e, r.id)) (onSelect ?? onOpen)(r.id); }}
                  onDoubleClick={onSelect ? () => onOpen(r.id) : undefined} aria-selected={onSelect ? selectedId === r.id : undefined}>
                  <td className="mk-c-check" onClick={(e) => { e.stopPropagation(); ms.click({ ...e, ctrlKey: true, metaKey: false, shiftKey: e.shiftKey } as unknown as React.MouseEvent, r.id); }}>
                    <span className={`mk-box ${sel ? 'on' : ''}`} role="checkbox" aria-checked={sel} aria-label={`${r.name} markieren`} />
                  </td>
                  <td className="pl-c-player"><PlayerCell r={r} club={c} resolve={() => worldPreviewPlayer(g, r.id)} /></td>
                  <td className="ctr mk-num">{r.age}</td>
                  <td className="ctr"><span className="mk-nat"><NatFlagTip nat={r.nat} height={16} /></span></td>
                  <td className="pl-c-club"><ClubCell id={r.clubId} club={c} sub={leagueLabel(r)} /></td>
                  <td className="nowrap"><PosCell r={r} /></td>
                  <td className="num nowrap mk-num"><StrengthValue e={m.est} /></td>
                  <td className="nowrap"><StarRating lo={m.potential.lo} hi={m.potential.hi} label="Potenzial" note="Mögliche Höchststärke." /></td>
                  <td className="nowrap"><b className="pl-money">{fmtPriceRange(m.value[0], m.value[1])}</b></td>
                  {!compact && <td className="nowrap"><span className="pl-money">{fmtWageRange(m.wage[0], m.wage[1])}</span></td>}
                  <td className="ctr nowrap"><RecCircle rec={m.rec} /></td>
                  <td className="ctr mk-c-know"><KnowledgeBar k={m.k} word={knowWord(m.k)} /></td>
                  {action && <td className="num nowrap" onClick={(e) => e.stopPropagation()}>{action(r)}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
