// =============================================================================
// Aufstellung: Kaderliste links (Startelf / Ersatzbank / Reserve) mit Spalten
// und Sortierung je Abschnitt. Zeilen sind Ziehquelle und Ablageziel.
// =============================================================================
import { YouthCallTag } from '../player/YouthCallTag';
import SuspensionCard from '../status/SuspensionCard';
import FaceThumb from '../FaceThumb';
import { PlayerCell } from '../playerList/PlayerListCells';
import { vColor } from '../../ui/format';
import { useState, type PointerEvent as RPE, type ReactNode } from 'react';
import type { Player, Position } from '../../types';
import { POSITION_NAMES_DE, positionSuitability, suitabilityColor } from '../../engine/positions';
import { PlayerFitness, PlayerFreshness, PlayerMorale, MORALE_100, playerMorale100, fitness100 } from '../status';
import { PosTag } from '../PosBadge';
import { fitProps, listFit } from './FitGlow';

export interface ListRow { p: Player; pos: Position | null; slotId?: string; benchIndex?: number }

type SortKey = 'pos' | 'nr' | 'name' | 'eig' | 'fr' | 'fit' | 'moral' | 'note' | 'st';
const POS_ORDER: Position[] = ['TW', 'LIB', 'IV', 'RV', 'LV', 'DM', 'ZM', 'RM', 'LM', 'OM', 'RA', 'LA', 'HS', 'MS'];

const fmtNote = (p: Player) => (p.seasonStats?.ratedMatches ? p.seasonStats.averageRating.toFixed(1).replace('.', ',') : '–');
const isOut = (p: Player) => p.availability !== 'available' || !!p.injury || p.suspensionMatches > 0;

export function rowSuit(r: ListRow): number {
  return positionSuitability(r.p, r.pos ?? r.p.naturalPosition);
}

function sortVal(r: ListRow, k: SortKey, idx: number): number | string {
  const p = r.p;
  switch (k) {
    case 'nr': return p.shirtNumber ?? 99;
    case 'name': return p.lastName;
    case 'eig': return -rowSuit(r);
    case 'fr': return -(p.frische ?? 100);
    case 'fit': return -fitness100(p);
    case 'moral': return -playerMorale100(p);
    case 'note': return p.seasonStats?.ratedMatches ? -p.seasonStats.averageRating : 1; // Note 0–10: beste zuerst
    case 'st': return -p.overall;
    default: return r.slotId || r.benchIndex != null ? idx : POS_ORDER.indexOf(p.naturalPosition) * 100 - p.overall / 100;
  }
}

// Spalten nach dem Transfermarkt-Vorbild (Paket 5, Wunsch Pascal 12/2026): Spieler mit Gesicht,
// Name und darunter Rückennummer + Stammposition; Erklärung der Spaltenköpfe per title.
// Sortierung nach Nr./Name über die Spielerspalte (Klick sortiert nach Name).
const COLS: [SortKey, string, string, string, string?][] = [
  ['pos', 'Pos.', 'Position in der Aufstellung bzw. Stammposition', 'pl-w-slot'],
  ['name', 'Spieler', 'Name (darunter Rückennummer und Stammposition)', 'pl-w-player'],
  ['eig', 'Eig.', 'Eignung auf der Position (Reserve: Stammposition)', 'pl-w-suit', 'ctr'],
  ['fr', 'Frische', 'Frische (Zustand)', 'pl-w-icon-s', 'ctr'],
  ['fit', 'Fitness', 'Fitness (Grundkondition)', 'pl-w-icon-s', 'ctr'],
  ['moral', 'Moral', 'Moral', 'pl-w-icon-s', 'ctr'],
  ['note', 'Note', 'Durchschnittsnote der Saison', 'pl-w-note', 'ctr'],
  ['st', 'Stärke', 'Gesamtstärke', 'pl-w-ov', 'ctr'],
];

/** Abschnitt eines Ablageziels: Startelf (Slots/xi), Bank oder Reserve. */
const drop2kind = (k: string | null) => !k ? null : k.startsWith('slot:') || k === 'xi' ? 'xi' : k.startsWith('bench:') ? 'bench' : k === 'reserve' ? 'reserve' : null;

/** Unbesetzter Platz der Startelf (bleibt in der Liste als leere Position stehen). */
export interface FreeSlot { slotId: string; pos: Position }

export default function SquadList({ xi, free = [], slotOrder = [], bench, reserve, benchSize, captainId, hover, dragId, full, glowSrcPos, onDown }: {
  xi: ListRow[]; free?: FreeSlot[]; slotOrder?: string[]; bench: ListRow[]; reserve: ListRow[]; benchSize: number; captainId: string | null;
  hover: string | null; dragId: string | null; full: 'bench' | 'xi' | null;
  /** Beim Ziehen vom Feld (FitGlow): Position des gezogenen Spielers; Bank/Reserve leuchten nach ihrer Eignung dafür. */
  glowSrcPos?: Position | null;
  onDown: (e: RPE, p: Player) => void;
}) {
  const [sort, setSort] = useState<SortKey>('pos');
  const sorted = (rows: ListRow[]) => rows.map((r, i) => ({ r, v: sortVal(r, sort, i) }))
    .sort((a, b) => (a.v < b.v ? -1 : a.v > b.v ? 1 : 0)).map((x) => x.r);

  const row = (r: ListRow) => {
    const p = r.p;
    const glow = listFit(glowSrcPos, p, !!r.slotId);
    const suit = glow ?? rowSuit(r);
    const drop = r.slotId ? `slot:${r.slotId}` : r.benchIndex != null ? `bench:${r.benchIndex}` : 'reserve';
    const fp = fitProps(glow);
    const flag = p.injury || p.availability === 'injured' ? <span className="lu-flag neg">verletzt</span>
      : p.suspensionMatches > 0 ? <SuspensionCard p={p} size={18} /> : null;
    return (
      <tr key={p.id} className={`lu-row ${hover === drop && drop !== 'reserve' && !full ? 'over' : ''} ${dragId === p.id ? 'dragging' : ''} ${isOut(p) ? 'out' : ''} ${fp.cls}`}
        style={fp.style} data-lu-drop={drop} data-pid={p.id} onPointerDown={(e) => onDown(e, p)}>
        <td className="lu-c-pos"><PosTag pos={r.pos ?? p.naturalPosition} className={r.pos ? undefined : 'lu-pos-dim'} /></td>
        <td className="pl-c-player">
          <PlayerCell r={{ id: p.id, name: p.fullName, pos: p.naturalPosition, age: p.age, player: p }}
            sub={<>{p.shirtNumber ? <span className="lu-nr">{p.shirtNumber}</span> : null}{POSITION_NAMES_DE[p.naturalPosition] ?? p.naturalPosition}</>}
            tag={<>{captainId === p.id && <span className="lu-cap" title="Kapitän">K</span>}<YouthCallTag p={p} short />{flag}</>} />
        </td>
        <td className="ctr"><span className="lu-suit" style={{ borderColor: suitabilityColor(suit) }} title={glow != null && glowSrcPos ? `Eignung auf ${glowSrcPos}` : undefined}>{suit}</span></td>
        <td className="ctr"><PlayerFreshness p={p} /></td>
        <td className="ctr"><PlayerFitness p={p} /></td>
        <td className="ctr"><PlayerMorale p={p} /></td>
        <td className="ctr mk-num">{fmtNote(p)}</td>
        <td className="ctr mk-num"><b className="mk-ov" style={{ color: vColor(p.overall) }}>{p.overall}</b></td>
      </tr>
    );
  };

  const freeRow = (f: FreeSlot) => {
    const drop = `slot:${f.slotId}`;
    return (
      <tr key={`free-${f.slotId}`} className={`lu-row lu-row-free ${hover === drop && !full ? 'over' : ''}`} data-lu-drop={drop}>
        <td className="lu-c-pos"><PosTag pos={f.pos} /></td>
        <td className="pl-c-player"><span className="pl-player"><span className="pl-face"><FaceThumb size={136 / 3} /></span><span className="pl-who"><span className="pl-name lu-free">frei</span></span></span></td>
        <td /><td /><td /><td /><td /><td />
      </tr>
    );
  };
  /** Startelf: bei Sortierung nach Position in Formationsreihenfolge mit leeren Plätzen dazwischen, sonst leere Plätze am Ende. */
  const xiBody = () => {
    if (sort === 'pos' && slotOrder.length) {
      const bySlot = new Map(xi.map((r) => [r.slotId, r]));
      const freeBy = new Map(free.map((f) => [f.slotId, f]));
      return slotOrder.map((id) => { const r = bySlot.get(id); if (r) return row(r); const f = freeBy.get(id); return f ? freeRow(f) : null; });
    }
    return [...sorted(xi).map(row), ...free.map(freeRow)];
  };

  const kind = drop2kind(hover);
  const section = (title: string, count: string, drop: string, rows: ListRow[], empty?: string, body?: ReactNode) => (
    <tbody className={`lu-sec lu-sec-${drop.split(':')[0]} ${kind === drop2kind(drop) && !hover?.startsWith('slot:') ? (full ? 'full' : 'over') : ''}`} data-lu-drop={drop}>
      <tr className="lu-sec-head" data-lu-drop={drop}><td colSpan={COLS.length}><span>{title}</span><span className="lu-sec-n">{count}</span></td></tr>
      {body ?? rows.map(row)}
      {!rows.length && !body && empty && <tr className="lu-row-empty" data-lu-drop={drop}><td colSpan={COLS.length}>{empty}</td></tr>}
    </tbody>
  );

  return (
    <div className="mk pl own lu-pl">
      <div className="mk-scroll lu-list">
      <table className="dtable mk-table pl-table">
        <thead>
          <tr>{COLS.map(([k, label, title, w, cls]) => (
            <th key={k} title={title} className={`mk-sort ${w} ${cls ?? ''} ${sort === k ? 'on' : ''}`} data-flex={k === 'name' ? '' : undefined} onClick={() => setSort(k)}>
              {label}{sort === k ? <span className="mk-sort-dir">▼</span> : null}
            </th>
          ))}</tr>
        </thead>
        {section('Startelf', `${xi.length}/11`, 'xi', xi, undefined, xiBody())}
        {section('Ersatzbank', `${bench.length}/${benchSize}`, 'bench:end', sorted(bench), 'Spieler hierher ziehen')}
        {section('Reserve', `${reserve.length}`, 'reserve', sorted(reserve), 'Keine weiteren Spieler')}
      </table>
      </div>
    </div>
  );
}
