// Privat › Karriere, Reiter „Vermächtnis“ (Generationswechsel 2, game/legacy/generations.ts):
// Vermächtnis-Wert der laufenden Amtszeit, Nachfolger (Kind, Co-Trainer, Vereinslegende,
// von außen) mit Übergabe in zwei Schritten, bisherige Amtszeiten.
import { useState } from 'react';
import type { Game } from '../../../game/state';
import {
  LEGACY_REP_MAX, MIN_HANDOVER_AGE, currentHow, handOverTo, legacyGens, tenureStart, legacyScore, managerAge, managerName, successors,
  type SuccessorKind,
} from '../../../game/legacy/generations';
import { DashBox, DashPage, Empty, KV } from '../../../ui/DashPage';

const KIND_DE: Record<SuccessorKind | 'start', string> = {
  start: 'Spielstart', kind: 'eigenes Kind', cotrainer: 'Co-Trainer', legende: 'Vereinslegende', extern: 'von außen',
};
const my = (iso: string) => `${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

export function LegacyTab({ g, onChange }: { g: Game; onChange?: () => void }) {
  const [confirm, setConfirm] = useState('');
  const [fb, setFb] = useState('');
  const s = legacyScore(g);
  const age = managerAge(g);
  const list = successors(g);
  const gens = legacyGens(g);
  const bonus = Math.min(LEGACY_REP_MAX, Math.round(s.total / 60));
  return (
    <DashPage className="car-page">
      <DashBox title="Vermächtnis" info="vermaechtnis">
        <div className="leg-score">{s.total}</div>
        <KV k="Saisons im Amt" v={`${s.seasons} × 3`} />
        <KV k="Erinnerungsstücke" v={`${s.pieces} Stück · ${s.piecePts} × 5`} />
        <KV k="Spieler im Sammelalbum" v={s.players} />
        <KV k="Erbe für den Nachfolger" v={bonus > 0 ? `+${bonus} Ansehen` : 'noch keins'} strong />
        <div className="dnote">Der Wert zählt nur die laufende Amtszeit. Bei der Übergabe wird er festgehalten, und dein Nachfolger startet mit etwas mehr Ansehen (höchstens +{LEGACY_REP_MAX}).</div>
      </DashBox>

      <DashBox title="Nachfolge" span={2} info="nachfolge">
        {list.length ? (
          <div className="pv-heirs">
            {list.map((x) => {
              const key = `${x.kind}:${x.ref}`;
              return (
                <div key={key} className="pv-heir leg-heir">
                  <span className="pv-heir-n">{x.name}<span className="pv-sub">{KIND_DE[x.kind]} · {x.age} Jahre · Eignung {x.fit} · {x.why}</span></span>
                  {confirm === key
                    ? <button type="button" className="b3 b3-s b3-primary" onClick={() => { setConfirm(''); setFb(handOverTo(g, x)); onChange?.(); }}>Bestätigen</button>
                    : <button type="button" className="b3 b3-s" onClick={() => setConfirm(key)}>Verein übergeben</button>}
                </div>
              );
            })}
          </div>
        ) : <Empty icon="whistle">Ab {MIN_HANDOVER_AGE} kannst du den Verein übergeben – an dein Kind, deinen Co-Trainer oder eine Vereinslegende. Du bist {age}.</Empty>}
        <div className="leg-fb">{fb}</div>
        <div className="dnote">Nach der Übergabe spielst du als Nachfolger weiter: neuer Name, neues Alter, derselbe Verein. Ein Co-Trainer verlässt dafür das Trainerteam. Von außen kommt erst ab 70 jemand.</div>
      </DashBox>

      <DashBox title="Generationen" span={3} flush right={`${gens.length + 1}`}>
        <table className="dtable rl-sm leg-gens">
          <thead><tr><th>Manager</th><th>Amtszeit</th><th>Übernahme</th><th className="rl-num">Saisons</th><th className="rl-num">Vermächtnis</th></tr></thead>
          <tbody>
            {gens.map((x) => (
              <tr key={x.from + x.n}><td className="rl-name">{x.n}</td><td>{my(x.from)} – {my(x.to)}</td><td>{KIND_DE[x.how]}</td><td className="rl-num">{x.seasons}</td><td className="rl-num rl-main">{x.score}</td></tr>
            ))}
            <tr className="me"><td className="rl-name">{managerName(g)}</td><td>seit {my(tenureStart(g))}</td><td>{KIND_DE[currentHow(g)]}</td><td className="rl-num">{s.seasons}</td><td className="rl-num rl-main">{s.total}</td></tr>
          </tbody>
        </table>
      </DashBox>
    </DashPage>
  );
}
