// =============================================================================
// SUCHE IN DER KOPFLEISTE (Wunsch Pascal): ein ruhiges Lupen-Feld rechts in der
// dunkelblauen Kopfleiste („Suchen“, bei 1366 nur die Lupe). Klick, Strg+K oder „/“
// öffnet das Suchfeld mit Vorschau (nachgeladen: shell/search/SearchPanel.tsx –
// Index, Ergebnisse, „Alle Ergebnisse“). CSS 28-search.css (.srch-*).
// =============================================================================
import { Suspense, useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import type { Game } from '../../game/state';
import type { Screen } from '../navigation';
import { SearchPanel } from '../lazyParts';

export function HeaderSearch({ g, setScreen }: { g: Game; setScreen: (s: Screen) => void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(true); return; }
      if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); setOpen(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div className={`srch-wrap${open ? ' open' : ''}`}>
      <button type="button" className="srch-btn" onClick={() => setOpen(true)} title="Suchen (Strg+K oder /)" aria-label="Suchen" aria-expanded={open}>
        <Icon name="search" size={22} />
        <span className="srch-btn-lbl">Suchen</span>
        <kbd className="srch-kbd">Strg K</kbd>
      </button>
      {open && (
        <Suspense fallback={<div className="srch-field srch-loading"><Icon name="search" size={20} /><span>Suche wird geladen …</span></div>}>
          <SearchPanel g={g} setScreen={setScreen} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}
