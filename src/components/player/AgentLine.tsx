// Zeile „Berater“ im Vertragsstatus des Spielerprofils (Wunsch Pascal 12/2026: dezent genannt,
// beim Hovern die Eigenschaften des Beraters). Rechnung game/agents.ts, Wörter data/agents.ts.
import type { Player } from '../../types';
import type { Game } from '../../game/state';
import { agentFor, agentKindLabel, agentPower, dealsWith, relOf } from '../../game/agents';
import { agentRelationWord, agentTraitWords } from '../../data/agents';
import { yearOf } from '../../engine/economy';
import { RestTip } from '../../ui/RestTip';
import { PROFILE_TIP } from '../../data/profileTips';

const powerWord = (x: number) => (x >= 0.8 ? 'sehr groß' : x >= 0.55 ? 'groß' : x >= 0.3 ? 'mittel' : 'gering');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Eigenschaften eines Beraters in einem Satz (Hover im Profil). */
export function agentTipText(g: Game, p: Player): { title: string; text: string } {
  const a = agentFor(g, p);
  if (!a) return { title: 'Berater', text: `${p.lastName} verhandelt selbst. ${PROFILE_TIP.berater.text}` };
  const rel = relOf(g, a);
  const deals = dealsWith(g, a);
  return {
    title: `${agentKindLabel(a)} ${a.name}`,
    text: `${a.agency ? `${a.agency}. ` : ''}${cap(agentTraitWords(a).join(', '))}. Einfluss ${powerWord(agentPower(a, yearOf(g.calendar.currentDate)))}. `
      + `Euer Verhältnis: ${agentRelationWord(rel)}${deals ? ` (${deals} gemeinsame${deals === 1 ? 'r' : ''} Abschl${deals === 1 ? 'uss' : 'üsse'})` : ''}. ${PROFILE_TIP.berater.text}`,
  };
}

export default function AgentLine({ g, p }: { g: Game; p: Player }) {
  const a = agentFor(g, p);
  return (
    <RestTip className="pp2-kvl" tip={agentTipText(g, p)}>
      <span>Berater</span>
      <b className="pp2-ellip">{a ? a.name : <span className="dim">verhandelt selbst</span>}</b>
    </RestTip>
  );
}
