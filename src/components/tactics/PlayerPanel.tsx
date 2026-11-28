// =============================================================================
// Taktik-Seite, rechte Spalte: der gewählte Spieler. Kopf mit Gesicht, Position,
// Stärke, Name und einem Punkt in der Farbe der Eignung samt kurzem Wort
// („Stammposition“, „gelernter LV, spielt LM“); darunter die Reiter „Anweisungen“
// (Rolle + Einzelanweisungen, tactics/PlayerInstrTab.tsx) und „Harmonie“
// (Nachbarn der Aufstellung, tactics/HarmonyTab.tsx).
// =============================================================================
import type { ReactNode } from 'react';
import type { Player, Position } from '../../types';
import { familiarity, positionSuitability, suitabilityColor } from '../../engine/positions';
import FaceThumb from '../FaceThumb';
import { PosTag } from '../PosBadge';
import { familiarityOf } from '../lineup/lineupOps';

export type PlayerTab = 'anweisungen' | 'harmonie';
const TABS: [PlayerTab, string][] = [['anweisungen', 'Anweisungen'], ['harmonie', 'Harmonie']];

/** Kurzes Wort zur Eignung auf der Position. */
export function fitWord(p: Player, pos: Position): string {
  const f = familiarityOf(p, pos);
  return f === 'stamm' ? 'Stammposition' : f === 'neben' ? `Nebenposition, gelernter ${p.naturalPosition}` : `gelernter ${p.naturalPosition}, spielt ${pos}`;
}

export function PlayerHead({ p, pos }: { p: Player; pos: Position }) {
  const suit = positionSuitability(p, pos);
  const fam = Math.round(p.positionSkill?.v[pos] ?? familiarity(p, pos) * 100);
  const famCls = fam >= 90 ? 'f4' : fam >= 70 ? 'f3' : fam >= 50 ? 'f2' : 'f1';
  return (
    <div className="tax-ph" data-pid={p.id}>
      <FaceThumb p={p} size={64} className="tax-ph-face" />
      <div className="tax-ph-main">
        <div className="tax-ph-top">
          <PosTag pos={pos} />
          <span className={`lu-card-suit ${famCls}`} title={`Stärke auf dieser Position ${suit} · Vertrautheit ${fam} %`}>{suit}</span>
          <span className="tax-ph-fit"><i style={{ background: suitabilityColor(suit) }} />{fitWord(p, pos)}</span>
        </div>
        <div className="tax-ph-name">{p.firstName} {p.lastName}</div>
      </div>
    </div>
  );
}

export function PlayerPanel({ p, pos, tab, onTab, children }: {
  p: Player | undefined; pos: Position | undefined; tab: PlayerTab; onTab: (t: PlayerTab) => void; children: ReactNode;
}) {
  return (
    <section className="card tax-box tax-player" data-tab={tab}>
      {p && pos ? <PlayerHead p={p} pos={pos} /> : (
        <div className="tax-ph empty"><div className="tax-ph-name">{pos ? `${pos} – frei` : 'Kein Spieler gewählt'}</div></div>
      )}
      <div className="tax-tabs" role="tablist" aria-label="Ansicht des Spielers">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={`tax-tab${tab === id ? ' on' : ''}`} data-tab={id} onClick={() => onTab(id)}>{label}</button>
        ))}
      </div>
      <div className="tax-tabbody" role="tabpanel">{children}</div>
    </section>
  );
}
