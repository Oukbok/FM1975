// =============================================================================
// Taktik-Seite, linke Spalte unten: „Aufstellung in Zahlen“ (Wunsch Pascal) – zwei
// Reihen mit je drei Kacheln, ohne Symbole, Zahl und Titel mittig.
//   Für die Aufstellung: Passspiel Ø, Energie Ø, Tempo Ø (Zahl + dünner Balken)
//   Aus deiner Taktik:   Eingespielt (Prozent + Balken), Energieverlust in 90 Minuten
//                        (direkt unter Energie), Erste müde ab (Minute; Einblendung nennt den Spieler)
// Daten: engine/lineupFacts.ts, Eingespieltheit engine/cohesion.ts. Bewusst keine
// Bewertung, wie gut die Taktik zum Kader passt („nimmt den Spielspaß“).
// =============================================================================
import type { ReactNode } from 'react';
import type { LineupFacts } from '../../engine/lineupFacts';
import { InfoTip } from '../../ui/InfoTip';
import { useFloatTip } from '../status/StatusTip';

const fmt = (v: number) => String(Math.round(v));

function Tile({ k, title, value, bar, sub, tip }: { k: string; title: string; value: string; bar?: number; sub?: string; tip?: () => ReactNode }) {
  const ft = useFloatTip(tip ?? (() => null), value, 'tax-tip');
  return (
    <span className="tax-tile" data-tile={k} {...(tip ? { ...ft.handlers, tabIndex: 0 } : {})}>
      <span className="tax-tile-t">{title}</span>
      <span className="tax-tile-v">{value}</span>
      {bar != null ? <span className="tax-tile-bar"><i style={{ width: `${Math.max(0, Math.min(100, bar))}%` }} /></span> : <span className="tax-tile-s">{sub}</span>}
      {tip && ft.layer}
    </span>
  );
}

export function FactsTiles({ facts, cohesion, tiredName }: {
  facts: LineupFacts;
  /** Eingespieltheit 0–100 (null = noch keine Daten). */
  cohesion: number | null;
  /** Name des Spielers, der zuerst müde wird. */
  tiredName: string | null;
}) {
  const none = facts.n === 0;
  const loss = Math.round(facts.energyLoss);
  return (
    <section className="card tax-box tax-facts">
      <div className="tax-box-h">Aufstellung in Zahlen <InfoTip k="aufstellungZahlen" /></div>
      <div className="tax-facts-sec lineup"><span>Für die Aufstellung</span></div>
      <div className="tax-tiles lineup">
        <Tile k="passing" title="Passspiel Ø" value={none ? '–' : fmt(facts.passing)} bar={none ? 0 : facts.passing} />
        <Tile k="energy" title="Energie Ø" value={none ? '–' : fmt(facts.energy)} bar={none ? 0 : facts.energy} />
        <Tile k="pace" title="Tempo Ø" value={none ? '–' : fmt(facts.pace)} bar={none ? 0 : facts.pace} />
      </div>
      <div className="tax-facts-sec tactic"><span>Aus deiner Taktik</span></div>
      <div className="tax-tiles tactic">
        <Tile k="cohesion" title="Eingespielt" value={cohesion == null ? '–' : `${Math.round(cohesion)} %`} bar={cohesion ?? 0} />
        <Tile k="loss" title="Energieverlust" value={none ? '–' : loss > 0 ? `−${loss}` : String(-loss)} sub="in 90 Minuten" />
        <Tile k="tired" title="Erste müde ab" value={none ? '–' : facts.firstTired ? `${facts.firstTired.minute}. Min.` : 'Keiner'} sub={facts.firstTired ? 'Wechsel planen' : 'alle halten durch'}
          tip={facts.firstTired && tiredName ? () => <><b>{tiredName}</b><span>wird voraussichtlich als Erster müde, etwa ab der {facts.firstTired!.minute}. Minute.</span></> : undefined} />
      </div>
    </section>
  );
}
