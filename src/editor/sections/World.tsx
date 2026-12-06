import { useState } from 'react';
import Icon from '../../components/Icon';
import { CountryFlag } from '../../components/competition/CountryFlag';
import { Dataset } from '../../data/dataset/schema';
import { leagueLabel } from '../../data/leagueNames';
import { COUNTRY_BY_CC, WORLD_COUNTRIES, seasonLabelOf, type WorldCountryDef } from '../../data/world/countries';
import type { RealClub, SeasonRow } from '../../data/world/types';
import Select from '../../ui/Select';
import { useGoto, useNavTarget } from '../nav';
import { CardSec } from './LegendCard';
import { SeasonTab } from './world/SeasonTab';

// =============================================================================
// LÄNDER & LIGEN (Umbau 12/2026, Muster Liste + Karteikarte; Wunsch Pascal: international).
// Links alle Länder (Deutschland ist eines davon), rechts die Karteikarte eines Landes:
// Reiter „Saison“ = Ligen der Saison als Listen mit Wappen (Reihenfolge = Abschlusstabelle),
// Pokal und Europapokal; Reiter „Land“ = Eckdaten und Saisons im Überblick. Vereine selbst
// (Name, Farben, Stadion …) pflegt der Bereich „Vereine“. Format: docs/specs/WORLD_DATA_SPEC.md.
// Für Tests: Länderzeilen `tr[data-cc]`, Karte `.ed-wdcard`, Reiter `.ed-ctab[data-tab]`.
// =============================================================================
type Entry = NonNullable<Dataset['worldData']>[string];
type WTab = 'season' | 'land';
type Have = '' | 'data' | 'none';
let memo: { cc: string; year: number; tab: WTab; q: string; have: Have } = { cc: 'ger', year: 1975, tab: 'season', q: '', have: '' };

/** Deutschland/DDR ohne eigene Daten: aus den Startvereinen 1975 übernehmen (gleiche IDs). */
function seedEntry(ds: Dataset, cc: string): Entry {
  const c = ds.clubs;
  if (cc === 'ger') {
    const clubs: RealClub[] = [...c.tier1, ...c.secondNord, ...c.secondSued]
      .map((s) => ({ id: s.id, name: s.name, short: s.shortName, city: s.city, colors: { primary: s.primary, secondary: s.secondary } }));
    return { clubs, seasons: { 1975: { t1: c.tier1.map((s) => s.id), t2: c.secondNord.map((s) => s.id), t2b: c.secondSued.map((s) => s.id) } } };
  }
  if (cc === 'gdr') {
    const clubs: RealClub[] = [...c.ddrOberliga, ...c.ddrLiga].map((s) => ({ id: s.id, name: s.name, short: s.shortName, city: s.city, colors: { ...s.colors } }));
    return { clubs, seasons: { 1975: { t1: c.ddrOberliga.map((s) => s.id), t2: c.ddrLiga.map((s) => s.id) } } };
  }
  return { clubs: [], seasons: {} };
}

const span = (d: WorldCountryDef) => (d.to ? `${seasonLabelOf(d.from)} – ${seasonLabelOf(d.to)}` : `seit ${seasonLabelOf(d.from)}`);
const nSeasons = (e?: Entry) => (e ? Object.keys(e.seasons).length : 0);
const HAVE_OPTS = [{ value: '', label: 'Alle Länder' }, { value: 'data', label: 'mit Ligadaten' }, { value: 'none', label: 'ohne Ligadaten' }];

function CountryList({ ds, cc, onSelect, q, have, setQ, setHave }: { ds: Dataset; cc: string; onSelect: (cc: string) => void; q: string; have: Have; setQ: (q: string) => void; setHave: (h: Have) => void }) {
  const wd = ds.worldData ?? {};
  const ql = q.trim().toLowerCase();
  const rows = WORLD_COUNTRIES.filter((d) => {
    if (ql && !d.name.toLowerCase().includes(ql) && d.cc !== ql) return false;
    const n = nSeasons(wd[d.cc]);
    return have === 'data' ? n > 0 : have === 'none' ? n === 0 : true;
  });
  const withData = WORLD_COUNTRIES.filter((d) => nSeasons(wd[d.cc])).length;
  return (
    <>
      <div className="ed-fbar f2" data-act="wd-filter">
        <label className="ed-fsearch"><Icon name="search" size={15} />
          <input value={q} placeholder="Land suchen" data-act="wd-search" onChange={(e) => setQ(e.target.value)} /></label>
        <Select className="ed-sel" value={have} onChange={(v) => setHave(v as Have)} data-act="wd-have" options={HAVE_OPTS} />
      </div>
      <div className="ed-fcount"><b>{rows.length}</b> Länder<span className="ed-hint">· {withData} mit Ligadaten</span></div>
      <div className="ed-tscroll">
        <table className="ed-table ed-rows ed-wd-list">
          <colgroup><col /><col className="c-span" /><col className="c-n" /><col className="c-n" /></colgroup>
          <thead><tr><th>Land</th><th>Zeitraum</th><th className="num">Vereine</th><th className="num">Saisons</th></tr></thead>
          <tbody>
            {rows.map((d) => {
              const e = wd[d.cc];
              const n = nSeasons(e);
              return (
                <tr key={d.cc} data-cc={d.cc} className={`${d.cc === cc ? 'sel' : ''} ${n ? '' : 'off'}`} onClick={() => onSelect(d.cc)}>
                  <td><span className="ed-land"><CountryFlag country={d.key} height={14} noLink /><span className="ed-nm-t">{d.name}</span></span></td>
                  <td>{span(d)}</td>
                  <td className="num">{e?.clubs.length || '–'}</td>
                  <td className="num">{n || '–'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <div className="ed-empty">Kein Land passt zum Filter.</div>}
      </div>
      <div className="ed-lfoot"><span className="ed-hint">Grau = noch keine Ligadaten: das Spiel nutzt dort erfundene Städtevereine.</span></div>
    </>
  );
}

function LandTab({ ds, d, entry, onYear }: { ds: Dataset; d: WorldCountryDef; entry: Entry; onYear: (y: number) => void }) {
  const goto = useGoto();
  const years = Object.keys(entry.seasons).map(Number).sort((a, b) => a - b);
  const all = Array.from({ length: 51 }, (_, i) => 1975 + i).filter((y) => y >= d.from && (!d.to || y <= d.to));
  const facts: [string, string][] = [
    ['Code', d.cc], ['Zeitraum', span(d)],
    ['Ligen', `${leagueLabel(d.cc, 1, { year: 2000 })}${d.t2 ? ` und ${leagueLabel(d.cc, 2, { year: 2000 })}` : ''}`],
    ['Ligagröße ohne Daten', `${d.t1}${d.t2 ? ` / ${d.t2}` : ''} Vereine`],
    ['3-Punkte-Regel', d.points3From > 2099 ? 'nie' : `ab ${seasonLabelOf(d.points3From)}`],
    ['Winterpause', d.winterBreak ? 'ja' : 'kaum'],
  ];
  if (d.successors?.length) facts.push(['Nachfolger', d.successors.map((c) => COUNTRY_BY_CC[c]?.name ?? c).join(', ')]);
  if (d.successorOf) facts.push(['Vorgänger', COUNTRY_BY_CC[d.successorOf]?.name ?? d.successorOf]);
  return (
    <>
      <CardSec title="Eckdaten">
        <dl className="ed-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <div className="ed-hint">Eckdaten sind fest im Spiel hinterlegt. Ligennamen und Regeln je Saison: Länder & Ligen › Ligareformen.</div>
      </CardSec>
      <CardSec title={`Saisons mit Daten (${years.length} von ${all.length})`}>
        <div className="ed-wd-years" data-act="wd-years">
          {all.map((y) => <button key={y} type="button" className={`ed-wd-y ${entry.seasons[y] ? 'on' : ''}`} title={seasonLabelOf(y)} onClick={() => onYear(y)}>{String(y).slice(2)}</button>)}
        </div>
        <div className="ed-hint">Klick öffnet die Saison. Ohne Daten nimmt das Spiel die nächstgelegene Saison.</div>
      </CardSec>
      <CardSec title={`Vereine (${entry.clubs.length})`}>
        <div className="ed-explain">Namen, Farben, Stadion, Wappen und Trikots pflegst du unter <button type="button" className="ed-link inl" data-act="wd-goto-clubs" onClick={() => goto('clubs', { cc: d.cc })}>Vereine</button>. Hier steht nur, wer in welcher Saison in welcher Liga spielt.</div>
      </CardSec>
    </>
  );
}

export function WorldSection({ ds, onChange }: { ds: Dataset; onChange: () => void }) {
  const target = useNavTarget();
  const [st, setSt] = useState(() => (target?.cc ? { ...memo, cc: target.cc, year: target.year ?? memo.year, tab: target.tab === 'land' ? 'land' as WTab : 'season' as WTab } : memo));
  const set = (p: Partial<typeof memo>) => setSt((s) => (memo = { ...s, ...p }));
  const d = COUNTRY_BY_CC[st.cc] ?? WORLD_COUNTRIES[0];
  const entry = ds.worldData?.[d.cc];
  const year = Math.max(d.from, Math.min(d.to ?? 2025, st.year));
  const row = entry?.seasons[year] as SeasonRow | undefined;
  const create = () => { ds.worldData ??= {}; ds.worldData[d.cc] = seedEntry(ds, d.cc); onChange(); };
  const tabs: [WTab, string, number | null][] = [['season', 'Saison', null], ['land', 'Land', entry ? nSeasons(entry) : null]];
  return (
    <div className="ed-rec ed-world">
      <div className="ed-box ed-rec-list">
        <div className="ed-box-h"><span className="ed-box-t">Länder</span></div>
        <div className="ed-box-b">
          <CountryList ds={ds} cc={d.cc} onSelect={(cc) => set({ cc })} q={st.q} have={st.have} setQ={(q) => set({ q })} setHave={(have) => set({ have })} />
        </div>
      </div>
      <div className="ed-box ed-rec-card">
        <div className="ed-card2 ed-wdcard" key={d.cc}>
          <div className="ed-chead">
            <span className="ed-chead-crest"><CountryFlag country={d.key} height={40} noLink /></span>
            <div className="ed-chead-t">
              <div className="ed-chead-n">{d.name}</div>
              <div className="ed-chead-s"><span>{span(d)}</span><span className="ed-tag">{d.cc}</span></div>
              <div className="ed-chead-c">
                <span className="ed-chead-y">{seasonLabelOf(year)}</span>
                {row ? <span>{row.t1.length} + {(row.t2?.length ?? 0) + (row.t2b?.length ?? 0)} Vereine</span> : <span className="ed-dim">keine Ligadaten</span>}
              </div>
            </div>
          </div>
          {!entry ? (
            <div className="ed-cbody">
              <div className="ed-explain">Für {d.name} gibt es in diesem Datensatz noch keine Ligadaten – das Spiel nutzt {d.cc === 'ger' ? 'die Startvereine 1975' : 'erfundene Städtevereine im Hintergrund'}. Lege das Land an und trage dann je Saison ein, welche Vereine in welcher Liga spielen.</div>
              <button type="button" className="b3 b3-s" data-act="wd-create" onClick={create}><Icon name="plus" size={15} /> {d.cc === 'ger' || d.cc === 'gdr' ? 'Aus den Startvereinen 1975 anlegen' : 'Land anlegen'}</button>
            </div>
          ) : (
            <>
              <div className="ed-ctabs" role="tablist">
                {tabs.map(([k, label, n]) => (
                  <button key={k} type="button" role="tab" aria-selected={st.tab === k} className={`ed-ctab ${st.tab === k ? 'on' : ''}`} data-tab={k} onClick={() => set({ tab: k })}>
                    {label}{n != null && <em>{n}</em>}
                  </button>
                ))}
              </div>
              <div className="ed-cbody" key={st.tab}>
                {st.tab === 'season' && <SeasonTab ds={ds} cc={d.cc} entry={entry} year={year} setYear={(y) => set({ year: y })} onChange={onChange} />}
                {st.tab === 'land' && <LandTab ds={ds} d={d} entry={entry} onYear={(y) => set({ year: y, tab: 'season' })} />}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
