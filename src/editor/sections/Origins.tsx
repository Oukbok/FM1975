import { useMemo, useState } from 'react';
import Icon from '../../components/Icon';
import { FACE_OPTIONS } from '../../data/faceGroups';
import { Dataset, OriginData } from '../../data/dataset/schema';
import { WORLD_COUNTRIES } from '../../data/world/countries';
import Select from '../../ui/Select';
import { useNavTarget } from '../nav';
import { CardSec } from './LegendCard';
import { LegendFlag } from './legendBits';

// =============================================================================
// NAMEN › HERKÜNFTE (Umbau 12/2026, Muster Liste + Karteikarte): links alle Herkünfte
// (`names.origins`), rechts die Karte: Nation, Gesichtstyp, Vor- und Nachnamen, Beispielnamen und
// wo die Herkunft verwendet wird (Länder der Weltdaten, Hintergrund-Simulation, Mischung je Jahr).
// Umbenennen zieht die Verweise in `names.mix` und `europe.countries[].origin` mit.
// Für Tests: Zeilen `tr[data-key]` (Herkunft-ID), Karte `.ed-orcard`.
// =============================================================================
let memo = { id: '', q: '' };

type P = { ds: Dataset; onChange: () => void };
const FACE_LABEL = Object.fromEntries(FACE_OPTIONS.map((f) => [f.value, f.label]));
const splitNames = (s: string) => [...new Set(s.split(/[,\n;]/).map((x) => x.trim()).filter(Boolean))];

/** Wo eine Herkunft verwendet wird. */
function usesOf(ds: Dataset, id: string) {
  const countries = WORLD_COUNTRIES.filter((c) => c.origin === id).map((c) => c.name);
  const seeds = ds.europe.countries.filter((c) => c.origin === id).map((c) => c.name).filter((n) => !countries.includes(n));
  const mix = ds.names.mix.filter(([, w]) => (w[id] ?? 0) > 0).map(([y, w]) => [y, w[id]] as const);
  return { countries, seeds, mix };
}

function List({ ds, sel, q, setQ, onSelect, onAdd }: { ds: Dataset; sel: string; q: string; setQ: (q: string) => void; onSelect: (id: string) => void; onAdd: () => void }) {
  const ql = q.trim().toLowerCase();
  const rows = ds.names.origins.filter((o) => !ql || o.id.toLowerCase().includes(ql) || o.nationality.toLowerCase().includes(ql) || (FACE_LABEL[o.face] ?? '').toLowerCase().includes(ql));
  return (
    <>
      <div className="ed-fbar">
        <label className="ed-fsearch"><Icon name="search" size={15} />
          <input value={q} placeholder="Suchen" data-act="or-search" onChange={(ev) => setQ(ev.target.value)} /></label>
        <button type="button" className="b3 b3-s" data-act="or-add" onClick={onAdd}><Icon name="plus" size={15} /> Herkunft</button>
      </div>
      <div className="ed-fcount"><b>{rows.length}</b> Herkünfte<span className="ed-hint">· liefern Namen, Nationalität und Gesicht erzeugter Spieler</span></div>
      <div className="ed-tscroll">
        <table className="ed-table ed-rows ed-or-list">
          <colgroup><col /><col className="c-g" /><col className="c-n" /><col className="c-n" /></colgroup>
          <thead><tr><th>Herkunft</th><th>Gesicht</th><th className="num">Vornamen</th><th className="num">Nachnamen</th></tr></thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id} data-key={o.id} className={sel === o.id ? 'sel' : ''} onClick={() => onSelect(o.id)}>
                <td><span className="ed-land"><LegendFlag code={o.nationality} h={14} /><span className="ed-nm-t">{o.id}</span><span className="ed-dim">{o.nationality}</span></span></td>
                <td className="ed-dim">{FACE_LABEL[o.face] ?? o.face}</td>
                <td className="num">{o.first.length}</td>
                <td className="num">{o.last.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="ed-lfoot"><span className="ed-hint">Vornamen je Jahrgang, Mischung und Ethnie: Reiter oben.</span></div>
    </>
  );
}

function NameList({ label, list, act, onSet }: { label: string; list: string[]; act: string; onSet: (l: string[]) => void }) {
  return (
    <label className="ed-field ed-or-names"><span className="ed-label">{label} <span className="ed-dim">({list.length})</span></span>
      <textarea key={list.join('|')} className="ed-in" rows={7} data-act={act} defaultValue={list.join(', ')}
        onBlur={(ev) => { const l = splitNames(ev.target.value); if (l.join('|') !== list.join('|')) onSet(l); }} />
      <span className="ed-hint">Mit Komma oder Zeilenumbruch trennen; doppelte Namen werden entfernt.</span>
    </label>
  );
}

function Samples({ o }: { o: OriginData }) {
  const [seed, setSeed] = useState(0);
  const firsts = o.firstByEra?.length ? o.firstByEra[o.firstByEra.length - 1][1] : o.first;
  const names = useMemo(() => {
    if (!o.first.length && !firsts.length) return [];
    if (!o.last.length) return [];
    const pick = (l: string[]) => l[Math.floor(Math.random() * l.length)];
    return Array.from({ length: 8 }, (_, i) => `${pick(i % 2 && firsts.length ? firsts : o.first.length ? o.first : firsts)} ${pick(o.last)}`);
  }, [o, seed, o.first.length, o.last.length]);
  return (
    <>
      {names.length ? <div className="ed-or-samples" data-act="or-samples">{names.map((n, i) => <span key={i}>{n}</span>)}</div>
        : <div className="ed-explain">Noch keine Namen – ohne Vor- und Nachnamen erzeugt diese Herkunft keine Spieler.</div>}
      <button type="button" className="b3 b3-s ed-eu-add" data-act="or-shuffle" onClick={() => setSeed(seed + 1)}><Icon name="dice" size={15} /> Neu mischen</button>
    </>
  );
}

function OriginCard({ ds, o, onChange, onRename, onDelete, onCopy }: P & { o: OriginData; onRename: (id: string) => string | null; onDelete: () => void; onCopy: () => void }) {
  const [err, setErr] = useState<string | null>(null);
  const u = usesOf(ds, o.id);
  const fixed = u.countries.length + u.seeds.length > 0;
  return (
    <div className="ed-card2 ed-orcard" key={o.id}>
      <div className="ed-chead">
        <span className="ed-chead-crest"><LegendFlag code={o.nationality} h={40} /></span>
        <div className="ed-chead-t">
          <div className="ed-chead-n">{o.id}</div>
          <div className="ed-chead-s"><span>Nation {o.nationality}</span><span>{FACE_LABEL[o.face] ?? o.face}</span><span>{o.first.length} Vornamen · {o.last.length} Nachnamen</span></div>
        </div>
        <div className="ed-chead-a">
          <button type="button" className="ed-ib" title="Kopie anlegen" aria-label="Kopie anlegen" data-act="or-copy" onClick={onCopy}><Icon name="copy" size={18} /></button>
          <button type="button" className="ed-ib danger" disabled={fixed} data-act="or-delete" aria-label="Löschen"
            title={fixed ? 'Wird von einem Land verwendet – erst dort eine andere Herkunft wählen' : 'Herkunft löschen (Rückgängig mit Strg+Z)'} onClick={onDelete}><Icon name="trash" size={18} /></button>
        </div>
      </div>
      <div className="ed-cbody">
        <CardSec title="Grunddaten">
          <div className="ed-or-row">
            <label className="ed-field"><span className="ed-label">Kennung</span>
              <input className="ed-in" defaultValue={o.id} key={o.id} data-act="or-id"
                onBlur={(ev) => { const v = ev.target.value.trim(); if (v && v !== o.id) { const e = onRename(v); setErr(e); if (e) ev.target.value = o.id; } }} />
              <span className="ed-hint">{err ?? 'Umbenennen ändert auch Mischung und Länder'}</span></label>
            <label className="ed-field"><span className="ed-label">Nationalität</span>
              <input className="ed-in" defaultValue={o.nationality} key={`${o.id}-n`} data-act="or-nat" maxLength={4}
                onBlur={(ev) => { const v = ev.target.value.trim().toUpperCase(); if (v && v !== o.nationality) { o.nationality = v; onChange(); } }} />
              <span className="ed-hint">Länderkürzel, z. B. GER, ENG, BRA</span></label>
            <label className="ed-field"><span className="ed-label">Gesichtstyp (Vorgabe)</span>
              <Select className="ed-sel" value={o.face} options={FACE_OPTIONS} data-act="or-face" onChange={(v) => { o.face = v; onChange(); }} />
              <span className="ed-hint">Feinere Anteile je Jahr: Reiter Ethnie</span></label>
          </div>
        </CardSec>
        <CardSec title="Namen">
          <NameList label="Vornamen" list={o.first} act="or-first" onSet={(l) => { o.first = l; onChange(); }} />
          <NameList label="Nachnamen" list={o.last} act="or-last" onSet={(l) => { o.last = l; onChange(); }} />
          {o.firstByEra?.length ? <div className="ed-explain">Dazu {o.firstByEra.length} Jahrgangslisten (Reiter „Vornamen je Jahrgang“): Spieler eines Jahrgangs bekommen bevorzugt die Vornamen ihrer Zeit.</div> : null}
        </CardSec>
        <CardSec title="Beispiele">
          <Samples o={o} />
        </CardSec>
        <CardSec title="Verwendet von">
          {u.countries.length + u.seeds.length + u.mix.length === 0 ? <div className="ed-explain">Noch nirgends – in „Mischung je Jahr“ einen Anteil geben oder einem Land zuordnen.</div> : (
            <div className="ed-or-uses">
              {u.countries.length > 0 && <div><span className="ed-label">Länder</span><span>{u.countries.join(', ')}</span></div>}
              {u.seeds.length > 0 && <div><span className="ed-label">Hintergrund-Simulation</span><span>{u.seeds.join(', ')}</span></div>}
              {u.mix.length > 0 && <div><span className="ed-label">Mischung je Jahr</span><span>{u.mix.map(([y, w]) => `${y}: ${w}`).join(' · ')}</span></div>}
            </div>
          )}
        </CardSec>
      </div>
    </div>
  );
}

export function OriginsPage({ ds, onChange }: P) {
  const target = useNavTarget();
  const list = ds.names.origins;
  const [st, setSt] = useState(() => ({ ...memo, id: target?.id || memo.id || list[0]?.id || '' }));
  const set = (p: Partial<typeof memo>) => setSt((s) => (memo = { ...s, ...p }));
  const o = list.find((x) => x.id === st.id) ?? list[0];
  const freeId = (base: string) => { let i = 2; let id = base; while (list.some((x) => x.id === id)) id = `${base}_${i++}`; return id; };
  const add = (from?: OriginData) => {
    const n: OriginData = from ? { ...JSON.parse(JSON.stringify(from)), id: freeId(`${from.id}_kopie`) } : { id: freeId('herkunft'), nationality: 'GER', face: 'mitteleuropa', first: [], last: [] };
    list.push(n); onChange(); set({ id: n.id, q: '' });
  };
  const rename = (oldId: string, id: string): string | null => {
    if (!/^[a-z0-9_]+$/i.test(id)) return 'Nur Buchstaben, Ziffern und _';
    if (list.some((x) => x.id === id)) return `„${id}“ gibt es schon`;
    const r = list.find((x) => x.id === oldId); if (!r) return null;
    r.id = id;
    for (const [, w] of ds.names.mix) if (oldId in w) { w[id] = w[oldId]; delete w[oldId]; }
    for (const c of ds.europe.countries) if (c.origin === oldId) c.origin = id;
    onChange(); set({ id });
    return null;
  };
  const del = (id: string) => {
    const i = list.findIndex((x) => x.id === id); if (i < 0) return;
    list.splice(i, 1);
    for (const [, w] of ds.names.mix) delete w[id];
    onChange(); set({ id: list[Math.min(i, list.length - 1)]?.id ?? '' });
  };
  return (
    <div className="ed-rec ed-origins">
      <div className="ed-box ed-rec-list">
        <div className="ed-box-h"><span className="ed-box-t">Herkünfte</span></div>
        <div className="ed-box-b"><List ds={ds} sel={o?.id ?? ''} q={st.q} setQ={(q) => set({ q })} onSelect={(id) => set({ id })} onAdd={() => add()} /></div>
      </div>
      <div className="ed-box ed-rec-card">
        {o ? <OriginCard ds={ds} o={o} onChange={onChange} onRename={(id) => rename(o.id, id)} onDelete={() => del(o.id)} onCopy={() => add(o)} />
          : <div className="ed-explain">Keine Herkunft – links eine anlegen.</div>}
      </div>
    </div>
  );
}
