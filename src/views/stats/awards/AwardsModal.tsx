// =============================================================================
// DIE BESTEN DER SAISON — festliches Popup am Tag nach dem letzten Ligaspieltag
// (game/seasonAwardsGame.ts merkt es in game.seasonAwards.pending vor; GameShell
// zeigt es, sobald kein anderes Fenster offen ist). Erst die Enthüllung Kategorie für
// Kategorie mit Drehkarten (AwardsReveal.tsx, Wunsch Pascal 12/2026), danach die
// Übersicht: vier Karten, Ehrenzeile, Plätze 2/3. Leertaste/Enter = weiter, Esc schließt.
// =============================================================================
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AWARD_CATS } from '../../../engine/seasonAwards';
import { type AwardSeason, ownHonours } from '../../../game/seasonAwardsGame';
import type { Game } from '../../../game/state';
import { InfoTip } from '../../../ui/InfoTip';
import { AwardCard, AwardHonours } from './AwardParts';
import { AwardsReveal, revealCats, useAwardsReveal } from './AwardsReveal';

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function AwardsModal({ g, s, onClose, onArchive }: { g: Game; s: AwardSeason; onClose: () => void; onArchive?: () => void }) {
  const cats = useMemo(() => revealCats(s), [s]);
  const [all, setAll] = useState(() => reduced() || !cats.length);
  const shownAll = useCallback(() => setAll(true), []);
  const rv = useAwardsReveal(all ? [] : cats, shownAll);
  const step = useRef(() => {});
  step.current = () => { if (all) onClose(); else rv.next(); };
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      // Offenes Spielerprofil (über PlayerLink, liegt darüber) schließt zuerst.
      if (document.querySelector('.pp2')) return;
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); onClose(); }
      else if (ev.key === 'Enter' || ev.code === 'Space') { ev.preventDefault(); ev.stopImmediatePropagation(); step.current(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  const mine = ownHonours(g, s);
  return (
    <>
    <div className="modal-overlay aw-overlay" onClick={onClose}>
      <div className="modal modal-xl aw-modal" onClick={(ev) => ev.stopPropagation()} role="dialog" aria-label={`Die Besten der Saison ${s.season}`}>
        <div className="mx-head aw-head">
          <div>
            <div className="mx-sub">{s.divName} · Ehrung zum Saisonende</div>
            <h2>Die Besten der Saison {s.season}<InfoTip k="awards_wertung" /></h2>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Schließen">×</button>
        </div>
        <div className="mx-body aw-body">
          {!all ? <AwardsReveal g={g} s={s} cats={cats} c={rv.c} r={rv.r} /> : <>
          <div className="aw-grid">
            {AWARD_CATS.map((cat, i) => <AwardCard key={cat} g={g} s={s} cat={cat} k={i} />)}
          </div>
          <AwardHonours g={g} s={s} />
          </>}
        </div>
        <div className="mx-foot aw-foot">
          <span className="aw-foot-note">
            {!all ? 'Die Karten drehen sich: Platz 3, Platz 2, dann der Sieger.'
              : mine.length ? `Aus deinem Kader geehrt: ${mine.map((m) => m.e.n).join(', ')}` : 'Diesmal ist niemand aus deinem Kader unter den Besten.'}
          </span>
          {!all && <button className="b3" onClick={() => setAll(true)}>Alles aufdecken</button>}
          {all && onArchive && <button className="b3" onClick={onArchive}>Alle Jahrgänge</button>}
          {all ? <button className="b3 b3-primary" onClick={onClose}>Weiter</button>
            : <button className="b3 b3-primary" onClick={rv.next}>{rv.last ? 'Übersicht' : 'Nächste Kategorie'}</button>}
        </div>
      </div>
    </div>
    </>
  );
}
