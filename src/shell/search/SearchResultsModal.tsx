// =============================================================================
// SUCHE – „Alle Ergebnisse“: Fenster im Stil des Spiels (dunkelblauer Kopf, Papier),
// Suchfeld zum Verfeinern, Reiter Alle | je Gruppe mit Anzahl. „Alle“ zeigt je
// Gruppe bis zu 8 Treffer, ein Reiter bis zu 200. Spieler mit Stärke als Spanne aus
// dem Wissenssystem (game/knowledge.ts – fremde Spieler nie mit wahrem Wert).
// Portal in .display-content (die Kopfleiste hat einen eigenen Stapelkontext).
// =============================================================================
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../../components/Icon';
import { knowledgeView } from '../../game/knowledge';
import { knowCtx } from '../../game/playerPool';
import type { Game } from '../../game/state';
import { KIND_ORDER, KIND_TITLE, runSearch, type SearchEntry, type SearchKind } from './searchCore';
import { SearchRow } from './SearchRows';

const PER_GROUP_ALL = 8;
const PER_TAB = 200;

export function SearchResultsModal({ g, entries, initial, onPick, onClose }: {
  g: Game; entries: SearchEntry[]; initial: string; onPick: (e: SearchEntry) => void; onClose: () => void;
}) {
  const [q, setQ] = useState(initial);
  const [tabSel, setTab] = useState<'all' | SearchKind>('all');
  const res = useMemo(() => runSearch(entries, q, PER_TAB), [entries, q]);
  const ctx = useMemo(() => knowCtx(g), [g]);
  const body = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  useEffect(() => { body.current?.scrollTo(0, 0); }, [tabSel, q]);
  // Gewählter Reiter ohne Treffer (Suchbegriff geändert) → Alle.
  const tab = tabSel !== 'all' && !res.groups.some((gr) => gr.kind === tabSel) ? 'all' : tabSel;
  const groups = [...res.groups].sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind));
  const shown = tab === 'all' ? res.groups : res.groups.filter((gr) => gr.kind === tab);

  // Stärke: eigene genau, fremde als Spanne nach Kenntnis (nur für gezeigte Zeilen gerechnet).
  const strength = (e: SearchEntry) => {
    if (e.kind !== 'player') return null;
    const est = knowledgeView(g, e.id, ctx);
    const txt = !est ? '–' : est.exact ? String(est.ov) : `${est.ovLo}–${est.ovHi}`;
    return <span className="srch-str" title="Stärke (Schätzung nach Kenntnis deines Stabs)"><span className="srch-str-l">Stärke</span>{txt}</span>;
  };

  const host = document.querySelector('.display-content') ?? document.body;
  return createPortal(
    <div className="modal-overlay srx-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="srx-panel" role="dialog" aria-label="Alle Suchergebnisse">
        <div className="srx-head">
          <span className="srx-title">Suchergebnisse</span>
          <div className="srx-field">
            <Icon name="search" size={20} />
            <input className="srch-input" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Suchbegriff" autoFocus spellCheck={false} autoComplete="off" />
            {q && <button type="button" className="srch-clear" onClick={() => setQ('')} aria-label="Eingabe löschen" title="Eingabe löschen"><Icon name="close" size={16} /></button>}
          </div>
          <span className="srx-count">{res.total} Treffer</span>
          <button type="button" className="srx-close" onClick={onClose} aria-label="Schließen" title="Schließen (Esc)"><Icon name="close" size={20} /></button>
        </div>
        <div className="srx-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'all'} className={`srx-tab${tab === 'all' ? ' on' : ''}`} onClick={() => setTab('all')}>Alle ({res.total})</button>
          {groups.map((gr) => (
            <button key={gr.kind} type="button" role="tab" aria-selected={tab === gr.kind} className={`srx-tab${tab === gr.kind ? ' on' : ''}`} onClick={() => setTab(gr.kind)}>
              {KIND_TITLE[gr.kind]} ({gr.total})
            </button>
          ))}
        </div>
        <div className="srx-body" ref={body}>
          {!res.total && <div className="srch-empty">{q.trim() ? `Keine Treffer für „${q.trim()}“.` : 'Suchbegriff eingeben.'}</div>}
          {shown.map((gr) => {
            const list = tab === 'all' ? gr.hits.slice(0, PER_GROUP_ALL) : gr.hits;
            return (
              <section key={gr.kind} className="srx-group">
                <div className="srch-gh"><span>{KIND_TITLE[gr.kind]} ({gr.total})</span>
                  {tab === 'all' && gr.total > list.length && <button type="button" className="srch-gh-btn" onClick={() => setTab(gr.kind)}>Alle {gr.total} zeigen</button>}
                </div>
                <div className="srx-rows">
                  {list.map((h) => <SearchRow key={`${h.e.kind}|${h.e.id}`} g={g} e={h.e} onPick={onPick} extra={strength(h.e)} />)}
                </div>
                {tab !== 'all' && gr.total > list.length && <div className="srx-more">Die besten {list.length} von {gr.total} – Suchbegriff genauer fassen, um weitere zu finden.</div>}
              </section>
            );
          })}
        </div>
      </div>
    </div>,
    host,
  );
}
