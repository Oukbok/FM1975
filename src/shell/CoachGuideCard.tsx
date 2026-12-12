import { useEffect, useMemo, useRef, useState } from 'react';
import type { Game } from '../game/state';
import type { Player } from '../types';
import PlayerAvatar from '../components/PlayerAvatar';
import { coachGuideOf, dismissGuideHint, guideCoachName, nextGuideHint, setCoachGuide, type GuideHint } from '../game/coachGuide';
import { GUIDE_UI } from '../data/coachGuideTexts';
import { clubMgmt } from '../game/clubMgmt';

// -----------------------------------------------------------------------------
// Begleitete erste Saison (game/coachGuide.ts): kleine Karte unten rechts mit dem
// Co-Trainer, ein bis zwei Sätzen und „Hinführen“/„Verstanden“. Blockiert nichts,
// liegt unter allen Fenstern und erscheint nur, solange die Zeit steht.
// Seitenhinweise gelten als gelesen, sobald man die Seite wieder verlässt.
// Oberflächentests (navigator.webdriver) sehen die Karte nur mit `localStorage.fmTestGuide = '1'`.
// -----------------------------------------------------------------------------
function hiddenForTests(): boolean {
  try { return typeof navigator !== 'undefined' && !!navigator.webdriver && localStorage.getItem('fmTestGuide') !== '1'; } catch { return false; }
}

export function CoachGuideCard({ g, screen, running, setScreen }: {
  g: Game; screen: string; running: boolean; setScreen: (s: string) => void;
}) {
  const [tick, setTick] = useState(0);
  const day = g.calendar.currentDate;
  const on = !!coachGuideOf(g)?.on;
  const hint = useMemo<GuideHint | null>(
    () => (running || !on || hiddenForTests() ? null : nextGuideHint(g, screen)),
    [g, day, screen, running, on, tick], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // Seitenhinweis gesehen, sobald die Seite gewechselt wird.
  const shownPage = useRef<GuideHint | null>(null);
  useEffect(() => {
    const prev = shownPage.current;
    if (prev && prev.id !== `p:${screen}`) dismissGuideHint(g, prev);
    shownPage.current = hint?.id.startsWith('p:') ? hint : null;
  }, [screen, hint, g]);

  if (!hint) return null;
  const staff = (clubMgmt(g).staff ?? []).find((s) => s.roleId === 'cotrainer');
  const face = staff ? ({ id: staff.id, fullName: staff.name, age: staff.age } as Player) : null;
  const done = (go?: boolean) => {
    dismissGuideHint(g, hint);
    if (go && hint.target) setScreen(hint.target);
    setTick((t) => t + 1);
  };
  return (
    <aside className="cgd-card" role="status" data-guide={hint.id}>
      <div className="cgd-who">
        {face ? <span className="cgd-face"><PlayerAvatar player={face} size={52} staff year={Number(day.slice(0, 4))} /></span> : <span className="cgd-face cgd-face-empty" />}
        <span className="cgd-id">
          <span className="cgd-role">{GUIDE_UI.role}</span>
          <b className="cgd-name" translate="no">{staff ? staff.name : guideCoachName(g)}</b>
        </span>
      </div>
      <p className="cgd-text">{hint.text}</p>
      <div className="cgd-acts">
        {!hint.last && (
          <button type="button" className="cgd-off" title={GUIDE_UI.offTip} onClick={() => { setCoachGuide(g, false); setTick((t) => t + 1); }}>{GUIDE_UI.off}</button>
        )}
        {hint.target && <button type="button" className="b3 cgd-go" onClick={() => done(true)}>{GUIDE_UI.go}</button>}
        <button type="button" className="b3 b3-primary cgd-ok" onClick={() => done()}>{GUIDE_UI.ok}</button>
      </div>
    </aside>
  );
}
