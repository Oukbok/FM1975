import SuspensionCard from '../../components/status/SuspensionCard';
import { RoleBadge } from '../../components/player/RoleBadge';
import { YouthCallTag } from '../../components/player/YouthCallTag';
import { youthCallLeft } from '../../game/youthCall';
import { LeaderLegend } from '../../components/player/LeaderMark';

import { autoFillLineup } from '../../engine/lineupAI';
import { promiseLineupPrefs } from '../../game/seasonPromisesGame';
import { eraRules } from '../../engine/match/era';
import PlayerModal from '../../components/PlayerModal';
import { Game } from '../../game/state';
import { Player } from '../../types';
import { DashBox, DashPage, KV, Kpi, Meter } from '../../ui/DashPage';
import { fmtDM, vColor, fmtWage, wageUnit } from '../../ui/format';
import { PlayerFitness, PlayerForm, PlayerFreshness, PlayerMorale, MORALE_100, playerMorale100 } from '../../components/status';
import { GROUP_DE, ScoutStarBar, avg, groupOf, scoutMid } from '../shared';
import { PlayerTable, type PlCol } from '../../components/playerList/PlayerTable';
import { PlayerCell } from '../../components/playerList/PlayerListCells';
import { NatFlagTip } from '../../components/competition/CountryFlag';
import { POSITION_NAMES_DE } from '../../engine/positions';
import { INFO_TEXTS, type InfoKey } from '../../data/infoTexts';
import { useState } from 'react';
import { SubTabsPage, useSubTab } from '../../ui/SubTabs';
import { demandFor, offerContract } from '../../game/contracts';
import Icon from '../../components/Icon';
import { PlayerTalkModal } from './talk/PlayerTalkModal';
import PosBadge from '../../components/PosBadge';
import Select from '../../ui/Select';
import { playablePositions } from '../../ui/positionBadges';
import Short from '../../ui/Short';
import { setShirtNumber } from '../../game/squads';
import { RegistrationBox } from './RegistrationBox';

// =============================================================================
// KADER — sortierbare Kadertabelle, Kaderstruktur, Registrierung (mit Ausfällen/Frische)
// =============================================================================

const GROUP_ORDER = ['GK', 'DEF', 'MID', 'ATT'];
/** Reihenfolge beim Sortieren nach Position (stärkste Position je Spieler, Wunsch Pascal). */
const POS_SORT = ['TW', 'LIB', 'IV', 'LV', 'RV', 'DM', 'ZM', 'LM', 'RM', 'OM', 'LA', 'RA', 'HS', 'MS'];
const bestPos = (p: Player) => { const i = POS_SORT.indexOf(playablePositions(p)[0]?.pos ?? p.naturalPosition); return i < 0 ? 99 : i; };
/** Status: verletzt (nach Ausfalltagen), gesperrt, fit. */
/** Erklärung am Spaltenkopf (Tooltip statt i-Knopf, wie im Transfermarkt). */
const helpOf = (k: InfoKey): string => { const e = INFO_TEXTS[k] as { title: string; text: unknown }; return typeof e.text === 'string' ? `${e.title}: ${e.text}` : e.title; };
const statusRank = (p: Player) => (p.availability === 'injured' ? 1000 - (p.injury?.daysRemaining ?? 0) : p.suspensionMatches > 0 ? 2000 - p.suspensionMatches : 3000);

export function SquadView({ g, onChange }: { g: Game; onChange?: () => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const [talk, setTalk] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const [grp, setGrp] = useSubTab<string>('kader.uebersicht', 'all');
  const club = g.clubs[g.managedClubId];
  const all = club.playerIds.map((id) => g.players[id]).filter(Boolean);
  // Spieltagskader: Startelf (lineupMap) und Bank (substitutes) farbig hinterlegt.
  const lu = club.tactics?.lineupMap ? club.tactics
    : autoFillLineup(club, g.players, club.tactics, eraRules(Number(g.calendar.currentDate.slice(0, 4))).benchSize, promiseLineupPrefs(g));
  const xiIds = new Set(Object.values(lu.lineupMap ?? {}));
  const benchIds = new Set((lu.substitutes ?? []).filter((id) => !xiIds.has(id)));
  const squadRole = (id: string) => (xiIds.has(id) ? 'Startelf' : benchIds.has(id) ? 'Bank' : null);
  const today = g.calendar.currentDate;
  // Spalten nach dem Transfermarkt-Vorbild (Paket 5): keine Zeilentönung (Startelf/Bank in der
  // Unterzeile), Rückennummer als Zahl (Klick öffnet die Auswahl), Status nur bei Ausfall.
  const cols: PlCol<Player>[] = [
    { k: 'shirt', head: 'Nr.', w: 'pl-w-nr', cls: 'ctr', sort: (x) => x.shirtNumber ?? 999, stop: true, help: 'Rückennummer – Klick auf die Zahl vergibt sie neu',
      cell: (pl) => <Select size="s" className="pl-shirt" width="100%" popWidth={230} listHeight={420} value={pl.shirtNumber} title="Rückennummer vergeben"
        onChange={(v) => { setShirtNumber(club, g.players, pl.id, Number(v)); onChange?.(); setTick((t) => t + 1); }}
        options={Array.from({ length: 99 }, (_, i) => {
          const n = i + 1; const who = all.find((x) => x.shirtNumber === n && x.id !== pl.id);
          return { value: n, text: String(n), label: who ? `${n} · ${who.lastName} (Tausch)` : String(n) };
        })} /> },
    { k: 'name', head: 'Spieler', w: 'pl-w-player', sort: (x) => `${x.lastName} ${x.fullName}`,
      cell: (pl) => { const r = squadRole(pl.id); return <PlayerCell r={{ id: pl.id, name: pl.fullName, pos: pl.naturalPosition, age: pl.age, player: pl }} club={club} tag={<YouthCallTag p={pl} short />}
        sub={<>{POSITION_NAMES_DE[pl.naturalPosition] ?? pl.naturalPosition}{r && <> · <span className={`pl-squadrole ${r === 'Startelf' ? 'xi' : 'bench'}`}>{r}</span></>}</>} />; } },
    { k: 'age', head: 'Alter', w: 'pl-w-age', cls: 'ctr mk-num', sort: (x) => x.age, cell: (pl) => pl.age },
    { k: 'nat', head: 'Nat.', w: 'pl-w-nat', cls: 'ctr', cell: (pl) => <span className="mk-nat"><NatFlagTip nat={pl.nationality} height={64 / 3} /></span> },
    { k: 'pos', head: 'Pos.', w: 'pl-w-pos', cls: 'nowrap pl-c-pos', sort: bestPos, cell: (pl) => <PosBadge p={pl} count /> },
    { k: 'ovr', head: 'Stärke', w: 'pl-w-ov', cls: 'ctr mk-num', sort: (x) => x.overall, desc: true, cell: (pl) => <b className="mk-ov" style={{ color: vColor(pl.overall) }}>{pl.overall}</b> },
    { k: 'pot', head: <Short s="Pot.">Potenzial</Short>, w: 'pl-w-pot', cls: 'nowrap', sort: scoutMid, desc: true, help: helpOf('potenzial'), cell: (pl) => <ScoutStarBar p={pl} /> },
    { k: 'form', head: 'Form', w: 'pl-w-icon', cls: 'ctr', sort: (x) => x.form, desc: true, cell: (pl) => <PlayerForm p={pl} /> },
    { k: 'fri', head: <Short s="Fr.">Frische</Short>, w: 'pl-w-icon', cls: 'ctr', sort: (x) => x.frische ?? 100, desc: true, help: helpOf('frische'), cell: (pl) => <PlayerFreshness p={pl} /> },
    { k: 'fit', head: <Short s="Fit.">Fitness</Short>, w: 'pl-w-icon', cls: 'ctr', sort: (x) => x.attributes.fitness, desc: true, help: helpOf('fitness'), cell: (pl) => <PlayerFitness p={pl} /> },
    { k: 'mor', head: 'Moral', w: 'pl-w-icon', cls: 'ctr', sort: playerMorale100, desc: true, cell: (pl) => <PlayerMorale p={pl} /> },
    { k: 'role', head: <Short s="Status">Kaderstatus</Short>, w: 'pl-w-role', cls: 'nowrap', sort: (x) => x.role?.sat ?? 60, desc: true, help: helpOf('rollen'), cell: (pl) => <RoleBadge p={pl} /> },
    { k: 'apps', head: 'Sp.', w: 'pl-w-int', cls: 'ctr mk-num', sort: (x) => x.seasonStats.appearances, desc: true, help: 'Pflichtspiele der Saison', cell: (pl) => pl.seasonStats.appearances },
    { k: 'goals', head: 'Tore', w: 'pl-w-int', cls: 'ctr mk-num', sort: (x) => x.seasonStats.goals, desc: true, cell: (pl) => pl.seasonStats.goals },
    { k: 'status', head: 'Ausfall', w: 'pl-w-status', cls: 'nowrap', sort: statusRank, help: 'Verletzung, Sperre oder Abstellung aus der Jugend',
      cell: (pl) => pl.availability === 'injured' ? <span className="neg">verletzt ({pl.injury?.daysRemaining} T.)</span>
        : pl.suspensionMatches > 0 ? <SuspensionCard p={pl} count />
        : pl.youthCall ? <span className="muted" title="Aus der Jugend abgestellt">Jugend · {youthCallLeft(pl, today)}</span> : null },
    { k: 'talk', head: '', w: 'pl-w-talk', cls: 'ctr', stop: true,
      cell: (pl) => !pl.isYouth && <button className="ptk-open" title="Gespräch führen" aria-label={`Gespräch mit ${pl.lastName} führen`}
        onClick={() => setTalk(pl.id)}><Icon name="talk" size={18} /></button> },
  ];
  const p = sel ? g.players[sel] : null;

  const wages = all.reduce((s, x) => s + x.contract.weeklyWage, 0);

  // Drittes Menü: Mannschaftsteile (ui/SubTabs)
  const tabs = [{ id: 'all', label: 'Alle', count: all.length },
    ...GROUP_ORDER.map((k) => ({ id: k, label: GROUP_DE[k], count: all.filter((x) => groupOf(x) === k).length }))];

  return (
    <SubTabsPage tabs={tabs} active={grp} onSelect={setGrp}>
    <DashPage>
      <DashBox title={grp === 'all' ? `Kader (${all.length})` : `${GROUP_DE[grp]} (${all.filter((x) => groupOf(x) === grp).length})`} span={2} rows={2} flush
>
        <PlayerTable rows={all.filter((x) => grp === 'all' || groupOf(x) === grp)} rowId={(x) => x.id} cols={cols}
          initialSort={{ k: 'pos', dir: 1 }} tie={(a, b) => (b.overall - a.overall) || a.fullName.localeCompare(b.fullName, 'de')}
          onOpen={setSel} className="sq-pl" />
      </DashBox>

      <DashBox title="Kaderstruktur" info="kaderbedarf" icon="dashKader">
        <div className="dkpis">
          <Kpi value={Math.round(avg(all.map((x) => x.overall)))} label="Ø Stärke" />
          <Kpi value={avg(all.map((x) => x.age)).toFixed(1)} label="Ø Alter" />
        </div>
        {GROUP_ORDER.map((k) => {
          const xs = all.filter((x) => groupOf(x) === k);
          return <KV key={k} k={`${GROUP_DE[k]} (${xs.length})`} v={xs.length ? `Ø ${Math.round(avg(xs.map((x) => x.overall)))}` : '–'} />;
        })}
        <KV k={`Gehälter / ${wageUnit()}`} v={fmtWage(wages, { unit: false })} strong />
        {all.some((x) => x.teamBoost) && <KV k="Führungsspieler" info="teambonus" v={<LeaderLegend players={all} />} />}
        <Meter label="Unter 23 Jahren" value={all.filter((x) => x.age < 23).length} max={Math.max(1, all.length)} text={`${all.filter((x) => x.age < 23).length}`} />
      </DashBox>

      {/* Registrierung je Wettbewerb (Wunsch Pascal) – ersetzt „Verfügbarkeit“, Ausfälle/Frische knapp darin. */}
      <RegistrationBox g={g} onChange={() => { onChange?.(); setTick((t) => t + 1); }} onPick={setSel} />

      {talk && <PlayerTalkModal g={g} pid={talk} onClose={() => { setTalk(null); onChange?.(); }} onChange={onChange} />}
      {p && <PlayerModal player={p} club={club} squad={all} today={g.calendar.currentDate} season={g.season} onClose={() => setSel(null)}
        negotiation={{ demand: (x) => demandFor(g, x), offer: (x, w, y) => { const r = offerContract(g, x.id, w, y); onChange?.(); return r; } }} />}
    </DashPage>
    </SubTabsPage>
  );
}
