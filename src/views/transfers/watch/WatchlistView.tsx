// =============================================================================
// Transfermarkt › Beobachtung (Wunsch Pascal: keine automatischen Listen mehr –
// eigene Listen anlegen und Spieler zwischen ihnen verschieben). Drittes Menü =
// je Beobachtungsliste ein Reiter mit Anzahl (Standardliste „Beobachtet“ zuerst).
// Links die Spielertabelle der gewählten Liste (MarketTable `compact`; je Zeile
// Verhandeln + „Verschieben …“-Auswahl mit „Beobachtung beenden“, für angehakte
// Zeilen dieselben Aktionen in der Kopfzeile), rechts „Deine Listen“ (wählen,
// anlegen; Umbenennen/Löschen für die gewählte Liste) und das Jugend-Scouting. Logik: game/watchlist.ts.
// CSS 28-watchlists.css (Präfix `.wl-`).
// =============================================================================
import { EmptyStage, photoFor } from '../../../ui/photo/PhotoKit';
import { openScreen } from '../../../ui/screenOpener';
import { yearOf } from '../../../engine/economy';
import { ScoutBulkButton } from '../../../components/scouting/ScoutBulkButton';
import { useState } from 'react';
import type { Game } from '../../../game/state';
import { poolRows, type PoolRow } from '../../../game/playerPool';
import { rowsFor } from '../../../game/marketView';
import {
  createList, DEFAULT_LIST_ID, deleteList, moveToList, renameList, unwatch, watchIds, watchLists,
  WATCH_LISTS_MAX, WATCH_MAX, WATCH_NAME_MAX, type WatchList, listLabel } from '../../../game/watchlist';
import { DashBox, DashPage, Empty } from '../../../ui/DashPage';
import Select, { type SelectOption } from '../../../ui/Select';
import { SubTabsPage, useSubTab } from '../../../ui/SubTabs';
import { MarketTable } from '../MarketTable';
import { YouthScoutBox } from '../YouthScoutBox';
import { TalkButton, usePlayerModal, useTalk } from '../TransfersView';

const REMOVE = '__remove';

/** Auswahl „Verschieben …“: andere Listen, Trenner, Beobachtung beenden. */
function moveOptions(lists: readonly WatchList[], current: string): SelectOption[] {
  const others = lists.filter((l) => l.id !== current);
  return [
    ...others.map((l, i) => ({ value: l.id, label: listLabel(l.name), text: listLabel(l.name), group: i === 0 ? 'Verschieben nach' : undefined, disabled: l.ids.length >= WATCH_MAX })),
    { value: REMOVE, label: 'Beobachtung beenden', text: 'Beobachtung beenden', divider: others.length > 0 },
  ];
}

/** Zeilen einer Liste: volle Spieler und Weltspieler (verschwundene fallen weg). */
function rowsOfList(g: Game, listId: string): PoolRow[] {
  const byId = new Map(poolRows(g).rows.map((r) => [r.id, r]));
  return watchIds(g, listId)
    .map((id) => byId.get(id) ?? (g.players[id] ? rowsFor(g, [g.players[id]])[0] : undefined))
    .filter((r): r is PoolRow => !!r && r.clubId !== g.managedClubId);
}

export function BeobachtungView({ g, onChange = () => {} }: { g: Game; onChange?: () => void }) {
  const [tab, setTab] = useSubTab<string>('transfers.beobachtung', DEFAULT_LIST_ID);
  const { open, modal } = usePlayerModal(g);
  const talk = useTalk(g, onChange);
  const [note, setNote] = useState<string | null>(null);
  const lists = watchLists(g);
  const active = lists.find((l) => l.id === tab) ?? lists[0];
  const counts = new Map(lists.map((l) => [l.id, watchIds(g, l.id).length]));
  const rows = rowsOfList(g, active.id);
  const opts = moveOptions(lists, active.id);

  const act = (ids: string[], v: string, done?: () => void) => {
    if (!ids.length) return;
    const err = v === REMOVE ? (unwatch(g, ids), null) : moveToList(g, ids, v);
    setNote(err);
    if (!err) done?.();
    onChange();
  };

  return (
    <SubTabsPage active={active.id} onSelect={(t) => { setNote(null); setTab(t); }}
      tabs={lists.map((l) => ({ id: l.id, label: listLabel(l.name), count: counts.get(l.id) ?? 0 }))}>
      <DashPage className="wl-page">
        <DashBox title={listLabel(active.name)} info="beobachtung" span={1} rows={2} flush className={!rows.length && active.id === DEFAULT_LIST_ID ? 'pk-box pk-narrow' : ''} right={<span className="dnote">{active.ids.length} / {WATCH_MAX}</span>}>
          {rows.length ? (
            <MarketTable g={g} rows={rows} onOpen={open} compact filtered
              bulk={(ids, clear) => (<>
                <ScoutBulkButton g={g} ids={ids} clear={clear} />
                <Select size="s" width="auto" popWidth={240} value={null} placeholder={`${ids.length} verschieben`} options={opts}
                  onChange={(v) => act(ids, v, clear)} title="Angehakte Spieler in eine andere Liste verschieben oder die Beobachtung beenden" />
              </>)}
              action={(r) => (
                <span className="wl-act">
                  {r.player ? <TalkButton g={g} p={r.player} onTalk={talk.open} /> : null}
                  <Select size="s" width="auto" popWidth={240} value={null} placeholder="Verschieben" options={opts} align="right"
                    onChange={(v) => act([r.id], v)} title="In eine andere Liste verschieben oder die Beobachtung beenden" />
                </span>
              )} />
          ) : (
active.id === DEFAULT_LIST_ID ? (
            <EmptyStage src={photoFor(yearOf(g.calendar.currentDate), { press: ['trainer'], news: ['scouting'] }, 'empty-watch')}
              cap="Beobachtung" title="Noch niemand auf der Liste" sub="Merk dir Spieler, die dich interessieren: Hier siehst du sie gesammelt, mit Stärke, Potenzial und Vertrag."
              actions={[{ label: 'Spieler suchen', onClick: () => openScreen('spielerpool'), primary: true }]}
              steps={[
                { t: 'Spieler finden', s: 'im Transfermarkt oder Spielerpool' },
                { t: '„Beobachten“ wählen', s: 'in der Spielerinfo oder im Rechtsklick-Menü' },
                { t: 'Vergleichen und handeln', s: 'Scout schicken, Gespräch führen, Angebot machen' },
              ]} />
          ) : (
            <Empty icon="watchlist">Diese Liste ist leer. Verschiebe Spieler aus einer anderen Liste hierher.</Empty>
          ))}
          {(note || talk.err) && <div className="dnote wl-err">{note ?? talk.err}</div>}
        </DashBox>

        <ListsBox g={g} active={active.id} counts={counts} onSelect={(id) => { setNote(null); setTab(id); }} onChange={onChange} />
        <YouthScoutBox g={g} onChange={onChange} />
        {modal}
        {talk.modal}
      </DashPage>
    </SubTabsPage>
  );
}

type Edit = { kind: 'rename'; id: string; name: string } | { kind: 'delete'; id: string } | null;

/** Box „Deine Listen“: Liste wählen, anlegen, umbenennen, löschen (Standardliste nicht löschbar). */
function ListsBox({ g, active, counts, onSelect, onChange }: {
  g: Game; active: string; counts: Map<string, number>; onSelect: (id: string) => void; onChange: () => void;
}) {
  const [name, setName] = useState('');
  const [edit, setEdit] = useState<Edit>(null);
  const [err, setErr] = useState<string | null>(null);
  const lists = watchLists(g);
  const full = lists.length >= WATCH_LISTS_MAX;

  const create = () => {
    const r = createList(g, name);
    if (typeof r === 'string') { setErr(r); return; }
    setErr(null); setName(''); onChange(); onSelect(r.id);
  };
  const rename = () => {
    if (edit?.kind !== 'rename') return;
    const e = renameList(g, edit.id, edit.name);
    setErr(e);
    if (!e) { setEdit(null); onChange(); }
  };
  const remove = (id: string) => {
    const e = deleteList(g, id);
    setErr(e); setEdit(null);
    if (!e) { if (id === active) onSelect(DEFAULT_LIST_ID); onChange(); }
  };

  return (
    <DashBox title="Deine Listen" info="beobachtungslisten" right={<span className="dnote">{lists.length} / {WATCH_LISTS_MAX}</span>}>
      <div className="wl-lists">
        {lists.map((l) => {
          const n = counts.get(l.id) ?? 0;
          if (edit?.kind === 'rename' && edit.id === l.id) return (
            <div key={l.id} className="wl-row edit">
              <input className="wl-in" autoFocus value={edit.name} maxLength={WATCH_NAME_MAX} aria-label="Neuer Name der Liste"
                onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                onKeyDown={(e) => { if (e.key === 'Enter') rename(); if (e.key === 'Escape') { setEdit(null); setErr(null); } }} />
              <button type="button" className="b3 b3-s b3-primary" onClick={rename}>Speichern</button>
              <button type="button" className="b3 b3-s" onClick={() => { setEdit(null); setErr(null); }}>Abbrechen</button>
            </div>
          );
          if (edit?.kind === 'delete' && edit.id === l.id) return (
            <div key={l.id} className="wl-row edit ask">
              <span className="wl-ask">„{listLabel(l.name)}“ löschen?{n ? ` ${n} Spieler werden nicht mehr beobachtet.` : ''}</span>
              <button type="button" className="b3 b3-s b3-primary" onClick={() => remove(l.id)}>Löschen</button>
              <button type="button" className="b3 b3-s" onClick={() => setEdit(null)}>Abbrechen</button>
            </div>
          );
          return (
            <div key={l.id} className={`wl-row ${l.id === active ? 'on' : ''}`}>
              <button type="button" className="wl-name" title={listLabel(l.name)} aria-current={l.id === active ? 'true' : undefined} onClick={() => { setEdit(null); setErr(null); onSelect(l.id); }}>
                <span>{listLabel(l.name)}</span>{l.id === DEFAULT_LIST_ID && <small>Standard</small>}
              </button>
              <span className="wl-n">{n}</span>
            </div>
          );
        })}
      </div>
      {/* Umbenennen/Löschen für die gewählte Liste (Standardliste: nur umbenennen) */}
      <div className="wl-tools">
        <button type="button" className="b3 b3-s" disabled={!!edit} onClick={() => { const l = lists.find((x) => x.id === active); if (l) { setErr(null); setEdit({ kind: 'rename', id: l.id, name: l.name }); } }}>Umbenennen</button>
        <button type="button" className="b3 b3-s" disabled={!!edit || active === DEFAULT_LIST_ID}
          title={active === DEFAULT_LIST_ID ? 'Die Standardliste lässt sich nicht löschen.' : undefined}
          onClick={() => { setErr(null); setEdit({ kind: 'delete', id: active }); }}>Löschen</button>
      </div>
      <div className="wl-new">
        <input className="wl-in" value={name} maxLength={WATCH_NAME_MAX} disabled={full} aria-label="Name der neuen Liste"
          placeholder={full ? `Höchstens ${WATCH_LISTS_MAX} Listen` : 'Neue Liste, z. B. Rechtsverteidiger'}
          onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') create(); }} />
        <button type="button" className="b3 b3-s" disabled={full || !name.trim()} onClick={create}>Anlegen</button>
      </div>
      <div className="dnote wl-err">{err ?? ''}</div>
    </DashBox>
  );
}
