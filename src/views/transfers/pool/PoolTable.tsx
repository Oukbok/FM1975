// =============================================================================
// TRANSFERMARKT › SPIELERPOOL: Tabelle im Aufbau einer Marktwert-Liste (Wunsch Pascal:
// „genau wie bei Transfermarkt“ – Spalten wie die Marktwert-/Spielersuche-Listen der
// bekannten Fußball-Datenseite, ohne deren Marke): # · Spieler (Gesicht, Info-Knopf, Name,
// darunter die Position ausgeschrieben) · Alter · Nat. · Verein (Wappen, Name, darunter
// Land/Liga) · Marktwert. Werte fremder Spieler sind Schätzungen aus game/marketView.ts
// (Wissenssystem game/knowledge.ts), der Marktwert daher als Spanne.
// Info-Knopf für ALLE Spieler: volle Spieler direkt, Weltspieler über `worldPreviewPlayer`
// erst beim Öffnen. Klick wählt (Spielerinfo-Box rechts), Doppelklick öffnet das Profil,
// Pfeil hoch/runter wechselt die Auswahl; Strg/Umschalt markiert mehrere (Rechtsklick-Menü
// über `data-pid`/`data-pidsel`, z. B. Mehrfach-Scouting). CSS 28-pool.css (`.ptm-*`).
// =============================================================================
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { ClubLink } from '../../../components/club/ClubLink';
import ClubCrest from '../../../components/ClubCrest';
import FaceThumb from '../../../components/FaceThumb';
import { PlayerInfoButton, PlayerInfoButtonLazy } from '../../../components/playerCard/PlayerCardFloat';
import { NatFlagTip } from '../../../components/competition/CountryFlag';
import { LeaderName } from '../../../components/player/LeaderMark';
import { POSITION_NAMES_DE } from '../../../engine/positions';
import { poolRows, type PoolRow } from '../../../game/playerPool';
import type { MarketInfo } from '../../../game/marketView';
import type { Game } from '../../../game/state';
import { worldPreviewPlayer } from '../../../game/worldPool';
import { fmtPriceRange } from '../../../ui/format';
import { InfoTip } from '../../../ui/InfoTip';
import { useMultiSelect } from '../../../ui/useMultiSelect';
import type { MarketSort, MarketSortKey } from '../MarketTable';
import { clubObj, leagueLabel } from './poolParts';

const nextSort = (s: MarketSort, k: MarketSortKey): MarketSort => (s.k === k ? { k, dir: s.dir === -1 ? 1 : -1 } : { k, dir: k === 'name' ? 1 : -1 });

export function PoolTable({ g, rows, info, offset, count, sort, onSort, selectedId, onSelect, onOpen, extra, bulk }: {
  g: Game; rows: PoolRow[]; info: Map<string, MarketInfo>;
  /** Rang der ersten Zeile − 1 (Seiten zu 100 Spielern) */
  offset: number;
  /** Treffer insgesamt (alle Seiten) */
  count: number;
  sort: MarketSort; onSort: (s: MarketSort) => void;
  selectedId: string | null; onSelect: (id: string) => void; onOpen: (id: string) => void;
  extra?: ReactNode;
  /** Aktionen für angehakte Zeilen (z. B. „n scouten“, components/scouting/ScoutBulkButton.tsx) */
  bulk?: (ids: string[], clear: () => void) => ReactNode;
}) {
  const world = useMemo(() => poolRows(g).clubs, [g, g.calendar.currentDate]);
  const ms = useMultiSelect(rows.map((r) => r.id));
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  // Beim Öffnen und wenn die Auswahl aus der Liste fällt (Filter, Reiter, Seite): erster Spieler.
  useEffect(() => {
    if (rows.length && !rows.some((r) => r.id === selectedId)) onSelect(rows[0].id);
  }, [onSelect, rows, selectedId]);
  // Pfeil hoch/runter wechselt die Auswahl – nicht in Eingabefeldern und nicht bei offenem Fenster/Menü.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || e.altKey || e.ctrlKey || e.metaKey) return;
      const a = document.activeElement;
      if (a?.matches('input, textarea, select, [contenteditable="true"], [role="listbox"] *')) return;
      if (document.querySelector('.modal-overlay, [aria-modal="true"], .mk-filter, .pcm-layer')) return;
      const i = rows.findIndex((r) => r.id === selectedId);
      const j = Math.max(0, Math.min(rows.length - 1, (i < 0 ? 0 : i) + (e.key === 'ArrowDown' ? 1 : -1)));
      if (!rows[j]) return;
      e.preventDefault();
      onSelect(rows[j].id);
      bodyRef.current?.querySelector(`tr[data-pid="${CSS.escape(rows[j].id)}"]`)?.scrollIntoView({ block: 'nearest' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onSelect, rows, selectedId]);

  const th = (k: MarketSortKey, label: ReactNode, cls = '') => (
    <th className={`mk-sort ${cls} ${sort.k === k ? 'on' : ''}`} onClick={() => onSort(nextSort(sort, k))}>
      {label}{sort.k === k ? <span className="mk-sort-dir">{sort.dir === -1 ? '▼' : '▲'}</span> : null}
    </th>
  );

  return (
    <div className="mk ptm">
      <div className="mk-bar">
        <span className="mk-count"><b>{count.toLocaleString('de-DE')}</b><span>Spieler gefunden</span></span>
        {ms.count > 0 && <span className="muted">{ms.count} ausgewählt</span>}
        {bulk && ms.count > 0 && <span className="mk-bulk">{bulk(rows.filter((r) => ms.has(r.id)).map((r) => r.id), ms.clear)}</span>}
        <span className="mk-extra">{extra}</span>
      </div>
      <div className="mk-scroll">
        <table className="dtable mk-table ptm-table" {...ms.attr}>
          <colgroup>
            <col className="ptm-w-check" /><col className="ptm-w-rank" /><col /><col className="ptm-w-age" /><col className="ptm-w-nat" /><col className="ptm-w-club" /><col className="ptm-w-value" />
          </colgroup>
          <thead><tr>
            <th className="mk-c-check" />
            <th className="ptm-rank">#</th>
            {th('name', 'Spieler')}
            {th('age', 'Alter', 'ctr')}
            <th className="ctr">Nat.</th>
            <th>Verein</th>
            {th('value', <>Marktwert<InfoTip k="marktwert" /></>, 'num')}
          </tr></thead>
          <tbody ref={bodyRef}>
            {rows.map((r, i) => {
              const c = clubObj(g, r.clubId, world);
              const m = info.get(r.id)!;
              const sel = ms.has(r.id);
              const who = r.player ?? { id: r.id, face: r.face, dateOfBirth: `${r.born}-07-01`, age: r.age, fullName: r.name };
              return (
                <tr key={r.id} data-pid={r.id} className={`clickable ${sel ? 'msel' : selectedId === r.id ? 'sel' : ''}`}
                  onMouseDown={ms.onMouseDown} onClick={(e) => { if (!ms.click(e, r.id)) onSelect(r.id); }}
                  onDoubleClick={() => onOpen(r.id)} aria-selected={selectedId === r.id}>
                  <td className="mk-c-check" onClick={(e) => { e.stopPropagation(); ms.click({ ...e, ctrlKey: true, metaKey: false, shiftKey: e.shiftKey } as unknown as React.MouseEvent, r.id); }}>
                    <span className={`mk-box ${sel ? 'on' : ''}`} role="checkbox" aria-checked={sel} aria-label={`${r.name} markieren`} />
                  </td>
                  <td className="ptm-rank">{offset + i + 1}</td>
                  <td className="ptm-player">
                    <span className="ptm-face"><FaceThumb p={who} club={c} size={34} /></span>
                    <span className="ptm-who">
                      <span className="ptm-name">
                        {r.player ? <PlayerInfoButton p={r.player} /> : <PlayerInfoButtonLazy name={r.name} resolve={() => worldPreviewPlayer(g, r.id)} />}
                        <LeaderName p={r.player} className="mk-pname">{r.name}</LeaderName>
                      </span>
                      <span className="ptm-sub">{POSITION_NAMES_DE[r.pos] ?? r.pos}</span>
                    </span>
                  </td>
                  <td className="ctr mk-num">{r.age}</td>
                  <td className="ctr"><span className="mk-nat"><NatFlagTip nat={r.nat} height={16} /></span></td>
                  <td className="ptm-club">
                    {c ? (
                      <ClubLink id={r.clubId}>
                        <span className="ptm-clubin"><ClubCrest club={c} size={26} />
                          <span className="ptm-who"><span className="ptm-cname">{c.name || c.shortName}</span><span className="ptm-sub">{leagueLabel(r)}</span></span>
                        </span>
                      </ClubLink>
                    ) : <span className="muted">vereinslos</span>}
                  </td>
                  <td className="num nowrap"><b className="ptm-value">{fmtPriceRange(m.value[0], m.value[1])}</b></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
