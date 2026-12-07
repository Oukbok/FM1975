// =============================================================================
// Box „Seitenlinie“ im Textmodus (Wunsch Pascal 6.12.2026, Mockup 2): oben rechts
// alle Zurufe untereinander, rechts je Zuruf ein Statusfeld fester Größe –
// blau = wählbar, grün = aktiv, rot = gesperrt, rosa = wählbar, aber schwächer
// (Wiederholung). Oben das Kontingent der Halbzeit. Regeln: engine/match/shouts.ts.
// Erklärung je Zuruf beim Hover (Ladekreis, ui/RestTip.tsx) – in Worten, ohne Zahlen.
// =============================================================================
import Icon from '../../../components/Icon';
import type { IconName } from '../../../components/iconPaths';
import type { MatchSim } from '../../../engine/match/sim';
import type { TacticMods } from '../../../engine/match/team';
import type { ShoutId, Side } from '../../../engine/match/types';
import {
  SHOUT_BLOCK_TEXT, SHOUT_FX, SHOUT_LIST, SHOUT_MINUTES, SHOUT_REPEAT_MALUS, SHOUTS_PER_HALF, captainLead, leadFactor, shoutFactor,
  shoutOption, shoutsLeft, type ShoutOption,
} from '../../../engine/match/shouts';
import { RestTip } from '../../../ui/RestTip';

const ICON: Record<ShoutId, IconName> = {
  druck: 'shoutPush', ruhe: 'shoutCalm', kompakt: 'shoutCompact', fluegel: 'shoutWide', konzentration: 'shoutFocus',
  zweikampf: 'shoutDuel', pressen: 'shoutPress', tempo: 'shoutTempo', zeit: 'shoutTime', ruhig: 'shoutCool',
  kopfhoch: 'shoutChin', allesvorn: 'shoutAllIn',
};

/** Wert in Worten: [Name, Wort für mehr, Wort für weniger, mehr ist gut]. */
const WORDS: Partial<Record<keyof TacticMods, [string, string, string, boolean]>> = {
  att: ['Angriff', 'stärker', 'schwächer', true], def: ['Abwehr', 'stärker', 'schwächer', true],
  ctrl: ['Ballkontrolle', 'besser', 'schlechter', true], rate: ['Zahl der Angriffe', 'mehr', 'weniger', true],
  cross: ['Flanken', 'mehr', 'weniger', true], duel: ['Zweikämpfe', 'stärker', 'schwächer', true],
  foul: ['Fouls', 'mehr', 'weniger', false], cards: ['Kartenrisiko', 'höher', 'niedriger', false],
  errors: ['Fehler', 'mehr', 'weniger', false], exposed: ['Konteranfälligkeit', 'höher', 'niedriger', false],
  injury: ['Verletzungsrisiko', 'höher', 'niedriger', false], drain: ['Kraft', 'kostet mehr', 'spart', false],
};
const size = (d: number): string => (Math.abs(d) < 0.15 ? 'etwas ' : Math.abs(d) >= 0.45 ? 'deutlich ' : '');

function tipOf(id: ShoutId, label: string, o: ShoutOption, lead: number) {
  const lf = Math.round((leadFactor(lead) - 1) * 100);
  return {
    title: label,
    text: (
      <div className="sl-tip">
        {SHOUT_FX[id].map(([k, c]) => {
          const w = WORDS[k];
          if (!w) return null;
          const d = shoutFactor(c, 1) - 1;
          const up = d > 0;
          const good = up === w[3];
          const word = k === 'drain' ? (up ? `kostet ${d >= 0.9 ? 'viel ' : ''}mehr Kraft` : 'spart Kraft') : `${size(d)}${up ? w[1] : w[2]}`;
          return <div key={k} className="sl-tip-r"><span>{w[0]}</span><b className={good ? 'p' : 'm'}>{word}</b></div>;
        })}
        <p>
          Wirkt {SHOUT_MINUTES} Minuten und ersetzt einen laufenden Zuruf.
          {o.factor < 1 ? ` Kurz hintereinander schon gerufen: nur noch ${Math.round(o.factor * 100)} % Wirkung.` : ` Derselbe Zuruf kurz hintereinander wirkt schwächer (−${Math.round(SHOUT_REPEAT_MALUS * 100)} % je Wiederholung).`}
          {' '}Dein Kapitän gibt ihn weiter: {lf === 0 ? 'normale Stärke' : `${lf > 0 ? '+' : '−'}${Math.abs(lf)} %`}.
        </p>
      </div>
    ),
  };
}

const COLOR: Record<ShoutOption['state'], string> = { ready: 'blue', active: 'green', blocked: 'red', weak: 'pink' };

export function SidelineBox({ sim, side, act }: { sim: MatchSim; side: Side; act: (fn: () => unknown) => unknown }) {
  const closed = sim.finished || sim.phase === 'shootout';
  const left = closed ? 0 : shoutsLeft(sim, side);
  const used = SHOUTS_PER_HALF - left;
  const lead = captainLead(sim.team(side));
  return (
    <div className="sl-box">
      <div className="sl-quota">
        <div className="sl-pips" aria-hidden="true">
          {Array.from({ length: SHOUTS_PER_HALF }, (_, i) => <span key={i} className={`sl-pip ${i < used ? 'used' : ''}`}><Icon name="megaphone" size={20} /></span>)}
        </div>
        <div className="sl-quota-t">
          <b>{closed ? 'Keine Zurufe mehr' : left > 0 ? `Noch ${left} von ${SHOUTS_PER_HALF} Zurufen` : 'Keine Zurufe mehr'}</b>
          <span>{closed ? 'das Spiel ist entschieden' : left > 0 ? 'in dieser Halbzeit · ein neuer ersetzt den laufenden' : 'in dieser Halbzeit – der laufende wirkt weiter'}</span>
        </div>
      </div>
      <div className="sl-list">
        {SHOUT_LIST.map(([id, label, plus, minus]) => {
          const o: ShoutOption = closed ? { id, state: 'blocked', block: 'phase', left: 0, factor: 1 } : shoutOption(sim, side, id);
          const can = o.state === 'ready' || o.state === 'weak';
          return (
            <RestTip key={id} className={`sl-row ${o.state === 'blocked' ? 'off' : ''}`} tip={tipOf(id, label, o, lead)}>
              <span className="sl-ic"><Icon name={ICON[id]} size={28} /></span>
              <div className="sl-n">
                <b>{label}</b>
                <span><i className="p">+</i> {plus} <i className="m">−</i> {minus}</span>
              </div>
              <button type="button" className={`sl-st ${COLOR[o.state]}`} disabled={!can}
                onClick={() => act(() => sim.shout(side, id))}>
                {o.state === 'active' ? 'Aktiv' : o.state === 'blocked' ? 'Gesperrt' : 'Wählbar'}
                {o.state === 'active' && <small>noch {o.left} Min.</small>}
                {o.state === 'blocked' && o.block && <small>{SHOUT_BLOCK_TEXT[o.block]}</small>}
                {o.state === 'weak' && <small>Wirkung {Math.round(o.factor * 100)} %</small>}
              </button>
            </RestTip>
          );
        })}
      </div>
    </div>
  );
}
