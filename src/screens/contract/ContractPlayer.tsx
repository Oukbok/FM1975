// VERHANDLUNGSTISCH — links: der Spieler (Gesicht, Stärke, Kräfteverhältnis, Persönlichkeit
// als Einschätzung, Karrierephase, Wünsche, bisheriger Vertrag). Verdeckte Werte nie als Zahl –
// nur Worte bzw. Punkte.
import { ClubLink } from '../../components/club/ClubLink';
import { PlayerLink } from '../../components/playerMenu/PlayerLink';
import ClubCrest from '../../components/ClubCrest';
import PlayerAvatar from '../../components/PlayerAvatar';
import PosBadge from '../../components/PosBadge';
import { careerPhase, PHASE_LABEL, personaOf, personaTitle, TRAIT_LABEL, TRAITS, traitBand } from '../../engine/persona';
import { scoutRange } from '../../engine/scouting';
import { KNOW, knowledgeView, starSpan } from '../../game/knowledge';
import type { Game } from '../../game/state';
import type { Player } from '../../types';
import { fmtPrice, fmtWage } from '../../ui/format';
import { utcDate } from '../../components/player/shared';
import { NegCard } from '../negotiation/NegFrame';
import { WishList } from '../../components/player/WishesParts';
import { wishesFor } from '../../game/playerWishesGame';
import { PermitRow } from '../negotiation/PermitRow';
import { Balance, type LeverItem, Row } from '../negotiation/NegParts';
import { valueSpan, wageSpan } from '../../game/knownMoney';
import { priceSpanText, wageSpanText } from '../../components/EstMoney';
import { LevelBoxes } from '../../ui/StepBoxes';
import { StarRating } from '../../components/StarRating';
import { RestTip } from '../../ui/RestTip';
import { agentTipText } from '../../components/player/AgentLine';
import { agentFor, agentKindLabel } from '../../game/agents';

/** Fünf Stufen der Charakterzüge (engine/persona traitBand) als Kästchen. */
const TRAIT_LEVEL: Record<string, number> = { 'sehr niedrig': 1, niedrig: 2, mittel: 3, hoch: 4, 'sehr hoch': 5 };

export function ContractPlayer({ g, p, knowledge, levers, compact }: { g: Game; p: Player; knowledge: number; levers: LeverItem[]; compact?: boolean }) {
  const club = g.clubs[p.clubId];
  const own = p.clubId === g.managedClubId;
  const pe = personaOf(p);
  const est = own ? null : knowledgeView(g, p);
  const traits = TRAITS.map((t) => [t, traitBand(pe[t], knowledge, `${p.id}|ct|${t}`)] as const)
    .sort((a, b) => (b[1].lo + b[1].hi) - (a[1].lo + a[1].hi)).slice(0, compact ? 2 : 3);
  const k = p.contract;
  const ag = agentFor(g, p);
  const wishes = wishesFor(g, p, g.clubs[g.managedClubId]).promises;
  const extras = [k.appearanceBonus && 'Einsatzprämie', k.goalBonus && 'Torprämie', k.cleanSheetBonus && 'Zu-null-Prämie', k.titleBonus && 'Titelprämie',
    k.stayBonus && 'Klassenerhalt', k.annualRaise && 'Staffelung', k.fixedFee && 'festgeschriebene Ablöse', k.releaseClause && 'Ausstiegsklausel',
    k.option && (k.option === 'club' ? 'Vereinsoption' : 'Spieleroption'), k.relegationCut && 'Abstiegsklausel', k.loyaltyBonus && 'Treueprämie', k.successRaise && 'Erfolgsklausel'].filter(Boolean);
  return (
    <aside className="vt-left">
      <NegCard title="Der Spieler" className="vt-who">
        <div className="vt-who-head">
          <PlayerAvatar player={p} club={club} size={124} priority />
          <div className="vt-who-r">
            <div className="vt-who-name"><PlayerLink id={p.id} mark={false}>{p.fullName}</PlayerLink></div>
            <div className="vt-who-sub">{club && <ClubCrest club={club} size={24} />}<ClubLink id={club?.id}><span>{club?.name}</span></ClubLink></div>
            <div className="vt-who-sub"><PosBadge p={p} single /><span>{p.age} Jahre</span></div>
            {/* Berater am Tisch (Wunsch Pascal 12/2026): Name, beim Hovern Charakter und Verhältnis (game/agents.ts). */}
            {ag && <RestTip className="vt-who-sub vt-who-agent" tip={agentTipText(g, p)}><span className="dim">{agentKindLabel(ag)}</span><span>{ag.name}</span></RestTip>}
          </div>
        </div>
        <div className="vt-kpis">
          <div><b>{est && !est.exact ? `${est.ovLo}–${est.ovHi}` : p.overall}</b><span>Stärke</span></div>
          <div><b>{(() => { const [lo, hi] = est ? starSpan(est) : scoutRange(p); return <StarRating lo={lo} hi={hi} size={22} label="Potenzial" />; })()}</b><span>Potenzial</span></div>
          <div><b>{priceSpanText(valueSpan(g, p))}</b><span>Marktwert</span></div>
        </div>
        <h4 className="vt-h">Kräfteverhältnis</h4>
        <Balance levers={levers} me="Du" them={p.lastName} max={compact ? 4 : 6} />
        <h4 className="vt-h">Persönlichkeit</h4>
        <Row k="Typ">{knowledge >= KNOW.persona ? personaTitle(pe) : 'noch unbekannt'}</Row>
        <Row k="Karriere">{PHASE_LABEL[careerPhase(p)].split(' – ')[0]}</Row>
        <PermitRow g={g} p={p} />
        {traits.map(([t, b]) => <Row key={t} k={TRAIT_LABEL[t]}><span className="vt-trait"><LevelBoxes level={TRAIT_LEVEL[b.text] ?? null} tone="plain" size="s" />{b.text}</span></Row>)}
        {/* Wünsche (Wunsch Pascal 12/2026: früher Reiter im Spielerprofil) – lassen sich als Zusagen anbieten. */}
        <h4 className="vt-h">Wünsche</h4>
        <WishList wishes={wishes} known={own || knowledge >= KNOW.wishes} max={compact ? 3 : 4} />
        <h4 className="vt-h">{own ? 'Bisheriger Vertrag' : `Vertrag bei ${club?.shortName ?? club?.name ?? '—'}`}</h4>
        <Row k="Gehalt">{wageSpanText(wageSpan(g, p))}</Row>
        <Row k="Vertragsende">{utcDate(k.expiryDate)}</Row>
        {own && <Row k="Zufriedenheit">{k.satisfaction >= 70 ? 'zufrieden' : k.satisfaction >= 45 ? 'geht so' : 'unzufrieden'}</Row>}
        {own && <div className="vt-kv wrap"><span>Klauseln</span><b>{extras.length ? extras.join(', ') : 'keine'}</b></div>}
      </NegCard>
    </aside>
  );
}
