import { scoutRange } from '../../engine/scouting';
import { PlayerTable, type PlCol } from '../../components/playerList/PlayerTable';
import { PlayerCell } from '../../components/playerList/PlayerListCells';
import { NatFlagTip } from '../../components/competition/CountryFlag';
import { POSITION_NAMES_DE } from '../../engine/positions';
import { Game } from '../../game/state';
import { ALL_POSITIONS, Player, YOUTH_AGE_CLASS_LABEL, YOUTH_AGE_CLASS_ORDER, YOUTH_AGE_CLASS_RANGE, YouthAgeClass, youthAgeClass } from '../../types';
import { StarRating } from '../../components/StarRating';
import { fmtDateShort, vColor } from '../../ui/format';
import { teamStandings, type YouthStanding } from '../../game/youthComps/view';
import PosBadge from '../../components/PosBadge';
import { ProTrainingTag, YouthCallTag } from '../../components/player/YouthCallTag';
import { calledUpYouth } from '../../game/youthCall';

/** Kurz: „ · 3. Platz“ bzw. „ · Spielfeste“ für die Meter-Beschriftung. */
const placeOf = (t?: YouthStanding) => (!t ? '' : t.fest ? ' · Spielfeste' : t.pos ? ` · ${t.pos}. Platz` : '');
import { DashBox, DashPage, Empty, Meter } from '../../ui/DashPage';
import { PlayerRow } from '../shared';
import { YouthModal } from './YouthModal';
import { YOUTH_TEAM_SIZE } from '../../game/youthTeams';
import { useState } from 'react';
import { SubTabsPage, useSubTab, type SubTab } from '../../ui/SubTabs';
import { youthInvestOf } from '../../game/youthInvest';
import { yearOf } from '../../engine/economy';

// =============================================================================
// JUGEND (Jugendakademie) — Talentliste + Detail mit verstecktem Potenzial
// =============================================================================
type AttrKey = 'speed' | 'technique' | 'passing' | 'tackling' | 'shooting';

/** Rendert die Scouting-Einschätzung als GOLDENE Sterne-Spanne (min–max). */
export function ScoutRange({ p }: { p: Player }) {
  const [min, max] = scoutRange(p);
  // Vektor-Sterne wie in allen Spielertabellen: alle gleich breit, Viertel wie eine Uhr gefüllt (Wunsch Pascal).
  return <StarRating lo={min} hi={max} size={20} label="Potenzial" note="Einschätzung der Scouts – die Spanne wird mit dem Alter enger." />;
}

export function YouthView({ g, onChange }: { g: Game; onChange: () => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const [classFilter, setClassFilter] = useSubTab<YouthAgeClass | 'ALL'>('jugend.mannschaften', 'A');
  const club = g.clubs[g.managedClubId];
  const inv = youthInvestOf(club, yearOf(g.calendar.currentDate));

  const posIdx = (x: Player) => ALL_POSITIONS.indexOf(x.naturalPosition);
  const clsIdx = (x: Player) => YOUTH_AGE_CLASS_ORDER.indexOf(youthAgeClass(x.age) ?? 'G');
  const potKey = (x: Player) => scoutRange(x)[1] * 1000 + x.overall;
  const today = g.calendar.currentDate;
  const attr = (k: AttrKey, head: string): PlCol<Player> => ({ k, head, w: 'pl-w-attr', cls: 'ctr mk-num', sort: (x) => x.attributes[k], desc: true,
    cell: (pl) => <span style={{ color: vColor(pl.attributes[k]) }}>{pl.attributes[k]}</span> });
  // Spalten nach dem Transfermarkt-Vorbild (Paket 5): Werte ausgeschrieben statt TMP/TEC/PAS/ZWK/TOR,
  // Altersklasse in der Unterzeile, Abstellung/Profitraining als Zeichen hinter dem Namen.
  const cols: PlCol<Player>[] = [
    { k: 'name', head: 'Spieler', w: 'pl-w-player', sort: (x) => `${x.lastName ?? ''} ${x.fullName}`,
      cell: (pl) => <PlayerCell r={{ id: pl.id, name: pl.fullName, pos: pl.naturalPosition, age: pl.age, player: pl }} club={club}
        tag={<><YouthCallTag p={pl} today={today} /><ProTrainingTag g={g} p={pl} /></>}
        sub={`${POSITION_NAMES_DE[pl.naturalPosition] ?? pl.naturalPosition} · ${YOUTH_AGE_CLASS_LABEL[youthAgeClass(pl.age) ?? 'A']}`} /> },
    { k: 'age', head: 'Alter', w: 'pl-w-age', cls: 'ctr mk-num', sort: (x) => x.age * 10 + clsIdx(x), cell: (pl) => pl.age },
    { k: 'nat', head: 'Nat.', w: 'pl-w-nat', cls: 'ctr', cell: (pl) => <span className="mk-nat"><NatFlagTip nat={pl.nationality} height={64 / 3} /></span> },
    { k: 'pos', head: 'Pos.', w: 'pl-w-pos', cls: 'nowrap pl-c-pos', sort: posIdx, cell: (pl) => <PosBadge p={pl} count /> },
    { k: 'ovr', head: 'Stärke', w: 'pl-w-ov', cls: 'ctr mk-num', sort: (x) => x.overall, desc: true, cell: (pl) => <b className="mk-ov" style={{ color: vColor(pl.overall) }}>{pl.overall}</b> },
    { k: 'pot', head: 'Potenzial', w: 'pl-w-pot', cls: 'nowrap', sort: potKey, desc: true, help: 'Potenzial laut Scouting', cell: (pl) => <ScoutRange p={pl} /> },
    attr('speed', 'Tempo'), attr('technique', 'Technik'), attr('passing', 'Passspiel'), attr('tackling', 'Zweikampf'), attr('shooting', 'Torschuss'),
  ];

  // Dazu die gerade bei den Profis abgestellten (game/youthCall.ts) – ihr Platz bleibt.
  const youth = [...club.youthPlayerIds
    .map((id) => g.youthPlayers[id])
    .filter(Boolean), ...calledUpYouth(g, club)];

  // Talente nach Altersklasse G–A gruppieren.
  const byClass: Record<YouthAgeClass, Player[]> = { G: [], F: [], E: [], D: [], C: [], B: [], A: [] };
  for (const pl of youth) {
    const cls = youthAgeClass(pl.age);
    if (cls) byClass[cls].push(pl);
  }
  for (const cls of YOUTH_AGE_CLASS_ORDER) byClass[cls].sort((a, b) => potKey(b) - potKey(a));

  const p = sel ? g.youthPlayers[sel] ?? g.players[sel] ?? null : null;

  // Grundreihenfolge: Altersklasse A → Bambini, darin Potenzial (Spaltenköpfe sortieren um)
  const rows = [...YOUTH_AGE_CLASS_ORDER].reverse().filter((cls) => classFilter === 'ALL' || classFilter === cls).flatMap((cls) => byClass[cls]);
  const top = [...youth].sort((a, b) => (scoutRange(b)[1] - scoutRange(a)[1]) || b.overall - a.overall).slice(0, 5);
  const ready = youth.filter((x) => youthAgeClass(x.age) === 'A').sort((a, b) => b.overall - a.overall).slice(0, 4);
  const teams = teamStandings(g);
  const maxClass = Math.max(1, ...YOUTH_AGE_CLASS_ORDER.map((c) => byClass[c].length));

  // Drittes Menü: A- bis G-Jugend + Alle (Wunsch Pascal)
  const tabs: SubTab<YouthAgeClass | 'ALL'>[] = [
    ...[...YOUTH_AGE_CLASS_ORDER].reverse().map((cls) => ({
      id: cls, label: cls === 'G' ? 'Bambini' : `${cls}-Jugend`, count: byClass[cls].length,
      title: YOUTH_AGE_CLASS_RANGE[cls],
    })),
    { id: 'ALL', label: 'Alle', count: youth.length },
  ];
  const boxTitle = classFilter === 'ALL' ? `Alle Talente (${youth.length})` : `${YOUTH_AGE_CLASS_LABEL[classFilter]} (${byClass[classFilter].length})`;

  return (
    <SubTabsPage tabs={tabs} active={classFilter} onSelect={setClassFilter}>
    <DashPage>
      <DashBox title={boxTitle} span={2} rows={2} flush>
        {classFilter !== 'ALL' && teams[classFilter] && (
          <div className="yc-team-strip">
            {YOUTH_AGE_CLASS_LABEL[classFilter]}: {teams[classFilter]!.league ?? teams[classFilter]!.compLabel}
            {teams[classFilter]!.pos ? ` · ${teams[classFilter]!.pos}. von ${teams[classFilter]!.size}` : teams[classFilter]!.fest ? ' · ohne Tabelle' : ''}
            {teams[classFilter]!.next ? ` · nächster Termin ${fmtDateShort(teams[classFilter]!.next!.date).dmy}` : ''}
          </div>
        )}
        {rows.length === 0 ? (
          <Empty icon="youth">{youth.length === 0 ? 'Aktuell keine Talente in der Akademie. Der nächste Bambini-Jahrgang trifft zum 1. Juli ein.' : 'In dieser Altersklasse gibt es derzeit keine Talente.'}</Empty>
        ) : (
          <PlayerTable rows={rows} rowId={(x) => x.id} cols={cols} onOpen={setSel} />
        )}
      </DashBox>

      <DashBox title="Jugendakademie" info="ausbildung" right={`Ruf ${Math.round(inv.reputation)}`}>
        <Meter label="Ausbildungsqualität" value={inv.quality} text={`${Math.round(inv.quality)}`} />
        {YOUTH_AGE_CLASS_ORDER.map((cls) => (
          <Meter key={cls} label={teams[cls] ? `${cls === 'G' ? 'Bambini' : `${cls}-Jugend`}${placeOf(teams[cls])}` : `${YOUTH_AGE_CLASS_LABEL[cls]} · ${YOUTH_AGE_CLASS_RANGE[cls].split(' · ')[0]}`} value={byClass[cls].length} max={Math.max(YOUTH_TEAM_SIZE[cls], maxClass)}
            text={`${byClass[cls].length} / ${YOUTH_TEAM_SIZE[cls]}`} />
        ))}
        <div className="dnote mt8">Jede Altersklasse hat eine volle Mannschaft. Die meisten spielen aus Freude am Fußball – Profi wird nur, wer genug Potenzial hat. Zum 1. Juli rücken alle auf, einige hören auf, Lücken werden aufgefüllt. Investitionen steuerst du unter Jugend › Akademie.</div>
      </DashBox>

      <DashBox title="Größte Talente">
        {top.length ? top.map((x) => (
          <div key={x.id} data-pid={x.id} className="dlist-row clickable" onClick={() => setSel(x.id)}>
            <PosBadge p={x} compact />
            <span className="grow">{x.fullName} <span className="muted">· {x.age} J.</span></span>
            <ScoutRange p={x} />
          </div>
        )) : <Empty icon="youth">Noch keine Talente.</Empty>}
        <div className="dsec">A-Jugend: bereit für die Profis</div>
        {ready.length ? ready.map((x) => <PlayerRow key={x.id} p={x} value={x.overall} onClick={() => setSel(x.id)} />)
          : <div className="dnote">Derzeit niemand in der A-Jugend.</div>}
        <div className="dnote mt8">Das echte Potenzial ist verborgen; die Spanne wird mit dem Alter enger.</div>
      </DashBox>

      {p && (
        <YouthModal
          g={g} player={p} club={club}
          onClose={() => setSel(null)}
          onChange={onChange}
        />
      )}
    </DashPage>
    </SubTabsPage>
  );
}
