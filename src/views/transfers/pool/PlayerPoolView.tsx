// =============================================================================
// TRANSFERS › SPIELERPOOL (Wunsch Pascal): alle Spieler der Welt
// -----------------------------------------------------------------------------
// Voreinstellung „Weltbeste“, Seiten zu 100 Spielern. Tabelle im Aufbau einer Marktwert-Liste
// (Wunsch Pascal: „genau wie bei Transfermarkt“, pool/PoolTable.tsx: # · Spieler/Position · Alter ·
// Nat. · Verein/Liga · Marktwert, Info-Knopf für alle), sortiert nach geschätztem Marktwert.
// Filter-Popup in der Reiterleiste; Klick wählt den Spieler für die Spielerinfo-Box rechts
// (Verhandeln/Scouten/Beobachten dort), Doppelklick → Profil.
// Unbekannte Spieler zeigen nur geschätzte Spannen (game/playerPool.ts).
// Schnell (Wunsch Pascal): Marktdaten + sortierte Listen kommen aus dem Zwischenspeicher
// game/poolMarket.ts (im Leerlauf vorgerechnet, gilt bis Tageswechsel/Transfer/Kenntnis-Änderung).
// =============================================================================
import { ScoutBulkButton } from '../../../components/scouting/ScoutBulkButton';
import { useMemo, useState } from 'react';
import PlayerModal from '../../../components/PlayerModal';
import { poolByValue, poolMarket, poolSorted } from '../../../game/poolMarket';
import { activeJob } from '../../../game/scoutingGame';
import { homeCountryOf, type Game } from '../../../game/state';
import { countryName, worldPreviewPlayer } from '../../../game/worldPool';
import { DashBox, DashPage, Empty } from '../../../ui/DashPage';
import { InfoTip } from '../../../ui/InfoTip';
import { SubTabsPage, useSubTab } from '../../../ui/SubTabs';
import { sortRows, type MarketSort, type MarketSortKey } from '../MarketTable';
import { PoolTable } from './PoolTable';
import { MarketInfoBox } from '../MarketInfoBox';
import { EMPTY_FILTER, FilterButton, filterCount, passes, type MarketFilter } from '../MarketFilter';

type Preset = 'best' | 'talents' | 'youth' | 'home' | 'abroad' | 'scouted';
const PAGE = 100;
const PRESET_LABEL: Record<Preset, string> = { best: 'Weltbeste', talents: 'Talente bis 21', youth: 'Jugend bis 18', home: 'Deutschland', abroad: 'Ausland', scouted: 'Gescoutet' };
// Wie eine Marktwert-Liste: immer nach (geschätztem) Marktwert, Spaltenköpfe sortieren um.
const PRESET_SORT: Record<Preset, MarketSortKey> = { best: 'value', talents: 'value', youth: 'value', home: 'value', abroad: 'value', scouted: 'value' };


export function PlayerPoolView({ g, onChange = () => {} }: { g: Game; onChange?: () => void }) {
  const [preset, setPreset] = useSubTab<Preset>('transfers.pool', 'best');
  const [f, setF] = useState<MarketFilter>(EMPTY_FILTER);
  const [sort, setSort] = useState<MarketSort | null>(null);
  const [page, setPage] = useState(0);
  const [profile, setProfile] = useState<string | null>(null);
  const today = g.calendar.currentDate;
  const { all, info, sig } = poolMarket(g);

  const key: MarketSort = sort ?? { k: PRESET_SORT[preset], dir: -1 };
  const list = useMemo(() => poolSorted(g, `${preset}|${key.k}|${key.dir}|${JSON.stringify(f)}`, () => {
    // Nach Marktwert absteigend: vorsortierte Liste nur filtern (gleiche Reihenfolge, viel schneller).
    const byValue = key.k === 'value' && key.dir === -1;
    const out = (byValue ? poolByValue(g) : all).filter((r) => {
      if (preset === 'talents' && r.age > 21) return false;
      if (preset === 'youth' && r.age > 18) return false;
      if (preset === 'home' && r.country !== 'Deutschland') return false;
      if (preset === 'abroad' && r.country === 'Deutschland') return false;
      if (preset === 'scouted' && !(g.scouting?.reports[r.id] || activeJob(g, r.id))) return false;
      return passes(f, r, info.get(r.id), homeCountryOf(g).toUpperCase());
    });
    return byValue ? out : sortRows(out, info, key);
  }), [sig, all, info, preset, f, key.k, key.dir, g]); // eslint-disable-line react-hooks/exhaustive-deps
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const pg = Math.min(page, pages - 1);
  const shown = list.slice(pg * PAGE, pg * PAGE + PAGE);
  // Spielerinfo-Box wie im Transfermarkt (Wunsch Pascal): Klick wählt, Doppelklick öffnet das Profil.
  const [selId, setSelId] = useState<string | null>(null);
  const selRow = shown.find((r) => r.id === selId) ?? shown[0];
  const countries = useMemo(() => [...new Set(all.map((r) => r.country))].filter((c) => c !== 'Deutschland').sort((a, b) => countryName(a).localeCompare(countryName(b))), [all]);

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
            <PoolTable g={g} rows={shown} info={info} offset={pg * PAGE} count={list.length}
              bulk={(ids, clear) => <ScoutBulkButton g={g} ids={ids} clear={clear} />}
              sort={key} onSort={(s) => { setSort(s); setPage(0); }} onOpen={(id) => setProfile(id)} selectedId={selRow?.id ?? null} onSelect={setSelId}
              extra={<span className="muted">Doppelklick öffnet das Profil · Marktwerte geschätzt, Scouten verringert die Spannen</span>} />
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
