import { useState } from 'react';
import Icon from '../../components/Icon';
import { CountryFlag } from '../../components/competition/CountryFlag';
import { Dataset } from '../../data/dataset/schema';
import { COUNTRY_BY_KEY } from '../../data/world/countries';
import type { CountrySeed } from '../../data/worldSeed';
import Select from '../../ui/Select';
import { ClubPicker } from '../ClubPicker';
import { JsonBlock } from '../JsonBlock';
import { useGoto, useNavTarget } from '../nav';
import { CardSec } from './LegendCard';

// =============================================================================
// EUROPA (Umbau 12/2026, Muster Liste + Karteikarte): links die Länder der Hintergrund-Simulation
// und zwei feste Einträge (Deutsche Starter 1975/76, Staatenteilungen), rechts die Karte.
// Je Land nur, was im Spiel wirkt: Niveau 1975 (`base`), Herkunft der Spielernamen (`origin`),
// Entwicklung (`trends`) und Europapokal-Sperren (`exclusions`). Vereine, Ligen und Europapokal-
// Teilnehmer kommen aus den Weltdaten (Länder & Ligen); `europe.clubs` und Städte/Ligagrößen der
// Länder wirken nicht mehr und stehen deshalb nicht im Editor (bleiben in der Datei erhalten).
// Für Tests: Zeilen `tr[data-key]` (Ländername bzw. `@german`/`@splits`), Karte `.ed-eucard`.
// =============================================================================
const GERMAN = '@german';
const SPLITS = '@splits';
let memo = { key: '', q: '' };

const nameOf = (key: string) => COUNTRY_BY_KEY[key]?.name ?? key;
const trendAt = (list: [number, number][] | undefined, y: number) => {
  let d = 0;
  for (const [yy, dd] of [...(list ?? [])].sort((a, b) => a[0] - b[0])) if (yy <= y) d = dd;
  return d;
};
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

function List({ ds, sel, q, setQ, onSelect }: { ds: Dataset; sel: string; q: string; setQ: (q: string) => void; onSelect: (k: string) => void }) {
  const e = ds.europe;
  const ql = q.trim().toLowerCase();
  const rows = e.countries.filter((c) => !ql || nameOf(c.name).toLowerCase().includes(ql) || c.name.toLowerCase().includes(ql));
  const fixed: [string, string, string][] = [
    [GERMAN, 'Deutsche Starter 1975/76', `${e.firstSeasonGerman.ec.length + e.firstSeasonGerman.cwc.length + e.firstSeasonGerman.uefa.length} Vereine`],
    [SPLITS, 'Staatenteilungen', `${e.splits.length} Teilungen`],
  ];
  return (
    <>
      <div className="ed-fbar">
        <label className="ed-fsearch"><Icon name="search" size={15} />
          <input value={q} placeholder="Land suchen" data-act="eu-search" onChange={(ev) => setQ(ev.target.value)} /></label>
      </div>
      <div className="ed-fcount"><b>{rows.length}</b> Länder<span className="ed-hint">· Niveau = Stärke der Vereine 1975</span></div>
      <div className="ed-tscroll">
        <table className="ed-table ed-rows ed-eu-list">
          <colgroup><col /><col className="c-n" /><col className="c-t" /><col className="c-n" /></colgroup>
          <thead><tr><th>Land</th><th className="num">Niveau</th><th>Entwicklung</th><th className="num">Sperren</th></tr></thead>
          <tbody>
            {fixed.map(([k, label, info]) => (
              <tr key={k} data-key={k} className={`ed-eu-fixed ${sel === k ? 'sel' : ''}`} onClick={() => onSelect(k)}>
                <td colSpan={2}><span className="ed-nm-t">{label}</span></td><td colSpan={2} className="num ed-dim">{info}</td>
              </tr>
            ))}
            {rows.map((c) => {
              const t = e.trends[c.name];
              const last = t?.length ? [...t].sort((a, b) => b[0] - a[0])[0] : null;
              const ex = e.exclusions.filter((x) => x.country === c.name).length;
              return (
                <tr key={c.name} data-key={c.name} className={sel === c.name ? 'sel' : ''} onClick={() => onSelect(c.name)}>
                  <td><span className="ed-land"><CountryFlag country={c.name} height={14} noLink /><span className="ed-nm-t">{nameOf(c.name)}</span></span></td>
                  <td className="num">{c.base}</td>
                  <td className="ed-dim">{last ? `${signed(last[1])} ab ${last[0]}` : '–'}</td>
                  <td className="num">{ex || '–'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="ed-lfoot"><span className="ed-hint">Vereine, Ligen und Europapokal-Teilnehmer je Saison: Länder & Ligen.</span></div>
    </>
  );
}

function NumIn({ value, onSet, min, max, act, label }: { value: number; onSet: (v: number) => void; min: number; max: number; act?: string; label?: string }) {
  return <input className="ed-in ed-eu-num" type="number" min={min} max={max} defaultValue={value} key={value} data-act={act} aria-label={label}
    onBlur={(ev) => { const v = Number(ev.target.value); if (Number.isFinite(v) && v !== value) onSet(Math.max(min, Math.min(max, Math.round(v)))); }} />;
}

function CountryCard({ ds, c, onChange }: { ds: Dataset; c: CountrySeed; onChange: () => void }) {
  const goto = useGoto();
  const e = ds.europe;
  const trend = [...(e.trends[c.name] ?? [])].sort((a, b) => a[0] - b[0]);
  const setTrend = (t: [number, number][]) => { if (t.length) e.trends[c.name] = [...t].sort((a, b) => a[0] - b[0]); else delete e.trends[c.name]; onChange(); };
  const ex = e.exclusions.map((x, i) => ({ x, i })).filter(({ x }) => x.country === c.name);
  const origins = ds.names.origins.map((o) => ({ value: o.id, label: `${o.id} (${o.nationality})` }));
  const cc = COUNTRY_BY_KEY[c.name]?.cc;
  const decades = [1975, 1985, 1995, 2005, 2015, 2025];
  return (
    <div className="ed-card2 ed-eucard" key={c.name}>
      <div className="ed-chead">
        <span className="ed-chead-crest"><CountryFlag country={c.name} height={40} noLink /></span>
        <div className="ed-chead-t">
          <div className="ed-chead-n">{nameOf(c.name)}</div>
          <div className="ed-chead-s"><span>Niveau 1975: {c.base}</span>{cc && <span className="ed-tag">{cc}</span>}</div>
        </div>
      </div>
      <div className="ed-cbody">
        <CardSec title="Stärke und Namen">
          <div className="ed-eu-row">
            <label className="ed-field"><span className="ed-label">Niveau 1975</span>
              <NumIn value={c.base} min={30} max={90} act="eu-base" label="Niveau 1975" onSet={(v) => { c.base = v; onChange(); }} />
              <span className="ed-hint">Grundstärke der Vereine (Deutschland ≈ 68, kleine Länder 45–55)</span></label>
            <label className="ed-field"><span className="ed-label">Herkunft der Spielernamen</span>
              <Select className="ed-sel" value={c.origin} options={origins} data-act="eu-origin" onChange={(v) => { c.origin = v; onChange(); }} />
              <span className="ed-hint">Namenspool aus Spieler › Namen</span></label>
          </div>
        </CardSec>
        <CardSec title="Entwicklung über die Jahrzehnte">
          <div className="ed-explain">Änderung des Niveaus gegenüber 1975, gilt ab dem Jahr bis zum nächsten Eintrag.</div>
          <div className="ed-eu-dec">
            {decades.map((y) => <div key={y}><span>{y}</span><b>{c.base + trendAt(trend, y)}</b></div>)}
          </div>
          <table className="ed-table ed-rows ed-eu-tr">
            <colgroup><col className="c-y" /><col className="c-y" /><col /></colgroup>
            <thead><tr><th>ab Jahr</th><th>Änderung</th><th /></tr></thead>
            <tbody>
              {trend.map(([y, d], i) => (
                <tr key={`${y}-${i}`} data-year={y}>
                  <td><NumIn value={y} min={1960} max={2100} label="ab Jahr" onSet={(v) => setTrend(trend.map((t, j) => (j === i ? [v, t[1]] : t)))} /></td>
                  <td><NumIn value={d} min={-30} max={30} label="Änderung" onSet={(v) => setTrend(trend.map((t, j) => (j === i ? [t[0], v] : t)))} /></td>
                  <td className="ed-eu-a"><button type="button" className="ed-ib danger" aria-label="entfernen" title="Eintrag entfernen" onClick={() => setTrend(trend.filter((_, j) => j !== i))}><Icon name="close" size={14} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" className="b3 b3-s ed-eu-add" data-act="eu-trend-add"
            onClick={() => setTrend([...trend, [Math.min(2100, (trend[trend.length - 1]?.[0] ?? 1975) + 10), trend[trend.length - 1]?.[1] ?? 0]])}><Icon name="plus" size={15} /> Eintrag</button>
        </CardSec>
        <CardSec title="Europapokal-Sperren">
          <div className="ed-explain">Jahre (Saison-Startjahr), in denen Vereine des Landes nicht an den Europapokalen teilnehmen dürfen.</div>
          {ex.length > 0 && (
            <table className="ed-table ed-rows ed-eu-tr">
              <colgroup><col className="c-y" /><col className="c-y" /><col /></colgroup>
              <thead><tr><th>von</th><th>bis</th><th /></tr></thead>
              <tbody>
                {ex.map(({ x, i }) => (
                  <tr key={i}>
                    <td><NumIn value={x.from} min={1960} max={2100} label="von" onSet={(v) => { x.from = v; onChange(); }} /></td>
                    <td><NumIn value={x.to} min={1960} max={2100} label="bis" onSet={(v) => { x.to = v; onChange(); }} /></td>
                    <td className="ed-eu-a"><button type="button" className="ed-ib danger" aria-label="entfernen" title="Sperre entfernen" onClick={() => { e.exclusions.splice(i, 1); onChange(); }}><Icon name="close" size={14} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <button type="button" className="b3 b3-s ed-eu-add" data-act="eu-ex-add" onClick={() => { e.exclusions.push({ country: c.name, from: 1985, to: 1989 }); onChange(); }}><Icon name="plus" size={15} /> Sperre</button>
        </CardSec>
        {cc && (
          <CardSec title="Vereine und Ligen">
            <div className="ed-explain">Vereine, Ligen je Saison, Pokal- und Europapokal-Teilnehmer pflegst du unter <button type="button" className="ed-link inl" data-act="eu-goto-world" onClick={() => goto('world', { cc })}>Länder & Ligen</button>.</div>
          </CardSec>
        )}
      </div>
    </div>
  );
}

function GermanCard({ ds, onChange }: { ds: Dataset; onChange: () => void }) {
  const fsg = ds.europe.firstSeasonGerman;
  const slots: { key: 'ec' | 'cwc' | 'uefa'; label: string; n: number }[] = [
    { key: 'ec', label: 'Landesmeister-Pokal (Meister der Vorsaison)', n: 1 },
    { key: 'cwc', label: 'Pokalsieger-Pokal (Pokalsieger der Vorsaison)', n: 1 },
    { key: 'uefa', label: 'Europa-Pokal (Plätze 2–4 der Vorsaison)', n: 3 },
  ];
  return (
    <div className="ed-card2 ed-eucard">
      <div className="ed-chead"><div className="ed-chead-t"><div className="ed-chead-n">Deutsche Starter 1975/76</div>
        <div className="ed-chead-s"><span>Europapokal der ersten Saison bei Start 1975 in Deutschland</span></div></div></div>
      <div className="ed-cbody">
        <CardSec title="Teilnehmer">
          <div className="ed-explain">Die Vorsaison wird nicht gespielt, deshalb stehen die deutschen Teilnehmer hier fest. Fehlt ein Verein, nimmt das Spiel den angesehensten freien Verein.</div>
          {slots.map((s) => (
            <div key={s.key} className="ed-field ed-eu-slot">
              <span className="ed-label">{s.label}</span>
              <div className="ed-eu-picks">
                {Array.from({ length: s.n }, (_, i) => (
                  <ClubPicker key={i} ds={ds} value={fsg[s.key][i]} home="ger" empty="automatisch" act={`eu-${s.key}-${i}`}
                    onPick={(id) => { const l = [...fsg[s.key]]; l[i] = id; fsg[s.key] = l.filter(Boolean); onChange(); }} />
                ))}
              </div>
            </div>
          ))}
        </CardSec>
      </div>
    </div>
  );
}

function SplitsCard({ ds, onChange }: { ds: Dataset; onChange: () => void }) {
  const e = ds.europe;
  return (
    <div className="ed-card2 ed-eucard">
      <div className="ed-chead"><div className="ed-chead-t"><div className="ed-chead-n">Staatenteilungen</div>
        <div className="ed-chead-s"><span>{e.splits.map((s) => `${nameOf(s.from)} ${s.year}`).join(' · ')}</span></div></div></div>
      <div className="ed-cbody">
        <CardSec title="Teilungen (für Fortgeschrittene)">
          <div className="ed-explain">Im Jahr <code>year</code> zerfällt das Land <code>from</code>: Teile (<code>parts</code>) werden eigene Länder, Vereine aus <code>dropCities</code> verlassen die Hintergrund-Simulation, das Restland kann umbenannt werden (<code>renameRest</code>). Wann es welche Länder gibt, steht fest im Spiel (Länder & Ligen › Land).</div>
          <JsonBlock value={e.splits} rows={22} onApply={(v) => { e.splits = v; onChange(); }} />
        </CardSec>
      </div>
    </div>
  );
}

export function EuropeSection({ ds, onChange }: { ds: Dataset; onChange: () => void }) {
  const target = useNavTarget();
  const fromTarget = target?.tab === 'splits' ? SPLITS : target?.tab === 'german' ? GERMAN : target?.id;
  const [st, setSt] = useState(() => ({ ...memo, key: fromTarget || memo.key || ds.europe.countries[0]?.name || GERMAN }));
  const set = (p: Partial<typeof memo>) => setSt((s) => (memo = { ...s, ...p }));
  const c = ds.europe.countries.find((x) => x.name === st.key);
  const key = c ? c.name : st.key === SPLITS ? SPLITS : st.key === GERMAN ? GERMAN : ds.europe.countries[0]?.name ?? GERMAN;
  const country = ds.europe.countries.find((x) => x.name === key);
  return (
    <div className="ed-rec ed-europe">
      <div className="ed-box ed-rec-list">
        <div className="ed-box-h"><span className="ed-box-t">Länder</span></div>
        <div className="ed-box-b"><List ds={ds} sel={key} q={st.q} setQ={(q) => set({ q })} onSelect={(k) => set({ key: k })} /></div>
      </div>
      <div className="ed-box ed-rec-card">
        {country ? <CountryCard ds={ds} c={country} onChange={onChange} />
          : key === SPLITS ? <SplitsCard ds={ds} onChange={onChange} /> : <GermanCard ds={ds} onChange={onChange} />}
      </div>
    </div>
  );
}
