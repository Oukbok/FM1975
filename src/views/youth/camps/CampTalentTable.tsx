// =============================================================================
// JUGEND › JUGENDCAMPS › Box „Talente in den Camps“ (Wunsch Pascal 12/2026: „die Jugendspieler
// sollen so wie auf dem Transfermarkt als Tabelle dargestellt werden mit der Option sie
// auszuwählen und das Profil anzugucken“). Gleiche Bausteine wie views/transfers/MarketTable.tsx
// (components/playerList/PlayerListCells.tsx, CSS 28-playerlist.css): Kästchen · Spieler (Gesicht,
// Info-Knopf, Name, Position ausgeschrieben) · Alter · Nat. · Camp (Land, darunter Stufe) · Pos. · Stärke
// (Spanne ±3–5, game/knowledge.ts `markCampGuess`) · Potenzial (Sterne) · Wechsel · Übernehmen. Spaltenköpfe sortieren (absteigend → aufsteigend →
// Grundsortierung). Klick wählt die Zeile (Pfeil hoch/runter wechselt), Doppelklick öffnet das
// Spielerprofil, Strg/Umschalt markiert mehrere („n übernehmen“ in der Kopfzeile), Rechtsklick
// öffnet ein kleines Menü (Profil, Übernehmen). Camp-Talente sind keine Spieler im Spielstand:
// Profil und Infokarte zeigen die Vorschau `campKidPreview` (game/youthCamps.ts).
// =============================================================================
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { PlayerCell, PosCell, usePlayerListKeys } from '../../../components/playerList/PlayerListCells';
import { NatFlagTip } from '../../../components/competition/CountryFlag';
import { StarRating } from '../../../components/StarRating';
import PlayerModal from '../../../components/PlayerModal';
import Icon from '../../../components/Icon';
import { joinAge, type CampSite } from '../../../data/youthCampSites';
import { ORIGINS } from '../../../data/origins';
import { campKidPreview, kidAge, kidReady, levelDef, type CampKid, type OwnCamp } from '../../../game/youthCamps';
import type { Game } from '../../../game/state';
import { useMultiSelect } from '../../../ui/useMultiSelect';
import { modalHost } from '../../../ui/modalHost';
import { nextProfileZ } from '../../../ui/stackZ';
import { ovSpan } from '../../../game/knowledge';
import { vColor } from '../../../ui/format';

export interface CampRow { c: OwnCamp; k: CampKid; s: CampSite }
type SortKey = 'name' | 'age' | 'camp' | 'ov' | 'pot' | 'join';
interface Sort { k: SortKey; dir: 1 | -1 }
const nextSort = (s: Sort | null, k: SortKey): Sort | null => (s?.k === k ? (s.dir === -1 ? { k, dir: 1 } : null) : { k, dir: k === 'name' || k === 'camp' ? 1 : -1 });

export function CampTalentTable({ g, rows, onTake, empty }: {
  g: Game; rows: CampRow[];
  /** Übernehmen (Rückgabe: Fehlertext oder null) – mehrere nacheinander bei der Mehrfachauswahl. */
  onTake: (list: CampRow[]) => void;
  empty?: ReactNode;
}) {
  const today = g.calendar.currentDate;
  const [sort, setSort] = useState<Sort | null>(null);
  const [selId, setSelId] = useState<string | null>(null);
  const [profile, setProfile] = useState<{ id: string; z: number } | null>(null);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);

  const preview = (r: CampRow) => campKidPreview(g, r.s.id, r.k.id);
  const joinYear = (r: CampRow) => r.k.born + joinAge(r.s, today);
  const val = (k: SortKey, r: CampRow): number | string => {
    switch (k) {
      case 'name': return r.k.name;
      case 'age': return kidAge(r.k, today);
      case 'camp': return r.s.name;
      case 'ov': return ovSpan(preview(r)!, g).mid;
      case 'pot': return r.k.st[0] + r.k.st[1];
      case 'join': return kidReady(g, r.s, r.k) ? 0 : joinYear(r);
    }
  };
  const shown = useMemo(() => !sort ? rows : [...rows].sort((a, b) => {
    const va = val(sort.k, a), vb = val(sort.k, b);
    return (typeof va === 'string' ? va.localeCompare(vb as string) : va - (vb as number)) * sort.dir;
  }), [rows, sort, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const ids = useMemo(() => shown.map((r) => r.k.id), [shown]);
  const byId = useMemo(() => new Map(shown.map((r) => [r.k.id, r])), [shown]);
  const ms = useMultiSelect(ids);
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  usePlayerListKeys(ids, selId, setSelId, bodyRef);

  const openProfile = (id: string) => { setMenu(null); setProfile({ id, z: nextProfileZ() }); };
  const pr = profile ? byId.get(profile.id) : undefined;
  const pp = pr ? preview(pr) : undefined;
  const marked = shown.filter((r) => ms.has(r.k.id));
  const markedReady = marked.filter((r) => kidReady(g, r.s, r.k));

  const th = (k: SortKey, label: ReactNode, cls = '') => (
    <th className={`mk-sort ${cls} ${sort?.k === k ? 'on' : ''}`} onClick={() => setSort(nextSort(sort, k))}>
      {label}{sort?.k === k ? <span className="mk-sort-dir">{sort.dir === -1 ? '▼' : '▲'}</span> : null}
    </th>
  );
  const blockText = (r: CampRow) => `${r.k.name} darf erst mit ${joinAge(r.s, today)} wechseln (Regel des Weltverbands zum Schutz Minderjähriger).`;
  const menuRow = menu ? byId.get(menu.id) : undefined;

  return (
    <div className="mk pl side ycx-talents">
      <div className="mk-bar">
        <span className="mk-count"><b>{rows.length.toLocaleString('de-DE')}</b><span>{rows.length === 1 ? 'Talent' : 'Talente'}</span></span>
        {ms.count > 0 && <span className="muted">{ms.count} ausgewählt</span>}
        {ms.count > 0 && (
          <span className="mk-bulk">
            <button className="b3 b3-s" disabled={!markedReady.length} title={markedReady.length ? undefined : 'Keins der ausgewählten Talente darf schon wechseln.'}
              onClick={() => { onTake(markedReady); ms.clear(); }}>{markedReady.length} übernehmen</button>
          </span>
        )}
      </div>
      {!rows.length ? empty : (
        <div className="mk-scroll">
          <table className="dtable mk-table pl-table">
            <thead><tr>
              <th className="mk-c-check pl-w-check" />
              {th('name', 'Spieler', 'pl-w-player')}
              {th('age', 'Alter', 'ctr pl-w-age')}
              <th className="ctr pl-w-nat">Nat.</th>
              {th('camp', 'Camp', 'pl-w-club')}
              <th className="pl-w-pos">Pos.</th>
              {th('ov', 'Stärke', 'ctr pl-w-ov')}
              {th('pot', 'Potenzial', 'pl-w-pot')}
              {th('join', 'Wechsel', 'ycx-w-join')}
              <th className="pl-w-act" />
            </tr></thead>
            <tbody ref={bodyRef}>
              {shown.map((r) => {
                const { k, s, c } = r;
                const ready = kidReady(g, s, k);
                const sel = ms.has(k.id);
                const pv = preview(r), ov = pv ? ovSpan(pv, g) : null;
                const like = { id: k.id, name: k.name, pos: k.pos, age: kidAge(k, today), born: k.born, face: k.face };
                return (
                  <tr key={k.id} data-pid={k.id} className={`clickable ${sel ? 'msel' : selId === k.id ? 'sel' : ''}`} aria-selected={selId === k.id}
                    onMouseDown={ms.onMouseDown} onClick={(e) => { if (!ms.click(e, k.id)) setSelId(k.id); }}
                    onDoubleClick={() => openProfile(k.id)}
                    onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); setSelId(k.id); setMenu({ id: k.id, x: e.clientX, y: e.clientY }); }}>
                    <td className="mk-c-check" onClick={(e) => { e.stopPropagation(); ms.click({ ...e, ctrlKey: true, metaKey: false, shiftKey: e.shiftKey } as unknown as React.MouseEvent, k.id); }}>
                      <span className={`mk-box ${sel ? 'on' : ''}`} role="checkbox" aria-checked={sel} aria-label={`${k.name} markieren`} />
                    </td>
                    <td className="pl-c-player"><PlayerCell r={like} resolve={() => preview(r)} /></td>
                    <td className="ctr mk-num">{like.age}</td>
                    <td className="ctr"><span className="mk-nat"><NatFlagTip nat={ORIGINS[s.id]?.nationality ?? ''} height={64 / 3} /></span></td>
                    <td className="pl-c-club">
                      <span className="pl-who"><span className="pl-cname">{s.name}</span><span className="pl-sub">{c.level ? levelDef(c.level).name : 'im Bau'}</span></span>
                    </td>
                    <td className="nowrap pl-c-pos"><PosCell r={like} /></td>
                    <td className="ctr nowrap mk-num">{ov ? <b className="mk-ov" style={{ color: vColor(ov.mid) }} title={`Geschätzt ${ov.lo}–${ov.hi}: im Camp nie genau bekannt`}>{ov.lo}–{ov.hi}</b> : '–'}</td>
                    <td className="nowrap"><StarRating lo={k.st[0]} hi={k.st[1]} size={88 / 3} label="Potenzial" /></td>
                    <td className="pl-c-club">
                      <span className="pl-who">
                        <span className="pl-cname">{ready ? 'jetzt möglich' : `Sommer ${joinYear(r)}`}</span>
                        <span className="pl-sub">{ready ? `ab ${joinAge(s, today)} Jahren erlaubt` : `ab ${joinAge(s, today)} Jahren`}</span>
                      </span>
                    </td>
                    <td className="num nowrap" onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
                      <button className="b3 b3-s" disabled={!ready} title={ready ? undefined : blockText(r)} onClick={() => onTake([r])}>Übernehmen</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {menu && menuRow && createPortal(
        <div className="pcm-layer" onMouseDown={() => setMenu(null)} onContextMenu={(e) => { e.preventDefault(); setMenu(null); }}>
          <div className="pcm" role="menu" style={{ left: Math.min(menu.x, window.innerWidth - 348), top: Math.min(menu.y, window.innerHeight - 160), width: 340 }}
            onMouseDown={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === 'Escape') setMenu(null); }}>
            <div className="pcm-head">
              <PosCell r={{ id: menuRow.k.id, name: menuRow.k.name, pos: menuRow.k.pos, age: 0 }} />
              <span className="pcm-name">{menuRow.k.name}</span>
              <span className="pcm-sub">{kidAge(menuRow.k, today)} J. · Camp {menuRow.s.name}</span>
            </div>
            <div className="pcm-group">
              <button type="button" role="menuitem" autoFocus className="pcm-item" onClick={() => openProfile(menuRow.k.id)}>
                <Icon name="info" size={16} /> <span>Profil anzeigen</span>
              </button>
            </div>
            <div className="pcm-group">
              {(() => {
                const ready = kidReady(g, menuRow.s, menuRow.k);
                return (
                  <button type="button" role="menuitem" className="pcm-item" aria-disabled={!ready || undefined} title={ready ? undefined : blockText(menuRow)}
                    onClick={() => { if (ready) { setMenu(null); onTake([menuRow]); } }}>
                    <Icon name="youth" size={16} /> <span>In die Jugend übernehmen</span>
                  </button>
                );
              })()}
            </div>
          </div>
        </div>,
        document.body,
      )}
      {pp && createPortal(
        <PlayerModal player={pp} today={today} season={g.season} tag={`${pr!.s.name} · ${pr!.c.level ? levelDef(pr!.c.level).name : 'im Bau'}`} zIndex={profile!.z} onClose={() => setProfile(null)} />,
        modalHost(),
      )}
    </div>
  );
}
