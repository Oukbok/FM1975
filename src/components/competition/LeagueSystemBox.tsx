// =============================================================================
// <LeagueSystemBox>: Ligensystem eines Landes als volle Box (Länderprofil › Ligensystem;
// Wunsch Pascal 12/2026: das Ligensystem ist nur noch über die Länderflagge zu sehen, nicht mehr
// unter Wettbewerbe). Pyramide (LeaguePyramid.tsx) mit festem Land (`lock`), Zeiträume gleicher
// Ligastruktur im Box-Kopf (Pfeil | Zeitraum | Pfeil, game/leaguePeriods.ts), frühere Zeiträume mit
// Abschlusstabelle (game/leaguePeriodTable.ts), archivierte Ligen (DDR, aufgelöste Staaten) mit
// letztem Stand, dritte Spalte Pokale des Landes + Fünfjahreswertung (CountryCups.tsx).
// =============================================================================
import { useMemo, useState } from 'react';
import Icon from '../Icon';
import Select from '../../ui/Select';
import { LeaguePyramid } from './LeaguePyramid';
import { CountryCups } from './CountryCups';
import { coefRowOf } from '../../game/coefficients';
import { coefBoard } from '../../game/coefBoard';
import { countryCups, pickCountryKey } from '../../game/countryCups';
import type { PyramidData } from '../../game/leaguePyramid';
import { leaguePeriods, withPeriod, type PyrPick } from '../../game/leaguePeriods';
import { periodFinalTable } from '../../game/leaguePeriodTable';
import type { Game } from '../../game/state';
import { seasonLabelOf } from '../../data/world/countries';
import { DashBox } from '../../ui/DashPage';

export function LeagueSystemBox({ g, data, pick, onCoef, className = '' }: { g: Game; data: PyramidData; pick: PyrPick; onCoef?: () => void; className?: string }) {
  const set = useMemo(() => leaguePeriods(data, pick), [data, pick]);
  // Gewählter Zeitraum (Startwert: der jüngste = laufend bzw. letzter Stand einer archivierten Liga).
  const [chosen, setChosen] = useState<Record<string, number>>({});
  const pk = `${pick.side}:${pick.side === 'abroad' ? pick.country : ''}|${g.season}`;
  const last = set.periods.length - 1;
  const idx = Math.min(last, chosen[pk] ?? last);
  const period = set.periods[idx];
  const choose = (i: number) => setChosen((m) => ({ ...m, [pk]: Math.max(0, Math.min(last, i)) }));
  const shown = useMemo(() => {
    const d = withPeriod(data, pick, set, period);
    // Früherer Zeitraum: Vereinszahl aus der gespeicherten Abschlusstabelle, wo vorhanden (z. B. DDR-Liga je Spielstand 12 oder 16).
    if (period && !period.current) {
      const sys = pick.side === 'west' ? d.west : pick.side === 'ddr' ? d.ddr : d.abroad.find((a) => a.key === pick.country);
      for (const div of sys?.levels.flat() ?? []) {
        if (div.struct || div.pool) continue;
        const n = periodFinalTable(g, pick, period, div)?.clubs?.length;
        if (n) div.size = n;
      }
    }
    return d;
  }, [g, data, pick, set, period]);
  const ctl = {
    pick,
    onPick: () => {},
    final: period && !period.current ? (d: Parameters<typeof periodFinalTable>[3]) => periodFinalTable(g, pick, period, d) : undefined,
    onReform: (season: string) => { const i = set.periods.findIndex((p) => p.reform === season && p.from === Number(season.slice(0, 4))); if (i >= 0) choose(i); },
  };
  const nav = set.periods.length ? (
    <span className="cmp-select lp-period-nav">
      <button className="b3 b3-icon" disabled={idx <= 0} onClick={() => choose(idx - 1)} title="Früherer Zeitraum" aria-label="Früherer Zeitraum"><Icon name="navPrev" size={18} /></button>
      <Select className="dselect lp-period" width={210} popWidth={260} value={String(idx)} onChange={(v) => choose(Number(v))} title="Zeitraum der Ligastruktur">
        {set.periods.map((p, i) => <option key={p.from} value={String(i)}>{p.label}</option>)}
      </Select>
      <button className="b3 b3-icon" disabled={idx >= last} onClick={() => choose(idx + 1)} title="Späterer Zeitraum" aria-label="Späterer Zeitraum"><Icon name="navNext" size={18} /></button>
    </span>
  ) : `Saison ${g.season}`;
  // Pokale des Landes + Fünfjahreswertung (game/countryCups.ts, game/coefficients.ts).
  const today = g.calendar.currentDate;
  const live = !period || period.current;
  const cupSeason = live ? g.season : seasonLabelOf(period.to);
  const cups = useMemo(() => countryCups(g, pick.side, pick.country, cupSeason, live), [g, pick, cupSeason, live, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const coef = useMemo(() => coefBoard(g), [g, g.season]); // eslint-disable-line react-hooks/exhaustive-deps
  const row = coefRowOf(coef, pickCountryKey(g, pick.side, pick.country));
  return (
    <DashBox title="Ligensystem" info="ligenstruktur" span={3} rows={2} right={nav} className={`lp-box-page ${className}`}>
      <LeaguePyramid key={`${pk}|${idx}`} data={shown} mineId={g.managedClubId} ctl={ctl} lock={{ side: pick.side, country: pick.side === 'abroad' ? pick.country : undefined }}
        aside={<CountryCups g={g} cups={cups} coef={coef} row={row} past={!live} onCoef={onCoef}
          missing={pick.side === 'ddr' ? 'Die DDR-Vereine zählen im Spiel in der Wertung von Deutschland mit.' : undefined} />} />
    </DashBox>
  );
}
