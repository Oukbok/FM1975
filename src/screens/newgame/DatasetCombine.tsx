// =============================================================================
// Spielstart › Datensätze kombinieren (Wunsch Pascal 12.12.2026: beim Vorbereiten einer Spieldatei
// festlegen, welche Bereiche überschrieben werden, und mehrere Datensätze kombinieren).
// Grundlage + weitere Datensätze, von denen je gewählte Bereiche die Grundlage überschreiben
// (spätere gewinnen). Das Ergebnis wird als eigener Datensatz in der Bibliothek abgelegt und für
// das neue Spiel gewählt; der Spielstand verweist wie immer auf dessen ID.
// Für Tests: `.dsc-modal`, Schichten `.dsc-layer`, Kästchen `[data-area]`, `[data-act=dsc-add|dsc-ok]`.
// =============================================================================
import { useMemo, useState } from 'react';
import { BUILTIN_ID, builtinDataset } from '../../data/dataset/builtin';
import { combineDatasets, DATASET_AREAS, differingAreas, type AreaKey } from '../../data/dataset/combine';
import type { Dataset } from '../../data/dataset/schema';
import { cachedDataset, cachedSummaries, freeDatasetId, slugId, storeDataset } from '../../data/dataset/storage';
import Select from '../../ui/Select';

interface LayerState { id: string; areas: AreaKey[] }
const full = (id: string): Dataset => (id === BUILTIN_ID ? builtinDataset() : cachedDataset(id) ?? builtinDataset());

export function DatasetCombine({ baseId, onDone, onClose }: { baseId: string; onDone: (id: string) => void; onClose: () => void }) {
  const all = useMemo(() => cachedSummaries(), []);
  const [base, setBase] = useState(baseId);
  const [layers, setLayers] = useState<LayerState[]>([]);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string[]>([]);
  const nameOf = (id: string) => all.find((x) => x.id === id)?.name ?? id;
  const baseDs = useMemo(() => full(base), [base]);
  const diffs = useMemo(() => Object.fromEntries(all.map((x) => [x.id, new Set(x.id === base ? [] : differingAreas(baseDs, full(x.id)))])), [all, base, baseDs]);
  const free = all.filter((x) => x.id !== base && !layers.some((l) => l.id === x.id));
  const put = (i: number, l: LayerState) => setLayers((ls) => ls.map((x, j) => (j === i ? l : x)));
  const addLayer = () => { const x = free[0]; if (x) setLayers((ls) => [...ls, { id: x.id, areas: [...diffs[x.id]] }]); };
  const used = layers.filter((l) => l.areas.length);
  const auto = [nameOf(base), ...used.map((l) => nameOf(l.id))].join(' + ');
  const ok = async () => {
    setBusy(true); setErr([]);
    const title = name.trim() || auto;
    const ds = combineDatasets(baseDs, used.map((l) => ({ source: full(l.id), areas: l.areas })), { id: freeDatasetId(slugId(title), all.map((x) => x.id)), name: title });
    const errs = await storeDataset(ds);
    setBusy(false);
    if (errs.length) { setErr(errs); return; }
    onDone(ds.meta.id);
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-xl dsc-modal" role="dialog" aria-label="Datensätze kombinieren" onClick={(e) => e.stopPropagation()}>
        <div className="mx-head">
          <h2>Datensätze kombinieren</h2>
          <button className="modal-close" onClick={onClose} aria-label="Schließen">×</button>
        </div>
        <div className="mx-body dsc-body">
          <p className="dsc-intro">Wähle eine Grundlage und beliebig viele weitere Datensätze. Von jedem weiteren Datensatz überschreiben nur die angekreuzten Bereiche die Grundlage; bei gleichen Bereichen gewinnt der Datensatz, der weiter unten steht. Das Ergebnis liegt danach als eigener Datensatz in der Bibliothek.</p>
          <div className="dsc-row">
            <label className="dsc-field"><span>Grundlage</span>
              <Select value={base} onChange={(v) => { setBase(v); setLayers([]); }}>
                {all.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </Select>
            </label>
            <label className="dsc-field wide"><span>Name der Kombination</span>
              <input className="dsc-input" value={name} placeholder={auto} maxLength={60} onChange={(e) => setName(e.target.value)} />
            </label>
          </div>
          {layers.map((l, i) => (
            <div key={l.id} className="dsc-layer" data-layer={l.id}>
              <div className="dsc-layer-h">
                <span className="dsc-layer-n">{i + 1}. überschreibt mit</span>
                <Select value={l.id} onChange={(v) => put(i, { id: v, areas: [...diffs[v]] })}>
                  {[all.find((x) => x.id === l.id)!, ...free].map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </Select>
                <span className="dsc-layer-c">{l.areas.length} von {DATASET_AREAS.length} Bereichen</span>
                <button type="button" className="b3 b3-s" onClick={() => put(i, { ...l, areas: [...diffs[l.id]] })}>Nur Unterschiede</button>
                <button type="button" className="b3 b3-s" onClick={() => put(i, { ...l, areas: DATASET_AREAS.map((a) => a.key) })}>Alle</button>
                <button type="button" className="b3 b3-s" onClick={() => setLayers((ls) => ls.filter((_, j) => j !== i))}>Entfernen</button>
              </div>
              <div className="dsc-areas">
                {DATASET_AREAS.map((a) => {
                  const on = l.areas.includes(a.key);
                  return (
                    <button key={a.key} type="button" className={`chk b3-s ${on ? 'on' : ''}`} data-area={a.key} aria-pressed={on}
                      onClick={() => put(i, { ...l, areas: on ? l.areas.filter((k) => k !== a.key) : [...l.areas, a.key] })}>
                      <span>{a.label}</span>{!diffs[l.id].has(a.key) && <small>gleich</small>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <button type="button" className="b3" data-act="dsc-add" disabled={!free.length} onClick={addLayer}>Weiteren Datensatz hinzufügen</button>
          {err.length > 0 && <p className="dsc-err" role="alert">{err.join(' ')}</p>}
        </div>
        <div className="mx-foot">
          <button type="button" className="b3" onClick={onClose}>Abbrechen</button>
          <button type="button" className="b3 b3-primary" data-act="dsc-ok" disabled={busy || !used.length} onClick={() => void ok()}>Kombination anlegen und verwenden</button>
        </div>
      </div>
    </div>
  );
}
