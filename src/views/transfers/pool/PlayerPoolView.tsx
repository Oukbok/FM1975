// =============================================================================
// TRANSFERS › SPIELERPOOL (Wunsch Pascal): alle Spieler der Welt
// -----------------------------------------------------------------------------
// Voreinstellung „Weltbeste“ (nach geschätzter Stärke), Seiten zu 100 Spielern.
// Gleiche Tabelle wie der Transfermarkt (MarketTable, Wunsch Pascal), Filter-Popup
// in der Reiterleiste, Verhandeln in der Zeile; Klick wählt den Spieler für die
// Spielerinfo-Box rechts (Scouten/Beobachten dort), Doppelklick → Profil.
// Unbekannte Spieler zeigen nur geschätzte Spannen (game/playerPool.ts).
// =============================================================================
import { useMemo, useState } from 'react';
import PlayerModal from '../../../components/PlayerModal';
import { poolRows, type PoolRow } from '../../../game/playerPool';
import { marketInfoRows } from '../../../game/marketView';
import { activeJob } from '../../../game/scoutingGame';
import { homeCountryOf, type Game } from '../../../game/state';
import { activeTalks, startTalk, talkBlocker } from '../../../game/transferTalks';
import { rowTalkBlocker } from '../../../game/talentTransfer';
import { countryName, materializeWorldPlayer, worldPreviewPlayer } from '../../../game/worldPool';
import type { Player } from '../../../types';
import { DashBox, DashPage, Empty } from '../../../ui/DashPage';
import { InfoTip } from '../../../ui/InfoTip';
import { SubTabsPage, useSubTab } from '../../../ui/SubTabs';
import { openContractScreen } from '../../../screens/contract/contractOpen';
import { MarketTable, sortRows, type MarketSort, type MarketSortKey } from '../MarketTable';
import { MarketInfoBox } from '../MarketInfoBox';
import { EMPTY_FILTER, FilterButton, filterCount, passes, type MarketFilter } from '../MarketFilter';

type Preset = 'best' | 'talents' | 'youth' | 'home' | 'abroad' | 'scouted';
const PAGE = 100;
const PRESET_LABEL: Record<Preset, string> = { best: 'Weltbeste', talents: 'Talente bis 21', youth: 'Jugend bis 18', home: 'Deutschland', abroad: 'Ausland', scouted: 'Gescoutet' };
const PRESET_SORT: Record<Preset, MarketSortKey> = { best: 'ability', talents: 'potential', youth: 'potential', home: 'ability', abroad: 'ability', scouted: 'ability' };


export function PlayerPoolView({ g, onChange = () => {} }: { g: Game; onChange?: () => void }) {
  const [preset, setPreset] = useSubTab<Preset>('transfers.pool', 'best');
  const [f, setF] = useState<MarketFilter>(EMPTY_FILTER);
  const [sort, setSort] = useState<MarketSort | null>(null);
  const [page, setPage] = useState(0);
  const [profile, setProfile] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const today = g.calendar.currentDate;
  const { rows } = poolRows(g);
  const all = useMemo(() => rows.filter((r) => r.clubId !== g.managedClubId), [rows, g.managedClubId]);
  const info = useMemo(() => marketInfoRows(g, all),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [all, today, g.scouting?.reports && Object.keys(g.scouting.reports).length, (g.transferTalks ?? []).length]);

  const key: MarketSort = sort ?? { k: PRESET_SORT[preset], dir: -1 };
  const list = useMemo(() => {
    const out = all.filter((r) => {
      if (preset === 'talents' && r.age > 21) return false;
      if (preset === 'youth' && r.age > 18) return false;
      if (preset === 'home' && r.country !== 'Deutschland') return false;
      if (preset === 'abroad' && r.country === 'Deutschland') return false;
      if (preset === 'scouted' && !(g.scouting?.reports[r.id] || activeJob(g, r.id))) return false;
      return passes(f, r, info.get(r.id), homeCountryOf(g).toUpperCase());
    });
    return sortRows(out, info, key);
  }, [all, info, preset, f, key.k, key.dir, g]);
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const pg = Math.min(page, pages - 1);
  const shown = list.slice(pg * PAGE, pg * PAGE + PAGE);
  // Spielerinfo-Box wie im Transfermarkt (Wunsch Pascal): Klick wählt, Doppelklick öffnet das Profil.
  const [selId, setSelId] = useState<string | null>(null);
  const selRow = shown.find((r) => r.id === selId) ?? shown[0];
  const countries = useMemo(() => [...new Set(rows.map((r) => r.country))].filter((c) => c !== 'Deutschland').sort((a, b) => countryName(a).localeCompare(countryName(b))), [rows]);

  const negotiate = (r: PoolRow) => {
    let p: Player | null | undefined = r.player;
    if (r.kind === 'world') p = materializeWorldPlayer(g, r.id);
    if (!p) { setMsg('Spieler nicht gefunden.'); return; }
    const res = startTalk(g, p.id);
    if (typeof res === 'string') { setMsg(res); return; }
    setMsg(null); onChange(); openContractScreen({ kind: 'transfer', talkId: res.id });
  };
  const prof = profile ? g.players[profile] ?? g.youthPlayers?.[profile] ?? worldPreviewPlayer(g, profile) : undefined;

  return (
    <SubTabsPage active={preset} onSelect={(p) => { setPreset(p); setSort(null); setPage(0); }}
      tabs={(Object.keys(PRESET_LABEL) as Preset[]).map((p) => ({ id: p, label: PRESET_LABEL[p] }))}
      extra={<>
        <FilterButton f={f} onChange={(x) => { setF(x); setPage(0); }} pool countries={countries} />
        {/* Blättern rechts in der Leiste: die Box hat keinen eigenen Kopf mehr (Name steht im Bereichskopf) */}
        <span className="sub3-right">
          <InfoTip k="spielerpool" />
          <button className="dchip b3-s" disabled={pg === 0} onClick={() => setPage(pg - 1)} aria-label="Vorige Seite">‹</button>
          <span className="muted sub3-page-n">Seite {pg + 1} / {pages}</span>
          <button className="dchip b3-s" disabled={pg >= pages - 1} onClick={() => setPage(pg + 1)} aria-label="Nächste Seite">›</button>
        </span>
      </>}>
      <DashPage className="mk-split">
        <DashBox bare title="Spielerpool" span={1} rows={2} flush className="mk-box-wide">
          {shown.length ? (
            <MarketTable g={g} rows={shown} info={info} count={list.length} filtered={filterCount(f) > 0} scoutToggle={false}
              sort={key} onSort={(s) => { setSort(s); setPage(0); }} onOpen={(id) => setProfile(id)} selectedId={selRow?.id ?? null} onSelect={setSelId}
              extra={msg ? <span className="pool-msg">{msg}</span> : <span className="muted">Doppelklick öffnet das Profil · Scouten verringert die Spannen</span>}
              action={(r) => {
                const running = activeTalks(g).some((t) => t.playerId === r.id);
                const block = running ? null : rowTalkBlocker(g, r) ?? (r.player ? talkBlocker(g, r.player) : null);
                return (
                  <span className="dbtnrow">
                    {/* Scouten/Vormerken sitzt in der Spielerinfo-Box rechts (MarketInfoBox) */}
                    <button className="dchip" aria-disabled={!!block || undefined} title={block ?? undefined} onClick={() => { if (!block) negotiate(r); }}>{running ? 'Fortsetzen' : 'Verhandeln'}</button>
                  </span>
                );
              }} />
          ) : <Empty icon="transfers">Keine Spieler zu diesen Vorgaben.</Empty>}
        </DashBox>
        <DashBox bare title="Spielerinfo" span={1} rows={2} className="mib-box">
          {selRow ? <MarketInfoBox g={g} id={selRow.id} row={selRow} info={info.get(selRow.id)} onChange={onChange} /> : <Empty icon="transfers">Kein Spieler gewählt.</Empty>}
        </DashBox>
        {prof && <PlayerModal player={prof} club={g.clubs[prof.clubId]} today={today} season={g.season} onClose={() => setProfile(null)} />}
      </DashPage>
    </SubTabsPage>
  );
}
