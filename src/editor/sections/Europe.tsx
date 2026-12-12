import { useState } from 'react';
import { tx } from '../../i18n';
import Icon from '../../components/Icon';
import { CountryFlag } from '../../components/competition/CountryFlag';
import { Dataset } from '../../data/dataset/schema';
import { builtinDataset } from '../../data/dataset/builtin';
import { COUNTRY_BY_KEY, WORLD_COUNTRIES, type WorldCountryDef } from '../../data/world/countries';
import type { CountrySeed } from '../../data/worldSeed';
import Select from '../../ui/Select';
import { ClubPicker } from '../ClubPicker';
import { JsonBlock } from '../JsonBlock';
import { useGoto, useNavTarget } from '../nav';
import { CardSec } from './LegendCard';

// =============================================================================
// EUROPA (Umbau 12/2026, Muster Liste + Karteikarte; Wunsch Pascal: alle Länder gleich, kein
// Deutschland-Sonderweg): links alle europäischen Länder der Weltdaten, rechts die Karte des Landes.
// Je Land: Niveau 1975 (Länder der Hintergrund-Simulation `europe.countries[].base`, übrige
// `europe.levels`), Herkunft der Spielernamen, Entwicklung (`trends`), Europapokal-Sperren
// (`exclusions`), Europapokal-Starter (Deutschland 1975/76 `firstSeasonGerman`, sonst Weltdaten)
// und Staatenteilungen des Landes (`splits`). `europe.clubs` und Städte/Ligagrößen wirken nicht mehr.
// Für Tests: Zeilen `tr[data-key]` (Länderschlüssel), Karte `.ed-eucard`.
// =============================================================================
let memo = { key: '', q: '' };

interface Row { key: string; def?: WorldCountryDef; seed?: CountrySeed }
/** Alle Länder: Weltdaten in ihrer Reihenfolge, dazu eigene Länder der Hintergrund-Simulation. */
function rowsOf(ds: Dataset): Row[] {
  const seed = new Map(ds.europe.countries.map((c) => [c.name, c]));
  const out: Row[] = WORLD_COUNTRIES.map((def) => ({ key: def.key, def, seed: seed.get(def.key) }));
  for (const c of ds.europe.countries) if (!COUNTRY_BY_KEY[c.name]) out.push({ key: c.name, seed: c });
  return out;
}
const defaultLevel = (r: Row) => (r.def?.successorOf ? 58 : 50);
const levelOf = (ds: Dataset, r: Row) => r.seed?.base ?? ds.europe.levels?.[r.key] ?? stdLevel(r.key) ?? defaultLevel(r);
let stdLevels: Record<string, number> | null = null;
/** Eingebautes Niveau der Länder ohne Hintergrund-Eintrag (Deutschland 68, DDR 62). */
const stdLevel = (key: string) => (stdLevels ??= builtinDataset().europe.levels ?? {})[key];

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
  const rows = rowsOf(ds).filter((r) => !ql || nameOf(r.key).toLowerCase().includes(ql) || r.key.toLowerCase().includes(ql) || (r.def?.cc ?? '').includes(ql));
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
            {rows.map((r) => {
              const t = e.trends[r.key];
              const last = t?.length ? [...t].sort((a, b) => b[0] - a[0])[0] : null;
              const ex = e.exclusions.filter((x) => x.country === r.key).length;
              return (
                <tr key={r.key} data-key={r.key} className={sel === r.key ? 'sel' : ''} onClick={() => onSelect(r.key)}>
                  <td><span className="ed-land"><CountryFlag country={r.key} height={14} noLink /><span className="ed-nm-t">{nameOf(r.key)}</span></span></td>
                  <td className="num">{levelOf(ds, r)}</td>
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

function GermanStarters({ ds, onChange }: { ds: Dataset; onChange: () => void }) {
  const fsg = ds.europe.firstSeasonGerman;
  const slots: { key: 'ec' | 'cwc' | 'uefa'; label: string; n: number }[] = [
    { key: 'ec', label: 'Landesmeister-Pokal (Meister der Vorsaison)', n: 1 },
    { key: 'cwc', label: 'Pokalsieger-Pokal (Pokalsieger der Vorsaison)', n: 1 },
    { key: 'uefa', label: 'Europa-Pokal (Plätze 2–4 der Vorsaison)', n: 3 },
  ];
  return (
    <>
      <div className="ed-explain">Bei einem Spielstart 1975 wird die Vorsaison nicht gespielt, deshalb stehen die Teilnehmer der ersten Saison hier fest. Fehlt ein Verein, nimmt das Spiel den angesehensten freien Verein. Ab 1976/77 und bei späterem Start gelten die Teilnehmer aus Länder & Ligen.</div>
      {slots.map((sl) => (
        <div key={sl.key} className="ed-field ed-eu-slot">
          <span className="ed-label">{sl.label}</span>
          <div className="ed-eu-picks">
            {Array.from({ length: sl.n }, (_, i) => (
              <ClubPicker key={i} ds={ds} value={fsg[sl.key][i]} home="ger" empty="automatisch" act={`eu-${sl.key}-${i}`}
                onPick={(id) => { const l = [...fsg[sl.key]]; l[i] = id; fsg[sl.key] = l.filter(Boolean); onChange(); }} />
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

function CountryCard({ ds, r, onChange }: { ds: Dataset; r: Row; onChange: () => void }) {
  const goto = useGoto();
  const e = ds.europe;
  const key = r.key;
  const base = levelOf(ds, r);
  const setBase = (v: number) => {
    if (r.seed) r.seed.base = v;
    else (e.levels ??= {})[key] = v;
    onChange();
  };
  const trend = [...(e.trends[key] ?? [])].sort((a, b) => a[0] - b[0]);
  const setTrend = (t: [number, number][]) => { if (t.length) e.trends[key] = [...t].sort((a, b) => a[0] - b[0]); else delete e.trends[key]; onChange(); };
  const ex = e.exclusions.map((x, i) => ({ x, i })).filter(({ x }) => x.country === key);
  const splits = e.splits.filter((x) => x.from === key);
  const origins = ds.names.origins.map((o) => ({ value: o.id, label: `${o.id} (${o.nationality})` }));
  const cc = r.def?.cc;
  const decades = [1975, 1985, 1995, 2005, 2015, 2025];
  const span = r.def ? `${r.def.from ?? 1975}${r.def.to ? `–${r.def.to}` : ' bis heute'}` : 'eigenes Land';
  return (
    <div className="ed-card2 ed-eucard" key={key}>
      <div className="ed-chead">
        <span className="ed-chead-crest"><CountryFlag country={key} height={40} noLink /></span>
        <div className="ed-chead-t">
          <div className="ed-chead-n">{nameOf(key)}</div>
          <div className="ed-chead-s"><span>Niveau 1975: {base} · {span}</span>{cc && <span className="ed-tag">{cc}</span>}</div>
        </div>
      </div>
      <div className="ed-cbody">
        <CardSec title="Stärke und Namen">
          <div className="ed-eu-row">
            <label className="ed-field"><span className="ed-label">Niveau 1975</span>
              <NumIn value={base} min={30} max={90} act="eu-base" label="Niveau 1975" onSet={setBase} />
              <span className="ed-hint">Grundstärke der Vereine (Spitzenländer ≈ 68–70, kleine Länder 45–55)</span></label>
            <label className="ed-field"><span className="ed-label">Herkunft der Spielernamen</span>
              {r.seed ? <Select className="ed-sel" value={r.seed.origin} options={origins} data-act="eu-origin" onChange={(v) => { r.seed!.origin = v; onChange(); }} />
                : <span className="ed-eu-ro">{r.def?.origin ?? '–'}</span>}
              <span className="ed-hint">Namenspool aus Spieler › Namen &amp; Herkünfte</span></label>
          </div>
        </CardSec>
        <CardSec title="Entwicklung über die Jahrzehnte">
          <div className="ed-explain">Änderung des Niveaus gegenüber 1975, gilt ab dem Jahr bis zum nächsten Eintrag.</div>
          <div className="ed-eu-dec">
            {decades.map((y) => <div key={y}><span>{y}</span><b>{base + trendAt(trend, y)}</b></div>)}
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
        <CardSec title="Europapokal-Starter">
          {key === 'Deutschland' ? <GermanStarters ds={ds} onChange={onChange} /> : (
            <div className="ed-explain">Die Teilnehmer jeder Saison stehen in den Weltdaten des Landes{cc && <> unter <button type="button" className="ed-link inl" data-act="eu-goto-world" onClick={() => goto('world', { cc })}>Länder & Ligen › Ligen je Saison</button></>}.</div>
          )}
        </CardSec>
        <CardSec title="Europapokal-Sperren">
          <div className="ed-explain">Jahre (Saison-Startjahr), in denen Vereine des Landes nicht an den Europapokalen teilnehmen dürfen.</div>
          {ex.length > 0 && (
            <table className="ed-table ed-rows ed-eu-tr">
              <colgroup><col className="c-y" /><col className="c-y" /><col /></colgroup>
              <thead><tr><th>{tx('von', 'range')}</th><th>bis</th><th /></tr></thead>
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
          <button type="button" className="b3 b3-s ed-eu-add" data-act="eu-ex-add" onClick={() => { e.exclusions.push({ country: key, from: 1985, to: 1989 }); onChange(); }}><Icon name="plus" size={15} /> Sperre</button>
        </CardSec>
        {splits.length > 0 && (
          <CardSec title="Staatenteilung (für Fortgeschrittene)">
            <div className="ed-explain">Im Jahr <code>year</code> zerfällt das Land: Teile (<code>parts</code>) werden eigene Länder, Vereine aus <code>dropCities</code> verlassen die Hintergrund-Simulation, das Restland kann umbenannt werden (<code>renameRest</code>).</div>
            <JsonBlock value={splits} rows={14} onApply={(v) => { const keep = e.splits.filter((x) => x.from !== key); e.splits = [...keep, ...(Array.isArray(v) ? v : [])]; onChange(); }} />
          </CardSec>
        )}
      </div>
    </div>
  );
}

export function EuropeSection({ ds, onChange }: { ds: Dataset; onChange: () => void }) {
  const target = useNavTarget();
  const rows = rowsOf(ds);
  const [st, setSt] = useState(() => ({ ...memo, key: target?.id || memo.key || 'Deutschland' }));
  const set = (p: Partial<typeof memo>) => setSt((s) => (memo = { ...s, ...p }));
  const r = rows.find((x) => x.key === st.key) ?? rows[0];
  return (
    <div className="ed-rec ed-europe">
      <div className="ed-box ed-rec-list">
        <div className="ed-box-h"><span className="ed-box-t">Länder</span></div>
        <div className="ed-box-b"><List ds={ds} sel={r.key} q={st.q} setQ={(q) => set({ q })} onSelect={(k) => set({ key: k })} /></div>
      </div>
      <div className="ed-box ed-rec-card">
        <CountryCard ds={ds} r={r} onChange={onChange} />
      </div>
    </div>
  );
}
