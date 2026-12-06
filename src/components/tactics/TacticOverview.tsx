// =============================================================================
// Taktik-Seite, rechte Spalte (Wahl Pascal: Mockup runde4/06): Übersicht nach Dritteln,
// Eingespielt / Energieverlust (in Worten, Wunsch Pascal: Gering · Mittel · Hoch · Sehr hoch) /
// Erste müde ab, nächster Gegner mit dem Gegenspieler im Fokus, Kapitän und Standards.
// =============================================================================
import type { ReactNode } from 'react';
import type { Player, Tactics } from '../../types';
import type { LineupFacts } from '../../engine/lineupFacts';
import { getFormation } from '../../data/formations';
import { TAKER_KINDS, takerOrder } from '../../engine/setPieceOrder';
import { tacticLimits } from '../../engine/tacticEra';
import { instrLabel } from './instructions';
import { THIRD_LABEL, energyWord, thirdsOf } from './tacticInfo';

export interface OppInfo { name: string; home: boolean; t: Tactics | null }

export function TacticOverview({ t, year, players, facts, cohesion, tiredName, opp, focus }: {
  t: Tactics; year: number; players: Record<string, Player>; facts: LineupFacts; cohesion: number | null; tiredName: string | null;
  opp: OppInfo | null;
  /** Gegenspieler im Fokus (tactics/FocusPicker.tsx). */
  focus: ReactNode;
}) {
  const lim = tacticLimits(t, year);
  const th = thirdsOf(t, year, (k) => k !== 'cpress' || lim.counterPress);
  const none = facts.n === 0;
  const name = (id: string | undefined) => (id && players[id] ? players[id].lastName : '–');
  const takers = TAKER_KINDS.filter((x) => x.kind !== 'cornerR' && x.kind !== 'fkCross');
  return (
    <section className="card tax-box tov" aria-label="Übersicht">
      <div className="tov-scroll sb-keep">
        <div className="tov-h">Übersicht</div>
        {(['att', 'mid', 'def'] as const).map((z) => (
          <div key={z} className="tov-third" data-third={z}>
            <div className="tov-t">{THIRD_LABEL[z]}</div>
            <ul className="twz-ul">{th[z].map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        ))}
        <div className="tov-kpis">
          <div><span>Eingespielt</span><b>{cohesion == null ? '–' : `${Math.round(cohesion)} %`}</b></div>
          <div data-kpi="energy" title={none ? undefined : 'Wie viel Kraft die Elf in 90 Minuten verliert – aus Einsatz, Pressing, Tempo, Gegenpressing, Rollen und Einzelanweisungen.'}><span>Energieverlust</span><b>{none ? '–' : energyWord(facts.energyLoss)}</b></div>
          <div title={facts.firstTired && tiredName ? `${tiredName} wird voraussichtlich als Erster müde.` : undefined}><span>Müde ab</span><b>{none ? '–' : facts.firstTired ? `${facts.firstTired.minute}. Min.` : 'Keiner'}</b></div>
        </div>
        <div className="tov-h">Nächster Gegner{opp ? ` · ${opp.name} (${opp.home ? 'H' : 'A'})` : ''}</div>
        {opp?.t ? (
          <div className="twz-kv tov-kv">
            <span>Spielweise</span><b>{instrLabel('style', opp.t, year)}, {instrLabel('tempo', opp.t, year).toLowerCase()}</b>
            <span>Formation</span><b>{getFormation(opp.t.formation).label}</b>
            <span>Pressing</span><b>{instrLabel('pressing', opp.t, year)}</b>
          </div>
        ) : <p className="twz-note">{opp ? 'Keine Angaben zur Spielweise.' : 'Kein Spiel angesetzt.'}</p>}
        <div className="tov-focus">{focus}</div>
        <div className="tov-h">Kapitän und Standards</div>
        <div className="twz-kv tov-kv">
          {takers.map((x) => [<span key={`${x.kind}l`}>{x.kind === 'fkDirect' ? 'Freistöße' : x.kind === 'cornerL' ? 'Ecken' : x.label}</span>, <b key={`${x.kind}v`}>{name(takerOrder(t, x.kind)[0])}</b>])}
        </div>
      </div>
    </section>
  );
}
