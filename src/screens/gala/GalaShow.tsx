// =============================================================================
// GALA KRISTALLSTERN — Wahl zum Fußballer des Jahres (20. Dezember), großes Popup über dem Spiel
// (Wunsch Pascal 12/2026: Variante A der Mockups, als Popup statt eigener Vollbildseite).
// Ablauf und Auftritt je Epoche: galaSteps.ts. Szenen: GalaStage.tsx (TV-Gala/Show),
// GalaMagazine.tsx (Sonderheft 1975–1989). Gezeichnet auf fester Fläche 1920 × 1080, die in
// das Fenster fester Größe (16:9) eingepasst wird – das Fenster wächst nie.
// Jeder Schritt läuft von selbst weiter; Klick/Leertaste/Enter = sofort weiter,
// „Überspringen“ = Endbild, Esc schließt. Bei reduzierter Bewegung startet das Endbild.
// Ausgelöst über game.goldenBall.pending (game/goldenBallGame.ts → PopupLayer).
// =============================================================================
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { usePlayerProfile } from '../../components/playerMenu/PlayerLink';
import { seasonLabel } from '../../engine/calendar';
import type { GBYear } from '../../game/goldenBallGame';
import type { Game } from '../../game/state';
import { GalaMagazine } from './GalaMagazine';
import { GalaStage } from './GalaStage';
import { actIndex, GALA_ACTS, galaEra, galaSteps, juryPoints } from './galaSteps';

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const W = 1920;

export function GalaShow({ g, y, onClose }: { g: Game; y: GBYear; onClose: () => void }) {
  const era = galaEra(y.year);
  const steps = useMemo(() => galaSteps(era, y.top.length), [era, y.top.length]);
  const LAST = steps.length - 1;
  const [i, setI] = useState(() => (reduced() ? LAST : 0));
  const [list, setList] = useState(false); // Sonderheft: am Ende zurück zur ganzen Rangliste
  const profile = usePlayerProfile();
  const iRef = useRef(i);
  iRef.current = i;
  // Schutz gegen Doppelklick: Wer gerade das Endbild erreicht hat, schließt es nicht im selben Moment.
  const changed = useRef(Date.now());
  useEffect(() => { changed.current = Date.now(); }, [i]);
  const step = steps[i];

  // Feste Zeichenfläche ins Fenster einpassen.
  const winRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  useLayoutEffect(() => {
    const el = winRef.current;
    if (!el) return;
    const fit = () => setScale(el.clientWidth / W || 0.5);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (i >= LAST || !step.ms) return;
    const t = setTimeout(() => setI((s) => Math.min(LAST, s + 1)), step.ms);
    return () => clearTimeout(t);
  }, [i, LAST, step.ms]);
  const advance = () => { if (iRef.current < LAST) setI(iRef.current + 1); else if (Date.now() - changed.current > 900) onClose(); };
  const onWin = () => { if (iRef.current < LAST) advance(); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Offenes Spielerprofil (über PlayerLink, liegt darüber) schließt zuerst.
      if (document.querySelector('.pp2')) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); onClose(); }
      else if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); advance(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  const season = seasonLabel(y.year);
  const mine = y.mine ?? g.managedClubId;
  const clubName = mine ? g.clubs[mine]?.name : undefined;
  const top = y.top;
  const [w1, w2] = top;
  const atEnd = i >= LAST;
  const own = top.map((e, r) => ({ e, r: r + 1 })).filter((x) => x.e.c === mine);
  const ownNote = own.length ? `Aus deinem Kader: ${own.map((x) => `${x.e.n.split(' ').pop()} (${x.r})`).join(', ')}.` : `Diesmal ist niemand aus deinem Kader unter den besten ${top.length}.`;

  let note: string;
  switch (step.a) {
    case 'curtain': note = 'Der Vorhang öffnet sich – die Jury hat abgestimmt.'; break;
    case 'nominees': note = own.length ? `Aus deinem Kader nominiert: ${own.map((x) => x.e.n.split(' ').pop()).join(', ')}.` : `${top.length} Spieler hat die Jury nominiert.`; break;
    case 'count': { const r = top.length - (step.k ?? 1) + 1; const e = top[r - 1]; note = r === 4 ? `Platz 4: ${e.n}. Drei Spieler bleiben übrig.` : `Platz ${r}: ${e.n}`; break; }
    case 'finalists': note = era === 'show' ? 'Nebel auf der Bühne – nur die Umrisse sind zu sehen.' : 'Drei Spieler im Scheinwerferlicht – wer ist vorn?'; break;
    case 'third': note = `${top[2]?.n} ist Dritter.`; break;
    case 'final': note = 'Die Werte im Vergleich – gleich wird der Umschlag geöffnet.'; break;
    case 'envelope': note = 'Kurze Stille.'; break;
    case 'winner': note = w2 ? `${juryPoints(w1)} Punkte der Jury – ${juryPoints(w1) - juryPoints(w2)} vor ${w2.n}.` : `${juryPoints(w1)} Punkte der Jury.`; break;
    case 'mag': note = (step.k ?? 0) >= top.length ? 'Alle Plätze aufgedeckt.' : 'Das Sonderheft ist da – Zeile für Zeile von unten nach oben.'; break;
    default: note = ownNote;
  }

  const act = actIndex(step.a);
  const primary = atEnd ? 'Weiter' : step.a === 'count' || step.a === 'mag' ? (era === 'heft' ? 'Nächste Zeile' : 'Nächster Platz') : 'Weiter';
  return (
    <div className="gl-overlay gb-root" role="dialog" aria-label={`${y.title} ${y.year}`}>
      <div className={`gl-win era-${era}`} ref={winRef} onClick={onWin}>
        <div className="gl-canvas" style={{ transform: `scale(${scale})` }}>
          {era === 'heft'
            ? <GalaMagazine g={g} y={y} step={atEnd && list ? { a: 'mag', k: top.length } : step} mine={mine} clubName={clubName} />
            : <GalaStage g={g} y={y} step={step} era={era} mine={mine} season={season} />}
          <footer className="gl-foot" onClick={(e) => e.stopPropagation()}>
            {era !== 'heft' && (
              <div className="gl-acts" aria-hidden>
                {GALA_ACTS.map((a, k) => <i key={a} className={k <= act ? 'on' : ''} />)}
                <span>{GALA_ACTS[act]}</span>
              </div>
            )}
            <div className="gl-note">{note}</div>
            {!atEnd && <button className="b3" onClick={() => setI(LAST)}>{era === 'heft' ? 'Alles aufdecken' : 'Überspringen'}</button>}
            {atEnd && era === 'heft' && <button className="b3" onClick={() => setList((v) => !v)}>{list ? 'Titelseite' : 'Ganze Rangliste'}</button>}
            {atEnd && w1 && profile?.canOpen(w1.p) && <button className="b3" onClick={() => profile.open(w1.p)}>Profil des Siegers</button>}
            {step.a !== 'envelope' && <button className="b3 b3-primary" onClick={advance}>{primary}</button>}
          </footer>
        </div>
      </div>
    </div>
  );
}
