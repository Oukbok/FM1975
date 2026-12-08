// =============================================================================
// Halbzeit, Schritt 3 „So kommt es an“ (Mockup 7): Körpersprache je Spieler, Stimmung
// in der Kabine, Kapitän. Nur Worte, keine Zahlen; die Wirkung zeigt sich auf dem Platz.
// =============================================================================
import FaceThumb from '../../../components/FaceThumb';
import Icon from '../../../components/Icon';
import type { MatchSim } from '../../../engine/match/sim';
import type { Side } from '../../../engine/match/types';
import { DashBox } from '../../../ui/DashPage';
import { posGroupClass } from '../../../ui/positionBadges';
import type { TalkOutcome } from './draft';
import { captainLine, talkMood, talkReactions } from './talkWords';

export function TalkReactions({ sim, side, outcome, onPlayer }: { sim: MatchSim; side: Side; outcome: TalkOutcome; onPlayer: (id: string) => void }) {
  const rows = talkReactions(sim, side, outcome);
  const said = !!outcome.team || Object.keys(outcome.players).length > 0;
  const mood = talkMood(rows, said);
  return (
    <div className="ht-grid ht-grid-react">
      <DashBox title="So kommt die Ansprache an" right="Körpersprache in der Kabine" flush className="ht-reactbox">
        <div className="ht-react">
          {rows.map((r) => (
            <div key={r.m.id} className="ht-rrow" role="button" tabIndex={0} onDoubleClick={() => onPlayer(r.m.id)}>
              <span className={`ht-pos ${posGroupClass(r.m.pos)}`}>{r.m.pos}</span>
              <FaceThumb p={r.m.p} size={52} />
              <b className="ht-rn">{r.m.p.firstName} {r.m.p.lastName}</b>
              <span className="ht-heard">{r.heard}</span>
              <span className={`ht-dot ${r.tone}`} />
              <span className={`ht-rt ${r.tone}`}>{r.text}</span>
            </div>
          ))}
        </div>
      </DashBox>
      <div className="ht-col">
        <DashBox title="Stimmung in der Kabine">
          <div className="ht-mood">
            <div className="ht-mood-big"><Icon name={mood.up === null ? 'minus' : mood.up ? 'trendUp' : 'trendDown'} size={40} /><b>{mood.word}</b></div>
            <p>{mood.text}</p>
          </div>
        </DashBox>
        <DashBox title={sim.team(side).captainId && rows.some((r) => r.m.id === sim.team(side).captainId) ? 'Kapitän' : 'Wortführer'}>
          <p className="ht-p">{captainLine(sim, side, rows, outcome)}</p>
        </DashBox>
      </div>
    </div>
  );
}
