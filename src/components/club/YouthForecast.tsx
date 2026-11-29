// =============================================================================
// Prognose einer Jugend-Sichtung (Wunsch Pascal: „geschätztes Ergebnis, wie
// vollständig die Spieler des Vereins in der Zeit gescoutet werden“) – genau das,
// was der Auftrag liefert (game/youthScouting.ts `youthTripTerms`).
// Balken: schon bekannt | wird gesichtet | bleibt offen.
// =============================================================================
import { youthForecastText, type YouthTerms } from '../../game/youthScouting';

export default function YouthForecast({ t }: { t: YouthTerms }) {
  const n = Math.max(1, t.players);
  const pct = (x: number) => `${(x / n) * 100}%`;
  return (
    <div className="wkp-fc dnote" role="status">
      <b>Prognose:</b> {youthForecastText(t)}.
      <span className="wkp-bar" title={`${t.known} schon bekannt · ${t.seen} werden gesichtet · ${t.players - t.known - t.seen} bleiben offen`}>
        <i className="kn" style={{ width: pct(t.known) }} /><i className="se" style={{ width: pct(t.seen) }} />
      </span>
    </div>
  );
}
