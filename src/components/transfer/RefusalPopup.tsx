// =============================================================================
// Absage-Fenster (Wunsch Pascal 12/2026): Fragst du einen Spieler an, der viel zu gut
// für deinen Verein ist, sagt er sofort ab – klein, mit Gesicht, einem Satz von ihm
// oder seinem Berater und den Gründen. Regel in game/transferRefusal.ts; das Fenster
// hängt sich über `setRefusalListener` ein (Host im PlayerMenuProvider neben dem
// Scout-Fenster). CSS `.rfx-*` in 28-refusal.css (Papier, Navy-Kopf, feste Größe).
// =============================================================================
import { useEffect, useState } from 'react';
import FaceThumb from '../FaceThumb';
import PosBadge from '../PosBadge';
import { setRefusalListener, type TransferRefusal } from '../../game/transferRefusal';

function RefusalModal({ r, onClose }: { r: TransferRefusal; onClose: () => void }) {
  return (
    <div className="modal-overlay rfx-overlay" onClick={onClose}>
      <div className="rfx-panel" role="dialog" aria-label={`Absage: ${r.name}`} onClick={(e) => e.stopPropagation()}>
        <div className="rfx-head">
          <span className="rfx-title">Absage</span>
          <span className="rfx-kind">Transferanfrage</span>
          <span className="rfx-sp" />
          <button type="button" className="rfx-x" onClick={onClose} aria-label="Schließen">×</button>
        </div>
        <div className="rfx-body">
          <div className="rfx-who">
            <FaceThumb p={r.who} size={96} className="rfx-face" />
            <div className="rfx-id">
              <b className="rfx-name">{r.name}</b>
              <span className="rfx-meta"><PosBadge pos={r.pos} /> <span>{r.who.age} Jahre</span>{r.clubName && <span> · {r.clubName}</span>}</span>
              <span className="rfx-stamp">Kein Interesse</span>
            </div>
          </div>
          <figure className="rfx-quote">
            <blockquote>„{r.quote}“</blockquote>
            <figcaption>{r.speaker === 'berater' ? (r.agentName ? `Berater ${r.agentName} am Telefon` : 'Sein Berater am Telefon') : `${r.name} am Telefon`}</figcaption>
          </figure>
          <div className="rfx-lbl">Warum nicht</div>
          <ul className="rfx-reasons">
            {r.reasons.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </div>
        <div className="rfx-foot">
          <span className="rfx-hint">Mit mehr Ruf öffnen sich solche Türen.</span>
          <button type="button" className="b3 b3-primary" onClick={onClose} autoFocus>Schließen</button>
        </div>
      </div>
    </div>
  );
}

/** Hört auf Absagen aus game/transferRefusal.ts (einmal in der Spiel-Shell). */
export function RefusalHost() {
  const [r, setR] = useState<TransferRefusal | null>(null);
  useEffect(() => {
    setRefusalListener(setR);
    return () => setRefusalListener(null);
  }, []);
  useEffect(() => {
    if (!r) return;
    // Esc schließt nur dieses Fenster (nicht zusätzlich Seite/Profil dahinter).
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter') { e.stopImmediatePropagation(); e.preventDefault(); setR(null); } };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [r]);
  if (!r) return null;
  return <RefusalModal key={r.playerId} r={r} onClose={() => setR(null)} />;
}
