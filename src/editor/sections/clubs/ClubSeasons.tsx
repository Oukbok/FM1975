// =============================================================================
// Vereine › Karteikarte › Ligen: Verlauf des Vereins über alle Saisons der Weltdaten
// (Leiste 1. Liga / 2. Liga / keine) und je Saison die Liga zum Umstellen, dazu Titel
// (Meister, Pokal, Europapokal) aus den Saisondaten. Reihenfolge innerhalb einer Liga
// (= Abschlusstabelle) pflegt Länder & Ligen › Ligen je Saison.
// Für Tests: Wurzel `[data-act=club-seasons]`, Zeilen `tr[data-year]`, Liga `[data-act=season-tier]`.
// =============================================================================
import type { Dataset } from '../../../data/dataset/schema';
import { euroCompName } from '../../../data/euroFormats';
import type { EuroCompId } from '../../../data/europe';
import { leagueLabel } from '../../../data/leagueNames';
import { seasonLabelOf } from '../../../data/world/countries';
import type { EuroComp } from '../../../data/world/types';
import Select from '../../../ui/Select';
import { useGoto } from '../../nav';
import { hasSecondGroup, seasonYears, setTier, START_SLOTS, tierIn, tierName, type ClubRow, type Tier } from './model';

const EURO: Record<EuroComp, EuroCompId> = { ec: 'ec', cl: 'ec', cwc: 'cwc', ecl: 'cwc', uefa: 'uefa', el: 'uefa' };

export function ClubSeasons({ ds, r, onChange }: { ds: Dataset; r: ClubRow; onChange: () => void }) {
  const goto = useGoto();
  const e = ds.worldData?.[r.cc];
  const years = seasonYears(e);
  if (!e || !years.length) {
    return <div className="ed-explain">Für dieses Land gibt es im Datensatz noch keine Saisons. Lege sie unter Länder & Ligen › Ligen je Saison an.</div>;
  }
  const two = hasSecondGroup(e);
  const fixed1975 = !!START_SLOTS[r.cc];
  const rows = years.map((y) => {
    const row = e.seasons[y];
    const at = tierIn(row, r.id);
    const titles: string[] = [];
    if (at.tier === 't1' && at.place === 1) titles.push('Meister');
    if (row?.cup === r.id) titles.push('Pokalsieger');
    else if (row?.cupFinalist === r.id) titles.push('Pokalfinale');
    for (const [k, ids] of Object.entries(row?.euro ?? {}) as [EuroComp, string[]][]) if (ids?.includes(r.id)) titles.push(euroCompName(EURO[k], y));
    return { y, ...at, titles };
  });
  const n1 = rows.filter((x) => x.tier === 't1').length;
  const n2 = rows.filter((x) => x.tier === 't2' || x.tier === 't2b').length;
  const champ = rows.filter((x) => x.titles.includes('Meister')).length;
  const cups = rows.filter((x) => x.titles.includes('Pokalsieger')).length;
  const opts = (y: number) => [
    { value: '', label: 'keine Liga' },
    { value: 't1', label: leagueLabel(r.cc, 1, { year: y }) },
    ...(two ? [{ value: 't2', label: leagueLabel(r.cc, 2, { year: y, n: 2, i: 0 }) }, { value: 't2b', label: leagueLabel(r.cc, 2, { year: y, n: 2, i: 1 }) }]
      : [{ value: 't2', label: leagueLabel(r.cc, 2, { year: y }) }]),
  ];

  return (
    <div className="ed-cs" data-act="club-seasons">
      <div className="ed-cs-sum">
        <span><b>{n1}</b> Saisons 1. Liga</span><span><b>{n2}</b> Saisons 2. Liga</span>
        <span><b>{champ}</b> Meistertitel</span><span><b>{cups}</b> Pokalsiege</span>
      </div>
      <div className="ed-cs-strip" aria-label="Ligen im Verlauf">
        {rows.map((x) => <span key={x.y} className={`ed-cs-bar ${x.tier || 'none'} ${x.titles.includes('Meister') ? 'champ' : ''}`} title={`${seasonLabelOf(x.y)}: ${x.tier ? `${tierName(r.cc, x.tier, x.y, e)}, Platz ${x.place}` : 'keine Liga in den Daten'}`} />)}
      </div>
      <div className="ed-cs-axis">
        <span>{seasonLabelOf(years[0])}</span>
        <span className="ed-cs-key"><i className="t1" />1. Liga<i className="t2" />2. Liga<i className="champ" />Meister</span>
        <span>{seasonLabelOf(years[years.length - 1])}</span>
      </div>
      <table className="ed-table ed-rows ed-cs-table">
        <colgroup><col className="c-y" /><col className="c-t" /><col className="c-p" /><col /></colgroup>
        <thead><tr><th>Saison</th><th>Liga</th><th>Platz</th><th>Titel und Europapokal</th></tr></thead>
        <tbody>
          {[...rows].reverse().map((x) => {
            const locked = fixed1975 && x.y === 1975 && !!r.start;
            return (
              <tr key={x.y} data-year={x.y} className={x.tier ? '' : 'off'}>
                <td className="num">{seasonLabelOf(x.y)}</td>
                <td>
                  <Select className="ed-sel" size="s" value={x.tier} disabled={locked} data-act="season-tier" options={opts(x.y)}
                    title={locked ? '1975/76 über die Startaufstellung im Reiter „Verein“' : undefined}
                    onChange={(v) => { setTier(e, x.y, r.id, v as Tier); onChange(); }} />
                </td>
                <td className="num">{x.place ? `${x.place}.` : ''}</td>
                <td className="ed-cs-tt">{x.titles.map((t) => <span key={t} className="ed-tag">{t}</span>)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="ed-hint">Eine neue Liga hängt den Verein hinten an die Tabelle an. Die Reihenfolge (Abschlusstabelle), Pokalsieger und Europapokal-Starter einer Saison pflegst du unter{' '}
        <button type="button" className="ed-link inl" onClick={() => goto('world', { cc: r.cc })}>Länder & Ligen › Ligen je Saison</button>.</div>
    </div>
  );
}
