import { useState } from 'react';
import Icon from '../../components/Icon';
import { CountryFlag } from '../../components/competition/CountryFlag';
import type { Dataset } from '../../data/dataset/schema';
import { builtinTierEras, type TierEra, type TierRow } from '../../data/leagueTiers';
import type { DivisionTarget, LeagueReform } from '../../data/reforms';
import { COUNTRY_BY_CC, WORLD_COUNTRIES } from '../../data/world/countries';
import { worldSeason, worldYears } from '../../data/world/index';
import { LEAGUE_DEFS } from '../../data/world/leagues';
import { builtinLeagueSizes } from '../../data/world/leagues/sizeOverrides';
import { rowGroups } from '../../data/world/secondGroups';
import type { SeasonRow } from '../../data/world/types';
import { LEAGUE_GROUP } from '../../data/dataset/english';
import { useGoto, useNavTarget } from '../nav';
import { Cell, Col } from '../TableEditor';
import { CardSec } from './LegendCard';

// =============================================================================
// LÄNDER & LIGEN › LIGASYSTEM & REFORMEN (Umbau 12/2026, Wunsch Pascal: Land wählbar, alle Länder gleich).
// Links alle Länder (Weltdaten und Länder mit nur 1. Liga), rechts die Karteikarte:
//  • Ebene 1/2 der Länder mit Weltdaten: Zeiträume gleicher Größe aus den Ligen je Saison (nur Anzeige,
//    geändert wird über die Vereinslisten der Saison).
//  • Deutschland: Startstruktur 1975/76 (`leagues.base`) und Ligareformen (`leagues.reforms`) – die
//    simulierte Pyramide des Heimatlands.
//  • Ebene 3/4 (data/leagueTiers.ts, Feld `leagueTiers`): Epochen mit Staffeln und Mannschaften; wird
//    simuliert, wenn das Land in der Länderwertung weit oben steht (Rang 1–5 bis Ebene 4, 6–7 Ebene 3).
//  • Länder ohne Weltdaten: Größe der 1. Liga je Zeitraum (Feld `leagueSizes`).
// Für Tests: Zeilen `tr[data-cc]`, Karte `.ed-lgcard`, Knöpfe `lg-era-add`, `lg-era-reset`, `lg-size-add`,
// `lg-reform-add`, Zeilen `.ed-lg-eras tr[data-from]`.
// =============================================================================
type P = { ds: Dataset; onChange: () => void };
let memo = { cc: 'ger', q: '', reform: 0 };

interface Land { cc: string; key: string; name: string; kind: 'data' | 'first' }
function lands(): Land[] {
  const out: Land[] = WORLD_COUNTRIES.map((d) => ({ cc: d.cc, key: d.key, name: d.name, kind: 'data' }));
  const have = new Set(out.map((l) => l.cc));
  for (const d of LEAGUE_DEFS) if (!have.has(d.cc)) { have.add(d.cc); out.push({ cc: d.cc, key: d.key, name: d.key, kind: 'first' }); }
  return out;
}

const even = (n: number) => n - (n % 2);
interface Period { from: number; to: number; t1: number; groups: number[] }
/** Zeiträume gleicher Größe der 1./2. Ebene aus den Ligen je Saison (Datensatz vor eingebaut). */
function periodsOf(ds: Dataset, cc: string): Period[] {
  const own = ds.worldData?.[cc]?.seasons ?? {};
  const years = [...new Set([...worldYears(cc), ...Object.keys(own).map(Number)])].sort((a, b) => a - b);
  const out: Period[] = [];
  for (const y of years) {
    const row = (own[String(y)] ?? worldSeason(cc, y)) as SeasonRow | null;
    if (!row?.t1?.length) continue;
    const t1 = even(row.t1.length);
    const groups = rowGroups(row).map((g) => even(g.length));
    const last = out[out.length - 1];
    if (last && last.t1 === t1 && last.groups.join() === groups.join() && last.to === y - 1) last.to = y;
    else out.push({ from: y, to: y, t1, groups });
  }
  return out;
}
const season = (y: number) => `${y}/${String((y + 1) % 100).padStart(2, '0')}`;
const span = (p: Period) => (p.from === p.to ? season(p.from) : `${season(p.from)} – ${season(p.to)}`);
const groupsText = (g: number[]) => (!g.length ? 'keine 2. Liga in den Daten' : g.length === 1 ? `${g[0]} Vereine` : `${g.length} Staffeln (${g.join(' + ')})`);

function List({ ds, sel, q, setQ, onSelect }: { ds: Dataset; sel: string; q: string; setQ: (q: string) => void; onSelect: (cc: string) => void }) {
  const ql = q.trim().toLowerCase();
  const rows = lands().filter((l) => !ql || l.name.toLowerCase().includes(ql) || l.cc.includes(ql));
  const info = (l: Land) => {
    if (l.cc === 'ger') return 'Heimatland-Pyramide';
    if (l.kind === 'first') return 'nur 1. Liga';
    return (ds.leagueTiers?.[l.cc] ?? builtinTierEras(l.cc)) ? 'bis Ebene 4' : 'Ebene 1–2';
  };
  const changed = (cc: string) => !!(ds.leagueTiers?.[cc] || ds.leagueSizes?.[cc] || (cc === 'ger' && false));
  return (
    <>
      <div className="ed-fbar ed-rp-fbar">
        <label className="ed-fsearch"><Icon name="search" size={15} />
          <input value={q} placeholder="Land suchen" data-act="lg-search" onChange={(e) => setQ(e.target.value)} /></label>
      </div>
      <div className="ed-fcount"><b>{rows.length}</b> Länder<span className="ed-hint">· Weltdaten zuerst, dann Länder mit nur 1. Liga</span></div>
      <div className="ed-tscroll">
        <table className="ed-table ed-rows ed-lg-list">
          <colgroup><col /><col className="c-t" /></colgroup>
          <thead><tr><th>Land</th><th>Ligen</th></tr></thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.cc} data-cc={l.cc} className={sel === l.cc ? 'sel' : ''} onClick={() => onSelect(l.cc)}>
                <td><span className="ed-land"><CountryFlag country={l.key} height={14} noLink /><span className="ed-nm-t">{l.name}</span>{changed(l.cc) && <span className="ed-tag">geändert</span>}</span></td>
                <td className="ed-dim">{info(l)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

// --- Ebene 3/4 je Epoche --------------------------------------------------------------------------------
const blankRow = (name: string, teams: number | null = 18): TierRow => ({ name, groups: 1, teams });
function TierInput({ row, k, onSet }: { row: TierRow; k: 'groups' | 'teams'; onSet: () => void }) {
  const v = row[k];
  return <input className="ed-in num ed-lg-num" type="number" min={k === 'groups' ? 1 : 0} key={String(v)} defaultValue={v ?? ''} placeholder={k === 'teams' ? 'regional' : undefined}
    onBlur={(e) => {
      const raw = e.target.value.trim();
      const n = raw === '' ? null : Math.max(k === 'groups' ? 1 : 2, Math.round(Number(raw)));
      if (k === 'groups') { if (n != null && n !== row.groups) { row.groups = n; onSet(); } }
      else if (n !== row.teams && (n == null || Number.isFinite(n))) { row.teams = n; onSet(); }
    }} />;
}

function DeepEras({ ds, cc, onChange, abroad }: { ds: Dataset; cc: string; onChange: () => void; abroad?: boolean }) {
  const own = ds.leagueTiers?.[cc];
  const std = builtinTierEras(cc);
  const eras = own ?? std;
  const edit = (): TierEra[] => {
    if (!ds.leagueTiers?.[cc]) (ds.leagueTiers ??= {})[cc] = JSON.parse(JSON.stringify(eras ?? []));
    return ds.leagueTiers![cc];
  };
  const set = () => { const l = ds.leagueTiers?.[cc]; if (l) l.sort((a, b) => a.from - b.from); onChange(); };
  const create = () => {
    const p = periodsOf(ds, cc)[0];
    (ds.leagueTiers ??= {})[cc] = [{ from: 1975, tiers: [blankRow('1. Liga', p?.t1 ?? 18), blankRow('2. Liga', p?.groups[0] ?? 18), blankRow('3. Liga', 18), blankRow('4. Liga', null)] }];
    onChange();
  };
  return (
    <CardSec title={abroad ? 'Unterbau im Hintergrund (Ebene 3 und 4)' : 'Ebene 3 und 4'}>
      <div className="ed-explain">
        Je Zeitraum ab Saison: Zahl der Staffeln und Mannschaften je Staffel (leer = regional verschieden). Die Ebenen werden simuliert, wenn das Land in der Länderwertung weit oben steht: Rang 1–5 bis Ebene 4, Rang 6–7 Ebene 3. Im Spiel höchstens 4 Staffeln je Ebene, ungerade Größen werden abgerundet.
        {abroad && ' Für Deutschland gilt das nur, wenn du in einem anderen Land spielst.'}
      </div>
      {!eras ? (
        <button type="button" className="b3 b3-s" data-act="lg-era-create" onClick={create}><Icon name="plus" size={15} /> Struktur für Ebene 3 und 4 anlegen</button>
      ) : (
        <>
          <table className="ed-table ed-rows ed-lg-eras">
            <colgroup><col className="c-y" /><col /><col /><col /><col /><col className="c-x" /></colgroup>
            <thead>
              <tr><th>ab Saison</th><th className="num">Ebene 3: Staffeln</th><th className="num">Mannschaften je Staffel</th><th className="num">Ebene 4: Staffeln</th><th className="num">Mannschaften je Staffel</th><th /></tr>
            </thead>
            <tbody>
              {eras.map((e, i) => (
                <tr key={`${e.from}-${i}`} data-from={e.from}>
                  <td><input className="ed-in num ed-lg-num" type="number" key={e.from} defaultValue={e.from} aria-label="ab Saison"
                    onBlur={(ev) => { const v = Math.round(Number(ev.target.value)); if (Number.isFinite(v) && v !== e.from) { edit()[i].from = v; set(); } }} /></td>
                  {([2, 3] as const).map((t) => (
                    <FragmentTier key={t} row={eras === own ? e.tiers[t] : undefined} view={e.tiers[t]} onEdit={() => edit()[i].tiers[t]} onSet={set} />
                  ))}
                  <td className="x">{eras.length > 1 && <button type="button" className="ed-ib danger" title="Zeitraum entfernen" aria-label="entfernen" onClick={() => { edit().splice(i, 1); set(); }}><Icon name="close" size={14} /></button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="ed-lg-acts">
            <button type="button" className="b3 b3-s" data-act="lg-era-add" onClick={() => { const l = edit(); const last = l[l.length - 1]; l.push({ from: (last?.from ?? 1975) + 5, tiers: JSON.parse(JSON.stringify(last?.tiers ?? [blankRow('1. Liga'), blankRow('2. Liga'), blankRow('3. Liga'), blankRow('4. Liga', null)])) }); set(); }}><Icon name="plus" size={15} /> Zeitraum</button>
            {own && <button type="button" className="b3 b3-s" data-act="lg-era-reset" onClick={() => { delete ds.leagueTiers![cc]; onChange(); }}>{std ? 'Eingebaute Struktur wiederherstellen' : 'Struktur entfernen'}</button>}
            {own && <span className="ed-hint">geändert gegenüber dem Spiel</span>}
          </div>
        </>
      )}
    </CardSec>
  );
}

/** Zwei Zellen einer Ebene: Staffeln, Mannschaften (Namen zeigt das Spiel nach eigenem Schema, data/leagueNames.ts). Bearbeiten legt beim ersten Mal die eigene Kopie an. */
function FragmentTier({ view, row, onEdit, onSet }: { view: TierRow; row?: TierRow; onEdit: () => TierRow; onSet: () => void }) {
  const target = (): TierRow => row ?? onEdit();
  return (
    <>
      <td><TierInput row={view} k="groups" onSet={() => { const t = target(); t.groups = view.groups; onSet(); }} /></td>
      <td><TierInput row={view} k="teams" onSet={() => { const t = target(); t.teams = view.teams; onSet(); }} /></td>
    </>
  );
}

// --- Länder mit nur 1. Liga ------------------------------------------------------------------------------
function FirstLeagueSizes({ ds, cc, onChange }: P & { cc: string }) {
  const own = ds.leagueSizes?.[cc];
  const sizes = own ?? builtinLeagueSizes(cc) ?? [];
  const edit = () => { if (!ds.leagueSizes?.[cc]) (ds.leagueSizes ??= {})[cc] = sizes.map(([y, n]) => [y, n]); return ds.leagueSizes![cc]; };
  const set = () => { ds.leagueSizes?.[cc]?.sort((a, b) => a[0] - b[0]); onChange(); };
  const num = (v: number, label: string, on: (n: number) => void) => (
    <input className="ed-in num ed-lg-num" type="number" key={v} defaultValue={v} aria-label={label}
      onBlur={(e) => { const n = Math.round(Number(e.target.value)); if (Number.isFinite(n) && n !== v) on(n); }} />
  );
  return (
    <CardSec title="1. Liga">
      <div className="ed-explain">Das Land spielt im Hintergrund nur seine 1. Liga, Spieltag für Spieltag. Je Zeitraum ab Saison die Zahl der Vereine (ungerade wird abgerundet); der erste Zeitraum ist zugleich der Beginn des Spielbetriebs. Vereine entstehen aus den Städten des Landes.</div>
      <table className="ed-table ed-rows ed-lg-sizes">
        <colgroup><col className="c-y" /><col className="c-y" /><col className="c-x" /></colgroup>
        <thead><tr><th>ab Saison</th><th className="num">Vereine</th><th /></tr></thead>
        <tbody>
          {sizes.map(([y, n], i) => (
            <tr key={`${y}-${i}`} data-from={y}>
              <td>{num(y, 'ab Saison', (v) => { edit()[i][0] = v; set(); })}</td>
              <td>{num(n, 'Vereine', (v) => { edit()[i][1] = Math.max(4, v); set(); })}</td>
              <td className="x">{sizes.length > 1 && <button type="button" className="ed-ib danger" title="Zeitraum entfernen" aria-label="entfernen" onClick={() => { edit().splice(i, 1); set(); }}><Icon name="close" size={14} /></button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="ed-lg-acts">
        <button type="button" className="b3 b3-s" data-act="lg-size-add" onClick={() => { const l = edit(); const last = l[l.length - 1]; l.push([(last?.[0] ?? 1975) + 5, last?.[1] ?? 16]); set(); }}><Icon name="plus" size={15} /> Zeitraum</button>
        {own && <button type="button" className="b3 b3-s" data-act="lg-size-reset" onClick={() => { delete ds.leagueSizes![cc]; onChange(); }}>Eingebaute Größen wiederherstellen</button>}
        {own && <span className="ed-hint">geändert gegenüber dem Spiel</span>}
      </div>
    </CardSec>
  );
}

// --- Deutschland: Startstruktur und Reformen ---------------------------------------------------------------
const GROUPS = [
  { value: 'nord', label: 'Nord' }, { value: 'sued', label: 'Süd' }, { value: 'nordost', label: 'Nordost' }, { value: 'west', label: 'West' },
  { value: 'suedwest', label: 'Südwest' }, { value: 'bayern', label: 'Bayern' },
];
const DIV_COLS: Col[] = [
  { key: 'name', label: 'Name', loc: true },
  { key: 'tier', label: 'Ebene', type: 'number' },
  { key: 'group', label: 'Staffel', type: 'select', optional: true, emptyLabel: 'eingleisig', options: GROUPS, csv: LEAGUE_GROUP },
  { key: 'teamCount', label: 'Vereine', type: 'number', hint: 'gerade Zahl' },
  { key: 'upSlots', label: 'Aufsteiger', type: 'number', optional: true, placeholder: () => 'je Staffel 1' },
  { key: 'id', label: 'Kennung' },
];

function Divisions({ rows, onChange, act }: { rows: DivisionTarget[]; onChange: () => void; act: string }) {
  const fix = () => { for (const r of rows) if (r.group === undefined) r.group = null; onChange(); };
  return (
    <>
      <table className="ed-table ed-rows ed-lg-divs">
        <colgroup><col /><col className="c-y" /><col className="c-t" /><col className="c-y" /><col className="c-y" /><col className="c-t" /><col className="c-x" /></colgroup>
        <thead><tr>{DIV_COLS.map((c) => <th key={c.key} title={c.hint}>{c.label}</th>)}<th /></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} data-rowid={r.id}>
              {DIV_COLS.map((c) => <td key={c.key}><Cell row={r as unknown as Record<string, unknown>} col={c} onChange={fix} /></td>)}
              <td className="x"><button type="button" className="ed-ib danger" title="Liga entfernen" aria-label="entfernen" onClick={() => { rows.splice(i, 1); onChange(); }}><Icon name="close" size={14} /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="ed-lg-acts">
        <button type="button" className="b3 b3-s" data-act={act} onClick={() => { const last = rows[rows.length - 1]; rows.push({ id: `tier${(last?.tier ?? 2) + 1}`, tier: (last?.tier ?? 2) + 1, group: null, name: 'Neue Liga', teamCount: 18 }); onChange(); }}><Icon name="plus" size={15} /> Liga</button>
      </div>
    </>
  );
}

const REFORM_COLS: Col[] = [
  { key: 'title', label: 'Titel', loc: true },
  { key: 'effectiveSeason', label: 'Ab Saison', hint: 'z. B. 1981/82' },
  { key: 'reformId', label: 'Kennung', hint: 'Eingebaute Reformen haben eigene Übergangsregeln, die über die Kennung verknüpft sind' },
  { key: 'description', label: 'Beschreibung', type: 'longtext', loc: true },
  { key: 'qualificationRule', label: 'Qualifikation', type: 'longtext', loc: true },
];

function GermanPyramid({ ds, onChange, reform, setReform }: P & { reform: number; setReform: (i: number) => void }) {
  const L = ds.leagues;
  const order = L.reforms.map((r, i) => ({ r, i })).sort((a, b) => a.r.effectiveSeason.localeCompare(b.r.effectiveSeason));
  const cur = L.reforms[reform] ?? L.reforms[order[0]?.i ?? -1];
  return (
    <>
      <CardSec title="Startstruktur 1975/76">
        <div className="ed-explain">Die Ligen, die das Spiel beim Start in Deutschland selbst führt. Ebenen darunter laufen als Amateur-Pool.</div>
        <Divisions rows={L.base} onChange={onChange} act="lg-base-add" />
      </CardSec>
      <CardSec title="Ligareformen">
        <div className="ed-explain">Jede Reform beschreibt die <b>vollständige</b> Struktur ab ihrer Saison; Auf- und Abstiege beim Übergang regelt das Spiel. Die vier eingebauten Reformen (1981, 1991, 1994, 2008) haben eigene Übergangsregeln über ihre Kennung. Reformen mit eigener Kennung bauen die Pyramide noch nicht um (nur normaler Auf- und Abstieg).</div>
        <div className="ed-lg-reforms">
          {order.map(({ r, i }) => (
            <button type="button" key={i} className={`ed-lg-rf ${cur === r ? 'on' : ''}`} data-act="lg-reform" data-id={r.reformId} onClick={() => setReform(i)}>
              <b>{r.effectiveSeason}</b><span>{r.title}</span>
            </button>
          ))}
          <button type="button" className="b3 b3-s" data-act="lg-reform-add" onClick={() => {
            const r: LeagueReform = { reformId: `reform_${L.reforms.length + 1}`, effectiveSeason: '2030/31', title: 'Neue Reform', description: '', affectedTiers: [], qualificationRule: '', targetStructure: (cur?.targetStructure ?? L.base).map((d) => ({ ...d })) };
            L.reforms.push(r); onChange(); setReform(L.reforms.length - 1);
          }}><Icon name="plus" size={15} /> Reform</button>
        </div>
      </CardSec>
      {cur && (
        <CardSec title={`Reform ${cur.effectiveSeason}: ${cur.title}`}>
          <div className="ed-rp-form">
            {REFORM_COLS.map((c) => (
              <label key={c.key} className={`ed-field ${c.type === 'longtext' ? 'wide' : ''}`}>
                <span className="ed-label">{c.label}</span>
                <Cell row={cur as unknown as Record<string, unknown>} col={c} onChange={onChange} />
                {c.hint && <span className="ed-hint">{c.hint}</span>}
              </label>
            ))}
            <label className="ed-field">
              <span className="ed-label">Betroffene Ebenen</span>
              <input className="ed-in" key={cur.affectedTiers.join(',')} defaultValue={cur.affectedTiers.join(', ')} placeholder="z. B. 2, 3"
                onBlur={(e) => { const v = e.target.value.split(/[,\s]+/).map(Number).filter((n) => Number.isFinite(n) && n > 0); if (v.join() !== cur.affectedTiers.join()) { cur.affectedTiers = v; onChange(); } }} />
              <span className="ed-hint">für die Chronik</span>
            </label>
          </div>
          <div className="ed-lg-sub">Struktur ab {cur.effectiveSeason}</div>
          <Divisions rows={cur.targetStructure} onChange={onChange} act="lg-target-add" />
          <div className="ed-lg-acts">
            <button type="button" className="b3 b3-s" data-act="lg-reform-del" onClick={() => { L.reforms.splice(L.reforms.indexOf(cur), 1); setReform(0); onChange(); }}>Reform löschen</button>
          </div>
        </CardSec>
      )}
    </>
  );
}

function CountryCard({ ds, onChange, land, reform, setReform }: P & { land: Land; reform: number; setReform: (i: number) => void }) {
  const goto = useGoto();
  const periods = land.kind === 'data' ? periodsOf(ds, land.cc) : [];
  const def = COUNTRY_BY_CC[land.cc];
  return (
    <div className="ed-card2 ed-lgcard" key={land.cc}>
      <div className="ed-chead">
        <span className="ed-chead-crest"><CountryFlag country={land.key} height={40} noLink /></span>
        <div className="ed-chead-t">
          <div className="ed-chead-n">{land.name}</div>
          <div className="ed-chead-s"><span>{land.kind === 'data' ? `Weltdaten · ${def?.from ?? 1975}${def?.to ? `–${def.to}` : ' bis heute'}` : 'nur 1. Liga im Hintergrund'}</span><span className="ed-tag">{land.cc}</span></div>
        </div>
      </div>
      <div className="ed-cbody">
        {land.cc === 'ger' && <GermanPyramid ds={ds} onChange={onChange} reform={reform} setReform={setReform} />}
        {land.kind === 'data' && (
          <CardSec title={land.cc === 'ger' ? '1. und 2. Liga in den Weltdaten' : '1. und 2. Ebene'}>
            <div className="ed-explain">
              Zeiträume gleicher Größe aus den Vereinslisten der Saisons; dort änderst du sie: <button type="button" className="ed-link inl" data-act="lg-goto-world" onClick={() => goto('world', { cc: land.cc })}>Ligen je Saison</button>.
              {land.cc === 'ger' ? ' Gilt für Deutschland nur, wenn du in einem anderen Land spielst; als Heimatland zählen Startstruktur und Reformen oben.' : ' Spielst du in diesem Land, gilt dieselbe Struktur für deine Liga.'}
            </div>
            {periods.length ? (
              <table className="ed-table ed-rows ed-lg-periods">
                <colgroup><col /><col className="c-t" /><col /></colgroup>
                <thead><tr><th>Zeitraum</th><th className="num">1. Liga</th><th>2. Ebene</th></tr></thead>
                <tbody>{periods.map((p) => <tr key={p.from}><td>{span(p)}</td><td className="num">{p.t1}</td><td className="ed-dim">{groupsText(p.groups)}</td></tr>)}</tbody>
              </table>
            ) : <div className="ed-empty">Keine Saisons in den Daten.</div>}
          </CardSec>
        )}
        {land.kind === 'data' && <DeepEras ds={ds} cc={land.cc} onChange={onChange} abroad={land.cc === 'ger'} />}
        {land.kind === 'first' && <FirstLeagueSizes ds={ds} cc={land.cc} onChange={onChange} />}
      </div>
    </div>
  );
}

export function LeaguesSection({ ds, onChange }: P) {
  const target = useNavTarget();
  const all = lands();
  const [st, setSt] = useState(() => ({ ...memo, ...(target?.cc ? { cc: target.cc } : target?.id?.startsWith('reform') || target?.id?.startsWith('tier') ? { cc: 'ger' } : {}) }));
  const set = (p: Partial<typeof memo>) => setSt((s) => (memo = { ...s, ...p }));
  const land = all.find((l) => l.cc === st.cc) ?? all[0];
  return (
    <div className="ed-rec ed-leagues">
      <div className="ed-box ed-rec-list">
        <div className="ed-box-h"><span className="ed-box-t">Länder</span></div>
        <div className="ed-box-b"><List ds={ds} sel={land.cc} q={st.q} setQ={(q) => set({ q })} onSelect={(cc) => set({ cc })} /></div>
      </div>
      <div className="ed-box ed-rec-card">
        <CountryCard ds={ds} onChange={onChange} land={land} reform={st.reform} setReform={(i) => set({ reform: i })} />
      </div>
    </div>
  );
}
