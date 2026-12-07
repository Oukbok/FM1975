// =============================================================================
// Rechte Spalte des Textmodus: Schiedsrichter (nur Anzeige, aus dem Spielverlauf
// abgeleitet) und Tabelle vor dem Spiel bzw. live (InfoBoxes.tsx, auch Ligaphase/Gruppe).
// =============================================================================
import type { MatchSim } from '../../../engine/match/sim';
import type { Game } from '../../../game/state';
import type { OwnMatchInfo } from '../../../game/ownMatch';
import { LiveTableView } from './InfoBoxes';
import { InfoTip } from '../../../ui/InfoTip';

const REF_FIRST = ['Walter', 'Heinz', 'Volker', 'Peter', 'Bernd', 'Jürgen', 'Markus', 'Felix', 'Frank', 'Tobias', 'Daniel', 'Hans-Joachim', 'Dieter', 'Lutz'];
const REF_LAST = ['Eschenbach', 'Brandhorst', 'Kemper', 'Ahlers', 'Wendt', 'Rothkegel', 'Prinzler', 'Siebert', 'Haverkamp', 'Lindemeyer', 'Osterkamp', 'Dreesen', 'Bruckner', 'Voss'];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Schiedsrichter: Name (erfunden, je Spiel fest), Linie und Stimmung aus Fouls/Karten dieses Spiels. */
export function RefereeBox({ sim, info, bare, seq }: { sim: MatchSim; info: OwnMatchInfo; bare?: boolean; seq?: number }) {
  const h = hash(`${info.matchId}|${info.date}`);
  const name = `${REF_FIRST[h % REF_FIRST.length]} ${REF_LAST[(h >>> 8) % REF_LAST.length]}`;
  const snap = seq == null ? null : sim.statsAt(seq); // Fouls/Karten so weit erzählt (wie die Statistik)
  const H = snap ? snap.home : sim.home.stats, A = snap ? snap.away : sim.away.stats;
  const fouls = H.fouls + A.fouls, cards = H.yellow + A.yellow + (H.red + A.red) * 2;
  const ratio = fouls >= 6 ? cards / fouls / Math.max(0.02, sim.era.yellowPerFoul) : 1;
  const line = fouls < 10 ? 'noch unauffällig' : ratio > 1.35 ? 'pfeift kleinlich' : ratio < 0.7 ? 'lässt viel laufen' : 'pfeift normal';
  const played = Math.max(1, sim.minute);
  // ≈ 30 Fouls je Spiel sind normal; erst darüber und mit Karten wird es hitzig
  const heat = Math.max(0, Math.min(100, Math.round(((fouls / played) * 90 - 18) * 2.5 + cards * 8 + (sim.derby ? 10 : 0))));
  const mood = heat < 30 ? 'Gelassen' : heat < 55 ? 'Aufmerksam' : heat < 75 ? 'Angespannt' : 'Genervt';
  const grid = (
    <div className="tm-ref-grid">
      <span>Name</span><b>{name}</b>
      <span>Linie</span><b>{line}</b>
      <span>Stimmung</span>
      <div className="tm-ref-bar"><i style={{ width: `${Math.max(6, heat)}%` }} /><em>{mood}</em></div>
    </div>
  );
  // bare: nur die drei Zeilen (Fußteil der Statistik-Box im Raster, Wunsch Pascal 12/2026)
  if (bare) return <div className="tm-ref-foot"><div className="tm-sec">Schiedsrichter <InfoTip k="schiedsrichter" /></div>{grid}</div>;
  return (
    <div className="ms-panel tm-ref">
      <div className="tm-box-head"><span>Schiedsrichter <InfoTip k="schiedsrichter" /></span></div>
      {grid}
    </div>
  );
}

/** Tabelle vor dem Anpfiff oder live (aktueller Spielstand eingerechnet) – Liga, Ligaphase oder Gruppe. */
export function TablePanel({ g, sim, info, live }: { g: Game; sim: MatchSim; info: OwnMatchInfo; live: boolean }) {
  return <LiveTableView g={g} sim={sim} info={info} live={live} />;
}
