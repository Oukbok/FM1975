// Bausteine der Spieler-Infokarte: Attribute (gleiche Gruppen/Namen/Farben wie im Spielerprofil,
// `player/shared.ts` + `player/SkillsPanel.tsx`) und Positionstabelle (Vertrautheit je Position
// aus `positionSkill` als Farbe, Eignung aus `positionSuitability` als Zahl).
import type { Player, Position } from '../../types';
import { skillOf, skillTier, TIER_DE } from '../../engine/positionSkill';
import { attrSpan, isEstimated, suitSpan } from '../../game/knowledge';
import { EstValue } from '../EstValue';
import { ATTR_DE, GK_GROUP, GROUPS, sortedKeys, type AttrKey } from '../player/shared';

const G = Object.fromEntries(GROUPS.map((g) => [g.title, g])) as Record<string, (typeof GROUPS)[number]>;

/** Gruppen auf drei Spalten verteilt (Torwart: Torwartgruppe vorn) – alles ohne Scrollen. */
function columns(p: Player) {
  return p.naturalPosition === 'TW'
    ? [[GK_GROUP, G.Ballbehandlung], [G.Mental, G.Standards], [G.Physis, G.Defensive, G.Abschluss]]
    : [[G.Ballbehandlung, G.Abschluss], [G.Defensive, G.Standards, G.Physis], [G.Mental]];
}

export function CardAttributes({ p }: { p: Player }) {
  const gk = p.naturalPosition === 'TW';
  return (
    <section className={`pc-attrs${gk ? ' gk' : ''}${isEstimated(p) ? ' est' : ''}`}>
      {columns(p).map((col, ci) => (
        <div key={ci} className="pc-acol">
          {col.map((grp) => (
            <div key={grp.title} className="pc-agroup">
              <div className="pc-sh">{grp.title}</div>
              {sortedKeys(grp.keys).map((k: AttrKey) => {
                return (
                  <div key={k} className="pc-arow">
                    <span>{ATTR_DE[k]}</span><b><EstValue s={attrSpan(p, k)} /></b>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}

/** Positionstabelle wie im Spielerprofil: die besten Positionen, Kästen nach Eignung eingefärbt
 *  (Stufe der Vertrautheit natürlich/gut/ausreichend/keine), darunter der Eignungswert. */
export function CardPositions({ p, best }: { p: Player; best: { pos: Position; value: number }[] }) {
  return (
    <section className="pc-postable" style={{ ['--n' as string]: best.length }}>
      <span className="pc-pl">Position</span>
      {best.map(({ pos }) => {
        const tier = skillTier(skillOf(p, pos));
        return <b key={pos} className={`pc-pcell pc-t-${tier}`} title={`${pos}: ${TIER_DE[tier]}`}>{pos}</b>;
      })}
      <span className="pc-pl">Eignung</span>
      {best.map(({ pos }) => {
        const tier = skillTier(skillOf(p, pos));
        return <b key={pos} className={`pc-pval pc-t-${tier}`}><EstValue s={suitSpan(p, pos)} color={false} /></b>;
      })}
    </section>
  );
}
