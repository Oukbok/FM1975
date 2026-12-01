// Fenster „Mentor zuweisen“ (Rechtsklick-Menü bei eigenen Spielern bis 21; Wunsch Pascal 12/2026).
// Liste der möglichen Mentoren aus dem Profikader mit Eignung, Positionsnähe und dem, was der Junge
// lernt bzw. sich abschaut. Logik: game/mentorGame.ts, engine/characterGrowth.ts. Feste Fenstergröße.
import { useEffect, useState } from 'react';
import type { Game } from '../../game/state';
import { assignMentor, mentorOptions } from '../../game/mentorGame';
import type { CharacterKey } from '../../data/characterWords';

const SHORT: Record<CharacterKey, string> = { professionalism: 'Professionalität', ambition: 'Ehrgeiz', adaptability: 'Anpassung', consistency: 'Konstanz', bigMatchTemperament: 'Nerven' };
import { InfoTip } from '../../ui/InfoTip';
import PosBadge from '../PosBadge';

const EVENT = 'fm-mentor-open';
export function openMentorPicker(playerId: string): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent<string>(EVENT, { detail: playerId }));
}

function MentorModal({ g, pid, onClose, onChange }: { g: Game; pid: string; onClose: () => void; onChange: () => void }) {
  const young = g.players[pid] ?? g.youthPlayers?.[pid];
  const [err, setErr] = useState<string | null>(null);
  const [, bump] = useState(0);
  if (!young) return null;
  const opts = mentorOptions(g, young);
  const cur = young.mentorId ? g.players[young.mentorId] : undefined;
  const pick = (id: string | null) => {
    const e = assignMentor(g, young.id, id);
    setErr(e);
    if (!e) { onChange(); bump((x) => x + 1); }
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal mentor-modal" role="dialog" aria-label={`Mentor für ${young.fullName}`} onClick={(e) => e.stopPropagation()}>
        <div className="mx-head">
          <h2>Mentor für {young.lastName}</h2>
          <span className="mx-sub">{young.age} Jahre · {cur ? `Mentor: ${cur.fullName}` : 'kein Mentor'}</span>
          <InfoTip k="mentor" />
          <button type="button" className="modal-close" onClick={onClose} aria-label="Schließen">×</button>
        </div>
        <div className="mx-body mentor-body">
          <div className="mentor-row mentor-headrow">
            <span>Spieler</span><span>Pos.</span><span>Alter</span><span>Eignung</span><span>Position</span><span>Er lernt</span><span />
          </div>
          {opts.map((o) => {
            const on = o.p.id === young.mentorId;
            const full = !on && o.load >= o.cap;
            return (
              <div key={o.p.id} data-pid={o.p.id} className={`mentor-row${on ? ' on' : ''}`}>
                <span className="mentor-name">{o.p.fullName}</span>
                <span><PosBadge pos={o.p.naturalPosition} p={o.p} single compact /></span>
                <span className="num">{o.p.age}</span>
                <span className="mentor-fit"><span className="mentor-track"><i style={{ width: `${o.fit.score}%` }} /></span><b>{o.fit.score}</b></span>
                <span className="dim">{o.fit.position}</span>
                <span className="mentor-learns">
                  {o.fit.learns.length ? o.fit.learns.slice(0, 2).map((l) => (
                    <em key={l.k} className={l.dir > 0 ? 'up' : 'down'}>{l.dir > 0 ? '+' : '−'} {SHORT[l.k]}</em>
                  )) : <span className="dim">kaum etwas</span>}
                </span>
                <span>
                  {on
                    ? <button type="button" className="b3 b3-s" onClick={() => pick(null)}>Lösen</button>
                    : <button type="button" className="b3 b3-s" disabled={full} title={full ? `Betreut schon ${o.load} von ${o.cap}` : undefined} onClick={() => pick(o.p.id)}>Zuweisen</button>}
                </span>
              </div>
            );
          })}
          {!opts.length && <p className="dim">Im Profikader gibt es keinen Spieler ab 24, der Mentor sein könnte.</p>}
        </div>
        <div className="mx-foot">
          {err && <span className="dnote mentor-err">{err}</span>}
          <button type="button" className="b3" onClick={onClose}>Schließen</button>
        </div>
      </div>
    </div>
  );
}

/** Hört auf `openMentorPicker` (einmal im PlayerMenuProvider). */
export function MentorHost({ g, onChange }: { g: Game; onChange: () => void }) {
  const [pid, setPid] = useState<string | null>(null);
  useEffect(() => {
    const on = (e: Event) => setPid((e as CustomEvent<string>).detail);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  useEffect(() => {
    if (!pid) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); setPid(null); } };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [pid]);
  if (!pid) return null;
  return <MentorModal g={g} pid={pid} onClose={() => setPid(null)} onChange={onChange} />;
}
