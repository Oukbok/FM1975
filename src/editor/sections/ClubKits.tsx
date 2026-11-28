// =============================================================================
// Datensatz-Editor › Vereine: Trikots eines Vereins (Heim/Auswärts) mit dem Trikot-Studio
// =============================================================================
// Gleiche Steuerung wie im Spiel (components/kit/KitDesigner.tsx) in einem Fenster fester Größe.
// Datensatz-Trikots gelten nur, wenn Heim UND Auswärts gesetzt sind (data/generate.ts) – eines
// anpassen setzt deshalb beide (das andere als automatisch erzeugtes Trikot).
// =============================================================================
import { useState } from 'react';
import type { Club, Kit } from '../../types';
import type { Dataset } from '../../data/dataset/schema';
import { defaultKit, resolveKit } from '../../data/kits';
import KitImage, { crestSrcOf } from '../../components/kit/KitImage';
import KitDesigner from '../../components/kit/KitDesigner';
import Seg from '../../ui/Seg';

export function ClubKits({ ds, club, onChange }: { ds: Dataset; club: Club; onChange: () => void }) {
  const [open, setOpen] = useState<null | 'home' | 'away'>(null);
  const kits = ds.kits?.[club.id];
  const kitOf = (side: 'home' | 'away'): Kit => kits?.[side] ?? defaultKit(club, side);
  const crest = crestSrcOf(club);
  const setKit = (side: 'home' | 'away', k: Kit) => {
    ds.kits ??= {};
    const next = { home: resolveKit(kitOf('home')), away: resolveKit(kitOf('away')) };
    next[side] = resolveKit(k);
    ds.kits[club.id] = next;
    onChange();
  };
  const resetKits = () => { if (ds.kits) delete ds.kits[club.id]; onChange(); };

  return (
    <>
      <div className="ed-kits">
        {(['home', 'away'] as const).map((side) => (
          <button key={side} type="button" className="ed-kit kt-edkit" onClick={() => setOpen(side)} title="Trikot gestalten">
            <KitImage kit={kitOf(side)} crest={crest} size={104} />
            <div className="ed-hint">{side === 'home' ? 'Heim' : 'Auswärts'}{kits?.[side] ? '' : ' (automatisch)'}</div>
          </button>
        ))}
      </div>
      <div className="dbtnrow mt8">
        <button className="ed-btn" onClick={() => setOpen('home')}>Trikots gestalten</button>
        {kits && <button className="ed-btn" onClick={resetKits}>Auf automatisch zurücksetzen</button>}
      </div>
      <div className="ed-hint mt8">Ohne eigene Trikots erzeugt das Spiel sie aus den Vereinsfarben, passend zur Epoche.</div>
      {open && (
        <div className="kt-modal-back" onClick={() => setOpen(null)}>
          <div className="kt-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Trikots gestalten">
            <div className="kt-modal-head">
              <b>{club.name || 'Verein'} – Trikots</b>
              <Seg size="s" value={open} onChange={(v) => setOpen(v)} aria-label="Trikot"
                options={[{ v: 'home', label: 'Heimtrikot' }, { v: 'away', label: 'Auswärtstrikot' }]} />
              <button className="ed-btn" onClick={() => setOpen(null)}>Fertig</button>
            </div>
            <div className="kt-modal-body">
              <KitDesigner key={open} value={kitOf(open)} crest={crest} reset={defaultKit(club, open)} clubColors={club.colors}
                onChange={(k) => setKit(open, k)} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
