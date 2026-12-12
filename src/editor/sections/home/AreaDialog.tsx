// =============================================================================
// Fenster „Bereiche übernehmen“ (Wunsch Pascal 12.12.2026): aus einer Datei oder einem Datensatz
// der Bibliothek nur gewählte Bereiche in den geöffneten Datensatz holen. Mehrere Importe
// nacheinander kombinieren so Bereiche verschiedener Datensätze. Kern: data/dataset/combine.ts.
// Für Tests: `.ed-areas`, Kästchen `[data-area]`, Knöpfe `[data-act=areas-ok|areas-all|areas-none|areas-diff]`.
// =============================================================================
import { useMemo, useState } from 'react';
import { areaCount, DATASET_AREAS, differingAreas, type AreaKey } from '../../../data/dataset/combine';
import type { Dataset } from '../../../data/dataset/schema';

interface Props {
  source: Dataset;
  target: Dataset;
  /** Name der Quelle für den Titel (Dateiname oder Name des Datensatzes). */
  from: string;
  onOk: (areas: AreaKey[]) => void;
  close: () => void;
}

export function AreaDialog({ source, target, from, onOk, close }: Props) {
  const diff = useMemo(() => new Set(differingAreas(target, source)), [source, target]);
  const [sel, setSel] = useState<Set<AreaKey>>(() => new Set(diff));
  const toggle = (k: AreaKey) => setSel((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const picked = DATASET_AREAS.filter((a) => sel.has(a.key)).map((a) => a.key);
  return (
    <div className="ed-dlg-back" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="ed-dlg ed-areas" role="dialog" aria-label="Bereiche übernehmen">
        <div className="ed-dlg-title">Bereiche übernehmen aus <span translate="no">„{from}“</span></div>
        <div className="ed-dlg-body">
          <p>Die angekreuzten Bereiche des geöffneten Datensatzes <b translate="no">„{target.meta.name}“</b> werden überschrieben, alle anderen bleiben, wie sie sind. So lassen sich mehrere Importe kombinieren: einfach nacheinander aus weiteren Dateien oder Datensätzen übernehmen.</p>
          <div className="ed-areas-bar">
            <button type="button" className="ed-mini-btn" data-act="areas-diff" onClick={() => setSel(new Set(diff))}>Nur Unterschiede</button>
            <button type="button" className="ed-mini-btn" data-act="areas-all" onClick={() => setSel(new Set(DATASET_AREAS.map((a) => a.key)))}>Alle</button>
            <button type="button" className="ed-mini-btn" data-act="areas-none" onClick={() => setSel(new Set())}>Keine</button>
          </div>
          <div className="ed-areas-grid">
            {DATASET_AREAS.map((a) => (
              <button key={a.key} type="button" className={`chk b3-s ${sel.has(a.key) ? 'on' : ''}`} data-area={a.key} aria-pressed={sel.has(a.key)} onClick={() => toggle(a.key)}>
                <span className="ed-areas-n">{a.label}</span>
                <span className="ed-areas-c">{diff.has(a.key) ? `${areaCount(source, a.key).toLocaleString('de-DE')} Einträge` : 'gleich'}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="ed-dlg-foot">
          <button className="ed-btn on" data-act="areas-ok" disabled={!picked.length} onClick={() => { close(); onOk(picked); }}>{picked.length === 1 ? '1 Bereich überschreiben' : `${picked.length} Bereiche überschreiben`}</button>
          <button className="ed-btn" data-act="dlg-cancel" onClick={close}>Abbrechen</button>
        </div>
      </div>
    </div>
  );
}
