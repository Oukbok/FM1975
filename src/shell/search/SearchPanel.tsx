// =============================================================================
// SUCHE IN DER KOPFLEISTE – offenes Suchfeld + Vorschau (nachgeladen über
// shell/lazyParts.ts, geöffnet von HeaderSearch.tsx). Eingabe in der Kopfleiste,
// darunter die helle Papier-Box mit Gruppen (je bis zu 5 Treffer), „Zuletzt gesucht“
// bei leerem Feld, unten „Alle Ergebnisse zeigen (n)“ → SearchResultsModal.
// Tastatur: ↑/↓ wählen, Enter öffnet, Esc schließt (erst das Fenster, dann die Suche).
// =============================================================================
import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../../components/Icon';
import { knowCtx } from '../../game/playerPool';
import type { Game } from '../../game/state';
import type { Screen } from '../navigation';
import { clearRecent, KIND_TITLE, loadRecent, pushRecent, runSearch, type RecentItem, type SearchEntry } from './searchCore';
import { searchIndexFor } from './searchIndex';
import { useSearchOpen } from './searchActions';
import { SearchRow } from './SearchRows';
import { SearchResultsModal } from './SearchResultsModal';
import { personOf } from '../../game/person';

/** Kennung des Spielstands für „Zuletzt gesucht“ (localStorage). */
export const saveTag = (g: Game) => `${personOf(g).manager?.name ?? ''}|${g.startYear ?? 1975}|${g.homeCountry ?? 'ger'}`;

export function SearchPanel({ g, setScreen, onClose }: { g: Game; setScreen: (s: Screen) => void; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [act, setAct] = useState(0);
  const [all, setAll] = useState<{ q: string } | null>(null);
  const [recent, setRecent] = useState<RecentItem[]>(() => loadRecent(saveTag(g)));
  const input = useRef<HTMLInputElement | null>(null);
  const root = useRef<HTMLDivElement | null>(null);
  const idx = useMemo(() => searchIndexFor(g), [g, g.calendar.currentDate]); // eslint-disable-line react-hooks/exhaustive-deps
  const res = useMemo(() => runSearch(idx.entries, q, 5), [idx, q]);
  const open = useSearchOpen(setScreen);
  const ctx = useMemo(() => knowCtx(g), [g, g.calendar.currentDate]); // eslint-disable-line react-hooks/exhaustive-deps
  // Messwert für tests/search-shots.mjs (nur unter Playwright): Rechenzeit der letzten Suche + Bauzeit des Index.
  if (typeof navigator !== 'undefined' && navigator.webdriver) (window as unknown as { __fmSearch?: unknown }).__fmSearch = { ms: res.ms, build: idx.ms, n: idx.entries.length };

  // Zuletzt gesucht: Einträge des heutigen Index (verschwundene fallen weg).
  const byKey = useMemo(() => new Map(idx.entries.map((e) => [`${e.kind}|${e.id}`, e])), [idx]);
  const recentEntries = recent.map((r) => byKey.get(`${r.kind}|${r.id}`)).filter((e): e is SearchEntry => !!e);
  const flat: SearchEntry[] = q.trim() ? res.groups.flatMap((gr) => gr.hits.map((h) => h.e)) : recentEntries;
  const cur = Math.min(act, Math.max(0, flat.length - 1));

  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => { setAct(0); }, [q]);
  // Klick außerhalb schließt (nicht, solange „Alle Ergebnisse“ offen ist).
  useEffect(() => {
    if (all) return undefined;
    const onDown = (e: MouseEvent) => { if (root.current && !root.current.contains(e.target as Node)) onClose(); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [all, onClose]);
  // Gewählte Zeile sichtbar halten.
  useEffect(() => { root.current?.querySelector('.srch-pop .srch-row.on')?.scrollIntoView({ block: 'nearest' }); }, [cur, q]);

  const pick = (e: SearchEntry) => {
    setRecent(pushRecent(saveTag(g), e));
    onClose();
    open(e);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setAct(Math.min(cur + 1, flat.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAct(Math.max(cur - 1, 0)); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (flat[cur]) pick(flat[cur]);
      else if (q.trim() && res.total) setAll({ q });
    } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (q) setQ(''); else onClose(); }
  };

  let n = -1;
  return (
    <div className="srch-root" ref={root}>
      <div className="srch-field" role="combobox" aria-expanded="true" aria-haspopup="listbox">
        <Icon name="search" size={22} />
        <input ref={input} className="srch-input" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey}
          placeholder="Spieler, Vereine, Ligen, Seiten …" aria-label="Suchbegriff" spellCheck={false} autoComplete="off" />
        {q && <button type="button" className="srch-clear" onClick={() => { setQ(''); input.current?.focus(); }} title="Eingabe löschen" aria-label="Eingabe löschen"><Icon name="close" size={16} /></button>}
      </div>
      <div className="srch-pop" role="listbox" aria-label="Suchergebnisse">
        {!q.trim() ? (
          recentEntries.length ? <>
            <div className="srch-gh"><span>Zuletzt gesucht</span><button type="button" className="srch-gh-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => { clearRecent(saveTag(g)); setRecent([]); }}>Leeren</button></div>
            {recentEntries.map((e) => { n++; const i = n; return <SearchRow key={`${e.kind}|${e.id}`} g={g} e={e} active={i === cur} onPick={pick} onHover={() => setAct(i)} ctx={ctx} />; })}
          </> : <div className="srch-empty">Suche nach Spielern, Vereinen, Trainern, Ligen, Ländern, Seiten oder Wiki-Artikeln. Tipp: / öffnet die Suche von überall.</div>
        ) : res.total === 0 ? (
          <div className="srch-empty">Keine Treffer für „{q.trim()}“.</div>
        ) : <>
          <div className="srch-groups">
            {res.groups.map((gr) => (
              <div key={gr.kind} className="srch-group">
                <div className="srch-gh"><span>{KIND_TITLE[gr.kind]} ({gr.total})</span></div>
                {gr.hits.map((h) => { n++; const i = n; return <SearchRow key={`${h.e.kind}|${h.e.id}`} g={g} e={h.e} active={i === cur} onPick={pick} onHover={() => setAct(i)} ctx={ctx} />; })}
              </div>
            ))}
          </div>
          <div className="srch-foot">
            <button type="button" className="b3 srch-all" onMouseDown={(e) => e.preventDefault()} onClick={() => setAll({ q })}>Alle Ergebnisse zeigen ({res.total})</button>
          </div>
        </>}
      </div>
      {all && <SearchResultsModal g={g} entries={idx.entries} initial={all.q} onPick={pick} onClose={() => { setAll(null); input.current?.focus(); }} />}
    </div>
  );
}
