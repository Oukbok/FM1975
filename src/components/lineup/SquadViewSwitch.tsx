// =============================================================================
// Aufstellung › Kaderliste: Reiterleiste Übersicht / Leistung / Karriere über der Tabelle
// (Wunsch Pascal 12.12.2026, Mockup 09). Gewählter Reiter Navy gefüllt; die Wahl bleibt für
// die Sitzung erhalten (Modulzustand), rechts der Bezug (Saison bzw. Laufbahn).
// =============================================================================
import { useState } from 'react';
import { VIEW_TABS, type SquadView } from './squadViews';

let lastView: SquadView = 'over';

/** Gewählte Ansicht der Kaderliste (merkt sich die letzte Wahl beim Seitenwechsel). */
export function useSquadView(): [SquadView, (v: SquadView) => void] {
  const [v, setV] = useState<SquadView>(lastView);
  return [v, (n) => { lastView = n; setV(n); }];
}

export function SquadViewTabs({ view, setView, season }: { view: SquadView; setView: (v: SquadView) => void; season: string }) {
  return (
    <div className="sqv-tabbar">
      <span className="sqv-seg" role="tablist">
        {VIEW_TABS.map((t) => (
          <button key={t.k} role="tab" aria-selected={view === t.k} className={`dchip ${view === t.k ? 'on' : ''}`} onClick={() => setView(t.k)}>{t.label}</button>
        ))}
      </span>
      <span className="sqv-count">{view === 'career' ? 'Laufbahn' : `Saison ${season}`}</span>
    </div>
  );
}
